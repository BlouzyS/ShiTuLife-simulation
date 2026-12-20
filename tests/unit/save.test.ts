import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createInitialState } from '../../src/domain/initialState';
import { parseSavePayload, validateGameState } from '../../src/domain/validators';
import type { GameState, SaveEnvelope } from '../../src/domain/types';
import {
  archiveRun,
  clearAllGameStorage,
  exportSave,
  listSlots,
  loadAuto,
  loadHistory,
  loadSlot,
  parseSaveText,
  recordAchievements,
  saveAuto,
  saveSlot,
  setStorageForTests,
} from '../../src/services/storage';
import { act, makeSetup, makeState, play, stateWithHighPerformance } from '../helpers';

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length(): number {
    return this.data.size;
  }
  clear(): void {
    this.data.clear();
  }
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
  setItem(key: string, value: string): void {
    this.data.set(key, String(value));
  }
}

let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  setStorageForTests(storage);
});

afterEach(() => {
  setStorageForTests(null);
});

function finishedState(): GameState {
  const state = makeState({ seed: 'ARCHIVE-01', timeMode: 'quick' });
  const final = play(state, { choiceMode: 'safe' });
  expect(final.ending).toBeTruthy();
  return final;
}

describe('存档读写与导入校验', () => {
  it('手动存档可以保存并准确载入完整状态', () => {
    const state = makeState({ seed: 'SAVE-ROUNDTRIP-01' });
    const started = act(state, { type: 'START_YEAR', focus: 'economy', pace: 'balanced' });
    const result = saveSlot(1, started);
    expect(result.ok).toBe(true);
    const loaded = loadSlot(1);
    expect(loaded.ok).toBe(true);
    expect(loaded.value).toEqual(started);
    expect(validateGameState(loaded.value)).toEqual([]);
  });

  it('自动存档可以保存、列出并从首页继续', () => {
    const state = makeState({ seed: 'AUTO-ROUNDTRIP-01' });
    const started = act(state, { type: 'START_YEAR', focus: 'publicservice', pace: 'balanced' });
    expect(saveAuto(started).ok).toBe(true);
    const loaded = loadAuto();
    expect(loaded.ok).toBe(true);
    expect(loaded.value).toEqual(started);
    const slots = listSlots();
    const auto = slots.slots.find((slot) => slot.slot === 'auto');
    expect(auto?.valid).toBe(true);
    expect(auto?.name).toBe('测试员');
    expect(auto?.phase).toBe('EVENT_PENDING');
    expect(auto?.year).toBe(1);
  });

  it('事件阶段与年度考核阶段的状态都能通过存档校验', () => {
    let state = makeState({ seed: 'SAVE-PHASES-01', timeMode: 'quick' });
    state = act(state, { type: 'START_YEAR', focus: 'economy', pace: 'balanced' });
    expect(validateGameState(state)).toEqual([]);
    saveSlot(0, state);
    expect(loadSlot(0).ok).toBe(true);
    const choiceId = state.currentEventId ? state.currentEventId : '';
    expect(choiceId).toBeTruthy();
    const choice = state.currentEventId === '__review__' ? 'cooperate' : 'a';
    const resolved = act(state, { type: 'CHOOSE_OPTION', choiceId: choice });
    expect(validateGameState(resolved)).toEqual([]);
    saveSlot(1, resolved);
    expect(loadSlot(1).value).toEqual(resolved);
  });

  it('无效 JSON、过期版本与字段缺失都会被拒绝', () => {
    expect(parseSaveText('{not json').ok).toBe(false);
    const state = makeState({ seed: 'SAVE-INVALID-01' });
    const envelope: SaveEnvelope = { version: 1, savedAt: new Date().toISOString(), state };
    expect(parseSaveText(JSON.stringify({ ...envelope, version: 2 })).ok).toBe(false);
    expect(parseSaveText(JSON.stringify({ version: 1, state: { ...state, abilities: undefined } })).ok).toBe(false);
    expect(parseSaveText(JSON.stringify({ version: 1, state: { ...state, metrics: { ...state.metrics, performance: Number.NaN } } })).ok).toBe(false);
    expect(parseSaveText(JSON.stringify({ version: 1, state: { ...state, currentEventId: 'unknown_event' } })).ok).toBe(false);
    expect(parseSaveText(JSON.stringify({ version: 1, state: { ...state, phase: 'EVENT_PENDING' } })).ok).toBe(false);
    expect(parseSavePayload({ version: 1, state }).ok).toBe(true);
    expect(parseSavePayload(state).ok).toBe(true);
  });

  it('错误导入不会破坏已有有效存档', () => {
    const state = makeState({ seed: 'SAVE-PROTECT-01' });
    expect(saveSlot(2, state).ok).toBe(true);
    const bad = parseSaveText('{"version":99,"state":{}}');
    expect(bad.ok).toBe(false);
    const loaded = loadSlot(2);
    expect(loaded.ok).toBe(true);
    expect(loaded.value).toEqual(state);
  });

  it('导出内容可重新导入，且不会包含非游戏字段', () => {
    const state = makeState({ seed: 'SAVE-EXPORT-01' });
    const text = exportSave(state);
    const parsed = JSON.parse(text);
    expect(parsed.version).toBe(1);
    expect(parsed.state.gameId).toBe(state.gameId);
    expect(parsed.state.seed).toBe(state.seed);
    const imported = parseSaveText(text);
    expect(imported.ok).toBe(true);
    expect(imported.value).toEqual(state);
  });

  it('存档版本与未知事件 ID 会被明确报错', () => {
    const state = makeState({ seed: 'SAVE-ERROR-01' });
    const errors = validateGameState({ ...state, pendingEvents: ['not_a_real_event'] });
    expect(errors.join(' ')).toContain('pendingEvents');
    const versionError = parseSavePayload({ version: 2, state });
    expect(versionError.ok).toBe(false);
    expect(versionError.errors.join(' ')).toContain('版本');
  });
});

