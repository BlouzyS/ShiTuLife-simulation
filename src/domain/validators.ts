import { ACHIEVEMENTS, ACHIEVEMENT_MAP } from '@/data/achievements';
import { BALANCE } from '@/data/balance';
import {
  EDUCATIONS,
  ENTRY_PATHS,
  EXTRA_ABILITY_POINTS,
  MAJORS,
  MAX_EXTRA_PER_ABILITY,
  ORIGINS,
  PRESETS,
  PRESET_MAP,
  totalExtraPoints,
} from '@/data/backgrounds';
import { DIFFICULTY_LIST, DIFFICULTIES } from '@/data/difficulty';
import { DOMAINS, DOMAIN_ORDER } from '@/data/domains';
import { FOCUSES, PACES } from '@/data/focuses';
import { RANK_ORDER } from '@/data/ranks';
import { INITIAL_REGIONS, REGIONS } from '@/data/regions';
import {
  ALL_EVENTS,
  CHAIN_IDS,
  CHAIN_NODE_IDS,
  EVENT_CATEGORY_LABELS,
  EVENT_CATEGORY_MINIMUMS,
  EVENT_MAP,
} from '@/data/events';
import { evaluateConditions, isValidConditionPath } from './conditions';
import { EFFECT_KEY_LABELS } from './effects';
import { DAILY_EVENT_ID, REVIEW_EVENT_ID, getEventDefinition } from './events';
import { validateSetup } from './initialState';
import type {
  Condition,
  DelayedEffectInput,
  Effect,
  EventCategory,
  EventChoice,
  GameEvent,
  GameState,
  RiskRecordInput,
  SaveEnvelope,
  WeightedOutcome,
} from './types';

const EFFECT_KEYS = new Set(Object.keys(EFFECT_KEY_LABELS));
const VALID_CATEGORIES = Object.keys(EVENT_CATEGORY_LABELS) as EventCategory[];
const VALID_ENDING_REASONS = ['retirement', 'resignation', 'health', 'major_failure', 'disgrace'];
const VALID_RISK_KINDS = ['misconduct', 'failure', 'conflict', 'procedure', 'safety'];
const VALID_PHASES = ['YEAR_START', 'EVENT_PENDING', 'EVENT_RESOLVED', 'ANNUAL_REVIEW', 'ENDING'];
const VALID_FOCUS = Object.keys(FOCUSES);
const VALID_PACE = Object.keys(PACES);
const VALID_DOMAINS = Object.keys(DOMAINS);
const VALID_DIFFICULTIES = Object.keys(DIFFICULTIES);
const VALID_RISK_STATUS = ['normal', 'rectification', 'review', 'concluded'];
const VALID_RISK_RECORD_STATUS = [
  'recorded',
  'under_review',
  'rectified',
  'sanctioned',
  'serious_violation',
  'major_failure',
];
const KNOWN_EVENT_IDS = new Set([...Object.keys(EVENT_MAP), DAILY_EVENT_ID, REVIEW_EVENT_ID]);

export interface ContentValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
  stats: {
    eventCount: number;
    categoryCounts: Record<string, number>;
    chainCount: number;
    chainNodeCount: number;
    fourChoiceEvents: number;
    conditionalChoices: number;
    outcomes: number;
    delayedEffects: number;
    riskRecords: number;
    endings: number;
    achievements: number;
    presets: number;
  };
}

function validateEffects(effects: Effect[] | undefined, context: string, errors: string[]): void {
  if (!effects) return;
  if (!Array.isArray(effects)) {
    errors.push(`${context}：效果列表不是数组。`);
    return;
  }
  for (const [index, effect] of effects.entries()) {
    if (!effect || typeof effect !== 'object') {
      errors.push(`${context}：第 ${index + 1} 个效果不是对象。`);
      continue;
    }
    if (!EFFECT_KEYS.has(effect.key)) errors.push(`${context}：未知效果键 ${String(effect.key)}。`);
    if (typeof effect.amount !== 'number' || !Number.isFinite(effect.amount)) {
      errors.push(`${context}：效果 ${String(effect.key)} 的数值不是有限数。`);
    }
  }
}

function validateConditions(conditions: Condition[] | undefined, context: string, errors: string[]): void {
  if (!conditions) return;
  if (!Array.isArray(conditions)) {
    errors.push(`${context}：条件列表不是数组。`);
    return;
  }
  for (const condition of conditions) {
    if (!condition || typeof condition.path !== 'string') {
      errors.push(`${context}：条件缺少 path。`);
      continue;
    }
    if (!isValidConditionPath(condition.path)) {
      errors.push(`${context}：未知条件路径 ${condition.path}。`);
    }
    if (!['>=', '<=', '>', '<', '==', '!='].includes(condition.op)) {
      errors.push(`${context}：未知比较符号 ${String(condition.op)}。`);
    }
    const value = condition.value;
    if (!['number', 'string', 'boolean'].includes(typeof value) || (typeof value === 'number' && !Number.isFinite(value))) {
      errors.push(`${context}：条件值类型无效。`);
    }
  }
}

