import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, ACHIEVEMENT_MAP } from '../../src/data/achievements';
import { PRESETS } from '../../src/data/backgrounds';
import { ALL_EVENTS, CHAIN_IDS, CHAIN_NODE_IDS, EVENT_CATEGORY_MINIMUMS, EVENT_MAP } from '../../src/data/events';
import { validateContent } from '../../src/domain/validators';

describe('内容数据校验', () => {
  it('事件总数、分类数量、事件链与成就数量满足需求', () => {
    const result = validateContent();
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.stats.eventCount).toBeGreaterThanOrEqual(80);
    expect(result.stats.chainCount).toBeGreaterThanOrEqual(8);
    expect(result.stats.achievements).toBeGreaterThanOrEqual(16);
    expect(result.stats.presets).toBeGreaterThanOrEqual(5);
    for (const [category, minimum] of Object.entries(EVENT_CATEGORY_MINIMUMS)) {
      expect(result.stats.categoryCounts[category]).toBeGreaterThanOrEqual(minimum);
    }
  });

  it('每个事件有 2–4 个差异化选项且至少一个无条件可选项', () => {
    for (const event of ALL_EVENTS) {
      expect(event.choices.length, event.id).toBeGreaterThanOrEqual(2);
      expect(event.choices.length, event.id).toBeLessThanOrEqual(4);
      const ids = new Set(event.choices.map((choice) => choice.id));
      expect(ids.size, event.id).toBe(event.choices.length);
      expect(event.choices.some((choice) => !choice.conditions || choice.conditions.length === 0), event.id).toBe(true);
      for (const choice of event.choices) {
        expect(choice.text.length, `${event.id}/${choice.id}`).toBeGreaterThan(4);
        expect(choice.resultText.length, `${event.id}/${choice.id}`).toBeGreaterThan(8);
      }
    }
  });

  it('所有事件 ID 唯一且引用的事件存在', () => {
    const ids = new Set<string>();
    for (const event of ALL_EVENTS) {
      expect(ids.has(event.id), event.id).toBe(false);
      ids.add(event.id);
      for (const choice of event.choices) {
        if (choice.nextEventId) expect(EVENT_MAP[choice.nextEventId], `${event.id} -> ${choice.nextEventId}`).toBeTruthy();
        if (event.chain?.nextEventId) expect(EVENT_MAP[event.chain.nextEventId], `${event.id} chain -> ${event.chain.nextEventId}`).toBeTruthy();
      }
    }
    expect(ids.size).toBe(ALL_EVENTS.length);
  });

  it('8 条事件链每条有 2–4 个节点且阶段连续', () => {
    expect(CHAIN_IDS.length).toBe(8);
    for (const chainId of CHAIN_IDS) {
      const nodes = CHAIN_NODE_IDS[chainId] ?? [];
      expect(nodes.length, chainId).toBeGreaterThanOrEqual(2);
      expect(nodes.length, chainId).toBeLessThanOrEqual(4);
      nodes.forEach((id, index) => {
        const chain = EVENT_MAP[id]?.chain;
        expect(chain?.id).toBe(chainId);
        expect(chain?.stage).toBe(index + 1);
        expect(chain?.total).toBe(nodes.length);
        if (index < nodes.length - 1) {
          expect(chain?.nextEventId).toBe(nodes[index + 1]);
        } else {
          expect(chain?.nextEventId).toBeUndefined();
        }
      });
    }
  });

  it('事件覆盖四个职级阶段并至少包含一些 4 选项与随机结果事件', () => {
    const top = ALL_EVENTS.filter((event) => event.minRank >= 7);
    const middle = ALL_EVENTS.filter((event) => event.minRank >= 3 && event.minRank <= 4);
    const senior = ALL_EVENTS.filter((event) => event.minRank >= 5 && event.minRank <= 6);
    const early = ALL_EVENTS.filter((event) => event.minRank <= 2);
    expect(top.length).toBeGreaterThan(0);
    expect(middle.length).toBeGreaterThan(0);
    expect(senior.length).toBeGreaterThan(0);
    expect(early.length).toBeGreaterThan(0);
    expect(ALL_EVENTS.filter((event) => event.choices.length === 4).length).toBeGreaterThan(5);
    expect(ALL_EVENTS.filter((event) => event.choices.some((choice) => choice.outcomes?.length)).length).toBeGreaterThan(3);
    expect(ALL_EVENTS.filter((event) => event.choices.some((choice) => choice.delayedEffects?.length)).length).toBeGreaterThan(0);
  });

  it('18 项成就均有唯一 ID 和可读说明', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(16);
    const ids = new Set<string>();
    for (const achievement of ACHIEVEMENTS) {
      expect(ids.has(achievement.id)).toBe(false);
      ids.add(achievement.id);
      expect(ACHIEVEMENT_MAP[achievement.id]).toBeTruthy();
      expect(achievement.name.length).toBeGreaterThan(1);
      expect(achievement.description.length).toBeGreaterThan(5);
    }
  });

  it('五类预设身份都使用 60 点额外能力点预算', () => {
    expect(PRESETS.length).toBe(5);
    for (const preset of PRESETS) {
      const total = Object.values(preset.points).reduce((sum, value) => sum + value, 0);
      expect(total, preset.name).toBe(60);
      for (const value of Object.values(preset.points)) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(20);
      }
      expect(preset.domainOptions.length).toBeGreaterThan(0);
    }
  });
});
