import type {
  ChainDef,
  Condition,
  ConditionOp,
  ConditionValue,
  DelayedEffectInput,
  Effect,
  EventChoice,
  GameEvent,
  RiskKind,
  RiskRecordInput,
  RiskSeverity,
  WeightedOutcome,
} from '@/domain/types';
import { expandShortEffects, type ShortEffects } from '@/domain/effects';

/** 事件数据构造辅助函数：只做结构展开，不改变玩法含义。 */
export function C(
  id: string,
  text: string,
  resultText: string,
  fx: ShortEffects = {},
  extra: Partial<EventChoice> = {},
): EventChoice {
  const { immediateEffects: extraEffects, ...rest } = extra;
  return {
    id,
    text,
    resultText,
    immediateEffects: [...expandShortEffects(fx), ...(extraEffects ?? [])],
    ...rest,
  };
}

export function O(
  weight: number,
  resultText: string,
  fx: ShortEffects = {},
  extra: Partial<WeightedOutcome> = {},
): WeightedOutcome {
  const { effects: extraEffects, ...rest } = extra;
  return {
    weight,
    resultText,
    effects: [...expandShortEffects(fx), ...(extraEffects ?? [])],
    ...rest,
  };
}

export function D(
  delayYears: number,
  resultText: string,
  fx: ShortEffects = {},
  extra: Partial<DelayedEffectInput> = {},
): DelayedEffectInput {
  const { effects: extraEffects, ...rest } = extra;
  return {
    delayYears,
    resultText,
    effects: [...expandShortEffects(fx), ...(extraEffects ?? [])],
    ...rest,
  };
}

export function R(
  kind: RiskKind,
  severity: RiskSeverity,
  title: string,
  detail: string,
): RiskRecordInput {
  return { kind, severity, title, detail };
}

export function K(path: string, op: ConditionOp, value: ConditionValue): Condition {
  return { path, op, value };
}

export function CH(
  id: string,
  stage: number,
  total: number,
  nextEventId?: string,
  nextDelayYears = 1,
): ChainDef {
  return { id, stage, total, nextEventId, nextDelayYears };
}

export function E(event: GameEvent): GameEvent {
  return event;
}

export function hasFlag(flag: string): Condition {
  return K(`flags.${flag}`, '==', true);
}

export function noFlag(flag: string): Condition {
  return K(`flags.${flag}`, '!=', true);
}

export type EventEffects = Effect[];
