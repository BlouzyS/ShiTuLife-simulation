import type { AbilityKey, FocusId, PaceId } from '@/domain/types';
import type { ShortEffects } from '@/domain/effects';

export interface FocusDef {
  id: FocusId;
  name: string;
  glyph: string;
  tagline: string;
  description: string;
  /** 效果基准值，结算时按能力匹配、地区需求、重复次数与节奏缩放。 */
  effects: ShortEffects;
  abilityWeights: Partial<Record<AbilityKey, number>>;
  longTermCost: string;
  riskHint: string;
}

export const FOCUSES: Record<FocusId, FocusDef> = {
  economy: {
    id: 'economy',
    name: '经济发展',
    glyph: '经',
    tagline: '把产业、就业与投资推向前台',
    description: '集中精力抓项目、产业与营商环境。见效可能较快，但财政、生态与执行风险会随之累积。',
    effects: {
      economy: 3.4,
      fiscal: -0.5,
      ecology: -0.4,
      performance: 2.8,
      publicReputation: 0.2,
      collaboration: 0.1,
      stress: 1.2,
      professional: 0.35,
      judgment: 0.25,
      execution: 0.15,
      experience: 1.0,
    },
    abilityWeights: { professional: 0.4, judgment: 0.3, execution: 0.2, coordination: 0.1 },
    longTermCost: '财政约束、生态压力与项目执行风险',
    riskHint: '若地区需求不匹配或连续多年重复，收益会递减，副作用更明显。',
  },
  publicservice: {
    id: 'publicservice',
    name: '公共服务',
    glyph: '民',
    tagline: '把资源送到学校和医院门口',
    description: '聚焦教育、医疗、养老与公共服务可及性。群众感受更直接，但短期经济绩效有限、财政消耗较大。',
    effects: {
      livelihood: 3.6,
      socialTrust: 0.4,
      fiscal: -0.5,
      performance: 2.2,
      publicReputation: 0.8,
      orgTrust: 0.1,
      stress: 1.0,
      massWork: 0.35,
      execution: 0.2,
      coordination: 0.15,
      experience: 1.0,
    },
    abilityWeights: { massWork: 0.35, execution: 0.25, coordination: 0.2, professional: 0.2 },
    longTermCost: '财政支出刚性与短期经济绩效的让位',
    riskHint: '民生项目需要持续投入，重复投入而缺少机制建设时，边际效果会下降。',
  },
  fiscal: {
    id: 'fiscal',
    name: '财政稳健',
    glyph: '财',
    tagline: '给未来留出可以周转的空间',
    description: '压降低效支出、管理债务与预算纪律。抗冲击能力会改善，但项目推进速度可能放慢。',
    effects: {
      fiscal: 3.2,
      socialTrust: 0.1,
      economy: -0.3,
      performance: 1.7,
      orgTrust: 0.5,
      collaboration: 0.1,
      stress: 0.9,
      professional: 0.35,
      judgment: 0.2,
      coordination: 0.1,
      experience: 1.0,
    },
    abilityWeights: { professional: 0.35, judgment: 0.3, coordination: 0.2, execution: 0.15 },
    longTermCost: '部分项目延后，短期增长动能放缓',
    riskHint: '财政纪律需要与公共服务底线平衡，过度紧缩也可能伤害民生与信任。',
  },
  grassroots: {
    id: 'grassroots',
    name: '基层治理',
    glyph: '基',
    tagline: '把矛盾化解在离群众最近的地方',
    description: '走村入户、处理诉求、修复公共信任。社会信任与群众工作经验会积累，但大型项目机会较少。',
    effects: {
      socialTrust: 3.2,
      livelihood: 1.2,
      fiscal: -0.2,
      performance: 1.9,
      publicReputation: 0.7,
      orgTrust: 0.2,
      stress: 1.3,
      massWork: 0.4,
      coordination: 0.2,
      execution: 0.15,
      experience: 1.0,
    },
    abilityWeights: { massWork: 0.4, coordination: 0.25, execution: 0.2, judgment: 0.15 },
    longTermCost: '重大项目与显性经济成绩的机会减少',
    riskHint: '基层工作见效慢，若只做“运动式”治理，容易出现反复与资源浪费。',
  },
  institution: {
    id: 'institution',
    name: '制度建设',
    glyph: '制',
    tagline: '让正确的事不依赖某个人的坚持',
    description: '完善流程、规则与协同机制。组织信任和长期效率会改善，但当年显性成绩通常不突出。',
    effects: {
      fiscal: 0.8,
      socialTrust: 1.2,
      economy: 0.4,
      performance: 1.2,
      orgTrust: 0.8,
      collaboration: 0.4,
      stress: 0.7,
      coordination: 0.35,
      learning: 0.2,
      professional: 0.15,
      experience: 1.1,
    },
    abilityWeights: { coordination: 0.35, learning: 0.25, professional: 0.2, judgment: 0.2 },
    longTermCost: '短期成绩不显眼，需要耐心与持续推动',
    riskHint: '制度设计若脱离执行条件，容易停在纸面；需要跟踪落实情况。',
  },
  learning: {
    id: 'learning',
    name: '学习与调整',
    glyph: '学',
    tagline: '停下来校准方向，再出发',
    description: '培训、复盘与轮岗学习。能力成长和压力缓解更明显，但当年任务绩效增量有限。',
    effects: {
      socialTrust: 0.3,
      performance: 0.5,
      orgTrust: 0.3,
      collaboration: 0.1,
      stress: -1.8,
      family: 0.5,
      learning: 0.55,
      professional: 0.25,
      judgment: 0.2,
      experience: 1.5,
    },
    abilityWeights: { learning: 0.4, professional: 0.25, judgment: 0.2, coordination: 0.15 },
    longTermCost: '当年绩效增量有限，可能错过短期机会',
    riskHint: '学习需要转化为行动；长期只学习不担当，组织评价也会受到影响。',
  },
};

