import { applyAchievements } from '@/data/achievements';
import { BALANCE, TIME_MODE_MAX_EVENTS } from '@/data/balance';
import { DIFFICULTIES } from '@/data/difficulty';
import { ALL_EVENTS, EVENT_MAP } from '@/data/events';
import { describeConditions, evaluateConditions } from './conditions';
import { applyEffectsToState, effectValue, expandShortEffects, type ShortEffects } from './effects';
import { nextRandom, weightedIndex } from './rng';
import {
  REVIEW_EVENT_ID,
  addRiskRecord,
  buildReviewEvent,
  resolveReviewChoice,
} from './risk';
import type {
  Condition,
  DelayedEffectInstance,
  Effect,
  EventChoice,
  EventResolution,
  GameEvent,
  GameState,
  RiskRecordInput,
  WeightedOutcome,
} from './types';

export const DAILY_EVENT_ID = '__daily__';
export { REVIEW_EVENT_ID };

const DAILY_EVENT: GameEvent = {
  id: DAILY_EVENT_ID,
  title: '日常履职',
  description:
    '这一年没有更多必须立即处置的重大事项，日常工作仍在继续：文件流转、走访群众、协调部门、整理材料。你决定把多出来的精力放在哪一边？',
  category: 'grassroots',
  minRank: 0,
  maxRank: 8,
  weight: 0,
  repeat: 'repeatable',
  choices: [
    {
      id: 'a',
      text: '梳理台账，把遗留事项逐项销号',
      resultText:
        '你把积压的事项列成清单，逐项核对销号。没有惊天动地的成绩，但工作底盘更稳了。',
      immediateEffects: expandShortEffects({ performance: 0.8, execution: 0.4, stress: 0.3 }),
      preview: '稳住基本盘，压力略有增加。',
      tags: ['performance'],
    },
    {
      id: 'b',
      text: '多到一线走访，听听群众最近在说什么',
      resultText:
        '你走了几个社区和村组，记下了一些不在报表里的问题，也听到了几句平时听不到的话。',
      immediateEffects: expandShortEffects({
        publicReputation: 0.6,
        massWork: 0.4,
        performance: 0.2,
        stress: 0.2,
      }),
      preview: '贴近群众，短期成绩有限。',
      tags: ['public'],
    },
    {
      id: 'c',
      text: '整理业务笔记，补一补政策与专业知识',
      resultText:
        '你把近期政策文件重新梳理了一遍，一些模糊的地方清楚了不少。',
      immediateEffects: expandShortEffects({
        learning: 0.5,
        professional: 0.3,
        performance: 0.2,
        stress: -0.3,
      }),
      preview: '充电学习，节奏稍缓。',
      tags: ['learning'],
    },
  ],
};

export function getDailyEvent(): GameEvent {
  return DAILY_EVENT;
}

export function getEventDefinition(state: GameState, eventId: string | undefined): GameEvent | undefined {
  if (!eventId) return undefined;
  if (eventId === DAILY_EVENT_ID) return DAILY_EVENT;
  if (eventId === REVIEW_EVENT_ID) return buildReviewEvent(state);
  return EVENT_MAP[eventId];
}

export function getCurrentEvent(state: GameState): GameEvent | undefined {
  return getEventDefinition(state, state.currentEventId);
}

export function repeatAllowed(state: GameState, event: GameEvent): boolean {
  const record = state.triggeredEvents[event.id];
  if (!record) return true;
  if (event.repeat === 'once') return false;
  if (event.repeat === 'cooldown') {
    const cooldown = Math.max(1, event.cooldownYears ?? 1);
    return record.lastYear + cooldown <= state.year;
  }
  // repeatable：至少间隔一年，避免同一事件连续两年出现。
  return record.lastYear <= state.year - 2;
}

export interface EligibilityOptions {
  forRandom?: boolean;
}

