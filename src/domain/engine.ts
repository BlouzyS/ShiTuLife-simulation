import { applyAchievements } from '@/data/achievements';
import { BALANCE } from '@/data/balance';
import { EVENT_MAP } from '@/data/events';
import { FOCUS_ORDER } from '@/data/focuses';
import { PACE_ORDER } from '@/data/focuses';
import { RANK_NAMES } from '@/data/ranks';
import { REGIONS, cloneGovernance } from '@/data/regions';
import {
  applyAnnualDrift,
  applyFocusAndPace,
  computeAnnualAssessment,
  type AnnualAssessmentResult,
} from './assessment';
import { applyEffectsToState, expandShortEffects, type ShortEffects } from './effects';
import { buildEnding } from './endings';
import {
  DAILY_EVENT_ID,
  REVIEW_EVENT_ID,
  getEventDefinition,
  resolveEventChoice,
  selectYearEvents,
} from './events';
import { createInitialState } from './initialState';
import { evaluatePromotion, maybeAnnualTransfer, updateRetirementAge } from './promotion';
import { activateDueReviews, addRiskRecord } from './risk';
import type {
  ActionResult,
  AnnualReview,
  CareerChange,
  DelayedEffectInstance,
  EndingReason,
  EndingTrigger,
  FocusId,
  GameAction,
  GameState,
  PaceId,
  SetupOptions,
  YearRecord,
} from './types';

export class GameRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GameRuleError';
  }
}

export function createGame(setup: SetupOptions, options: { gameId?: string } = {}) {
  return createInitialState(setup, options);
}

function assertPhase(state: GameState, allowed: GameState['phase'][]): void {
  if (state.phase === 'ENDING') throw new GameRuleError('结局已锁定，不能继续推进职业生涯。');
  if (!allowed.includes(state.phase)) {
    throw new GameRuleError('当前阶段不能执行该操作。');
  }
}

function isKnownEventId(id: string | undefined): boolean {
  if (!id) return false;
  return id === DAILY_EVENT_ID || id === REVIEW_EVENT_ID || Boolean(EVENT_MAP[id]);
}

export function beginYear(state: GameState, focus: FocusId, pace: PaceId): GameState {
  assertPhase(state, ['YEAR_START']);
  if (!FOCUS_ORDER.includes(focus)) throw new GameRuleError('年度工作重点无效。');
  if (!PACE_ORDER.includes(pace)) throw new GameRuleError('工作节奏无效。');
  const selection = selectYearEvents(state);
  const queue = [...selection.queue];
  if (queue.length === 0) queue.push(DAILY_EVENT_ID);
  return {
    ...state,
    focus,
    pace,
    governanceStart: cloneGovernance(state.governance),
    rngState: selection.rngState,
    pendingChains: selection.pendingChains,
    currentEventId: queue[0],
    pendingEvents: queue.slice(1),
    currentResolution: undefined,
    annualReview: undefined,
    phase: 'EVENT_PENDING',
  };
}

function endingCareerType(reason: EndingReason): CareerChange['type'] {
  switch (reason) {
    case 'retirement':
      return 'retirement';
    case 'resignation':
      return 'resignation';
    case 'health':
      return 'health_exit';
    case 'major_failure':
      return 'major_failure';
    case 'disgrace':
      return 'disgrace';
    default:
      return 'resignation';
  }
}

/**
 * 创建并锁定结局。幂等：若已存在 ending 则直接返回原状态。
 * 结局页面的得分、附加评价与人生回顾全部基于当前真实存档生成。
 */
export function createEndingState(state: GameState, trigger: EndingTrigger, yearsServed: number): GameState {
  if (state.ending) return state;
  let ending = buildEnding(state, trigger, { yearsServed });
  let next: GameState = {
    ...state,
    ending,
    pendingEnding: undefined,
    riskStatus:
      trigger.reason === 'disgrace' || trigger.reason === 'major_failure' ? 'concluded' : state.riskStatus,
  };
  const change: CareerChange = {
    year: state.year,
    calendarYear: state.calendarYear,
    age: state.age,
    type: endingCareerType(trigger.reason),
    fromRank: state.rank,
    toRank: state.rank,
    fromDomain: state.domain,
    toDomain: state.domain,
    fromRegionId: state.regionId,
    toRegionId: state.regionId,
    reason: `${ending.primaryTitle}：${ending.detail}`,
  };
  next = { ...next, careerChanges: [...next.careerChanges, change] };
  const withAchievements = applyAchievements(next);
  next = withAchievements.state;
  ending = { ...ending, achievements: next.achievements };
  next = { ...next, ending };
  return next;
}

function finalizeEndingNow(state: GameState, trigger: EndingTrigger, yearsServed: number): GameState {
  const next = createEndingState(state, trigger, yearsServed);
  return {
    ...next,
    phase: 'ENDING',
    currentResolution: undefined,
    currentEventId: undefined,
    pendingEvents: [],
    pendingEnding: undefined,
  };
}