function validateRiskRecord(record: RiskRecordInput | undefined, context: string, errors: string[]): void {
  if (!record) return;
  if (!VALID_RISK_KINDS.includes(record.kind)) errors.push(`${context}：风险类型无效。`);
  if (![1, 2, 3].includes(record.severity)) errors.push(`${context}：风险严重程度必须为 1–3。`);
  if (!record.title || typeof record.title !== 'string') errors.push(`${context}：风险记录缺少标题。`);
  if (!record.detail || typeof record.detail !== 'string') errors.push(`${context}：风险记录缺少说明。`);
}

function validateEndingTrigger(
  ending: { reason: string; title?: string; detail?: string } | undefined,
  context: string,
  errors: string[],
): void {
  if (!ending) return;
  if (!VALID_ENDING_REASONS.includes(ending.reason)) errors.push(`${context}：结局原因无效。`);
}

function validateDelayed(input: DelayedEffectInput, context: string, errors: string[]): void {
  if (!Number.isFinite(input.delayYears) || input.delayYears < 1) {
    errors.push(`${context}：延迟年数必须不少于 1 年。`);
  }
  if (!input.resultText) errors.push(`${context}：延迟效果缺少结果文本。`);
  validateEffects(input.effects, context, errors);
  validateRiskRecord(input.riskRecord, context, errors);
  validateEndingTrigger(input.ending, context, errors);
}

function validateOutcome(outcome: WeightedOutcome, context: string, errors: string[]): void {
  if (typeof outcome.weight !== 'number' || !Number.isFinite(outcome.weight) || outcome.weight < 0) {
    errors.push(`${context}：结果权重必须为非负有限数。`);
  }
  validateEffects(outcome.effects, context, errors);
  validateRiskRecord(outcome.riskRecord, context, errors);
  validateEndingTrigger(outcome.ending, context, errors);
  if (outcome.delayedEffects) {
    for (const [index, delayed] of outcome.delayedEffects.entries()) {
      validateDelayed(delayed, `${context} 延迟 ${index + 1}`, errors);
    }
  }
  if (outcome.nextEventId && !EVENT_MAP[outcome.nextEventId]) {
    errors.push(`${context}：nextEventId ${outcome.nextEventId} 不存在。`);
  }
}

function validateChoice(choice: EventChoice, eventId: string, index: number, errors: string[], warnings: string[]): void {
  const context = `事件 ${eventId} 选项 ${choice.id || index + 1}`;
  if (!choice.id) errors.push(`${context}：缺少 id。`);
  if (!choice.text || typeof choice.text !== 'string') errors.push(`${context}：缺少选项文本。`);
  if (!choice.resultText || typeof choice.resultText !== 'string') errors.push(`${context}：缺少结果文本。`);
  validateConditions(choice.conditions, context, errors);
  if (choice.conditions && choice.conditions.length > 0 && !choice.lockedText) {
    warnings.push(`${context}：条件选项未提供 lockedText。`);
  }
  validateEffects(choice.immediateEffects, context, errors);
  validateRiskRecord(choice.riskRecord, context, errors);
  validateEndingTrigger(choice.ending, context, errors);
  if (choice.nextEventId && !EVENT_MAP[choice.nextEventId]) {
    errors.push(`${context}：nextEventId ${choice.nextEventId} 不存在。`);
  }
  if (choice.outcomes) {
    if (!Array.isArray(choice.outcomes) || choice.outcomes.length === 0) {
      errors.push(`${context}：outcomes 必须为非空数组。`);
    } else {
      const total = choice.outcomes.reduce((sum, o) => sum + (Number.isFinite(o.weight) ? Math.max(0, o.weight) : 0), 0);
      if (total <= 0) errors.push(`${context}：结果权重总和必须大于 0。`);
      for (const [i, outcome] of choice.outcomes.entries()) {
        validateOutcome(outcome, `${context} 结果 ${i + 1}`, errors);
      }
    }
  }
  if (choice.delayedEffects) {
    for (const [i, delayed] of choice.delayedEffects.entries()) {
      validateDelayed(delayed, `${context} 延迟 ${i + 1}`, errors);
    }
  }
}