export function isEventEligible(state: GameState, event: GameEvent, options: EligibilityOptions = {}): boolean {
  if (state.rank < event.minRank || state.rank > event.maxRank) return false;
  if (event.minAge !== undefined && state.age < event.minAge) return false;
  if (event.maxAge !== undefined && state.age > event.maxAge) return false;
  if (event.allowedDomains && !event.allowedDomains.includes(state.domain)) return false;
  if (event.requiredFlags && !event.requiredFlags.every((f) => state.flags.includes(f))) return false;
  if (event.excludedFlags && event.excludedFlags.some((f) => state.flags.includes(f))) return false;
  if (event.conditions && !evaluateConditions(state, event.conditions)) return false;
  if (!repeatAllowed(state, event)) return false;
  if (options.forRandom && event.chain && event.chain.stage > 1) return false;
  if (event.id === DAILY_EVENT_ID || event.id === REVIEW_EVENT_ID) return true;
  return true;
}

export interface ChoiceAvailability {
  choice: EventChoice;
  enabled: boolean;
  reason?: string;
}

export function getChoiceAvailability(state: GameState, event: GameEvent): ChoiceAvailability[] {
  return event.choices.map((choice) => {
    const enabled = evaluateConditions(state, choice.conditions);
    return {
      choice,
      enabled,
      reason: enabled
        ? undefined
        : choice.lockedText ?? (describeConditions(choice.conditions) || '当前条件不满足，无法选择。'),
    };
  });
}

export function getEnabledChoices(state: GameState, event: GameEvent): EventChoice[] {
  return getChoiceAvailability(state, event)
    .filter((c) => c.enabled)
    .map((c) => c.choice);
}

export function getChoice(state: GameState, event: GameEvent, choiceId: string): EventChoice | undefined {
  return event.choices.find((c) => c.id === choiceId);
}

function outcomeWeight(state: GameState, outcome: WeightedOutcome): number {
  let weight = Number.isFinite(outcome.weight) ? Math.max(0, outcome.weight) : 0;
  if (outcome.abilityBonus) {
    const ability = effectValue(state, `ability.${outcome.abilityBonus.ability}`);
    weight = Math.max(0.05, weight + (ability - 50) * outcome.abilityBonus.weightPerPoint);
  }
  const difficulty = DIFFICULTIES[state.setup.difficulty];
  if (outcome.tone === 'good') weight *= difficulty.goodToneBias;
  if (outcome.tone === 'bad') weight *= difficulty.badToneBias;
  return Math.max(0, weight);
}

/** 结果权重：能力加成 + 难度对正负结果的偏置。导出以便单元测试。 */
export function outcomeWeights(state: GameState, choice: EventChoice): number[] {
  return (choice.outcomes ?? []).map((o) => outcomeWeight(state, o));
}

function addUnique(list: string[], values: string[] | undefined): void {
  if (!values) return;
  for (const value of values) {
    if (!list.includes(value)) list.push(value);
  }
}

function scheduleChain(
  state: GameState,
  chains: GameState['pendingChains'],
  event: GameEvent,
  choice: EventChoice,
  outcome: WeightedOutcome | undefined,
): { chains: GameState['pendingChains']; chainScheduled?: { chainId: string; nextEventId: string; dueYear: number }; nextEventId?: string } {
  const quick = state.setup.timeMode === 'quick';
  let chainScheduled: { chainId: string; nextEventId: string; dueYear: number } | undefined;
  let extraNextEventId: string | undefined;
  const addSchedule = (
    chainId: string,
    nextEventId: string,
    delay: number,
    stage: number,
    total: number,
  ) => {
    if (!nextEventId || !EVENT_MAP[nextEventId]) return;
    if (chains.some((c) => c.eventId === nextEventId)) return;
    const dueYear = state.year + Math.max(1, quick ? 1 : delay);
    chains.push({ chainId, eventId: nextEventId, dueYear, stage, total });
  };

  if (event.chain && event.chain.stage < event.chain.total && event.chain.nextEventId) {
    addSchedule(
      event.chain.id,
      event.chain.nextEventId,
      event.chain.nextDelayYears ?? 1,
      event.chain.stage + 1,
      event.chain.total,
    );
    const scheduled = chains.find((c) => c.eventId === event.chain!.nextEventId);
    if (scheduled) {
      chainScheduled = {
        chainId: event.chain.id,
        nextEventId: scheduled.eventId,
        dueYear: scheduled.dueYear,
      };
    }
  }

  const nextId = outcome?.nextEventId ?? choice.nextEventId;
  if (nextId && nextId !== event.chain?.nextEventId) {
    const delay = outcome?.nextEventDelayYears ?? choice.nextEventDelayYears ?? 1;
    addSchedule(`extra:${event.id}`, nextId, delay, 0, 0);
    const scheduled = chains.find((c) => c.eventId === nextId);
    if (scheduled) extraNextEventId = scheduled.eventId;
  }

  return { chains, chainScheduled, nextEventId: extraNextEventId };
}

