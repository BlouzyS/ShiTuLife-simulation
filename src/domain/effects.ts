import type {
  AbilityKey,
  Effect,
  EffectKey,
  GameState,
  GovernanceKey,
  MetricKey,
  PersonalKey,
} from './types';

export type ShortEffectKey =
  | AbilityKey
  | MetricKey
  | GovernanceKey
  | 'fiscal'
  | PersonalKey;

export type ShortEffects = Partial<Record<ShortEffectKey, number>>;

/** 短键到统一效果键的唯一映射。fiscal 表示治理财政状况，finance 表示个人财务稳定度。 */
export const SHORT_EFFECT_MAP: Record<ShortEffectKey, EffectKey> = {
  professional: 'ability.professional',
  execution: 'ability.execution',
  coordination: 'ability.coordination',
  judgment: 'ability.judgment',
  learning: 'ability.learning',
  massWork: 'ability.massWork',
  performance: 'metrics.performance',
  orgTrust: 'metrics.orgTrust',
  publicReputation: 'metrics.publicReputation',
  collaboration: 'metrics.collaboration',
  integrity: 'metrics.integrity',
  experience: 'metrics.experience',
  economy: 'governance.economy',
  livelihood: 'governance.livelihood',
  fiscal: 'governance.fiscal',
  socialTrust: 'governance.socialTrust',
  ecology: 'governance.ecology',
  health: 'personal.health',
  stress: 'personal.stress',
  family: 'personal.family',
  finance: 'personal.finance',
  risk: 'personal.risk',
};

export const EFFECT_KEY_LABELS: Record<EffectKey, string> = {
  'ability.professional': '专业能力',
  'ability.execution': '执行力',
  'ability.coordination': '协调能力',
  'ability.judgment': '决策判断',
  'ability.learning': '学习能力',
  'ability.massWork': '群众工作能力',
  'metrics.performance': '工作绩效',
  'metrics.orgTrust': '组织信任',
  'metrics.publicReputation': '群众口碑',
  'metrics.collaboration': '同事协作',
  'metrics.integrity': '廉洁记录',
  'metrics.experience': '经验积累',
  'governance.economy': '经济活力',
  'governance.livelihood': '民生水平',
  'governance.fiscal': '财政状况',
  'governance.socialTrust': '社会信任',
  'governance.ecology': '生态环境',
  'personal.health': '健康',
  'personal.stress': '压力',
  'personal.family': '家庭关系',
  'personal.finance': '财务稳定度',
  'personal.risk': '职业风险',
};

export const SHORT_EFFECT_LABELS: Record<ShortEffectKey, string> = {
  professional: '专业能力',
  execution: '执行力',
  coordination: '协调能力',
  judgment: '决策判断',
  learning: '学习能力',
  massWork: '群众工作能力',
  performance: '工作绩效',
  orgTrust: '组织信任',
  publicReputation: '群众口碑',
  collaboration: '同事协作',
  integrity: '廉洁记录',
  experience: '经验积累',
  economy: '经济活力',
  livelihood: '民生水平',
  fiscal: '财政状况',
  socialTrust: '社会信任',
  ecology: '生态环境',
  health: '健康',
  stress: '压力',
  family: '家庭关系',
  finance: '财务稳定度',
  risk: '职业风险',
};

export const EFFECT_MIN = 0;
export const EFFECT_MAX = 100;

export function clamp(value: number, min = 0, max = 100): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function expandShortEffects(short: ShortEffects | undefined): Effect[] {
  if (!short) return [];
  const effects: Effect[] = [];
  for (const [shortKey, amount] of Object.entries(short)) {
    const key = SHORT_EFFECT_MAP[shortKey as ShortEffectKey];
    if (!key || typeof amount !== 'number' || !Number.isFinite(amount) || amount === 0) continue;
    effects.push({ key, amount });
  }
  return effects;
}

export function scaleEffects(effects: Effect[] | undefined, factor: number): Effect[] {
  if (!effects || !Number.isFinite(factor)) return [];
  return effects
    .filter((e) => Number.isFinite(e.amount) && e.amount !== 0)
    .map((e) => ({ key: e.key, amount: e.amount * factor }));
}

