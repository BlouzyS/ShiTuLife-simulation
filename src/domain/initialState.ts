import { ACHIEVEMENTS } from '@/data/achievements';
import { BALANCE } from '@/data/balance';
import {
  BASE_ABILITY,
  EDUCATIONS,
  ENTRY_PATHS,
  EXTRA_ABILITY_POINTS,
  INITIAL_SCOPES,
  MAJORS,
  MAX_EXTRA_PER_ABILITY,
  ORIGINS,
  PRESET_MAP,
  totalExtraPoints,
} from '@/data/backgrounds';
import { DIFFICULTIES } from '@/data/difficulty';
import { DOMAINS, positionTitle } from '@/data/domains';
import { INITIAL_REGIONS, REGIONS, cloneGovernance } from '@/data/regions';
import { RANK_NAMES } from '@/data/ranks';
import { applyAchievements } from '@/data/achievements';
import { clamp, expandShortEffects, applyEffectsToState } from './effects';
import { hashSeed } from './rng';
import type {
  AbilityKey,
  AbilityMap,
  GameState,
  Gender,
  InitialScopeId,
  PlayerProfile,
  SetupOptions,
} from './types';

export interface SetupValidation {
  ok: boolean;
  errors: string[];
}

const ABILITY_KEYS: AbilityKey[] = [
  'professional',
  'execution',
  'coordination',
  'judgment',
  'learning',
  'massWork',
];

const GENDERS: Gender[] = ['male', 'female', 'unspecified'];
const INITIAL_SCOPE_IDS = INITIAL_SCOPES.map((s) => s.id);

export function validateSetup(setup: SetupOptions): SetupValidation {
  const errors: string[] = [];
  const name = typeof setup.name === 'string' ? setup.name.trim() : '';
  if (name.length < 1) errors.push('请填写姓名。');
  if (name.length > 20) errors.push('姓名不能超过 20 个字符。');
  if (!GENDERS.includes(setup.gender)) errors.push('性别选项无效。');
  if (!Number.isInteger(setup.age) || setup.age < BALANCE.minEntryAge || setup.age > BALANCE.maxEntryAge) {
    errors.push(`入职年龄必须在 ${BALANCE.minEntryAge}–${BALANCE.maxEntryAge} 岁之间。`);
  }
  if (!(setup.origin in ORIGINS)) errors.push('籍贯类型无效。');
  if (!(setup.education in EDUCATIONS)) errors.push('教育背景无效。');
  if (!(setup.major in MAJORS)) errors.push('专业背景无效。');
  if (!(setup.entryPath in ENTRY_PATHS)) errors.push('入职路径无效。');
  if (!INITIAL_SCOPE_IDS.includes(setup.initialScope)) errors.push('初始地域类型无效。');
  if (!(setup.initialDomain in DOMAINS)) errors.push('初始岗位领域无效。');
  if (!(setup.initialRegionId in REGIONS)) errors.push('初始工作地区无效。');
  if (!(setup.difficulty in DIFFICULTIES)) errors.push('难度选项无效。');
  if (setup.timeMode !== 'standard' && setup.timeMode !== 'quick') errors.push('时间模式无效。');
  if (typeof setup.seed !== 'string' || setup.seed.trim().length === 0) errors.push('随机种子不能为空。');
  if (typeof setup.seed === 'string' && setup.seed.length > 40) errors.push('随机种子不能超过 40 个字符。');

  // 能力点预算：固定 60 点，单项 0–20，且必须是整数。
  let sum = 0;
  for (const key of ABILITY_KEYS) {
    const value = setup.abilityPoints?.[key];
    if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isInteger(value)) {
      errors.push('能力点分配必须为整数。');
      break;
    }
    if (value < 0 || value > MAX_EXTRA_PER_ABILITY) {
      errors.push(`单项能力点必须在 0–${MAX_EXTRA_PER_ABILITY} 之间。`);
    }
    sum += value;
  }
  if (sum !== EXTRA_ABILITY_POINTS) errors.push(`额外能力点总和必须为 ${EXTRA_ABILITY_POINTS}，当前为 ${sum}。`);

  if (setup.presetId !== 'custom') {
    const preset = PRESET_MAP[setup.presetId];
    if (!preset) {
      errors.push('预设身份无效。');
    } else {
      if (setup.origin !== preset.origin) errors.push('预设身份的籍贯类型不可更改。');
      if (setup.education !== preset.education) errors.push('预设身份的教育背景不可更改。');
      if (setup.major !== preset.major) errors.push('预设身份的专业背景不可更改。');
      if (setup.entryPath !== preset.entryPath) errors.push('预设身份的入职路径不可更改。');
      if (setup.initialScope !== preset.initialScope) errors.push('预设身份的初始地域不可更改。');
      if (setup.initialRegionId !== preset.initialRegionId) errors.push('预设身份的初始工作地区不可更改。');
      if (!preset.domainOptions.includes(setup.initialDomain)) errors.push('所选入职方向不属于该预设身份的适配领域。');
      for (const key of ABILITY_KEYS) {
        if (setup.abilityPoints?.[key] !== preset.points[key]) {
          errors.push('预设身份的能力点分配不可更改，请改用自定义身份。');
          break;
        }
      }
    }
  } else {
    const allowedRegions = INITIAL_REGIONS[setup.initialScope] ?? [];
    if (!allowedRegions.includes(setup.initialRegionId)) {
      errors.push('所选工作地区与初始地域类型不匹配。');
    }
  }
  return { ok: errors.length === 0, errors };
}

