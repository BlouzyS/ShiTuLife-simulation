import { BALANCE } from '@/data/balance';
import { DIFFICULTIES } from '@/data/difficulty';
import { FOCUSES, PACES } from '@/data/focuses';
import { EFFECT_KEY_LABELS, applyEffectsToState, clamp, expandShortEffects, round1, type ShortEffects } from './effects';
import { capabilityFit } from '@/data/domains';
import { REGIONS, governanceComposite } from '@/data/regions';
import { nextRandom } from './rng';
import type {
  AbilityKey,
  AnnualDimensions,
  FocusId,
  GameState,
  Governance,
  GovernanceKey,
  Grade,
  PaceId,
} from './types';

const ABILITY_KEYS: AbilityKey[] = ['professional', 'execution', 'coordination', 'judgment', 'learning', 'massWork'];
const GOVERNANCE_KEYS: GovernanceKey[] = ['economy', 'livelihood', 'fiscal', 'socialTrust', 'ecology'];
const GOVERNANCE_LABELS: Record<GovernanceKey, string> = {
  economy: '经济活力',
  livelihood: '民生水平',
  fiscal: '财政状况',
  socialTrust: '社会信任',
  ecology: '生态环境',
};

function addShort(target: ShortEffects, key: keyof ShortEffects, amount: number): void {
  if (!Number.isFinite(amount) || amount === 0) return;
  target[key] = (target[key] ?? 0) + amount;
}

export function focusAbilityFit(state: GameState, focus: FocusId): number {
  const weights = FOCUSES[focus].abilityWeights;
  let total = 0;
  let weightSum = 0;
  for (const key of ABILITY_KEYS) {
    const w = weights[key] ?? 0;
    total += state.abilities[key] * w;
    weightSum += w;
  }
  return weightSum > 0 ? total / weightSum : 50;
}

export function primaryGovernanceForFocus(focus: FocusId): GovernanceKey {
  const effects = FOCUSES[focus].effects;
  let best: GovernanceKey = 'economy';
  let bestValue = -Infinity;
  for (const key of GOVERNANCE_KEYS) {
    const value = effects[key] ?? 0;
    if (value > bestValue) {
      best = key;
      bestValue = value;
    }
  }
  return best;
}

export interface FocusApplicationResult {
  state: GameState;
  rngState: number;
  focusQuality: number;
  focusAlignment: number;
  focusFit: number;
  focusStreak: number;
  focusSummary: string;
  sprintOutcome: 'none' | 'backfire' | 'breakthrough';
}

/**
 * 应用年度工作重点与节奏。收益取决于能力匹配、地区需求、重复次数与难度；
 * 重点攻坚包含基于种子的突破/反复波动，结果写入年度说明。
 */