describe('保存后继续与随机复现', () => {
  it('中途保存并载入后，与未中断运行得到相同终局', () => {
    const setup = makeSetup({ seed: 'CONTINUITY-01', timeMode: 'quick' });
    const created = createInitialState(setup, { gameId: 'continuity-a' });
    expect(created.ok).toBe(true);
    const partial = play(created.state!, { stopAtYearStartOf: 4 });
    expect(partial.phase).toBe('YEAR_START');
    expect(saveSlot(0, partial).ok).toBe(true);
    const loaded = loadSlot(0);
    expect(loaded.ok).toBe(true);
    const loadedState: GameState = { ...loaded.value!, gameId: 'continuity-a' };
    const uninterrupted = play(partial);
    const resumed = play(loadedState);
    expect(resumed.ending?.primaryTitle).toBe(uninterrupted.ending?.primaryTitle);
    expect(resumed.ending?.yearsServed).toBe(uninterrupted.ending?.yearsServed);
    expect(resumed.ending?.scores).toEqual(uninterrupted.ending?.scores);
    expect(resumed.history.map((r) => [r.year, r.score, r.rankAfter])).toEqual(uninterrupted.history.map((r) => [r.year, r.score, r.rankAfter]));
    expect(resumed.decisionLog.map((d) => [d.year, d.eventId, d.choiceId])).toEqual(uninterrupted.decisionLog.map((d) => [d.year, d.eventId, d.choiceId]));
  });

  it('在事件待决阶段保存并载入后继续，结果一致', () => {
    const state = makeState({ seed: 'CONTINUITY-EVENT-01', timeMode: 'quick' });
    const started = act(state, { type: 'START_YEAR', focus: 'economy', pace: 'balanced' });
    expect(saveSlot(1, started).ok).toBe(true);
    const loaded = loadSlot(1);
    expect(loaded.ok).toBe(true);
    const event = started.currentEventId;
    expect(event).toBeTruthy();
    const fromLoaded = act(loaded.value!, { type: 'CHOOSE_OPTION', choiceId: loaded.value!.currentEventId === '__review__' ? 'cooperate' : 'a' });
    const fromOriginal = act(started, { type: 'CHOOSE_OPTION', choiceId: started.currentEventId === '__review__' ? 'cooperate' : 'a' });
    expect(fromLoaded.currentResolution?.appliedEffects).toEqual(fromOriginal.currentResolution?.appliedEffects);
    expect(fromLoaded.triggeredEvents).toEqual(fromOriginal.triggeredEvents);
    expect(fromLoaded.pendingEvents).toEqual(fromOriginal.pendingEvents);
  });
});

describe('跨局历史、成就与存储边界', () => {
  it('结局归档会保留摘要与成就，同一局不会重复追加', () => {
    const final = finishedState();
    expect(archiveRun(final).ok).toBe(true);
    const first = loadHistory();
    expect(first.runs).toHaveLength(1);
    expect(first.runs[0].gameId).toBe(final.gameId);
    expect(first.runs[0].endingTitle).toBe(final.ending?.primaryTitle);
    expect(first.runs[0].history.length).toBeGreaterThan(0);
    expect(first.achievements).toEqual(expect.objectContaining(Object.fromEntries(final.achievements.map((id) => [id, expect.any(String)]))));
    expect(archiveRun(final).ok).toBe(true);
    const second = loadHistory();
    expect(second.runs).toHaveLength(1);
    expect(second.runs[0].archivedAt).toBe(first.runs[0].archivedAt);
    expect(second.bestRank).toBe(Math.max(first.bestRank, final.ending!.finalRank));
  });

  it('解锁成就跨局保留，且不会因重开游戏被覆盖', () => {
    const first = finishedState();
    archiveRun(first);
    const before = loadHistory();
    const unlockedBefore = Object.keys(before.achievements).length;
    const newState = makeState({ seed: 'NEW-GAME-AFTER-ARCHIVE-01' });
    recordAchievements(newState);
    const after = loadHistory();
    expect(Object.keys(after.achievements).length).toBeGreaterThanOrEqual(unlockedBefore);
    expect(after.runs.some((run) => run.gameId === first.gameId)).toBe(true);
  });

  it('清除本地游戏数据只影响本游戏存储键', () => {
    storage.setItem('other-app-key', 'keep-me');
    saveAuto(makeState({ seed: 'CLEAR-01' }));
    saveSlot(0, makeState({ seed: 'CLEAR-02' }));
    expect(loadHistory()).toBeTruthy();
    clearAllGameStorage();
    expect(storage.getItem('other-app-key')).toBe('keep-me');
    expect(listSlots().slots).toHaveLength(0);
    expect(loadHistory().runs).toHaveLength(0);
  });

  it('载入状态前后不会修改原始存档对象', () => {
    const state = stateWithHighPerformance(makeState({ seed: 'IMMUTABLE-01' }));
    const snapshot = JSON.stringify(state);
    saveSlot(0, state);
    const loaded = loadSlot(0);
    expect(loaded.ok).toBe(true);
    expect(JSON.stringify(state)).toBe(snapshot);
    expect(JSON.stringify(loaded.value)).toBe(snapshot);
  });
});
