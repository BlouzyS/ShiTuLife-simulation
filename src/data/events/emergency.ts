import { C, CH, E } from './helpers';

/** 应急与重大外部冲击（9 个独立事件，其中 3 个属于“防汛应急”事件链）。 */
export const EMERGENCY_EVENTS = [
  E({
    id: 'em_01',
    title: '汛前的最后一轮排查',
    description:
      '汛期将至，气象部门预测今年降雨偏多。辖区里有几处老旧堤段、低洼村组和在建工地，往年都出过险情。',
    category: 'emergency',
    minRank: 0,
    maxRank: 5,
    weight: 10,
    repeat: 'once',
    chain: CH('chain_crisis', 1, 3, 'em_02', 1),
    choices: [
      C('a', '逐点排查隐患，列出整改清单', '你带着水利和应急人员逐段查看堤防、涵闸和低洼村组，把隐患和责任人列成清单。整改需要时间，至少每个风险点都有人盯。', { execution: 0.8, publicReputation: 0.5, orgTrust: 0.5, stress: 0.8, professional: 0.3 }, { preview: '排查扎实，工作量较大。', tags: ['public', 'career'], flagsToSet: ['crisis_prepared'] }),
      C('b', '按往年经验，只查重点点位', '你带队查看了几个往年出过险的地方，其余点位由各村自行关注。效率较高，但新出现的隐患可能被漏掉。', { performance: 0.3, execution: 0.3, stress: 0.3 }, { preview: '省时省力，可能遗漏新风险。', tags: ['performance'], flagsToSet: ['crisis_prepared'] }),
      C('c', '让各村自行排查，汇总上报', '各村报来了排查表，表格填得很整齐。你无法确认每个点位是否真的看过，但至少信息汇总上来了。', { coordination: 0.3, stress: -0.3, learning: 0.2 }, { preview: '减轻本级负担，排查质量参差。', tags: ['status'], flagsToSet: ['crisis_prepared'] }),
    ],
  }),
  E({
    id: 'em_02',
    title: '洪峰到达前的十二小时',
    description:
      '暴雨持续，水位超过警戒线，预计洪峰将在十二小时后到达。低洼村组还有部分群众不愿转移，有人担心家里的财物，也有人不相信水会涨得那么高。',
    category: 'emergency',
    minRank: 0,
    maxRank: 8,
    weight: 10,
    repeat: 'once',
    chain: CH('chain_crisis', 2, 3, 'em_03', 2),
    choices: [
      C('a', '组织干部逐户劝离，优先转移老弱病残', '干部们分成小组逐户上门，把老人、儿童和病人先转移到安置点。有人仍不理解，但大多数人在洪峰到来前离开了危险区域。', { publicReputation: 1.5, socialTrust: 1, coordination: 1, stress: 1.5, massWork: 0.5 }, { preview: '最稳妥，需要大量人力与耐心。', tags: ['public', 'career'], flagsToSet: ['crisis_handled'] }),
      C('b', '依法采取应急措施，强制转移危险区域人员', '你依法发布转移命令，对拒不撤离的人员采取强制措施。转移完成了，部分群众对方式有意见，但生命安全得到了保障。', { execution: 1.2, performance: 0.8, publicReputation: -0.5, socialTrust: -0.3, stress: 1 }, { preview: '执行有力，可能引发干群摩擦。', tags: ['performance', 'career'], flagsToSet: ['crisis_handled'] }),
      C('c', '先保重点设施，群众自行撤离', '你把力量集中在堤防和电力设施上，通过广播通知群众撤离。部分低洼住户撤离不及时，转移组织不力的问题被记录了下来。', { performance: 0.5, publicReputation: -1, socialTrust: -0.8, stress: 0.8, risk: 8 }, { preview: '保住了设施，人员转移出现风险。', tags: ['performance', 'risk'], flagsToSet: ['crisis_handled'], riskRecord: { kind: 'failure', severity: 2, title: '群众转移组织不力', detail: '在洪峰到达前未及时组织低洼区域群众转移，导致部分群众被困，被上级通报。' } }),
    ],
  }),
  E({
    id: 'em_03',
    title: '洪水退去之后',
    description:
      '洪水退去，留下受损的房屋、被淹的农田和满地的淤泥。安置点里的人们急着回家，网上也开始流传各种未经证实的消息。',
    category: 'emergency',
    minRank: 0,
    maxRank: 8,
    weight: 10,
    repeat: 'once',
    chain: CH('chain_crisis', 3, 3),
    choices: [
      C('a', '公开受灾与救助信息，组织重建', '你把受灾情况、救助物资和重建安排逐项公开，接受群众监督。重建进度不算快，但每一笔物资都有去向可查。', { publicReputation: 1, socialTrust: 1, orgTrust: 0.8, integrity: 0.8, stress: 1, fiscal: -0.5, experience: 1 }, { preview: '公开透明，需要持续投入。', tags: ['public', 'integrity'], flagsToSet: ['crisis_done'] }),
      C('b', '先修道路和电力，再逐户核灾', '施工队连夜抢通道路和电力，生活秩序逐步恢复。逐户核灾排在后面，部分受灾群众有些不耐烦。', { performance: 0.8, execution: 0.8, publicReputation: 0.5, stress: 0.8 }, { preview: '恢复基础设施快，个别诉求会滞后。', tags: ['performance'], flagsToSet: ['crisis_done'] }),
      C('c', '争取上级资金，等待统一重建规划', '你组织申报灾后重建资金，等待上级统一规划。群众暂时住在安置点，心里更关心“什么时候能回家”。', { orgTrust: 0.5, performance: -0.3, publicReputation: -0.3, fiscal: 0.3, stress: 0.5 }, { preview: '争取资源，短期恢复较慢。', tags: ['career'], flagsToSet: ['crisis_done'] }),
    ],
  }),
  E({
    id: 'em_04',
    title: '突发公共卫生事件',
    description:
      '某片区出现聚集性不明原因发热，检测结果尚未确认。消息在社交平台上传开，药店里的部分药品开始被抢购。',
    category: 'emergency',
    minRank: 0,
    maxRank: 5,
    weight: 8,
    repeat: 'cooldown',
    cooldownYears: 5,
    choices: [
      C('a', '启动应急预案，及时发布权威信息', '你组织疾控、医疗机构和社区同步行动，在确认信息后第一时间发布提示。抢购有所缓解，检测和救治也在有序推进。', { publicReputation: 1, socialTrust: 1, orgTrust: 0.8, stress: 1, coordination: 0.5, health: -0.5 }, { preview: '及时回应，需要专业判断与协调。', tags: ['public', 'career'] }),
      C('b', '先内部核实，暂不公开', '你要求等待检测结果再统一发布。信息空窗期里，各种说法在群里传播，抢购反而更严重了。', { orgTrust: 0.3, publicReputation: -0.5, stress: 0.5, risk: 3, health: -0.3 }, { preview: '谨慎，但信息真空可能放大恐慌。', tags: ['risk'] }),
      C('c', '关闭所有公共场所，等待上级指令', '公共场所暂停开放，人员流动减少了。但关闭范围较大，一些居民的生活和经营受到影响，上级也要求你说明依据。', { publicReputation: -0.3, socialTrust: -0.3, performance: 0.2, stress: 0.5, fiscal: -0.3 }, { preview: '措施从严，可能过度反应。', tags: ['status'] }),
    ],
  }),
  E({
    id: 'em_05',
    title: '一段视频引发的舆情',
    description:
      '一段反映窗口服务态度差的视频在网上传播，短时间内评论过万。视频内容有剪辑痕迹，但画面中的工作人员确实语气生硬。',
    category: 'emergency',
    minRank: 1,
    maxRank: 5,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '迅速核查事实，公开回应并处理问题', '你组织核查并公开了完整情况：工作人员确有不当，已作出处理；视频也存在剪辑。回应没有让所有人满意，但讨论回到了事实层面。', { publicReputation: 1, orgTrust: 0.8, stress: 0.8, integrity: 0.5, coordination: 0.3 }, { preview: '回应及时，需要承担舆论压力。', tags: ['public', 'career'] }),
      C('b', '联系平台删帖降温', '视频被下架了，但“删帖”本身成了新的讨论话题。关于窗口服务的质疑没有消失，反而多了对处理方式的猜测。', { risk: 4, publicReputation: -1, socialTrust: -0.5, orgTrust: -0.5, stress: 0.5 }, { preview: '压制舆论，可能引发次生舆情。', tags: ['risk', 'status'] }),
      C('c', '等热度过去，不回应', '你没有公开回应，热度在几天后逐渐下降。但视频留下的印象仍然存在，窗口服务的信任没有修复。', { publicReputation: -0.8, stress: 0.3, orgTrust: -0.3, socialTrust: -0.2 }, { preview: '减少曝光，信任修复被推迟。', tags: ['status'] }),
      C('d', '借机开展窗口作风整顿', '你借这次事件开展了窗口作风整顿，重新培训服务人员，公开投诉渠道。整顿需要时间，但一些具体问题被解决了。', { publicReputation: 0.8, integrity: 0.8, orgTrust: 0.5, performance: -0.3, stress: 0.8, coordination: 0.3 }, { preview: '化危为机，需要持续推动。', tags: ['integrity', 'career'] }),
    ],
  }),
  E({
    id: 'em_06',
    title: '重大活动安保',
    description:
      '一项大型活动将在你的辖区举行，安保、交通、消防和志愿服务需要统一安排。活动规模大，时间紧，任何一个环节疏漏都可能被放大。',
    category: 'emergency',
    minRank: 1,
    maxRank: 4,
    weight: 7,
    repeat: 'once',
    choices: [
      C('a', '制定详细预案，组织全流程演练', '你组织多部门制定预案，并进行了全流程演练。演练暴露了几处衔接问题，也让大家对流程更熟悉。', { execution: 0.8, coordination: 0.8, orgTrust: 0.5, stress: 0.8, learning: 0.3 }, { preview: '准备充分，工作量大。', tags: ['career'] }),
      C('b', '依靠专业力量，自己少介入', '安保和交通主要由专业部门负责，你保留了必要的协调。活动平稳结束，但一些跨部门的细节问题没有提前暴露。', { performance: 0.2, stress: -0.3, coordination: 0.2, learning: 0.2 }, { preview: '减少负担，统筹深度不足。', tags: ['status'] }),
      C('c', '借活动改善公共设施', '你借活动契机推动了周边道路、照明和无障碍设施改造。活动结束后，这些设施仍然留在辖区里。', { performance: 0.8, publicReputation: 0.5, fiscal: -0.5, stress: 0.5, execution: 0.3 }, { preview: '留下长期设施，增加财政投入。', tags: ['performance', 'public'] }),
    ],
  }),
  E({
    id: 'em_07',
    title: '极端天气应对',
    description:
      '气象部门发布极端天气预警，预计将出现强对流天气。部分企业和群众不以为意，户外活动仍在继续，学校也还没有停课。',
    category: 'emergency',
    minRank: 2,
    maxRank: 6,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '提前发布预警，组织重点区域人员转移', '预警通过多个渠道反复发布，重点区域人员提前转移。有人抱怨“反应过度”，但强对流来临时，危险区域已经空了。', { publicReputation: 1, socialTrust: 0.8, orgTrust: 0.5, stress: 1, execution: 0.5 }, { preview: '预防为主，可能被质疑过度反应。', tags: ['public', 'career'] }),
      C('b', '按常规值班，等灾害发生再处置', '值班按常规安排。强对流来得比预期更猛，几处广告牌和临时建筑受损，救援力量有些措手不及。', { performance: -0.3, risk: 3, stress: 0.3, publicReputation: -0.3 }, { preview: '节省准备成本，应急会更被动。', tags: ['status', 'risk'] }),
      C('c', '要求学校停课、工地停工，并做好解释', '停课和停工的通知提前发出，学校和工地调整了安排。一些家长担心孩子无人照看，你协调社区开设了临时托管点。', { publicReputation: 0.5, performance: 0.5, stress: 0.8, execution: 0.5, coordination: 0.3 }, { preview: '减少暴露风险，需要配套服务。', tags: ['career', 'public'] }),
      C('d', '组织应急演练，检验预案', '你组织了一次桌面推演和一次实地演练，发现了预警传递和人员安置中的几处堵点。演练没有直接提升当年成绩，却让应对更有底。', { learning: 0.5, coordination: 0.5, performance: 0.2, stress: 0.5 }, { preview: '提升能力，短期成绩有限。', tags: ['learning', 'career'] }),
    ],
  }),
  E({
    id: 'em_08',
    title: '重大工程项目事故',
    description:
      '一处重大工程项目发生坍塌，现场有人员被困。信息一度混乱，救援、调查和舆论同时压来。',
    category: 'emergency',
    minRank: 3,
    maxRank: 7,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '立即组织救援，同步启动事故调查', '救援队伍第一时间进场，调查组也同步成立。你要求救援和调查互不干扰，现场信息按程序发布。', { publicReputation: 0.8, orgTrust: 0.8, stress: 1.2, integrity: 0.8, performance: -0.5, coordination: 0.3 }, { preview: '救援与调查并重，压力很大。', tags: ['integrity', 'career'] }),
      C('b', '先控制信息，等调查清楚再公开', '你要求现场信息统一口径，暂不对外发布。但救援进展缓慢的消息还是传了出去，“隐瞒”的质疑开始出现。', { publicReputation: -1, orgTrust: -0.5, risk: 8, stress: 0.8 }, { preview: '试图稳定信息，可能引发信任危机。', tags: ['risk'] }),
      C('c', '把事故责任推给施工方', '你在公开场合强调施工方违规操作。调查发现，监管环节同样存在明显失职，你的表态被认定为推卸责任。', { orgTrust: -0.5, collaboration: -0.5, publicReputation: -0.3, stress: 0.5 }, { preview: '转移责任，可能损害组织信任。', tags: ['status'] }),
      C('d', '隐瞒关键情况，尽快恢复施工', '你要求压下部分关键信息，尽快恢复施工。事故原因没有被彻底查清，新的风险仍在工地上。', { risk: 20, integrity: -4, performance: 0.5, stress: 1 }, { preview: '严重失职与隐瞒，审查后果可能很重。', tags: ['corruption', 'risk'], riskRecord: { kind: 'failure', severity: 3, title: '重大工程事故隐瞒', detail: '对重大工程事故隐瞒关键情况、压案不查，导致风险继续扩大。' } }),
    ],
  }),
  E({
    id: 'em_09',
    title: '跨区域洪涝协调',
    description:
      '流域性洪水威胁多个地区。上游开闸可以减轻本省压力，却会加重下游风险；如果不开闸，本省低洼地区将承受更大压力。',
    category: 'emergency',
    minRank: 5,
    maxRank: 8,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '主动与上下游省份沟通，联合调度', '你主动联系上下游省份，共享水情和调度方案，形成联合应对机制。协调过程复杂，但流域整体风险得到了更好控制。', { coordination: 1.2, publicReputation: 0.8, socialTrust: 0.8, orgTrust: 0.5, stress: 1, judgment: 0.3 }, { preview: '区域共赢，需要让渡部分主动权。', tags: ['career', 'public'] }),
      C('b', '优先保障本地区安全', '你决定优先保障本省安全，开闸方案按本地利益最大化执行。本省压力减轻了，下游省份的质疑也随之而来。', { performance: 0.8, publicReputation: -0.5, socialTrust: -0.5, collaboration: -0.5, stress: 0.5 }, { preview: '本地见效，区域信任受损。', tags: ['performance'] }),
      C('c', '按上级统一调度执行，做好本地预案', '你服从上级统一调度，同时组织本地低洼区域做好转移预案。压力不小，但行动有章可循。', { orgTrust: 0.8, execution: 0.5, stress: 0.8, coordination: 0.3 }, { preview: '服从大局，需要做好本地执行。', tags: ['career'] }),
      C('d', '等待上级明确指令，暂不表态', '你选择等待更明确的指令。时间在等待中流逝，基层开始询问“到底怎么办”。', { performance: -0.3, stress: -0.2, orgTrust: -0.3, publicReputation: -0.2 }, { preview: '避免担责，可能延误决策。', tags: ['status'] }),
    ],
  }),
];
