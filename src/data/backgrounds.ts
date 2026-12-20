import type {
  AbilityMap,
  DomainId,
  EducationId,
  EntryPathId,
  InitialScopeId,
  MajorId,
  OriginId,
  SetupOptions,
} from '@/domain/types';

export interface OriginDef {
  id: OriginId;
  name: string;
  description: string;
  financeMod: number;
  familyMod: number;
}

export const ORIGINS: Record<OriginId, OriginDef> = {
  bigcity: {
    id: 'bigcity',
    name: '大城市',
    description: '信息与机会密集，生活成本也高。家庭能提供的支持有限而多元。',
    financeMod: 8,
    familyMod: 0,
  },
  prefecture: {
    id: 'prefecture',
    name: '普通地级市',
    description: '生活节奏相对稳定，社会关系网络适中，起点不偏不倚。',
    financeMod: 4,
    familyMod: 1,
  },
  county: {
    id: 'county',
    name: '县城',
    description: '熟人社会与基层网络更紧密，生活成本较低，但资源与机会相对有限。',
    financeMod: 0,
    familyMod: 3,
  },
  township: {
    id: 'township',
    name: '乡镇',
    description: '从小熟悉乡土人情与基层办事逻辑，家庭支持紧密，物质起点较低。',
    financeMod: -4,
    familyMod: 5,
  },
};

export interface EducationDef {
  id: EducationId;
  name: string;
  description: string;
  orgTrustMod: number;
  recommendedAge: number;
}

export const EDUCATIONS: Record<EducationId, EducationDef> = {
  bachelor: {
    id: 'bachelor',
    name: '一般本科',
    description: '知识面较广，进入公共部门后需要靠实践补足专业深度。',
    orgTrustMod: 0,
    recommendedAge: 23,
  },
  keybachelor: {
    id: 'keybachelor',
    name: '重点本科',
    description: '学习能力与综合素养受到认可，起点评价略高，但仍要从具体工作做起。',
    orgTrustMod: 1,
    recommendedAge: 23,
  },
  master: {
    id: 'master',
    name: '硕士',
    description: '具备较强的研究分析训练，进入岗位后要补足一线经验。',
    orgTrustMod: 2,
    recommendedAge: 25,
  },
  phd: {
    id: 'phd',
    name: '博士',
    description: '专业研究能力突出，但基层经验与群众工作需要在实践中重新学习。',
    orgTrustMod: 3,
    recommendedAge: 27,
  },
};

export interface MajorDef {
  id: MajorId;
  name: string;
  description: string;
}

export const MAJORS: Record<MajorId, MajorDef> = {
  economics: {
    id: 'economics',
    name: '经济金融',
    description: '对产业、财政与市场运行较为敏感，适合经济与资源管理领域。',
  },
  law: {
    id: 'law',
    name: '法学',
    description: '熟悉规则与程序思维，在合规、问责与制度建设中有优势。',
  },
  publicadmin: {
    id: 'publicadmin',
    name: '公共管理',
    description: '理解组织运行与公共政策流程，适应综合协调与基层治理。',
  },
  stem: {
    id: 'stem',
    name: '理工科',
    description: '擅长数据分析与工程逻辑，面对复杂项目时更能抓住技术关键。',
  },
  agriculture: {
    id: 'agriculture',
    name: '农业',
    description: '了解乡村与农业产业，在县域和基层工作中更容易贴近实际。',
  },
  education: {
    id: 'education',
    name: '教育与社会服务',
    description: '关注人的发展与公共服务，在民生领域有天然的亲和力。',
  },
};

export interface EntryPathDef {
  id: EntryPathId;
  name: string;
  description: string;
  orgTrustMod: number;
  publicReputationMod: number;
}

export const ENTRY_PATHS: Record<EntryPathId, EntryPathDef> = {
  grassroots_exam: {
    id: 'grassroots_exam',
    name: '基层公开招录',
    description: '通过公开招录进入基层岗位，从群众工作与具体业务做起。',
    orgTrustMod: 1,
    publicReputationMod: 3,
  },
  directed: {
    id: 'directed',
    name: '定向培养',
    description: '经过较系统的定向培养后进入公共部门，组织评价起点略高。',
    orgTrustMod: 4,
    publicReputationMod: 0,
  },
  technical: {
    id: 'technical',
    name: '专业技术转任',
    description: '凭专业技术背景转任公共岗位，专业能力强，群众工作经验需积累。',
    orgTrustMod: 1,
    publicReputationMod: 1,
  },
  general_exam: {
    id: 'general_exam',
    name: '综合部门招录',
    description: '进入综合部门或机关科室，文字、协调与政策理解是日常功课。',
    orgTrustMod: 2,
    publicReputationMod: 0,
  },
};

