import { BALANCE } from '@/data/balance';
import { DOMAINS, positionTitle } from '@/data/domains';
import { RANK_NAMES } from '@/data/ranks';
import { REGIONS, governanceComposite } from '@/data/regions';
import { clamp, round1 } from './effects';
import type { EndingReason, EndingScores, EndingState, EndingTrigger, GameState, Rank } from './types';

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

export function primaryEndingTitle(reason: EndingReason, finalRank: Rank, override?: string): string {
  if (reason === 'retirement') {
    if (finalRank === 8) return '正部级退休';
    if (finalRank === 7) return '副部级退休';
    if (finalRank >= 5) return '厅级退休';
    if (finalRank >= 3) return '处级退休';
    return '基层退休';
  }
  if (override) return override;
  switch (reason) {
    case 'resignation':
      return '主动转身';
    case 'health':
      return '身心透支';
    case 'major_failure':
      return '重大失职离任';
    case 'disgrace':
      return '落马';
    default:
      return '职业生涯结束';
  }
}

function defaultDetail(reason: EndingReason): string {
  switch (reason) {
    case 'retirement':
      return '你在达到游戏设定的退休年龄后离开公职岗位，职业生涯画上句号。';
    case 'resignation':
      return '你主动选择结束公职生涯，把时间转向新的生活。';
    case 'health':
      return '长期高强度工作与健康透支，使你不得不提前离开公职岗位。';
    case 'major_failure':
      return '一次重大履职失误及后续处理，使你的职业生涯提前终止。';
    case 'disgrace':
      return '经审查确认，你任内的严重违规问题导致职业生涯提前结束。';
    default:
      return '你的职业生涯在此结束。';
  }
}

function hasSanction(state: GameState): boolean {
  return state.riskRecords.some((r) => r.status === 'sanctioned');
}

function hasSevereRecord(state: GameState): boolean {
  return state.riskRecords.some((r) => r.severity >= 2);
}

export function buildAdditionalEvaluations(state: GameState, trigger: EndingTrigger): string[] {
  const evaluations: string[] = [];
  const reason = trigger.reason;
  const history = state.history;
  const avgGov = history.length
    ? mean(history.map((r) => r.dimensions.governanceEffectiveness))
    : clamp(35 + governanceComposite(state.governance) * 0.5, 0, 100);
  const avgAnnual = history.length
    ? mean(history.map((r) => r.score))
    : state.annualReview?.score ?? 55;
  const clean =
    state.metrics.integrity >= BALANCE.ending.cleanIntegrity &&
    !hasSevereRecord(state) &&
    !hasSanction(state) &&
    reason !== 'disgrace' &&
    reason !== 'major_failure';
  if (clean) evaluations.push('清廉典范');

  const publicService =
    history.length >= 3 &&
    avgGov >= BALANCE.ending.publicServiceGovernance &&
    state.metrics.publicReputation >= BALANCE.ending.publicServiceReputation &&
    reason !== 'disgrace' &&
    reason !== 'major_failure';
  if (publicService) evaluations.push('民生实干家');

  const balanced =
    history.length >= 3 &&
    state.personal.family >= BALANCE.ending.balanceFamily &&
    state.personal.health >= BALANCE.ending.balanceHealth &&
    avgAnnual >= BALANCE.ending.balanceAvgScore;
  if (balanced) evaluations.push('家庭与职业平衡');

  const promotionYears = state.careerChanges.filter((c) => c.type === 'promotion').map((c) => c.year);
  const lastPromotionYear = promotionYears.length > 0 ? Math.max(...promotionYears) : 0;
  const yearsServed = Math.max(state.year, state.yearsInSystem, 0);
  const yearsSincePromotion = lastPromotionYear > 0 ? state.year - lastPromotionYear : yearsServed;
  const stagnant =
    state.rank <= 4 &&
    yearsSincePromotion >= BALANCE.ending.stagnationYears &&
    reason !== 'disgrace' &&
    reason !== 'major_failure';
  if (stagnant) evaluations.push('职业停滞');

  return evaluations;
}