export function applyFocusAndPace(state: GameState, rngStateInput: number): FocusApplicationResult {
  const focus: FocusId = state.focus ?? 'learning';
  const paceId: PaceId = state.pace ?? 'balanced';
  const focusDef = FOCUSES[focus];
  const pace = PACES[paceId];
  const difficulty = DIFFICULTIES[state.setup.difficulty];
  const region = REGIONS[state.regionId];

  const fit = focusAbilityFit(state, focus);
  const quality = clamp(
    BALANCE.focus.qualityBase + BALANCE.focus.qualitySlope * (fit / 100),
    BALANCE.focus.minQuality,
    BALANCE.focus.maxQuality,
  );
  const alignment = region?.needs[focus] ?? 1;
  const streak = state.lastFocus === focus ? state.focusStreak + 1 : 1;
  const repeatMultiplier =
    streak > BALANCE.focus.repeatGrace
      ? Math.pow(BALANCE.focus.repeatPenalty, streak - BALANCE.focus.repeatGrace)
      : 1;

  let rngState = rngStateInput;
  let sprintOutcome: 'none' | 'backfire' | 'breakthrough' = 'none';
  const scaled: ShortEffects = {};

  for (const [key, base] of Object.entries(focusDef.effects) as [keyof ShortEffects, number][]) {
    let amount = base * quality * alignment * repeatMultiplier * pace.workMultiplier;
    if ((GOVERNANCE_KEYS as string[]).includes(key)) {
      amount *= difficulty.governanceMultiplier;
    }
    if ((ABILITY_KEYS as string[]).includes(key) && amount > 0) {
      amount *= difficulty.abilityGrowthMultiplier * BALANCE.focus.abilityGrowthMultiplier;
    }
    if (key === 'stress' && amount > 0) {
      amount *= difficulty.stressMultiplier;
    }
    addShort(scaled, key, amount);
  }

  // 节奏本身的固定效果。
  addShort(scaled, 'performance', pace.performanceBonus);
  addShort(scaled, 'stress', pace.stressDelta > 0 ? pace.stressDelta * difficulty.stressMultiplier : pace.stressDelta);
  addShort(scaled, 'health', pace.healthDelta);
  addShort(scaled, 'family', pace.familyDelta);
  addShort(scaled, 'orgTrust', pace.orgTrustDelta);
  addShort(scaled, 'publicReputation', pace.publicReputationDelta);

  if (paceId === 'sprint') {
    const backfireChance = clamp(
      pace.backfireBase +
        (1 - quality) * BALANCE.pace.backfireQualityWeight +
        difficulty.backfireModifier +
        (state.personal.stress > BALANCE.pace.backfireStressThreshold ? BALANCE.pace.backfireStressExtra : 0),
      0,
      0.4,
    );
    const roll = nextRandom(rngState);
    rngState = roll.state;
    if (roll.value < backfireChance) {
      sprintOutcome = 'backfire';
      addShort(scaled, 'performance', BALANCE.pace.backfire.performance);
      addShort(scaled, 'orgTrust', BALANCE.pace.backfire.orgTrust);
      addShort(scaled, 'stress', BALANCE.pace.backfire.stress * difficulty.stressMultiplier);
      addShort(scaled, primaryGovernanceForFocus(focus), BALANCE.pace.backfire.governance);
    } else {
      const breakthroughChance = clamp(
        pace.breakthroughBase +
          quality * BALANCE.pace.breakthroughQualityWeight +
          difficulty.breakthroughModifier,
        0,
        0.45,
      );
      const roll2 = nextRandom(rngState);
      rngState = roll2.state;
      if (roll2.value < breakthroughChance) {
        sprintOutcome = 'breakthrough';
        addShort(scaled, 'performance', BALANCE.pace.breakthrough.performance);
        addShort(scaled, 'orgTrust', BALANCE.pace.breakthrough.orgTrust);
        addShort(scaled, primaryGovernanceForFocus(focus), BALANCE.pace.breakthrough.governance);
        addShort(scaled, 'publicReputation', BALANCE.pace.breakthrough.publicReputation);
      }
    }
  }

  const applied = applyEffectsToState(state, expandShortEffects(scaled));
  const next: GameState = {
    ...applied.state,
    lastFocus: focus,
    focusStreak: streak,
  };

  const qualityLabel = fit >= 85 ? '能力匹配良好' : fit >= 70 ? '能力基本匹配' : '能力匹配一般';
  const alignmentLabel = alignment >= 1.2 ? '切中地区需求' : alignment >= 1.0 ? '与地区需求基本契合' : '与当期需求匹配有限';
  const paceLabel =
    paceId === 'sprint'
      ? sprintOutcome === 'backfire'
        ? '重点攻坚出现反复'
        : sprintOutcome === 'breakthrough'
          ? '重点攻坚取得突破'
          : '重点攻坚节奏'
      : paceId === 'recovery'
        ? '恢复调整节奏'
        : '均衡履职节奏';
  const repeatLabel = streak > BALANCE.focus.repeatGrace ? `连续第 ${streak} 年，边际效果下降` : '';
  const special =
    sprintOutcome === 'backfire'
      ? '，额外消耗了精力'
      : sprintOutcome === 'breakthrough'
        ? '，获得额外成效'
        : '';
  const focusSummary = `${focusDef.name}：${qualityLabel}，${alignmentLabel}；${paceLabel}${special}${repeatLabel ? `；${repeatLabel}` : ''}。`;

  return {
    state: next,
    rngState,
    focusQuality: quality,
    focusAlignment: alignment,
    focusFit: fit,
    focusStreak: streak,
    focusSummary,
    sprintOutcome,
  };
}

