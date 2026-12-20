import type { AbilityMap, GameState, Governance, Grade, Metrics, Personal, Rank, TimeMode } from '@/domain/types';
import type { FocusId } from '@/domain/types';

/**
 * 核心数值配置集中于此。调参时优先改这里，不要把魔法数字散落到组件或事件中。
 * 所有设计均为游戏虚构规则，不是现实干部选拔、纪检或退休制度的描述。
 */
export const BALANCE = {
  baseAbility: 30,
  extraAbilityPoints: 60,
  maxExtraPerAbility: 20,
  startYear: 2026,
  minEntryAge: 22,
  maxEntryAge: 30,
  maxStandardEventsPerYear: 2,
  maxQuickEventsPerYear: 1,
  maxManualSlots: 3,
  historyMax: 40,

  baseMetrics: {
    performance: 55,
    orgTrust: 55,
    publicReputation: 55,
    collaboration: 55,
    integrity: 80,
    experience: 8,
  } as Metrics,

  basePersonal: {
    health: 82,
    stress: 30,
    family: 62,
    finance: 48,
    risk: 0,
  } as Personal,

  retirement: {
    baseAge: 60,
    minAge: 55,
    maxAge: 65,
    rankAges: { 6: 62, 7: 65, 8: 65 } as Partial<Record<Rank, number>>,
    lowHealthThreshold: 30,
    lowHealthAge: 58,
    healthExitThreshold: 15,
    severeStressThreshold: 98,
  },

  annual: {
    weights: {
      workPerformance: 0.25,
      governanceEffectiveness: 0.2,
      orgTrust: 0.2,
      publicEvaluation: 0.15,
      capabilityFit: 0.1,
      compliance: 0.1,
    },
    grades: [
      { min: 85, grade: '优秀' as Grade },
      { min: 75, grade: '良好' as Grade },
      { min: 60, grade: '合格' as Grade },
      { min: 0, grade: '需改进' as Grade },
    ],
    decay: {
      performance: 0.02,
      orgTrust: 0.015,
      publicReputation: 0.02,
      collaboration: 0.02,
    },
    drift: {
      stressPerYear: 0.5,
      familyPerYear: -0.8,
      healthAgeStart: 40,
      healthAgePenalty: 0.8,
      healthAgeSecondStart: 50,
      healthAgeSecondPenalty: 0.9,
      healthStressThreshold: 60,
      healthStressFactor: 0.05,
      riskDecayPerYear: 1.0,
    },
    governanceScore: {
      base: 40,
      levelWeight: 0.3,
      improvementWeight: 1.6,
      startLevelWeight: 0.04,
      qualityWeight: 10,
      qualityBaseline: 0.75,
      needWeight: 15,
    },
    compliance: {
      integrityWeight: 0.72,
      collaborationWeight: 0.18,
      lowRiskWeight: 0.1,
      restrictionPenalty: 15,
    },
  },

  promotion: {
    // 下标为目标等级：0 占位，1=副科级 … 8=正部级
    minAge: [0, 24, 27, 30, 34, 38, 42, 46, 50] as const,
    minYears: [0, 2, 3, 3, 4, 4, 4, 4, 4] as const,
    minScore: [0, 58, 62, 66, 69, 72, 75, 78, 81] as const,
    baseOpportunity: [0, 0.85, 0.85, 0.6, 0.6, 0.4, 0.4, 0.08, 0.07] as const,
    // 竞争分基准，用于 logistic 曲线；会在仿真后校准
    benchmark: [0, 47, 51, 55, 59, 63, 67, 71, 75] as const,
    minFit: [0, 38, 40, 42, 44, 46, 48, 50, 53] as const,
    minDomains: [0, 1, 1, 1, 2, 2, 2, 3, 3] as const,
    minChains: [0, 0, 0, 0, 0, 1, 1, 2, 2] as const,
    logisticScale: 10,
    vacancyMin: 0.72,
    vacancyMax: 1.2,
    minProbability: 0.02,
    maxProbability: 0.92,
    cooldownYears: 1,
    competitionWeights: {
      recentAverage: 0.45,
      capabilityFit: 0.25,
      maturity: 0.15,
      orgTrust: 0.15,
    },
    maturity: {
      base: 45,
      perYearsInRank: 4,
      perDomain: 5,
      perChain: 4,
      perYearsInSystem: 0.3,
    },
    transferChance: 0.16,
    transferMinYearsInDomain: 4,
    promotionFinanceBonus: 1.5,
    promotionOrgTrustBonus: 0.5,
  },

  focus: {
    qualityBase: 0.55,
    qualitySlope: 0.55,
    abilityGrowthMultiplier: 2.6,
    minQuality: 0.55,
    maxQuality: 1.15,
    repeatGrace: 2,
    repeatPenalty: 0.78,
  },

  pace: {
    backfireQualityWeight: 0.12,
    backfireStressThreshold: 70,
    backfireStressExtra: 0.05,
    breakthroughQualityWeight: 0.15,
    backfire: {
      performance: -2.0,
      orgTrust: -1.0,
      stress: 2.5,
      governance: -0.4,
    },
    breakthrough: {
      performance: 1.2,
      orgTrust: 0.5,
      governance: 0.6,
      publicReputation: 0.3,
    },
  },

  risk: {
    severityDueYears: { 1: 2, 2: 1, 3: 0 } as Record<1 | 2 | 3, number>,
    sanctionRestrictionYears: { cooperate: 2, remedy: 1 },
    levels: [
      { max: 25, label: '低' },
      { max: 50, label: '中' },
      { max: 70, label: '高' },
      { max: 101, label: '极高' },
    ],
  },

  ending: {
    overallWeights: {
      career: 0.3,
      publicValue: 0.3,
      personalLife: 0.2,
      healthIntegrity: 0.2,
    },
    disgraceCap: 40,
    majorFailureCap: 50,
    cleanIntegrity: 88,
    publicServiceGovernance: 62,
    publicServiceReputation: 75,
    balanceFamily: 72,
    balanceHealth: 65,
    balanceAvgScore: 60,
    stagnationYears: 12,
    careerScore: {
      base: 10,
      perRank: 9,
      perPromotion: 2.5,
      perExtraDomain: 3,
      perChain: 2,
      perYear: 0.4,
      maxYears: 35,
    },
  },
} as const;

export type BalanceConfig = typeof BALANCE;

export const TIME_MODE_MAX_EVENTS: Record<TimeMode, number> = {
  standard: BALANCE.maxStandardEventsPerYear,
  quick: BALANCE.maxQuickEventsPerYear,
};

export function emptyAbilityMap(): AbilityMap {
  return { professional: 0, execution: 0, coordination: 0, judgment: 0, learning: 0, massWork: 0 };
}

export function cloneGovernanceMap(g: Governance): Governance {
  return { ...g };
}

/** 便于测试与模拟使用的默认年度重点顺序。 */
export const FOCUS_ORDER: FocusId[] = [
  'economy',
  'publicservice',
  'fiscal',
  'grassroots',
  'institution',
  'learning',
];

/** 仅用于类型层面的编译期检查：确保配置中的字段与状态结构保持同步。 */
export type _BalanceStateCheck = Pick<
  GameState,
  'abilities' | 'metrics' | 'governance' | 'personal' | 'rank' | 'retirementAge'
>;
