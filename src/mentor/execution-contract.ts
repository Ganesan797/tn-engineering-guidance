/**
 * Authoritative Request-to-Response Execution Contract & Shared Conformance Boundary.
 *
 * Consolidates validated Stage-1 interpretation, explicit vs. inherited entities,
 * cached discovery isolation, governed filters, compound knowledge/pathway obligations,
 * and post-execution conformance checks so downstream tools and fallback paths execute
 * one contract cleanly without silent overrides.
 */
import { COHORT_300_METADATA } from "../m5/cohort-metadata.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import {
  scrubSensitiveInputsForLlm,
  MAX_REQUESTED_PROGRAMMES,
  type ActiveGuidanceTrack,
  type LearnerStage,
  type StudentRequestInterpretation,
} from "./adaptive-orchestration.ts";
import { extractM9TurnSignals } from "./m9-handoff.ts";
import { listTrackPortalCardsForDomains } from "./evidence-registry.ts";
import { completeRequestedOfficialKnowledge, type OfficialKnowledgeId } from "./official-tnea-knowledge.ts";
import { recordServerTurn } from "./session-store.ts";
import type {
  M9SearchState,
  MentorComparisonContext,
  MentorComparisonOptionState,
  MentorHistoricalContext,
  MentorResponseStatus,
  MentorSiteAction,
  MentorStructuredPresentation,
  OfficialEscalation,
  SubjectEligibilityContext,
  TemporaryConversationState,
} from "./types.ts";

export type PreferredRecoveryMode =
  | "SHORTLIST_DECISION"
  | "TRACK_B_COMPOSED"
  | "COMPARISON_SNAPSHOT"
  | "MULTI_KNOWLEDGE"
  | "PRACTICAL_OR_BRANCH"
  | "NEUTRAL_TRANSPORT_FALLBACK";

export type ContractOperation =
  | "HISTORICAL_RETRIEVAL"
  | "COLLEGE_PROGRAMME_COMPARISON"
  | "AFFORDABILITY_GUIDANCE";

export interface NormalizedExecutionContract {
  /** The ordered, validated work to perform for this turn. */
  readonly execution: {
    readonly requiredOperations: readonly ContractOperation[];
    readonly publicContext: {
      readonly historical: "SET" | "REPLACE" | "KEEP" | "CLEAR";
      readonly comparison: "SET" | "REPLACE" | "KEEP" | "CLEAR";
    };
  };
  readonly task: {
    readonly primaryTask: string;
    readonly secondaryTasks: readonly string[];
    readonly activeTrack: ActiveGuidanceTrack;
    readonly learnerStage: LearnerStage;
    readonly turnLanguage: SupportedLanguage;
  };
  readonly entities: {
    readonly explicitTurnColleges: readonly string[];
    readonly inheritedSelectedColleges: readonly string[];
    readonly cachedDiscoveryColleges: readonly string[];
    readonly effectiveTargetColleges: readonly string[];
    readonly explicitBranchCodes: readonly string[];
    readonly effectiveBranchCodes: readonly string[];
    readonly ambiguousCollegeAliases: readonly string[];
    readonly hasUnresolvedInstitution: boolean;
  };
  readonly discoveryScopeAndFilters: {
    readonly districts: readonly string[];
    readonly institutionTypes: readonly string[];
    readonly hasExplicitTypeRefinement: boolean;
    readonly districtWasReplaced: boolean;
    readonly branchFilter?: string;
    readonly quota: "GENERAL_ACADEMIC" | "GOVT_SCHOOL_7_5";
    readonly years: readonly number[];
    readonly unsupportedYears: readonly number[];
    readonly rounds: "ALL" | readonly ("ROUND_1" | "ROUND_2" | "ROUND_3")[];
  };
  readonly requestedTopicsAndPathways: {
    readonly knowledgeUnitIds: readonly OfficialKnowledgeId[];
    readonly trackBPathwayIds: readonly string[];
    readonly asksHostelOrMess: boolean;
  };
  readonly applicabilityConstraints: {
    readonly subjectEligibilityContext?: SubjectEligibilityContext;
    readonly lockedToNonEngineeringTrack: boolean;
    readonly explicitNonEngineeringChoice: boolean;
    readonly stripTneaPortalAccess: boolean;
  };
  readonly obligations: {
    readonly mustFilterInstitutionTypes: boolean;
    readonly requestedKnowledgeIds: readonly OfficialKnowledgeId[];
    readonly requestedAssistanceIds: readonly OfficialKnowledgeId[];
    readonly requestedBranchCodes: readonly string[];
    readonly omittedRequestedProgrammeCount: number;
    readonly mustIncludeShortlistReview: boolean;
    readonly mustIncludeTrackBComparison: boolean;
    readonly mustIncludeTrackBPlanOrScholarship: boolean;
    readonly mustDiscloseUnverifiedSchedule: boolean;
    readonly needsContextualReasoning: boolean;
    readonly preferredRecoveryMode: PreferredRecoveryMode;
  };
}

export function institutionMatchesTypes(
  institutionType: string | undefined,
  allowedTypes: readonly string[]
): boolean {
  if (allowedTypes.length === 0) return true;
  if (!institutionType) return false;
  return allowedTypes.some((allowed) =>
    allowed === "GOVERNMENT"
      ? institutionType === "GOVERNMENT" ||
        institutionType === "UNIVERSITY" ||
        institutionType === "CONSTITUENT"
      : institutionType === allowed
  );
}

