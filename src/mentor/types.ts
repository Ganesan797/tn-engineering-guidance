import type { AllotmentRoundOrAll, CommunityCategory, QuotaStream } from "../m5/types.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";

export type MentorRouteType =
  | "CANONICAL_REVIEWED"
  | "DETERMINISTIC"
  | "AI_EXPLANATION_MOCK"
  | "AI_EXPLANATION_PROVIDER"
  | "INSUFFICIENT_EVIDENCE"
  | "BLOCKED_REQUEST";

export type MentorIntent =
  | "EXPLAIN_SELECTED_RESULT"
  | "EXPLAIN_CUTOFF_RECORD"
  | "COMPARE_SELECTED_OPTIONS"
  | "EXPLAIN_SHORTLIST"
  | "SIMPLIFY_FOR_PARENT"
  | "GENERAL_GUIDANCE";

export type MentorProviderName = "mock" | "external" | string;
export type MentorProviderMode = "MOCK_ONLY" | "EXTERNAL_PROVIDER";
export type ExplanationSource =
  | "CANONICAL"
  | "REVIEWED_EDUCATIONAL"
  | "DETERMINISTIC"
  | "MOCK_PROVIDER"
  | "EXTERNAL_PROVIDER"
  | "NONE";

export type ContextResolutionOutcome =
  | "VALID_CONTEXT"
  | "FILTERED_OUT"
  | "NO_HISTORICAL_DATA"
  | "HELD_NEEDS_REVIEW"
  | "OUTSIDE_GOVERNED_SCOPE"
  | "INVALID_CONTEXT_ID"
  | "NO_CONTEXT";

export type ContextValidationErrorCode =
  | "TOO_MANY_CONTEXT_IDS"
  | "DUPLICATE_CONTEXT_IDS"
  | "INVALID_CONTEXT_ID"
  | "OUTSIDE_GOVERNED_SCOPE";

export interface ActiveFilterContext {
  readonly district?: string;
  readonly branch?: string;
  readonly type?: string;
}

export type M9SlotOperation = "SET" | "REPLACE" | "CLEAR" | "KEEP" | "UNSPECIFIED";
export type M9Intent = "EDUCATIONAL_EXPLORATION" | "COLLEGE_EVIDENCE" | "DIRECTORY_SEARCH" | "HISTORICAL_COMPARISON" | "CANONICAL_RULE" | "CLARIFICATION";
export type M9PendingSlot = "district" | "branch" | "institutionType" | "cutoff" | "community" | "college" | "programme" | "metricType";
export interface MentorComparisonOptionState {
  readonly collegeCode?: string;
  readonly institutionType?: "GOVERNMENT" | "AIDED" | "SFC" | "UNIVERSITY" | "CONSTITUENT";
  readonly branchCode?: string;
}

export interface MentorComparisonContext {
  readonly options: readonly MentorComparisonOptionState[];
  readonly kind:
    | "C01_SAME_BRANCH"
    | "C02_DIFFERENT_BRANCHES"
    | "C03_CROSS_COLLEGE_BRANCH"
    | "C04_REGULAR_AIDED_SS"
    | "C05_HISTORICAL";
  /** Non-sensitive admission dimensions retained only for historical follow-ups (never stores marks/community). */
  readonly quota?: "GENERAL_ACADEMIC" | "GOVT_SCHOOL_7_5";
  readonly years?: readonly number[];
  readonly rounds?: readonly AllotmentRoundOrAll[];
}

export interface MentorHistoricalContext {
  readonly collegeCodes?: readonly string[];
  /** True when collegeCodes came from district/broad filter discovery rather than explicit user-selected colleges. */
  readonly isDistrictDiscoveryScope?: boolean;
  readonly district?: string;
  readonly districts?: readonly string[];
  readonly institutionType?: string;
  /** Compound governed institution-type filters (e.g., ["GOVERNMENT", "AIDED"]). */
  readonly institutionTypes?: readonly string[];
  readonly branch?: string;
  /** Canonical governed programmes retained for multi-programme historical follow-ups. */
  readonly branchCodes?: readonly string[];
  readonly quota?: "GENERAL_ACADEMIC" | "GOVT_SCHOOL_7_5";
  readonly years?: readonly number[];
  readonly rounds?: readonly string[] | "ALL";
}