function validateEvent(event: GameEvent, errors: string[], warnings: string[]): void {
  const context = `事件 ${event.id || '(缺少 id)'}`;
  if (!event.id) errors.push(`${context}：缺少 id。`);
  if (!event.title) errors.push(`${context}：缺少标题。`);
  if (!event.description) errors.push(`${context}：缺少描述。`);
  if (!VALID_CATEGORIES.includes(event.category)) errors.push(`${context}：类别无效。`);
  if (!Number.isInteger(event.minRank) || event.minRank < 0 || event.minRank > 8) errors.push(`${context}：minRank 无效。`);
  if (!Number.isInteger(event.maxRank) || event.maxRank < 0 || event.maxRank > 8) errors.push(`${context}：maxRank 无效。`);
  if (event.minRank > event.maxRank) errors.push(`${context}：minRank 大于 maxRank。`);
  if (event.minAge !== undefined && (!Number.isFinite(event.minAge) || event.minAge < 18)) errors.push(`${context}：minAge 无效。`);
  if (event.maxAge !== undefined && (!Number.isFinite(event.maxAge) || event.maxAge < 18)) errors.push(`${context}：maxAge 无效。`);
  if (event.minAge !== undefined && event.maxAge !== undefined && event.minAge > event.maxAge) errors.push(`${context}：年龄范围无效。`);
  if (event.allowedDomains) {
    for (const domain of event.allowedDomains) {
      if (!VALID_DOMAINS.includes(domain)) errors.push(`${context}：allowedDomains 含未知领域 ${domain}。`);
    }
  }
  validateConditions(event.conditions, context, errors);
  if (typeof event.weight !== 'number' || !Number.isFinite(event.weight) || event.weight <= 0) {
    errors.push(`${context}：权重必须为正数。`);
  }
  if (!['once', 'cooldown', 'repeatable'].includes(event.repeat)) errors.push(`${context}：repeat 无效。`);
  if (event.repeat === 'cooldown' && (!Number.isFinite(event.cooldownYears) || (event.cooldownYears ?? 0) < 1)) {
    errors.push(`${context}：cooldown 事件必须提供不少于 1 年的冷却期。`);
  }
  if (event.priority && !['normal', 'mandatory'].includes(event.priority)) errors.push(`${context}：priority 无效。`);
  if (!Array.isArray(event.choices) || event.choices.length < 2 || event.choices.length > 4) {
    errors.push(`${context}：选项数量必须为 2–4 个。`);
  } else {
    const choiceIds = new Set<string>();
    let unconditional = 0;
    for (const [index, choice] of event.choices.entries()) {
      if (choiceIds.has(choice.id)) errors.push(`${context}：选项 id 重复 ${choice.id}。`);
      choiceIds.add(choice.id);
      if (!choice.conditions || choice.conditions.length === 0) unconditional += 1;
      validateChoice(choice, event.id, index, errors, warnings);
    }
    if (unconditional === 0) errors.push(`${context}：没有无条件可选项。`);
  }
  if (event.chain) {
    if (!(CHAIN_IDS as readonly string[]).includes(event.chain.id)) errors.push(`${context}：未知事件链 ${event.chain.id}。`);
    if (!Number.isInteger(event.chain.stage) || event.chain.stage < 1) errors.push(`${context}：链阶段无效。`);
    if (!Number.isInteger(event.chain.total) || event.chain.total < 2 || event.chain.total > 4) {
      errors.push(`${context}：链节点总数必须为 2–4。`);
    }
    if (event.chain.stage > event.chain.total) errors.push(`${context}：链阶段大于总数。`);
    if (event.chain.nextEventId && !EVENT_MAP[event.chain.nextEventId]) {
      errors.push(`${context}：链后续事件 ${event.chain.nextEventId} 不存在。`);
    }
    if (event.chain.nextEventId && event.chain.nextEventId === event.id) errors.push(`${context}：链后续事件不能指向自身。`);
  }
}

