import { BALANCE } from '@/data/balance';
import { applyEffectsToState, expandShortEffects, type ShortEffects } from './effects';
import type {
  ActiveReview,
  CareerChange,
  EndingTrigger,
  GameEvent,
  GameState,
  RiskRecord,
  RiskRecordInput,
  RiskStatus,
} from './types';

export const REVIEW_EVENT_ID = '__review__';

export interface RiskReviewResolution {
  state: GameState;
  resultText: string;
  appliedEffects: { key: string; amount: number }[];
  ending?: EndingTrigger;
  addedRiskRecords: RiskRecordInput[];
}

function makeRecordId(state: GameState): string {
  return `risk-${state.year}-${state.riskRecords.length + 1}`;
}

/** 添加一条具体风险记录；所有严重处理都必须以这些记录为前提。 */
export function addRiskRecord(
  state: GameState,
  input: RiskRecordInput,
  source: { eventId?: string; choiceId?: string } = {},
): { state: GameState; record: RiskRecord } {
  const dueYear = state.year + BALANCE.risk.severityDueYears[input.severity];
  const record: RiskRecord = {
    ...input,
    id: makeRecordId(state),
    year: state.year,
    calendarYear: state.calendarYear,
    dueYear,
    status: 'recorded',
  };
  const riskStatus: RiskStatus =
    state.riskStatus === 'normal' ? 'rectification' : state.riskStatus;
  const next: GameState = {
    ...state,
    riskRecords: [...state.riskRecords, record],
    riskStatus,
  };
  // 保留 source 参数用于未来日志扩展；当前记录本身已包含年份与来源上下文。
  void source;
  return { state: next, record };
}

/** 在年末结算时，把已到期的记录转入审查程序，下一年触发审查谈话事件。 */
export function activateDueReviews(state: GameState): { state: GameState; activated: boolean } {
  if (state.activeReview) return { state, activated: false };
  const due = state.riskRecords.filter((r) => r.status === 'recorded' && r.dueYear <= state.year);
  if (due.length === 0) return { state, activated: false };
  const ids = new Set(due.map((r) => r.id));
  const activeReview: ActiveReview = {
    recordIds: [...ids],
    dueYear: state.year + 1,
    startedYear: state.year,
  };
  return {
    state: {
      ...state,
      riskRecords: state.riskRecords.map((r) =>
        ids.has(r.id) ? { ...r, status: 'under_review' as const } : r,
      ),
      activeReview,
      riskStatus: 'review',
    },
    activated: true,
  };
}

function activeRecords(state: GameState): RiskRecord[] {
  const ids = new Set(state.activeReview?.recordIds ?? []);
  return state.riskRecords.filter((r) => ids.has(r.id));
}

function deriveRiskStatus(state: GameState): RiskStatus {
  if (state.activeReview) return 'review';
  if (state.riskRecords.some((r) => r.status === 'recorded' || r.status === 'under_review')) {
    return 'rectification';
  }
  if (state.promotionRestrictionYears > 0) return 'concluded';
  return 'normal';
}

function recordTitles(records: RiskRecord[]): string {
  return records.map((r) => `“${r.title}”`).join('、');
}

function hasKind(records: RiskRecord[], kinds: RiskRecord['kind'][]): boolean {
  return records.some((r) => kinds.includes(r.kind));
}

