import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyAchievements } from '../src/data/achievements';
import { BALANCE } from '../src/data/balance';
import { PRESETS, setupFromPreset } from '../src/data/backgrounds';
import { DIFFICULTIES, DIFFICULTY_LIST } from '../src/data/difficulty';
import { DOMAIN_ORDER, DOMAINS } from '../src/data/domains';
import { ALL_EVENTS, CHAIN_IDS, CHAIN_LABELS, EVENT_MAP, EVENT_CATEGORY_LABELS } from '../src/data/events';
import { FOCUS_ORDER, FOCUSES, PACES } from '../src/data/focuses';
import { focusAbilityFit } from '../src/domain/assessment';
import { REGIONS } from '../src/data/regions';
import { createInitialState } from '../src/domain/initialState';
import { applyGameAction } from '../src/domain/engine';
import {
  REVIEW_EVENT_ID,
  getCurrentEvent,
  getEnabledChoices,
  outcomeWeights,
} from '../src/domain/events';
import { createRng, type Rng } from '../src/domain/rng';
import { validateGameState } from '../src/domain/validators';
import type {
  Difficulty,
  EventChoice,
  FocusId,
  GameEvent,
  GameState,
  PaceId,
  SetupOptions,
  SimulationStrategy,
  TimeMode,
} from '../src/domain/types';

const STRATEGIES: SimulationStrategy[] = ['random', 'performance', 'public', 'balanced', 'recovery'];
const SEEDS_PER_COMBO = 30;
const QUICK_SEEDS_PER_COMBO = 3;

const DOMAIN_FOCUS: Record<string, FocusId> = {
  grassroots: 'grassroots',
  economy: 'economy',
  finance: 'fiscal',
  construction: 'economy',
  publicservice: 'publicservice',
  coordination: 'institution',
};

interface RunResult {
  seed: string;
  difficulty: Difficulty;
  presetId: string;
  presetName: string;
  strategy: SimulationStrategy;
  timeMode: TimeMode;
  endingTitle: string;
  endingReason: string;
  finalRank: number;
  finalRankName: string;
  age: number;
  yearsServed: number;
  promotions: number;
  scores: { career: number; publicValue: number; personalLife: number; healthIntegrity: number; overall: number };
  achievements: string[];
  triggeredEventIds: string[];
  chainStarted: string[];
  chainCompleted: string[];
  eventCount: number;
  years: number;
  avgAnnualScore: number;
  maxAnnualScore: number;
  maxRecentAverage: number;
  maxFit: number;
  bugs: {
    outOfBounds: number;
    rankJump: number;
    duplicateSettlement: number;
    noLegalChoice: number;
    actionErrors: number;
    saveErrors: number;
  };
  errorSamples: string[];
}

function sumEffects(effects: { key: string; amount: number }[] | undefined, map: Map<string, number>, factor = 1): void {
  if (!effects) return;
  for (const effect of effects) {
    if (!Number.isFinite(effect.amount)) continue;
    map.set(effect.key, (map.get(effect.key) ?? 0) + effect.amount * factor);
  }
}

function expectedEffects(state: GameState, choice: EventChoice): Map<string, number> {
  const totals = new Map<string, number>();
  sumEffects(choice.immediateEffects, totals);
  if (choice.outcomes && choice.outcomes.length > 0) {
    const weights = outcomeWeights(state, choice);
    const total = weights.reduce((a, b) => a + b, 0);
    if (total > 0) {
      for (let i = 0; i < choice.outcomes.length; i += 1) {
        sumEffects(choice.outcomes[i]?.effects, totals, weights[i] / total);
      }
    }
  }
  return totals;
}

function expectedRiskPenalty(state: GameState, choice: EventChoice): number {
  let penalty = 0;
  if (choice.riskRecord) penalty += 1000;
  if (choice.outcomes) {
    const weights = outcomeWeights(state, choice);
    const total = weights.reduce((a, b) => a + b, 0) || 1;
    for (let i = 0; i < choice.outcomes.length; i += 1) {
      if (choice.outcomes[i]?.riskRecord) penalty += 1000 * (weights[i] / total);
    }
  }
  return penalty;
}

function expectedEndingPenalty(state: GameState, choice: EventChoice): number {
  let penalty = 0;
  if (choice.ending) penalty += 2000;
  if (choice.outcomes) {
    const weights = outcomeWeights(state, choice);
    const total = weights.reduce((a, b) => a + b, 0) || 1;
    for (let i = 0; i < choice.outcomes.length; i += 1) {
      if (choice.outcomes[i]?.ending) penalty += 2000 * (weights[i] / total);
    }
  }
  return penalty;
}

