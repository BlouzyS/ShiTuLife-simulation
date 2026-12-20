import { describe, expect, it } from 'vitest';
import { addRiskRecord, activateDueReviews, buildReviewEvent, getRiskLevel, resolveReviewChoice } from '../../src/domain/risk';
import { applyGameAction, settleYear } from '../../src/domain/engine';
import { getCurrentEvent, getEnabledChoices } from '../../src/domain/events';
import { validateGameState } from '../../src/domain/validators';
import type { GameState } from '../../src/domain/types';
import { act, makeState, play } from '../helpers';

function withRecord(severity: 1 | 2 | 3, kind: 'misconduct' | 'failure' | 'procedure' = 'misconduct'): GameState {
  const base = makeState({ seed: `RISK-${severity}-${kind}` });
  const added = addRiskRecord(base, {
    kind,
    severity,
    title: `测试记录-${severity}`,
    detail: '用于测试的风险记录。',
  });
  return added.state;
}

function withReview(severity: 1 | 2 | 3, kind: 'misconduct' | 'failure' | 'procedure' = 'misconduct'): GameState {
  const state = withRecord(severity, kind);
  const dueYear = state.riskRecords[0].dueYear;
  const atDue: GameState = {
    ...state,
    year: Math.max(state.year, dueYear),
    age: state.age + Math.max(0, dueYear - state.year),
  };
  const activated = activateDueReviews(atDue);
  if (!activated.activated) throw new Error('测试前置条件失败：记录未到期');
  return {
    ...activated.state,
    year: activated.state.year + 1,
    age: activated.state.age + 1,
    phase: 'EVENT_PENDING',
    currentEventId: '__review__',
    focus: 'economy',
    pace: 'balanced',
  };
}