export function computeEndingScores(state: GameState, yearsServed: number): EndingScores {
  const history = state.history;
  const cfg = BALANCE.ending.careerScore;
  const career = clamp(
    cfg.base +
      state.rank * cfg.perRank +
      state.stats.promotions * cfg.perPromotion +
      Math.max(0, state.distinctDomains.length - 1) * cfg.perExtraDomain +
      state.completedChains.length * cfg.perChain +
      Math.min(yearsServed, cfg.maxYears) * cfg.perYear,
    0,
    100,
  );

  const avgGov = history.length
    ? mean(history.map((r) => r.dimensions.governanceEffectiveness))
    : clamp(35 + governanceComposite(state.governance) * 0.5, 0, 100);
  const avgAnnual = history.length
    ? mean(history.map((r) => r.score))
    : state.annualReview?.score ?? 55;
  const publicValue = clamp(
    0.55 * avgGov +
      0.25 * state.metrics.publicReputation +
      0.12 * avgAnnual +
      0.08 * state.metrics.integrity +
      Math.min(state.completedChains.length * 2, 6),
    0,
    100,
  );
  const personalLife = clamp(
    0.45 * state.personal.family +
      0.25 * state.personal.finance +
      0.3 * (100 - state.personal.stress),
    0,
    100,
  );
  const sanctionedCount = state.riskRecords.filter((r) => r.status === 'sanctioned').length;
  const healthIntegrity = clamp(
    0.45 * state.personal.health +
      0.35 * state.metrics.integrity +
      0.2 * (100 - state.personal.risk) -
      sanctionedCount * 5,
    0,
    100,
  );
  return {
    career: round1(career),
    publicValue: round1(publicValue),
    personalLife: round1(personalLife),
    healthIntegrity: round1(healthIntegrity),
  };
}

function endingReasonSentence(state: GameState, trigger: EndingTrigger, yearsServed: number): string {
  switch (trigger.reason) {
    case 'retirement':
      return `退休之际，你以${RANK_NAMES[state.rank]}职级告别岗位。`;
    case 'resignation':
      return yearsServed <= 0
        ? `你在入职首年便选择离开公职队伍，把时间转向新的生活。`
        : `你选择在${state.age}岁主动离开公职，把时间转向新的生活。`;
    case 'health':
      return `长期高强度工作与健康透支，使你不得不在${state.age}岁提前离开岗位。`;
    case 'major_failure':
      return `一次重大履职失误及后续处理，使你的职业生涯提前终止。`;
    case 'disgrace':
      return `经审查确认，你任内的严重违规问题导致职业生涯提前结束。`;
    default:
      return '你的职业生涯在此结束。';
  }
}

/**
 * 根据真实存档状态生成 150–300 字人生回顾。
 * 只引用确实发生过的晋升、领域、治理分数、健康与风险记录。
 */