function backgroundFlags(setup: SetupOptions): string[] {
  return [
    `preset.${setup.presetId}`,
    `origin.${setup.origin}`,
    `education.${setup.education}`,
    `major.${setup.major}`,
    `path.${setup.entryPath}`,
    `scope.${setup.initialScope}`,
    `domain.${setup.initialDomain}`,
    `region.${setup.initialRegionId}`,
  ];
}

export function createInitialState(
  input: SetupOptions,
  options: { gameId?: string } = {},
): { ok: boolean; state?: GameState; errors: string[] } {
  const validation = validateSetup(input);
  if (!validation.ok) return { ok: false, errors: validation.errors };
  const setup: SetupOptions = {
    ...input,
    name: input.name.trim(),
    seed: input.seed.trim(),
    abilityPoints: { ...input.abilityPoints },
  };
  const origin = ORIGINS[setup.origin];
  const education = EDUCATIONS[setup.education];
  const entryPath = ENTRY_PATHS[setup.entryPath];
  const difficulty = DIFFICULTIES[setup.difficulty];
  const region = REGIONS[setup.initialRegionId];

  const abilities: AbilityMap = {
    professional: BASE_ABILITY + setup.abilityPoints.professional,
    execution: BASE_ABILITY + setup.abilityPoints.execution,
    coordination: BASE_ABILITY + setup.abilityPoints.coordination,
    judgment: BASE_ABILITY + setup.abilityPoints.judgment,
    learning: BASE_ABILITY + setup.abilityPoints.learning,
    massWork: BASE_ABILITY + setup.abilityPoints.massWork,
  };

  const metrics = {
    performance: BALANCE.baseMetrics.performance,
    orgTrust: clamp(BALANCE.baseMetrics.orgTrust + education.orgTrustMod + entryPath.orgTrustMod, 0, 100),
    publicReputation: clamp(BALANCE.baseMetrics.publicReputation + entryPath.publicReputationMod, 0, 100),
    collaboration: BALANCE.baseMetrics.collaboration,
    integrity: BALANCE.baseMetrics.integrity,
    experience: BALANCE.baseMetrics.experience,
  };

  const personal = {
    health: clamp(BALANCE.basePersonal.health, 0, 100),
    stress: clamp(BALANCE.basePersonal.stress + difficulty.startingStress, 0, 100),
    family: clamp(BALANCE.basePersonal.family + origin.familyMod, 0, 100),
    finance: clamp(BALANCE.basePersonal.finance + origin.financeMod + difficulty.startingFinance, 0, 100),
    risk: clamp(BALANCE.basePersonal.risk, 0, 100),
  };

  const governance = cloneGovernance(region.baseline);
  const title = positionTitle(setup.initialDomain, 0);
  const profile: PlayerProfile = {
    name: setup.name,
    gender: setup.gender,
    ageAtEntry: setup.age,
    origin: setup.origin,
    education: setup.education,
    major: setup.major,
    entryPath: setup.entryPath,
    initialScope: setup.initialScope,
    initialDomain: setup.initialDomain,
    initialRegionId: setup.initialRegionId,
    presetId: setup.presetId,
  };

  const deterministicId = `run-${hashSeed(setup.seed).toString(36)}-${hashSeed(JSON.stringify(setup)).toString(36)}`;

  let state: GameState = {
    version: 1,
    gameId: options.gameId ?? deterministicId,
    seed: setup.seed,
    rngState: hashSeed(setup.seed),
    year: 1,
    calendarYear: BALANCE.startYear,
    age: setup.age,
    phase: 'YEAR_START',
    profile,
    setup,
    abilities,
    metrics,
    governance,
    governanceStart: cloneGovernance(governance),
    personal,
    rank: 0,
    domain: setup.initialDomain,
    regionId: setup.initialRegionId,
    positionTitle: title,
    yearsInRank: 0,
    yearsInDomain: 0,
    distinctDomains: [setup.initialDomain],
    yearsInSystem: 0,
    grassrootsYears: 0,
    promotionCooldown: 0,
    promotionRestrictionYears: 0,
    retirementAge: BALANCE.retirement.baseAge,
    focusStreak: 0,
    pendingEvents: [],
    currentEventId: undefined,
    currentResolution: undefined,
    annualReview: undefined,
    pendingEnding: undefined,
    ending: undefined,
    history: [],
    decisionLog: [],
    careerChanges: [
      {
        year: 1,
        calendarYear: BALANCE.startYear,
        age: setup.age,
        type: 'initial',
        fromRank: 0,
        toRank: 0,
        fromDomain: setup.initialDomain,
        toDomain: setup.initialDomain,
        fromRegionId: setup.initialRegionId,
        toRegionId: setup.initialRegionId,
        reason: `进入${region.name}${region.levelLabel}工作，担任${title}。`,
      },
    ],
    riskRecords: [],
    riskStatus: 'normal',
    activeReview: undefined,
    flags: backgroundFlags(setup),
    triggeredEvents: {},
    delayedEffects: [],
    pendingChains: [],
    completedChains: [],
    chainStarted: [],
    achievements: [],
    stats: {
      eventsResolved: 0,
      promotions: 0,
      transfers: 0,
      crisesHandled: 0,
      chainCompletions: 0,
      reviewCount: 0,
      sanctions: 0,
    },
  };

  // 让初始状态也经过一次统一的成就检查（通常不会解锁，但保持状态一致）。
  state = applyAchievements(state).state;
  return { ok: true, state, errors: [] };
}

/** 生成初始履历标题，便于测试与界面复用。 */
export function initialRankName(): string {
  return RANK_NAMES[0];
}

/** 用于演示/测试：应用一组短效果并返回新状态。 */
export function applySetupEffects(state: GameState, effects: { [key: string]: number }): GameState {
  const expanded = expandShortEffects(effects);
  return applyEffectsToState(state, expanded).state;
}

export function availableInitialScopes(): { id: InitialScopeId; name: string; description: string }[] {
  return INITIAL_SCOPES;
}

export function totalPoints(points: AbilityMap): number {
  return totalExtraPoints(points);
}

export const ABILITY_KEY_LIST = ABILITY_KEYS;
export const ACHIEVEMENT_COUNT = ACHIEVEMENTS.length;
