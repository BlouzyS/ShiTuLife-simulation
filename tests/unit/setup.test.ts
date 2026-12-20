import { describe, expect, it } from 'vitest';
import { PRESETS, setupFromPreset } from '../../src/data/backgrounds';
import { DIFFICULTY_LIST } from '../../src/data/difficulty';
import { createInitialState } from '../../src/domain/initialState';
import { validateGameState } from '../../src/domain/validators';
import type { GameState, SetupOptions } from '../../src/domain/types';
import { play } from '../helpers';

describe('多身份、多难度与时间模式可达性', () => {
  it('五类预设身份 × 三种难度 × 两种时间模式都能合法推进到结局', () => {
    for (const preset of PRESETS) {
      for (const difficulty of DIFFICULTY_LIST) {
        for (const timeMode of ['standard', 'quick'] as const) {
          const setup: SetupOptions = setupFromPreset(preset, {
            name: '可达性测试',
            seed: `ACCESS-${preset.id}-${difficulty.id}-${timeMode}`,
            difficulty: difficulty.id,
            timeMode,
          });
          const created = createInitialState(setup);
          expect(created.ok, `${preset.id}/${difficulty.id}/${timeMode}`).toBe(true);
          let state: GameState = created.state!;
          expect(validateGameState(state)).toEqual([]);
          const final = play(state, {
            choiceMode: 'safe',
            onYear: (current) => {
              expect(validateGameState(current)).toEqual([]);
            },
          });
          expect(final.phase, `${preset.id}/${difficulty.id}/${timeMode}`).toBe('ENDING');
          expect(final.ending, `${preset.id}/${difficulty.id}/${timeMode}`).toBeTruthy();
          expect(validateGameState(final)).toEqual([]);
          expect(final.ending!.yearsServed).toBeGreaterThan(0);
        }
      }
    }
  }, 60000);

  it('极端边界配置：22 岁入职、全部额外点数集中在三项且各 20 点，仍可合法开局', () => {
    const preset = PRESETS[0];
    const setup: SetupOptions = setupFromPreset(preset, {
      age: 22,
      seed: 'BOUNDARY-POINTS-01',
      abilityPoints: { professional: 20, execution: 20, coordination: 20, judgment: 0, learning: 0, massWork: 0 },
    });
    // 预设身份的能力点不可篡改；此测试改用自定义身份。
    const custom: SetupOptions = { ...setup, presetId: 'custom' };
    const created = createInitialState(custom);
    expect(created.ok).toBe(true);
    expect(created.state?.abilities.professional).toBe(50);
    expect(created.state?.abilities.judgment).toBe(30);
    expect(created.state?.age).toBe(22);
    expect(validateGameState(created.state)).toEqual([]);
  });

  it('极端高年龄与高能力配置不会产生 NaN 或越界，且仍受退休年龄约束', () => {
    const preset = PRESETS[2];
    const setup: SetupOptions = setupFromPreset(preset, {
      age: 30,
      seed: 'BOUNDARY-AGE-01',
      abilityPoints: { professional: 20, execution: 20, coordination: 20, judgment: 0, learning: 0, massWork: 0 },
    });
    const custom: SetupOptions = { ...setup, presetId: 'custom' };
    const created = createInitialState(custom);
    expect(created.ok).toBe(true);
    const state = created.state!;
    expect(state.retirementAge).toBe(60);
    expect(state.age).toBe(30);
    for (const value of Object.values(state.abilities)) expect(Number.isFinite(value)).toBe(true);
    expect(validateGameState(state)).toEqual([]);
  });
});
