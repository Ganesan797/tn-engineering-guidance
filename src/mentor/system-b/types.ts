import type { SupportedLanguage } from "../../m5/bilingual-copy.ts";
import type { AllotmentRound, CommunityCategory, QuotaStream } from "../../m5/types.ts";
import type { MentorStructuredPresentation } from "../types.ts";

export type SystemBToolName =
  | "resolve_entities"
  | "get_college_facts"
  | "get_historical_admissions"
  | "list_colleges_by_programme"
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

export type QualificationKind =
  | "HSC_MATHS_SCIENCE"
  | "HSC_BIO_NO_MATH"
  | "HSC_COMMERCE_ARTS"
  | "DIPLOMA"
  | "DEGREE_BSC"
  | "ITI"
  | "OTHER";

export type QualificationStatus =
  | "COMPLETED"
  | "NOT_COMPLETED"
  | "CURRENTLY_STUDYING"
  | "UNKNOWN";

export type QualificationAssertionPolarity =
  | "ASSERTED"
  | "NEGATED"
  | "CORRECTION"
  | "HYPOTHETICAL"
  | "UNCERTAIN";

export type QualificationOwner =
  | "SELF"
  | "THIRD_PARTY"
  | "HYPOTHETICAL"
  | "UNKNOWN";

export interface QualificationClaim {
  readonly kind: QualificationKind;
  readonly status: QualificationStatus;
  readonly polarity: QualificationAssertionPolarity;
  readonly owner?: QualificationOwner;
  /** Exact verbatim span from the student's current message supporting this claim. */
  readonly evidenceSpan: string;
  readonly explicitCorrection?: boolean;
}

export interface QualificationRecord {
  readonly kind: QualificationKind;
  readonly status: QualificationStatus;
  readonly evidenceSpan: string;
  readonly updatedAtTurn: number;
}

export type SearchScopeMode =
  | "NONE"
  | "DISTRICT_DISCOVERY"
  | "EXPLICIT_COLLEGES"
  | "MIXED_FILTERED";

export type StatePatchOp = "KEEP" | "ADD" | "REPLACE" | "REMOVE" | "CLEAR";

export interface FieldPatch<T> {
  readonly op: StatePatchOp;
  readonly values?: readonly T[];
}

export interface QuotaPatch {
  readonly op: "KEEP" | "REPLACE" | "CLEAR";
  readonly value?: QuotaStream;
}

export interface SearchStatePatch {
  readonly districts?: FieldPatch<string>;
  readonly institutionTypes?: FieldPatch<InstitutionTypeFilter> & { readonly explicitUserFilter?: boolean };
  readonly explicitCollegeCodes?: FieldPatch<string>;
  readonly programmeCodes?: FieldPatch<string>;
  readonly years?: FieldPatch<number>;
  readonly rounds?: FieldPatch<AllotmentRound>;
  readonly quota?: QuotaPatch;
  readonly searchScope?: SearchScopeMode;
}

export interface ActiveSearchState {
  readonly scope: SearchScopeMode;
  readonly activeDistricts: readonly string[];
  readonly institutionTypes: readonly InstitutionTypeFilter[];
  readonly institutionTypesExplicit?: boolean;
  readonly explicitlySelectedCollegeCodes: readonly string[];
  readonly requestedProgrammeCodes: readonly string[];
  readonly years: readonly number[];
  readonly rounds: readonly AllotmentRound[];
  readonly quota: QuotaStream;
  /** Display-only examples from the latest result — NEVER promoted to explicit selections. */
  readonly lastDisplayedSampleCollegeCodes: readonly string[];
  /** College codes excluded by active filters on the latest turn. */
  readonly excludedCollegeCodes: readonly string[];
  /** True when the session has an active historical search (even if latest slice returned 0 rows). */
  readonly hasActiveHistoricalSearch?: boolean;
  /** True when the session has an active directory offering search (`list_colleges_by_programme`) for filter-only follow-ups. */
  readonly hasActiveDirectorySearch?: boolean;
}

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
  readonly qualificationClaims?: readonly QualificationClaim[];
  readonly asksEligibilityDecision?: boolean;
  readonly searchStatePatch?: SearchStatePatch | null;
  readonly followUpRequest: boolean;
  readonly needsSecondPassAfterEntityResolution: boolean;
}

export interface SystemBPublicState {
  readonly sessionId: string;
  readonly turnCount: number;
  readonly activeTrack: "tnea" | "tn_awareness";
  readonly academicStream: AcademicEligibilityContext | null;
  readonly qualifications: Readonly<Partial<Record<QualificationKind, QualificationRecord>>>;
  readonly searchState: ActiveSearchState;
  readonly selectedCollegeCodes: readonly string[];
  readonly selectedBranchCodes: readonly string[];
  readonly lastPublicFilters: EffectivePublicFilters;
  readonly recentTurnSummaries: readonly string[];
}

export interface ProviderCallTelemetry {
  readonly stage: "planner" | "explanation" | "language_repair";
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
    readonly languageRepairAttempted?: boolean;
    readonly languageRepairSucceeded?: boolean;
    readonly qualificationConflicts?: readonly string[];
    readonly eligibilityGateStatus?: "ALLOW" | "REQUIRE_CLARIFICATION" | "DISCLOSE_UNAVAILABLE";
    readonly excludedCollegeCodes?: readonly string[];
    readonly explicitFilterConflicts?: readonly string[];
    readonly modelFacingEvidenceKeys: readonly string[];
    readonly privacyCheckPassed: boolean;
  };
}