/** 审查谈话事件的动态定义。真正的结算由 resolveReviewChoice 处理。 */
export function buildReviewEvent(state: GameState): GameEvent {
  const records = activeRecords(state);
  const titles = recordTitles(records);
  return {
    id: REVIEW_EVENT_ID,
    title: '组织审查谈话',
    description: `组织就${titles || '有关问题'}与你谈话。相关记录已经进入审查程序。你需要如实说明情况，配合核实；也可以主动纠正问题。谈话记录将进入你的职业档案。`,
    category: 'ethics',
    minRank: 0,
    maxRank: 8,
    weight: 0,
    repeat: 'once',
    priority: 'mandatory',
    choices: [
      {
        id: 'cooperate',
        text: '如实说明情况，配合核实并主动纠正',
        resultText: '你如实说明了情况，配合组织完成了核实。',
        preview: '配合调查，问题不会消失，但处理会依据事实和态度作出。',
        tags: ['integrity'],
      },
      {
        id: 'remedy',
        text: '主动说明问题，退还不当利益，请求从轻处理',
        resultText: '你主动说明了问题，并采取了退还、纠正等措施。',
        preview: '更主动的纠错，可能减轻部分后果；严重问题仍需承担相应责任。',
        tags: ['integrity'],
      },
      {
        id: 'conceal',
        text: '隐瞒关键事实，试图把事情压下去',
        resultText: '你试图隐瞒关键事实。',
        preview: '对抗审查一旦查实，后果会显著加重，甚至直接终结职业生涯。',
        tags: ['risk', 'corruption'],
      },
    ],
  };
}

interface ReviewEffects {
  fx: ShortEffects;
  severity: 1 | 2 | 3;
  kind: 'rectified' | 'sanctioned' | 'serious_violation' | 'major_failure' | 'disgrace';
  restrictionYears: number;
  resultText: string;
  conclusion: string;
}

function determineReview(
  choiceId: string,
  records: RiskRecord[],
): ReviewEffects & { ending?: EndingTrigger; conceal?: boolean } {
  const maxSeverity = Math.max(...records.map((r) => r.severity), 1) as 1 | 2 | 3;
  const seriousMisconduct = records.some(
    (r) => r.severity === 3 && (r.kind === 'misconduct' || r.kind === 'conflict'),
  );
  const seriousFailure = records.some(
    (r) => r.severity === 3 && (r.kind === 'failure' || r.kind === 'safety' || r.kind === 'procedure'),
  );
  const severeEnding: EndingTrigger | undefined =
    maxSeverity >= 3
      ? seriousMisconduct
        ? {
            reason: 'disgrace',
            detail: '经审查确认，你在任职期间存在严重违规问题，职业生涯因此提前结束。',
          }
        : seriousFailure
          ? {
              reason: 'major_failure',
              detail: '经审查确认，你在任职期间存在重大履职失误，职业生涯因此提前结束。',
            }
          : undefined
      : undefined;

  if (choiceId === 'conceal') {
    return {
      fx: { orgTrust: -6, integrity: -10, risk: 10 },
      severity: 3,
      kind: 'disgrace',
      restrictionYears: 0,
      resultText:
        '你试图隐瞒关键事实，但组织在进一步核实中发现了问题。对抗审查使问题性质加重，你的职业生涯将因此提前结束。',
      conclusion: '对抗组织审查，从重处理',
      ending: {
        reason: 'disgrace',
        detail: '在组织审查期间隐瞒关键事实、对抗审查，问题性质加重，职业生涯提前结束。',
      },
      conceal: true,
    };
  }

  if (choiceId === 'remedy') {
    if (maxSeverity === 1) {
      return {
        fx: { orgTrust: -1, integrity: 1.5, risk: -5, stress: 0.5 },
        severity: 1,
        kind: 'rectified',
        restrictionYears: 0,
        resultText:
          '你主动说明了问题，退还不当利益并完成纠正。组织对你进行了提醒谈话，相关问题以整改结案。',
        conclusion: '主动说明并纠正，整改结案',
      };
    }
    if (maxSeverity === 2) {
      return {
        fx: { orgTrust: -4, integrity: -3, risk: -7, performance: -1.5, stress: 1 },
        severity: 2,
        kind: 'sanctioned',
        restrictionYears: BALANCE.risk.sanctionRestrictionYears.remedy,
        resultText:
          '你主动说明了问题并采取了纠正措施。组织认定问题属实，给予从轻处分，并设置影响期。',
        conclusion: '主动说明并纠正，受到从轻处分',
      };
    }
    return {
      fx: { orgTrust: -8, integrity: -12, risk: -4 },
      severity: 3,
      kind: seriousMisconduct ? 'serious_violation' : 'major_failure',
      restrictionYears: 0,
      resultText:
        '你主动说明了问题，但问题性质严重。组织仍认定你不再适合继续担任公职，你的职业生涯将因此提前结束。',
      conclusion: '主动说明问题，但问题严重',
      ending: severeEnding,
    };
  }

  // cooperate
  if (maxSeverity === 1) {
    return {
      fx: { orgTrust: -2, integrity: 1, risk: -4, stress: 0.5 },
      severity: 1,
      kind: 'rectified',
      restrictionYears: 0,
      resultText:
        '你如实说明了情况，配合核实并完成整改。组织对你进行了提醒谈话，相关问题以整改结案。',
      conclusion: '配合核实，整改结案',
    };
  }
  if (maxSeverity === 2) {
    return {
      fx: { orgTrust: -6, integrity: -5, risk: -5, performance: -2, stress: 1.2 },
      severity: 2,
      kind: 'sanctioned',
      restrictionYears: BALANCE.risk.sanctionRestrictionYears.cooperate,
      resultText:
        '你如实说明了情况。组织认定问题属实，给予处分，并设置影响期。影响期内不得晋升。',
      conclusion: '配合核实，受到处分',
    };
  }
  return {
    fx: { orgTrust: -10, integrity: -15, risk: -6 },
    severity: 3,
    kind: seriousMisconduct ? 'serious_violation' : 'major_failure',
    restrictionYears: 0,
    resultText:
      '你如实说明了情况。组织认定问题严重，你的职业生涯将因此提前结束。',
    conclusion: '配合核实，问题严重',
    ending: severeEnding,
  };
}

