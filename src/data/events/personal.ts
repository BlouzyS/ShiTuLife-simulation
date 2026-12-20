import { C, CH, E, O } from './helpers';

/** 个人生活与健康（9 个独立事件，其中 3 个属于“身心调适”事件链）。 */
export const PERSONAL_EVENTS = [
  E({
    id: 'pl_01',
    title: '体检报告上的箭头',
    description:
      '年度体检报告出来了，几项指标后面跟着向上的箭头。医生建议规律作息、减少熬夜，但手头的工作正处在关键阶段。',
    category: 'personal',
    minRank: 0,
    maxRank: 6,
    minAge: 28,
    weight: 9,
    repeat: 'once',
    chain: CH('chain_health', 1, 3, 'pl_02', 2),
    choices: [
      C('a', '调整作息，按时复查', '你把熬夜的次数减了下来，也预约了复查。工作节奏慢了一点，但身体的警报暂时没有继续升级。', { health: 1.5, stress: -1.5, performance: -0.3, family: 0.3 }, { preview: '健康优先，短期工作投入减少。', tags: ['health'], flagsToSet: ['health_check'] }),
      C('b', '先忙完这阵子再说', '你把体检报告收进抽屉，继续加班。工作没有耽误，身体的几个指标却在提醒你，这笔账迟早要算。', { performance: 0.5, stress: 1, health: -1, family: -0.3 }, { preview: '工作优先，健康风险累积。', tags: ['performance', 'risk'], flagsToSet: ['health_check'] }),
      C('c', '请几天假，系统检查', '你请了几天假，把该做的检查做了一遍。工作暂时交给同事，结果比预想中更需要重视。', { health: 2, stress: -1.5, performance: -0.8, family: 0.5 }, { preview: '系统检查，短期工作受影响。', tags: ['health', 'recovery'], flagsToSet: ['health_check'] }),
    ],
  }),
  E({
    id: 'pl_02',
    title: '体检之后的复查',
    description:
      '复查结果显示需要长期管理，医生明确建议减少高强度加班。单位正面临年度考核，家人希望你认真对待身体。',
    category: 'personal',
    minRank: 0,
    maxRank: 8,
    weight: 9,
    repeat: 'once',
    chain: CH('chain_health', 2, 3, 'pl_03', 2),
    choices: [
      C('a', '制定长期健康计划，减少不必要加班', '你把锻炼、复查和作息写进了日程表，也学会对一些不必要的加班说不。工作成绩没有突飞猛进，身体状态却稳定了下来。', { health: 1.5, stress: -1.5, performance: -0.5, family: 0.5 }, { preview: '长期受益，短期成绩让步。', tags: ['health', 'recovery'], flagsToSet: ['health_adjusted'] }),
      C('b', '一边治疗一边坚持工作', '你按时吃药、抽空复查，但没有减少工作量。考核成绩保住了，身体的恢复却比医生预期的慢。', { health: -0.8, stress: 0.8, performance: 0.5, family: -0.3 }, { preview: '工作不停，健康恢复受阻。', tags: ['performance', 'risk'], flagsToSet: ['health_adjusted'] }),
      C('c', '向组织说明情况，申请调整分工', '你向组织如实说明了健康状况，申请减少一部分高强度任务。组织作了调整，你的压力也降了下来。', { health: 1.2, stress: -1, orgTrust: 0.3, performance: -0.5, family: 0.3 }, { preview: '坦诚沟通，职业节奏放缓。', tags: ['health', 'career'], flagsToSet: ['health_adjusted'] }),
    ],
  }),
  E({
    id: 'pl_03',
    title: '长期透支的账单',
    description:
      '几年过去，健康问题反复出现，工作与身体之间的平衡越来越难。医生再次提醒你，不能再把身体当成可以无限透支的本钱。',
    category: 'personal',
    minRank: 0,
    maxRank: 8,
    weight: 9,
    repeat: 'once',
    chain: CH('chain_health', 3, 3),
    choices: [
      C('a', '主动调整岗位节奏，把健康放在第一位', '你减少了高强度任务，开始规律复查和锻炼。工作节奏慢了下来，身体和生活逐渐找回了一点平衡。', { health: 2, stress: -2, performance: -0.8, orgTrust: -0.2, family: 0.5, experience: 1 }, { preview: '健康优先，职业上升节奏放缓。', tags: ['health', 'recovery'], flagsToSet: ['health_done'] }),
      C('b', '继续硬扛，等退休后再说', '你把药带在身边，继续连轴转。工作还在推进，身体的警报却越来越频繁。', { health: -8, stress: 8, performance: 0.5, family: -0.5, experience: 1 }, { preview: '短期坚持，健康可能严重透支。', tags: ['performance', 'risk'], flagsToSet: ['health_done'] }),
      C('c', '申请病休，提前退出领导岗位', '你向组织递交了病休申请。离开岗位的决定并不轻松，但身体已经无法支撑长期的高强度工作。', { health: 1, stress: -2, performance: -1, orgTrust: 0.2, experience: 1 }, { preview: '提前结束职业生涯，换取健康与休息。', tags: ['health'], flagsToSet: ['health_done'], ending: { reason: 'health', title: '身心透支', detail: '长期高强度工作与健康透支，使你不得不提前离开公职岗位。' } }),
    ],
  }),
  E({
    id: 'pl_04',
    title: '异地任职与家庭',
    description:
      '新岗位需要经常异地工作。家人希望你增加陪伴时间，而这个岗位提供了宝贵的职业历练。你在客厅里沉默了很久。',
    category: 'personal',
    minRank: 1,
    maxRank: 5,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '接受岗位，建立合理的工作生活安排', '你接受了岗位，和家人约定了固定的视频时间和每月回家的日子。异地压力仍在，但你们开始学习用新的方式相处。', { learning: 0.5, orgTrust: 0.5, performance: 0.5, family: -1, stress: 0.8, judgment: 0.3 }, { preview: '职业历练增加，家庭需要更多经营。', tags: ['career', 'family'] }),
      C('b', '暂缓交流，继续在现岗位履职', '你向组织说明了家庭情况，选择留在原岗位。生活更稳定了，那个岗位的机会也暂时离你远了一些。', { family: 0.8, orgTrust: -0.2, performance: -0.2, stress: -0.3 }, { preview: '家庭更稳定，部分机会错过。', tags: ['family'] }),
      C('c', '沟通争取适配自身情况的另一个岗位', '你向组织说明了自己的专业和家庭情况，询问是否有其他适配岗位。结果取决于岗位空缺和既有履历。', { coordination: 0.5, family: 0.3, orgTrust: 0.3, performance: -0.2, stress: 0.3 }, { preview: '争取更合适的安排，结果不确定。', tags: ['career', 'family'], outcomes: [O(55, '组织协调了另一个岗位，既能发挥作用，也离家更近。', { orgTrust: 0.5, family: 0.8, performance: 0.3 }, { tone: 'good' }), O(45, '暂时没有合适空缺，你仍留在原岗位。', { stress: 0.5, orgTrust: -0.2 }, { tone: 'neutral' })] }),
      C('d', '辞去公职，回归家庭', '你递交了辞呈。离开体制的决定引来不少议论，但你知道，有些时间错过了就不会再来。', { family: 1.5, stress: -1, finance: -2, experience: 0.5 }, { preview: '主动结束公职生涯，家庭优先。', tags: ['family'], ending: { reason: 'resignation', title: '主动转身', detail: '为了家庭与个人生活，你选择在职业生涯中途主动辞去公职。' } }),
    ],
  }),
  E({
    id: 'pl_05',
    title: '父母生病',
    description:
      '父母其中一位突然住院，需要有人陪护和签字。你手头正有一项不能轻易放下的工作，家里兄弟姐妹也各有难处。',
    category: 'personal',
    minRank: 1,
    maxRank: 6,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '请假陪护，把手头工作交接好', '你请了假，把工作逐项交接给同事，在医院陪了几天。工作进度受到一些影响，但父母身边有人。', { family: 1.5, health: 0.5, performance: -0.5, orgTrust: 0.3, stress: -0.3, collaboration: 0.3 }, { preview: '家庭优先，短期工作受影响。', tags: ['family'] }),
      C('b', '请护工，自己周末探望', '你请了专业护工，周末尽量去医院。照护有了着落，你心里仍觉得亏欠。', { family: 0.5, finance: -1.5, performance: 0.2, stress: 0.3 }, { preview: '兼顾工作，经济与情感成本增加。', tags: ['family'] }),
      C('c', '让家人多承担，自己先忙工作', '家人承担了大部分陪护，你把精力放在工作上。工作没有耽误，家庭关系却多了一层隔阂。', { performance: 0.8, family: -1.5, stress: 0.5, finance: 0.3 }, { preview: '工作优先，家庭关系受损。', tags: ['performance', 'risk'] }),
    ],
  }),
  E({
    id: 'pl_06',
    title: '子女教育选择',
    description:
      '孩子的学业进入关键阶段，是尊重兴趣、减少课外班，还是加大投入争取更好的学校？你和伴侣的意见并不完全一致。',
    category: 'personal',
    minRank: 2,
    maxRank: 6,
    weight: 7,
    repeat: 'once',
    choices: [
      C('a', '尊重孩子兴趣，减少课外班', '你和孩子认真谈了一次，砍掉了几个不感兴趣的培训班。孩子的笑容多了，成绩没有立刻提升，家里的经济压力也小了一些。', { family: 1, finance: 0.5, stress: -0.3, learning: 0.3 }, { preview: '尊重兴趣，学业竞争压力仍在。', tags: ['family'] }),
      C('b', '投入更多资源补课', '课外班增加了，孩子的日程被排得很满。成绩有所提升，孩子却越来越少主动和你聊天。', { family: -0.3, finance: -1.5, stress: 0.5, performance: 0.2 }, { preview: '加大投入，家庭时间被挤压。', tags: ['family', 'status'] }),
      C('c', '调整工作节奏，增加陪伴', '你减少了一些不必要的应酬和加班，把时间留给家人。工作成绩没有明显变化，家里的气氛却缓和了许多。', { family: 1.2, performance: -0.5, stress: -0.5, health: 0.3 }, { preview: '陪伴增加，工作投入略减。', tags: ['family', 'recovery'] }),
      C('d', '把教育选择交给伴侣', '你把决定权交给了伴侣，自己继续忙工作。事情有人管了，你也错过了一些和孩子共同面对选择的机会。', { family: -0.3, stress: 0.2, performance: 0.3 }, { preview: '减少决策负担，家庭参与感下降。', tags: ['status'] }),
    ],
  }),
  E({
    id: 'pl_07',
    title: '职业倦怠',
    description:
      '连续几年的高强度工作之后，你发现自己越来越难从工作中获得成就感。早晨醒来，想到要面对的那些事，心里只剩下疲惫。',
    category: 'personal',
    minRank: 2,
    maxRank: 6,
    weight: 8,
    repeat: 'cooldown',
    cooldownYears: 5,
    choices: [
      C('a', '申请短期调整，复盘职业方向', '你申请了一段时间的调整，把过去几年的工作重新梳理了一遍。节奏慢了下来，方向也清楚了一些。', { stress: -2, health: 1, performance: -0.5, learning: 0.5 }, { preview: '停下来调整，短期成绩受影响。', tags: ['health', 'recovery'] }),
      C('b', '继续撑住，用成绩证明自己', '你逼着自己继续投入，用更高的目标压过疲惫。成绩出来了，身体和情绪却在发出更明显的信号。', { performance: 0.8, stress: 1.5, health: -1, family: -0.3 }, { preview: '以成绩对抗倦怠，可能加剧透支。', tags: ['performance', 'risk'] }),
      C('c', '减少无效加班，把精力放在关键事上', '你开始拒绝一些形式主义的加班，把时间集中到真正重要的工作上。效率反而提高了一些。', { stress: -1, performance: 0.3, execution: 0.3, learning: 0.3, coordination: 0.2 }, { preview: '调整节奏，需要边界感。', tags: ['career', 'health'] }),
      C('d', '向组织申请轮岗', '你向组织提出了轮岗申请。新的岗位可能带来新的挑战，也意味着要重新适应。', { orgTrust: 0.3, coordination: 0.3, stress: -0.8, performance: -0.3, learning: 0.3 }, { preview: '换环境，适应成本需要承担。', tags: ['career'] }),
    ],
  }),
  E({
    id: 'pl_08',
    title: '住房与财务压力',
    description:
      '家庭人口增加，现有住房变得拥挤。改善居住条件需要一笔不小的支出，而你的积蓄并不宽裕。',
    category: 'personal',
    minRank: 0,
    maxRank: 4,
    weight: 7,
    repeat: 'once',
    choices: [
      C('a', '申请政策性住房，按程序排队', '你提交了申请，按程序排队。改善不会立刻发生，但家庭的财务压力没有被进一步放大。', { finance: 1, stress: -0.3, family: 0.5, orgTrust: 0.2 }, { preview: '稳妥，等待周期较长。', tags: ['family'] }),
      C('b', '贷款买房，改善居住条件', '你办了贷款，搬进了更宽敞的房子。居住条件改善了，每月的还款也让家庭预算紧了不少。', { finance: -1.5, family: 1, stress: 0.5 }, { preview: '居住改善，财务压力上升。', tags: ['family'] }),
      C('c', '继续租房，控制支出', '你决定暂时不买房，继续租房。存款增加了一些，但改善居住条件的愿望被推迟了。', { finance: 0.5, family: -0.3, stress: -0.2 }, { preview: '财务稳健，居住条件不变。', tags: ['family'] }),
      C('d', '向亲友借款凑首付', '亲友伸出了援手，首付凑齐了。你心里清楚，这份人情和借款都需要慢慢偿还。', { finance: -0.8, family: 0.3, risk: 2, stress: 0.3 }, { preview: '解决首付，增加人情与财务负担。', tags: ['family', 'risk'] }),
    ],
  }),
  E({
    id: 'pl_09',
    title: '退休前的最后几年',
    description:
      '距离退休还有几年。组织上希望你继续承担重要工作，年轻人也在等待机会。你开始认真思考，最后这段职业生涯应该怎样度过。',
    category: 'personal',
    minRank: 6,
    maxRank: 8,
    minAge: 55,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '站好最后一班岗，把经验传给年轻人', '你继续承担重要工作，同时有意识地带着年轻人参与决策。工作强度没有减，但你开始把“教会别人”当作成绩的一部分。', { orgTrust: 0.8, collaboration: 0.5, performance: 0.5, health: -0.5, stress: 0.3, experience: 0.5 }, { preview: '继续担当，身体需要量力而行。', tags: ['career'] }),
      C('b', '逐步交棒，把精力放在传帮带', '你主动把一部分工作交给年轻人，把更多时间用在经验梳理和指导上。节奏慢了下来，团队也接上了力。', { orgTrust: 0.5, learning: 0.3, performance: -0.3, health: 0.5, family: 0.5, collaboration: 0.3 }, { preview: '平稳交棒，短期显性成绩减少。', tags: ['career', 'family'] }),
      C('c', '申请提前退休，享受生活', '你向组织提出了提前退休申请。离开熟悉的工作节奏并不容易，但你希望把更多时间留给自己和家人。', { family: 1, health: 0.5, stress: -0.8, performance: -0.5 }, { preview: '提前离开公职岗位，生活重心转向家庭。', tags: ['family'], ending: { reason: 'resignation', title: '主动转身', detail: '在退休年龄之前，你主动申请提前离开公职岗位，把时间留给生活与家人。' } }),
    ],
  }),
];
