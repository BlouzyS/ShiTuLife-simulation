import { PRESETS, setupFromPreset } from '../src/data/backgrounds';
import { FOCUS_ORDER } from '../src/data/focuses';
import { applyGameAction } from '../src/domain/engine';
import { getCurrentEvent, getEnabledChoices } from '../src/domain/events';
import { createInitialState } from '../src/domain/initialState';
import type {
  Difficulty,
  EventChoice,
  FocusId,
  GameAction,
  GameState,
  PaceId,
  SetupOptions,
  TimeMode,
} from '../src/domain/types';

export function makeSetup(overrides: Partial<SetupOptions> = {}): SetupOptions {
  return setupFromPreset(PRESETS[0], {
    name: '测试员',
    seed: 'TEST-SEED-001',
    difficulty: 'standard',
    timeMode: 'standard',
    ...overrides,
  });
}

export function makeState(overrides: Partial<SetupOptions> = {}, mutate?: (state: GameState) => GameState): GameState {
  const created = createInitialState(makeSetup(overrides), { gameId: `test-${overrides.seed ?? 'seed'}` });
  if (!created.ok || !created.state) throw new Error(created.errors.join('；'));
  return mutate ? mutate(created.state) : created.state;
}

export function act(state: GameState, action: GameAction): GameState {
  const result = applyGameAction(state, action);
  if (!result.ok || !result.state) throw new Error(result.error ?? '操作失败');
  return result.state;
}

export function choiceIsSafe(choice: EventChoice): boolean {
  if (choice.ending || choice.riskRecord) return false;
  if (choice.outcomes?.some((outcome) => outcome.ending || outcome.riskRecord)) return false;
  return true;
}

export function pickChoice(state: GameState, mode: 'first' | 'safe' | 'random-ish' = 'first'): EventChoice {
  const event = getCurrentEvent(state);
  if (!event) throw new Error(`事件不存在：${state.currentEventId}`);
  const choices = getEnabledChoices(state, event);
  if (choices.length === 0) throw new Error(`事件没有可选项：${event.id}`);
  if (event.id === '__review__') {
    return choices.find((choice) => choice.id === 'remedy') ?? choices.find((choice) => choice.id === 'cooperate') ?? choices[0];
  }
  if (mode === 'safe') {
    const safe = choices.filter(choiceIsSafe);
    return safe[0] ?? choices[0];
  }
  if (mode === 'random-ish') {
    const index = (state.year + state.decisionLog.length + choices.length) % choices.length;
    return choices[index];
  }
  return choices[0];
}

export function pickFocus(state: GameState): FocusId {
  return FOCUS_ORDER[(state.year - 1) % FOCUS_ORDER.length] ?? 'economy';
}

export function pickPace(state: GameState): PaceId {
  if (state.personal.stress > 72 || state.personal.health < 40) return 'recovery';
  if (state.personal.stress < 55 && state.personal.health > 65 && state.year % 3 === 0) return 'sprint';
  return 'balanced';
}

export interface PlayOptions {
  maxYears?: number;
  choiceMode?: 'first' | 'safe' | 'random-ish';
  stopAtYearStartOf?: number;
  onYear?: (state: GameState) => void;
  onState?: (state: GameState) => void;
}

/** 用确定性机器人推进游戏；仅用于测试与复现验证。 */
export function play(stateInput: GameState, options: PlayOptions = {}): GameState {
  const maxYears = options.maxYears ?? 80;
  let state = stateInput;
  let guard = 0;
  while (state.phase !== 'ENDING' && guard < 20000) {
    guard += 1;
    if (options.onState) options.onState(state);
    if (state.phase === 'YEAR_START') {
      if (options.stopAtYearStartOf !== undefined && state.year >= options.stopAtYearStartOf) break;
      if (state.year > maxYears) break;
      state = act(state, { type: 'START_YEAR', focus: pickFocus(state), pace: pickPace(state) });
    } else if (state.phase === 'EVENT_PENDING') {
      const choice = pickChoice(state, options.choiceMode ?? 'first');
      state = act(state, { type: 'CHOOSE_OPTION', choiceId: choice.id });
    } else if (state.phase === 'EVENT_RESOLVED') {
      state = act(state, { type: 'CONTINUE' });
    } else if (state.phase === 'ANNUAL_REVIEW') {
      if (options.onYear) options.onYear(state);
      if (state.ending) {
        state = act(state, { type: 'VIEW_ENDING' });
      } else {
        state = act(state, { type: 'NEXT_YEAR' });
      }
    }
  }
  return state;
}

export function advanceToEvent(stateInput: GameState, focus: FocusId = 'economy', pace: PaceId = 'balanced'): GameState {
  let state = stateInput;
  if (state.phase === 'YEAR_START') state = act(state, { type: 'START_YEAR', focus, pace });
  return state;
}

export function stateWithHighPerformance(state: GameState): GameState {
  return {
    ...state,
    age: 30,
    metrics: { ...state.metrics, performance: 95, orgTrust: 92, publicReputation: 90, collaboration: 85, integrity: 95, experience: 70 },
    abilities: { professional: 85, execution: 85, coordination: 85, judgment: 85, learning: 85, massWork: 85 },
    personal: { ...state.personal, health: 80, stress: 40, family: 70, finance: 65, risk: 0 },
  };
}

export function firstEventChoice(state: GameState): GameState {
  const choice = pickChoice(state, 'first');
  return act(state, { type: 'CHOOSE_OPTION', choiceId: choice.id });
}