export function effectValue(state: GameState, key: EffectKey): number {
  const [group, field] = key.split('.') as [string, string];
  if (group === 'ability') return state.abilities[field as AbilityKey] ?? 0;
  if (group === 'metrics') return state.metrics[field as MetricKey] ?? 0;
  if (group === 'governance') return state.governance[field as GovernanceKey] ?? 0;
  if (group === 'personal') return state.personal[field as PersonalKey] ?? 0;
  return 0;
}

/**
 * 统一效果解释器：只接受白名单键，所有数值夹在 0–100。
 * 返回新对象，不修改入参；applied 记录实际发生的边界后变化，供日志追溯。
 */
export function applyEffectsToState(
  state: GameState,
  effects: Effect[] | undefined,
): { state: GameState; applied: Effect[] } {
  if (!effects || effects.length === 0) return { state, applied: [] };
  const next: GameState = {
    ...state,
    abilities: { ...state.abilities },
    metrics: { ...state.metrics },
    governance: { ...state.governance },
    personal: { ...state.personal },
  };
  const applied: Effect[] = [];
  const validKeys = new Set(Object.keys(EFFECT_KEY_LABELS));
  for (const effect of effects) {
    if (!effect || !validKeys.has(effect.key)) continue;
    if (!Number.isFinite(effect.amount) || effect.amount === 0) continue;
    const [group, field] = effect.key.split('.') as [string, string];
    let before = 0;
    if (group === 'ability') {
      before = next.abilities[field as AbilityKey] ?? 0;
      const after = clamp(before + effect.amount, EFFECT_MIN, EFFECT_MAX);
      next.abilities[field as AbilityKey] = after;
      if (after !== before) applied.push({ key: effect.key, amount: after - before });
    } else if (group === 'metrics') {
      before = next.metrics[field as MetricKey] ?? 0;
      const after = clamp(before + effect.amount, EFFECT_MIN, EFFECT_MAX);
      next.metrics[field as MetricKey] = after;
      if (after !== before) applied.push({ key: effect.key, amount: after - before });
    } else if (group === 'governance') {
      before = next.governance[field as GovernanceKey] ?? 0;
      const after = clamp(before + effect.amount, EFFECT_MIN, EFFECT_MAX);
      next.governance[field as GovernanceKey] = after;
      if (after !== before) applied.push({ key: effect.key, amount: after - before });
    } else if (group === 'personal') {
      before = next.personal[field as PersonalKey] ?? 0;
      const after = clamp(before + effect.amount, EFFECT_MIN, EFFECT_MAX);
      next.personal[field as PersonalKey] = after;
      if (after !== before) applied.push({ key: effect.key, amount: after - before });
    }
  }
  return { state: next, applied };
}

export function sumEffects(effects: Effect[]): Effect[] {
  const totals = new Map<EffectKey, number>();
  for (const effect of effects) {
    if (!Number.isFinite(effect.amount)) continue;
    totals.set(effect.key, (totals.get(effect.key) ?? 0) + effect.amount);
  }
  return [...totals.entries()]
    .filter(([, amount]) => Math.abs(amount) > 1e-9)
    .map(([key, amount]) => ({ key, amount }));
}

export interface EffectSummaryItem {
  key: EffectKey;
  label: string;
  amount: number;
  hidden?: boolean;
}

/** 将效果转为界面可读摘要。风险数值不直接展示，只提示风险等级可能变化。 */
export function summarizeEffects(effects: Effect[] | undefined): EffectSummaryItem[] {
  if (!effects) return [];
  return sumEffects(effects)
    .filter((e) => Math.abs(e.amount) >= 0.05)
    .map((e) => ({
      key: e.key,
      label: EFFECT_KEY_LABELS[e.key] ?? e.key,
      amount: round1(e.amount),
      hidden: e.key === 'personal.risk',
    }));
}

export function formatSigned(value: number): string {
  const rounded = round1(value);
  if (rounded > 0) return `+${rounded}`;
  return `${rounded}`;
}

export function effectKeyFromShort(key: ShortEffectKey): EffectKey {
  return SHORT_EFFECT_MAP[key];
}