/** 年末自然变化：近期绩效衰减、压力与家庭漂移、年龄与压力对健康的影响、风险数值回落。 */
export function applyAnnualDrift(state: GameState): GameState {
  const drift = BALANCE.annual.drift;
  const decay = BALANCE.annual.decay;
  const effects: ShortEffects = {};
  addShort(effects, 'performance', (50 - state.metrics.performance) * decay.performance);
  addShort(effects, 'orgTrust', (50 - state.metrics.orgTrust) * decay.orgTrust);
  addShort(effects, 'publicReputation', (50 - state.metrics.publicReputation) * decay.publicReputation);
  addShort(effects, 'collaboration', (50 - state.metrics.collaboration) * decay.collaboration);
  addShort(effects, 'stress', drift.stressPerYear);
  addShort(effects, 'family', drift.familyPerYear);
  addShort(effects, 'risk', -drift.riskDecayPerYear);
  const afterDrift = applyEffectsToState(state, expandShortEffects(effects)).state;

  const healthEffects: ShortEffects = {};
  if (state.age > drift.healthAgeStart) addShort(healthEffects, 'health', -drift.healthAgePenalty);
  if (state.age > drift.healthAgeSecondStart) addShort(healthEffects, 'health', -drift.healthAgeSecondPenalty);
  if (afterDrift.personal.stress > drift.healthStressThreshold) {
    addShort(healthEffects, 'health', -(afterDrift.personal.stress - drift.healthStressThreshold) * drift.healthStressFactor);
  }
  return applyEffectsToState(afterDrift, expandShortEffects(healthEffects)).state;
}

export function gradeForScore(score: number): Grade {
  for (const item of BALANCE.annual.grades) {
    if (score >= item.min) return item.grade;
  }
  return '需改进';
}

export function complianceScore(state: GameState): number {
  const c = BALANCE.annual.compliance;
  const restrictionPenalty = state.promotionRestrictionYears > 0 ? c.restrictionPenalty : 0;
  return clamp(
    state.metrics.integrity * c.integrityWeight +
      state.metrics.collaboration * c.collaborationWeight +
      (100 - state.personal.risk) * c.lowRiskWeight -
      restrictionPenalty,
    0,
    100,
  );
}

export function governanceEffectiveness(
  state: GameState,
  focusQuality: number,
  governanceAfter: Governance = state.governance,
): number {
  const before = governanceComposite(state.governanceStart);
  const after = governanceComposite(governanceAfter);
  const improvement = after - before;
  const cfg = BALANCE.annual.governanceScore;
  const focus = state.focus ?? 'learning';
  const region = REGIONS[state.regionId];
  const need = region?.needs[focus] ?? 1;
  const raw =
    cfg.base +
    cfg.levelWeight * after +
    cfg.improvementWeight * improvement +
    cfg.startLevelWeight * before +
    cfg.qualityWeight * (focusQuality - cfg.qualityBaseline) +
    cfg.needWeight * (need - 1);
  return clamp(raw, 0, 100);
}

function topGovernanceChange(before: Governance, after: Governance): { key: GovernanceKey; delta: number } {
  let bestKey: GovernanceKey = 'economy';
  let bestDelta = -Infinity;
  for (const key of GOVERNANCE_KEYS) {
    const delta = after[key] - before[key];
    if (delta > bestDelta) {
      bestKey = key;
      bestDelta = delta;
    }
  }
  return { key: bestKey, delta: bestDelta };
}

