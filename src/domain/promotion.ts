import { BALANCE } from '@/data/balance';
import { DIFFICULTIES } from '@/data/difficulty';
import { DOMAIN_ORDER, DOMAINS, capabilityFit, positionTitle } from '@/data/domains';
import { RANK_NAMES } from '@/data/ranks';
import { REGIONS, cloneGovernance, regionForPromotion } from '@/data/regions';
import { applyEffectsToState, clamp, expandShortEffects, round1 } from './effects';
import { refreshRiskStatus } from './risk';
import { nextRandom } from './rng';
import type {
  CareerChange,
  DomainId,
  GameState,
  Governance,
  PromotionEvaluation,
  Rank,
} from './types';

export function recentWeightedAverage(state: GameState, currentScore: number): number {
  const recentScores = [currentScore, ...state.history.slice(-2).reverse().map((r) => r.score)];
  const baseWeights = [0.5, 0.3, 0.2];
  const weights = baseWeights.slice(0, recentScores.length);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  if (totalWeight <= 0) return currentScore;
  return recentScores.reduce((sum, score, index) => sum + score * weights[index], 0) / totalWeight;
}

export function maturityScore(state: GameState): number {
  const cfg = BALANCE.promotion.maturity;
  return clamp(
    cfg.base +
      state.yearsInRank * cfg.perYearsInRank +
      state.distinctDomains.length * cfg.perDomain +
      state.completedChains.length * cfg.perChain +
      state.yearsInSystem * cfg.perYearsInSystem,
    0,
    100,
  );
}

export function promotionCompetitionScore(state: GameState, recentAverage: number): number {
  const w = BALANCE.promotion.competitionWeights;
  const fit = capabilityFit(state.domain, state.abilities);
  return round1(
    w.recentAverage * recentAverage +
      w.capabilityFit * fit +
      w.maturity * maturityScore(state) +
      w.orgTrust * state.metrics.orgTrust,
  );
}

export interface PromotionQualification {
  eligible: boolean;
  reasons: string[];
  targetRank: Rank | null;
  recentAverage: number;
  capabilityFit: number;
  competitionScore: number;
}

export function evaluatePromotionQualification(state: GameState, currentScore: number): PromotionQualification {
  const target = (state.rank < 8 ? state.rank + 1 : null) as Rank | null;
  const recentAverage = recentWeightedAverage(state, currentScore);
  const fit = capabilityFit(state.domain, state.abilities);
  const competitionScore = promotionCompetitionScore(state, recentAverage);
  if (target === null) {
    return {
      eligible: false,
      reasons: ['已处于最高职级。'],
      targetRank: null,
      recentAverage,
      capabilityFit: fit,
      competitionScore,
    };
  }
  const reasons: string[] = [];
  const p = BALANCE.promotion;
  if (state.age < p.minAge[target]) reasons.push(`年龄未达到 ${p.minAge[target]} 岁。`);
  if (state.yearsInRank < p.minYears[target]) {
    reasons.push(`本级任职年限未满 ${p.minYears[target]} 年（当前 ${state.yearsInRank} 年）。`);
  }
  if (recentAverage < p.minScore[target]) {
    reasons.push(`最近三年考核加权均分未达到 ${p.minScore[target]} 分（当前 ${round1(recentAverage)} 分）。`);
  }
  if (state.distinctDomains.length < p.minDomains[target]) {
    reasons.push(`跨岗位领域履历不足（需 ${p.minDomains[target]} 个领域，当前 ${state.distinctDomains.length} 个）。`);
  }
  if (state.completedChains.length < p.minChains[target]) {
    reasons.push(`完整事件链经历不足（需 ${p.minChains[target]} 条，当前 ${state.completedChains.length} 条）。`);
  }
  if (fit < p.minFit[target]) {
    reasons.push(`岗位能力适配度未达到 ${p.minFit[target]} 分（当前 ${round1(fit)} 分）。`);
  }
  if (state.promotionRestrictionYears > 0) {
    reasons.push(`处分影响期内，暂不得晋升（剩余 ${state.promotionRestrictionYears} 年）。`);
  }
  if (state.promotionCooldown > 0) {
    reasons.push('上年度竞争失利，本年度暂缓晋升。');
  }
  if (state.personal.health < 25) {
    reasons.push('健康状态暂不适合承担更重的岗位责任。');
  }
  if (state.age >= state.retirementAge) {
    reasons.push('已达到退休年龄，不再进行晋升评估。');
  }
  if (state.activeReview) {
    reasons.push('有风险记录正在接受审查，暂缓晋升。');
  }
  return {
    eligible: reasons.length === 0,
    reasons,
    targetRank: target,
    recentAverage,
    capabilityFit: fit,
    competitionScore,
  };
}

export function logistic(x: number): number {
  if (x >= 0) {
    const z = Math.exp(-x);
    return 1 / (1 + z);
  }
  const z = Math.exp(x);
  return z / (1 + z);
}

