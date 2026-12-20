import { describe, expect, it } from 'vitest';
import { ALL_EVENTS, EVENT_MAP } from '../../src/data/events';
import { FOCUS_ORDER } from '../../src/data/focuses';
import { applyEffectsToState, clamp } from '../../src/domain/effects';
import { evaluatePromotion, evaluatePromotionQualification, recentWeightedAverage } from '../../src/domain/promotion';
import { createInitialState } from '../../src/domain/initialState';
import { applyGameAction, reduceGame, settleYear } from '../../src/domain/engine';
import { getCurrentEvent, getEnabledChoices, selectYearEvents } from '../../src/domain/events';
import { validateGameState } from '../../src/domain/validators';
import type { GameState } from '../../src/domain/types';
import { act, makeSetup, makeState, pickChoice, pickFocus, pickPace, play, stateWithHighPerformance } from '../helpers';

describe('初始状态与角色创建', () => {
  it('默认角色满足所有初始约束且存档校验通过', () => {
    const created = createInitialState(makeSetup());
    expect(created.ok).toBe(true);
    expect(created.state).toBeTruthy();
    const state = created.state!;
    expect(state.phase).toBe('YEAR_START');
    expect(state.year).toBe(1);
    expect(state.rank).toBe(0);
    expect(state.age).toBe(23);
    expect(state.abilities.professional).toBeGreaterThanOrEqual(30);
    expect(validateGameState(state)).toEqual([]);
    expect(state.careerChanges[0]?.type).toBe('initial');
  });

  it('非法能力点分配被阻止：总和不足、单项超限、预设篡改', () => {
    const base = makeSetup();
    const under = createInitialState({ ...base, abilityPoints: { ...base.abilityPoints, professional: 9 } });
    expect(under.ok).toBe(false);
    expect(under.errors.join(' ')).toContain('总和');
    const over = createInitialState({ ...base, abilityPoints: { ...base.abilityPoints, professional: 21, massWork: 1 } });
    expect(over.ok).toBe(false);
    const tamperedPreset = createInitialState({ ...base, abilityPoints: { ...base.abilityPoints, professional: base.abilityPoints.professional + 1, massWork: base.abilityPoints.massWork - 1 } });
    expect(tamperedPreset.ok).toBe(false);
    expect(tamperedPreset.errors.join(' ')).toContain('预设身份');
  });

  it('自定义身份允许重新分配能力点并选择匹配的初始地区', () => {
    const base = makeSetup();
    const custom = createInitialState({
      ...base,
      presetId: 'custom',
      initialScope: 'province',
      initialRegionId: 'province',
      initialDomain: 'coordination',
      abilityPoints: { professional: 20, execution: 10, coordination: 10, judgment: 10, learning: 5, massWork: 5 },
    });
    expect(custom.ok).toBe(true);
    expect(custom.state?.setup.presetId).toBe('custom');
    const mismatch = createInitialState({ ...base, presetId: 'custom', initialScope: 'county', initialRegionId: 'province' });
    expect(mismatch.ok).toBe(false);
  });
});

