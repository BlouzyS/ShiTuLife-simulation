import { BALANCE } from '@/data/balance';
import { RANK_NAMES } from '@/data/ranks';
import { REGIONS, governanceComposite } from '@/data/regions';
import { parseSavePayload, validateGameState } from '@/domain/validators';
import type { GameState, SaveEnvelope } from '@/domain/types';

const PREFIX = 'shitu:v1:';
const AUTO_KEY = `${PREFIX}auto`;
const SLOT_KEY = (slot: number) => `${PREFIX}slot:${slot}`;
const HISTORY_KEY = `${PREFIX}history`;
const SETTINGS_KEY = `${PREFIX}settings`;
export const MANUAL_SLOTS = 3;

export interface ArchivePoint {
  year: number;
  age: number;
  rank: number;
  score: number;
  performance: number;
  health: number;
  stress: number;
  governance: number;
}

export interface ArchivedRun {
  gameId: string;
  seed: string;
  name: string;
  presetId: string;
  difficulty: string;
  timeMode: string;
  endingTitle: string;
  endingReason: string;
  additionalEvaluations: string[];
  finalRank: number;
  finalRankName: string;
  finalPosition: string;
  finalRegionId: string;
  age: number;
  yearsServed: number;
  overallScore: number;
  scores: { career: number; publicValue: number; personalLife: number; healthIntegrity: number };
  achievements: string[];
  narrative: string;
  detail: string;
  archivedAt: string;
  history: ArchivePoint[];
}

export interface HistoryStore {
  version: 1;
  runs: ArchivedRun[];
  achievements: Record<string, string>;
  bestRank: number;
  seedsPlayed: string[];
}

export interface SettingsStore {
  version: 1;
  animations: boolean;
}

export interface StorageWriteResult {
  ok: boolean;
  error?: string;
}

export interface SaveLoadResult<T> {
  ok: boolean;
  value?: T;
  error?: string;
}

export interface SlotInfo {
  id: string;
  slot: number | 'auto';
  savedAt: string;
  name: string;
  year: number;
  age: number;
  rank: number;
  rankName: string;
  phase: string;
  endingTitle?: string;
  valid: boolean;
  error?: string;
}

export interface SlotListResult {
  slots: SlotInfo[];
  errors: string[];
}

let storageOverride: Storage | null = null;

/** 仅供单元测试注入内存 Storage；正常浏览器中始终使用 localStorage。 */
export function setStorageForTests(storage: Storage | null): void {
  storageOverride = storage;
}

function getStorage(): Storage | null {
  if (storageOverride) return storageOverride;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function friendlyStorageError(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'QuotaExceededError' || error.code === 22) {
      return '浏览器本地存储空间不足，请清理旧存档或导出备份后重试。';
    }
    if (error.name === 'SecurityError') return '浏览器禁止了本地存储，请检查隐私或站点设置。';
  }
  return '本地存储写入失败，请检查浏览器设置或稍后重试。';
}

function safeGet(key: string): string | null {
  try {
    return getStorage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): StorageWriteResult {
  const store = getStorage();
  if (!store) return { ok: false, error: '当前环境不可用本地存储，无法保存。' };
  try {
    store.setItem(key, value);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: friendlyStorageError(error) };
  }
}

function safeRemove(key: string): void {
  try {
    getStorage()?.removeItem(key);
  } catch {
    // 忽略删除失败；调用方会继续以内存状态运行。
  }
}

function makeEnvelope(state: GameState, label?: string): SaveEnvelope {
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    label,
    state,
  };
}

export function saveAuto(state: GameState): StorageWriteResult {
  return safeSet(AUTO_KEY, JSON.stringify(makeEnvelope(state, '自动存档')));
}

export function loadAuto(): SaveLoadResult<GameState> {
  const raw = safeGet(AUTO_KEY);
  if (!raw) return { ok: false, error: '没有可继续的自动存档。' };
  return parseSaveText(raw);
}

export function hasAutoSave(): boolean {
  return safeGet(AUTO_KEY) !== null;
}

export function saveSlot(slot: number, state: GameState, label?: string): StorageWriteResult {
  if (!Number.isInteger(slot) || slot < 0 || slot >= MANUAL_SLOTS) {
    return { ok: false, error: '手动存档位无效。' };
  }
  return safeSet(SLOT_KEY(slot), JSON.stringify(makeEnvelope(state, label ?? `手动存档 ${slot + 1}`)));
}