export function validateContent(): ContentValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const ids = new Set<string>();
  const categoryCounts: Record<string, number> = Object.fromEntries(VALID_CATEGORIES.map((c) => [c, 0]));
  let fourChoiceEvents = 0;
  let conditionalChoices = 0;
  let outcomes = 0;
  let delayedEffects = 0;
  let riskRecords = 0;
  let endings = 0;

  if (ALL_EVENTS.length < 80) errors.push(`事件总数不足 80 个（当前 ${ALL_EVENTS.length} 个）。`);
  for (const event of ALL_EVENTS) {
    if (ids.has(event.id)) errors.push(`事件 id 重复：${event.id}。`);
    ids.add(event.id);
    if (event.category in categoryCounts) categoryCounts[event.category] += 1;
    if (event.choices?.length === 4) fourChoiceEvents += 1;
    for (const choice of event.choices ?? []) {
      if (choice.conditions && choice.conditions.length > 0) conditionalChoices += 1;
      if (choice.outcomes) outcomes += choice.outcomes.length;
      if (choice.delayedEffects) delayedEffects += choice.delayedEffects.length;
      if (choice.riskRecord) riskRecords += 1;
      if (choice.ending) endings += 1;
      for (const outcome of choice.outcomes ?? []) {
        if (outcome.riskRecord) riskRecords += 1;
        if (outcome.ending) endings += 1;
        if (outcome.delayedEffects) delayedEffects += outcome.delayedEffects.length;
      }
    }
    validateEvent(event, errors, warnings);
  }

  for (const category of VALID_CATEGORIES) {
    const minimum = EVENT_CATEGORY_MINIMUMS[category];
    if (categoryCounts[category] < minimum) {
      errors.push(`事件类别“${EVENT_CATEGORY_LABELS[category]}”数量不足 ${minimum}（当前 ${categoryCounts[category]}）。`);
    }
  }

  // 阶段独有事件：每个阶段至少有一个从该阶段开始可用的事件。
  const stageRanges: Record<string, [number, number]> = {
    early: [0, 2],
    middle: [3, 4],
    senior: [5, 6],
    top: [7, 8],
  };
  for (const [stage, [min, max]] of Object.entries(stageRanges)) {
    const count = ALL_EVENTS.filter((e) => e.minRank >= min && e.minRank <= max && e.maxRank >= e.minRank).length;
    if (count === 0) errors.push(`阶段 ${stage} 没有从该阶段开始可用的事件。`);
  }

  // 事件链校验。
  if (CHAIN_IDS.length < 8) errors.push(`事件链数量不足 8 条（当前 ${CHAIN_IDS.length} 条）。`);
  let chainNodeCount = 0;
  for (const chainId of CHAIN_IDS) {
    const nodes = CHAIN_NODE_IDS[chainId] ?? [];
    chainNodeCount += nodes.length;
    if (nodes.length < 2 || nodes.length > 4) {
      errors.push(`事件链 ${chainId} 节点数必须为 2–4（当前 ${nodes.length}）。`);
    }
    const sorted = [...nodes].sort((a, b) => (EVENT_MAP[a]?.chain?.stage ?? 0) - (EVENT_MAP[b]?.chain?.stage ?? 0));
    for (let i = 0; i < sorted.length; i += 1) {
      const event = EVENT_MAP[sorted[i]];
      if (!event?.chain) continue;
      if (event.chain.stage !== i + 1) errors.push(`事件链 ${chainId} 阶段不连续：${event.id} 的 stage=${event.chain.stage}。`);
      if (event.chain.total !== sorted.length) errors.push(`事件链 ${chainId} 节点 ${event.id} 的 total 与节点数不一致。`);
      if (i < sorted.length - 1 && event.chain.nextEventId !== sorted[i + 1]) {
        errors.push(`事件链 ${chainId} 节点 ${event.id} 的 nextEventId 未指向下一节点。`);
      }
      if (i === sorted.length - 1 && event.chain.nextEventId) {
        errors.push(`事件链 ${chainId} 最后一个节点 ${event.id} 不应再有 nextEventId。`);
      }
    }
  }

  if (ACHIEVEMENTS.length < 16) errors.push(`成就数量不足 16 个（当前 ${ACHIEVEMENTS.length} 个）。`);
  const achievementIds = new Set<string>();
  for (const achievement of ACHIEVEMENTS) {
    if (achievementIds.has(achievement.id)) errors.push(`成就 id 重复：${achievement.id}。`);
    achievementIds.add(achievement.id);
    if (!achievement.name || !achievement.description) errors.push(`成就 ${achievement.id} 缺少名称或描述。`);
  }

  if (PRESETS.length < 5) errors.push(`预设身份不足 5 类（当前 ${PRESETS.length} 类）。`);
  for (const preset of PRESETS) {
    if (!PRESET_MAP[preset.id]) errors.push(`预设身份 ${preset.id} 未注册。`);
    if (totalExtraPoints(preset.points) !== EXTRA_ABILITY_POINTS) {
      errors.push(`预设身份 ${preset.name} 的能力点总和不是 ${EXTRA_ABILITY_POINTS}。`);
    }
    for (const value of Object.values(preset.points)) {
      if (value < 0 || value > MAX_EXTRA_PER_ABILITY) errors.push(`预设身份 ${preset.name} 存在超出 0–${MAX_EXTRA_PER_ABILITY} 的能力点。`);
    }
    if (!(preset.origin in ORIGINS)) errors.push(`预设身份 ${preset.name} 的籍贯类型无效。`);
    if (!(preset.education in EDUCATIONS)) errors.push(`预设身份 ${preset.name} 的教育背景无效。`);
    if (!(preset.major in MAJORS)) errors.push(`预设身份 ${preset.name} 的专业背景无效。`);
    if (!(preset.entryPath in ENTRY_PATHS)) errors.push(`预设身份 ${preset.name} 的入职路径无效。`);
    if (!(preset.initialRegionId in REGIONS)) errors.push(`预设身份 ${preset.name} 的初始地区无效。`);
    if (!(INITIAL_REGIONS[preset.initialScope] ?? []).includes(preset.initialRegionId)) {
      errors.push(`预设身份 ${preset.name} 的初始地区与地域类型不匹配。`);
    }
    for (const domain of preset.domainOptions) {
      if (!VALID_DOMAINS.includes(domain)) errors.push(`预设身份 ${preset.name} 含未知岗位领域 ${domain}。`);
    }
    if (preset.domainOptions.length === 0) errors.push(`预设身份 ${preset.name} 没有适配领域。`);
  }

  if (RANK_ORDER.length !== 9) errors.push('职级数量不是 9 级。');
  if (DOMAIN_ORDER.length !== 6) errors.push('岗位领域数量不是 6 类。');
  if (DIFFICULTY_LIST.length !== 3) errors.push('难度数量不是 3 档。');

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      eventCount: ALL_EVENTS.length,
      categoryCounts,
      chainCount: CHAIN_IDS.length,
      chainNodeCount,
      fourChoiceEvents,
      conditionalChoices,
      outcomes,
      delayedEffects,
      riskRecords,
      endings,
      achievements: ACHIEVEMENTS.length,
      presets: PRESETS.length,
    },
  };
}