describe('年度推进与事件结算', () => {
  it('同一种子、同一决策序列的两次重放完全一致', () => {
    const setup = makeSetup({ seed: 'REPLAY-SEED-01', timeMode: 'quick' });
    const a = createInitialState(setup, { gameId: 'replay-a' });
    const b = createInitialState(setup, { gameId: 'replay-b' });
    expect(a.ok && b.ok).toBe(true);
    const playA = play(a.state!);
    const playB = play(b.state!);
    expect(playA.ending).toBeTruthy();
    expect(playB.ending).toBeTruthy();
    expect(playA.ending?.primaryTitle).toBe(playB.ending?.primaryTitle);
    expect(playA.ending?.yearsServed).toBe(playB.ending?.yearsServed);
    expect(playA.ending?.scores).toEqual(playB.ending?.scores);
    expect(playA.history.map((r) => [r.year, r.score, r.grade])).toEqual(playB.history.map((r) => [r.year, r.score, r.grade]));
    expect(playA.decisionLog.map((d) => [d.year, d.eventId, d.choiceId])).toEqual(playB.decisionLog.map((d) => [d.year, d.eventId, d.choiceId]));
    expect(playA.completedChains).toEqual(playB.completedChains);
  });

  it('完整流程可以从入职推进到结局，且每年最多晋升一级', () => {
    const state = makeState({ seed: 'FULL-FLOW-02', timeMode: 'quick' });
    const final = play(state, { choiceMode: 'safe' });
    expect(final.phase).toBe('ENDING');
    expect(final.ending).toBeTruthy();
    expect(final.history.length).toBeGreaterThan(0);
    expect(validateGameState(final)).toEqual([]);
    for (const record of final.history) {
      expect(record.rankAfter - record.rankBefore).toBeLessThanOrEqual(1);
      expect(record.rankAfter).toBeGreaterThanOrEqual(record.rankBefore);
    }
    for (let i = 1; i < final.history.length; i += 1) {
      expect(final.history[i].year).toBe(final.history[i - 1].year + 1);
    }
  });

  it('事件选择完成后进入结果阶段，重复派发不会重复奖励', () => {
    let state = makeState({ seed: 'DOUBLE-DISPATCH-01' });
    state = act(state, { type: 'START_YEAR', focus: 'economy', pace: 'balanced' });
    const event = getCurrentEvent(state)!;
    const choice = getEnabledChoices(state, event)[0];
    expect(choice).toBeTruthy();
    const resolved = act(state, { type: 'CHOOSE_OPTION', choiceId: choice.id });
    expect(resolved.phase).toBe('EVENT_RESOLVED');
    expect(resolved.triggeredEvents[event.id]?.count).toBe(1);
    expect(() => reduceGame(resolved, { type: 'CHOOSE_OPTION', choiceId: choice.id })).toThrow();
    const second = applyGameAction(resolved, { type: 'CHOOSE_OPTION', choiceId: choice.id });
    expect(second.ok).toBe(false);
    expect(resolved.triggeredEvents[event.id]?.count).toBe(1);
    expect(resolved.phase).toBe('EVENT_RESOLVED');
  });

  it('事件结果只能确认一次，阶段守卫阻止非法操作', () => {
    let state = makeState({ seed: 'CONTINUE-GUARD-01' });
    expect(applyGameAction(state, { type: 'NEXT_YEAR' }).ok).toBe(false);
    state = act(state, { type: 'START_YEAR', focus: 'economy', pace: 'balanced' });
    expect(applyGameAction(state, { type: 'CONTINUE' }).ok).toBe(false);
    expect(applyGameAction(state, { type: 'NEXT_YEAR' }).ok).toBe(false);
    const choice = getEnabledChoices(state, getCurrentEvent(state)!)[0];
    state = act(state, { type: 'CHOOSE_OPTION', choiceId: choice.id });
    const next = act(state, { type: 'CONTINUE' });
    expect(['EVENT_PENDING', 'ANNUAL_REVIEW']).toContain(next.phase);
    expect(applyGameAction(next, { type: 'CHOOSE_OPTION', choiceId: 'a' }).ok).toBe(next.phase === 'EVENT_PENDING');
  });

  it('年度开局必须选择合法的工作重点与节奏', () => {
    const state = makeState({ seed: 'FOCUS-GUARD-01' });
    expect(applyGameAction(state, { type: 'START_YEAR', focus: 'invalid' as any, pace: 'balanced' }).ok).toBe(false);
    expect(applyGameAction(state, { type: 'START_YEAR', focus: 'economy', pace: 'invalid' as any }).ok).toBe(false);
    expect(state.phase).toBe('YEAR_START');
  });
});

