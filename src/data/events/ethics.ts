import { C, E } from './helpers';

/** 职业道德与问责风险（11 个独立事件）。严重处理结果均以具体事件记录为前提。 */
export const ETHICS_EVENTS = [
  E({
    id: 'et_01',
    title: '第一份廉洁提醒',
    description:
      '入职第一天，纪检部门送来一本廉洁提醒手册，老同志讲了几起“从小事开始”的案例。窗外是崭新的办公楼，你的职业生涯刚刚开始。',
    category: 'ethics',
    minRank: 0,
    maxRank: 0,
    weight: 12,
    repeat: 'once',
    priority: 'mandatory',
    choices: [
      C('a', '认真读完，把边界记在心上', '你把手册从头翻到尾，在几处容易忽视的条款旁做了标记。有些事看起来离你很远，但边界是从第一天开始划的。', { integrity: 1, orgTrust: 0.5, learning: 0.3 }, { preview: '打好底线意识，短期没有显性成绩。', tags: ['integrity', 'learning'] }),
      C('b', '觉得离自己很远，先忙业务', '手册被放进了抽屉。你很快投入到具体事务中，觉得只要不碰红线，这些提醒暂时用不上。', { performance: 0.3, integrity: -0.3, risk: 1 }, { preview: '专注业务，风险意识稍弱。', tags: ['performance', 'status'] }),
      C('c', '主动向老同志请教常见风险点', '老同志讲了几个真实感很强的案例：一顿饭、一张卡、一句“帮个忙”。你开始明白，风险往往不是突然出现的。', { learning: 0.5, orgTrust: 0.5, integrity: 0.5 }, { preview: '多花时间，换来更具体的风险认知。', tags: ['integrity', 'learning'] }),
    ],
  }),
  E({
    id: 'et_02',
    title: '合作单位存在利益冲突',
    description:
      '你参与审议的一个公共采购项目出现可能影响公正性的利益冲突，需要在确保程序合规的同时处理项目时限压力。',
    category: 'ethics',
    minRank: 0,
    maxRank: 4,
    weight: 9,
    repeat: 'once',
    choices: [
      C('a', '如实申报冲突并回避相关决策，由适格人员继续处理', '你填写了利益冲突申报表，退出相关审议。项目换人接手，进度慢了一点，但决策的公正性保住了。', { integrity: 2, orgTrust: 1, collaboration: -0.3, stress: 0.5 }, { preview: '守住程序，可能影响项目节奏。', tags: ['integrity'] }),
      C('b', '启动合规审查并调整项目时间表', '合规审查启动后，采购文件被重新梳理，时间表也作了调整。过程麻烦，但把隐患留在了决策之前。', { integrity: 1, orgTrust: 1, performance: -0.3, coordination: 0.5, stress: 0.5 }, { preview: '程序更稳，进度让位于合规。', tags: ['integrity', 'career'] }),
      C('c', '面对进度压力，忽视已有问题继续推进', '项目按原计划推进，采购很快完成。但利益冲突没有被处理，相关记录留在了项目档案里。', { performance: 1.2, risk: 14, integrity: -3, stress: 0.3 }, { preview: '短期省时，违规隐患会被记录。', tags: ['performance', 'risk', 'corruption'], riskRecord: { kind: 'conflict', severity: 2, title: '未回避利益冲突', detail: '在存在可能影响公正性的利益冲突情况下，未申报回避并继续参与采购决策。' } }),
      C('d', '把问题交给同事，自己不参与', '你退出了具体环节，但没有正式申报冲突，也没有推动合规审查。风险暂时离开了你的桌面，却仍留在项目里。', { stress: -0.3, orgTrust: -0.5, integrity: -0.3, risk: 2 }, { preview: '回避个人压力，问题未真正解决。', tags: ['status'] }),
    ],
  }),
  E({
    id: 'et_03',
    title: '供应商的宴请',
    description:
      '一家与单位有业务往来的供应商邀请你参加晚宴，说是“行业交流”。对方还特意提到，饭后有一份“小纪念品”。',
    category: 'ethics',
    minRank: 0,
    maxRank: 4,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '婉拒宴请，按程序沟通业务', '你以工作安排为由婉拒了邀请，把需要沟通的事项放到了正式会议。对方有些扫兴，但业务照常推进。', { integrity: 1, orgTrust: 0.5, collaboration: -0.2, stress: 0.2 }, { preview: '保持距离，关系维护成本略增。', tags: ['integrity'] }),
      C('b', '参加宴请，但不收礼品', '你去了晚宴，席间听了不少行业信息，也明确没有收下纪念品。事情没有越线，但接受宴请本身仍可能影响此后的判断。', { collaboration: 0.5, integrity: -0.5, risk: 4, performance: 0.2 }, { preview: '维护关系，但已进入需要说明的边界。', tags: ['risk'], riskRecord: { kind: 'conflict', severity: 1, title: '接受可能影响公正执行公务的宴请', detail: '接受管理服务对象安排的宴请，虽未收受礼品，但未按规定报告。' } }),
      C('c', '接受宴请和礼品', '晚宴很丰盛，纪念品也价值不菲。对方没有当场提出请托，但你知道，这顿饭不会没有下文。', { risk: 12, finance: 4, integrity: -2, collaboration: 0.5 }, { preview: '人情往来越界，风险记录会留下。', tags: ['corruption', 'risk'], riskRecord: { kind: 'conflict', severity: 2, title: '收受管理服务对象礼品', detail: '接受管理服务对象宴请并收受礼品，可能影响公正执行公务。' } }),
    ],
  }),
  E({
    id: 'et_04',
    title: '亲属经商与项目',
    description:
      '你的亲属经营着一家公司，恰好与你分管领域的一项采购有关。亲属希望你“在不违反原则的情况下”帮忙打个招呼，家里人也觉得“只是问一句”。',
    category: 'ethics',
    minRank: 1,
    maxRank: 5,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '主动报告，按规定回避', '你向组织报告了亲属经商和项目情况，并申请回避。家里人有些不理解，但边界被明确划了下来。', { integrity: 1.5, orgTrust: 1, family: -0.8, stress: 0.5 }, { preview: '最稳妥，可能让家人不快。', tags: ['integrity', 'family'] }),
      C('b', '让亲属退出相关项目', '你和亲属认真谈了一次，对方最终退出了相关项目。家里的气氛有些僵，但风险从源头上被切断了。', { integrity: 1, family: -1.5, publicReputation: 0.5, stress: 0.5 }, { preview: '从源头避嫌，家庭关系需要修复。', tags: ['integrity', 'family'] }),
      C('c', '利用职务影响为亲属打招呼', '你给项目单位打了电话，没有明说，但意思很清楚。亲属的公司顺利入围，家里的气氛好了，你的风险记录也留下了。', { performance: 0.5, finance: 6, risk: 18, integrity: -4, family: 0.5 }, { preview: '短期照顾了亲情，严重违规风险很高。', tags: ['corruption', 'risk'], riskRecord: { kind: 'misconduct', severity: 2, title: '利用职务影响为亲属谋利', detail: '利用职务上的影响，为亲属经营活动向项目单位打招呼，干预正常采购程序。' } }),
      C('d', '不过问，也不报告', '你没有帮忙，也没有向组织报告。亲属仍在参与相关项目，你选择“当作不知道”。', { integrity: -0.5, risk: 4, family: 0.3, stress: 0.3 }, { preview: '看似中立，报告义务并未履行。', tags: ['risk'] }),
    ],
  }),
  E({
    id: 'et_05',
    title: '项目验收签字',
    description:
      '一个民生项目到了验收节点，施工单位催着签字，主管部门也希望尽快投入使用。你在现场发现几处细节与设计不符，施工方说“不影响使用”。',
    category: 'ethics',
    minRank: 1,
    maxRank: 5,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '坚持重新核验后再签字', '你要求施工方逐项整改并重新核验。工期被拖延，启用仪式也推迟了，但交付的工程更让人放心。', { integrity: 1, orgTrust: 0.8, performance: -0.5, stress: 0.5, execution: 0.3 }, { preview: '质量优先，会得罪催进度的人。', tags: ['integrity'] }),
      C('b', '在压力下签字，但附上保留意见', '你在验收单上签了字，同时附了一份保留意见。项目投入使用了，但保留意见能否被真正处理，还要看后续。', { performance: 0.5, orgTrust: 0.3, risk: 4, integrity: -0.3, stress: 0.3 }, { preview: '折中处理，责任边界仍然模糊。', tags: ['risk'] }),
      C('c', '签字放行，不得罪人', '验收单很快签完，项目如期启用。几处与设计不符的地方被留在了工程里，相关记录也留在了验收档案中。', { performance: 1, risk: 10, integrity: -2, stress: 0.3 }, { preview: '进度顺利，质量与程序风险上升。', tags: ['performance', 'risk', 'corruption'], riskRecord: { kind: 'procedure', severity: 2, title: '项目验收失职', detail: '在未核实工程质量的情况下签署验收合格意见，未对现场发现的问题提出整改要求。' } }),
    ],
  }),
  E({
    id: 'et_06',
    title: '统计数据的修饰',
    description:
      '一项经济指标的季度数据不太好看，有人暗示可以“技术性调整”一下统计口径，让报表更接近年度目标。',
    category: 'ethics',
    minRank: 1,
    maxRank: 4,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '坚持如实上报，说明数据波动原因', '你按真实数据上报，并附上了波动原因分析。排名不好看，但数据经得起核对。', { integrity: 1.5, orgTrust: 0.5, performance: -0.5, stress: 0.5 }, { preview: '数据真实，短期排名承压。', tags: ['integrity'] }),
      C('b', '按暗示进行“技术性调整”', '调整后的报表好看了不少。但统计口径的改变没有充分说明，数据与实际情况的偏差被留在了报表里。', { performance: 1, integrity: -2, risk: 10, stress: 0.3 }, { preview: '报表好看，数据失实风险明显。', tags: ['performance', 'risk', 'corruption'], riskRecord: { kind: 'misconduct', severity: 2, title: '统计数据失实', detail: '按照不当暗示修改统计数据口径，导致上报数据与实际情况存在明显偏差。' } }),
      C('c', '只调整口径，不做虚假数据', '你同意在合规范围内调整统计口径，并要求把调整依据写清楚。数据看起来好了一些，争议却仍在。', { performance: 0.3, integrity: -0.5, risk: 3, learning: 0.3, stress: 0.3 }, { preview: '有限调整，仍有被质疑的空间。', tags: ['risk'] }),
    ],
  }),
  E({
    id: 'et_07',
    title: '举报信与核查',
    description:
      '一封反映某下属单位问题的举报信转到了你手里。信中内容具体，涉及的人和事都不简单。有人建议“先内部了解一下”，也有人提醒必须按规定处理。',
    category: 'ethics',
    minRank: 2,
    maxRank: 6,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '主动配合核查，如实说明', '你按要求提供了材料，说明了相关情况。核查过程不轻松，但事情被放到了明面上。', { integrity: 1, orgTrust: 0.8, stress: 0.5, collaboration: 0.3 }, { preview: '配合核查，短期有压力。', tags: ['integrity'] }),
      C('b', '先了解举报人是谁，再决定怎么应对', '你让人去打听举报人的身份和动机。信息没打听清楚，反而让单位里开始议论“谁在查谁”。', { risk: 6, integrity: -1, collaboration: 0.3, stress: 0.5 }, { preview: '可能适得其反，引发新的风险。', tags: ['risk'] }),
      C('c', '压住举报，要求内部消化', '举报材料被留在了内部，没有按规定移送。你希望“家丑不外扬”，但这封举报信不会因此消失。', { risk: 12, orgTrust: -1, integrity: -2, stress: 0.5 }, { preview: '暂时压住，纪律与法律风险更高。', tags: ['corruption', 'risk'], riskRecord: { kind: 'procedure', severity: 2, title: '压制举报', detail: '对反映问题的举报材料未按规定受理和移送，试图在内部压下。' } }),
      C('d', '组织自查，发现问题立即整改', '你组织人员对照举报内容逐项自查，发现问题后立即整改。举报内容部分属实，整改也赢得了一些信任。', { integrity: 1, performance: -0.5, orgTrust: 0.8, learning: 0.3, stress: 0.8 }, { preview: '主动纠错，可能暴露管理问题。', tags: ['integrity', 'career'] }),
    ],
  }),
  E({
    id: 'et_08',
    title: '选人用人打招呼',
    description:
      '一名干部人选正在考察期，有老领导打来电话，希望你在“同等条件下”关照一下。考察组还在等你的意见。',
    category: 'ethics',
    minRank: 3,
    maxRank: 6,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '拒绝打招呼，按程序推荐', '你回绝了请托，要求考察组按程序形成意见。老领导不太高兴，但选人用人的程序没有被电话改变。', { integrity: 1.5, orgTrust: 0.8, collaboration: -0.5, stress: 0.5 }, { preview: '守住程序，可能得罪人。', tags: ['integrity'] }),
      C('b', '在同等条件下优先考虑', '你告诉考察组“可以适当关注”。人选最终进入了名单，程序表面完整，但请托的影子留在了过程中。', { collaboration: 0.5, integrity: -0.8, risk: 5, performance: 0.2 }, { preview: '看似不违规，实际留下了隐患。', tags: ['risk'] }),
      C('c', '向组织报告请托情况', '你按规定报告了请托情况，并申请回避。组织对相关情况作了记录，考察继续进行。', { integrity: 1, orgTrust: 1, collaboration: -0.3, stress: 0.3 }, { preview: '程序最稳妥，需要勇气。', tags: ['integrity'] }),
      C('d', '按请托人的意思办', '人选顺利进入了名单。老领导对你很满意，考察记录里却留下了与实绩不完全匹配的评价。', { risk: 14, orgTrust: -1, collaboration: 0.5, integrity: -2 }, { preview: '照顾了人情，选人用人风险明显。', tags: ['corruption', 'risk'], riskRecord: { kind: 'misconduct', severity: 2, title: '选人用人接受请托', detail: '在干部考察中接受他人请托，影响考察评价和推荐结果。' } }),
    ],
  }),
  E({
    id: 'et_09',
    title: '大额财物的诱惑',
    description:
      '一名管理服务对象在项目推进期间找到你，带来一份价值不菲的“心意”。对方说得很轻松：“事情办成了，大家都好。”项目正处在关键审批节点。',
    category: 'ethics',
    minRank: 3,
    maxRank: 8,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '当场拒绝并按规定报告', '你拒绝了财物，并在当天向组织报告了情况。项目审批回到正常轨道，对方也明白了你的边界。', { integrity: 2, orgTrust: 1.5, publicReputation: 0.5, stress: 0.5 }, { preview: '最稳妥，可能失去某些“关系”。', tags: ['integrity'] }),
      C('b', '先收下，之后再退回', '你收下了财物，打算等项目结束后再处理。但“之后”并没有明确的期限，这笔财物和项目审批一起留在了你的风险记录里。', { risk: 12, finance: 5, integrity: -2, stress: 1 }, { preview: '犹豫会留下风险记录。', tags: ['risk', 'corruption'], riskRecord: { kind: 'misconduct', severity: 2, title: '收受财物后未及时退还', detail: '收受管理服务对象财物，虽表示日后退还，但未及时报告或上交。' } }),
      C('c', '收下并为其谋取利益', '财物被收下，审批也在你的推动下加快了。事情看起来“办成了”，但这条链条上的每一步都留下了记录。', { risk: 30, finance: 15, integrity: -25, performance: 0.5, stress: 0.5 }, { preview: '严重违纪违法，审查结论可能终结职业生涯。', tags: ['corruption', 'risk'], riskRecord: { kind: 'misconduct', severity: 3, title: '收受大额财物并为他人谋利', detail: '收受管理服务对象大额财物，并利用职务便利为其谋取利益，问题严重。' } }),
      C('d', '拒绝但不上报', '你没有收下财物，也没有向组织报告这次接触。事情暂时过去了，但对方可能还会用别的方式再来。', { integrity: 0.5, stress: 0.5, risk: 2 }, { preview: '守住了底线，报告义务未履行。', tags: ['integrity'] }),
    ],
  }),
  E({
    id: 'et_10',
    title: '审计发现的问题',
    description:
      '审计组进驻后指出几项问题：部分项目支出手续不全、个别合同履约监管不到位。有的问题可以立即整改，有的则牵涉多年前的决策。',
    category: 'ethics',
    minRank: 3,
    maxRank: 7,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '全面配合审计，逐项整改', '你要求相关单位逐项说明、逐项整改。部分历史问题被翻了出来，整改报告也写得不好看，但账目和流程开始清楚起来。', { integrity: 1, orgTrust: 0.8, fiscal: 0.5, performance: -0.3, stress: 0.8 }, { preview: '直面问题，可能暴露历史责任。', tags: ['integrity'] }),
      C('b', '解释为历史遗留问题，能拖就拖', '你用“历史原因”解释了大部分问题，整改进度缓慢。审计组记下了未整改事项，下一轮检查还会再来。', { orgTrust: -0.5, risk: 6, integrity: -0.5, stress: 0.3 }, { preview: '暂时缓解压力，问题继续累积。', tags: ['risk'] }),
      C('c', '对关键问题做技术处理，试图过关', '你让人对部分凭证和说明材料做了“技术处理”。审计组暂时没有追问，但材料与事实之间的不一致被记录了下来。', { risk: 15, integrity: -3, fiscal: 0.5, stress: 0.5 }, { preview: '试图过关，整改弄虚作假风险很高。', tags: ['corruption', 'risk'], riskRecord: { kind: 'procedure', severity: 2, title: '审计整改弄虚作假', detail: '在审计整改过程中修改关键材料，掩盖未整改问题。' } }),
    ],
  }),
  E({
    id: 'et_11',
    title: '重大事故的责任认定',
    description:
      '一项重大工程发生事故，调查组进驻。事故原因涉及设计、施工、监管等多个环节，舆论关注度很高，相关单位都在等待责任认定。',
    category: 'ethics',
    minRank: 4,
    maxRank: 8,
    weight: 9,
    repeat: 'once',
    choices: [
      C('a', '主动承担责任，推动整改与追责', '你在调查中如实说明了监管环节的问题，并主动承担领导责任。处理结果不轻，但整改措施也真正落了下去。', { integrity: 1.5, orgTrust: 1, performance: -2, publicReputation: 0.5, stress: 1, learning: 0.5 }, { preview: '承担责任，短期评价受损。', tags: ['integrity'] }),
      C('b', '强调客观因素，把责任往下压', '你在调查中反复强调地质条件和施工方责任。责任被分出去一部分，但监管环节的失职也被指了出来。', { orgTrust: -0.8, collaboration: -0.5, integrity: -1, risk: 6, stress: 0.5 }, { preview: '转移责任，可能引发更大追责。', tags: ['risk'] }),
      C('c', '压下事故调查，尽快平息', '你试图让调查“尽快有结论”，并阻止了部分关键材料的调取。事故的直接影响没有消失，隐瞒行为却留下了新的记录。', { risk: 22, integrity: -4, orgTrust: -1.5, performance: 0.5, stress: 1 }, { preview: '严重失职与隐瞒，可能终止职业生涯。', tags: ['corruption', 'risk'], riskRecord: { kind: 'failure', severity: 3, title: '重大事故隐瞒不报', detail: '对重大工程事故隐瞒不报、压案不查，导致风险扩大，造成重大损失和不良影响。' } }),
      C('d', '依法依规公开信息，组织整改', '你要求依法公开事故信息，组织全行业排查同类隐患。舆论压力很大，但信息公开和整改行动让后续工作有了基础。', { publicReputation: 0.8, orgTrust: 0.8, performance: -1, integrity: 1, stress: 0.8, learning: 0.3 }, { preview: '公开透明，需要承受舆论压力。', tags: ['integrity', 'public'] }),
    ],
  }),
];
