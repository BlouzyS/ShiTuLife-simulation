import type { AbilityKey, DomainId } from '@/domain/types';

export interface DomainDef {
  id: DomainId;
  name: string;
  shortName: string;
  glyph: string;
  description: string;
  focusHint: string;
  abilityWeights: Record<AbilityKey, number>;
  positions: [string, string, string, string, string, string, string, string, string];
}

/** 六类岗位领域。岗位名称均为虚构游戏设定。 */
export const DOMAINS: Record<DomainId, DomainDef> = {
  grassroots: {
    id: 'grassroots',
    name: '基层综合治理',
    shortName: '基层治理',
    glyph: '基',
    description: '群众工作、公共服务与基层应急。事情具体、关系复杂，最考验耐心与现场判断。',
    focusHint: '基层治理、公共服务',
    abilityWeights: {
      professional: 0.15,
      execution: 0.2,
      coordination: 0.15,
      judgment: 0.15,
      learning: 0.05,
      massWork: 0.3,
    },
    positions: [
      '驻村工作队员',
      '综合办公室副主任',
      '乡镇综合部门负责人',
      '县域部门副负责人',
      '县域部门负责人',
      '地市重要部门分管负责人',
      '地市综合治理负责人',
      '省域跨领域治理副主管',
      '国家层面综合公共事务主要负责人',
    ],
  },
  economy: {
    id: 'economy',
    name: '经济与发展',
    shortName: '经济发展',
    glyph: '经',
    description: '产业发展、就业、投资与经济平衡。每一个增长数字背后，都有结构、环境和人的代价。',
    focusHint: '经济发展、财政稳健',
    abilityWeights: {
      professional: 0.3,
      execution: 0.1,
      coordination: 0.15,
      judgment: 0.25,
      learning: 0.1,
      massWork: 0.1,
    },
    positions: [
      '产业服务科科员',
      '经济工作专班副组长',
      '发展改革科室负责人',
      '县域经济部门副负责人',
      '地市经济部门负责人',
      '省域产业规划副主管',
      '地市经济综合负责人',
      '省域经济发展副主管',
      '国家层面经济公共事务主要负责人',
    ],
  },
  finance: {
    id: 'finance',
    name: '财政与资源管理',
    shortName: '财政资源',
    glyph: '财',
    description: '预算、债务压力与公共项目资金。钱从哪里来、花到哪里去、以后怎么还，都是治理问题。',
    focusHint: '财政稳健、制度建设',
    abilityWeights: {
      professional: 0.32,
      execution: 0.12,
      coordination: 0.14,
      judgment: 0.24,
      learning: 0.1,
      massWork: 0.08,
    },
    positions: [
      '预算科科员',
      '财政业务组副组长',
      '财政预算科室负责人',
      '县域财政部门副负责人',
      '地市财政部门负责人',
      '省域财政管理副主管',
      '省域财政综合负责人',
      '省域财政与资源管理副主管',
      '国家层面财政公共事务主要负责人',
    ],
  },
  construction: {
    id: 'construction',
    name: '城乡建设',
    shortName: '城乡建设',
    glyph: '建',
    description: '基础设施、住房、环境与区域规划。项目看得见，长期维护与生态成本却常常来得更晚。',
    focusHint: '经济发展、公共服务、制度建设',
    abilityWeights: {
      professional: 0.28,
      execution: 0.2,
      coordination: 0.15,
      judgment: 0.15,
      learning: 0.07,
      massWork: 0.15,
    },
    positions: [
      '项目规划科科员',
      '城建项目组副组长',
      '城乡建设科室负责人',
      '县域建设部门副负责人',
      '地市建设部门负责人',
      '省域城乡建设副主管',
      '地市城乡建设综合负责人',
      '省域城乡建设与生态副主管',
      '国家层面城乡建设公共事务主要负责人',
    ],
  },
  publicservice: {
    id: 'publicservice',
    name: '民生与公共服务',
    shortName: '民生服务',
    glyph: '民',
    description: '教育、医疗、社会保障与公共服务供给。成效往往不在报表上，而在普通人每天的感受里。',
    focusHint: '公共服务、基层治理',
    abilityWeights: {
      professional: 0.18,
      execution: 0.15,
      coordination: 0.12,
      judgment: 0.12,
      learning: 0.08,
      massWork: 0.35,
    },
    positions: [
      '公共服务科科员',
      '民生服务窗口负责人',
      '公共服务科室负责人',
      '县域民生部门副负责人',
      '地市民生部门负责人',
      '省域公共服务副主管',
      '省域民生保障综合负责人',
      '省域公共服务与保障副主管',
      '国家层面公共服务公共事务主要负责人',
    ],
  },
  coordination: {
    id: 'coordination',
    name: '综合协调与政策研究',
    shortName: '综合协调',
    glyph: '综',
    description: '跨部门协调、政策分析与政策落实。把不同诉求摆到一张桌上，还要让事情真正往前走。',
    focusHint: '制度建设、学习与调整',
    abilityWeights: {
      professional: 0.18,
      execution: 0.12,
      coordination: 0.28,
      judgment: 0.16,
      learning: 0.1,
      massWork: 0.16,
    },
    positions: [
      '综合科科员',
      '综合协调专班副组长',
      '综合协调科室负责人',
      '县域综合部门副负责人',
      '地市综合部门负责人',
      '省域综合协调副主管',
      '地市综合协调负责人',
      '省域跨领域协调副主管',
      '国家层面综合公共事务主要负责人',
    ],
  },
};

export const DOMAIN_ORDER: DomainId[] = [
  'grassroots',
  'economy',
  'finance',
  'construction',
  'publicservice',
  'coordination',
];

export function positionTitle(domain: DomainId, rank: number): string {
  return DOMAINS[domain].positions[Math.max(0, Math.min(8, rank))];
}

export function capabilityFit(domain: DomainId, abilities: Record<AbilityKey, number>): number {
  const weights = DOMAINS[domain].abilityWeights;
  let score = 0;
  for (const key of Object.keys(weights) as AbilityKey[]) {
    score += abilities[key] * weights[key];
  }
  return Math.max(0, Math.min(100, score));
}