export type SubjectEligibilityContext =
  | "BIO_NO_MATH"
  | "MATHS_SCIENCE"
  | "COMMERCE_ARTS"
  | "DIPLOMA_ITI";

export interface M9SearchState {
  /** Track-agnostic non-sensitive route context for adaptive follow-up interpretation. */
  readonly activeTrack?: "tnea" | "tn_awareness";
  /** Coarse non-sensitive school stream / eligibility context retained for track applicability (never stores marks/community). */
  readonly subjectEligibilityContext?: SubjectEligibilityContext;
  /** Non-sensitive Track-B pathway IDs mentioned or explored in current session (never stores marks/community). */
  readonly trackBPathways?: readonly string[];
  readonly district?: string;
  /** Explicit multi-district scope retained separately; never coerced to one district. */
  readonly districts?: readonly string[];
  readonly branch?: string;
  readonly institutionType?: string;
  /** Compound governed institution-type filters (e.g., ["GOVERNMENT", "AIDED"]). */
  readonly institutionTypes?: readonly string[];
  /** Public governed 4-digit college codes referenced in the previous turn for anaphora ("that college"). */
  readonly lastCollegeCodes?: readonly string[];
  /** Non-sensitive governed comparison context retained across follow-up turns (never stores marks/community). */
  readonly comparisonContext?: MentorComparisonContext;
  /** Non-sensitive governed historical-query context retained across follow-ups (never stores marks/community). */
  readonly historicalContext?: MentorHistoricalContext;
  /** Non-sensitive active guidance topic for scoped public session continuity (never stores marks/community). */
  readonly activeTopic?: "seven_point_five" | "scholarships" | "counselling" | "nativity" | "general";
}
/** Only non-sensitive intent and governed search slots are retained for the bounded session. */
export interface M9PendingTask {
  readonly intent: Exclude<M9Intent, "CLARIFICATION">;
  readonly activeSearch: M9SearchState;
  readonly missingSlots: readonly M9PendingSlot[];
  readonly expiresAt: number;
}
export interface M9RequestOperations {
  readonly district: M9SlotOperation;
  readonly branch: M9SlotOperation;
  readonly institutionType: M9SlotOperation;
}
export interface M9EffectiveRequest {
  readonly intent: M9Intent;
  readonly educationalInterests: StudentPreferenceContext;
  readonly activeSearch: M9SearchState;
  readonly operations: M9RequestOperations;
  readonly clarification: string | null;
  readonly explicitCurrentFilters: M9SearchState;
  readonly pendingTask: M9PendingTask | null;
  readonly resumedPendingTask: boolean;
}

export interface SelectedEvidenceSummary {
  readonly contextId: string;
  readonly collegeCode: string;
  readonly collegeName: string;
  readonly district: string;
  readonly institutionType: string;
  readonly programmeCode: string;
  readonly programmeName: string;
  readonly year: number;
  readonly round: AllotmentRoundOrAll;
  readonly quota: QuotaStream;
  readonly community: CommunityCategory;
  readonly evidenceType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK";
  readonly observedMinimumMark: number | null;
  readonly evidenceState: "AVAILABLE" | "NO_HISTORICAL_DATA" | "HELD_NEEDS_REVIEW";
  readonly holdNotice: string | null;
  readonly sourceLocator: string | null;
}