function effectWeight(strategy: SimulationStrategy, key: string): number {
  const weights: Record<SimulationStrategy, Record<string, number>> = {
    random: {},
    performance: {
      'metrics.performance': 3,
      'metrics.orgTrust': 2,
      'metrics.publicReputation': 1.5,
      'metrics.integrity': 1.2,
      'metrics.collaboration': 0.6,
      'metrics.experience': 0.5,
      'ability.professional': 0.4,
      'ability.judgment': 0.4,
      'ability.execution': 0.4,
      'ability.learning': 0.3,
      'ability.coordination': 0.3,
      'governance.economy': 0.6,
      'governance.fiscal': 0.5,
      'governance.livelihood': 0.5,
      'governance.socialTrust': 0.5,
      'governance.ecology': 0.3,
      'personal.stress': -0.5,
      'personal.health': 0.4,
      'personal.family': 0.3,
      'personal.finance': 0.1,
      'personal.risk': -0.8,
    },
    public: {
      'metrics.performance': 0.5,
      'metrics.orgTrust': 1,
      'metrics.publicReputation': 3,
      'metrics.integrity': 1.5,
      'metrics.collaboration': 0.8,
      'metrics.experience': 0.3,
      'ability.massWork': 1,
      'ability.coordination': 0.5,
      'ability.professional': 0.3,
      'governance.economy': 0.5,
      'governance.livelihood': 2,
      'governance.fiscal': 0.3,
      'governance.socialTrust': 2,
      'governance.ecology': 1,
      'personal.stress': -0.2,
      'personal.health': 0.3,
      'personal.family': 0.5,
      'personal.risk': -1,
    },
    balanced: {
      'metrics.performance': 1,
      'metrics.orgTrust': 1,
      'metrics.publicReputation': 1,
      'metrics.integrity': 1.5,
      'metrics.collaboration': 1,
      'metrics.experience': 0.5,
      'ability.professional': 0.3,
      'ability.execution': 0.3,
      'ability.coordination': 0.3,
      'ability.judgment': 0.3,
      'ability.learning': 0.3,
      'ability.massWork': 0.3,
      'governance.economy': 0.5,
      'governance.livelihood': 0.5,
      'governance.fiscal': 0.5,
      'governance.socialTrust': 0.5,
      'governance.ecology': 0.5,
      'personal.stress': -0.8,
      'personal.health': 1,
      'personal.family': 1,
      'personal.finance': 0.5,
      'personal.risk': -1,
    },
    recovery: {
      'metrics.performance': 0.2,
      'metrics.orgTrust': 0.5,
      'metrics.publicReputation': 0.4,
      'metrics.integrity': 0.5,
      'metrics.collaboration': 0.3,
      'metrics.experience': 0.3,
      'ability.learning': 0.3,
      'governance.economy': 0.2,
      'governance.livelihood': 0.3,
      'governance.fiscal': 0.2,
      'governance.socialTrust': 0.3,
      'governance.ecology': 0.2,
      'personal.stress': -2,
      'personal.health': 3,
      'personal.family': 2,
      'personal.finance': 0.5,
      'personal.risk': -0.5,
    },
  };
  return weights[strategy][key] ?? 0;
}

function performanceDynamicWeight(state: GameState, key: string): number {
  const perf = state.metrics.performance;
  const pub = state.metrics.publicReputation;
  const org = state.metrics.orgTrust;
  const govAvg = (state.governance.economy + state.governance.livelihood + state.governance.fiscal + state.governance.socialTrust + state.governance.ecology) / 5;
  const perfFactor = perf >= 97 ? 0.15 : perf >= 92 ? 0.5 : perf >= 85 ? 1.5 : 3;
  const pubFactor = pub < 72 ? 3 : pub < 80 ? 2 : 1.2;
  const orgFactor = org >= 95 ? 0.5 : org >= 88 ? 1.2 : 2;
  const govFactor = govAvg < 65 ? 1.2 : govAvg < 72 ? 0.8 : 0.5;
  const stressFactor = state.personal.stress > 75 ? -2 : state.personal.stress > 60 ? -1 : -0.4;
  const healthFactor = state.personal.health < 45 ? 2 : 0.4;
  const integrityFactor = state.metrics.integrity >= 88 ? 0.5 : 1.6;
  switch (key) {
    case 'metrics.performance': return perfFactor;
    case 'metrics.orgTrust': return orgFactor;
    case 'metrics.publicReputation': return pubFactor;
    case 'metrics.integrity': return integrityFactor;
    case 'metrics.collaboration': return 0.7;
    case 'metrics.experience': return 0.3;
    case 'ability.professional': case 'ability.execution': case 'ability.coordination': case 'ability.judgment': case 'ability.learning': case 'ability.massWork': return 0.3;
    case 'governance.economy': case 'governance.livelihood': case 'governance.fiscal': case 'governance.socialTrust': case 'governance.ecology': return govFactor;
    case 'personal.stress': return stressFactor;
    case 'personal.health': return healthFactor;
    case 'personal.family': return 0.3;
    case 'personal.finance': return 0.1;
    case 'personal.risk': return -1;
    default: return 0;
  }
}

function tagScore(strategy: SimulationStrategy, tags: string[] | undefined): number {
  if (!tags) return 0;
  const maps: Record<SimulationStrategy, Record<string, number>> = {
    random: {},
    performance: { performance: 2, career: 1, integrity: 0.8, risk: -8, corruption: -200, status: -1, learning: 0.3 },
    public: { public: 3, integrity: 2, career: 0.8, risk: -8, corruption: -200, status: -1, family: 0.5 },
    balanced: { public: 1, integrity: 1.5, career: 1, performance: 1, family: 1, health: 1, learning: 0.5, risk: -8, corruption: -200, status: -1 },
    recovery: { health: 3, family: 2, recovery: 2, learning: 0.5, career: 0.2, risk: -6, corruption: -200, status: -0.5 },
  };
  return tags.reduce((sum, tag) => sum + (maps[strategy][tag] ?? 0), 0);
}

function choiceScore(state: GameState, event: GameEvent, choice: EventChoice, strategy: SimulationStrategy): number {
  if (strategy === 'random') return 0;
  const effects = expectedEffects(state, choice);
  let score = 0;
  for (const [key, amount] of effects) {
    score += amount * (strategy === 'performance' ? performanceDynamicWeight(state, key) : effectWeight(strategy, key));
  }
  score += tagScore(strategy, choice.tags);
  score -= expectedRiskPenalty(state, choice);
  score -= expectedEndingPenalty(state, choice);
  if (event.category === 'ethics') {
    // 合规类事件中，风险记录惩罚已经足够；额外奖励主动报告类选项。
    if (choice.tags?.includes('integrity')) score += 1;
  }
  return score;
}