describe('晋升资格与概率', () => {
  it('年龄与任职年限不足时不能晋升', () => {
    const state = stateWithHighPerformance(makeState({ seed: 'PROMO-YOUNG-01' }));
    const young = { ...state, age: 23, yearsInRank: 1 };
    const qualification = evaluatePromotionQualification(young, 95);
    expect(qualification.eligible).toBe(false);
    expect(qualification.reasons.join(' ')).toContain('年龄');
    expect(qualification.reasons.join(' ')).toContain('任职年限');
    const result = evaluatePromotion(young, 95, 12345);
    expect(result.evaluation.promoted).toBe(false);
    expect(result.evaluation.probability).toBe(0);
    expect(result.state.rank).toBe(0);
  });

  it('满足资格且机会合适时可以晋升，并正确重置本级任职年限', () => {
    const base = stateWithHighPerformance(makeState({ seed: 'PROMO-REACH-01', difficulty: 'easy' }));
    const ready: GameState = {
      ...base,
      age: 30,
      yearsInRank: 2,
      yearsInSystem: 8,
      yearsInDomain: 8,
      distinctDomains: ['grassroots'],
      completedChains: [],
      promotionCooldown: 0,
      promotionRestrictionYears: 0,
      activeReview: undefined,
    };
    const qualification = evaluatePromotionQualification(ready, 92);
    expect(qualification.eligible, qualification.reasons.join('；')).toBe(true);
    let promotedState: GameState | undefined;
    let promoted = false;
    for (let rng = 1; rng < 20000; rng += 1) {
      const result = evaluatePromotion(ready, 92, rng);
      if (result.evaluation.promoted) {
        promoted = true;
        promotedState = result.state;
        break;
      }
    }
    expect(promoted).toBe(true);
    expect(promotedState!.rank).toBe(1);
    expect(promotedState!.yearsInRank).toBe(0);
    expect(promotedState!.stats.promotions).toBe(1);
    const lastChange = promotedState!.careerChanges[promotedState!.careerChanges.length - 1];
    expect(lastChange.type).toBe('promotion');
    expect(lastChange.toRank).toBe(1);
  });

  it('近期考核按最近 3 年加权，新记录权重更高', () => {
    const state = makeState({ seed: 'RECENT-AVG-01' });
    const withHistory: GameState = {
      ...state,
      history: [
        { ...state.history[0] } as any,
        { ...state.history[0], year: 1, score: 70 } as any,
        { ...state.history[0], year: 2, score: 80 } as any,
      ],
    };
    expect(recentWeightedAverage(withHistory, 90)).toBeCloseTo(83, 5);
  });

  it('高层级需要跨领域履历与完整事件链', () => {
    const base = stateWithHighPerformance(makeState({ seed: 'PROMO-BREADTH-01' }));
    const rank4: GameState = {
      ...base,
      rank: 4,
      age: 40,
      yearsInRank: 5,
      yearsInSystem: 15,
      distinctDomains: ['grassroots'],
      completedChains: [],
    };
    const qualification = evaluatePromotionQualification(rank4, 95);
    expect(qualification.eligible).toBe(false);
    expect(qualification.reasons.join(' ')).toContain('跨岗位领域');
    expect(qualification.reasons.join(' ')).toContain('完整事件链');
  });

  it('处分影响期内不得晋升', () => {
    const base = stateWithHighPerformance(makeState({ seed: 'PROMO-RESTRICT-01' }));
    const restricted: GameState = {
      ...base,
      age: 30,
      yearsInRank: 2,
      yearsInSystem: 8,
      distinctDomains: ['grassroots'],
      promotionRestrictionYears: 1,
    };
    const qualification = evaluatePromotionQualification(restricted, 92);
    expect(qualification.eligible).toBe(false);
    expect(qualification.reasons.join(' ')).toContain('处分影响期');
    const result = evaluatePromotion(restricted, 92, 1);
    expect(result.evaluation.probability).toBe(0);
    expect(result.evaluation.promoted).toBe(false);
    expect(result.state.promotionRestrictionYears).toBe(0);
  });
});