describe('风险记录与审查程序', () => {
  it('具体风险记录进入记录状态，并按严重程度安排到期年份', () => {
    const state = withRecord(2);
    expect(state.riskRecords).toHaveLength(1);
    expect(state.riskRecords[0].status).toBe('recorded');
    expect(state.riskRecords[0].dueYear).toBe(state.year + 1);
    expect(state.riskStatus).toBe('rectification');
    expect(getRiskLevel(state.personal.risk).label).toBe('低');
  });

  it('只有到期记录才进入审查程序；审查谈话在下一年的队列中', () => {
    const state = withRecord(2);
    const beforeDue = activateDueReviews(state).state;
    expect(beforeDue.activeReview).toBeUndefined();
    const nextYear = { ...state, year: state.year + 1, age: state.age + 1 };
    const activated = activateDueReviews(nextYear);
    expect(activated.activated).toBe(true);
    expect(activated.state.activeReview?.recordIds).toEqual([state.riskRecords[0].id]);
    expect(activated.state.riskRecords[0].status).toBe('under_review');
    expect(activated.state.activeReview?.dueYear).toBe(nextYear.year + 1);
    expect(activated.state.riskStatus).toBe('review');
    const review = buildReviewEvent(activated.state);
    expect(review.id).toBe('__review__');
    expect(review.choices.map((c) => c.id)).toEqual(['cooperate', 'remedy', 'conceal']);
    expect(review.choices.length).toBeGreaterThanOrEqual(2);
  });

  it('轻度记录配合核实后以整改结案，历史记录保留', () => {
    const state = withReview(1);
    const result = resolveReviewChoice(state, 'cooperate');
    expect(result.ending).toBeUndefined();
    expect(result.state.activeReview).toBeUndefined();
    expect(result.state.riskRecords[0].status).toBe('rectified');
    expect(result.state.riskRecords[0].resolvedYear).toBe(state.year);
    expect(result.state.riskRecords).toHaveLength(1);
    expect(result.state.riskStatus).toBe('normal');
    expect(result.state.careerChanges[result.state.careerChanges.length - 1].type).toBe('rectification');
  });

  it('较严重记录配合核实后受到处分，设置影响期并保留记录', () => {
    const state = withReview(2);
    const result = resolveReviewChoice(state, 'cooperate');
    expect(result.ending).toBeUndefined();
    expect(result.state.riskRecords[0].status).toBe('sanctioned');
    expect(result.state.promotionRestrictionYears).toBe(2);
    expect(result.state.stats.sanctions).toBe(1);
    expect(result.state.riskStatus).toBe('concluded');
    expect(result.state.careerChanges[result.state.careerChanges.length - 1].type).toBe('sanction');
  });

  it('主动说明并纠正可对二级问题从轻处理', () => {
    const state = withReview(2);
    const result = resolveReviewChoice(state, 'remedy');
    expect(result.ending).toBeUndefined();
    expect(result.state.promotionRestrictionYears).toBe(1);
    expect(result.state.riskRecords[0].status).toBe('sanctioned');
  });

  it('严重违规记录配合核实后进入落马结局，而不是随机落马', () => {
    const state = withReview(3, 'misconduct');
    const result = resolveReviewChoice(state, 'cooperate');
    expect(result.ending?.reason).toBe('disgrace');
    expect(result.state.pendingEnding?.reason).toBe('disgrace');
    expect(result.state.riskRecords[0].status).toBe('serious_violation');
    expect(result.state.riskStatus).toBe('concluded');
  });

  it('严重失职记录进入重大失职离任结局', () => {
    const state = withReview(3, 'failure');
    const result = resolveReviewChoice(state, 'cooperate');
    expect(result.ending?.reason).toBe('major_failure');
    expect(result.state.riskRecords[0].status).toBe('major_failure');
  });

  it('隐瞒关键事实会形成对抗审查的新记录，并导致职业生涯终止', () => {
    const state = withReview(1);
    const before = state.riskRecords.length;
    const result = resolveReviewChoice(state, 'conceal');
    expect(result.ending?.reason).toBe('disgrace');
    expect(result.state.riskRecords).toHaveLength(before + 1);
    const added = result.state.riskRecords[result.state.riskRecords.length - 1];
    expect(added.title).toBe('对抗组织审查');
    expect(added.severity).toBe(3);
    expect(result.state.riskStatus).toBe('concluded');
  });

  it('没有进行中的审查时不能凭空产生审查结论', () => {
    const state = makeState({ seed: 'NO-REVIEW-01' });
    expect(() => resolveReviewChoice(state, 'cooperate')).toThrow();
    expect(state.ending).toBeUndefined();
    expect(state.riskRecords).toHaveLength(0);
  });

  it('没有风险记录的干净游玩不会进入落马或重大失职结局', () => {
    const state = makeState({ seed: 'CLEAN-PLAY-01', timeMode: 'quick' });
    const final = play(state, { choiceMode: 'safe' });
    expect(final.ending).toBeTruthy();
    expect(['disgrace', 'major_failure']).not.toContain(final.ending?.reason);
    expect(final.riskRecords.every((record) => record.severity < 2)).toBe(true);
  });

  it('审查事件通过引擎结算后，可确认结果并锁定结局', () => {
    const state = withReview(3, 'misconduct');
    const started = { ...state, currentEventId: '__review__', phase: 'EVENT_PENDING' as const };
    const event = getCurrentEvent(started);
    expect(event?.id).toBe('__review__');
    const choices = getEnabledChoices(started, event!);
    expect(choices.some((choice) => choice.id === 'cooperate')).toBe(true);
    const resolved = act(started, { type: 'CHOOSE_OPTION', choiceId: 'cooperate' });
    expect(resolved.phase).toBe('EVENT_RESOLVED');
    expect(resolved.pendingEnding?.reason).toBe('disgrace');
    const ended = act(resolved, { type: 'CONTINUE' });
    expect(ended.phase).toBe('ENDING');
    expect(ended.ending?.reason).toBe('disgrace');
    expect(ended.ending?.primaryTitle).toBe('落马');
    expect(validateGameState(ended)).toEqual([]);
  });

  it('风险数值下降不会删除历史记录', () => {
    const base = withRecord(1);
    const state: GameState = {
      ...base,
      phase: 'EVENT_RESOLVED',
      focus: 'learning',
      pace: 'recovery',
      personal: { ...base.personal, risk: 40 },
    };
    const settled = settleYear(state);
    expect(settled.personal.risk).toBeLessThan(40);
    expect(settled.riskRecords).toHaveLength(1);
    expect(settled.riskRecords[0].title).toContain('测试记录');
  });
});