export const INITIAL_SCOPES: { id: InitialScopeId; name: string; description: string }[] = [
  { id: 'county', name: '县域', description: '在县直部门或乡镇工作，直面具体民生与基层矛盾。' },
  { id: 'district', name: '城区', description: '在快速成长的城区工作，项目多、节奏快、诉求多元。' },
  { id: 'city', name: '普通地级城市', description: '在地市机关工作，需要处理跨部门协调与区域统筹。' },
  { id: 'province', name: '省级机关', description: '在省级综合部门工作，离具体群众较远，政策与文字要求高。' },
];

export interface PresetDef {
  id: string;
  name: string;
  archetype: string;
  tagline: string;
  description: string;
  advantages: string[];
  challenges: string[];
  points: AbilityMap;
  origin: OriginId;
  education: EducationId;
  major: MajorId;
  entryPath: EntryPathId;
  age: number;
  initialScope: InitialScopeId;
  initialRegionId: string;
  domainOptions: DomainId[];
}

/** 五类预设身份。所有身份使用同样的 60 点额外能力点预算，单项不超过 20。 */
export const PRESETS: PresetDef[] = [
  {
    id: 'grassroots',
    name: '基层实干型',
    archetype: '泥土里长出来的执行力',
    tagline: '群众沟通、执行力与基层经验较好',
    description: '从乡镇和村社一线起步，熟悉家长里短，也更能扛住具体事务。',
    advantages: ['群众工作能力突出', '执行与现场处置能力强', '基层履历起步较早'],
    challenges: ['专业分析能力需要补课', '初始资源与财务缓冲较少', '容易被事务性工作消耗'],
    points: { professional: 4, execution: 16, coordination: 10, judgment: 8, learning: 4, massWork: 18 },
    origin: 'township',
    education: 'bachelor',
    major: 'agriculture',
    entryPath: 'grassroots_exam',
    age: 23,
    initialScope: 'county',
    initialRegionId: 'qinglan',
    domainOptions: ['grassroots', 'publicservice'],
  },
  {
    id: 'scholar',
    name: '书生型',
    archetype: '把材料写进现实的人',
    tagline: '专业分析、学习能力较强',
    description: '擅长研究政策、拆解问题，习惯先想清楚再行动，但一线经验需要从零积累。',
    advantages: ['专业与学习能力突出', '政策分析起点高', '适合综合协调与政策研究'],
    challenges: ['群众工作与执行经验偏弱', '容易陷入“文件里打转”', '需要主动补足现场感'],
    points: { professional: 18, execution: 6, coordination: 4, judgment: 10, learning: 18, massWork: 4 },
    origin: 'prefecture',
    education: 'master',
    major: 'publicadmin',
    entryPath: 'general_exam',
    age: 25,
    initialScope: 'province',
    initialRegionId: 'province',
    domainOptions: ['coordination', 'economy'],
  },
  {
    id: 'coordinator',
    name: '综合协调型',
    archetype: '让不同的人坐到一张桌上',
    tagline: '表达、沟通与统筹较好',
    description: '善于把不同部门的诉求翻译成共同语言，在复杂关系里推进事情。',
    advantages: ['协调与沟通能力强', '适应跨部门任务', '组织信任起点较好'],
    challenges: ['专业技术深度一般', '独立承担复杂项目需要历练', '容易成为“救火队员”'],
    points: { professional: 6, execution: 12, coordination: 18, judgment: 8, learning: 6, massWork: 10 },
    origin: 'prefecture',
    education: 'keybachelor',
    major: 'publicadmin',
    entryPath: 'directed',
    age: 24,
    initialScope: 'city',
    initialRegionId: 'jiangzhou',
    domainOptions: ['coordination', 'publicservice'],
  },
  {
    id: 'technician',
    name: '技术治理型',
    archetype: '用数据和工程思维治理',
    tagline: '数据分析、工程项目管理较强',
    description: '习惯用数据和工程方法解决问题，专业扎实，但公众沟通与跨部门协作需要培养。',
    advantages: ['专业与学习能力强', '适合项目与建设领域', '分析判断较为理性'],
    challenges: ['群众沟通需要补课', '跨部门协调经验不足', '容易低估政治与关系因素'],
    points: { professional: 15, execution: 12, coordination: 5, judgment: 9, learning: 14, massWork: 5 },
    origin: 'bigcity',
    education: 'master',
    major: 'stem',
    entryPath: 'technical',
    age: 25,
    initialScope: 'district',
    initialRegionId: 'yunqi',
    domainOptions: ['construction', 'economy'],
  },
  {
    id: 'economist',
    name: '经济管理型',
    archetype: '在数字与约束之间找平衡',
    tagline: '财政经济分析能力较好',
    description: '对预算、产业与市场信号敏感，擅长算账，但非经济领域的公共服务经验相对不足。',
    advantages: ['经济与财政分析能力强', '判断力较好', '适合资源管理与经济领域'],
    challenges: ['公共服务经验不足', '容易重效率轻感受', '需要补足群众工作'],
    points: { professional: 16, execution: 7, coordination: 8, judgment: 14, learning: 10, massWork: 5 },
    origin: 'bigcity',
    education: 'keybachelor',
    major: 'economics',
    entryPath: 'general_exam',
    age: 24,
    initialScope: 'city',
    initialRegionId: 'jiangzhou',
    domainOptions: ['finance', 'economy'],
  },
];

