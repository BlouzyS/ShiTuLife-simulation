/**
 * 《仕途人生》领域类型。
 * 所有人物、地区、机构、岗位与规则均为虚构游戏设定，不对应现实制度或真实个人。
 */

export const GAME_VERSION = 1 as const;

export type Rank = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type DomainId =
  | 'grassroots'
  | 'economy'
  | 'finance'
  | 'construction'
  | 'publicservice'
  | 'coordination';
export type Difficulty = 'easy' | 'standard' | 'challenge';
export type TimeMode = 'standard' | 'quick';
export type Phase =
  | 'YEAR_START'
  | 'EVENT_PENDING'
  | 'EVENT_RESOLVED'
  | 'ANNUAL_REVIEW'
  | 'ENDING';
export type FocusId =
  | 'economy'
  | 'publicservice'
  | 'fiscal'
  | 'grassroots'
  | 'institution'
  | 'learning';
export type PaceId = 'balanced' | 'sprint' | 'recovery';
export type Grade = '优秀' | '良好' | '合格' | '需改进';
export type Gender = 'male' | 'female' | 'unspecified';

export type AbilityKey =
  | 'professional'
  | 'execution'
  | 'coordination'
  | 'judgment'
  | 'learning'
  | 'massWork';
export type AbilityMap = Record<AbilityKey, number>;

export type MetricKey =
  | 'performance'
  | 'orgTrust'
  | 'publicReputation'
  | 'collaboration'
  | 'integrity'
  | 'experience';
export type Metrics = Record<MetricKey, number>;

export type GovernanceKey = 'economy' | 'livelihood' | 'fiscal' | 'socialTrust' | 'ecology';
export type Governance = Record<GovernanceKey, number>;

export type PersonalKey = 'health' | 'stress' | 'family' | 'finance' | 'risk';
export type Personal = Record<PersonalKey, number>;

export type EffectKey =
  | `ability.${AbilityKey}`
  | `metrics.${MetricKey}`
  | `governance.${GovernanceKey}`
  | `personal.${PersonalKey}`;

export interface Effect {
  key: EffectKey;
  amount: number;
}

export type ConditionValue = number | string | boolean;
export type ConditionOp = '>=' | '<=' | '>' | '<' | '==' | '!=';
export interface Condition {
  path: string;
  op: ConditionOp;
  value: ConditionValue;
}

export type OriginId = 'bigcity' | 'prefecture' | 'county' | 'township';
export type EducationId = 'bachelor' | 'keybachelor' | 'master' | 'phd';
export type MajorId = 'economics' | 'law' | 'publicadmin' | 'stem' | 'agriculture' | 'education';
export type EntryPathId = 'grassroots_exam' | 'directed' | 'technical' | 'general_exam';
export type InitialScopeId = 'county' | 'district' | 'city' | 'province';

export interface PlayerProfile {
  name: string;
  gender: Gender;
  ageAtEntry: number;
  origin: OriginId;
  education: EducationId;
  major: MajorId;
  entryPath: EntryPathId;
  initialScope: InitialScopeId;
  initialDomain: DomainId;
  initialRegionId: string;
  presetId: string;
}

export interface SetupOptions {
  name: string;
  gender: Gender;
  age: number;
  origin: OriginId;
  education: EducationId;
  major: MajorId;
  entryPath: EntryPathId;
  initialScope: InitialScopeId;
  initialDomain: DomainId;
  initialRegionId: string;
  presetId: string;
  abilityPoints: AbilityMap;
  difficulty: Difficulty;
  timeMode: TimeMode;
  seed: string;
}

export type RiskKind = 'misconduct' | 'failure' | 'conflict' | 'procedure' | 'safety';
export type RiskSeverity = 1 | 2 | 3;
export interface RiskRecordInput {
  kind: RiskKind;
  severity: RiskSeverity;
  title: string;
  detail: string;
}
export type RiskRecordStatus =
  | 'recorded'
  | 'under_review'
  | 'rectified'
  | 'sanctioned'
  | 'serious_violation'
  | 'major_failure';
export interface RiskRecord extends RiskRecordInput {
  id: string;
  year: number;
  calendarYear: number;
  dueYear: number;
  status: RiskRecordStatus;
  conclusion?: string;
  resolvedYear?: number;
}
export type RiskStatus = 'normal' | 'rectification' | 'review' | 'concluded';

export interface ActiveReview {
  recordIds: string[];
  dueYear: number;
  startedYear: number;
}