export function buildNarrative(state: GameState, trigger: EndingTrigger, yearsServed: number, additional: string[]): string {
  const initialRegion = REGIONS[state.setup.initialRegionId];
  const finalRegion = REGIONS[state.regionId];
  const initialPosition = positionTitle(state.setup.initialDomain, 0);
  const domainNames = state.distinctDomains.map((d) => DOMAINS[d].name);
  const history = state.history;
  const avgGov = history.length
    ? mean(history.map((r) => r.dimensions.governanceEffectiveness))
    : clamp(35 + governanceComposite(state.governance) * 0.5, 0, 100);
  const severeRecords = state.riskRecords.filter((r) => r.severity >= 2);
  const parts: string[] = [];

  if (yearsServed <= 0) {
    parts.push(
      `${state.profile.name}于${state.setup.age}岁进入${initialRegion?.name ?? '虚构地区'}${initialRegion?.levelLabel ?? ''}公共部门，从${initialPosition}起步，在入职首年便结束了这段职业生涯。`,
    );
  } else {
    parts.push(
      `${state.profile.name}于${state.setup.age}岁进入${initialRegion?.name ?? '虚构地区'}${initialRegion?.levelLabel ?? ''}公共部门，从${initialPosition}起步，至${state.age}岁以“${primaryEndingTitle(trigger.reason, state.rank, trigger.title)}”结束职业生涯，累计任职${yearsServed}年。`,
    );
  }

  if (state.stats.promotions > 0) {
    const domainText = domainNames.length > 0 ? domainNames.slice(0, 3).join('、') + (domainNames.length > 3 ? '等领域' : '') : DOMAINS[state.domain].name;
    parts.push(`任内历经${domainText}，共获${state.stats.promotions}次职级晋升，最终在${finalRegion?.name ?? '当前地区'}担任${state.positionTitle}。`);
  } else {
    parts.push(`任内主要在${DOMAINS[state.domain].name}领域工作，未获职级晋升，最终在${finalRegion?.name ?? '当前地区'}担任${state.positionTitle}。`);
  }

  if (history.length > 0) {
    parts.push(`历年治理成效平均为${round1(avgGov)}分，群众口碑最终为${Math.round(state.metrics.publicReputation)}分。`);
  } else {
    parts.push(`离职时当地治理综合指数为${round1(governanceComposite(state.governance))}分。`);
  }

  const optional: string[] = [];
  if (state.completedChains.length > 0) {
    optional.push(`你完整推动了${state.completedChains.length}条跨年度工作链。`);
  }
  optional.push(
    `离职时健康${Math.round(state.personal.health)}分、家庭关系${Math.round(state.personal.family)}分、压力${Math.round(state.personal.stress)}分。`,
  );
  if (severeRecords.length > 0) {
    optional.push(`任内留下了${state.riskRecords.length}条风险记录，其中较重记录${severeRecords.length}条。`);
  } else if (state.riskRecords.length > 0) {
    optional.push(`任内留下${state.riskRecords.length}条一般风险记录，均已按程序处理。`);
  } else {
    optional.push(`任内未留下风险记录，廉洁记录为${Math.round(state.metrics.integrity)}分。`);
  }
  if (additional.length > 0) {
    optional.push(`最终评价还包括${additional.join('、')}。`);
  }
  parts.push(endingReasonSentence(state, trigger, yearsServed));

  let text = parts.join('');
  // 先保证不少于 150 字：逐步加入可选的真实数据句。
  for (const sentence of optional) {
    if (text.length >= 150) break;
    text += sentence;
  }
  if (text.length < 150) {
    text += '这份职业档案记录了你在公共治理中的选择、成绩与代价。';
  }
  if (text.length < 150) {
    text += '所有评价均来自本局实际发生的选择与结算记录。';
  }
  // 若过长，优先保留前面的核心句，截断到 300 字以内。
  if (text.length > 300) {
    text = text.slice(0, 299).replace(/[，、；：]$/, '') + '。';
  }
  return text;
}

export interface BuildEndingOptions {
  yearsServed?: number;
}

export function buildEnding(state: GameState, trigger: EndingTrigger, options: BuildEndingOptions = {}): EndingState {
  const yearsServed = Math.max(0, options.yearsServed ?? state.year);
  const additional = buildAdditionalEvaluations(state, trigger);
  const scores = computeEndingScores(state, yearsServed);
  const w = BALANCE.ending.overallWeights;
  let overall = round1(
    w.career * scores.career +
      w.publicValue * scores.publicValue +
      w.personalLife * scores.personalLife +
      w.healthIntegrity * scores.healthIntegrity,
  );
  if (trigger.reason === 'disgrace') overall = Math.min(overall, BALANCE.ending.disgraceCap);
  if (trigger.reason === 'major_failure') overall = Math.min(overall, BALANCE.ending.majorFailureCap);
  const narrative = buildNarrative(state, trigger, yearsServed, additional);
  return {
    reason: trigger.reason,
    primaryTitle: primaryEndingTitle(trigger.reason, state.rank, trigger.title),
    additionalEvaluations: additional,
    detail: trigger.detail ?? defaultDetail(trigger.reason),
    year: state.year,
    age: state.age,
    yearsServed,
    finalRank: state.rank,
    finalRankName: RANK_NAMES[state.rank],
    finalPosition: state.positionTitle,
    finalDomain: state.domain,
    finalRegionId: state.regionId,
    scores,
    overallScore: overall,
    narrative,
    achievements: state.achievements,
    seed: state.seed,
  };
}

export function averageHistoryScore(state: GameState): number {
  if (state.history.length === 0) return 0;
  return round1(mean(state.history.map((r) => r.score)));
}
