import type { SupportedLanguage } from "../../src/m5/bilingual-copy.ts";
import type { AllotmentRound, CommunityCategory, QuotaStream } from "../../src/m5/types.ts";
import type { MentorStructuredPresentation } from "../../src/mentor/types.ts";

export type SystemBToolName =
  | "resolve_entities"
  | "get_college_facts"
  | "get_historical_admissions"
  | "get_programme_guidance"
  | "get_admission_rules"
  | "get_financial_support";

export type SystemBToolStatus =
  | "OK"
  | "PARTIAL"
  | "CLARIFICATION_REQUIRED"
  | "UNAVAILABLE"
  | "HELD"
  | "INVALID_REQUEST";

export type InstitutionTypeFilter =
  | "GOVERNMENT"
  | "AIDED"
  | "SFC"
  | "UNIVERSITY"
  | "CONSTITUENT";

export type AcademicEligibilityContext =
  | "MATHS_SCIENCE"
  | "BIO_NO_MATH"
  | "COMMERCE_ARTS"
  | "DIPLOMA";

export interface SourceReference {
  readonly sourceId: string;
  readonly title: string;
  readonly authority: string;
  readonly url?: string;
  readonly locator?: string;
  readonly applicableYear?: string;
}

export interface ResolvedCollegeEntity {
  readonly collegeCode: string;
  readonly collegeName: string;
  readonly district: string;
  readonly institutionType: string;
  readonly held: boolean;
}

export interface ResolvedOfferingEntity {
  readonly collegeCode: string;
  readonly programmeCode: string;
  readonly programmeName: string;
  readonly variant: string;
  readonly held: boolean;
}

export interface UnverifiedOfferingNote {
  readonly collegeCode: string;
  readonly requestedProgrammeCode: string;
  readonly availableProgrammeCodes: readonly string[];
}

export interface ResolvedEntitiesSummary {
  readonly colleges: readonly ResolvedCollegeEntity[];
  readonly branchCodes: readonly string[];
  readonly offerings: readonly ResolvedOfferingEntity[];
  readonly unverifiedOfferings: readonly UnverifiedOfferingNote[];
  readonly ambiguousCollegeMentions: readonly string[];
  readonly unresolvedCollegeMentions: readonly string[];
  readonly conflictingNameAndCode: boolean;
}

export interface EffectivePublicFilters {
  readonly collegeCodes?: readonly string[];
  readonly branchCodes?: readonly string[];
  readonly districts?: readonly string[];
  readonly institutionTypes?: readonly InstitutionTypeFilter[];
  readonly years?: readonly number[];
  readonly unsupportedYears?: readonly number[];
  readonly rounds?: readonly AllotmentRound[];
  readonly quota?: QuotaStream;
}

/**
 * Request-scoped sensitive fields. NEVER sent to Gemini, NEVER persisted in SystemBState.
 */
export interface RequestLocalPrivateSignals {
  readonly cutoffMark: number | null;
  readonly community: CommunityCategory | null;
  readonly suppliedInCurrentTurn: boolean;
}

export interface LocalHistoricalComparisonSummary {
  readonly cutoffMark: number;
  readonly community: CommunityCategory | null;
  readonly atOrBelowCount: number;
  readonly aboveCount: number;
  readonly matchingSample: readonly string[];
}

export interface CommonToolResult<TPresentation = unknown, TModelProjection = Record<string, unknown>> {
  readonly toolName: SystemBToolName;
  readonly status: SystemBToolStatus;
  readonly resolvedEntities: ResolvedEntitiesSummary;
  readonly effectivePublicFilters: EffectivePublicFilters;
  readonly verifiedFacts: readonly string[];
  readonly evidenceIds: readonly string[];
  readonly sourceReferences: readonly SourceReference[];
  readonly applicability: string;
  readonly unknowns: readonly string[];
  /** Local structured UI/table payload — never sent raw to Gemini. */
  readonly presentationData: TPresentation | null;
  /** Explicitly sanitized projection safe to include in Gemini explanation context. */
  readonly modelProjection: TModelProjection;
  /** Request-local sensitive calculations (never sent to Gemini, never saved). */
  readonly requestLocalPrivate: LocalHistoricalComparisonSummary | null;
}

export interface PlannedToolCall {
  readonly toolName: SystemBToolName;
  readonly args: Record<string, unknown>;
}

export interface PlannerDecision {
  readonly activeTrack: "tnea" | "tn_awareness";
  readonly learnerStage: "zero_knowledge" | "exploring" | "deciding";
  readonly responseLanguage: SupportedLanguage;
  readonly userIntentSummary: string;
  readonly toolCalls: readonly PlannedToolCall[];
  readonly needsClarification: boolean;
  readonly clarificationQuestion: string | null;
  readonly topicTransition: "CONTINUE" | "RESET_NEW_TOPIC";
  readonly academicStreamDetected: AcademicEligibilityContext | null;
  readonly followUpRequest: boolean;
  readonly needsSecondPassAfterEntityResolution: boolean;
}

export interface SystemBPublicState {
  readonly sessionId: string;
  readonly turnCount: number;
  readonly activeTrack: "tnea" | "tn_awareness";
  readonly academicStream: AcademicEligibilityContext | null;
  readonly selectedCollegeCodes: readonly string[];
  readonly selectedBranchCodes: readonly string[];
  readonly lastPublicFilters: EffectivePublicFilters;
  readonly recentTurnSummaries: readonly string[];
}

export interface ProviderCallTelemetry {
  readonly stage: "planner" | "explanation";
  readonly model: string;
  readonly attempts: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly latencyMs: number;
  readonly httpStatus: number | null;
  readonly estimatedCostInr: number;
  readonly error: string | null;
}

export interface SystemBRequest {
  readonly sessionId: string;
  readonly question: string;
  readonly language: SupportedLanguage;
  readonly resetTopic?: boolean;
}

export interface SystemBResponse {
  readonly reply: string;
  readonly language: SupportedLanguage;
  readonly responseStatus:
    | "AI_ASSISTED"
    | "DETERMINISTIC"
    | "CLARIFICATION_REQUIRED"
    | "FALLBACK";
  readonly activeTrack: "tnea" | "tn_awareness";
  readonly presentation: MentorStructuredPresentation | null;
  readonly sources: readonly SourceReference[];
  readonly evidenceIds: readonly string[];
  readonly unknowns: readonly string[];
  readonly toolExecutions: readonly {
    readonly toolName: SystemBToolName;
    readonly status: SystemBToolStatus;
    readonly args: Record<string, unknown>;
  }[];
  readonly validationStatus: "PASS" | "REPAIRED" | "RECOVERED" | "SKIPPED";
  readonly validationIssues: readonly string[];
  readonly fallbackReason: string | null;
  readonly telemetry: {
    readonly providerCalls: readonly ProviderCallTelemetry[];
    readonly totalProviderAttempts: number;
    readonly totalToolCalls: number;
    readonly totalInputTokens: number;
    readonly totalOutputTokens: number;
    readonly totalCostInr: number;
    readonly totalLatencyMs: number;
  };
  readonly publicState: SystemBPublicState;
  readonly debugTrace: {
    readonly scrubbedQuestion: string;
    readonly plannerDecisions: readonly PlannerDecision[];
    readonly rawDraftReply: string | null;
    readonly modelFacingEvidenceKeys: readonly string[];
    readonly privacyCheckPassed: boolean;
  };
}
