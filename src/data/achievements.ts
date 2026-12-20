import type { GameState } from '@/domain/types';

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  glyph: string;
  check: (state: GameState) => boolean;
}

function averageAnnualScore(state: GameState): number {
  if (state.history.length === 0) return 0;
  return state.history.reduce((sum, r) => sum + r.score, 0) / state.history.length;
}

function hasSanction(state: GameState): boolean {
  return state.riskRecords.some((r) => r.status === 'sanctioned');
}

/** 18 项本地成就。全部基于真实存档状态判定，不做服务器排行。 */
export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_promotion',
    name: '初次晋升',
    description: '第一次获得职级晋升。',
    glyph: '升',
    check: (s) => s.stats.promotions >= 1,
  },
  {
    id: 'cross_domain',
    name: '跨领域历练',
    description: '在两个及以上岗位领域工作过。',
    glyph: '跨',
    check: (s) => s.distinctDomains.length >= 2,
  },
  {
    id: 'grassroots_ten',
    name: '服务基层十年',
    description: '在县域、城区或基层综合治理领域累计服务满十年。',
    glyph: '基',
    check: (s) => s.grassrootsYears >= 10,
  },
  {
    id: 'crisis_solver',
    name: '化解危机',
    description: '累计完成三次应急与重大外部冲击事件的处置。',
    glyph: '急',
    check: (s) => s.stats.crisesHandled >= 3,
  },
  {
    id: 'clean_record',
    name: '长期清廉',
    description: '任职满十五年以上，廉洁记录保持在 85 分以上，且没有严重违规记录。',
    glyph: '廉',
    check: (s) =>
      Math.max(s.yearsInSystem, s.ending?.yearsServed ?? 0) >= 15 &&
      s.metrics.integrity >= 85 &&
      !s.riskRecords.some((r) => r.severity >= 2) &&
      !hasSanction(s),
  },
  {
    id: 'minister_retire',
    name: '正部级退休',
    description: '以正部级职级退休。',
    glyph: '部',
    check: (s) => s.ending?.reason === 'retirement' && s.ending.finalRank === 8,
  },
  {
    id: 'balanced_life',
    name: '平衡人生',
    description: '在职业生涯结束时，家庭关系不低于 70、健康不低于 65，历年考核均分不低于 60。',
    glyph: '衡',
    check: (s) =>
      Boolean(s.ending) &&
      s.personal.family >= 70 &&
      s.personal.health >= 65 &&
      averageAnnualScore(s) >= 60,
  },
  {
    id: 'department_retire',
    name: '处级退休',
    description: '以正处级或以上职级退休。',
    glyph: '处',
    check: (s) => s.ending?.reason === 'retirement' && s.ending.finalRank >= 4,
  },
  {
    id: 'chain_master',
    name: '事件链大师',
    description: '完整经历至少三条跨年度事件链。',
    glyph: '链',
    check: (s) => s.completedChains.length >= 3,
  },
  {
    id: 'scholar',
    name: '学有所成',
    description: '学习能力达到 85。',
    glyph: '学',
    check: (s) => s.abilities.learning >= 85,
  },
  {
    id: 'family_anchor',
    name: '家庭港湾',
    description: '家庭关系达到 85。',
    glyph: '家',
    check: (s) => s.personal.family >= 85,
  },
  {
    id: 'health_guard',
    name: '健康守护',
    description: '50 岁以后仍保持 80 分以上的健康。',
    glyph: '健',
    check: (s) => s.age >= 50 && s.personal.health >= 80,
  },
  {
    id: 'integrity_star',
    name: '廉洁之星',
    description: '廉洁记录达到 90 分。',
    glyph: '洁',
    check: (s) => s.metrics.integrity >= 90,
  },
  {
    id: 'public_voice',
    name: '群众之声',
    description: '群众口碑达到 90。',
    glyph: '声',
    check: (s) => s.metrics.publicReputation >= 90,
  },
  {
    id: 'comeback',
    name: '重整行装',
    description: '在受到处分后，仍然通过后续表现重新获得职级晋升。',
    glyph: '再',
    check: (s) =>
      s.riskRecords.some(
        (r) =>
          r.status === 'sanctioned' &&
          r.resolvedYear !== undefined &&
          s.careerChanges.some((c) => c.type === 'promotion' && c.year > r.resolvedYear!),
      ),
  },
  {
    id: 'long_service',
    name: '三十年坚守',
    description: '公共部门服务年限达到三十年。',
    glyph: '守',
    check: (s) => Math.max(s.yearsInSystem, s.ending?.yearsServed ?? 0) >= 30,
  },
  {
    id: 'finance_steady',
    name: '生活稳健',
    description: '财务稳定度达到 80。',
    glyph: '稳',
    check: (s) => s.personal.finance >= 80,
  },
  {
    id: 'reform_architect',
    name: '改革推动者',
    description: '完整推动“治理改革”跨年度事件链。',
    glyph: '改',
    check: (s) => s.completedChains.includes('chain_reform'),
  },
];

export const ACHIEVEMENT_MAP: Record<string, AchievementDef> = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a]),
);

export function computeUnlockedAchievements(state: GameState): string[] {
  return ACHIEVEMENTS.filter((a) => {
    try {
      return a.check(state);
    } catch {
      return false;
    }
  }).map((a) => a.id);
}

/** 返回加入新成就后的状态，以及本次新解锁的成就 ID。 */
export function applyAchievements(state: GameState): { state: GameState; newAchievements: string[] } {
  const unlocked = computeUnlockedAchievements(state);
  const existing = new Set(state.achievements);
  const newAchievements = unlocked.filter((id) => !existing.has(id));
  if (newAchievements.length === 0) return { state, newAchievements: [] };
  return {
    state: { ...state, achievements: [...state.achievements, ...newAchievements] },
    newAchievements,
  };
}