function pickChoice(state: GameState, event: GameEvent, strategy: SimulationStrategy, rng: Rng): EventChoice | undefined {
  const choices = getEnabledChoices(state, event);
  if (choices.length === 0) return undefined;
  if (strategy === 'random') return rng.pick(choices);
  if (event.id === REVIEW_EVENT_ID) {
    return choices.find((c) => c.id === 'remedy') ?? choices.find((c) => c.id === 'cooperate') ?? choices[0];
  }
  let best = choices[0];
  let bestScore = -Infinity;
  for (const choice of choices) {
    const score = choiceScore(state, event, choice, strategy);
    if (score > bestScore + 1e-9) {
      best = choice;
      bestScore = score;
    } else if (Math.abs(score - bestScore) <= 1e-9 && rng.next() < 0.5) {
      best = choice;
    }
  }
  return best;
}

function performanceFocusScore(state: GameState, focus: FocusId): number {
  const def = FOCUSES[focus];
  const region = REGIONS[state.regionId];
  const fit = focusAbilityFit(state, focus);
  const quality = Math.min(1.15, Math.max(0.55, BALANCE.focus.qualityBase + BALANCE.focus.qualitySlope * (fit / 100)));
  const alignment = region.needs[focus] ?? 1;
  const streak = state.lastFocus === focus ? state.focusStreak + 1 : 1;
  const repeat = streak > BALANCE.focus.repeatGrace ? Math.pow(BALANCE.focus.repeatPenalty, streak - BALANCE.focus.repeatGrace) : 1;
  const weights: Record<string, number> = {
    'metrics.performance': 0.25 * performanceDynamicWeight(state, 'metrics.performance') / 3,
    'metrics.orgTrust': 0.2 * performanceDynamicWeight(state, 'metrics.orgTrust') / 2,
    'metrics.publicReputation': 0.15 * performanceDynamicWeight(state, 'metrics.publicReputation') / 2,
    'metrics.integrity': 0.072 * performanceDynamicWeight(state, 'metrics.integrity') / 1.6,
    'metrics.collaboration': 0.018,
    'personal.risk': -0.01,
    'governance.economy': 0.04 * performanceDynamicWeight(state, 'governance.economy') / 0.8,
    'governance.livelihood': 0.04 * performanceDynamicWeight(state, 'governance.livelihood') / 0.8,
    'governance.fiscal': 0.04 * performanceDynamicWeight(state, 'governance.fiscal') / 0.8,
    'governance.socialTrust': 0.04 * performanceDynamicWeight(state, 'governance.socialTrust') / 0.8,
    'governance.ecology': 0.04 * performanceDynamicWeight(state, 'governance.ecology') / 0.8,
    'ability.professional': 0.02,
    'ability.execution': 0.02,
    'ability.coordination': 0.02,
    'ability.judgment': 0.02,
    'ability.learning': 0.02,
    'ability.massWork': 0.02,
    'personal.stress': -0.015 * Math.abs(performanceDynamicWeight(state, 'personal.stress')) / 0.4,
    'personal.health': 0.01 * performanceDynamicWeight(state, 'personal.health') / 0.4,
    'personal.family': 0.005,
  };
  let score = 0;
  for (const [key, base] of Object.entries(def.effects)) {
    const mapped = key === 'fiscal' ? 'governance.fiscal' : key === 'economy' ? 'governance.economy' : key === 'livelihood' ? 'governance.livelihood' : key === 'socialTrust' ? 'governance.socialTrust' : key === 'ecology' ? 'governance.ecology' : key === 'performance' ? 'metrics.performance' : key === 'orgTrust' ? 'metrics.orgTrust' : key === 'publicReputation' ? 'metrics.publicReputation' : key === 'integrity' ? 'metrics.integrity' : key === 'collaboration' ? 'metrics.collaboration' : key === 'stress' ? 'personal.stress' : key === 'health' ? 'personal.health' : key === 'family' ? 'personal.family' : key === 'finance' ? 'personal.finance' : key === 'risk' ? 'personal.risk' : key === 'professional' ? 'ability.professional' : key === 'execution' ? 'ability.execution' : key === 'coordination' ? 'ability.coordination' : key === 'judgment' ? 'ability.judgment' : key === 'learning' ? 'ability.learning' : key === 'massWork' ? 'ability.massWork' : key === 'experience' ? 'metrics.experience' : '';
    if (!mapped) continue;
    score += base * quality * alignment * repeat * (weights[mapped] ?? 0);
  }
  return score;
}