function continueAfterResult(state: GameState): GameState {
  if (state.phase !== 'EVENT_RESOLVED') throw new GameRuleError('当前没有待确认的事件结果。');
  if (state.pendingEnding) {
    return finalizeEndingNow(state, state.pendingEnding, state.year);
  }
  const pending = [...state.pendingEvents];
  while (pending.length > 0) {
    const nextId = pending.shift();
    if (!nextId) break;
    if (!isKnownEventId(nextId)) continue;
    return {
      ...state,
      currentEventId: nextId,
      pendingEvents: pending,
      currentResolution: undefined,
      phase: 'EVENT_PENDING',
    };
  }
  return settleYear({
    ...state,
    currentEventId: undefined,
    pendingEvents: [],
    currentResolution: undefined,
  });
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

function currentYearEventTitles(state: GameState): string[] {
  return unique(
    state.decisionLog
      .filter((d) => d.year === state.year)
      .map((d) => d.eventTitle),
  );
}

function buildRiskSummary(
  state: GameState,
  delayedRiskTitles: string[],
  riskActivated: boolean,
): string[] {
  const summary: string[] = [];
  if (riskActivated) summary.push('有风险记录进入审查程序，下一年将进行审查谈话。');
  const eventRiskTitles = unique(
    state.decisionLog
      .filter((d) => d.year === state.year)
      .flatMap((d) => d.riskRecordTitles),
  );
  if (eventRiskTitles.length > 0) summary.push(`本年度新增风险记录：${eventRiskTitles.join('、')}。`);
  if (delayedRiskTitles.length > 0) summary.push(`延迟事项新增风险记录：${unique(delayedRiskTitles).join('、')}。`);
  if (state.promotionRestrictionYears > 0) {
    summary.push(`处分影响期还剩 ${state.promotionRestrictionYears} 年，期间不得晋升。`);
  }
  return summary;
}

function applyDelayedEffects(state: GameState): {
  state: GameState;
  delayedResults: string[];
  riskTitles: string[];
  ending?: EndingTrigger;
} {
  const due = state.delayedEffects
    .filter((d) => !d.applied && d.dueYear <= state.year)
    .sort((a, b) => a.dueYear - b.dueYear || a.id.localeCompare(b.id));
  if (due.length === 0) return { state, delayedResults: [], riskTitles: [] };
  let next = state;
  const delayedResults: string[] = [];
  const riskTitles: string[] = [];
  let ending: EndingTrigger | undefined;
  const appliedIds = new Set<string>();
  for (const item of due) {
    appliedIds.add(item.id);
    if (item.effects && item.effects.length > 0) {
      next = applyEffectsToState(next, item.effects).state;
    }
    if (item.flagsToRemove && item.flagsToRemove.length > 0) {
      next = { ...next, flags: next.flags.filter((f) => !item.flagsToRemove!.includes(f)) };
    }
    if (item.flagsToSet && item.flagsToSet.length > 0) {
      const flags = [...next.flags];
      for (const flag of item.flagsToSet) {
        if (!flags.includes(flag)) flags.push(flag);
      }
      next = { ...next, flags };
    }
    if (item.riskRecord) {
      const added = addRiskRecord(next, item.riskRecord, {
        eventId: item.sourceEventId,
        choiceId: item.sourceChoiceId,
      });
      next = added.state;
      riskTitles.push(item.riskRecord.title);
    }
    if (item.ending) ending = item.ending;
    delayedResults.push(item.resultText);
  }
  next = {
    ...next,
    delayedEffects: next.delayedEffects.map((d) =>
      appliedIds.has(d.id) ? { ...d, applied: true } : d,
    ),
  };
  return { state: next, delayedResults, riskTitles, ending };
}

function buildCareerChangeSummary(
  promotion: AnnualReview['promotion'],
  transferReason: string | undefined,
): string {
  if (promotion.promoted) return promotion.resultReason;
  if (transferReason) return transferReason;
  if (promotion.eligible && !promotion.promoted) {
    return '本年度晋升竞争未通过，留任原职。';
  }
  if (promotion.targetRank === null) return '已处于最高职级，继续履职。';
  return '留任原职。';
}

/**
 * 年末结算：延迟效果 → 年度重点与节奏 → 年龄/年限 → 自然变化 → 风险审查程序 →
 * 年度考核 → 晋升/交流 → 健康与退休判断 → 年度履历与结局。
 */
export function settleYear(input: GameState): GameState {
  if (input.phase !== 'EVENT_RESOLVED') throw new GameRuleError('当前阶段不能进行年度结算。');
  const achievementsBefore = new Set(input.achievements);
  const startRank = input.rank;
  const startDomain = input.domain;
  const startRegionId = input.regionId;
  const startFocus = input.focus;
  const startPace = input.pace;
  let state: GameState = input;

  // 1. 到期延迟效果。
  const delayed = applyDelayedEffects(state);
  state = delayed.state;
  const pendingDelayedEnding = delayed.ending;

  // 2. 年度工作重点与节奏。
  const focusResult = applyFocusAndPace(state, state.rngState);
  state = focusResult.state;
  let rngState = focusResult.rngState;

  // 3. 年龄与年限。
  const startRegionLevel = REGIONS[startRegionId]?.level;
  const grassrootsThisYear =
    startRegionLevel === 'county' ||
    startRegionLevel === 'district' ||
    startDomain === 'grassroots';
  state = {
    ...state,
    age: state.age + 1,
    yearsInSystem: state.yearsInSystem + 1,
    yearsInRank: state.yearsInRank + 1,
    yearsInDomain: state.yearsInDomain + 1,
    grassrootsYears: state.grassrootsYears + (grassrootsThisYear ? 1 : 0),
  };

  // 4. 自然变化。
  state = applyAnnualDrift(state);

  // 5. 到期风险记录进入审查程序。
  const activation = activateDueReviews(state);
  state = activation.state;

  // 6. 年度考核（基于晋升/调任前的治理档案）。
  const governanceAssessed = cloneGovernance(state.governance);
  const assessment: AnnualAssessmentResult = computeAnnualAssessment(
    state,
    focusResult.focusQuality,
    governanceAssessed,
  );

  // 7. 晋升与同级交流。
  const promotionResult = evaluatePromotion(state, assessment.score, rngState);
  state = promotionResult.state;
  rngState = promotionResult.rngState;
  const promotion = promotionResult.evaluation;
  let transferReason: string | undefined;
  if (!promotion.promoted) {
    const transfer = maybeAnnualTransfer(state, rngState);
    state = transfer.state;
    rngState = transfer.rngState;
    if (transfer.transferred) {
      const last = state.careerChanges[state.careerChanges.length - 1];
      if (last && last.type === 'transfer' && last.year === state.year) transferReason = last.reason;
    }
  }

  // 8. 退休年龄与终止判断。
  state = updateRetirementAge(state);
  let trigger: EndingTrigger | undefined;
  if (pendingDelayedEnding) {
    trigger = pendingDelayedEnding;
  } else if (state.personal.health <= BALANCE.retirement.healthExitThreshold) {
    trigger = {
      reason: 'health',
      title: '身心透支',
      detail: '长期高强度工作与健康透支，使你不得不提前离开公职岗位。',
    };
  } else if (state.personal.stress >= BALANCE.retirement.severeStressThreshold) {
    trigger = {
      reason: 'health',
      title: '身心透支',
      detail: '长期压力累积至极限，身心状态已无法支撑继续履职，你不得不提前离开公职岗位。',
    };
  } else if (state.age >= state.retirementAge) {
    trigger = {
      reason: 'retirement',
      detail: '达到游戏设定的退休年龄，你离开公职岗位，职业生涯画上句号。',
    };
  }

  const eventTitles = currentYearEventTitles(state);
  const riskActivated = activation.activated;
  const riskSummary = buildRiskSummary(state, delayed.riskTitles, riskActivated);
  let careerChangeSummary = buildCareerChangeSummary(promotion, transferReason);

  const focus: FocusId = startFocus ?? 'learning';
  const pace: PaceId = startPace ?? 'balanced';
  const record: YearRecord = {
    year: state.year,
    calendarYear: state.calendarYear,
    ageAfter: state.age,
    rankBefore: startRank,
    rankAfter: state.rank,
    rankNameAfter: RANK_NAMES[state.rank],
    domainBefore: startDomain,
    domainAfter: state.domain,
    regionId: state.regionId,
    positionTitle: state.positionTitle,
    focus,
    pace,
    score: assessment.score,
    grade: assessment.grade,
    dimensions: assessment.dimensions,
    reasons: assessment.reasons,
    governanceBefore: cloneGovernance(state.governanceStart),
    governanceAfter: cloneGovernance(governanceAssessed),
    performance: state.metrics.performance,
    health: state.personal.health,
    stress: state.personal.stress,
    family: state.personal.family,
    finance: state.personal.finance,
    abilities: { ...state.abilities },
    eventTitles,
    delayedResults: delayed.delayedResults,
    careerChange: careerChangeSummary,
    riskReview: riskSummary.length > 0 ? riskSummary.join(' ') : undefined,
    endingReason: trigger?.reason,
  };

  // 9. 先写入年度履历，再创建结局（结局的平均分与回顾需要包含本年度）。
  state = { ...state, history: [...state.history, record] };

  if (trigger) {
    state = createEndingState(state, trigger, state.year);
    const ending = state.ending!;
    const finalSummary = `${ending.primaryTitle}：${ending.detail}`;
    careerChangeSummary = finalSummary;
    const lastIndex = state.history.length - 1;
    state = {
      ...state,
      history: state.history.map((r, index) =>
        index === lastIndex
          ? { ...r, careerChange: finalSummary, endingReason: ending.reason }
          : r,
      ),
    };
  } else {
    state = applyAchievements(state).state;
  }

  const newAchievements = state.achievements.filter((id) => !achievementsBefore.has(id));
  const endingReady = Boolean(state.ending);

  const review: AnnualReview = {
    year: state.year,
    calendarYear: state.calendarYear,
    ageAfter: state.age,
    focus,
    pace,
    score: assessment.score,
    grade: assessment.grade,
    dimensions: assessment.dimensions,
    reasons: assessment.reasons,
    governanceBefore: cloneGovernance(state.history[state.history.length - 1]?.governanceBefore ?? state.governanceStart),
    governanceAfter: cloneGovernance(governanceAssessed),
    focusSummary: focusResult.focusSummary,
    focusQuality: focusResult.focusQuality,
    eventTitles,
    delayedResults: delayed.delayedResults,
    riskSummary,
    promotion,
    careerChange: careerChangeSummary,
    newAchievements,
    endingReady,
    nextYearAvailable: !endingReady,
    retirementAge: state.retirementAge,
  };

  return {
    ...state,
    rngState,
    annualReview: review,
    phase: 'ANNUAL_REVIEW',
    currentResolution: undefined,
    currentEventId: undefined,
    pendingEvents: [],
    pendingEnding: undefined,
  };
}

function nextYear(state: GameState): GameState {
  if (state.phase !== 'ANNUAL_REVIEW') throw new GameRuleError('当前阶段不能进入下一年。');
  if (state.ending) throw new GameRuleError('职业生涯已经结束，不能进入下一年。');
  return {
    ...state,
    year: state.year + 1,
    calendarYear: state.calendarYear + 1,
    phase: 'YEAR_START',
    focus: undefined,
    pace: undefined,
    governanceStart: cloneGovernance(state.governance),
    pendingEvents: [],
    currentEventId: undefined,
    currentResolution: undefined,
    annualReview: undefined,
    pendingEnding: undefined,
  };
}

function resign(state: GameState): GameState {
  if (state.phase !== 'YEAR_START' && state.phase !== 'ANNUAL_REVIEW') {
    throw new GameRuleError('当前阶段不能申请辞去公职，请先处理完手头事件。');
  }
  if (state.ending) throw new GameRuleError('职业生涯已经结束。');
  const yearsServed = state.phase === 'YEAR_START' ? state.yearsInSystem : state.year;
  return finalizeEndingNow(
    state,
    {
      reason: 'resignation',
      title: '主动转身',
      detail: '你主动选择结束公职生涯，把时间转向新的生活。',
    },
    yearsServed,
  );
}

export function reduceGame(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'START_YEAR':
      return beginYear(state, action.focus, action.pace);
    case 'CHOOSE_OPTION': {
      assertPhase(state, ['EVENT_PENDING']);
      return resolveEventChoice(state, action.choiceId);
    }
    case 'CONTINUE': {
      assertPhase(state, ['EVENT_RESOLVED']);
      return continueAfterResult(state);
    }
    case 'NEXT_YEAR': {
      assertPhase(state, ['ANNUAL_REVIEW']);
      return nextYear(state);
    }
    case 'VIEW_ENDING': {
      assertPhase(state, ['ANNUAL_REVIEW']);
      if (!state.ending) throw new GameRuleError('当前还没有可查看的结局。');
      return { ...state, phase: 'ENDING', currentResolution: undefined };
    }
    case 'RESIGN':
      return resign(state);
    default:
      throw new GameRuleError('未知的游戏操作。');
  }
}

/** 供界面使用的安全入口：不抛出异常，返回中文错误信息。 */
export function applyGameAction(state: GameState, action: GameAction): ActionResult {
  try {
    return { ok: true, state: reduceGame(state, action) };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : '操作失败，请稍后再试。',
    };
  }
}

/** useReducer 使用的安全 reducer；界面在派发前会先校验并提示错误。 */
export function gameReducer(state: GameState | null, action: GameAction): GameState | null {
  if (!state) return state;
  const result = applyGameAction(state, action);
  return result.ok && result.state ? result.state : state;
}

export function canResign(state: GameState): boolean {
  return (state.phase === 'YEAR_START' || state.phase === 'ANNUAL_REVIEW') && !state.ending;
}

export function currentCalendarLabel(state: GameState): string {
  return `${state.calendarYear} 年 · 第 ${state.year} 年`;
}

export function eventQueueLength(state: GameState): number {
  return (state.currentEventId ? 1 : 0) + state.pendingEvents.length;
}