export function loadSlot(slot: number): SaveLoadResult<GameState> {
  if (!Number.isInteger(slot) || slot < 0 || slot >= MANUAL_SLOTS) {
    return { ok: false, error: '手动存档位无效。' };
  }
  const raw = safeGet(SLOT_KEY(slot));
  if (!raw) return { ok: false, error: '该存档位为空。' };
  return parseSaveText(raw);
}

export function deleteSlot(slot: number): void {
  if (!Number.isInteger(slot) || slot < 0 || slot >= MANUAL_SLOTS) return;
  safeRemove(SLOT_KEY(slot));
}

export function deleteAutoSave(): void {
  safeRemove(AUTO_KEY);
}

export function exportSave(state: GameState): string {
  return JSON.stringify(makeEnvelope(state, '导出存档'), null, 2);
}

export function parseSaveText(text: string): SaveLoadResult<GameState> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: '无法解析存档文件：不是有效的 JSON。' };
  }
  const parsed = parseSavePayload(raw);
  if (!parsed.ok || !parsed.state) {
    return { ok: false, error: parsed.errors.slice(0, 3).join(' ') || '存档校验失败。' };
  }
  return { ok: true, value: parsed.state };
}

function slotInfo(slot: number | 'auto', raw: string | null): SlotInfo | null {
  if (!raw) return null;
  const id = slot === 'auto' ? 'auto' : `slot-${slot}`;
  try {
    const parsed = parseSavePayload(JSON.parse(raw));
    if (!parsed.ok || !parsed.state) {
      return {
        id,
        slot,
        savedAt: '',
        name: '（损坏的存档）',
        year: 0,
        age: 0,
        rank: 0,
        rankName: '—',
        phase: '',
        valid: false,
        error: parsed.errors[0] ?? '存档校验失败。',
      };
    }
    const state = parsed.state;
    return {
      id,
      slot,
      savedAt: parsed.savedAt ?? '',
      name: state.profile.name,
      year: state.year,
      age: state.age,
      rank: state.rank,
      rankName: RANK_NAMES[state.rank],
      phase: state.phase,
      endingTitle: state.ending?.primaryTitle,
      valid: true,
    };
  } catch {
    return {
      id,
      slot,
      savedAt: '',
      name: '（损坏的存档）',
      year: 0,
      age: 0,
      rank: 0,
      rankName: '—',
      phase: '',
      valid: false,
      error: '存档内容不是有效的 JSON。',
    };
  }
}

export function listSlots(): SlotListResult {
  const slots: SlotInfo[] = [];
  const errors: string[] = [];
  const auto = slotInfo('auto', safeGet(AUTO_KEY));
  if (auto) {
    slots.push(auto);
    if (!auto.valid) errors.push(auto.error ?? '自动存档损坏。');
  }
  for (let i = 0; i < MANUAL_SLOTS; i += 1) {
    const info = slotInfo(i, safeGet(SLOT_KEY(i)));
    if (info) {
      slots.push(info);
      if (!info.valid) errors.push(info.error ?? `手动存档 ${i + 1} 损坏。`);
    }
  }
  return { slots, errors };
}

export function defaultHistory(): HistoryStore {
  return { version: 1, runs: [], achievements: {}, bestRank: 0, seedsPlayed: [] };
}

function isHistoryStore(value: unknown): value is HistoryStore {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<HistoryStore>;
  return v.version === 1 && Array.isArray(v.runs) && typeof v.achievements === 'object' && Array.isArray(v.seedsPlayed);
}

export function loadHistory(): HistoryStore {
  const raw = safeGet(HISTORY_KEY);
  if (!raw) return defaultHistory();
  try {
    const parsed = JSON.parse(raw);
    if (isHistoryStore(parsed)) {
      return {
        ...defaultHistory(),
        ...parsed,
        runs: parsed.runs.filter((r) => r && typeof r.gameId === 'string').slice(0, BALANCE.historyMax),
      };
    }
  } catch {
    // 损坏时返回空历史，不覆盖原始数据以外的内容。
  }
  return defaultHistory();
}

function writeHistory(store: HistoryStore): StorageWriteResult {
  const trimmed: HistoryStore = {
    ...store,
    runs: [...store.runs].slice(0, BALANCE.historyMax),
    seedsPlayed: [...new Set(store.seedsPlayed)].slice(-80),
  };
  return safeSet(HISTORY_KEY, JSON.stringify(trimmed));
}