export type EndingReason = 'retirement' | 'resignation' | 'health' | 'major_failure' | 'disgrace';
export interface EndingTrigger {
  reason: EndingReason;
  title?: string;
  detail?: string;
}
export interface EndingScores {
  career: number;
  publicValue: number;
  personalLife: number;
  healthIntegrity: number;
}
export interface EndingState {
  reason: EndingReason;
  primaryTitle: string;
  additionalEvaluations: string[];
  detail: string;
  year: number;
  age: number;
  yearsServed: number;
  finalRank: Rank;
  finalRankName: string;
  finalPosition: string;
  finalDomain: DomainId;
  finalRegionId: string;
  scores: EndingScores;
  overallScore: number;
  narrative: string;
  achievements: string[];
  seed: string;
}

export interface DelayedEffectInput {
  delayYears: number;
  resultText: string;
  effects?: Effect[];
  flagsToSet?: string[];
  flagsToRemove?: string[];
  riskRecord?: RiskRecordInput;
  ending?: EndingTrigger;
}
export interface DelayedEffectInstance extends DelayedEffectInput {
  id: string;
  dueYear: number;
  sourceEventId: string;
  sourceChoiceId: string;
  applied: boolean;
}

export interface ChainDef {
  id: string;
  stage: number;
  total: number;
  nextEventId?: string;
  nextDelayYears?: number;
}

export interface WeightedOutcome {
  weight: number;
  tone?: 'good' | 'neutral' | 'bad';
  resultText?: string;
  effects?: Effect[];
  flagsToSet?: string[];
  flagsToRemove?: string[];
  riskRecord?: RiskRecordInput;
  delayedEffects?: DelayedEffectInput[];
  ending?: EndingTrigger;
  nextEventId?: string;
  nextEventDelayYears?: number;
  abilityBonus?: { ability: AbilityKey; weightPerPoint: number };
}

export interface EventChoice {
  id: string;
  text: string;
  resultText: string;
  preview?: string;
  conditions?: Condition[];
  lockedText?: string;
  immediateEffects?: Effect[];
  outcomes?: WeightedOutcome[];
  delayedEffects?: DelayedEffectInput[];
  nextEventId?: string;
  nextEventDelayYears?: number;
  flagsToSet?: string[];
  flagsToRemove?: string[];
  riskRecord?: RiskRecordInput;
  ending?: EndingTrigger;
  tags?: string[];
}

export type EventCategory =
  | 'grassroots'
  | 'economy'
  | 'public'
  | 'team'
  | 'ethics'
  | 'emergency'
  | 'personal'
  | 'special';

export interface GameEvent {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  minRank: Rank;
  maxRank: Rank;
  minAge?: number;
  maxAge?: number;
  allowedDomains?: DomainId[];
  requiredFlags?: string[];
  excludedFlags?: string[];
  conditions?: Condition[];
  weight: number;
  repeat: 'once' | 'cooldown' | 'repeatable';
  cooldownYears?: number;
  priority?: 'normal' | 'mandatory';
  choices: EventChoice[];
  chain?: ChainDef;
}

export interface CareerChange {
  year: number;
  calendarYear: number;
  age: number;
  type:
    | 'initial'
    | 'promotion'
    | 'transfer'
    | 'retain'
    | 'demotion'
    | 'sanction'
    | 'rectification'
    | 'resignation'
    | 'retirement'
    | 'health_exit'
    | 'major_failure'
    | 'disgrace';
  fromRank: Rank;
  toRank: Rank;
  fromDomain: DomainId;
  toDomain: DomainId;
  fromRegionId: string;
  toRegionId: string;
  reason: string;
}

export interface AnnualDimensions {
  workPerformance: number;
  governanceEffectiveness: number;
  orgTrust: number;
  publicEvaluation: number;
  capabilityFit: number;
  compliance: number;
}

export interface PromotionEvaluation {
  targetRank: Rank | null;
  targetRankName: string;
  eligible: boolean;
  qualificationReasons: string[];
  probability: number;
  competitionScore: number;
  recentAverage: number;
  capabilityFit: number;
  roll?: number;
  vacancyFactor?: number;
  promoted: boolean;
  resultReason: string;
}

