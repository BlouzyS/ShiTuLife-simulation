import { describe, expect, it } from 'vitest';
import { buildChartSeries } from '../../src/domain/analytics';
import { buildEnding, primaryEndingTitle, buildAdditionalEvaluations } from '../../src/domain/endings';
import { createEndingState } from '../../src/domain/engine';
import type { GameState, Rank } from '../../src/domain/types';
import { makeState, play } from '../helpers';

function retiredState(rank: Rank): GameState {
  return makeState({ seed: `ENDING-RANK-${rank}` }, (state) => ({
    ...state,
    rank,
    age: 60,
    yearsInSystem: 35,
    careerChanges: [
      ...state.careerChanges,
      {
        year: 20,
        calendarYear: state.calendarYear + 19,
        age: 42,
        type: 'promotion',
        fromRank: Math.max(0, rank - 1) as Rank,
        toRank: rank,
        fromDomain: state.domain,
        toDomain: state.domain,
        fromRegionId: state.regionId,
        toRegionId: state.regionId,
        reason: '测试晋升',
      },
    ],
  }));
}

describe('结局标题与附加评价', () => {
  it('按最终职级生成各等级退休结局', () => {
    expect(primaryEndingTitle('retirement', 8)).toBe('正部级退休');
    expect(primaryEndingTitle('retirement', 7)).toBe('副部级退休');
    expect(primaryEndingTitle('retirement', 6)).toBe('厅级退休');
    expect(primaryEndingTitle('retirement', 5)).toBe('厅级退休');
    expect(primaryEndingTitle('retirement', 4)).toBe('处级退休');
    expect(primaryEndingTitle('retirement', 3)).toBe('处级退休');
    expect(primaryEndingTitle('retirement', 2)).toBe('基层退休');
    expect(primaryEndingTitle('retirement', 0)).toBe('基层退休');
    expect(primaryEndingTitle('resignation', 4)).toBe('主动转身');
    expect(primaryEndingTitle('health', 4)).toBe('身心透支');
    expect(primaryEndingTitle('major_failure', 4)).toBe('重大失职离任');
    expect(primaryEndingTitle('disgrace', 4)).toBe('落马');
  });

  it('清廉典范与家庭平衡作为附加评价，可与职级退休结局同时出现', () => {
    const base = makeState({ seed: 'ENDING-ADD-01', timeMode: 'quick' });
    const final = play(base, { choiceMode: 'safe' });
    const state: GameState = {
      ...final,
      ending: undefined,
      phase: 'ANNUAL_REVIEW',
      metrics: { ...final.metrics, integrity: 96, publicReputation: 88 },
      personal: { ...final.personal, family: 86, health: 82, risk: 0 },
      riskRecords: [],
      history: final.history.map((record) => ({ ...record, score: Math.max(record.score, 78), dimensions: { ...record.dimensions, governanceEffectiveness: Math.max(record.dimensions.governanceEffectiveness, 68) } })),
    };
    const additional = buildAdditionalEvaluations(state, { reason: 'retirement' });
    expect(additional).toContain('清廉典范');
    expect(additional).toContain('家庭与职业平衡');
    const ending = buildEnding(state, { reason: 'retirement' }, { yearsServed: state.year });
    expect(ending.primaryTitle).toMatch(/退休$/);
    expect(ending.additionalEvaluations).toContain('清廉典范');
    expect(ending.additionalEvaluations).toContain('家庭与职业平衡');
  });

  it('长期未晋升的基层退休可获得职业停滞附加评价', () => {
    const state: GameState = {
      ...makeState({ seed: 'ENDING-STAGNANT-01' }),
      rank: 2,
      year: 18,
      age: 48,
      yearsInSystem: 18,
      yearsInRank: 12,
      careerChanges: [
        {
          year: 1,
          calendarYear: 2026,
          age: 23,
          type: 'initial',
          fromRank: 0,
          toRank: 0,
          fromDomain: 'grassroots',
          toDomain: 'grassroots',
          fromRegionId: 'qinglan',
          toRegionId: 'qinglan',
          reason: '入职',
        },
      ],
    };
    const additional = buildAdditionalEvaluations(state, { reason: 'retirement' });
    expect(additional).toContain('职业停滞');
  });
});

