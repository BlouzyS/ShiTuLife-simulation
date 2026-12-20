import { DIFFICULTIES, TIME_MODES } from '@/data/difficulty';
import { DOMAINS } from '@/data/domains';
import { FOCUSES, PACES } from '@/data/focuses';
import { RANK_NAMES } from '@/data/ranks';
import { REGIONS, governanceComposite } from '@/data/regions';
import { getRiskLevel, riskReasons } from './risk';
import { formatSigned, round1 } from './effects';
import type { AbilityKey, DomainId, FocusId, GameState, GovernanceKey, Grade, MetricKey, PaceId, PersonalKey, Phase, Rank } from './types';

export const ABILITY_ROWS: { key: AbilityKey; label: string; description: string }[] = [
  { key: 'professional', label: '专业能力', description: '设计、分析并落实复杂公共政策' },
  { key: 'execution', label: '执行力', description: '完成任务、落实速度与实际成效' },
  { key: 'coordination', label: '协调能力', description: '部门协作、利益平衡与组织管理' },
  { key: 'judgment', label: '决策判断', description: '不确定条件下的取舍与危机应对' },
  { key: 'learning', label: '学习能力', description: '培训、轮岗与项目经历带来的成长' },
  { key: 'massWork', label: '群众工作能力', description: '理解公众诉求、沟通与解决矛盾' },
];

export const METRIC_ROWS: { key: MetricKey; label: string; description: string }[] = [
  { key: 'performance', label: '工作绩效', description: '近期履职成果' },
  { key: 'orgTrust', label: '组织信任', description: '长期可靠性与责任承担' },
  { key: 'publicReputation', label: '群众口碑', description: '服务成效与公平性评价' },
  { key: 'collaboration', label: '同事协作', description: '团队合作与跨部门关系' },
  { key: 'integrity', label: '廉洁记录', description: '规则遵守与公共利益导向' },
  { key: 'experience', label: '经验积累', description: '年限、岗位难度与任务历练' },
];

export const GOVERNANCE_ROWS: { key: GovernanceKey; label: string; description: string }[] = [
  { key: 'economy', label: '经济活力', description: '就业、产业与经济活动' },
  { key: 'livelihood', label: '民生水平', description: '公共服务可及性与质量' },
  { key: 'fiscal', label: '财政状况', description: '预算空间与债务压力' },
  { key: 'socialTrust', label: '社会信任', description: '对治理公平与可靠性的感受' },
  { key: 'ecology', label: '生态环境', description: '长期环境质量与可持续性' },
];

export const PERSONAL_ROWS: { key: PersonalKey; label: string; description: string; hidden?: boolean }[] = [
  { key: 'health', label: '健康', description: '年龄、劳动强度与长期压力' },
  { key: 'stress', label: '压力', description: '短期可控，长期累积会影响健康' },
  { key: 'family', label: '家庭关系', description: '时间投入与长期选择的结果' },
  { key: 'finance', label: '财务稳定度', description: '合法收入与生活支出形成的状态' },
  { key: 'risk', label: '职业风险', description: '由具体记录与风险积累综合形成', hidden: true },
];

export const GRADE_TONE: Record<Grade, 'excellent' | 'good' | 'pass' | 'needs'> = {
  优秀: 'excellent',
  良好: 'good',
  合格: 'pass',
  需改进: 'needs',
};

export const PHASE_LABELS: Record<Phase, string> = {
  YEAR_START: '年度开局',
  EVENT_PENDING: '事件待决',
  EVENT_RESOLVED: '事件结果',
  ANNUAL_REVIEW: '年度考核',
  ENDING: '人生结局',
};

export function rankName(rank: Rank): string {
  return RANK_NAMES[rank];
}

export function domainName(id: DomainId): string {
  return DOMAINS[id]?.name ?? id;
}

export function domainShortName(id: DomainId): string {
  return DOMAINS[id]?.shortName ?? id;
}

export function regionDisplay(regionId: string): string {
  const region = REGIONS[regionId];
  return region ? `${region.name} · ${region.levelLabel}` : '未知地区';
}

export function focusName(id: FocusId | undefined): string {
  return id ? FOCUSES[id].name : '未选择';
}

export function paceName(id: PaceId | undefined): string {
  return id ? PACES[id].name : '未选择';
}

export function difficultyName(id: GameState['setup']['difficulty']): string {
  return DIFFICULTIES[id].name;
}

export function timeModeName(id: GameState['setup']['timeMode']): string {
  return TIME_MODES[id].name;
}

export function riskSummary(state: GameState): {
  level: string;
  tone: 'low' | 'mid' | 'high' | 'extreme';
  reasons: string[];
} {
  const level = getRiskLevel(state.personal.risk);
  return { level: level.label, tone: level.tone, reasons: riskReasons(state) };
}

export function governanceAverage(state: GameState): number {
  return round1(governanceComposite(state.governance));
}

export function signed(value: number): string {
  return formatSigned(value);
}

export function toneForValue(value: number): 'low' | 'mid' | 'high' {
  if (value >= 70) return 'high';
  if (value >= 45) return 'mid';
  return 'low';
}

export function riskToneForValue(value: number): 'low' | 'mid' | 'high' | 'extreme' {
  return getRiskLevel(value).tone;
}

export function primaryGovernanceHint(state: GameState): string {
  const region = REGIONS[state.regionId];
  return region?.focusAdvice ?? '';
}

export function abilityValueLabel(value: number): string {
  if (value >= 85) return '突出';
  if (value >= 70) return '较强';
  if (value >= 55) return '稳健';
  if (value >= 40) return '基础';
  return '待积累';
}

export function metricValueLabel(value: number): string {
  if (value >= 85) return '优秀';
  if (value >= 70) return '良好';
  if (value >= 55) return '合格';
  return '需改进';
}