function pickFocus(state: GameState, strategy: SimulationStrategy, rng: Rng): FocusId {
  if (strategy === 'random') return rng.pick(FOCUS_ORDER);
  const region = REGIONS[state.regionId];
  const sortedByNeed = [...FOCUS_ORDER].sort((a, b) => (region.needs[b] ?? 1) - (region.needs[a] ?? 1));
  const avoidRepeat = (candidates: FocusId[]): FocusId => {
    const filtered = candidates.filter((f) => !(f === state.lastFocus && state.focusStreak >= 2));
    return filtered[0] ?? candidates[0];
  };
  const domainFocus = DOMAIN_FOCUS[state.domain] ?? 'institution';
  if (strategy === 'performance') {
    if (state.personal.stress > 82 || state.personal.health < 40) {
      return avoidRepeat(['learning', 'publicservice', 'institution']);
    }
    const candidates = FOCUS_ORDER.filter((f) => f !== 'learning');
    const ranked = [...candidates].sort((a, b) => performanceFocusScore(state, b) - performanceFocusScore(state, a));
    // 连续两年以上同一重点时，优先换一个预期收益次优的重点。
    const notRepeated = ranked.filter((f) => !(f === state.lastFocus && state.focusStreak >= 2));
    return (notRepeated[0] ?? ranked[0]) as FocusId;
  }
  if (strategy === 'public') {
    const candidates = ['publicservice', 'grassroots', 'institution', 'learning', 'fiscal', 'economy'] as FocusId[];
    return avoidRepeat(candidates.sort((a, b) => (region.needs[b] ?? 1) - (region.needs[a] ?? 1)).slice(0, 3));
  }
  if (strategy === 'recovery') {
    if (state.personal.stress > 55 || state.personal.health < 65) {
      return avoidRepeat(['learning', 'publicservice', 'grassroots', 'institution']);
    }
    const candidates = ['publicservice', 'grassroots', 'institution', 'learning'] as FocusId[];
    return avoidRepeat(candidates.sort((a, b) => (region.needs[b] ?? 1) - (region.needs[a] ?? 1)).slice(0, 3));
  }
  // balanced：按年份轮换，避免连续重复同一重点。
  const cycle: FocusId[] = [
    sortedByNeed[0],
    sortedByNeed[1] ?? 'institution',
    'institution',
    sortedByNeed[2] ?? 'publicservice',
    'learning',
    sortedByNeed[3] ?? 'fiscal',
  ];
  const candidate = cycle[(state.year - 1) % cycle.length];
  return avoidRepeat([candidate, ...cycle]);
}

function pickPace(state: GameState, strategy: SimulationStrategy, rng: Rng): PaceId {
  if (strategy === 'random') return rng.pick(['balanced', 'sprint', 'recovery'] as PaceId[]);
  const { stress, health } = state.personal;
  if (strategy === 'performance') {
    if (health < 38 || stress > 82) return 'recovery';
    if (health > 50 && stress < 72) return 'sprint';
    return 'balanced';
  }
  if (strategy === 'public') {
    if (health < 45 || stress > 72) return 'recovery';
    if (health > 70 && stress < 35 && state.year % 4 === 0) return 'sprint';
    return 'balanced';
  }
  if (strategy === 'recovery') {
    if (health < 70 || stress > 40) return 'recovery';
    return 'balanced';
  }
  if (health < 50 || stress > 68) return 'recovery';
  if (health > 65 && stress < 45 && state.year % 5 === 0) return 'sprint';
  return 'balanced';
}

function attributeBoundsErrors(state: GameState): number {
  let count = 0;
  for (const value of Object.values(state.abilities)) if (!Number.isFinite(value) || value < 0 || value > 100) count += 1;
  for (const value of Object.values(state.metrics)) if (!Number.isFinite(value) || value < 0 || value > 100) count += 1;
  for (const value of Object.values(state.governance)) if (!Number.isFinite(value) || value < 0 || value > 100) count += 1;
  for (const value of Object.values(state.personal)) if (!Number.isFinite(value) || value < 0 || value > 100) count += 1;
  return count;
}