export function buildAnnualReasons(
  state: GameState,
  dimensions: AnnualDimensions,
  governanceAfter: Governance,
): string[] {
  const reasons: string[] = [];
  const compositeBefore = governanceComposite(state.governanceStart);
  const compositeAfter = governanceComposite(governanceAfter);
  const improvement = compositeAfter - compositeBefore;
  const topChange = topGovernanceChange(state.governanceStart, governanceAfter);

  if (dimensions.workPerformance >= 75) {
    reasons.push(`工作绩效达到 ${Math.round(dimensions.workPerformance)} 分，近期履职成果较突出。`);
  } else if (dimensions.workPerformance < 55) {
    reasons.push(`工作绩效为 ${Math.round(dimensions.workPerformance)} 分，近期成果还不够扎实。`);
  }

  if (improvement >= 1.5) {
    reasons.push(`${GOVERNANCE_LABELS[topChange.key]}等治理指标改善明显（综合 +${round1(improvement)}）。`);
  } else if (improvement <= -0.5) {
    reasons.push(`治理指标出现回落（综合 ${round1(improvement)}），需要关注执行条件与资源约束。`);
  } else {
    reasons.push(`治理运行总体平稳，${GOVERNANCE_LABELS[topChange.key]}变化 ${topChange.delta >= 0 ? '+' : ''}${round1(topChange.delta)}。`);
  }

  if (dimensions.publicEvaluation >= 75) {
    reasons.push(`群众口碑保持在 ${Math.round(dimensions.publicEvaluation)} 分，服务成效得到认可。`);
  } else if (dimensions.publicEvaluation < 55) {
    reasons.push(`群众口碑为 ${Math.round(dimensions.publicEvaluation)} 分，公共沟通与服务质量仍需改进。`);
  }

  if (dimensions.orgTrust >= 75) {
    reasons.push(`组织信任达到 ${Math.round(dimensions.orgTrust)} 分，责任承担与规则意识得到认可。`);
  } else if (dimensions.orgTrust < 55) {
    reasons.push(`组织信任为 ${Math.round(dimensions.orgTrust)} 分，需要更稳定的履职表现。`);
  }

  if (dimensions.capabilityFit >= 70) {
    reasons.push(`岗位能力适配度为 ${Math.round(dimensions.capabilityFit)} 分，专业与岗位较为匹配。`);
  } else if (dimensions.capabilityFit < 50) {
    reasons.push(`岗位能力适配度为 ${Math.round(dimensions.capabilityFit)} 分，专业能力与岗位要求仍有差距。`);
  }

  if (dimensions.compliance >= 85) {
    reasons.push(`履职与合规记录良好（${Math.round(dimensions.compliance)} 分），廉洁与协作表现稳定。`);
  } else if (dimensions.compliance < 60) {
    reasons.push(`履职与合规记录为 ${Math.round(dimensions.compliance)} 分，需要重视程序与协作问题。`);
  }

  if (state.personal.stress >= 70 || state.personal.health < 50) {
    reasons.push(
      `压力 ${Math.round(state.personal.stress)} 分、健康 ${Math.round(state.personal.health)} 分，身心状态正在影响履职。`,
    );
  }

  if (reasons.length < 2) {
    reasons.push(`年度考核综合表现评定为“${gradeForScore(weightedScore(dimensions))}”。`);
  }
  return reasons.slice(0, 4);
}

export function weightedScore(dimensions: AnnualDimensions): number {
  const w = BALANCE.annual.weights;
  return round1(
    w.workPerformance * dimensions.workPerformance +
      w.governanceEffectiveness * dimensions.governanceEffectiveness +
      w.orgTrust * dimensions.orgTrust +
      w.publicEvaluation * dimensions.publicEvaluation +
      w.capabilityFit * dimensions.capabilityFit +
      w.compliance * dimensions.compliance,
  );
}

export interface AnnualAssessmentResult {
  dimensions: AnnualDimensions;
  score: number;
  grade: Grade;
  reasons: string[];
}

export function computeAnnualAssessment(
  state: GameState,
  focusQuality: number,
  governanceAfter: Governance = state.governance,
): AnnualAssessmentResult {
  const dimensions: AnnualDimensions = {
    workPerformance: clamp(state.metrics.performance, 0, 100),
    governanceEffectiveness: governanceEffectiveness(state, focusQuality, governanceAfter),
    orgTrust: clamp(state.metrics.orgTrust, 0, 100),
    publicEvaluation: clamp(state.metrics.publicReputation, 0, 100),
    capabilityFit: clamp(capabilityFit(state.domain, state.abilities), 0, 100),
    compliance: complianceScore(state),
  };
  const score = weightedScore(dimensions);
  const grade = gradeForScore(score);
  const reasons = buildAnnualReasons(state, dimensions, governanceAfter);
  return { dimensions, score, grade, reasons };
}

export function effectLabel(key: keyof ShortEffects): string {
  return EFFECT_KEY_LABELS[`ability.${key}` as keyof typeof EFFECT_KEY_LABELS] ?? String(key);
}