/**
 * 结算审查谈话。只有已进入 activeReview 的具体记录才能触发审查结论；
 * 这里不会凭空生成处分或落马结局。
 */
export function resolveReviewChoice(state: GameState, choiceId: string): RiskReviewResolution {
  if (!state.activeReview) throw new Error('当前没有进行中的审查谈话。');
  const records = activeRecords(state);
  if (records.length === 0) throw new Error('审查记录缺失，无法结算。');
  const decision = determineReview(choiceId, records);
  let next: GameState = {
    ...state,
    riskRecords: state.riskRecords.map((r) => ({ ...r })),
    careerChanges: [...state.careerChanges],
    stats: { ...state.stats, reviewCount: state.stats.reviewCount + 1 },
  };

  // 更新所有在审查中的记录。
  const ids = new Set(records.map((r) => r.id));
  const resolvedStatus: RiskRecord['status'] =
    decision.kind === 'disgrace'
      ? 'serious_violation'
      : decision.kind === 'sanctioned'
        ? 'sanctioned'
        : decision.kind === 'rectified'
          ? 'rectified'
          : decision.kind === 'major_failure'
            ? 'major_failure'
            : 'serious_violation';
  next.riskRecords = next.riskRecords.map((r) =>
    ids.has(r.id)
      ? {
          ...r,
          status: resolvedStatus,
          conclusion: decision.conclusion,
          resolvedYear: state.year,
        }
      : r,
  );

  let addedRiskRecords: RiskRecordInput[] = [];
  if (decision.conceal) {
    // 对抗审查本身构成新的严重记录，确保结局有明确记录依据。
    const added: RiskRecordInput = {
      kind: 'misconduct',
      severity: 3,
      title: '对抗组织审查',
      detail: '在组织审查期间隐瞒关键事实、试图压下问题，对抗审查。',
    };
    addedRiskRecords = [added];
    next.riskRecords = [
      ...next.riskRecords,
      {
        ...added,
        id: makeRecordId(next),
        year: state.year,
        calendarYear: state.calendarYear,
        dueYear: state.year,
        status: 'serious_violation',
        conclusion: '对抗组织审查，从重处理',
        resolvedYear: state.year,
      },
    ];
  }

  if (decision.kind === 'sanctioned') {
    const restrictionYears = Math.max(1, decision.restrictionYears);
    next.promotionRestrictionYears = Math.max(next.promotionRestrictionYears, restrictionYears);
    next.restrictionReason = '近期受到处分，影响期内不得晋升。';
    next.stats = { ...next.stats, sanctions: next.stats.sanctions + 1 };
    next.careerChanges.push({
      year: state.year,
      calendarYear: state.calendarYear,
      age: state.age,
      type: 'sanction',
      fromRank: state.rank,
      toRank: state.rank,
      fromDomain: state.domain,
      toDomain: state.domain,
      fromRegionId: state.regionId,
      toRegionId: state.regionId,
      reason: `因${records.map((r) => `“${r.title}”`).join('、')}受到处分，影响期 ${restrictionYears} 年。`,
    });
  } else if (decision.kind === 'rectified') {
    next.careerChanges.push({
      year: state.year,
      calendarYear: state.calendarYear,
      age: state.age,
      type: 'rectification',
      fromRank: state.rank,
      toRank: state.rank,
      fromDomain: state.domain,
      toDomain: state.domain,
      fromRegionId: state.regionId,
      toRegionId: state.regionId,
      reason: `因${records.map((r) => `“${r.title}”`).join('、')}完成整改。`,
    });
  }

  const applied = applyEffectsToState(next, expandShortEffects(decision.fx));
  next = applied.state;
  next.activeReview = undefined;
  next.riskStatus = decision.ending ? 'concluded' : deriveRiskStatus(next);
  if (decision.ending) {
    next.pendingEnding = decision.ending;
  }

  return {
    state: next,
    resultText: decision.resultText,
    appliedEffects: applied.applied,
    ending: decision.ending,
    addedRiskRecords,
  };
}