describe('退休、终局锁定与边界', () => {
  it('达到退休年龄时职业生涯结束，不能进入下一年', () => {
    const base = makeState({ seed: 'RETIRE-01' });
    const nearRetirement: GameState = {
      ...base,
      rank: 2,
      age: base.retirementAge - 1,
      phase: 'EVENT_RESOLVED',
      focus: 'learning',
      pace: 'recovery',
      personal: { ...base.personal, health: 80, stress: 30 },
    };
    const settled = settleYear(nearRetirement);
    expect(settled.age).toBe(60);
    expect(settled.ending?.reason).toBe('retirement');
    expect(settled.ending?.primaryTitle).toBe('基层退休');
    expect(settled.phase).toBe('ANNUAL_REVIEW');
    expect(validateGameState(settled)).toEqual([]);
    const nextYear = applyGameAction(settled, { type: 'NEXT_YEAR' });
    expect(nextYear.ok).toBe(false);
    const viewed = act(settled, { type: 'VIEW_ENDING' });
    expect(viewed.phase).toBe('ENDING');
    expect(applyGameAction(viewed, { type: 'NEXT_YEAR' }).ok).toBe(false);
    expect(applyGameAction(viewed, { type: 'CHOOSE_OPTION', choiceId: 'a' }).ok).toBe(false);
    expect(() => reduceGame(viewed, { type: 'RESIGN' })).toThrow();
  });

  it('健康或长期压力触发提前退出，并锁定状态', () => {
    const base = makeState({ seed: 'HEALTH-EXIT-01' });
    const exhausted: GameState = {
      ...base,
      phase: 'EVENT_RESOLVED',
      focus: 'learning',
      pace: 'balanced',
      personal: { ...base.personal, health: 14, stress: 90 },
    };
    const settled = settleYear(exhausted);
    expect(settled.ending?.reason).toBe('health');
    expect(settled.ending?.primaryTitle).toBe('身心透支');
    expect(settled.phase).toBe('ANNUAL_REVIEW');
    const ending = act(settled, { type: 'VIEW_ENDING' });
    expect(ending.phase).toBe('ENDING');
    expect(applyGameAction(ending, { type: 'RESUME' as any }).ok).toBe(false);
  });

  it('主动辞职立即结束职业生涯，不能再推进', () => {
    let state = makeState({ seed: 'RESIGN-01' });
    const resigned = act(state, { type: 'RESIGN' });
    expect(resigned.phase).toBe('ENDING');
    expect(resigned.ending?.reason).toBe('resignation');
    expect(resigned.ending?.primaryTitle).toBe('主动转身');
    expect(resigned.ending?.yearsServed).toBe(0);
    expect(validateGameState(resigned)).toEqual([]);
    expect(applyGameAction(resigned, { type: 'NEXT_YEAR' }).ok).toBe(false);
  });

  it('健康、压力、能力、治理等数值始终夹在 0–100，且拒绝非有限数', () => {
    let state = makeState({ seed: 'BOUNDS-01' });
    const extreme = applyEffectsToState(state, [
      { key: 'personal.health', amount: -1000 },
      { key: 'personal.stress', amount: 1000 },
      { key: 'personal.family', amount: -1000 },
      { key: 'metrics.performance', amount: 1000 },
      { key: 'ability.professional', amount: 1000 },
      { key: 'governance.ecology', amount: -1000 },
      { key: 'personal.finance', amount: Number.NaN },
      { key: 'personal.risk', amount: Number.POSITIVE_INFINITY },
    ]).state;
    expect(extreme.personal.health).toBe(0);
    expect(extreme.personal.stress).toBe(100);
    expect(extreme.personal.family).toBe(0);
    expect(extreme.metrics.performance).toBe(100);
    expect(extreme.abilities.professional).toBe(100);
    expect(extreme.governance.ecology).toBe(0);
    expect(Number.isFinite(extreme.personal.finance)).toBe(true);
    expect(Number.isFinite(extreme.personal.risk)).toBe(true);
    expect(clamp(Number.NaN, 0, 100)).toBe(0);
    state = extreme;
    expect(validateGameState(state)).toEqual([]);
  });

  it('年龄增长时退休年龄、健康与压力在合理范围内', () => {
    const base = makeState({ seed: 'AGING-01' });
    const old: GameState = {
      ...base,
      age: 59,
      phase: 'EVENT_RESOLVED',
      focus: 'learning',
      pace: 'recovery',
      personal: { ...base.personal, health: 80, stress: 30 },
    };
    const settled = settleYear(old);
    expect(settled.ending?.reason).toBe('retirement');
    expect(settled.personal.health).toBeGreaterThan(0);
    expect(settled.personal.health).toBeLessThanOrEqual(100);
    expect(settled.personal.stress).toBeLessThanOrEqual(100);
  });
});