function pushDelayed(
  state: GameState,
  current: DelayedEffectInstance[],
  inputs: DelayedEffectInstance['delayYears'] extends never ? never : NonNullable<EventChoice['delayedEffects']>,
  eventId: string,
  choiceId: string,
): { delayed: DelayedEffectInstance[]; scheduled: { dueYear: number; resultText: string }[] } {
  const delayed = [...current];
  const scheduled: { dueYear: number; resultText: string }[] = [];
  for (const input of inputs) {
    if (!input) continue;
    const delay = Math.max(1, Math.round(input.delayYears));
    const dueYear = state.year + delay;
    delayed.push({
      ...input,
      id: `delay-${state.year}-${delayed.length + 1}`,
      dueYear,
      sourceEventId: eventId,
      sourceChoiceId: choiceId,
      applied: false,
    });
    scheduled.push({ dueYear, resultText: input.resultText });
  }
  return { delayed, scheduled };
}

function markTriggered(state: GameState, eventId: string): GameState['triggeredEvents'] {
  const previous = state.triggeredEvents[eventId];
  return {
    ...state.triggeredEvents,
    [eventId]: { count: (previous?.count ?? 0) + 1, lastYear: state.year },
  };
}

function resolveReviewEvent(state: GameState, event: GameEvent, choice: EventChoice): GameState {
  const result = resolveReviewChoice(state, choice.id);
  let next: GameState = {
    ...result.state,
    triggeredEvents: markTriggered(result.state, event.id),
    stats: { ...result.state.stats, eventsResolved: result.state.stats.eventsResolved + 1 },
    decisionLog: [
      ...result.state.decisionLog,
      {
        year: state.year,
        calendarYear: state.calendarYear,
        age: state.age,
        eventId: event.id,
        eventTitle: event.title,
        choiceId: choice.id,
        choiceText: choice.text,
        resultText: result.resultText,
        effects: result.appliedEffects as Effect[],
        riskRecordTitles: result.addedRiskRecords.map((r) => r.title),
        delayedHints: [],
      },
    ],
  };
  next = {
    ...next,
    phase: 'EVENT_RESOLVED',
    currentResolution: {
      eventId: event.id,
      eventTitle: event.title,
      choiceId: choice.id,
      choiceText: choice.text,
      resultText: result.resultText,
      appliedEffects: result.appliedEffects as Effect[],
      riskRecordsAdded: result.addedRiskRecords,
      delayedScheduled: [],
      flagsSet: [],
      ending: result.ending,
    },
    pendingEnding: result.ending ?? next.pendingEnding,
  };
  next = applyAchievements(next).state;
  return next;
}

/**
 * 结算一次事件选择。只在 EVENT_PENDING 阶段调用；完成后进入 EVENT_RESOLVED。
 * 同一选择重复派发会因阶段不符而被拒绝，避免刷新或双击重复奖励。
 */
