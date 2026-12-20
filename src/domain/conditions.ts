import { REGIONS } from '@/data/regions';
import { DOMAINS } from '@/data/domains';
import { EFFECT_KEY_LABELS } from './effects';
import type { Condition, ConditionOp, ConditionValue, EffectKey, GameState } from './types';

const SIMPLE_NUMERIC_PATHS = new Set([
  'rank',
  'age',
  'year',
  'calendarYear',
  'yearsInRank',
  'yearsInDomain',
  'yearsInSystem',
  'grassrootsYears',
  'promotionCooldown',
  'promotionRestrictionYears',
  'focusStreak',
  'domains.count',
  'chains.completed',
  'risk.pending',
  'risk.maxSeverity',
  'retirementAge',
]);

const STRING_PATHS = new Set(['region.level', 'region.scenario', 'mode', 'difficulty', 'riskStatus']);

const EFFECT_PREFIXES = ['abilities.', 'metrics.', 'governance.', 'personal.'];

export function isValidConditionPath(path: string): boolean {
  if (SIMPLE_NUMERIC_PATHS.has(path) || STRING_PATHS.has(path)) return true;
  if (EFFECT_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    const key = path.replace('abilities.', 'ability.');
    return key in EFFECT_KEY_LABELS;
  }
  if (path.startsWith('flags.')) return /^flags\.[a-zA-Z0-9_.:-]+$/.test(path);
  if (path.startsWith('domains.has.')) return path.slice('domains.has.'.length) in DOMAINS;
  if (path.startsWith('chains.has.')) return /^chains\.has\.[a-zA-Z0-9_:-]+$/.test(path);
  if (path === 'ending.reason') return true;
  return false;
}

/** 解析条件路径。只读取白名单内的字段，不使用 eval 或任意属性访问。 */
export function resolveConditionPath(state: GameState, path: string): ConditionValue | undefined {
  switch (path) {
    case 'rank':
      return state.rank;
    case 'age':
      return state.age;
    case 'year':
      return state.year;
    case 'calendarYear':
      return state.calendarYear;
    case 'yearsInRank':
      return state.yearsInRank;
    case 'yearsInDomain':
      return state.yearsInDomain;
    case 'yearsInSystem':
      return state.yearsInSystem;
    case 'grassrootsYears':
      return state.grassrootsYears;
    case 'promotionCooldown':
      return state.promotionCooldown;
    case 'promotionRestrictionYears':
      return state.promotionRestrictionYears;
    case 'focusStreak':
      return state.focusStreak;
    case 'domains.count':
      return state.distinctDomains.length;
    case 'chains.completed':
      return state.completedChains.length;
    case 'risk.pending':
      return state.riskRecords.filter((r) => r.status === 'recorded' || r.status === 'under_review').length;
    case 'risk.maxSeverity':
      return state.riskRecords.reduce((max, r) => Math.max(max, r.severity), 0);
    case 'retirementAge':
      return state.retirementAge;
    case 'region.level':
      return REGIONS[state.regionId]?.level ?? 'county';
    case 'region.scenario':
      return REGIONS[state.regionId]?.scenario ?? '';
    case 'mode':
      return state.setup.timeMode;
    case 'difficulty':
      return state.setup.difficulty;
    case 'riskStatus':
      return state.riskStatus;
    case 'ending.reason':
      return state.ending?.reason;
    default:
      break;
  }
  if (path.startsWith('flags.')) return state.flags.includes(path.slice('flags.'.length));
  if (path.startsWith('domains.has.')) {
    const domain = path.slice('domains.has.'.length);
    return state.distinctDomains.includes(domain as GameState['domain']);
  }
  if (path.startsWith('chains.has.')) return state.completedChains.includes(path.slice('chains.has.'.length));
  if (path.startsWith('abilities.')) {
    return state.abilities[path.slice('abilities.'.length) as keyof GameState['abilities']];
  }
  if (path.startsWith('metrics.')) {
    return state.metrics[path.slice('metrics.'.length) as keyof GameState['metrics']];
  }
  if (path.startsWith('governance.')) {
    return state.governance[path.slice('governance.'.length) as keyof GameState['governance']];
  }
  if (path.startsWith('personal.')) {
    return state.personal[path.slice('personal.'.length) as keyof GameState['personal']];
  }
  return undefined;
}

