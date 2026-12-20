import { C, CH, E } from './helpers';

/** 特殊发展与时代变化（4 个独立事件，其中 3 个属于“治理改革”事件链）。 */
export const SPECIAL_EVENTS = [
  E({
    id: 'sp_01',
    title: '数字治理的试点',
    description:
      '上级推动数字治理改革，你负责一个试点：让数据多跑路、群众少跑腿，同时给基层减负。各部门却担心数据安全、权限边界和自身权力被削弱。',
    category: 'special',
    minRank: 2,
    maxRank: 6,
    weight: 9,
    repeat: 'once',
    chain: CH('chain_reform', 1, 3, 'sp_02', 1),
    choices: [
      C('a', '小范围试点，先打通高频事项', '你选了办件量最大的几个事项先行打通，范围不大，但每一个流程都跑通了。部门看到了效果，也看到了风险点。', { professional: 0.5, execution: 0.5, performance: 0.5, stress: 0.8, learning: 0.3 }, { preview: '稳妥推进，短期亮点有限。', tags: ['career', 'learning'], flagsToSet: ['reform_pilot'] }),
      C('b', '全面铺开，打造亮点', '系统很快上线，宣传材料也准备好了。但多个部门的数据标准并不统一，上线后问题不断，维护压力迅速上升。', { performance: 1, orgTrust: 0.5, fiscal: -0.8, risk: 4, stress: 1 }, { preview: '声势大，基础不牢的风险高。', tags: ['performance', 'risk'], flagsToSet: ['reform_pilot'] }),
      C('c', '先做数据安全评估，再逐步推进', '你请专业机构对数据安全、权限和隐私保护做了评估，再按评估结果逐步开放。进度慢了一些，但基础更扎实。', { professional: 0.8, judgment: 0.5, performance: -0.2, orgTrust: 0.5, stress: 0.5, learning: 0.3 }, { preview: '安全优先，推进速度较慢。', tags: ['career', 'learning'], flagsToSet: ['reform_pilot'] }),
    ],
  }),
  E({
    id: 'sp_02',
    title: '数据共享的墙',
    description:
      '试点推进后，各部门以数据安全、权限管理和考核留痕为由，不愿共享数据。系统上线了，基层却仍在重复填报。',
    category: 'special',
    minRank: 0,
    maxRank: 8,
    weight: 9,
    repeat: 'once',
    chain: CH('chain_reform', 2, 3, 'sp_03', 2),
    choices: [
      C('a', '建立数据共享责任清单，逐部门协调', '你把共享事项、责任部门和时限列成清单，逐个部门对接。协调过程漫长，但一项项数据开始流动起来。', { coordination: 1.2, professional: 0.5, performance: 0.3, stress: 1, learning: 0.3 }, { preview: '以清单推动，需要持续协调。', tags: ['career'], flagsToSet: ['reform_shared'] }),
      C('b', '以行政命令强制共享', '你要求各部门限期开放数据，命令很快传了下去。数据交上来了，但一些部门对数据质量不再负责，后续问题不断。', { execution: 1, orgTrust: 0.3, collaboration: -0.8, risk: 3, stress: 0.5 }, { preview: '推进快，部门协作受损。', tags: ['performance', 'risk'], flagsToSet: ['reform_shared'] }),
      C('c', '绕开共享，用人工方式补数据', '你安排人员手工录入和核对数据，系统暂时跑了起来。基层的重复劳动并没有减少，只是换了一种形式。', { performance: -0.5, stress: 0.8, learning: 0.2, collaboration: -0.3 }, { preview: '短期维持运行，未解决根本问题。', tags: ['status'], flagsToSet: ['reform_shared'] }),
      C('d', '先选一个部门做示范，用效果说服其他部门', '你选了一个配合度较高的部门做示范，把办件时间、材料数量的变化公开出来。其他部门看到了效果，态度开始松动。', { learning: 0.5, coordination: 0.8, performance: 0.3, stress: 0.8, professional: 0.3 }, { preview: '用效果说话，推广需要时间。', tags: ['career', 'learning'], flagsToSet: ['reform_shared'] }),
    ],
  }),
  E({
    id: 'sp_03',
    title: '改革评估与推广',
    description:
      '数字治理试点运行了一段时间，成效和问题都暴露出来：办事效率提高了，但老年人不会用；数据共享改善了，基层却担心新的考核留痕。',
    category: 'special',
    minRank: 0,
    maxRank: 8,
    weight: 9,
    repeat: 'once',
    chain: CH('chain_reform', 3, 3),
    choices: [
      C('a', '公开评估结果，保留线下渠道，逐步推广', '你把评估结果、群众反馈和问题清单一起公开，明确保留线下窗口和人工帮办，再逐步扩大试点。改革没有停下，也没有把一部分人落下。', { integrity: 1, publicReputation: 1, coordination: 0.8, performance: 0.5, stress: 0.8, experience: 1 }, { preview: '兼顾效率与包容，推进速度适中。', tags: ['integrity', 'public'], flagsToSet: ['reform_done'] }),
      C('b', '只宣传亮点，快速全省推广', '亮点材料写得很漂亮，推广速度也很快。但老年人和基层的适应问题没有解决，投诉和返工开始增加。', { performance: 1, orgTrust: 0.5, publicReputation: -0.3, risk: 4, stress: 0.8 }, { preview: '声势大，落地问题被掩盖。', tags: ['performance', 'risk'], flagsToSet: ['reform_done'] }),
      C('c', '暂停推广，先解决数据安全和适老化问题', '你决定暂缓推广，先补上数据安全、隐私保护和适老化改造的短板。短期没有“全面铺开”的成绩，但方案更经得起使用。', { learning: 0.8, professional: 0.5, performance: -0.5, publicReputation: 0.5, stress: 0.5, judgment: 0.3 }, { preview: '打牢基础，推广节奏放慢。', tags: ['learning', 'public'], flagsToSet: ['reform_done'] }),
    ],
  }),
  E({
    id: 'sp_04',
    title: '时代变化与区域战略',
    description:
      '人口结构、技术变革和区域格局变化叠加，过去的增长模式越来越难以为继。作为较高层级的负责人，你需要判断下一步的方向。',
    category: 'special',
    minRank: 5,
    maxRank: 8,
    weight: 9,
    repeat: 'once',
    choices: [
      C('a', '推动产业升级与人才引进', '你把资源投向产业升级和人才引进，希望在新一轮竞争中占得先机。投入大、周期长，效果需要几年后才能看清。', { economy: 1, performance: 0.8, fiscal: -0.5, stress: 0.8, professional: 0.3 }, { preview: '面向未来，短期财政压力较大。', tags: ['performance', 'career'] }),
      C('b', '加大公共服务与养老托育投入', '资源被投向养老、托育和基层医疗。经济增速不会立刻提高，但一些家庭的实际负担减轻了。', { livelihood: 1, publicReputation: 0.8, fiscal: -0.6, stress: 0.5, socialTrust: 0.3 }, { preview: '回应民生，短期经济绩效有限。', tags: ['public'] }),
      C('c', '先做区域战略评估，再决定资源投向', '你组织专家和实际工作者开展战略评估，把人口、产业、财政和环境放在一张图上看。决策慢了一些，但依据更充分。', { learning: 0.8, professional: 0.5, judgment: 0.5, performance: -0.3, stress: 0.5 }, { preview: '决策更稳，时间成本较高。', tags: ['learning', 'career'] }),
      C('d', '保持现有路径，避免大的调整风险', '你选择延续现有路径。短期风险较小，但结构性问题没有因为等待而消失。', { performance: -0.5, stress: -0.3, orgTrust: -0.3, learning: 0.2 }, { preview: '减少调整风险，可能错过转型窗口。', tags: ['status'] }),
    ],
  }),
];