export interface BoundedExplanationContext {
  readonly language: SupportedLanguage;
  readonly knowledge_stage: "BEGINNER" | "EXPLORING" | "SHORTLISTING";
  readonly selected_college: string | null;
  readonly selected_branch: string | null;
  readonly selected_evidence: readonly SelectedEvidenceSummary[];
  readonly historical_year: number;
  readonly historical_round: AllotmentRoundOrAll;
  readonly quota_context: QuotaStream;
  readonly neutral_arithmetic_delta: number | null;
  readonly evidence_state: "AVAILABLE" | "NO_HISTORICAL_DATA" | "HELD_NEEDS_REVIEW" | "NONE_SELECTED";
  readonly context_outcome: ContextResolutionOutcome;
  readonly context_error_code: ContextValidationErrorCode | null;
  readonly shortlist_items_selected_by_student: readonly string[];
  readonly relevant_reviewed_guidance: readonly string[];
  readonly source_provenance: readonly string[];
}

export interface MentorRequest {
  readonly m9Mode?: boolean;
  readonly m9StateOnly?: boolean;
  readonly sessionId?: string;
  readonly intent?: MentorIntent;
  readonly language?: SupportedLanguage;
  readonly question?: string;
  readonly contextIds?: readonly string[];
  readonly activeFilters?: ActiveFilterContext;
  readonly year?: number;
  readonly round?: AllotmentRoundOrAll;
  readonly quota?: QuotaStream;
  readonly community?: CommunityCategory;
  readonly knowledgeStage?: "BEGINNER" | "EXPLORING" | "SHORTLISTING";
  readonly activePage?: AllowedMentorPage;
  readonly shortlistIdsInOrder?: readonly string[];
  readonly workspaceRevision?: string;
  readonly conversationState?: TemporaryConversationState;
  readonly explicitPreferences?: StudentPreferenceContext;
  readonly resetTopic?: boolean;
  readonly computedCutoff?: number | null;
  readonly staleContext?: boolean;
}

export type MentorRoutingClass =
  | "DETERMINISTIC_ONLY"
  | "CANONICAL_GUIDANCE"
  | "MENTOR_ALLOWED";

export type AllowedMentorPage =
  | "guidance"
  | "colleges"
  | "shortlist"
  | "choice-planner"
  | "cutoff-calculator"
  | "counselling-guide";

export type MentorTopicId =
  | "COLLEGE_EXPLORATION"
  | "BRANCH_EXPLORATION"
  | "CUTOFF_EXPLANATION"
  | "SHORTLIST"
  | "CHOICE_ORDERING"
  | "COUNSELLING_PROCESS"
  | "COLLEGE_TYPE"
  | "GENERAL_ENGINEERING_AWARENESS"
  | "OFFICIAL_SCHEDULE"
  | "OTHER_SUPPORTED";

export type MentorResponseStatus =
  | "CANONICAL"
  | "DETERMINISTIC"
  | "AI_ASSISTED"
  | "AI_ASSISTED_MOCK"
  | "REVIEWED_EDUCATIONAL"
  | "CLARIFICATION_REQUIRED"
  | "NEEDS_DISAMBIGUATION"
  | "STALE_EVIDENCE"
  | "HELD_EVIDENCE"
  | "CONFLICTING_EVIDENCE"
  | "UNAVAILABLE_EVIDENCE"
  | "INSUFFICIENT_EVIDENCE"
  | "BLOCKED"
  | "FALLBACK"
  | "MENTOR_OUTPUT_REJECTED"
  | "TURN_LIMIT_REACHED"
  | "OFFICIAL_ESCALATION";

export type MentorSiteActionKind =
  | "OPEN_COLLEGE"
  | "VIEW_OTHER_BRANCHES"
  | "VIEW_OTHER_COLLEGES_FOR_BRANCH"
  | "SHOW_BRANCH_DETAILS"
  | "SHOW_HISTORICAL_EVIDENCE"
  | "SHOW_OFFICIAL_GUIDANCE"
  | "OPEN_OFFICIAL_SOURCE"
  | "REQUEST_FILTER_VIEW"
  | "OPEN_SHORTLIST"
  | "RESET_TOPIC";