export function runOne(
  presetId: string,
  difficulty: Difficulty,
  strategy: SimulationStrategy,
  seed: string,
  timeMode: TimeMode,
  debug?: (state: GameState) => void,
): RunResult {
  const preset = PRESETS.find((p) => p.id === presetId)!;
  const setup: SetupOptions = setupFromPreset(preset, { difficulty, timeMode, seed, name: '模拟员' });
  const created = createInitialState(setup, { gameId: seed });
  const bugs = {
    outOfBounds: 0,
    rankJump: 0,
    duplicateSettlement: 0,
    noLegalChoice: 0,
    actionErrors: 0,
    saveErrors: 0,
  };
  const errorSamples: string[] = [];
  if (!created.ok || !created.state) {
    return {
      seed, difficulty, presetId, presetName: preset.name, strategy, timeMode,
      endingTitle: '创建失败', endingReason: 'error', finalRank: 0, finalRankName: '—',
      age: 0, yearsServed: 0, promotions: 0,
      scores: { career: 0, publicValue: 0, personalLife: 0, healthIntegrity: 0, overall: 0 },
      achievements: [], triggeredEventIds: [], chainStarted: [], chainCompleted: [], eventCount: 0, years: 0,
      avgAnnualScore: 0, maxAnnualScore: 0, maxRecentAverage: 0, maxFit: 0,
      bugs: { ...bugs, actionErrors: 1 }, errorSamples: created.errors,
    };
  }
  let state = created.state;
  const rng = createRng(`${seed}:bot:${strategy}`);
  let steps = 0;
  let lastRank = state.rank;
  let lastSaveCheckYear = 0;
  let maxAnnualScore = 0;
  let maxRecentAverage = 0;
  let maxFit = 0;
  const maxSteps = 12000;
  const step = (action: Parameters<typeof applyGameAction>[1]): boolean => {
    const result = applyGameAction(state, action);
    if (!result.ok || !result.state) {
      bugs.actionErrors += 1;
      if (errorSamples.length < 5) errorSamples.push(`${action.type}: ${result.error ?? '未知错误'}`);
      return false;
    }
    state = result.state;
    return true;
  };

  while (state.phase !== 'ENDING' && steps < maxSteps) {
    steps += 1;
    if (state.phase === 'YEAR_START') {
      if (!step({ type: 'START_YEAR', focus: pickFocus(state, strategy, rng), pace: pickPace(state, strategy, rng) })) break;
    } else if (state.phase === 'EVENT_PENDING') {
      const event = getCurrentEvent(state);
      if (!event) {
        bugs.noLegalChoice += 1;
        if (errorSamples.length < 5) errorSamples.push(`事件缺失 ${state.currentEventId}`);
        break;
      }
      const choice = pickChoice(state, event, strategy, rng);
      if (!choice) {
        bugs.noLegalChoice += 1;
        if (errorSamples.length < 5) errorSamples.push(`无可选项 ${event.id}`);
        break;
      }
      if (!step({ type: 'CHOOSE_OPTION', choiceId: choice.id })) break;
    } else if (state.phase === 'EVENT_RESOLVED') {
      if (!step({ type: 'CONTINUE' })) break;
    } else if (state.phase === 'ANNUAL_REVIEW') {
      if (debug) debug(state);
      if (state.annualReview) {
        maxAnnualScore = Math.max(maxAnnualScore, state.annualReview.score);
        maxRecentAverage = Math.max(maxRecentAverage, state.annualReview.promotion.recentAverage);
        maxFit = Math.max(maxFit, state.annualReview.promotion.capabilityFit);
      }
      // 检查年度履历与晋升是否合法。
      if (state.history.length !== state.year) {
        bugs.duplicateSettlement += 1;
        if (errorSamples.length < 5) errorSamples.push(`履历年数 ${state.history.length} 与当前年 ${state.year} 不一致`);
      }
      if (state.rank - lastRank > 1) {
        bugs.rankJump += 1;
        if (errorSamples.length < 5) errorSamples.push(`越级晋升 ${lastRank} -> ${state.rank}`);
      }
      lastRank = state.rank;
      bugs.outOfBounds += attributeBoundsErrors(state);
      if (state.year - lastSaveCheckYear >= 8 || state.ending) {
        lastSaveCheckYear = state.year;
        try {
          const roundTripped = JSON.parse(JSON.stringify(state));
          const errors = validateGameState(roundTripped);
          if (errors.length > 0) {
            bugs.saveErrors += 1;
            if (errorSamples.length < 5) errorSamples.push(`存档校验：${errors[0]}`);
          }
        } catch (error) {
          bugs.saveErrors += 1;
          if (errorSamples.length < 5) errorSamples.push(`存档序列化：${error instanceof Error ? error.message : '未知错误'}`);
        }
      }
      if (state.ending) {
        if (!step({ type: 'VIEW_ENDING' })) break;
      } else if (!step({ type: 'NEXT_YEAR' })) {
        break;
      }
    }
  }

  if (steps >= maxSteps) {
    bugs.actionErrors += 1;
    errorSamples.push('超过最大步数，可能存在死循环');
  }
  const ending = state.ending;
  const triggeredEventIds = Object.keys(state.triggeredEvents).filter((id) => EVENT_MAP[id]);
  const eventCount = triggeredEventIds.reduce((sum, id) => sum + (state.triggeredEvents[id]?.count ?? 0), 0);
  bugs.outOfBounds += attributeBoundsErrors(state);
  try {
    const errors = validateGameState(JSON.parse(JSON.stringify(state)));
    if (errors.length > 0) {
      bugs.saveErrors += 1;
      if (errorSamples.length < 5) errorSamples.push(`终局存档校验：${errors[0]}`);
    }
  } catch (error) {
    bugs.saveErrors += 1;
    if (errorSamples.length < 5) errorSamples.push(`终局序列化：${error instanceof Error ? error.message : '未知错误'}`);
  }

  return {
    seed,
    difficulty,
    presetId,
    presetName: preset.name,
    strategy,
    timeMode,
    endingTitle: ending?.primaryTitle ?? '未结束',
    endingReason: ending?.reason ?? 'unfinished',
    finalRank: ending?.finalRank ?? state.rank,
    finalRankName: ending?.finalRankName ?? '—',
    age: ending?.age ?? state.age,
    yearsServed: ending?.yearsServed ?? state.yearsInSystem,
    promotions: state.stats.promotions,
    scores: {
      career: ending?.scores.career ?? 0,
      publicValue: ending?.scores.publicValue ?? 0,
      personalLife: ending?.scores.personalLife ?? 0,
      healthIntegrity: ending?.scores.healthIntegrity ?? 0,
      overall: ending?.overallScore ?? 0,
    },
    achievements: [...state.achievements],
    triggeredEventIds,
    chainStarted: [...state.chainStarted],
    chainCompleted: [...state.completedChains],
    eventCount,
    years: state.year,
    avgAnnualScore: state.history.length ? round(state.history.reduce((sum, r) => sum + r.score, 0) / state.history.length) : 0,
    maxAnnualScore: round(maxAnnualScore),
    maxRecentAverage: round(maxRecentAverage),
    maxFit: round(maxFit),
    bugs,
    errorSamples,
  };
}