export function promotionProbability(
  state: GameState,
  targetRank: Rank,
  competitionScore: number,
  vacancyFactor: number,
): number {
  const p = BALANCE.promotion;
  const difficulty = DIFFICULTIES[state.setup.difficulty];
  const stageBase = p.baseOpportunity[targetRank];
  const x = (competitionScore - p.benchmark[targetRank]) / p.logisticScale;
  const raw = stageBase * logistic(x) * vacancyFactor * difficulty.promotionMultiplier;
  return clamp(raw, p.minProbability, p.maxProbability);
}

function chooseNewDomain(state: GameState, exclude: DomainId[]): DomainId | null {
  const candidates = DOMAIN_ORDER.filter((d) => !exclude.includes(d));
  if (candidates.length === 0) return null;
  let best = candidates[0];
  let bestFit = -Infinity;
  for (const domain of candidates) {
    const fit = capabilityFit(domain, state.abilities);
    if (fit > bestFit) {
      best = domain;
      bestFit = fit;
    }
  }
  return best;
}

export function updateRetirementAge(state: GameState): GameState {
  const r = BALANCE.retirement;
  let age: number = r.baseAge;
  const rankAge = r.rankAges[state.rank];
  if (rankAge !== undefined) age = Math.max(age, rankAge);
  if (state.personal.health <= r.lowHealthThreshold) age = Math.min(age, r.lowHealthAge);
  age = Math.max(r.minAge, Math.min(r.maxAge, age));
  if (age === state.retirementAge) return state;
  return { ...state, retirementAge: age };
}

export interface PromotionResult {
  state: GameState;
  rngState: number;
  evaluation: PromotionEvaluation;
  governanceAfter: Governance;
}

/**
 * 年度晋升评估：资格门槛 → 岗位空缺与竞争概率 → 晋升/留任。
 * 每年最多晋升一级；晋升后重置本级任职年限，同级交流重置岗位年限但不清除职级年限。
 */
export function evaluatePromotion(
  state: GameState,
  currentScore: number,
  rngStateInput: number,
): PromotionResult {
  let rngState = rngStateInput;
  const qualification = evaluatePromotionQualification(state, currentScore);
  let next: GameState = { ...state, flags: [...state.flags], careerChanges: [...state.careerChanges], stats: { ...state.stats } };
  let governanceAfter: Governance = state.governance;
  const target = qualification.targetRank;

  const evaluation: PromotionEvaluation = {
    targetRank: target,
    targetRankName: target !== null ? RANK_NAMES[target] : '—',
    eligible: qualification.eligible,
    qualificationReasons: qualification.reasons,
    probability: 0,
    competitionScore: qualification.competitionScore,
    recentAverage: round1(qualification.recentAverage),
    capabilityFit: round1(qualification.capabilityFit),
    promoted: false,
    resultReason: '',
  };

  if (target !== null && qualification.eligible) {
    const p = BALANCE.promotion;
    const difficulty = DIFFICULTIES[state.setup.difficulty];
    const vacancyRoll = nextRandom(rngState);
    rngState = vacancyRoll.state;
    const vacancyFactor = clamp(
      p.vacancyMin + vacancyRoll.value * (p.vacancyMax - p.vacancyMin) + difficulty.vacancyBonus,
      0.4,
      1.35,
    );
    evaluation.vacancyFactor = round1(vacancyFactor);
    const probability = promotionProbability(state, target, qualification.competitionScore, vacancyFactor);
    evaluation.probability = Math.round(probability * 1000) / 1000;
    const successRoll = nextRandom(rngState);
    rngState = successRoll.state;
    evaluation.roll = Math.round(successRoll.value * 1000) / 1000;
    evaluation.promoted = successRoll.value < probability;
  }

  if (target === null) {
    evaluation.resultReason = '已处于最高职级，继续履职至退休。';
  } else if (!qualification.eligible) {
    evaluation.resultReason = qualification.reasons[0] ?? '尚未达到晋升资格门槛。';
  } else if (!evaluation.promoted) {
    evaluation.resultReason = '本年度岗位竞争激烈，综合竞争分未能进入前列；来年继续积累。';
  }

  if (evaluation.promoted && target !== null) {
    const oldRank = state.rank;
    const oldDomain = state.domain;
    const oldRegionId = state.regionId;
    let newDomain = state.domain;
    let newRegionId = state.regionId;

    // 晋升时补齐跨领域履历：达到 2 级前补足 2 个领域，达到 5 级前补足 3 个领域。
    if (target >= 2 && state.distinctDomains.length < 2) {
      const candidate = chooseNewDomain(state, [state.domain]);
      if (candidate) newDomain = candidate;
    }
    if (target >= 5 && state.distinctDomains.length < 3) {
      const candidate = chooseNewDomain(state, state.distinctDomains);
      if (candidate) newDomain = candidate;
    }
    newRegionId = regionForPromotion(state.regionId, target);

    const distinctDomains = state.distinctDomains.includes(newDomain)
      ? [...state.distinctDomains]
      : [...state.distinctDomains, newDomain];
    const domainChanged = newDomain !== oldDomain;
    const regionChanged = newRegionId !== oldRegionId;
    const title = positionTitle(newDomain, target);

    next = {
      ...next,
      rank: target,
      domain: newDomain,
      regionId: newRegionId,
      positionTitle: title,
      yearsInRank: 0,
      yearsInDomain: domainChanged ? 0 : state.yearsInDomain,
      distinctDomains,
      promotionCooldown: 0,
      promotionRestrictionYears: 0,
      restrictionReason: undefined,
      stats: { ...next.stats, promotions: next.stats.promotions + 1 },
    };

    if (regionChanged) {
      const region = REGIONS[newRegionId];
      const baseline = cloneGovernance(region.baseline);
      next.governance = baseline;
      next.governanceStart = cloneGovernance(baseline);
      // 新地区的治理档案从当地起点开始，不继承上一地区的全部治理数值。
      governanceAfter = cloneGovernance(baseline);
    }

    const bonus = applyEffectsToState(
      next,
      expandShortEffects({
        finance: BALANCE.promotion.promotionFinanceBonus,
        orgTrust: BALANCE.promotion.promotionOrgTrustBonus,
      }),
    );
    next = bonus.state;
    next = updateRetirementAge(next);

    const reasons: string[] = [];
    reasons.push(`年度考核与组织考察通过，晋升为${RANK_NAMES[target]}。`);
    if (domainChanged) reasons.push(`同级交流至${DOMAINS[newDomain].name}领域。`);
    if (regionChanged) reasons.push(`组织调整至${REGIONS[newRegionId].name}工作，治理档案切换为当地起点。`);

    const change: CareerChange = {
      year: state.year,
      calendarYear: state.calendarYear,
      age: state.age,
      type: 'promotion',
      fromRank: oldRank,
      toRank: target,
      fromDomain: oldDomain,
      toDomain: newDomain,
      fromRegionId: oldRegionId,
      toRegionId: newRegionId,
      reason: reasons.join(''),
    };
    next.careerChanges = [...next.careerChanges, change];
    evaluation.resultReason = reasons.join('');
  }

  // 影响期与竞争冷却在评估后递减；竞争失利的冷却从下一年开始生效。
  if (evaluation.eligible && target !== null && !evaluation.promoted) {
    // 低中层竞争失利后设置短暂冷却；高层岗位以年度竞争结果为准，下一年可再次接受评估。
    next.promotionCooldown = target >= 5 ? 0 : BALANCE.promotion.cooldownYears;
  } else if (!evaluation.eligible) {
    next.promotionCooldown = Math.max(0, next.promotionCooldown - 1);
    if (next.promotionRestrictionYears > 0) {
      next.promotionRestrictionYears = Math.max(0, next.promotionRestrictionYears - 1);
      if (next.promotionRestrictionYears === 0) next.restrictionReason = undefined;
    }
  } else if (evaluation.promoted) {
    next.promotionCooldown = 0;
    next.promotionRestrictionYears = 0;
    next.restrictionReason = undefined;
  }

  // 若影响期结束且没有待处理记录，风险状态回到正常（历史记录保留）。
  if (next.riskStatus !== 'normal') {
    const refreshed = refreshRiskStatus(next);
    next = { ...next, riskStatus: refreshed };
  }

  return { state: next, rngState, evaluation, governanceAfter };
}