export interface BuildExecutionContractParams {
  readonly interpretation: StudentRequestInterpretation;
  readonly rawQuestion: string;
  readonly turnLanguage: SupportedLanguage;
  readonly explicitTurnColleges: readonly string[];
  readonly explicitInstTypesInTurn: readonly string[];
  readonly priorComparisonOptions?: readonly MentorComparisonOptionState[];
  readonly priorHistoricalContext?: MentorHistoricalContext;
  readonly priorTrackBPathways?: readonly string[];
  readonly priorActiveTrack?: ActiveGuidanceTrack;
  readonly activeEligibilityCtx?: SubjectEligibilityContext;
  readonly lockedToNonEngineeringTrack: boolean;
  readonly interpTrackBCrossStream: boolean;
  readonly hasUnresolvedInstitution: boolean;
  readonly comparisonRequested?: boolean;
  readonly shortlistIdsInOrder: readonly string[];
  readonly knowledgeUnitIds: readonly OfficialKnowledgeId[];
  readonly availableYears: readonly number[];
  readonly asksPreviousYear?: boolean;
}

export function requestsCounsellingSchedule(question: string): boolean {
  return /\b(?:counselling|counseling|allotment|supplementary)\b.{0,48}\b(?:schedules?|dates?|deadlines?|when|round\s+dates?|starts?|begins?|opens?|commences?)\b|\b(?:schedules?|dates?|deadlines?|when)\b.{0,48}\b(?:counselling|counseling|allotment|supplementary|round)\b|கலந்தாய்வு.{0,48}(?:தேதி|அட்டவணை|எப்போது|தொடங்)|(?:தேதி|அட்டவணை|எப்போது).{0,48}கலந்தாய்வு/i.test(question);
}

