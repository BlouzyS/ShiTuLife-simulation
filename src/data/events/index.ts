import type { DomainId, EventCategory, GameEvent, Rank } from '@/domain/types';
import { GRASSROOTS_EVENTS } from './grassroots';
import { ECONOMY_EVENTS } from './economy';
import { PUBLIC_EVENTS } from './public';
import { TEAM_EVENTS } from './team';
import { ETHICS_EVENTS } from './ethics';
import { EMERGENCY_EVENTS } from './emergency';
import { PERSONAL_EVENTS } from './personal';
import { SPECIAL_EVENTS } from './special';

export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  grassroots: '基层治理与群众诉求',
  economy: '经济发展与财政',
  public: '公共服务与城乡建设',
  team: '团队协作与组织发展',
  ethics: '职业道德与问责风险',
  emergency: '应急与重大外部冲击',
  personal: '个人生活与健康',
  special: '特殊发展与时代变化',
};

export const EVENT_CATEGORY_MINIMUMS: Record<EventCategory, number> = {
  grassroots: 12,
  economy: 14,
  public: 12,
  team: 12,
  ethics: 10,
  emergency: 8,
  personal: 8,
  special: 4,
};

export const EVENT_STAGE_LABELS: Record<'early' | 'middle' | 'senior' | 'top', string> = {
  early: '基层成长期（0–2级）',
  middle: '县域与处级成长期（3–4级）',
  senior: '厅级担当期（5–6级）',
  top: '省部级治理期（7–8级）',
};

export const ALL_EVENTS: GameEvent[] = [
  ...GRASSROOTS_EVENTS,
  ...ECONOMY_EVENTS,
  ...PUBLIC_EVENTS,
  ...TEAM_EVENTS,
  ...ETHICS_EVENTS,
  ...EMERGENCY_EVENTS,
  ...PERSONAL_EVENTS,
  ...SPECIAL_EVENTS,
];

export const EVENT_MAP: Record<string, GameEvent> = Object.fromEntries(
  ALL_EVENTS.map((event) => [event.id, event]),
);

export const CHAIN_IDS = [
  'chain_industry',
  'chain_fiscal',
  'chain_community',
  'chain_environment',
  'chain_growth',
  'chain_crisis',
  'chain_health',
  'chain_reform',
] as const;

export const CHAIN_LABELS: Record<string, string> = {
  chain_industry: '产业项目全生命周期',
  chain_fiscal: '地方财政压力',
  chain_community: '社区治理改善',
  chain_environment: '长期环境治理',
  chain_growth: '干部成长与团队管理',
  chain_crisis: '防汛应急',
  chain_health: '身心调适',
  chain_reform: '治理改革',
};

export const CHAIN_NODE_IDS: Record<string, string[]> = CHAIN_IDS.reduce(
  (acc, id) => {
    acc[id] = ALL_EVENTS.filter((e) => e.chain?.id === id)
      .sort((a, b) => (a.chain?.stage ?? 0) - (b.chain?.stage ?? 0))
      .map((e) => e.id);
    return acc;
  },
  {} as Record<string, string[]>,
);

export function eventsByCategory(category: EventCategory): GameEvent[] {
  return ALL_EVENTS.filter((e) => e.category === category);
}

export function eventStageCoverage(): Record<'early' | 'middle' | 'senior' | 'top', number> {
  const ranges: Record<'early' | 'middle' | 'senior' | 'top', [Rank, Rank]> = {
    early: [0, 2],
    middle: [3, 4],
    senior: [5, 6],
    top: [7, 8],
  };
  const result = { early: 0, middle: 0, senior: 0, top: 0 };
  for (const event of ALL_EVENTS) {
    for (const stage of Object.keys(ranges) as (keyof typeof ranges)[]) {
      const [min, max] = ranges[stage];
      if (event.minRank <= max && event.maxRank >= min) result[stage] += 1;
    }
  }
  return result;
}

export function eventsForDomain(domain: DomainId): GameEvent[] {
  return ALL_EVENTS.filter((e) => !e.allowedDomains || e.allowedDomains.includes(domain));
}