export interface YearRecord {
  year: number;
  calendarYear: number;
  ageAfter: number;
  rankBefore: Rank;
  rankAfter: Rank;
  rankNameAfter: string;
  domainBefore: DomainId;
  domainAfter: DomainId;
  regionId: string;
  positionTitle: string;
  focus: FocusId;
  pace: PaceId;
  score: number;
  grade: Grade;
  dimensions: AnnualDimensions;
  reasons: string[];
  governanceBefore: Governance;
  governanceAfter: Governance;
  performance: number;
  health: number;
  stress: number;
  family: number;
  finance: number;
  abilities: AbilityMap;
  eventTitles: string[];
  delayedResults: string[];
  careerChange: string;
  riskReview?: string;
  endingReason?: EndingReason;
}

export interface AnnualReview {
  year: number;
  calendarYear: number;
  ageAfter: number;
  focus: FocusId;
  pace: PaceId;
  score: number;
  grade: Grade;
  dimensions: AnnualDimensions;
  reasons: string[];
  governanceBefore: Governance;
  governanceAfter: Governance;
  focusSummary: string;
  focusQuality: number;
  eventTitles: string[];
  delayedResults: string[];
  riskSummary: string[];
  promotion: PromotionEvaluation;
  careerChange: string;
  newAchievements: string[];
  endingReady: boolean;
  nextYearAvailable: boolean;
  retirementAge: number;
}

export interface EventResolution {
  eventId: string;
  eventTitle: string;
  choiceId: string;
  choiceText: string;
  resultText: string;
  outcomeText?: string;
  tone?: 'good' | 'neutral' | 'bad';
  appliedEffects: Effect[];
  riskRecordsAdded: RiskRecordInput[];
  delayedScheduled: { dueYear: number; resultText: string }[];
  flagsSet: string[];
  ending?: EndingTrigger;
  nextEventId?: string;
  chainScheduled?: { chainId: string; nextEventId: string; dueYear: number };
}

export interface DecisionRecord {
  year: number;
  calendarYear: number;
  age: number;
  eventId: string;
  eventTitle: string;
  choiceId: string;
  choiceText: string;
  resultText: string;
  outcomeText?: string;
  effects: Effect[];
  riskRecordTitles: string[];
  delayedHints: string[];
}

export interface ChainSchedule {
  chainId: string;
  eventId: string;
  dueYear: number;
  stage: number;
  total: number;
}

export interface GameStats {
  eventsResolved: number;
  promotions: number;
  transfers: number;
  crisesHandled: number;
  chainCompletions: number;
  reviewCount: number;
  sanctions: number;
}

export interface GameState {
  version: typeof GAME_VERSION;
  gameId: string;
  seed: string;
  rngState: number;
  year: number;
  calendarYear: number;
  age: number;
  phase: Phase;
  profile: PlayerProfile;
  setup: SetupOptions;
  abilities: AbilityMap;
  metrics: Metrics;
  governance: Governance;
  governanceStart: Governance;
  personal: Personal;
  rank: Rank;
  domain: DomainId;
  regionId: string;
  positionTitle: string;
  yearsInRank: number;
  yearsInDomain: number;
  distinctDomains: DomainId[];
  yearsInSystem: number;
  grassrootsYears: number;
  promotionCooldown: number;
  promotionRestrictionYears: number;
  restrictionReason?: string;
  retirementAge: number;
  focus?: FocusId;
  pace?: PaceId;
  focusStreak: number;
  lastFocus?: FocusId;
  pendingEvents: string[];
  currentEventId?: string;
  currentResolution?: EventResolution;
  annualReview?: AnnualReview;
  pendingEnding?: EndingTrigger;
  ending?: EndingState;
  history: YearRecord[];
  decisionLog: DecisionRecord[];
  careerChanges: CareerChange[];
  riskRecords: RiskRecord[];
  riskStatus: RiskStatus;
  activeReview?: ActiveReview;
  flags: string[];
  triggeredEvents: Record<string, { count: number; lastYear: number }>;
  delayedEffects: DelayedEffectInstance[];
  pendingChains: ChainSchedule[];
  completedChains: string[];
  chainStarted: string[];
  achievements: string[];
  stats: GameStats;
}

export type GameAction =
  | { type: 'START_YEAR'; focus: FocusId; pace: PaceId }
  | { type: 'CHOOSE_OPTION'; choiceId: string }
  | { type: 'CONTINUE' }
  | { type: 'NEXT_YEAR' }
  | { type: 'VIEW_ENDING' }
  | { type: 'RESIGN' };

export interface ActionResult {
  ok: boolean;
  state?: GameState;
  error?: string;
}

export interface SaveEnvelope {
  version: number;
  savedAt: string;
  label?: string;
  state: GameState;
}

export type SimulationStrategy =
  | 'random'
  | 'performance'
  | 'public'
  | 'balanced'
  | 'recovery';