export interface MentorSiteAction {
  readonly actionKind: MentorSiteActionKind;
  readonly canonicalIds: {
    readonly collegeCode?: string;
    readonly branchId?: string;
    readonly guideSlug?: string;
  };
  readonly payload: Readonly<Record<string, string | boolean | undefined>>;
  readonly displayLabel: string;
  readonly requiresConfirmation: boolean;
  readonly validationResult: "VALID" | "REJECTED_UNRESOLVED" | "REJECTED_UNSAFE";
}

export interface OfficialEscalation {
  readonly reason:
    | "UNCLEAR_ELIGIBILITY"
    | "UNSUPPORTED_OFFICIAL_FACT"
    | "MISSING_OR_HELD_EVIDENCE"
    | "PROVIDER_FAILURE"
    | "OUTSIDE_PLATFORM_EVIDENCE";
  readonly officialSourceType: "TNEA_PORTAL" | "TFC_CENTRE" | "TNEA_HELPDESK";
  readonly officialDestination: "https://www.tneaonline.org/" | "TFC_LOCATOR" | "tneacare@gmail.com";
  readonly explanation: string;
}

export interface MentorProvenanceRecord {
  readonly evidenceRefId: string;
  readonly sourceType: "DOTE_ALLOTMENT_CSV" | "CANONICAL_FAQ" | "BOOKLET_GUIDE" | "OFFICIAL_TNEA_CIRCULAR";
  readonly sourceId: string;
  readonly collegeCode: string | null;
  readonly collegeName: string | null;
  readonly institutionType?: string | null;
  readonly branchId: string | null;
  readonly branchName: string | null;
  readonly year: number | null;
  readonly round: AllotmentRoundOrAll | null;
  readonly quota: QuotaStream | null;
  readonly community: CommunityCategory | null;
  readonly evidenceType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK" | "CANONICAL_REVIEWED_GUIDANCE";
  readonly isOfficialClosingCutoff: false;
  readonly evidenceStatus: "AVAILABLE" | "NO_HISTORICAL_DATA" | "HELD_NEEDS_REVIEW" | "UNSUPPORTED_YEAR";
  readonly reviewedCanonical: boolean;
  readonly sourceLocator: string | null;
}

export interface MentorWorkspaceContext {
  readonly schemaVersion: "m8.t04.v1";
  readonly activePage: AllowedMentorPage;
  readonly selectedCollegeCode: string | null;
  readonly selectedInstitutionType?: string | null;
  readonly selectedBranchCode: string | null;
  readonly activeYear: number;
  readonly yearAvailable: boolean;
  readonly round: AllotmentRoundOrAll;
  readonly community: CommunityCategory;
  readonly quota: QuotaStream;
  readonly evidenceState: "AVAILABLE" | "NO_HISTORICAL_DATA" | "HELD_NEEDS_REVIEW" | "NONE_SELECTED" | "UNSUPPORTED_YEAR";
  readonly historicalEvidenceRefs: readonly MentorProvenanceRecord[];
  readonly activeFilters: ActiveFilterContext;
  readonly shortlistIdsInOrder: readonly string[];
  readonly workspaceRevision: string;
}

export interface ConversationTurnRecord {
  readonly role: "student" | "mentor";
  readonly text: string;
  readonly status: MentorResponseStatus;
  /** Coarse static canonical topic label for privacy-safe follow-up continuity (no raw text or marks). */
  readonly topicLabel?: string;
}

export interface TemporaryConversationState {
  readonly maxTurns?: number;
  readonly preferences?: StudentPreferenceContext;
  readonly m9Search?: M9SearchState;
  readonly m9PendingTask?: M9PendingTask;
  readonly topicId: MentorTopicId;
  readonly turnCount: number;
  readonly recentTurns: readonly ConversationTurnRecord[];
  readonly clarificationState: "NONE" | "AWAITING_SELECTION" | "AWAITING_DETERMINISTIC_CONTEXT" | "TURN_LIMIT_REACHED";
  readonly compactSummary: string | null;
  readonly workspaceRevision: string;
  readonly stale: boolean;
  readonly resetTriggered: boolean;
}

