import { governanceComposite } from '@/data/regions';
import type { AbilityKey, GameState } from './types';

export interface SeriesPoint {
  label: string;
  value: number;
}

export interface ChartSeries {
  rank: SeriesPoint[];
  score: SeriesPoint[];
  performance: SeriesPoint[];
  health: SeriesPoint[];
  stress: SeriesPoint[];
  family: SeriesPoint[];
  governance: SeriesPoint[];
  abilities: Record<AbilityKey, SeriesPoint[]>;
}

const ABILITY_KEYS: AbilityKey[] = ['professional', 'execution', 'coordination', 'judgment', 'learning', 'massWork'];

/**
 * 所有图表只使用真实年度履历与当前状态快照。
 * 若当前年份尚无年度考核（例如事件中途结束），只补入真实存在的当前状态，不伪造考核分。
 */
export function buildChartSeries(state: GameState): ChartSeries {
  const series: ChartSeries = {
    rank: [],
    score: [],
    performance: [],
    health: [],
    stress: [],
    family: [],
    governance: [],
    abilities: Object.fromEntries(ABILITY_KEYS.map((key) => [key, [] as SeriesPoint[]])) as Record<AbilityKey, SeriesPoint[]>,
  };
  for (const record of state.history) {
    const label = String(record.year);
    series.rank.push({ label, value: record.rankAfter });
    series.score.push({ label, value: record.score });
    series.performance.push({ label, value: record.performance });
    series.health.push({ label, value: record.health });
    series.stress.push({ label, value: record.stress });
    series.family.push({ label, value: record.family });
    series.governance.push({ label, value: governanceComposite(record.governanceAfter) });
    for (const key of ABILITY_KEYS) {
      series.abilities[key].push({ label, value: record.abilities[key] });
    }
  }
  const hasCurrentYear = state.history.some((record) => record.year === state.year);
  if (!hasCurrentYear) {
    const label = String(state.year);
    series.rank.push({ label, value: state.rank });
    series.performance.push({ label, value: state.metrics.performance });
    series.health.push({ label, value: state.personal.health });
    series.stress.push({ label, value: state.personal.stress });
    series.family.push({ label, value: state.personal.family });
    series.governance.push({ label, value: governanceComposite(state.governance) });
    for (const key of ABILITY_KEYS) {
      series.abilities[key].push({ label, value: state.abilities[key] });
    }
  }
  return series;
}

export function latestScore(state: GameState): number | null {
  if (state.history.length > 0) return state.history[state.history.length - 1].score;
  return null;
}