describe('结局叙事、评分与图表', () => {
  it('人生回顾长度在 150–300 字之间，并引用真实姓名、年龄与年数', () => {
    const state = retiredState(5);
    state.profile = { ...state.profile, name: '林知远' };
    const ending = buildEnding(state, { reason: 'retirement' }, { yearsServed: 35 });
    expect(ending.narrative.length).toBeGreaterThanOrEqual(150);
    expect(ending.narrative.length).toBeLessThanOrEqual(300);
    expect(ending.narrative).toContain('林知远');
    expect(ending.narrative).toContain('35年');
    expect(ending.narrative).toContain('厅级退休');
    expect(ending.narrative).not.toContain('跨年度工作链');
    expect(ending.narrative).toContain('任内未留下风险记录');
  });

  it('不同结局原因的叙事均在 150–300 字之间', () => {
    for (const reason of ['retirement', 'resignation', 'health', 'major_failure', 'disgrace'] as const) {
      const state = retiredState(3);
      const ending = buildEnding(state, { reason }, { yearsServed: 12 });
      expect(ending.narrative.length, reason).toBeGreaterThanOrEqual(150);
      expect(ending.narrative.length, reason).toBeLessThanOrEqual(300);
      expect(ending.reason).toBe(reason);
    }
  });

  it('综合评分受结局原因约束：落马与重大失职存在上限', () => {
    const base = retiredState(8);
    const good = buildEnding(base, { reason: 'retirement' }, { yearsServed: 35 });
    const disgrace = buildEnding(base, { reason: 'disgrace' }, { yearsServed: 35 });
    const failure = buildEnding(base, { reason: 'major_failure' }, { yearsServed: 35 });
    expect(good.overallScore).toBeGreaterThan(0);
    expect(disgrace.overallScore).toBeLessThanOrEqual(40);
    expect(failure.overallScore).toBeLessThanOrEqual(50);
    expect(disgrace.primaryTitle).toBe('落马');
    expect(failure.primaryTitle).toBe('重大失职离任');
  });

  it('最终结局状态可以锁定并更新成就列表', () => {
    const state = retiredState(8);
    const withEnding = createEndingState(state, { reason: 'retirement' }, 35);
    expect(withEnding.ending).toBeTruthy();
    expect(withEnding.ending?.finalRank).toBe(8);
    expect(withEnding.ending?.achievements).toEqual(withEnding.achievements);
    const again = createEndingState(withEnding, { reason: 'resignation' }, 35);
    expect(again).toBe(withEnding);
  });

  it('图表序列只来自真实履历与当前快照，不生成虚假考核分', () => {
    const base = makeState({ seed: 'CHART-01', timeMode: 'quick' });
    const final = play(base, { choiceMode: 'safe' });
    const series = buildChartSeries(final);
    expect(series.score.length).toBe(final.history.length);
    expect(series.rank.length).toBeGreaterThanOrEqual(final.history.length);
    expect(series.health.length).toBe(series.rank.length);
    expect(series.abilities.professional.length).toBe(series.rank.length);
    for (const point of series.score) {
      expect(Number.isFinite(point.value)).toBe(true);
      expect(point.value).toBeGreaterThanOrEqual(0);
      expect(point.value).toBeLessThanOrEqual(100);
    }
    const eventEnded: GameState = { ...base, year: 2, phase: 'ENDING', history: [], ending: buildEnding({ ...base, year: 2 }, { reason: 'resignation' }, { yearsServed: 2 }) };
    const eventSeries = buildChartSeries(eventEnded);
    expect(eventSeries.score).toHaveLength(0);
    expect(eventSeries.rank.length).toBeGreaterThan(0);
  });
});