export interface StudentPreferenceContext {
  readonly interests?: string;
  readonly strengths?: string;
  readonly concerns?: string;
  readonly location?: string;
  readonly constraints?: string;
  readonly preferredDistrict?: string;
  readonly branchInterest?: string;
  readonly collegeType?: string;
  readonly familyLocationConstraint?: string;
}

export interface SeparatedMentorContext {
  readonly governedWorkspace: MentorWorkspaceContext;
  readonly temporaryConversation: TemporaryConversationState;
  readonly explicitPreferences: StudentPreferenceContext;
  readonly effectiveRequest?: M9EffectiveRequest;
}

export interface GovernedRetrievalGroundingItem {
  readonly knowledgeId: string;
  readonly factFamily: string;
  readonly content: string;
  readonly sourceType: string;
  readonly sourceId: string;
  readonly effectiveYear: number | null;
  readonly yearClassification: "YEAR_SCOPED" | "TIMELESS_STATUTORY" | "UNCLEAR_HELD";
  readonly entityScope: "GLOBAL" | "COLLEGE" | "BRANCH" | "COLLEGE_BRANCH";
  readonly entityId: string;
  readonly governanceState: "APPROVED" | "STALE";
  readonly officialOrExplanatory: "OFFICIAL" | "EXPLANATORY";
  readonly provenance: {
    readonly sourceName: string;
    readonly sourceReference: string;
    readonly publisher: string;
    readonly publicationDate: string;
    readonly pageOrSection?: string | null;
  };
  readonly retrievalReason: string;
}

export interface MentorGroundingPacket {
  readonly schemaVersion: "m8.t04.v1";
  readonly topicId: MentorTopicId;
  readonly language: SupportedLanguage;
  readonly selectedEntities: readonly SelectedEvidenceSummary[];
  readonly provenanceRecords: readonly MentorProvenanceRecord[];
  readonly canonicalGuidance: readonly string[];
  readonly truthBoundary: string;
  readonly recentRelevantTurns: readonly ConversationTurnRecord[];
  readonly explicitPreferences: StudentPreferenceContext;
  readonly shortlistIdsInOrder: readonly string[];
  readonly practicalFacts?: readonly GovernedPracticalFact[];
  readonly retrievedKnowledge?: readonly GovernedRetrievalGroundingItem[];
  readonly retrievalStatus?:
    | "RETRIEVED"
    | "CONFLICTING"
    | "NO_GOVERNED_KNOWLEDGE"
    | "INVALID_KNOWLEDGE_CORPUS"
    | "NOT_INVOKED";
  readonly turnState: {
    readonly turnNumber: number;
    readonly maxTurns: number;
  };
}

export type MentorFallbackSource =
  | "PROVIDER_TIMEOUT"
  | "PROVIDER_HTTP_ERROR"
  | "MALFORMED_PROVIDER_OUTPUT"
  | "OUTPUT_VALIDATOR"
  | "ACTION_VALIDATOR"
  | "ORCHESTRATION"
  | "OTHER";

export type MentorResponseClassification =
  | "DETERMINISTIC"
  | "REVIEWED_EDUCATIONAL"
  | "AI_MOCK"
  | "AI_LIVE"
  | "FALLBACK";

export interface MentorStageTelemetry {
  readonly invoked: boolean;
  readonly model: string | null;
  readonly attempts: number;
  readonly succeeded: number;
  readonly failed: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly latencyMs: number;
  readonly estimatedCostInr: number;
  readonly contribution: string;
  readonly bypassReason?: string | null;
}