function groupSummary(runs: RunResult[]) {
  const count = runs.length;
  const byEndingTitle: Record<string, number> = {};
  const byEndingReason: Record<string, number> = {};
  const byFinalRank: Record<string, number> = {};
  let totalYears = 0;
  let totalPromotions = 0;
  let totalAge = 0;
  let earlyExits = 0;
  let totalCareer = 0;
  let totalPublic = 0;
  let totalPersonal = 0;
  let totalHealth = 0;
  let totalOverall = 0;
  let totalEvents = 0;
  let totalAchievements = 0;
  let totalAvgAnnual = 0;
  let totalMaxAnnual = 0;
  let totalMaxRecent = 0;
  let totalMaxFit = 0;
  const bugTotals = { outOfBounds: 0, rankJump: 0, duplicateSettlement: 0, noLegalChoice: 0, actionErrors: 0, saveErrors: 0 };
  for (const run of runs) {
    byEndingTitle[run.endingTitle] = (byEndingTitle[run.endingTitle] ?? 0) + 1;
    byEndingReason[run.endingReason] = (byEndingReason[run.endingReason] ?? 0) + 1;
    byFinalRank[String(run.finalRank)] = (byFinalRank[String(run.finalRank)] ?? 0) + 1;
    totalYears += run.yearsServed;
    totalPromotions += run.promotions;
    totalAge += run.age;
    if (run.endingReason !== 'retirement') earlyExits += 1;
    totalCareer += run.scores.career;
    totalPublic += run.scores.publicValue;
    totalPersonal += run.scores.personalLife;
    totalHealth += run.scores.healthIntegrity;
    totalOverall += run.scores.overall;
    totalEvents += run.eventCount;
    totalAchievements += run.achievements.length;
    totalAvgAnnual += run.avgAnnualScore;
    totalMaxAnnual += run.maxAnnualScore;
    totalMaxRecent += run.maxRecentAverage;
    totalMaxFit += run.maxFit;
    for (const key of Object.keys(bugTotals) as (keyof typeof bugTotals)[]) bugTotals[key] += run.bugs[key];
  }
  return {
    runs: count,
    byEndingTitle,
    byEndingReason,
    byFinalRank,
    earlyExits,
    earlyExitRate: count ? round(earlyExits / count) : 0,
    avgYearsServed: count ? round(totalYears / count) : 0,
    avgPromotions: count ? round(totalPromotions / count) : 0,
    avgFinalAge: count ? round(totalAge / count) : 0,
    avgScores: {
      career: count ? round(totalCareer / count) : 0,
      publicValue: count ? round(totalPublic / count) : 0,
      personalLife: count ? round(totalPersonal / count) : 0,
      healthIntegrity: count ? round(totalHealth / count) : 0,
      overall: count ? round(totalOverall / count) : 0,
    },
    avgEventsResolved: count ? round(totalEvents / count) : 0,
    avgAchievements: count ? round(totalAchievements / count) : 0,
    avgAnnualScore: count ? round(totalAvgAnnual / count) : 0,
    avgMaxAnnualScore: count ? round(totalMaxAnnual / count) : 0,
    avgMaxRecentAverage: count ? round(totalMaxRecent / count) : 0,
    avgMaxFit: count ? round(totalMaxFit / count) : 0,
    bugs: bugTotals,
  };
}