/* ------------------------------------------------------------------ */
/* 存档校验                                                            */
/* ------------------------------------------------------------------ */

function isObject(value: unknown): value is Record<string, any> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function checkNumberRange(value: unknown, min: number, max: number, label: string, errors: string[]): void {
  if (!isFiniteNumber(value) || value < min || value > max) {
    errors.push(`${label} 必须是 ${min}–${max} 之间的有限数。`);
  }
}

function checkNumberMap(
  value: unknown,
  keys: string[],
  label: string,
  errors: string[],
  min = 0,
  max = 100,
): void {
  if (!isObject(value)) {
    errors.push(`${label} 必须是对象。`);
    return;
  }
  for (const key of keys) {
    checkNumberRange(value[key], min, max, `${label}.${key}`, errors);
  }
}

function checkStringArray(value: unknown, label: string, errors: string[]): void {
  if (!Array.isArray(value) || value.some((v) => typeof v !== 'string')) {
    errors.push(`${label} 必须是字符串数组。`);
  }
}

function checkFiniteDeep(value: unknown, path: string, errors: string[]): void {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) errors.push(`${path} 不是有限数。`);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => checkFiniteDeep(item, `${path}[${index}]`, errors));
    return;
  }
  if (isObject(value)) {
    for (const [key, item] of Object.entries(value)) checkFiniteDeep(item, `${path}.${key}`, errors);
  }
}

function validateHistoryRecord(record: unknown, index: number, errors: string[]): void {
  const label = `history[${index}]`;
  if (!isObject(record)) {
    errors.push(`${label} 必须是对象。`);
    return;
  }
  if (!Number.isInteger(record.year) || record.year < 1) errors.push(`${label}.year 无效。`);
  if (!Number.isInteger(record.calendarYear)) errors.push(`${label}.calendarYear 无效。`);
  checkNumberRange(record.ageAfter, 0, 120, `${label}.ageAfter`, errors);
  checkNumberRange(record.rankAfter, 0, 8, `${label}.rankAfter`, errors);
  checkNumberRange(record.score, 0, 100, `${label}.score`, errors);
  if (typeof record.grade !== 'string') errors.push(`${label}.grade 无效。`);
  if (!isObject(record.dimensions)) {
    errors.push(`${label}.dimensions 无效。`);
  } else {
    for (const key of ['workPerformance', 'governanceEffectiveness', 'orgTrust', 'publicEvaluation', 'capabilityFit', 'compliance']) {
      checkNumberRange(record.dimensions[key], 0, 100, `${label}.dimensions.${key}`, errors);
    }
  }
  if (!isObject(record.governanceBefore) || !isObject(record.governanceAfter)) {
    errors.push(`${label} 治理快照无效。`);
  }
  if (!isObject(record.abilities)) errors.push(`${label}.abilities 无效。`);
}

function validateRiskRecordArray(value: unknown, errors: string[]): void {
  if (!Array.isArray(value)) {
    errors.push('riskRecords 必须是数组。');
    return;
  }
  const ids = new Set<string>();
  for (const [index, record] of value.entries()) {
    const label = `riskRecords[${index}]`;
    if (!isObject(record)) {
      errors.push(`${label} 必须是对象。`);
      continue;
    }
    if (typeof record.id !== 'string' || !record.id) errors.push(`${label}.id 无效。`);
    if (ids.has(record.id)) errors.push(`${label}.id 重复。`);
    ids.add(record.id);
    if (!VALID_RISK_KINDS.includes(record.kind)) errors.push(`${label}.kind 无效。`);
    if (![1, 2, 3].includes(record.severity)) errors.push(`${label}.severity 无效。`);
    if (!VALID_RISK_RECORD_STATUS.includes(record.status)) errors.push(`${label}.status 无效。`);
    if (!Number.isInteger(record.year) || record.year < 1) errors.push(`${label}.year 无效。`);
    if (!Number.isInteger(record.dueYear)) errors.push(`${label}.dueYear 无效。`);
    if (typeof record.title !== 'string' || !record.title) errors.push(`${label}.title 无效。`);
    if (typeof record.detail !== 'string') errors.push(`${label}.detail 无效。`);
  }
}

function validateYearRecordForHistory(value: unknown, errors: string[]): void {
  if (!Array.isArray(value)) {
    errors.push('history 必须是数组。');
    return;
  }
  for (const [index, record] of value.entries()) validateHistoryRecord(record, index, errors);
}

function validateAchievementList(value: unknown, errors: string[]): void {
  if (!Array.isArray(value) || value.some((v) => typeof v !== 'string')) {
    errors.push('achievements 必须是字符串数组。');
    return;
  }
  for (const id of value) {
    if (!ACHIEVEMENT_MAP[id]) errors.push(`achievements 含未知成就 ${id}。`);
  }
}