export interface MentorAdaptiveTelemetry {
  readonly responseClassification: MentorResponseClassification;
  readonly interpretation: MentorStageTelemetry;
  readonly generation: MentorStageTelemetry;
  readonly fallbackUsed: boolean;
  readonly fallbackReason: string | null;
  readonly validatedIntent?: string | null;
  readonly selectedTools?: readonly string[];
  readonly legacyOverrideDetected?: boolean;
  readonly planToolAligned?: boolean;
  readonly planDiscrepancy?: string | null;
}

export type MentorEvidenceStatus = "verified" | "reported" | "unknown" | "held" | "expired";

export type MentorStructuredPresentation = {
  readonly track: "tnea" | "tn_awareness";
  readonly title: string;
  readonly summary: string;
  /** Optional complete answer narrative retained when a compact structured view is also rendered. */
  readonly narrative?: string;
  readonly caveat?: string;
  readonly unknowns?: readonly string[];
  /** Optional expandable detail lines for aggregated missing/unverified disclosures. */
  readonly unknownDetails?: readonly string[];
  readonly nextStep?: string;
  readonly sources: readonly { readonly title: string; readonly locator?: string; readonly locators?: readonly string[]; readonly authority?: string; readonly cycle?: string; readonly url?: string }[];
} & (
  | { readonly kind: "historical_table"; readonly subjectLabel: string; readonly quotaLabel: string; readonly yearsLabel: string; readonly scopeDisclosure: string; readonly privacyNote?: string; readonly totalRecords?: number; readonly totalColleges?: number; readonly totalProgrammes?: number; readonly rows: readonly { readonly year: number; readonly category: string; readonly round: string; readonly value: string; readonly count?: number; readonly collegeLabel?: string; readonly programmeLabel?: string }[] }
  | { readonly kind: "comparison_factors"; readonly options: readonly { readonly id: string; readonly label: string; readonly badge?: string; readonly officialUrl?: string }[]; readonly factors: readonly { readonly factor: string; readonly values: readonly { readonly text: string; readonly status: MentorEvidenceStatus }[] }[]; readonly tradeOffs?: readonly string[]; readonly supportingHistory?: { readonly subjectLabel: string; readonly quotaLabel: string; readonly yearsLabel: string; readonly scopeDisclosure: string; readonly totalRecords?: number; readonly totalColleges?: number; readonly totalProgrammes?: number; readonly rows: readonly { readonly year: number; readonly category: string; readonly round: string; readonly value: string; readonly count?: number; readonly collegeLabel?: string; readonly programmeLabel?: string }[] } }
  | { readonly kind: "awareness_cards"; readonly cards: readonly { readonly id: string; readonly title: string; readonly subtitle: string; readonly officialUrl?: string; readonly accessBadge: "Deep lookup live" | "Official portal" | "Helpline / Scheme" }[] }
  | { readonly kind: "guided_explanation"; readonly points: readonly string[] }
);

export interface MentorResponse {
  readonly status: "ok" | "disabled" | "blocked" | "error";
  readonly responseStatus?: MentorResponseStatus;
  readonly mentorMode: MentorProviderMode;
  readonly providerMode?: MentorProviderMode;
  readonly explanationSource?: ExplanationSource;
  readonly answerPolicy?: "GOVERNED_DETERMINISTIC" | "REVIEWED_EDUCATIONAL" | "CLARIFICATION" | "LLM_GROUNDED_EXPLANATION" | "UNKNOWN_VERIFICATION_REQUIRED";
  /** M9 evidence scope represented in the reply; absent means the legacy route supplied none. */
  readonly evidenceCategories?: readonly ("VERIFIED" | "GENERAL_GUIDANCE" | "UNKNOWN")[];
  readonly provider: MentorProviderName | "none";
  readonly route: MentorRouteType;
  readonly contextOutcome: ContextResolutionOutcome;
  readonly language: SupportedLanguage;
  readonly disclosure: string;
  readonly provenance: string;
  readonly reply: string;
  readonly presentation?: MentorStructuredPresentation;
  readonly contextCount: number;
  readonly provenanceRecords?: readonly MentorProvenanceRecord[];
  readonly suggestedActions?: readonly MentorSiteAction[];
  readonly suggestedFollowUps?: readonly string[];
  readonly officialEscalation?: OfficialEscalation | null;
  readonly conversationState?: TemporaryConversationState;
  readonly groundingPacket?: MentorGroundingPacket;
  readonly fallbackSource?: MentorFallbackSource | null;
  readonly validatorError?: { readonly category: string; readonly detail: string } | null;
  readonly m9Effective?: Pick<M9EffectiveRequest, "intent" | "activeSearch" | "operations" | "explicitCurrentFilters">;
  readonly adaptiveTelemetry?: MentorAdaptiveTelemetry;
}