function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function main(): void {
  const start = Date.now();
  const runs: RunResult[] = [];
  for (const difficulty of DIFFICULTY_LIST.map((d) => d.id)) {
    for (const preset of PRESETS) {
      for (const strategy of STRATEGIES) {
        for (let index = 0; index < SEEDS_PER_COMBO; index += 1) {
          const seed = `S-${difficulty[0]}${preset.id.slice(0, 3)}${strategy.slice(0, 3)}-${String(index + 1).padStart(2, '0')}`;
          runs.push(runOne(preset.id, difficulty, strategy, seed, 'standard'));
        }
        for (let index = 0; index < QUICK_SEEDS_PER_COMBO; index += 1) {
          const seed = `Q-${difficulty[0]}${preset.id.slice(0, 3)}${strategy.slice(0, 3)}-${String(index + 1).padStart(2, '0')}`;
          runs.push(runOne(preset.id, difficulty, strategy, seed, 'quick'));
        }
      }
    }
  }

  const eventTriggerCounts: Record<string, number> = {};
  const chainStartCounts: Record<string, number> = {};
  const chainCompleteCounts: Record<string, number> = {};
  const achievementCounts: Record<string, number> = {};
  const errorSamples: string[] = [];
  for (const run of runs) {
    for (const id of run.triggeredEventIds) eventTriggerCounts[id] = (eventTriggerCounts[id] ?? 0) + 1;
    for (const id of run.chainStarted) chainStartCounts[id] = (chainStartCounts[id] ?? 0) + 1;
    for (const id of run.chainCompleted) chainCompleteCounts[id] = (chainCompleteCounts[id] ?? 0) + 1;
    for (const id of run.achievements) achievementCounts[id] = (achievementCounts[id] ?? 0) + 1;
    if (errorSamples.length < 20) errorSamples.push(...run.errorSamples);
  }

  const eventCoverage = ALL_EVENTS.map((event) => ({
    id: event.id,
    title: event.title,
    category: event.category,
    categoryLabel: EVENT_CATEGORY_LABELS[event.category],
    stage: event.minRank,
    runsTriggered: eventTriggerCounts[event.id] ?? 0,
    isChainNode: Boolean(event.chain),
    chainId: event.chain?.id,
  }));
  const triggeredUnique = eventCoverage.filter((e) => e.runsTriggered > 0).length;
  const chainStats = CHAIN_IDS.map((id) => ({
    id,
    label: CHAIN_LABELS[id],
    runsStarted: chainStartCounts[id] ?? 0,
    runsCompleted: chainCompleteCounts[id] ?? 0,
    completionRate: round((chainCompleteCounts[id] ?? 0) / runs.length, 4),
  }));

  const standardRuns = runs.filter((r) => r.timeMode === 'standard');
  const standardPerformance = standardRuns.filter((r) => r.strategy === 'performance' && r.difficulty === 'standard');
  const standardRandom = standardRuns.filter((r) => r.strategy === 'random' && r.difficulty === 'standard');
  const standardBalanced = standardRuns.filter((r) => r.strategy === 'balanced' && r.difficulty === 'standard');
  const ministerRuns = standardPerformance.filter((r) => r.endingTitle === '正部级退休').length;
  const ministerRate = standardPerformance.length ? ministerRuns / standardPerformance.length : 0;
  const highRankRandom = standardRandom.filter((r) => r.finalRank >= 7).length;
  const highRankBalanced = standardBalanced.filter((r) => r.finalRank >= 7).length;

  const report = {
    generatedAt: new Date().toISOString(),
    durationMs: Date.now() - start,
    config: {
      seedsPerStandardCombo: SEEDS_PER_COMBO,
      seedsPerQuickCombo: QUICK_SEEDS_PER_COMBO,
      strategies: STRATEGIES,
      difficulties: DIFFICULTY_LIST.map((d) => d.id),
      presets: PRESETS.map((p) => p.id),
      balance: BALANCE,
    },
    totals: groupSummary(runs),
    byDifficulty: Object.fromEntries(DIFFICULTY_LIST.map((d) => [d.id, groupSummary(runs.filter((r) => r.difficulty === d.id))])),
    byPreset: Object.fromEntries(PRESETS.map((p) => [p.id, groupSummary(runs.filter((r) => r.presetId === p.id))])),
    byStrategy: Object.fromEntries(STRATEGIES.map((s) => [s, groupSummary(runs.filter((r) => r.strategy === s))])),
    byTimeMode: Object.fromEntries((['standard', 'quick'] as TimeMode[]).map((m) => [m, groupSummary(runs.filter((r) => r.timeMode === m))])),
    calibration: {
      standardPerformanceRuns: standardPerformance.length,
      standardPerformanceMinisterRetirements: ministerRuns,
      standardPerformanceMinisterRetirementRate: round(ministerRate, 4),
      standardRandomHighRankRate: round(highRankRandom / Math.max(1, standardRandom.length), 4),
      standardBalancedHighRankRate: round(highRankBalanced / Math.max(1, standardBalanced.length), 4),
      note: '正部级退休率目标区间为 1%–5%（初始调参目标，非强制统计事实）；高层级结局在随机/均衡策略下应稀有。',
    },
    eventCoverage: {
      uniqueEventsTriggered: triggeredUnique,
      totalEvents: ALL_EVENTS.length,
      coverageRate: round(triggeredUnique / ALL_EVENTS.length, 4),
      byCategory: Object.fromEntries(
        (Object.keys(EVENT_CATEGORY_LABELS) as (keyof typeof EVENT_CATEGORY_LABELS)[]).map((category) => [
          category,
          {
            label: EVENT_CATEGORY_LABELS[category],
            uniqueTriggered: eventCoverage.filter((e) => e.category === category && e.runsTriggered > 0).length,
            total: ALL_EVENTS.filter((e) => e.category === category).length,
          },
        ]),
      ),
      events: eventCoverage,
      chains: chainStats,
    },
    achievements: {
      unlockedByRuns: Object.fromEntries(
        Object.entries(achievementCounts).sort((a, b) => b[1] - a[1]),
      ),
      uniqueAchievementsUnlocked: Object.keys(achievementCounts).length,
    },
    bugs: {
      ...Object.keys(runs[0]?.bugs ?? {}).reduce((acc, key) => {
        acc[key] = runs.reduce((sum, run) => sum + run.bugs[key as keyof typeof run.bugs], 0);
        return acc;
      }, {} as Record<string, number>),
      samples: [...new Set(errorSamples)].slice(0, 20),
    },
    sampleRuns: runs.slice(0, 12),
  };

  const outDir = path.join(process.cwd(), 'reports');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'simulation-report.json'), JSON.stringify(report, null, 2));
  const markdown = buildMarkdown(report);
  fs.writeFileSync(path.join(outDir, 'simulation-report.md'), markdown);
  console.log(markdown);
}