export function resolveEventChoice(state: GameState, choiceId: string): GameState {
  if (state.phase !== 'EVENT_PENDING') throw new Error('当前阶段不能选择事件选项。');
  if (!state.currentEventId) throw new Error('当前没有待处理事件。');
  const event = getEventDefinition(state, state.currentEventId);
  if (!event) throw new Error('当前事件不存在，无法结算。');
  const choice = getChoice(state, event, choiceId);
  if (!choice) throw new Error('该选项不存在。');
  if (!evaluateConditions(state, choice.conditions)) {
    throw new Error(choice.lockedText ?? '当前条件不满足，无法选择该选项。');
  }
  if (event.id === REVIEW_EVENT_ID) return resolveReviewEvent(state, event, choice);

  let rngState = state.rngState;
  let outcome: WeightedOutcome | undefined;
  if (choice.outcomes && choice.outcomes.length > 0) {
    const roll = nextRandom(rngState);
    rngState = roll.state;
    const index = weightedIndex(outcomeWeights(state, choice), roll.value);
    outcome = choice.outcomes[index] ?? choice.outcomes[0];
  }

  const effects: Effect[] = [
    ...(choice.immediateEffects ?? []),
    ...(outcome?.effects ?? []),
  ];
  const flagsToRemove = [
    ...(choice.flagsToRemove ?? []),
    ...(outcome?.flagsToRemove ?? []),
  ];
  const flagsToSet = [...(choice.flagsToSet ?? []), ...(outcome?.flagsToSet ?? [])];
  const riskInputs: RiskRecordInput[] = [];
  if (choice.riskRecord) riskInputs.push(choice.riskRecord);
  if (outcome?.riskRecord) riskInputs.push(outcome.riskRecord);
  const delayedInputs = [
    ...(choice.delayedEffects ?? []),
    ...(outcome?.delayedEffects ?? []),
  ];
  const ending = outcome?.ending ?? choice.ending;

  let next: GameState = {
    ...state,
    rngState,
    flags: [...state.flags],
    delayedEffects: [...state.delayedEffects],
    pendingChains: [...state.pendingChains],
    completedChains: [...state.completedChains],
    chainStarted: [...state.chainStarted],
    stats: { ...state.stats },
    careerChanges: [...state.careerChanges],
    decisionLog: [...state.decisionLog],
    riskRecords: [...state.riskRecords],
  };

  // 标记触发（先标记，保证延迟与风险记录使用同一年的上下文）。
  next.triggeredEvents = markTriggered(state, event.id);
  next.stats.eventsResolved += 1;
  if (event.category === 'emergency') next.stats.crisesHandled += 1;

  // 记录链开始 / 完成。
  if (event.chain) {
    if (event.chain.stage === 1 && !next.chainStarted.includes(event.chain.id)) {
      next.chainStarted.push(event.chain.id);
    }
    if (event.chain.stage === event.chain.total && !next.completedChains.includes(event.chain.id)) {
      next.completedChains.push(event.chain.id);
      next.stats.chainCompletions += 1;
    }
  }

  // 链式后续与选项附带的后续事件。
  const chainResult = scheduleChain(state, next.pendingChains, event, choice, outcome);
  next.pendingChains = chainResult.chains;

  // 标记与风险记录。
  next.flags = next.flags.filter((f) => !flagsToRemove.includes(f));
  for (const flag of flagsToSet) {
    if (!next.flags.includes(flag)) next.flags.push(flag);
  }
  const addedRiskInputs: RiskRecordInput[] = [];
  for (const input of riskInputs) {
    const added = addRiskRecord(next, input, { eventId: event.id, choiceId: choice.id });
    next = added.state;
    addedRiskInputs.push(input);
  }

  // 延迟效果：即使存在结局，也先记录；若结局触发，将不会结算。
  const delayedResult = pushDelayed(state, next.delayedEffects, delayedInputs, event.id, choice.id);
  next.delayedEffects = delayedResult.delayed;

  // 统一效果解释器。
  const applied = applyEffectsToState(next, effects);
  next = applied.state;
  next.phase = 'EVENT_RESOLVED';
  next.pendingEnding = ending ?? next.pendingEnding;

  const resolution: EventResolution = {
    eventId: event.id,
    eventTitle: event.title,
    choiceId: choice.id,
    choiceText: choice.text,
    resultText: choice.resultText,
    outcomeText: outcome?.resultText,
    tone: outcome?.tone,
    appliedEffects: applied.applied,
    riskRecordsAdded: addedRiskInputs,
    delayedScheduled: delayedResult.scheduled,
    flagsSet: flagsToSet,
    ending,
    nextEventId: chainResult.nextEventId,
    chainScheduled: chainResult.chainScheduled,
  };
  next.currentResolution = resolution;

  next.decisionLog.push({
    year: state.year,
    calendarYear: state.calendarYear,
    age: state.age,
    eventId: event.id,
    eventTitle: event.title,
    choiceId: choice.id,
    choiceText: choice.text,
    resultText: choice.resultText,
    outcomeText: outcome?.resultText,
    effects: applied.applied,
    riskRecordTitles: addedRiskInputs.map((r) => r.title),
    delayedHints: delayedResult.scheduled.map((d) => `第 ${d.dueYear} 年：${d.resultText}`),
  });

  next = applyAchievements(next).state;
  return next;
}