export const MAX_MENTOR_ACTIONS_PER_RESPONSE = 3;
export const MAX_CONVERSATION_TURNS = 3;

export interface MentorProviderRequest {
  readonly payload: LlmContextPayload;
  readonly groundingPacket: MentorGroundingPacket;
}

export interface MentorProviderResult {
  readonly reply: string;
  readonly model?: string;
  readonly usage?: {
    readonly inputTokens?: number;
    readonly outputTokens?: number;
  };
}

export interface MentorExplanationProvider {
  readonly name: string;
  explain(request: MentorProviderRequest): Promise<MentorProviderResult>;
}

export interface MentorProvider {
  readonly name: MentorProviderName;
  explain(context: BoundedExplanationContext, question: string): string;
}

export interface LlmOfferingContextEntry {
  readonly order: number;
  readonly college_code: string;
  readonly college_name: string;
  readonly district: string;
  readonly institution_type?: string;
  readonly branch_code: string;
  readonly branch_name: string;
  readonly evidence_type: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK";
  readonly is_official_closing_cutoff: false;
  readonly round: AllotmentRoundOrAll;
  readonly quota: QuotaStream;
  readonly community: CommunityCategory;
  readonly evidence_state: "AVAILABLE" | "NO_HISTORICAL_DATA" | "HELD_NEEDS_REVIEW";
  readonly observed_marks: Readonly<Record<string, number | null>>;
  readonly hold_notice: string | null;
}

export type PracticalFactType =
  | "INSTITUTION_TYPE"
  | "DISTRICT"
  | "BRANCH_PROGRAMME"
  | "HISTORICAL_ALLOTMENT"
  | "TUITION_FEE"
  | "SPECIAL_FEE"
  | "HOSTEL_FEE"
  | "SCHOLARSHIP"
  | "PLACEMENT_PERCENTAGE"
  | "NUMBER_PLACED"
  | "MEDIAN_OR_AVERAGE_PACKAGE"
  | "TOP_RECRUITERS"
  | "AUTONOMY"
  | "AFFILIATION"
  | "AICTE"
  | "NBA"
  | "NAAC"
  | "NIRF"
  | "MINORITY_STATUS"
  | "VACANCY";

export type PracticalFactTruthState = "VERIFIED" | "BOUNDED_GENERAL" | "UNAVAILABLE";
export type PracticalFactReviewState = "APPROVED" | "HELD" | "UNREVIEWED";

export interface GovernedPracticalFact {
  readonly fact_type: PracticalFactType;
  readonly value: string | number | boolean;
  readonly entity_id: string;
  readonly source_type:
    | "COHORT_METADATA"
    | "DOTE_ALLOTMENT_CSV"
    | "OFFICIAL_FEE_SCHEDULE"
    | "NIRF_OR_INSTITUTION_REPORT"
    | "OFFICIAL_TNEA_CIRCULAR"
    | "INSTITUTION_APPROVAL_RECORD";
  readonly source_reference: string;
  readonly source_year: number | null;
  readonly review_state: PracticalFactReviewState;
  readonly truth_state: PracticalFactTruthState;
  readonly locator?: string | null;
}