export function buildNormalizedExecutionContract(
  params: BuildExecutionContractParams
): NormalizedExecutionContract {
  const s = params.interpretation;
  const isReset = s.topicTransition === "RESET_NEW_TOPIC";

  const interpretedDistricts = [
    ...new Set([
      ...(s.publicFilters.districts ?? []),
      ...(s.publicFilters.district ? [s.publicFilters.district] : []),
    ]),
  ];
  const priorDistricts = isReset
    ? []
    : [
        ...new Set([
          ...(params.priorHistoricalContext?.districts ?? []),
          ...(params.priorHistoricalContext?.district ? [params.priorHistoricalContext.district] : []),
        ]),
      ];
  const districts =
    interpretedDistricts.length > 0 ? interpretedDistricts : priorDistricts;
  const districtWasReplaced = Boolean(
    interpretedDistricts.length > 0 &&
      priorDistricts.length > 0 &&
      interpretedDistricts.join(",") !== priorDistricts.join(",")
  );

  const hasExplicitTypeRefinement =
    params.explicitInstTypesInTurn.length > 0 ||
    (s.publicFilters.institutionTypes?.length ?? 0) > 0 ||
    Boolean(s.publicFilters.institutionType);

  const priorInstTypes = isReset
    ? []
    : [
        ...new Set([
          ...(params.priorHistoricalContext?.institutionTypes ?? []),
          ...(params.priorHistoricalContext?.institutionType
            ? [params.priorHistoricalContext.institutionType]
            : []),
        ]),
      ];
  const institutionTypes = hasExplicitTypeRefinement
    ? [
        ...new Set([
          ...params.explicitInstTypesInTurn,
          ...(s.publicFilters.institutionTypes ?? []),
          ...(s.publicFilters.institutionType ? [s.publicFilters.institutionType] : []),
        ]),
      ]
    : priorInstTypes;

  // Separate explicit/comparison selections from cached multi-college district discovery results
  const priorColleges = isReset ? [] : [...(params.priorHistoricalContext?.collegeCodes ?? [])];
  const priorLooksLikeDiscoveryCache = Boolean(
    !isReset &&
      params.priorHistoricalContext &&
      (params.priorHistoricalContext.isDistrictDiscoveryScope === true ||
        ((params.priorHistoricalContext.districts?.length ?? 0) > 0 && priorColleges.length > 2) ||
        priorColleges.length > 5)
  );
  const comparisonColleges =
    !isReset && (params.priorComparisonOptions?.length ?? 0) >= 2
      ? [
          ...new Set(
            (params.priorComparisonOptions ?? [])
              .map((o) => o.collegeCode)
              .filter((c): c is string => Boolean(c && COHORT_300_METADATA[c]))
          ),
        ]
      : [];

  let inheritedSelectedColleges: readonly string[] = [];
  let cachedDiscoveryColleges: readonly string[] = [];
  if (!isReset && params.explicitTurnColleges.length === 0 && !districtWasReplaced) {
    if (comparisonColleges.length >= 2) {
      inheritedSelectedColleges = comparisonColleges;
    } else if (priorLooksLikeDiscoveryCache || (hasExplicitTypeRefinement && priorDistricts.length > 0)) {
      cachedDiscoveryColleges = priorColleges;
    } else if (
      priorColleges.length > 0 &&
      (s.contextReference === "FOLLOW_UP_MODIFICATION" || s.primaryIntent === "HISTORICAL_ADMISSION_QUERY")
    ) {
      inheritedSelectedColleges = priorColleges.filter((c) => Boolean(COHORT_300_METADATA[c]));
    }
  }

  const effectiveTargetColleges =
    params.explicitTurnColleges.length > 0
      ? params.explicitTurnColleges
      : inheritedSelectedColleges;

  const allExplicitBranchCodes = [...new Set([
    ...s.requestedEntities.branchCodes,
    ...(s.publicFilters.branchCodes ?? []),
    ...extractM9TurnSignals(params.rawQuestion).programmeCodes,
  ])];
  const omittedRequestedProgrammeCount = Math.max(
    s.requestedEntities.branchLimitExceeded ?? 0,
    allExplicitBranchCodes.length - MAX_REQUESTED_PROGRAMMES,
  );
  const explicitBranchCodes = allExplicitBranchCodes.slice(0, MAX_REQUESTED_PROGRAMMES);
  const priorBranchCodes = isReset
    ? []
    : [...new Set([
        ...(params.priorHistoricalContext?.branchCodes ?? []),
        ...(params.priorHistoricalContext?.branch ? [params.priorHistoricalContext.branch] : []),
      ])];
  const priorComparisonBranchCodes = isReset
    ? []
    : [...new Set((params.priorComparisonOptions ?? [])
        .map((option) => option.branchCode)
        .filter((code): code is string => Boolean(code && /^[A-Z0-9]{2,4}$/.test(code))))];
  const effectiveBranchCodes = explicitBranchCodes.length > 0
    ? explicitBranchCodes
    : (s.primaryIntent === "HISTORICAL_ADMISSION_QUERY" ||
        s.primaryIntent === "MISSING_HISTORICAL_RECORD_EXPLANATION" ||
        s.primaryIntent === "COLLEGE_OR_BRANCH_COMPARISON" ||
        (s.contextReference === "FOLLOW_UP_MODIFICATION" && priorComparisonBranchCodes.length > 0))
      ? [...new Set([...priorBranchCodes, ...priorComparisonBranchCodes])].slice(0, MAX_REQUESTED_PROGRAMMES)
      : [];

  const activeTrack: ActiveGuidanceTrack =
    params.lockedToNonEngineeringTrack || params.interpTrackBCrossStream || s.activeTrack === "tn_awareness"
      ? "tn_awareness"
      : "tnea";

  const turnTrackB = extractM9TurnSignals(params.rawQuestion).pathwayIds;
  const retainedTrackB = isReset || activeTrack !== "tn_awareness"
    ? []
    : [...(params.priorTrackBPathways ?? [])];
  const trackBPathwayIds = turnTrackB.length > 0 ? turnTrackB : retainedTrackB;

  const explicitNonEngineeringChoice = Boolean(
    activeTrack === "tn_awareness" &&
      (/\b(?:without\s+engineering|engineering\s+(?:venam|vendaam|vendam|illa|illama)|non[- ]engineering)\b|பொறியியல்\s*(?:வேண்டாம்|இல்லாமல்)/i.test(
        params.rawQuestion
      ) ||
        !/\b(?:engineering|tnea|b\.?\s*e|b\.?\s*tech)\b|பொறியியல்/i.test(params.rawQuestion))
  );
  const isIneligibleForTnea =
    params.activeEligibilityCtx === "BIO_NO_MATH" ||
    params.activeEligibilityCtx === "COMMERCE_ARTS";
  const stripTneaPortalAccess = isIneligibleForTnea || explicitNonEngineeringChoice;

  const shortlistCue =
    /\b(?:shortlist|choice\s*list|choice\s*order|choice\s*planner|arrange|organize|prepare)\b|விருப்பப்?\s*பட்டியல்|வரிசைப்படுத்து|ஒழுங்குபடுத்த/i.test(
      params.rawQuestion
    );
  const mustIncludeShortlistReview = Boolean(
    activeTrack === "tnea" &&
      !stripTneaPortalAccess &&
      s.primaryIntent === "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION" &&
      shortlistCue &&
      (comparisonColleges.length >= 1 || params.shortlistIdsInOrder.length > 0)
  );

  const trackBCompareCue =
    /\b(?:compare|versus|vs\.?|difference|differ|scope|career)\b|ஒப்பி|வித்தியாசம்|வேறுபாடு/i.test(
      params.rawQuestion
    );
  const trackBPlanCue =
    /\b(?:budget|low\s+income|income\s+kammi|family\s+budget|scholarship|concession|stipend|government\s+(?:college|institution)|govt\.?\s+(?:college|institution)|step[- ]?by[- ]?step|checklist|action\s+plan|how\s+to\s+(?:explore|apply)|official\s+(?:portals?|sites?)|fees?)\b|குடும்ப\s*பட்ஜெட்|பட்ஜெட்\s*குறைவு|குறைந்த\s*செலவு|அரசு\s*கல்லூரி|உதவித்தொகை|சலுகை|படிப்படியாக|அதிகாரப்பூர்வ\s*தள/i.test(
      params.rawQuestion
    );

  const branchFilter = effectiveBranchCodes[0];

  const quota: "GENERAL_ACADEMIC" | "GOVT_SCHOOL_7_5" =
    s.publicFilters.quota ??
    (isReset ? undefined : params.priorHistoricalContext?.quota) ??
    "GENERAL_ACADEMIC";

  const latestYear = params.availableYears.length > 0 ? Math.max(...params.availableYears) : 2026;
  const years =
    (s.publicFilters.years?.length ?? 0) > 0 || (s.publicFilters.unsupportedYears?.length ?? 0) > 0
      ? [...(s.publicFilters.years ?? [])]
      : params.asksPreviousYear
        ? [latestYear]
        : !isReset && (params.priorHistoricalContext?.years?.length ?? 0) > 0
          ? [...params.priorHistoricalContext!.years!]
          : !branchFilter && effectiveTargetColleges.length > 0
            ? [latestYear]
            : [...params.availableYears];

  const rawRounds =
    s.publicFilters.rounds ??
    (isReset ? undefined : params.priorHistoricalContext?.rounds) ??
    ("ALL" as const);
  const rounds: "ALL" | readonly ("ROUND_1" | "ROUND_2" | "ROUND_3")[] =
    rawRounds === "ALL"
      ? "ALL"
      : rawRounds.filter(
          (r): r is "ROUND_1" | "ROUND_2" | "ROUND_3" =>
            r === "ROUND_1" || r === "ROUND_2" || r === "ROUND_3"
        );

  const asksHostelOrMess = /\b(?:hostel|mess)\b|விடுதி|உணவு/i.test(params.rawQuestion);
  const asksSpecificSchedule = requestsCounsellingSchedule(params.rawQuestion);
  const needsContextualReasoning =
    /\b(?:day[- ]?scholar|commut(?:e|ing)|daily\s+bus|travel\s+from\s+home|bus[- ]?la|hostel\s+thevai\s+illai)\b|வீட்டிலிருந்தே|பஸ்ல|தினசரி\s*(?:பயணம்|பேருந்து)|விடுதி\s*(?:தேவை\s*இல்லை|வேண்டாம்)/i.test(params.rawQuestion);
  const requestedIntents = new Set([s.primaryIntent, ...s.secondaryIntents]);
  // Evidence requirements cannot introduce an operation the student did not request.
  const hasHistoricalIntent = requestedIntents.has("HISTORICAL_ADMISSION_QUERY");
  const hasAffordabilityIntent =
    requestedIntents.has("SCHOLARSHIP_OR_AFFORDABILITY") ||
    /\b(?:fee|fees|tuition|hostel|mess|cost|affordability|scholarship|concession|budget)\b|கட்டணம்|விடுதி|செலவு|உதவித்தொகை/i.test(params.rawQuestion);
  const hasComparisonIntent =
    requestedIntents.has("COLLEGE_OR_BRANCH_COMPARISON") ||
    Boolean(params.comparisonRequested) ||
    (hasAffordabilityIntent && comparisonColleges.length >= 2) ||
    (!isReset && comparisonColleges.length >= 2 &&
      s.contextReference === "FOLLOW_UP_MODIFICATION" &&
      (Boolean(s.publicFilters.quota) ||
        (s.publicFilters.years?.length ?? 0) > 0 ||
        (s.publicFilters.rounds !== undefined) ||
        (s.publicFilters.branchCodes?.length ?? 0) > 0));
  const requiredOperations: ContractOperation[] = [];
  if (hasHistoricalIntent) requiredOperations.push("HISTORICAL_RETRIEVAL");
  if (hasComparisonIntent) requiredOperations.push("COLLEGE_PROGRAMME_COMPARISON");
  if (hasAffordabilityIntent && (hasComparisonIntent || requestedIntents.has("PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION"))) {
    requiredOperations.push("AFFORDABILITY_GUIDANCE");
  }
  const mustIncludeTrackBComparison = Boolean(
    activeTrack === "tn_awareness" &&
      trackBPathwayIds.length >= 2 &&
      (trackBCompareCue || Boolean(params.comparisonRequested))
  );
  const mustIncludeTrackBPlanOrScholarship = Boolean(
    activeTrack === "tn_awareness" && trackBPlanCue
  );

  const preferredRecoveryMode: PreferredRecoveryMode = mustIncludeShortlistReview
    ? "SHORTLIST_DECISION"
    : activeTrack === "tn_awareness" &&
        (mustIncludeTrackBComparison || mustIncludeTrackBPlanOrScholarship || trackBPathwayIds.length > 0)
      ? "TRACK_B_COMPOSED"
      : params.knowledgeUnitIds.length >= 2
        ? "MULTI_KNOWLEDGE"
        : comparisonColleges.length >= 2
          ? "COMPARISON_SNAPSHOT"
          : "PRACTICAL_OR_BRANCH";

  return {
    execution: {
      requiredOperations,
      publicContext: {
        historical: isReset
          ? "CLEAR"
          : hasHistoricalIntent
            ? params.priorHistoricalContext ? "REPLACE" : "SET"
            : "KEEP",
        comparison: isReset
          ? "CLEAR"
          : hasComparisonIntent
            ? (comparisonColleges.length > 0 ? "REPLACE" : "SET")
            : "KEEP",
      },
    },
    task: {
      primaryTask: s.primaryIntent,
      secondaryTasks: s.secondaryIntents,
      activeTrack,
      learnerStage: s.learnerStage,
      turnLanguage: params.turnLanguage,
    },
    entities: {
      explicitTurnColleges: params.explicitTurnColleges,
      inheritedSelectedColleges,
      cachedDiscoveryColleges,
      effectiveTargetColleges,
      explicitBranchCodes: s.requestedEntities.branchCodes,
      effectiveBranchCodes,
      ambiguousCollegeAliases: s.requestedEntities.ambiguousCollegeAliases,
      hasUnresolvedInstitution: params.hasUnresolvedInstitution,
    },
    discoveryScopeAndFilters: {
      districts,
      institutionTypes,
      hasExplicitTypeRefinement,
      districtWasReplaced,
      branchFilter,
      quota,
      years,
      unsupportedYears: s.publicFilters.unsupportedYears ?? [],
      rounds,
    },
    requestedTopicsAndPathways: {
      knowledgeUnitIds: params.knowledgeUnitIds,
      trackBPathwayIds,
      asksHostelOrMess,
    },
    applicabilityConstraints: {
      subjectEligibilityContext: params.activeEligibilityCtx,
      lockedToNonEngineeringTrack: params.lockedToNonEngineeringTrack,
      explicitNonEngineeringChoice,
      stripTneaPortalAccess,
    },
    obligations: {
      mustFilterInstitutionTypes: institutionTypes.length > 0,
      requestedKnowledgeIds: params.knowledgeUnitIds,
      requestedAssistanceIds: params.knowledgeUnitIds.filter((id) =>
        id === "K07" || id === "K08" || id === "K09" || id === "K10"
      ),
      requestedBranchCodes: effectiveBranchCodes,
      omittedRequestedProgrammeCount,
      mustIncludeShortlistReview,
      mustIncludeTrackBComparison,
      mustIncludeTrackBPlanOrScholarship,
      mustDiscloseUnverifiedSchedule: asksSpecificSchedule,
      needsContextualReasoning,
      preferredRecoveryMode,
    },
  };
}