export interface YearEventSelection {
  queue: string[];
  rngState: number;
  pendingChains: GameState['pendingChains'];
}

/**
 * 生成年度事件队列：审查谈话（额外）→ 到期事件链 → 强制事件 → 加权随机事件。
 * 若没有任何可用主要事件，则回退到日常履职事件，保证游戏不会卡死。
 */
export function selectYearEvents(state: GameState): YearEventSelection {
  const maxEvents = TIME_MODE_MAX_EVENTS[state.setup.timeMode];
  let rngState = state.rngState;
  const queue: string[] = [];
  let mainCount = 0;
  let pendingChains = [...state.pendingChains];

  if (state.activeReview && state.activeReview.dueYear <= state.year) {
    queue.push(REVIEW_EVENT_ID);
  }

  // 到期事件链优先，数量计入主要事件上限。
  while (mainCount < maxEvents) {
    const index = pendingChains.findIndex((c) => c.dueYear <= state.year);
    if (index === -1) break;
    const [schedule] = pendingChains.splice(index, 1);
    if (!schedule) break;
    const event = EVENT_MAP[schedule.eventId];
    if (!event) continue;
    if (queue.includes(event.id)) continue;
    if (!isEventEligible(state, event)) continue;
    queue.push(event.id);
    mainCount += 1;
  }

  // 强制事件。
  for (const event of ALL_EVENTS) {
    if (mainCount >= maxEvents) break;
    if (event.priority !== 'mandatory') continue;
    if (queue.includes(event.id)) continue;
    if (!isEventEligible(state, event)) continue;
    queue.push(event.id);
    mainCount += 1;
  }

  // 加权随机事件。
  while (mainCount < maxEvents) {
    const candidates = ALL_EVENTS.filter(
      (event) =>
        !queue.includes(event.id) &&
        event.priority !== 'mandatory' &&
        isEventEligible(state, event, { forRandom: true }),
    );
    if (candidates.length === 0) break;
    const weights = candidates.map((event) => {
      const base = Number.isFinite(event.weight) && event.weight > 0 ? event.weight : 1;
      return base * (event.chain && event.chain.stage === 1 ? 1.5 : 1);
    });
    const roll = nextRandom(rngState);
    rngState = roll.state;
    const index = weightedIndex(weights, roll.value);
    const chosen = candidates[index];
    if (!chosen) break;
    queue.push(chosen.id);
    mainCount += 1;
  }

  // 无主要事件时使用日常事件，保证每年至少有一个可结算事件。
  if (mainCount === 0) queue.push(DAILY_EVENT_ID);

  return { queue, rngState, pendingChains };
}

export function countMainEvents(queue: string[]): number {
  return queue.filter((id) => id !== REVIEW_EVENT_ID).length;
}

/** 供测试与模拟使用：判断某事件在给定状态下是否至少有一个可选项。 */
export function hasSelectableChoice(state: GameState, event: GameEvent): boolean {
  return event.choices.some((c) => evaluateConditions(state, c.conditions));
}

/** 为审查谈话与日常事件提供默认选项条件检查（均无条件）。 */
export function noConditions(): Condition[] {
  return [];
}

export function makeShortEffects(fx: ShortEffects): Effect[] {
  return expandShortEffects(fx);
}

export function balanceForEvents() {
  return BALANCE;
}