export const PRESET_MAP: Record<string, PresetDef> = Object.fromEntries(
  PRESETS.map((p) => [p.id, p]),
);

export const BASE_ABILITY = 30;
export const EXTRA_ABILITY_POINTS = 60;
export const MAX_EXTRA_PER_ABILITY = 20;

export const ORIGIN_LIST = Object.values(ORIGINS);
export const EDUCATION_LIST = Object.values(EDUCATIONS);
export const MAJOR_LIST = Object.values(MAJORS);
export const ENTRY_PATH_LIST = Object.values(ENTRY_PATHS);

export const SURNAMES = ['林', '沈', '顾', '陆', '许', '程', '苏', '江', '周', '叶', '宋', '唐', '温', '贺', '秦', '黎', '白', '乔'];
export const GIVEN_NAMES = ['知远', '清和', '书宁', '明川', '予安', '景行', '思齐', '若衡', '嘉言', '云舟', '星遥', '安然', '文澜', '一诺', '承宇', '知微', '南乔', '望舒'];

export function randomName(random: () => number = Math.random): string {
  const surname = SURNAMES[Math.floor(random() * SURNAMES.length)] ?? '林';
  const given = GIVEN_NAMES[Math.floor(random() * GIVEN_NAMES.length)] ?? '知远';
  return `${surname}${given}`;
}

export function randomSeed(random: () => number = Math.random): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 8; i += 1) out += alphabet[Math.floor(random() * alphabet.length)];
  return `ST-${out}`;
}

export function totalExtraPoints(points: AbilityMap): number {
  return Object.values(points).reduce((sum, n) => sum + n, 0);
}

export function defaultCustomSetup(seed?: string): SetupOptions {
  const initialRegionId = 'jiangzhou';
  return {
    name: randomName(),
    gender: 'unspecified',
    age: 23,
    origin: 'prefecture',
    education: 'keybachelor',
    major: 'publicadmin',
    entryPath: 'general_exam',
    initialScope: 'city',
    initialDomain: 'coordination',
    initialRegionId,
    presetId: 'custom',
    abilityPoints: { professional: 10, execution: 10, coordination: 10, judgment: 10, learning: 10, massWork: 10 },
    difficulty: 'standard',
    timeMode: 'standard',
    seed: seed ?? randomSeed(),
  };
}

export function setupFromPreset(preset: PresetDef, overrides: Partial<SetupOptions> = {}): SetupOptions {
  return {
    name: randomName(),
    gender: 'unspecified',
    age: preset.age,
    origin: preset.origin,
    education: preset.education,
    major: preset.major,
    entryPath: preset.entryPath,
    initialScope: preset.initialScope,
    initialDomain: preset.domainOptions[0],
    initialRegionId: preset.initialRegionId,
    presetId: preset.id,
    abilityPoints: { ...preset.points },
    difficulty: 'standard',
    timeMode: 'standard',
    seed: randomSeed(),
    ...overrides,
  };
}

export function randomPointAllocation(random: () => number = Math.random): AbilityMap {
  const keys: (keyof AbilityMap)[] = ['professional', 'execution', 'coordination', 'judgment', 'learning', 'massWork'];
  const points: AbilityMap = { professional: 0, execution: 0, coordination: 0, judgment: 0, learning: 0, massWork: 0 };
  let remaining = EXTRA_ABILITY_POINTS;
  // 先保证每项至少 2 点，再随机分配，单项不超过 20。
  for (const key of keys) {
    const base = 2;
    points[key] = base;
    remaining -= base;
  }
  while (remaining > 0) {
    const candidates = keys.filter((k) => points[k] < MAX_EXTRA_PER_ABILITY);
    if (candidates.length === 0) break;
    const key = candidates[Math.floor(random() * candidates.length)] ?? keys[0];
    points[key] += 1;
    remaining -= 1;
  }
  return points;
}