export function getRiskLevel(risk: number): { label: string; tone: 'low' | 'mid' | 'high' | 'extreme' } {
  const level = BALANCE.risk.levels.find((l) => risk < l.max) ?? BALANCE.risk.levels[BALANCE.risk.levels.length - 1];
  const tone = level.label === '低' ? 'low' : level.label === '中' ? 'mid' : level.label === '高' ? 'high' : 'extreme';
  return { label: level.label, tone };
}

export function riskReasons(state: GameState): string[] {
  const reasons: string[] = [];
  if (state.activeReview) {
    reasons.push('有记录正在接受审查，需等待结论。');
  }
  const pending = state.riskRecords.filter((r) => r.status === 'recorded' || r.status === 'under_review');
  for (const r of pending) {
    reasons.push(`${r.title}（待处理）`);
  }
  if (state.promotionRestrictionYears > 0) {
    reasons.push(`处分影响期还剩 ${state.promotionRestrictionYears} 年。`);
  }
  const recent = state.riskRecords.filter((r) => r.resolvedYear && state.year - r.resolvedYear <= 3);
  for (const r of recent.slice(-2)) {
    if (r.status === 'sanctioned') reasons.push(`${r.title}（已有处分结论）`);
  }
  if (state.personal.risk >= 50) reasons.push('近期风险积累较高，需要谨慎决策。');
  return reasons.slice(0, 4);
}

export function riskStatusLabel(status: RiskStatus): string {
  switch (status) {
    case 'normal':
      return '正常';
    case 'rectification':
      return '履职提醒 / 整改';
    case 'review':
      return '审查中';
    case 'concluded':
      return '已有结论';
    default:
      return status;
  }
}

/** 检查某条记录是否具备触发审查的条件（供测试与档案使用）。 */
export function isRecordPending(record: RiskRecord): boolean {
  return record.status === 'recorded' || record.status === 'under_review';
}

export function riskRecordFromInput(input: RiskRecordInput): RiskRecordInput {
  return { ...input };
}

/** 在影响期变化后重新推导风险状态，供晋升结算调用。 */
export function refreshRiskStatus(state: GameState): RiskStatus {
  return deriveRiskStatus(state);
}