describe('事件池、回退与延迟效果', () => {
  it('没有可用事件时回退到日常履职事件，而不是卡死', () => {
    const base = makeState({ seed: 'FALLBACK-01' });
    const allTriggered: GameState = {
      ...base,
      year: 10,
      age: 32,
      activeReview: undefined,
      pendingChains: [],
      triggeredEvents: Object.fromEntries(ALL_EVENTS.map((event) => [event.id, { count: 1, lastYear: 10 }])),
    };
    const selection = selectYearEvents(allTriggered);
    expect(selection.queue).toEqual(['__daily__']);
    expect(selection.queue.length).toBeGreaterThan(0);
    const started = act(allTriggered, { type: 'START_YEAR', focus: 'learning', pace: 'balanced' });
    expect(started.currentEventId).toBe('__daily__');
    expect(started.phase).toBe('EVENT_PENDING');
    const event = getCurrentEvent(started)!;
    expect(event.id).toBe('__daily__');
    expect(getEnabledChoices(started, event).length).toBeGreaterThan(0);
  });

  it('事件链后续事件到期后才进入事件队列', () => {
    const base = makeState({ seed: 'CHAIN-DUE-01' });
    const withChain: GameState = {
      ...base,
      pendingChains: [{ chainId: 'chain_community', eventId: 'gr_02', dueYear: base.year + 1, stage: 2, total: 3 }],
    };
    const firstYear = selectYearEvents(withChain);
    expect(firstYear.queue).not.toContain('gr_02');
    const nextYear: GameState = { ...withChain, year: base.year + 1, age: base.age + 1 };
    const secondYear = selectYearEvents(nextYear);
    expect(secondYear.queue[0]).toBe('gr_02');
    expect(secondYear.pendingChains.some((c) => c.eventId === 'gr_02')).toBe(false);
  });

  it('延迟效果不提前执行、不重复执行', () => {
    const base = makeState({ seed: 'DELAY-01' });
    const startFinance = base.personal.finance;
    let state: GameState = {
      ...base,
      rank: 8,
      focus: 'economy',
      pace: 'balanced',
      phase: 'EVENT_RESOLVED',
      delayedEffects: [
        {
          id: 'delayed-test',
          delayYears: 2,
          dueYear: base.year + 2,
          resultText: '延迟效果测试',
          effects: [{ key: 'personal.finance', amount: 10 }],
          applied: false,
          sourceEventId: 'gr_13',
          sourceChoiceId: 'a',
        },
      ],
    };
    state = settleYear(state);
    expect(state.year).toBe(1);
    expect(state.personal.finance).toBeCloseTo(startFinance, 5);
    expect(state.delayedEffects[0].applied).toBe(false);
    state = act(state, { type: 'NEXT_YEAR' });
    state = settleYear({ ...state, phase: 'EVENT_RESOLVED', focus: 'economy', pace: 'balanced' });
    expect(state.year).toBe(2);
    expect(state.personal.finance).toBeCloseTo(startFinance, 5);
    expect(state.delayedEffects[0].applied).toBe(false);
    state = act(state, { type: 'NEXT_YEAR' });
    state = settleYear({ ...state, phase: 'EVENT_RESOLVED', focus: 'economy', pace: 'balanced' });
    expect(state.year).toBe(3);
    expect(state.personal.finance).toBeCloseTo(startFinance + 10, 5);
    expect(state.delayedEffects[0].applied).toBe(true);
    state = act(state, { type: 'NEXT_YEAR' });
    state = settleYear({ ...state, phase: 'EVENT_RESOLVED', focus: 'economy', pace: 'balanced' });
    expect(state.personal.finance).toBeCloseTo(startFinance + 10, 5);
    expect(state.delayedEffects[0].applied).toBe(true);
  });

  it('一年内队列不会重复出现同一事件', () => {
    const state = makeState({ seed: 'NO-DUP-01' });
    const started = act(state, { type: 'START_YEAR', focus: 'economy', pace: 'balanced' });
    const queue = [started.currentEventId, ...started.pendingEvents].filter(Boolean);
    expect(new Set(queue).size).toBe(queue.length);
    expect(queue.length).toBeLessThanOrEqual(2);
  });

  it('快速模式每年最多一个主要事件，但仍执行年度结算与风险流程', () => {
    let state = makeState({ seed: 'QUICK-MODE-01', timeMode: 'quick' });
    state = act(state, { type: 'START_YEAR', focus: 'economy', pace: 'balanced' });
    const main = [state.currentEventId, ...state.pendingEvents].filter((id) => id && id !== '__review__');
    expect(main.length).toBeLessThanOrEqual(1);
    const choice = pickChoice(state, 'safe');
    state = act(state, { type: 'CHOOSE_OPTION', choiceId: choice.id });
    state = act(state, { type: 'CONTINUE' });
    expect(state.phase).toBe('ANNUAL_REVIEW');
    expect(state.annualReview).toBeTruthy();
    expect(state.history.length).toBe(1);
  });

  it('跨年度事件链按到期年份推进，并在最后一个节点完成后记入履历', () => {
    let state = makeState({ seed: 'CHAIN-COMPLETE-01', timeMode: 'quick' });
    state = {
      ...state,
      currentEventId: 'gr_01',
      phase: 'EVENT_PENDING',
      pendingEvents: [],
      focus: 'economy',
      pace: 'balanced',
      annualReview: undefined,
    };
    let resolved = act(state, { type: 'CHOOSE_OPTION', choiceId: 'a' });
    expect(resolved.pendingChains.some((c) => c.eventId === 'gr_02' && c.dueYear === 2)).toBe(true);
    state = act(resolved, { type: 'CONTINUE' });
    expect(state.phase).toBe('ANNUAL_REVIEW');
    state = act(state, { type: 'NEXT_YEAR' });
    state = act(state, { type: 'START_YEAR', focus: 'economy', pace: 'balanced' });
    expect(state.currentEventId).toBe('gr_02');
    resolved = act(state, { type: 'CHOOSE_OPTION', choiceId: 'a' });
    state = act(resolved, { type: 'CONTINUE' });
    state = act(state, { type: 'NEXT_YEAR' });
    state = act(state, { type: 'START_YEAR', focus: 'economy', pace: 'balanced' });
    expect(state.currentEventId).toBe('gr_03');
    resolved = act(state, { type: 'CHOOSE_OPTION', choiceId: 'a' });
    expect(resolved.completedChains).toContain('chain_community');
    expect(resolved.stats.chainCompletions).toBeGreaterThanOrEqual(1);
    expect(resolved.completedChains.length).toBeGreaterThanOrEqual(1);
  });
});