/**
 * Shared Response Conformance Boundary executed on every response path before returning:
 * validates structured tables, portal applicability, Track-B pathway coverage, and
 * compound knowledge completeness against NormalizedExecutionContract.
 */
export function enforceResponseConformanceBoundary(params: {
  readonly contract: NormalizedExecutionContract | null;
  readonly language: SupportedLanguage;
  readonly isNonFatalTransportFallback?: boolean;
  readonly rawQuestion: string;
  readonly candidate: {
    readonly replyText: string;
    readonly presentationData: MentorStructuredPresentation | undefined;
    readonly actionsData: MentorSiteAction[];
    readonly escalationData: OfficialEscalation | null;
  };
}): {
  readonly safeReply: string;
  readonly safePresentation: MentorStructuredPresentation | undefined;
  readonly safeActions: MentorSiteAction[];
  readonly safeEscalation: OfficialEscalation | null;
} {
  const { contract, language, candidate } = params;
  const ta = language === "ta";
  let safeReply = candidate.replyText;
  let safePresentation = candidate.presentationData;
  let safeActions = [...candidate.actionsData];
  let safeEscalation = candidate.escalationData;

  if (!contract) {
    return { safeReply, safePresentation, safeActions, safeEscalation };
  }

  if (contract.obligations.omittedRequestedProgrammeCount > 0) {
    const omitted = contract.obligations.omittedRequestedProgrammeCount;
    safeReply = `${safeReply.trim()}\n\n${ta
      ? `ஒரு தேடலில் அதிகபட்சம் ${MAX_REQUESTED_PROGRAMMES} பிரிவுகளை மட்டுமே சரிபார்க்க முடியும்; மேலும் ${omitted} கேட்ட ${omitted === 1 ? "பிரிவு" : "பிரிவுகள்"} இந்த முடிவில் சேர்க்கப்படவில்லை. மீதமுள்ளவற்றைத் தனி தேடலாகக் கேளுங்கள்.`
      : `One lookup can verify up to ${MAX_REQUESTED_PROGRAMMES} programmes; ${omitted} additional requested ${omitted === 1 ? "programme was" : "programmes were"} not included. Ask for the remaining programme(s) in a separate lookup.`}`;
  }

  // The governed store does not publish future counselling schedules. Keep that
  // limitation visible when a schedule date is requested but the candidate answer
  // does not already contain an explicit verified date or limitation.
  if (contract.obligations.mustDiscloseUnverifiedSchedule) {
    const hasExplicitScheduleDate = /\b20\d{2}[-/.]\d{1,2}[-/.]\d{1,2}\b|\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}(?:,?\s+20\d{2})?\b|\b(?:Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+\d{1,2}(?:,?\s+20\d{2})?\b/i.test(safeReply);
    const alreadyDisclosedUnknown = /(?:cannot|can't|not|unverified|unavailable|unable to)\s+(?:verify|confirm|provide|find).{0,60}(?:schedule|date|deadline)|(?:schedule|date|deadline).{0,60}(?:not verified|unverified|not available|unknown)|சரிபார்க்க முடியாது.{0,60}(?:தேதி|அட்டவணை)/i.test(safeReply);
    if (!hasExplicitScheduleDate && !alreadyDisclosedUnknown) {
      const requestedScheduleYear = params.rawQuestion.match(/\b20\d{2}\b/)?.[0];
      safeReply = `${safeReply.trim()}\n\n${ta
        ? `${requestedScheduleYear ? `${requestedScheduleYear}-ஆம் ஆண்டுக்கான ` : ""}கலந்தாய்வு தேதிக்கான தற்போதைய அதிகாரப்பூர்வ அட்டவணை இங்கு சரிபார்க்கப்படவில்லை; வெளியிடப்பட்ட தேதியை TNEA அதிகாரப்பூர்வத் தளத்தில் உறுதிப்படுத்தவும்.`
        : `The ${requestedScheduleYear ? `${requestedScheduleYear} ` : "current official "}counselling schedule date is not verified here; confirm the published date on the official TNEA portal.`}`;
    }
  }

  // 1. Structured Historical Filter Fidelity: never let non-conforming college types appear when filtered
  if (
    contract.obligations.mustFilterInstitutionTypes &&
    contract.entities.explicitTurnColleges.length === 0 &&
    safePresentation?.kind === "historical_table"
  ) {
    const allowedTypes = contract.discoveryScopeAndFilters.institutionTypes;
    const extractRowCollegeCode = (label?: string): string | undefined =>
      label?.match(/\((\d{1,4})\)\s*$/)?.[1];
    const rowMatchesAllowed = (label?: string): boolean => {
      const code = extractRowCollegeCode(label);
      if (!code) return true;
      return institutionMatchesTypes(COHORT_300_METADATA[code]?.type, allowedTypes);
    };
    const filteredRows = safePresentation.rows.filter((row) => rowMatchesAllowed(row.collegeLabel));
    if (filteredRows.length !== safePresentation.rows.length) {
      const removedCollegeCodes = new Set(
        safePresentation.rows
          .filter((row) => !rowMatchesAllowed(row.collegeLabel))
          .map((row) => extractRowCollegeCode(row.collegeLabel))
          .filter((c): c is string => Boolean(c))
      );
      safePresentation = {
        ...safePresentation,
        rows: filteredRows,
        summary: `${filteredRows.length} governed row(s) [${allowedTypes.join(" + ")}]`,
      };
      if (removedCollegeCodes.size > 0) {
        safeReply = safeReply
          .split("\n")
          .filter((line) => {
            const codeMatch = line.match(/^•\s+.*?\((\d{1,4})\)\s+—/);
            return !codeMatch || !removedCollegeCodes.has(codeMatch[1]!);
          })
          .join("\n");
      }
    }
  }

  // 2. Pathway Applicability & TNEA Portal Stripping on ineligible or non-engineering opt-out turns
  const isBioNoMath = contract.applicabilityConstraints.subjectEligibilityContext === "BIO_NO_MATH";
  const isCommerceArts = contract.applicabilityConstraints.subjectEligibilityContext === "COMMERCE_ARTS";
  const isTrackBAwareness = contract.task.activeTrack === "tn_awareness";
  const stripTneaPortalAccess = contract.applicabilityConstraints.stripTneaPortalAccess;

  if (
    stripTneaPortalAccess &&
    /tneaonline\.org/i.test(safeReply) &&
    /colleges\s*\/\s*choice\s*planner|அதிகாரப்பூர்வ\s*TNEA\s*விதிகள்|கல்லூரிப்\s*பட்டியல்\s*மற்றும்\s*கலந்தாய்வுத்\s*தகவல்களுக்கு/i.test(
      safeReply
    )
  ) {
    safeReply = isBioNoMath
      ? ta
        ? "கணிதம் இல்லாத உயிரியல் பாடப்பிரிவுக்கு, தமிழ்நாடு மருத்துவத் தேர்வு (tnmedicalselection.org), TNAU வேளாண்மை (tnau.ucanapply.com), அரசு கலை மற்றும் அறிவியல் (admissionportal.tngasa.in), மற்றும் பாலிடெக்னிக் (tnpoly.in) ஆகிய அதிகாரப்பூர்வத் தளங்களில் நேரடியாகத் தகுதியைச் சரிபார்க்கவும்."
        : "For Biology without Maths, verify current eligibility and admission notices directly on tnmedicalselection.org, tnau.ucanapply.com, admissionportal.tngasa.in, and tnpoly.in."
      : isCommerceArts
        ? ta
          ? "வணிகவியல் / கலைப் பிரிவுக்கு, அரசு கலை மற்றும் அறிவியல் கல்லூரிகள் (admissionportal.tngasa.in), சட்டப் படிப்புகள் (tndalu.ac.in), மற்றும் திறன் பயிற்சி (skilltraining.tn.gov.in) ஆகிய அதிகாரப்பூர்வத் தளங்களில் தகுதியைச் சரிபார்க்கவும்."
          : "For Commerce/Arts streams, verify current eligibility and applications directly on admissionportal.tngasa.in, www.tndalu.ac.in, and skilltraining.tn.gov.in."
        : ta
          ? "பொறியியல் அல்லாத படிப்புகளுக்கு tnmedicalselection.org, tnau.ucanapply.com, admissionportal.tngasa.in, tndalu.ac.in, மற்றும் tnpoly.in ஆகிய அதிகாரப்பூர்வத் தளங்களில் தகுதி மற்றும் சேர்க்கை விவரங்களைச் சரிபார்க்கவும்."
          : "For non-engineering pathways, verify current eligibility and admission details directly on tnmedicalselection.org, tnau.ucanapply.com, admissionportal.tngasa.in, www.tndalu.ac.in, and tnpoly.in.";
  }

  if (stripTneaPortalAccess && safePresentation) {
    const cleanSources = (safePresentation.sources ?? []).filter(
      (src) => !String(src.url ?? "").toLowerCase().includes("tneaonline.org")
    );
    if (safePresentation.kind === "awareness_cards") {
      safePresentation = {
        ...safePresentation,
        sources: cleanSources,
        cards: safePresentation.cards.filter(
          (card) =>
            card.id !== "tnea" &&
            !/tneaonline\.org|\bengineering\b|TNEA/i.test(`${card.officialUrl ?? ""} ${card.title}`)
        ),
      };
    } else {
      safePresentation = {
        ...safePresentation,
        sources: cleanSources,
      };
    }
  }

  // 3. Ensure Track-B Awareness cards always include explicitly requested domain portals
  if (
    isTrackBAwareness &&
    contract.requestedTopicsAndPathways.trackBPathwayIds.length > 0 &&
    safePresentation?.kind === "awareness_cards"
  ) {
    const expectedRecords = listTrackPortalCardsForDomains(
      "tn_awareness",
      contract.requestedTopicsAndPathways.trackBPathwayIds,
      "all",
      stripTneaPortalAccess
    );
    const existingIds = new Set(safePresentation.cards.map((c) => c.id));
    const missingCards = expectedRecords
      .filter((r) => !existingIds.has(r.entityId))
      .map((r) => ({
        id: r.entityId,
        title: r.label,
        subtitle: r.limitation ?? r.scope,
        officialUrl: r.officialUrl,
        accessBadge:
          r.dimension === "official_portal"
            ? ("Official portal" as const)
            : ("Helpline / Scheme" as const),
      }));
    if (missingCards.length > 0) {
      const mergedSources = new Map(
        safePresentation.sources.map((s) => [s.url ?? s.title, s] as const)
      );
      for (const rec of expectedRecords) {
        if (rec.officialUrl && !mergedSources.has(rec.officialUrl)) {
          mergedSources.set(rec.officialUrl, {
            title: rec.label,
            authority: rec.authority,
            cycle: rec.cycle,
            url: rec.officialUrl,
          });
        }
      }
      safePresentation = {
        ...safePresentation,
        cards: [...missingCards, ...safePresentation.cards],
        sources: [...mergedSources.values()],
      };
    }
  }

  // A scheme name or shared portal URL cannot establish that the explanation was delivered.
  // Track B keeps its own applicability-qualified scheme guidance.
  if (!params.isNonFatalTransportFallback && !isTrackBAwareness && !stripTneaPortalAccess) {
    const ids = contract.obligations.requestedKnowledgeIds;
    const isEvidenceTable = safePresentation?.kind === "historical_table" ||
      safePresentation?.kind === "comparison_factors";
    const applicable = !isEvidenceTable &&
        (ids.length >= 2 || contract.task.primaryTask === "SCHOLARSHIP_OR_AFFORDABILITY")
      ? ids
      : contract.obligations.requestedAssistanceIds;
    const displayed = safePresentation?.kind === "guided_explanation"
      ? [safePresentation.summary, ...safePresentation.points].join("\n\n")
      : safePresentation?.narrative ?? (safePresentation ? "" : safeReply);
    const supplemental = completeRequestedOfficialKnowledge(displayed, applicable, language);
    safeReply = completeRequestedOfficialKnowledge(safeReply, applicable, language);
    if (safePresentation && supplemental !== displayed) {
      safePresentation = safePresentation.kind === "guided_explanation"
        ? { ...safePresentation, points: [...safePresentation.points, supplemental.slice(displayed.length).trim()] }
        : { ...safePresentation, narrative: supplemental };
    }
  }

  safeActions = safeActions.filter((action) => {
    if (
      isTrackBAwareness &&
      (action.actionKind === "REQUEST_FILTER_VIEW" ||
        action.actionKind === "OPEN_SHORTLIST" ||
        action.actionKind === "OPEN_COLLEGE")
    ) {
      return false;
    }
    if (stripTneaPortalAccess) {
      const hay = `${action.displayLabel} ${Object.values(action.payload).join(" ")}`.toLowerCase();
      if (hay.includes("tneaonline.org") || /\btnea\b|choice\s*planner/i.test(action.displayLabel)) {
        return false;
      }
    }
    return true;
  });

  if (stripTneaPortalAccess && safeEscalation && /tneaonline\.org/i.test(safeEscalation.officialDestination)) {
    safeEscalation = null;
  }

  return { safeReply, safePresentation, safeActions, safeEscalation };
}

export interface ConversationStateCommitInput {
  readonly baseConversation: TemporaryConversationState;
  readonly requestM9Mode?: boolean;
  readonly responseStatus: MentorResponseStatus;
  readonly isGovernedRecovery?: boolean;
  readonly turnText: string;
  readonly replyText: string;
  readonly activeTrackUpdate?: ActiveGuidanceTrack;
  readonly subjectEligibilityUpdate?: SubjectEligibilityContext;
  readonly trackBPathwaysUpdate?: readonly string[] | null;
  readonly comparisonContextUpdate?: MentorComparisonContext | null;
  readonly historicalContextUpdate?: MentorHistoricalContext | null;
  readonly explicitCollegeCodes?: readonly string[];
  readonly activeTopicUpdate?: M9SearchState["activeTopic"] | null;
  readonly districtWasReplaced?: boolean;
  readonly suppressStaleSearch?: boolean;
  readonly isExplicitNewTopicReset?: boolean;
  readonly preferencesUpdate?: TemporaryConversationState["preferences"];
  readonly scrubSensitiveTurnText?: boolean;
}

function pickPublicHistoricalContext(
  ctx: MentorHistoricalContext
): MentorHistoricalContext {
  return {
    ...(ctx.collegeCodes?.length ? { collegeCodes: [...ctx.collegeCodes] } : {}),
    ...(ctx.isDistrictDiscoveryScope !== undefined ? { isDistrictDiscoveryScope: ctx.isDistrictDiscoveryScope } : {}),
    ...(ctx.district ? { district: ctx.district } : {}),
    ...(ctx.districts?.length ? { districts: [...ctx.districts] } : {}),
    ...(ctx.institutionType ? { institutionType: ctx.institutionType } : {}),
    ...(ctx.institutionTypes?.length ? { institutionTypes: [...ctx.institutionTypes] } : {}),
    ...(ctx.branch ? { branch: ctx.branch } : {}),
    ...(ctx.branchCodes?.length ? { branchCodes: [...ctx.branchCodes] } : {}),
    ...(ctx.quota ? { quota: ctx.quota } : {}),
    ...(ctx.years?.length ? { years: [...ctx.years] } : {}),
    ...(ctx.rounds ? { rounds: ctx.rounds === "ALL" ? "ALL" : [...ctx.rounds] } : {}),
  };
}

/**
 * Single shared conversation-state update contract for all structured responses:
 * - Branch-only comparisons (without inventing college identities)
 * - College and programme comparisons
 * - Historical filter refinements (never storing cutoffs, marks, or community)
 * - Track-B educational pathway comparisons and subject eligibility locks
 * - Deterministic, reviewed, grounded generated answers, and governed recovery
 */
export function commitTurnConversationState(
  input: ConversationStateCommitInput
): TemporaryConversationState {
  const safeTurnText =
    input.scrubSensitiveTurnText === false ||
    input.turnText === "[cutoff-comparison-handoff]" ||
    input.turnText === "[pending-task-resumed]"
      ? input.turnText
      : scrubSensitiveInputsForLlm(input.turnText).scrubbedText;

  if (!input.requestM9Mode) {
    return recordServerTurn(
      input.baseConversation,
      safeTurnText,
      input.replyText,
      input.responseStatus
    );
  }

  const isUnrecoveredFallback =
    input.responseStatus === "FALLBACK" && !input.isGovernedRecovery;
  if (isUnrecoveredFallback && !input.isExplicitNewTopicReset) {
    return recordServerTurn(
      input.baseConversation,
      safeTurnText,
      input.replyText,
      input.responseStatus
    );
  }

  const baseSearch: M9SearchState = input.isExplicitNewTopicReset
    ? {}
    : { ...(input.baseConversation.m9Search ?? {}) };
  const nextSearch: Record<string, unknown> = { ...baseSearch };

  const effectiveEligibility =
    input.subjectEligibilityUpdate ??
    (input.isExplicitNewTopicReset ? undefined : baseSearch.subjectEligibilityContext);
  if (effectiveEligibility) {
    nextSearch.subjectEligibilityContext = effectiveEligibility;
  }

  if (input.activeTrackUpdate === "tn_awareness") {
    nextSearch.activeTrack = "tn_awareness";
    const pathways =
      input.trackBPathwaysUpdate && input.trackBPathwaysUpdate.length > 0
        ? [...new Set(input.trackBPathwaysUpdate)]
        : input.trackBPathwaysUpdate === null
          ? undefined
          : baseSearch.trackBPathways;
    nextSearch.trackBPathways = pathways?.length ? pathways : undefined;
    nextSearch.district = undefined;
    nextSearch.districts = undefined;
    nextSearch.branch = undefined;
    nextSearch.institutionType = undefined;
    nextSearch.institutionTypes = undefined;
    nextSearch.lastCollegeCodes = undefined;
    nextSearch.comparisonContext = undefined;
    nextSearch.historicalContext = undefined;
    nextSearch.activeTopic = undefined;
  } else {
    if (input.activeTrackUpdate === "tnea") {
      nextSearch.activeTrack = "tnea";
      nextSearch.trackBPathways = undefined;
    }

    if (input.suppressStaleSearch) {
      nextSearch.lastCollegeCodes = undefined;
      nextSearch.comparisonContext = undefined;
      nextSearch.historicalContext = undefined;
    }

    if (input.comparisonContextUpdate === null) {
      nextSearch.comparisonContext = undefined;
      nextSearch.lastCollegeCodes = undefined;
    } else if (input.comparisonContextUpdate !== undefined) {
      nextSearch.comparisonContext = input.comparisonContextUpdate;
      const cmpColleges = [
        ...new Set(
          input.comparisonContextUpdate.options
            .map((o) => o.collegeCode)
            .filter((c): c is string => Boolean(c && COHORT_300_METADATA[c]))
        ),
      ];
      const cmpBranches = [
        ...new Set(
          input.comparisonContextUpdate.options
            .map((o) => o.branchCode)
            .filter((b): b is string => Boolean(b))
        ),
      ];
      if (cmpColleges.length > 0) {
        nextSearch.lastCollegeCodes = cmpColleges.slice(0, 2);
      } else {
        // Branch-only comparison: preserve zero invented college identities and clear stale college history
        nextSearch.lastCollegeCodes = undefined;
        if (input.historicalContextUpdate === undefined) {
          nextSearch.historicalContext = undefined;
        }
      }
      if (cmpBranches.length > 1 && input.historicalContextUpdate === undefined) {
        nextSearch.historicalContext = undefined;
      }
    } else if (
      input.explicitCollegeCodes?.length &&
      !input.suppressStaleSearch
    ) {
      nextSearch.lastCollegeCodes = input.explicitCollegeCodes.slice(0, 2);
    }

    if (input.historicalContextUpdate === null) {
      nextSearch.historicalContext = undefined;
    } else if (input.historicalContextUpdate !== undefined) {
      nextSearch.historicalContext = pickPublicHistoricalContext(input.historicalContextUpdate);
    }

    if (input.activeTopicUpdate === null) {
      nextSearch.activeTopic = undefined;
    } else if (input.activeTopicUpdate !== undefined) {
      nextSearch.activeTopic = input.activeTopicUpdate;
    }

    if (input.districtWasReplaced && !(input.explicitCollegeCodes?.length)) {
      nextSearch.lastCollegeCodes = undefined;
    }
  }

  const cleanSearch = Object.fromEntries(
    Object.entries(nextSearch).filter(([, value]) => value !== undefined)
  ) as M9SearchState;

  const convToSave: TemporaryConversationState = {
    ...input.baseConversation,
    ...(input.preferencesUpdate !== undefined ? { preferences: input.preferencesUpdate } : {}),
    m9Search: cleanSearch,
  };

  return recordServerTurn(
    convToSave,
    safeTurnText,
    input.replyText,
    input.responseStatus
  );
}