export function recordAchievements(state: GameState): StorageWriteResult {
  const store = loadHistory();
  let changed = false;
  const now = new Date().toISOString();
  for (const id of state.achievements) {
    if (!store.achievements[id]) {
      store.achievements[id] = now;
      changed = true;
    }
  }
  if (!store.seedsPlayed.includes(state.seed)) {
    store.seedsPlayed.push(state.seed);
    changed = true;
  }
  const bestRank = Math.max(store.bestRank, state.ending?.finalRank ?? state.rank);
  if (bestRank !== store.bestRank) {
    store.bestRank = bestRank;
    changed = true;
  }
  if (!changed) return { ok: true };
  return writeHistory(store);
}

export function archiveRun(state: GameState): StorageWriteResult {
  const ending = state.ending;
  if (!ending) return { ok: false, error: '当前没有可归档的结局。' };
  const store = loadHistory();
  const now = new Date().toISOString();
  for (const id of state.achievements) {
    if (!store.achievements[id]) store.achievements[id] = now;
  }
  if (!store.seedsPlayed.includes(state.seed)) store.seedsPlayed.push(state.seed);
  store.bestRank = Math.max(store.bestRank, ending.finalRank);

  const points: ArchivePoint[] = state.history.map((record) => ({
    year: record.year,
    age: record.ageAfter,
    rank: record.rankAfter,
    score: record.score,
    performance: Math.round(record.performance),
    health: Math.round(record.health),
    stress: Math.round(record.stress),
    governance: Math.round(governanceComposite(record.governanceAfter)),
  }));
  if (!points.some((p) => p.year === state.year)) {
    points.push({
      year: state.year,
      age: state.age,
      rank: state.rank,
      score: state.annualReview?.score ?? points[points.length - 1]?.score ?? 0,
      performance: Math.round(state.metrics.performance),
      health: Math.round(state.personal.health),
      stress: Math.round(state.personal.stress),
      governance: Math.round(governanceComposite(state.governance)),
    });
  }
  const run: ArchivedRun = {
    gameId: state.gameId,
    seed: state.seed,
    name: state.profile.name,
    presetId: state.setup.presetId,
    difficulty: state.setup.difficulty,
    timeMode: state.setup.timeMode,
    endingTitle: ending.primaryTitle,
    endingReason: ending.reason,
    additionalEvaluations: ending.additionalEvaluations,
    finalRank: ending.finalRank,
    finalRankName: ending.finalRankName,
    finalPosition: ending.finalPosition,
    finalRegionId: ending.finalRegionId,
    age: ending.age,
    yearsServed: ending.yearsServed,
    overallScore: ending.overallScore,
    scores: {
      career: ending.scores.career,
      publicValue: ending.scores.publicValue,
      personalLife: ending.scores.personalLife,
      healthIntegrity: ending.scores.healthIntegrity,
    },
    achievements: [...state.achievements],
    narrative: ending.narrative,
    detail: ending.detail,
    archivedAt: now,
    history: points,
  };
  const existingIndex = store.runs.findIndex((r) => r.gameId === run.gameId);
  if (existingIndex >= 0) {
    // 同一局重复归档时保留首次归档时间，保证幂等。
    run.archivedAt = store.runs[existingIndex].archivedAt;
    store.runs[existingIndex] = run;
  } else {
    store.runs.unshift(run);
  }
  store.runs = store.runs.slice(0, BALANCE.historyMax);
  return writeHistory(store);
}

export function clearHistory(): void {
  safeRemove(HISTORY_KEY);
}

export function defaultSettings(): SettingsStore {
  return { version: 1, animations: true };
}

export function loadSettings(): SettingsStore {
  const raw = safeGet(SETTINGS_KEY);
  if (!raw) return defaultSettings();
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.version === 1 && typeof parsed.animations === 'boolean') {
      return { version: 1, animations: parsed.animations };
    }
  } catch {
    // 使用默认设置。
  }
  return defaultSettings();
}

export function saveSettings(settings: SettingsStore): StorageWriteResult {
  return safeSet(SETTINGS_KEY, JSON.stringify({ version: 1, animations: Boolean(settings.animations) }));
}

export function formatSavedAt(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function regionLabel(regionId: string): string {
  return REGIONS[regionId]?.name ?? '未知地区';
}

/** 清除本游戏自己的全部本地数据（不影响其他站点或应用的数据）。 */
export function clearAllGameStorage(): void {
  safeRemove(AUTO_KEY);
  for (let i = 0; i < MANUAL_SLOTS; i += 1) safeRemove(SLOT_KEY(i));
  safeRemove(HISTORY_KEY);
  safeRemove(SETTINGS_KEY);
}

export function validateLoadedState(state: unknown): boolean {
  return validateGameState(state).length === 0;
}
