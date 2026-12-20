/**
 * 可复现随机系统：字符串种子经 xmur3 哈希后作为 mulberry32 状态。
 * 仅用于游戏内容复现，不涉及密码学用途。
 */

export function hashSeed(seed: string): number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i += 1) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}

/** 输入当前状态，返回随机数与下一个状态。纯函数，便于存档与重放。 */
export function nextRandom(state: number): { value: number; state: number } {
  const nextState = (state + 0x6d2b79f5) >>> 0;
  let t = nextState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, state: nextState };
}

export interface Rng {
  next(): number;
  getState(): number;
  int(min: number, maxInclusive: number): number;
  pick<T>(items: T[]): T;
}

export function createRng(seedOrState: string | number): Rng {
  let state = typeof seedOrState === 'string' ? hashSeed(seedOrState) : seedOrState >>> 0;
  return {
    next() {
      const r = nextRandom(state);
      state = r.state;
      return r.value;
    },
    getState() {
      return state;
    },
    int(min: number, maxInclusive: number) {
      if (maxInclusive <= min) return min;
      const r = nextRandom(state);
      state = r.state;
      return min + Math.floor(r.value * (maxInclusive - min + 1));
    },
    pick<T>(items: T[]): T {
      if (items.length === 0) throw new Error('无法从空列表中随机选择');
      return items[this.int(0, items.length - 1)];
    },
  };
}

/** 按权重选择一个下标，使用一次随机数。权重必须为非负数且总和大于 0。 */
export function weightedIndex(weights: number[], randomValue: number): number {
  if (weights.length === 0) return -1;
  const total = weights.reduce((sum, w) => sum + (Number.isFinite(w) && w > 0 ? w : 0), 0);
  if (total <= 0) return 0;
  const target = Math.min(0.999999999, Math.max(0, randomValue)) * total;
  let acc = 0;
  for (let i = 0; i < weights.length; i += 1) {
    const w = Number.isFinite(weights[i]) && weights[i] > 0 ? weights[i] : 0;
    acc += w;
    if (target < acc) return i;
  }
  return weights.length - 1;
}

/** 使用带状态的 rng 选择，方便模拟脚本。 */
export function pickWeighted<T>(items: T[], weightOf: (item: T) => number, rng: Rng): T | undefined {
  if (items.length === 0) return undefined;
  const idx = weightedIndex(items.map(weightOf), rng.next());
  return items[idx];
}