/** 校验一份已解析的 GameState 对象。返回中文错误列表；空数组表示通过。 */
export function validateGameState(input: unknown): string[] {
  const errors: string[] = [];
  if (!isObject(input)) return ['存档状态必须是对象。'];
  const s = input;

  if (s.version !== 1) errors.push('存档版本不受支持或缺少版本号。');
  if (typeof s.gameId !== 'string' || !s.gameId) errors.push('gameId 无效。');
  if (typeof s.seed !== 'string' || !s.seed) errors.push('seed 无效。');
  if (!Number.isInteger(s.rngState) || s.rngState < 0 || s.rngState > 0xffffffff) errors.push('rngState 无效。');
  if (!Number.isInteger(s.year) || s.year < 1) errors.push('year 无效。');
  if (!Number.isInteger(s.calendarYear)) errors.push('calendarYear 无效。');
  checkNumberRange(s.age, 18, 90, 'age', errors);
  if (!VALID_PHASES.includes(s.phase)) errors.push('phase 无效。');

  if (!isObject(s.setup)) {
    errors.push('setup 缺失。');
  } else {
    const setupValidation = validateSetup(s.setup as any);
    errors.push(...setupValidation.errors.map((e) => `setup：${e}`));
  }
  if (!isObject(s.profile)) {
    errors.push('profile 缺失。');
  } else {
    if (typeof s.profile.name !== 'string' || !s.profile.name) errors.push('profile.name 无效。');
    if (!['male', 'female', 'unspecified'].includes(s.profile.gender)) errors.push('profile.gender 无效。');
    checkNumberRange(s.profile.ageAtEntry, 18, 40, 'profile.ageAtEntry', errors);
    if (!(s.profile.initialDomain in DOMAINS)) errors.push('profile.initialDomain 无效。');
    if (!(s.profile.initialRegionId in REGIONS)) errors.push('profile.initialRegionId 无效。');
  }

  checkNumberMap(s.abilities, ['professional', 'execution', 'coordination', 'judgment', 'learning', 'massWork'], 'abilities', errors);
  checkNumberMap(
    s.metrics,
    ['performance', 'orgTrust', 'publicReputation', 'collaboration', 'integrity', 'experience'],
    'metrics',
    errors,
  );
  checkNumberMap(s.governance, ['economy', 'livelihood', 'fiscal', 'socialTrust', 'ecology'], 'governance', errors);
  checkNumberMap(s.governanceStart, ['economy', 'livelihood', 'fiscal', 'socialTrust', 'ecology'], 'governanceStart', errors);
  checkNumberMap(s.personal, ['health', 'stress', 'family', 'finance', 'risk'], 'personal', errors);

  if (!Number.isInteger(s.rank) || s.rank < 0 || s.rank > 8) errors.push('rank 无效。');
  if (!(s.domain in DOMAINS)) errors.push('domain 无效。');
  if (!(s.regionId in REGIONS)) errors.push('regionId 无效。');
  if (typeof s.positionTitle !== 'string') errors.push('positionTitle 无效。');
  for (const key of ['yearsInRank', 'yearsInDomain', 'yearsInSystem', 'grassrootsYears', 'focusStreak']) {
    if (!isFiniteNumber(s[key]) || s[key] < 0) errors.push(`${key} 无效。`);
  }
  if (!isFiniteNumber(s.retirementAge) || s.retirementAge < 55 || s.retirementAge > 65) errors.push('retirementAge 无效。');
  if (!Number.isInteger(s.promotionCooldown) || s.promotionCooldown < 0) errors.push('promotionCooldown 无效。');
  if (!Number.isInteger(s.promotionRestrictionYears) || s.promotionRestrictionYears < 0) errors.push('promotionRestrictionYears 无效。');
  if (s.focus !== undefined && !VALID_FOCUS.includes(s.focus)) errors.push('focus 无效。');
  if (s.pace !== undefined && !VALID_PACE.includes(s.pace)) errors.push('pace 无效。');
  if (s.lastFocus !== undefined && !VALID_FOCUS.includes(s.lastFocus)) errors.push('lastFocus 无效。');
  checkStringArray(s.distinctDomains, 'distinctDomains', errors);
  if (Array.isArray(s.distinctDomains)) {
    for (const domain of s.distinctDomains) if (!VALID_DOMAINS.includes(domain)) errors.push(`distinctDomains 含未知领域 ${domain}。`);
  }

  if (!Array.isArray(s.pendingEvents) || s.pendingEvents.some((id: unknown) => typeof id !== 'string' || !KNOWN_EVENT_IDS.has(id as string))) {
    errors.push('pendingEvents 含未知事件或格式无效。');
  }
  if (s.currentEventId !== undefined && (typeof s.currentEventId !== 'string' || !KNOWN_EVENT_IDS.has(s.currentEventId))) {
    errors.push('currentEventId 含未知事件。');
  }
  if (s.pendingEnding !== undefined) {
    if (!isObject(s.pendingEnding) || !VALID_ENDING_REASONS.includes(s.pendingEnding.reason)) errors.push('pendingEnding 无效。');
  }
  if (s.ending !== undefined) {
    if (!isObject(s.ending)) {
      errors.push('ending 无效。');
    } else {
      if (!VALID_ENDING_REASONS.includes(s.ending.reason)) errors.push('ending.reason 无效。');
      if (typeof s.ending.primaryTitle !== 'string') errors.push('ending.primaryTitle 无效。');
      if (!isFiniteNumber(s.ending.overallScore) || s.ending.overallScore < 0 || s.ending.overallScore > 100) errors.push('ending.overallScore 无效。');
      if (!Array.isArray(s.ending.additionalEvaluations)) errors.push('ending.additionalEvaluations 无效。');
    }
  }

  validateYearRecordForHistory(s.history, errors);
  validateRiskRecordArray(s.riskRecords, errors);
  if (!Array.isArray(s.decisionLog)) errors.push('decisionLog 必须是数组。');
  if (!Array.isArray(s.careerChanges)) errors.push('careerChanges 必须是数组。');
  checkStringArray(s.flags, 'flags', errors);
  if (!isObject(s.triggeredEvents)) errors.push('triggeredEvents 必须是对象。');
  if (isObject(s.triggeredEvents)) {
    for (const [id, record] of Object.entries(s.triggeredEvents)) {
      if (!KNOWN_EVENT_IDS.has(id)) errors.push(`triggeredEvents 含未知事件 ${id}。`);
      if (!isObject(record) || !isFiniteNumber(record.count) || record.count < 0 || !isFiniteNumber(record.lastYear)) {
        errors.push(`triggeredEvents.${id} 无效。`);
      }
    }
  }
  if (!Array.isArray(s.delayedEffects)) errors.push('delayedEffects 必须是数组。');
  if (Array.isArray(s.delayedEffects)) {
    for (const [index, delayed] of s.delayedEffects.entries()) {
      if (!isObject(delayed)) {
        errors.push(`delayedEffects[${index}] 无效。`);
        continue;
      }
      if (!KNOWN_EVENT_IDS.has(delayed.sourceEventId)) errors.push(`delayedEffects[${index}].sourceEventId 含未知事件。`);
      if (!Number.isFinite(delayed.dueYear)) errors.push(`delayedEffects[${index}].dueYear 无效。`);
      if (typeof delayed.applied !== 'boolean') errors.push(`delayedEffects[${index}].applied 无效。`);
    }
  }
  if (!Array.isArray(s.pendingChains)) errors.push('pendingChains 必须是数组。');
  if (Array.isArray(s.pendingChains)) {
    for (const [index, chain] of s.pendingChains.entries()) {
      if (!isObject(chain) || typeof chain.eventId !== 'string' || !EVENT_MAP[chain.eventId]) {
        errors.push(`pendingChains[${index}] 含未知事件。`);
      }
    }
  }
  if (!Array.isArray(s.completedChains) || s.completedChains.some((id: unknown) => !(CHAIN_IDS as readonly string[]).includes(id as string))) {
    errors.push('completedChains 无效。');
  }
  if (!Array.isArray(s.chainStarted) || s.chainStarted.some((id: unknown) => !(CHAIN_IDS as readonly string[]).includes(id as string))) {
    errors.push('chainStarted 无效。');
  }
  validateAchievementList(s.achievements, errors);
  if (!isObject(s.stats)) {
    errors.push('stats 无效。');
  } else {
    for (const key of ['eventsResolved', 'promotions', 'transfers', 'crisesHandled', 'chainCompletions', 'reviewCount', 'sanctions']) {
      if (!isFiniteNumber(s.stats[key]) || s.stats[key] < 0) errors.push(`stats.${key} 无效。`);
    }
  }
  if (s.activeReview !== undefined) {
    if (!isObject(s.activeReview) || !Array.isArray(s.activeReview.recordIds) || !isFiniteNumber(s.activeReview.dueYear)) {
      errors.push('activeReview 无效。');
    }
  }
  if (!VALID_RISK_STATUS.includes(s.riskStatus)) errors.push('riskStatus 无效。');
  if (s.currentResolution !== undefined) {
    if (!isObject(s.currentResolution)) {
      errors.push('currentResolution 无效。');
    } else {
      if (typeof s.currentResolution.eventId !== 'string' || !KNOWN_EVENT_IDS.has(s.currentResolution.eventId)) errors.push('currentResolution.eventId 无效。');
      if (typeof s.currentResolution.choiceId !== 'string') errors.push('currentResolution.choiceId 无效。');
      validateEffects(s.currentResolution.appliedEffects, 'currentResolution.appliedEffects', errors);
    }
  }
  if (s.annualReview !== undefined) {
    if (!isObject(s.annualReview)) {
      errors.push('annualReview 无效。');
    } else {
      checkNumberRange(s.annualReview.score, 0, 100, 'annualReview.score', errors);
      if (!VALID_FOCUS.includes(s.annualReview.focus)) errors.push('annualReview.focus 无效。');
      if (!VALID_PACE.includes(s.annualReview.pace)) errors.push('annualReview.pace 无效。');
      if (!Array.isArray(s.annualReview.reasons)) errors.push('annualReview.reasons 无效。');
      if (!isObject(s.annualReview.dimensions)) errors.push('annualReview.dimensions 无效。');
    }
  }

  // 阶段一致性。
  if (s.phase === 'EVENT_PENDING' || s.phase === 'EVENT_RESOLVED') {
    if (!s.currentEventId) errors.push('事件阶段缺少 currentEventId。');
    if (s.phase === 'EVENT_RESOLVED' && !s.currentResolution) errors.push('事件结果阶段缺少 currentResolution。');
    if (s.annualReview !== undefined) errors.push('事件阶段不应存在 annualReview。');
  }
  if (s.phase === 'EVENT_PENDING' && s.currentResolution !== undefined) {
    errors.push('EVENT_PENDING 阶段不应存在 currentResolution。');
  }
  if (s.phase === 'YEAR_START') {
    if (s.currentEventId !== undefined) errors.push('YEAR_START 阶段不应存在 currentEventId。');
    if (Array.isArray(s.pendingEvents) && s.pendingEvents.length > 0) errors.push('YEAR_START 阶段不应存在待处理事件。');
  }
  if (s.phase === 'ANNUAL_REVIEW') {
    if (!s.annualReview) errors.push('ANNUAL_REVIEW 阶段缺少 annualReview。');
    if (s.currentEventId !== undefined) errors.push('ANNUAL_REVIEW 阶段不应存在 currentEventId。');
  }
  if (s.phase === 'ENDING' && !s.ending) errors.push('ENDING 阶段缺少 ending。');
  if (s.ending !== undefined && !['ANNUAL_REVIEW', 'ENDING'].includes(s.phase)) {
    errors.push('存在 ending 时阶段必须为 ANNUAL_REVIEW 或 ENDING。');
  }
  if (s.phase === 'ENDING' && s.currentEventId !== undefined) errors.push('ENDING 阶段不应存在 currentEventId。');

  // 若处于事件阶段，检查事件可被解析且至少有一个可选项。
  if ((s.phase === 'EVENT_PENDING' || s.phase === 'EVENT_RESOLVED') && s.currentEventId) {
    try {
      const state = s as GameState;
      if (s.currentEventId === REVIEW_EVENT_ID && !s.activeReview) {
        errors.push('当前为审查事件，但缺少 activeReview。');
      } else {
        const event = getEventDefinition(state, s.currentEventId);
        if (!event) {
          errors.push(`当前事件 ${s.currentEventId} 无法解析。`);
        } else if (s.phase === 'EVENT_PENDING') {
          const enabled = event.choices.some((choice) => evaluateConditions(state, choice.conditions));
          if (!enabled) errors.push(`当前事件 ${s.currentEventId} 没有可选项。`);
        }
      }
    } catch (error) {
      errors.push(`当前事件无法解析：${error instanceof Error ? error.message : '未知错误'}`);
    }
  }

  checkFiniteDeep(s, 'state', errors);
  // 去重，避免同一错误重复刷屏。
  return [...new Set(errors)];
}