function pct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function buildMarkdown(report: any): string {
  const t = report.totals;
  const lines: string[] = [];
  lines.push('# 《仕途人生》自动仿真报告');
  lines.push('');
  lines.push(`生成时间：${report.generatedAt}`);
  lines.push(`运行耗时：${(report.durationMs / 1000).toFixed(1)} 秒`);
  lines.push('');
  lines.push('## 运行配置');
  lines.push('');
  lines.push(`- 总局数：${t.runs}`);
  lines.push(`- 标准模式组合种子数：${report.config.seedsPerStandardCombo}；快速模式组合种子数：${report.config.seedsPerQuickCombo}`);
  lines.push(`- 难度：${report.config.difficulties.join('、')}`);
  lines.push(`- 预设身份：${report.config.presets.join('、')}`);
  lines.push(`- 策略：${report.config.strategies.join('、')}`);
  lines.push('- 每局使用固定种子，由引擎真实结算；未修改任何单局终局结果。');
  lines.push('');
  lines.push('## 总览');
  lines.push('');
  lines.push(`- 平均任职年数：${t.avgYearsServed}；平均晋升次数：${t.avgPromotions}；平均终局年龄：${t.avgFinalAge}`);
  lines.push(`- 提前退出率：${pct(t.earlyExitRate)}（${t.earlyExits} / ${t.runs}）`);
  lines.push(`- 平均结局评分：职业 ${t.avgScores.career} / 公共价值 ${t.avgScores.publicValue} / 个人生活 ${t.avgScores.personalLife} / 健康与责任 ${t.avgScores.healthIntegrity} / 综合 ${t.avgScores.overall}`);
  lines.push(`- 平均每局结算事件数：${t.avgEventsResolved}；平均解锁成就：${t.avgAchievements}`);
  lines.push('');
  lines.push('### 结局分布');
  lines.push('');
  lines.push('| 结局 | 局数 | 占比 |');
  lines.push('|---|---:|---:|');
  for (const [title, count] of Object.entries(t.byEndingTitle).sort((a: any, b: any) => b[1] - a[1])) {
    lines.push(`| ${title} | ${count} | ${pct(Number(count) / t.runs)} |`);
  }
  lines.push('');
  lines.push('### 最终职级分布');
  lines.push('');
  lines.push('| 职级 | 局数 |');
  lines.push('|---|---:|');
  for (const [rank, count] of Object.entries(t.byFinalRank).sort((a: any, b: any) => Number(a[0]) - Number(b[0]))) {
    lines.push(`| ${rank} | ${count} |`);
  }
  lines.push('');
  lines.push('### 按难度');
  lines.push('');
  lines.push('| 难度 | 局数 | 平均晋升 | 提前退出率 | 正部级退休 | 平均综合分 |');
  lines.push('|---|---:|---:|---:|---:|---:|');
  for (const [id, data] of Object.entries(report.byDifficulty) as any) {
    const minister = data.byEndingTitle['正部级退休'] ?? 0;
    lines.push(`| ${id} | ${data.runs} | ${data.avgPromotions} | ${pct(data.earlyExitRate)} | ${minister} | ${data.avgScores.overall} |`);
  }
  lines.push('');
  lines.push('### 按策略');
  lines.push('');
  lines.push('| 策略 | 局数 | 平均晋升 | 提前退出率 | 平均年度分 | 最高年度分均值 | 最高适配度均值 | 平均职业 | 平均公共价值 | 平均个人生活 | 平均健康与责任 | 平均综合 |');
  lines.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const [id, data] of Object.entries(report.byStrategy) as any) {
    lines.push(`| ${id} | ${data.runs} | ${data.avgPromotions} | ${pct(data.earlyExitRate)} | ${data.avgAnnualScore} | ${data.avgMaxAnnualScore} | ${data.avgMaxFit} | ${data.avgScores.career} | ${data.avgScores.publicValue} | ${data.avgScores.personalLife} | ${data.avgScores.healthIntegrity} | ${data.avgScores.overall} |`);
  }
  lines.push('');
  lines.push('### 按预设身份');
  lines.push('');
  lines.push('| 身份 | 局数 | 平均晋升 | 提前退出率 | 平均综合分 |');
  lines.push('|---|---:|---:|---:|---:|');
  for (const [id, data] of Object.entries(report.byPreset) as any) {
    lines.push(`| ${id} | ${data.runs} | ${data.avgPromotions} | ${pct(data.earlyExitRate)} | ${data.avgScores.overall} |`);
  }
  lines.push('');
  lines.push('## 调参目标检查');
  lines.push('');
  const c = report.calibration;
  lines.push(`- 标准模式“绩效优先”策略：${c.standardPerformanceRuns} 局，正部级退休 ${c.standardPerformanceMinisterRetirements} 局，比率 ${pct(c.standardPerformanceMinisterRetirementRate)}。`);
  lines.push(`- 标准模式随机策略进入 7 级及以上的比率：${pct(c.standardRandomHighRankRate)}；均衡策略：${pct(c.standardBalancedHighRankRate)}。`);
  lines.push(`- 说明：${c.note}`);
  lines.push('');
  lines.push('## 事件覆盖与事件链');
  lines.push('');
  lines.push(`- 88 个注册事件中被触发过的数量：${report.eventCoverage.uniqueEventsTriggered} / ${report.eventCoverage.totalEvents}（${pct(report.eventCoverage.coverageRate)}）。`);
  lines.push('');
  lines.push('| 事件链 | 开始局数 | 完成局数 | 完成率 |');
  lines.push('|---|---:|---:|---:|');
  for (const chain of report.eventCoverage.chains) {
    lines.push(`| ${chain.label}（${chain.id}） | ${chain.runsStarted} | ${chain.runsCompleted} | ${pct(chain.completionRate)} |`);
  }
  lines.push('');
  lines.push('| 类别 | 已触发事件种类 / 总数 |');
  lines.push('|---|---:|');
  for (const [, data] of Object.entries(report.eventCoverage.byCategory) as any) {
    lines.push(`| ${data.label} | ${data.uniqueTriggered} / ${data.total} |`);
  }
  lines.push('');
  lines.push('## 异常检查');
  lines.push('');
  lines.push('| 项目 | 次数 |');
  lines.push('|---|---:|');
  for (const [key, value] of Object.entries(report.bugs)) {
    if (key === 'samples') continue;
    lines.push(`| ${key} | ${value} |`);
  }
  lines.push('');
  if (report.bugs.samples?.length) {
    lines.push('异常样例：');
    for (const sample of report.bugs.samples) lines.push(`- ${sample}`);
    lines.push('');
  }
  lines.push('## 说明与已知限制');
  lines.push('');
  lines.push('- 仿真脚本使用真实引擎与固定种子，不直接修改单局终局结果。');
  lines.push('- 随机策略的选项由独立机器人随机数决定，不复用游戏内随机状态；游戏内随机仍由种子复现。');
  lines.push('- 事件覆盖率为样本触发情况，不等同于理论可达性；部分高等级事件在低职级样本中不会出现。');
  lines.push('- 标准模式高等级结局的稀有性会随数值调参变化；本报告保留实际结果，便于后续比较。');
  lines.push('');
  return lines.join('\n');
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) main();