/** 同级交流（未晋升时可能发生）：重置岗位年限，但不清除职级任职年限。 */
export function maybeAnnualTransfer(
  state: GameState,
  rngStateInput: number,
): { state: GameState; rngState: number; transferred: boolean } {
  const p = BALANCE.promotion;
  if (state.yearsInDomain < p.transferMinYearsInDomain) {
    return { state, rngState: rngStateInput, transferred: false };
  }
  const difficulty = DIFFICULTIES[state.setup.difficulty];
  const chance = clamp(p.transferChance + (difficulty.id === 'easy' ? 0.05 : difficulty.id === 'challenge' ? -0.04 : 0), 0, 0.5);
  const roll = nextRandom(rngStateInput);
  if (roll.value >= chance) return { state, rngState: roll.state, transferred: false };
  const candidate = chooseNewDomain(state, [state.domain]);
  if (!candidate) return { state, rngState: roll.state, transferred: false };
  const oldDomain = state.domain;
  const title = positionTitle(candidate, state.rank);
  const next: GameState = {
    ...state,
    domain: candidate,
    positionTitle: title,
    yearsInDomain: 0,
    distinctDomains: state.distinctDomains.includes(candidate)
      ? [...state.distinctDomains]
      : [...state.distinctDomains, candidate],
    stats: { ...state.stats, transfers: state.stats.transfers + 1 },
    careerChanges: [
      ...state.careerChanges,
      {
        year: state.year,
        calendarYear: state.calendarYear,
        age: state.age,
        type: 'transfer',
        fromRank: state.rank,
        toRank: state.rank,
        fromDomain: oldDomain,
        toDomain: candidate,
        fromRegionId: state.regionId,
        toRegionId: state.regionId,
        reason: `同级交流至${DOMAINS[candidate].name}领域，担任${title}；职级任职年限保持不变。`,
      },
    ],
  };
  return { state: next, rngState: roll.state, transferred: true };
}