function compare(actual: ConditionValue | undefined, op: ConditionOp, expected: ConditionValue): boolean {
  if (actual === undefined) return false;
  if (typeof actual === 'number' && typeof expected === 'number') {
    switch (op) {
      case '>=':
        return actual >= expected;
      case '<=':
        return actual <= expected;
      case '>':
        return actual > expected;
      case '<':
        return actual < expected;
      case '==':
        return actual === expected;
      case '!=':
        return actual !== expected;
      default:
        return false;
    }
  }
  if (typeof actual === 'string' && typeof expected === 'string') {
    if (op === '==') return actual === expected;
    if (op === '!=') return actual !== expected;
    return false;
  }
  if (typeof actual === 'boolean' && typeof expected === 'boolean') {
    if (op === '==') return actual === expected;
    if (op === '!=') return actual !== expected;
    return false;
  }
  return false;
}

export function evaluateCondition(state: GameState, condition: Condition): boolean {
  const actual = resolveConditionPath(state, condition.path);
  return compare(actual, condition.op, condition.value);
}

export function evaluateConditions(state: GameState, conditions: Condition[] | undefined): boolean {
  if (!conditions || conditions.length === 0) return true;
  return conditions.every((c) => evaluateCondition(state, c));
}

const PATH_LABELS: Record<string, string> = {
  rank: '职级',
  age: '年龄',
  year: '任职年份',
  calendarYear: '年份',
  yearsInRank: '本级任职年限',
  yearsInDomain: '岗位领域年限',
  yearsInSystem: '服务年限',
  grassrootsYears: '基层服务年限',
  promotionCooldown: '晋升冷却',
  promotionRestrictionYears: '处分影响期',
  focusStreak: '同一工作重点连续年数',
  'domains.count': '岗位领域数',
  'chains.completed': '完整事件链数',
  'risk.pending': '待处理风险记录数',
  'risk.maxSeverity': '风险记录严重程度',
  retirementAge: '退休年龄',
  'region.level': '工作地区层级',
  'region.scenario': '地区情景',
  mode: '时间模式',
  difficulty: '难度',
  riskStatus: '风险处理状态',
  'ending.reason': '结局原因',
};

function pathLabel(path: string): string {
  if (PATH_LABELS[path]) return PATH_LABELS[path];
  if (path.startsWith('flags.')) return '特定经历';
  if (path.startsWith('domains.has.')) {
    const id = path.slice('domains.has.'.length);
    return `具备${DOMAINS[id as keyof typeof DOMAINS]?.name ?? id}履历`;
  }
  if (path.startsWith('chains.has.')) return '已完成指定事件链';
  const key = path.replace('abilities.', 'ability.').replace('metrics.', 'metrics.').replace('governance.', 'governance.').replace('personal.', 'personal.');
  return EFFECT_KEY_LABELS[key as EffectKey] ?? path;
}

function valueLabel(path: string, value: ConditionValue): string {
  if (path === 'mode') return value === 'quick' ? '快速模式' : '标准模式';
  if (path === 'difficulty') {
    if (value === 'easy') return '轻松模式';
    if (value === 'challenge') return '挑战模式';
    return '标准模式';
  }
  if (path === 'region.level') {
    return { county: '县域', district: '城区', city: '地市', province: '省级', national: '国家层面' }[String(value)] ?? String(value);
  }
  if (typeof value === 'boolean') return value ? '是' : '否';
  return String(value);
}

/** 生成选项禁用时的可读原因。优先使用数据中手写的 lockedText。 */
export function describeCondition(condition: Condition): string {
  const label = pathLabel(condition.path);
  if (typeof condition.value === 'boolean') {
    return condition.value ? `需要：${label}` : `需要：不具备${label}`;
  }
  const opLabel: Record<ConditionOp, string> = {
    '>=': '不低于',
    '<=': '不高于',
    '>': '高于',
    '<': '低于',
    '==': '等于',
    '!=': '不等于',
  };
  return `需要：${label}${opLabel[condition.op]}${valueLabel(condition.path, condition.value)}`;
}

export function describeConditions(conditions: Condition[] | undefined): string {
  if (!conditions || conditions.length === 0) return '';
  return conditions.map(describeCondition).join('；');
}