export interface ParsedSave {
  ok: boolean;
  state?: GameState;
  envelope?: SaveEnvelope;
  savedAt?: string;
  errors: string[];
}

/**
 * 解析导入的存档 JSON。支持导出信封 { version, savedAt, state }，
 * 也兼容直接粘贴的 GameState。版本不符或字段无效时不会修改现有存档。
 */
export function parseSavePayload(raw: unknown): ParsedSave {
  if (!isObject(raw)) return { ok: false, errors: ['存档内容不是有效的 JSON 对象。'] };
  const errors: string[] = [];
  let stateCandidate: unknown;
  let version: unknown = raw.version;
  let savedAt: string | undefined;
  if ('state' in raw) {
    stateCandidate = raw.state;
    if (!isObject(raw.state)) errors.push('存档缺少有效的 state 对象。');
    if (raw.savedAt !== undefined) {
      if (typeof raw.savedAt !== 'string') errors.push('savedAt 无效。');
      else savedAt = raw.savedAt;
    }
    if (version !== 1) errors.push(`存档版本不受支持（版本 ${String(version)}）。当前仅支持版本 1。`);
  } else {
    stateCandidate = raw;
    if (isObject(stateCandidate)) version = stateCandidate.version;
  }
  if (!isObject(stateCandidate)) return { ok: false, errors: [...new Set(errors.concat('存档缺少有效的状态数据。'))] };
  const stateErrors = validateGameState(stateCandidate);
  errors.push(...stateErrors);
  if (errors.length > 0) return { ok: false, errors: [...new Set(errors)] };
  const state = stateCandidate as unknown as GameState;
  const envelope: SaveEnvelope = {
    version: 1,
    savedAt: savedAt ?? new Date().toISOString(),
    label: typeof raw.label === 'string' ? raw.label : undefined,
    state,
  };
  return { ok: true, state, envelope, savedAt: envelope.savedAt, errors: [] };
}

export function assertValidState(state: unknown): asserts state is GameState {
  const errors = validateGameState(state);
  if (errors.length > 0) throw new Error(errors.join('；'));
}

export function contentStats(): ContentValidationResult['stats'] {
  return validateContent().stats;
}

export { VALID_FOCUS, VALID_PACE, VALID_DOMAINS, VALID_DIFFICULTIES, KNOWN_EVENT_IDS };
