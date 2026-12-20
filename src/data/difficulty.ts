import type { Difficulty, TimeMode } from '@/domain/types';

export interface DifficultyDef {
  id: Difficulty;
  name: string;
  tagline: string;
  description: string;
  promotionMultiplier: number;
  stressMultiplier: number;
  governanceMultiplier: number;
  abilityGrowthMultiplier: number;
  backfireModifier: number;
  breakthroughModifier: number;
  goodToneBias: number;
  badToneBias: number;
  startingStress: number;
  startingFinance: number;
  vacancyBonus: number;
}

/**
 * 难度只调整系统参数，不单独维护事件代码。
 * 具体违规记录、审查程序与严重结论不因“轻松模式”而取消或降级。
 */
export const DIFFICULTIES: Record<Difficulty, DifficultyDef> = {
  easy: {
    id: 'easy',
    name: '轻松模式',
    tagline: '更宽容的学习曲线',
    description: '晋升机会与能力成长更友好，压力增长更慢，正向结果略多；重要挑战与违规后果仍然保留。',
    promotionMultiplier: 1.18,
    stressMultiplier: 0.85,
    governanceMultiplier: 1.05,
    abilityGrowthMultiplier: 1.15,
    backfireModifier: -0.05,
    breakthroughModifier: 0.04,
    goodToneBias: 1.15,
    badToneBias: 0.85,
    startingStress: -4,
    startingFinance: 3,
    vacancyBonus: 0.04,
  },
  standard: {
    id: 'standard',
    name: '标准模式',
    tagline: '职业成长与长期取舍的基准',
    description: '按设计基准运行：晋升需要年龄、任职年限、考核、履历与机会共同配合，取舍有代价。',
    promotionMultiplier: 1,
    stressMultiplier: 1,
    governanceMultiplier: 1,
    abilityGrowthMultiplier: 1,
    backfireModifier: 0,
    breakthroughModifier: 0,
    goodToneBias: 1,
    badToneBias: 1,
    startingStress: 0,
    startingFinance: 0,
    vacancyBonus: 0,
  },
  challenge: {
    id: 'challenge',
    name: '挑战模式',
    tagline: '更激烈的竞争与更紧的约束',
    description: '岗位竞争更激烈，资源更紧张，压力与风险后果更需谨慎管理；严重违规的后果与轻松模式一致。',
    promotionMultiplier: 0.82,
    stressMultiplier: 1.2,
    governanceMultiplier: 0.95,
    abilityGrowthMultiplier: 0.9,
    backfireModifier: 0.05,
    breakthroughModifier: -0.03,
    goodToneBias: 0.9,
    badToneBias: 1.1,
    startingStress: 5,
    startingFinance: -4,
    vacancyBonus: -0.04,
  },
};

export const DIFFICULTY_LIST = Object.values(DIFFICULTIES);

export const TIME_MODES: Record<TimeMode, { name: string; description: string }> = {
  standard: {
    name: '标准模式',
    description: '每年 1–2 个主要事件，事件链按自然节奏展开，适合完整体验。',
  },
  quick: {
    name: '快速模式',
    description: '每年最多 1 个主要事件，事件链衔接更快，但年末考核、风险处理与晋升判断仍完整执行。',
  },
};