export interface ContinuityTurnCue {
  readonly turn: number;
  readonly intent_cue:
    | "BRANCH_EXPLANATION"
    | "RESULT_EXPLANATION"
    | "COMPARISON"
    | "SIMPLER_EXPLANATION"
    | "PARENT_EXPLANATION"
    | "LANGUAGE_SWITCH"
    | "FOLLOWUP_WHY"
    | "CAREER_SOFTWARE_FOLLOWUP"
    | "UNSUPPORTED_CLAIM_FOLLOWUP"
    | "CONFLICTING_CUTOFF_FOLLOWUP"
    | "GENERAL_FOLLOWUP";
  readonly style_requested?: "simpler" | "parent_friendly" | "tamil" | "english";
  readonly referenced_canonical_ids?: readonly string[];
  readonly mentioned_branch_codes?: readonly string[];
  readonly prior_mentor_topic?: string;
  /** Coarse static canonical topic label (never raw student text or numbers). */
  readonly topic_label?: string;
}

export interface UntrustedConversationContext {
  readonly authoritative: false;
  readonly continuity_only: true;
  readonly active_turn_count: number;
  readonly prior_cues: readonly ContinuityTurnCue[];
}

export interface M9DirectoryCollegeSummary {
  readonly college_code: string;
  readonly college_name: string;
  readonly district: string;
  readonly institution_type: string;
  readonly matching_branches: readonly string[];
}

export interface M9ApprovedBranchOverview {
  readonly code: string;
  readonly title: string;
  readonly overview: string;
  readonly source: string;
}

export interface LlmContextPayload {
  readonly student_preferences?: StudentPreferenceContext;
  readonly intent: MentorIntent;
  readonly language: SupportedLanguage;
  readonly student_question: string;
  readonly selected_offerings: readonly LlmOfferingContextEntry[];
  readonly shortlist_order_immutable: readonly string[];
  readonly practical_facts?: readonly GovernedPracticalFact[];
  readonly retrieved_knowledge?: readonly GovernedRetrievalGroundingItem[];
  readonly directory_matches?: readonly M9DirectoryCollegeSummary[];
  readonly branch_overviews?: readonly M9ApprovedBranchOverview[];
  /** Validated, non-sensitive adaptive interpretation; never contains marks, rank or community values. */
  readonly adaptive_request_interpretation?: {
    readonly activeTrack?: string;
    readonly learnerStage?: string;
    readonly primaryIntent: string;
    readonly secondaryIntents: readonly string[];
    readonly requestedEntities: {
      readonly collegeCodes: readonly string[];
      readonly ambiguousCollegeAliases: readonly string[];
      readonly branchCodes: readonly string[];
    };
    readonly publicFilters: Readonly<Record<string, unknown>>;
    readonly contextReference: string;
    readonly topicTransition: string;
    readonly clarificationRequirement: Readonly<Record<string, unknown>>;
    readonly requiredEvidenceTypes: readonly string[];
    readonly responseComplexity: string;
    readonly recommendedResponseMode: string;
  };
  readonly untrusted_conversation_context?: UntrustedConversationContext;
  readonly truth_boundary: string;
}

export interface LlmProviderResult {
  readonly reply: string;
  readonly model?: string;
  readonly usage?: {
    readonly inputTokens?: number;
    readonly outputTokens?: number;
  };
}

export interface LlmExplanationProvider {
  readonly name: MentorProviderName;
  explainWithContract(payload: LlmContextPayload): Promise<LlmProviderResult>;
}

export interface MentorConfig {
  readonly enabled: boolean;
  readonly provider: MentorProviderName;
  readonly configError: string | null;
}

export const MAX_QUESTION_LENGTH = 280;
export const MAX_CONTEXT_IDS = 6;
export const MAX_RESPONSE_LENGTH = 900;
/** Explicit ceiling for a fully validated grounded comparison explanation. */
export const MAX_GROUNDED_COMPARISON_EXPLANATION_LENGTH = 1800;
export const MAX_MENTOR_BODY_BYTES = 8192;