export const FOCUS_ORDER: FocusId[] = ['economy', 'publicservice', 'fiscal', 'grassroots', 'institution', 'learning'];

export interface PaceDef {
  id: PaceId;
  name: string;
  tagline: string;
  description: string;
  workMultiplier: number;
  performanceBonus: number;
  stressDelta: number;
  healthDelta: number;
  familyDelta: number;
  orgTrustDelta: number;
  publicReputationDelta: number;
  backfireBase: number;
  breakthroughBase: number;
  longTermCost: string;
}

export const PACES: Record<PaceId, PaceDef> = {
  balanced: {
    id: 'balanced',
    name: '均衡履职',
    tagline: '稳住节奏，持续输出',
    description: '按正常节奏推进工作，成长与生活相对稳定。没有额外加成，也没有明显透支。',
    workMultiplier: 1.0,
    performanceBonus: 0.8,
    stressDelta: 0.9,
    healthDelta: 0,
    familyDelta: 0,
    orgTrustDelta: 0,
    publicReputationDelta: 0,
    backfireBase: 0,
    breakthroughBase: 0,
    longTermCost: '不冒进，但也不会自动获得超额机会',
  },
  sprint: {
    id: 'sprint',
    name: '重点攻坚',
    tagline: '集中力量，把硬骨头啃下来',
    description: '把更多时间和精力压到年度重点上。工作表现有机会提升，但压力、健康与家庭代价更高，结果波动也更大。',
    workMultiplier: 1.2,
    performanceBonus: 2.5,
    stressDelta: 4.0,
    healthDelta: -1.0,
    familyDelta: -1.6,
    orgTrustDelta: -0.1,
    publicReputationDelta: 0,
    backfireBase: 0.1,
    breakthroughBase: 0.12,
    longTermCost: '压力与健康透支，失败波动更大',
  },
  recovery: {
    id: 'recovery',
    name: '恢复调整',
    tagline: '把身体和家庭放回日程表',
    description: '主动降低工作强度，留出休息、陪伴与复盘时间。压力和健康会改善，但当年绩效与部分评价会受到影响。',
    workMultiplier: 0.6,
    performanceBonus: -0.6,
    stressDelta: -7.0,
    healthDelta: 1.5,
    familyDelta: 1.6,
    orgTrustDelta: -0.2,
    publicReputationDelta: -0.2,
    backfireBase: 0,
    breakthroughBase: 0,
    longTermCost: '短期表现机会减少，可能错过晋升窗口',
  },
};

export const PACE_ORDER: PaceId[] = ['balanced', 'sprint', 'recovery'];
