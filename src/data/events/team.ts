import { C, CH, E, O } from './helpers';

/** 团队协作与组织发展（13 个独立事件，其中 3 个属于“干部成长与团队管理”事件链）。 */
export const TEAM_EVENTS = [
  E({
    id: 'tm_01',
    title: '带教第一个年轻人',
    description:
      '科室里来了一名刚毕业的年轻人，专业基础不错，但对基层事务一窍不通。你手上有一项重要任务，也需要有人尽快顶上来。',
    category: 'team',
    minRank: 0,
    maxRank: 5,
    weight: 9,
    repeat: 'once',
    chain: CH('chain_growth', 1, 3, 'tm_02', 1),
    choices: [
      C('a', '给他压担子，安排独立负责一块工作', '年轻人接下了任务，中途出了几次差错，但每次都被要求自己找出原因。几个月后，他开始能独立汇报了。', { execution: 0.5, performance: 0.5, coordination: 0.3, stress: 0.8, experience: 0.5 }, { preview: '成长快，但需要承担试错成本。', tags: ['career', 'performance'], flagsToSet: ['team_mentored'] }),
      C('b', '先让他熟悉流程，循序渐进', '你给他列了学习清单，安排他跟着老同志跑流程。基础打得更扎实，独立承担任务的时间也往后推了。', { learning: 0.5, coordination: 0.5, performance: 0.2, stress: 0.3 }, { preview: '基础更稳，见效较慢。', tags: ['career', 'learning'], flagsToSet: ['team_mentored'] }),
      C('c', '让他先做杂事，观察一阵再说', '年轻人每天整理材料、跑腿送件，话越来越少。你还没有真正了解他的能力，他也还没找到自己的位置。', { performance: -0.3, stress: -0.2, learning: 0.2 }, { preview: '减少风险，可能浪费人才。', tags: ['status'], flagsToSet: ['team_mentored'] }),
    ],
  }),
  E({
    id: 'tm_02',
    title: '团队里的两种声音',
    description:
      '一项重点工作推进到中途，团队里出现两种截然不同的意见：有人主张稳一点，有人主张趁势加快。双方都来找你，希望你支持自己。',
    category: 'team',
    minRank: 0,
    maxRank: 8,
    weight: 9,
    repeat: 'once',
    chain: CH('chain_growth', 2, 3, 'tm_03', 1),
    choices: [
      C('a', '让双方各自负责一块，明确边界与接口', '两种意见被拆成了两条并行的工作线，各自负责、定期对接。争论没有消失，但变成了可以管理的差异。', { coordination: 1.2, performance: 0.5, stress: 0.8, collaboration: 0.5 }, { preview: '保留多元意见，需要清晰边界。', tags: ['career', 'public'], flagsToSet: ['team_conflict_resolved'] }),
      C('b', '支持更强势的一方，尽快推进', '决策很快作出，工作迅速向前推进。另一方虽然服从，但参与的积极性明显下降。', { execution: 0.8, performance: 0.8, collaboration: -0.5, stress: 0.5 }, { preview: '效率高，可能压制不同意见。', tags: ['performance'], flagsToSet: ['team_conflict_resolved'] }),
      C('c', '自己接手，减少团队争论', '你把关键环节收回自己手里，争论自然少了。你的工作量上去了，团队却没有学会如何处理分歧。', { performance: 0.5, stress: 1, collaboration: -0.5, coordination: -0.3 }, { preview: '决策集中，团队成长受限。', tags: ['status'], flagsToSet: ['team_conflict_resolved'] }),
    ],
  }),
  E({
    id: 'tm_03',
    title: '梯队名单上的空白',
    description:
      '单位要推荐后备干部人选，名单上有人资历深、有人实绩突出、也有人长期在艰苦岗位。名额有限，大家都在看你怎么定。',
    category: 'team',
    minRank: 0,
    maxRank: 8,
    weight: 9,
    repeat: 'once',
    chain: CH('chain_growth', 3, 3),
    choices: [
      C('a', '公开标准，按实绩和群众评价推荐', '推荐标准、考察记录和群众意见被一并摆出来。有人落选后不服气，但规则是提前说清楚的。', { integrity: 1, orgTrust: 1, collaboration: 0.5, publicReputation: 0.5, performance: 0.3, experience: 1 }, { preview: '规则透明，可能得罪资历深的人。', tags: ['integrity', 'career'], flagsToSet: ['team_done'] }),
      C('b', '优先照顾资历老的同志', '资历深的同志进入了名单，团队里的年轻干部有些沉默。稳定了当下的人心，也让“熬年头”成了某种信号。', { orgTrust: 0.5, collaboration: 0.3, performance: -0.3, publicReputation: -0.3, learning: -0.2 }, { preview: '稳定资历秩序，可能影响年轻人积极性。', tags: ['career'], flagsToSet: ['team_done'] }),
      C('c', '再观察一年，暂不调整', '名单暂时空着，你决定继续观察。年轻干部看到了希望，也感受到了不确定。', { learning: 0.3, performance: -0.5, stress: -0.3, orgTrust: -0.2 }, { preview: '争取时间，梯队建设被推迟。', tags: ['status'], flagsToSet: ['team_done'] }),
    ],
  }),
  E({
    id: 'tm_04',
    title: '年轻干部被压担子',
    description:
      '一项临时性急难任务需要负责人。年轻干部主动请缨，但经验明显不足；老同志则说“再练练更稳”。',
    category: 'team',
    minRank: 0,
    maxRank: 3,
    weight: 7,
    repeat: 'once',
    choices: [
      C('a', '给他明确目标和支持，允许在可控范围内试错', '年轻人接下了任务，你给他配了指导人和资源清单。过程中出现过失误，但任务最终按期完成。', { learning: 0.5, coordination: 0.5, performance: 0.5, orgTrust: 0.5, stress: 0.5, execution: 0.3 }, { preview: '培养人，也要承担试错风险。', tags: ['career'] }),
      C('b', '安排老同志带着他一起做', '老同志把关，年轻人跑具体环节。任务稳妥完成，年轻人也学到了不少，只是独立决策的机会有限。', { coordination: 0.8, collaboration: 0.5, performance: 0.3, learning: 0.3 }, { preview: '稳妥，成长速度适中。', tags: ['career'] }),
      C('c', '还是自己干更放心', '你亲自盯完了任务。事情办得漂亮，年轻人则继续等下一次机会。', { performance: 0.5, stress: 1, collaboration: -0.3, learning: 0.2 }, { preview: '结果可控，团队成长缓慢。', tags: ['status'] }),
    ],
  }),
  E({
    id: 'tm_05',
    title: '跨部门推诿',
    description:
      '一项涉及三个部门的工作卡在了交界处：每个部门都能指出“不属于自己职责”的部分。群众已经来问过两次进度。',
    category: 'team',
    minRank: 0,
    maxRank: 3,
    weight: 7,
    repeat: 'once',
    choices: [
      C('a', '开协调会，明确牵头单位与完成时限', '三个部门坐到一起，把职责边界和交接节点写进了会议纪要。事情开始往前走，后续仍需要持续盯办。', { coordination: 1.2, execution: 0.5, performance: 0.5, stress: 0.8 }, { preview: '推动解决，需要持续协调。', tags: ['career'] }),
      C('b', '请上级出面协调', '上级开了会，责任分了下去。你的压力小了，但本可以自己推动的协调，也交到了更高层面。', { orgTrust: 0.5, coordination: 0.5, performance: -0.2, stress: -0.2 }, { preview: '见效快，主动性显得不足。', tags: ['career'] }),
      C('c', '先把自己这部分做好，其他不管', '你完成了本部门负责的环节。交界处的问题仍然悬着，群众看到的还是“没办成”。', { performance: 0.3, collaboration: -0.5, publicReputation: -0.3, coordination: -0.3 }, { preview: '边界清晰，整体问题未解。', tags: ['status'] }),
    ],
  }),
  E({
    id: 'tm_06',
    title: '工作失误与复盘',
    description:
      '一份上报材料出现了关键数据错误，导致后续安排出现偏差。错误是在你分管的环节产生的，现在需要决定怎么处理。',
    category: 'team',
    minRank: 0,
    maxRank: 3,
    weight: 7,
    repeat: 'cooldown',
    cooldownYears: 4,
    choices: [
      C('a', '主动报告，组织复盘并尽快补救', '你在第一时间说明了情况，带着团队核对数据、更正材料。上级批评了工作失误，也认可了你的处理方式。', { integrity: 1, orgTrust: 0.8, performance: -0.5, learning: 0.5, stress: 0.8 }, { preview: '承担失误，能换来信任与改进。', tags: ['integrity', 'learning'] }),
      C('b', '先自己补救，不声张', '你和同事连夜改完了材料，偏差被悄悄修正。但错误没有进入复盘，下一次类似环节仍然可能出问题。', { stress: 1, integrity: -0.5, risk: 3, performance: 0.3, learning: 0.2 }, { preview: '避免扩大影响，问题根源未除。', tags: ['risk'] }),
      C('c', '把责任归到客观条件', '你在会上强调了时间紧、数据来源复杂等客观因素。责任被淡化了一些，团队里却有人开始学会“先保护自己”。', { orgTrust: -0.5, collaboration: -0.5, stress: 0.3, integrity: -0.3 }, { preview: '减轻个人压力，损害担当氛围。', tags: ['status'] }),
    ],
  }),
  E({
    id: 'tm_07',
    title: '同事请托与边界',
    description:
      '关系不错的同事私下找到你，希望你在一项审批中“照顾一下”他亲戚的材料。材料大体齐全，但有一项证明还没补齐。',
    category: 'team',
    minRank: 1,
    maxRank: 4,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '说明规则，能办的按程序加快办理', '你把缺少的材料和补办渠道列成清单，承诺材料齐全后按程序加快。同事有些失望，但没有再为难你。', { integrity: 1, orgTrust: 0.5, collaboration: -0.2, stress: 0.3 }, { preview: '守住边界，也给出可行路径。', tags: ['integrity'] }),
      C('b', '帮个小忙，先受理再说', '材料被先行受理，同事很感激。程序上的缺口留了下来，后续检查一旦追问，你需要解释为什么“特事特办”。', { collaboration: 0.5, risk: 5, integrity: -0.8, performance: 0.2 }, { preview: '维护关系，程序风险上升。', tags: ['risk', 'corruption'], riskRecord: { kind: 'procedure', severity: 1, title: '审批材料程序瑕疵', detail: '在申请材料不齐全的情况下先行受理同事亲属的审批事项。' } }),
      C('c', '直接拒绝，不做解释', '你回绝了请求，没有多说什么。事情没有再被提起，但你们之间的关系明显冷了下来。', { integrity: 0.5, collaboration: -0.5, stress: 0.2 }, { preview: '边界清晰，关系受损。', tags: ['integrity'] }),
    ],
  }),
  E({
    id: 'tm_08',
    title: '团队骨干被挖走',
    description:
      '团队里最能干的骨干拿到了外面的高薪邀请，来向你辞职。他手上的项目正处在关键阶段，一时找不到合适的人接手。',
    category: 'team',
    minRank: 2,
    maxRank: 4,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '争取资源留人，同时启动替补培养', '你向上争取了岗位调整和项目机会，也坦诚地和他谈了留下与离开的利弊。无论结果如何，替补人选已经开始培养。', { orgTrust: 0.5, coordination: 0.8, stress: 0.8, performance: 0.3, learning: 0.3 }, { preview: '双管齐下，能否留人仍不确定。', tags: ['career'], outcomes: [O(50, '骨干选择留下，项目得以延续，他也承担了更多责任。', { performance: 0.8, orgTrust: 0.5 }, { tone: 'good' }), O(50, '骨干仍然离开，但替补已经接手，项目没有停摆。', { stress: 0.8, performance: -0.2 }, { tone: 'neutral' })] }),
      C('b', '放人，尽快招聘补位', '离职手续办得很快，招聘启事也发了出去。项目由其他人临时分担，进度受到了一些影响。', { performance: -0.5, collaboration: 0.3, stress: 0.5, learning: 0.2 }, { preview: '尊重个人选择，短期有人员缺口。', tags: ['status'] }),
      C('c', '用晋升承诺挽留', '你给了他一些未来晋升的口头承诺。他暂时留了下来，但承诺能否兑现、是否公平，都成了团队里的新话题。', { orgTrust: -0.3, collaboration: 0.5, performance: 0.5, risk: 2, stress: 0.5 }, { preview: '短期留人，可能损害制度公平。', tags: ['risk'] }),
    ],
  }),
  E({
    id: 'tm_09',
    title: '民主生活会上的批评',
    description:
      '年度民主生活会上，班子成员之间需要开展批评与自我批评。有人提前打招呼，希望“点到为止”；也有人准备了不少具体意见。',
    category: 'team',
    minRank: 1,
    maxRank: 4,
    weight: 7,
    repeat: 'once',
    choices: [
      C('a', '带头作自我批评，接受具体意见', '你先讲了自己的问题，也请同事直接提意见。会场一开始有些拘谨，后来批评逐渐具体起来，几条意见被写进了整改清单。', { integrity: 1, orgTrust: 1, collaboration: 0.5, stress: 0.8, learning: 0.3 }, { preview: '红脸出汗，可能不太舒服。', tags: ['integrity', 'career'] }),
      C('b', '批评别人时留有余地', '会议按流程走完，气氛平和。问题被点到了一些，但都停在“希望进一步加强”的层面。', { collaboration: 0.5, integrity: -0.3, orgTrust: -0.3, stress: -0.2 }, { preview: '维持和气，问题可能被掩盖。', tags: ['status'] }),
      C('c', '把批评变成工作建议，逐条整改', '你把会上的意见整理成可执行的工作建议，明确责任人和时限。会议没有停留在表态上，而是接到了具体工作。', { execution: 0.5, orgTrust: 0.8, performance: 0.3, coordination: 0.5, stress: 0.5 }, { preview: '务实转化，需要跟踪落实。', tags: ['career'] }),
    ],
  }),
  E({
    id: 'tm_10',
    title: '绩效分配的矛盾',
    description:
      '年度绩效奖金分配方案需要你拍板。有人承担了最重的任务，有人长期在后台保障，也有人工作平平但资历较深。',
    category: 'team',
    minRank: 2,
    maxRank: 5,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '公开考核规则，按贡献分配', '考核规则和任务清单被提前公开，分配结果按贡献拉开差距。落后者有意见，但规则经得起核对。', { integrity: 1, orgTrust: 0.8, collaboration: 0.3, performance: 0.3, stress: 0.8 }, { preview: '激励明确，可能引发部分人不快。', tags: ['integrity', 'career'] }),
      C('b', '平均分配，避免矛盾', '大家拿到了差不多的奖金，表面上没有争执。承担重任的人私下说，干多干少一个样。', { collaboration: 0.5, performance: -0.5, publicReputation: 0.2, integrity: -0.2 }, { preview: '减少冲突，激励机制被削弱。', tags: ['status'] }),
      C('c', '向表现突出者倾斜，同时做好解释', '你向承担急难任务的人倾斜，也逐一向其他人说明了依据。有人仍然不服，但多数人接受了这个结果。', { performance: 0.8, orgTrust: 0.5, collaboration: 0.3, stress: 0.5 }, { preview: '激励有效，需要充分沟通。', tags: ['performance', 'career'] }),
    ],
  }),
  E({
    id: 'tm_11',
    title: '选人用人程序',
    description:
      '一个关键岗位出现空缺，几名候选人条件接近。有人建议“先定人再走程序”，也有人提醒必须充分酝酿、严格考察。',
    category: 'team',
    minRank: 3,
    maxRank: 6,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '严格按程序，公开酝酿和考察', '民主推荐、考察谈话和集体讨论逐项进行。程序比预想中长，但最终人选得到了较广泛的认可。', { integrity: 1.2, orgTrust: 1, publicReputation: 0.5, coordination: 0.5, stress: 0.8 }, { preview: '程序扎实，周期较长。', tags: ['integrity', 'career'] }),
      C('b', '先定人选，再补程序', '人选很快到位，工作衔接没有出现空档。但推荐、考察等环节被压缩，程序瑕疵被记录了下来。', { performance: 0.5, orgTrust: -0.5, risk: 6, stress: 0.3 }, { preview: '效率高，程序风险明显。', tags: ['risk', 'corruption'], riskRecord: { kind: 'procedure', severity: 2, title: '选人用人程序倒置', detail: '在未经充分酝酿和考察的情况下先行确定人选，事后补办程序。' } }),
      C('c', '扩大听取范围，把合适的人选出来', '你扩大谈话范围，听取了服务对象和基层干部的意见。考察时间更长，但一些平时不显眼的人进入了视野。', { coordination: 1, orgTrust: 0.8, performance: 0.3, learning: 0.3, stress: 0.8 }, { preview: '视野更宽，耗时较多。', tags: ['career'] }),
    ],
  }),
  E({
    id: 'tm_12',
    title: '跨区域干部交流',
    description:
      '组织上征求你的意见：有一个跨区域交流岗位，条件艰苦、情况复杂，但能接触全新的领域。家人希望你考虑稳定，单位也需要你暂时离开熟悉的工作。',
    category: 'team',
    minRank: 3,
    maxRank: 6,
    weight: 8,
    repeat: 'once',
    choices: [
      C('a', '服从安排，把交流当作历练', '你收拾行装去了新的地方。陌生环境带来很大压力，也让你看到了原来岗位上看不到的问题。', { learning: 0.5, orgTrust: 0.5, family: -0.8, stress: 0.8, judgment: 0.3, experience: 0.5 }, { preview: '视野拓宽，家庭压力上升。', tags: ['career'] }),
      C('b', '说明家庭困难，申请调整', '你向组织说明了家里的实际情况。组织表示理解，交流安排做了调整，但一些机会也随之错过。', { family: 0.8, orgTrust: -0.3, performance: -0.3, stress: -0.2 }, { preview: '照顾家庭，职业机会减少。', tags: ['family'] }),
      C('c', '争取带项目交流，让经历更有价值', '你提出带着一项跨区域协作任务去交流。交流不再只是“换地方”，而有了明确的工作抓手，压力也更大。', { coordination: 0.8, performance: 0.5, stress: 1, family: -0.5, learning: 0.3 }, { preview: '历练更实，需要兼顾两头。', tags: ['career', 'performance'] }),
    ],
  }),
  E({
    id: 'tm_13',
    title: '高层班子意见分歧',
    description:
      '一项涉及多个地区的重要决策在班子里出现明显分歧。两种意见都有充分依据，外部时间窗口却在收紧。',
    category: 'team',
    minRank: 5,
    maxRank: 8,
    weight: 9,
    repeat: 'once',
    choices: [
      C('a', '把分歧摆到桌面，按程序集体决策', '你要求双方把依据、风险和备选方案都摆出来，再按程序表决。过程耗时，但决策留下了完整记录。', { coordination: 1.2, orgTrust: 1, integrity: 0.5, stress: 1, judgment: 0.3 }, { preview: '程序稳妥，可能错过时间窗口。', tags: ['career', 'integrity'] }),
      C('b', '先私下沟通，形成共识再上会', '你会前分别与几位班子成员沟通，把能调和的意见先调和。会上仍有分歧，但没有演变成公开对立。', { coordination: 1, orgTrust: 0.8, stress: 0.8, judgment: 0.3 }, { preview: '减少对抗，需要大量私下工作。', tags: ['career'] }),
      C('c', '按主要领导意见推进，保留个人看法', '决策按主要领导意见推进，你保留了自己的看法。执行速度快了，班子内部的不同意见却没有被充分讨论。', { orgTrust: 0.3, collaboration: -0.5, stress: 0.5, integrity: -0.3, execution: 0.3 }, { preview: '执行顺畅，可能压制集体讨论。', tags: ['status'] }),
      C('d', '搁置争议，等条件成熟', '决策被暂时搁置。时间窗口在等待中收窄，外部环境也没有变得更明朗。', { performance: -0.5, stress: -0.3, orgTrust: -0.3, learning: 0.3 }, { preview: '避免当下冲突，可能错失时机。', tags: ['status'] }),
    ],
  }),
];
