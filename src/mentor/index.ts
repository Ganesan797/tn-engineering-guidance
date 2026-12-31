import {
  detectRequestedBranchCodes,
  buildLlmContextPayload,
  resolveBoundedContext,
} from "./context-resolver.ts";
import { resolveM9EffectiveRequest } from "./m9-request-resolver.ts";
import { detectReviewedOffer, offeredReplyKind, reviewedOfferQuestion } from "./offered-question.ts";
import {
  buildM9CutoffHandoffReply,
  buildM9CollegeClarification,
  buildM9DeterministicCollegePreview,
  buildM9DirectoryGrounding,
  formatM9BranchLabel,
  detectM9EducationalBranchCodes,
  detectM9ExplicitCollegeCodes,
  detectM9ExplicitProgrammeCodes,
  detectM9NamedCollegeCodes,
  hasConflictingM9CollegeNameAndCode,
  hasAmbiguousM9CollegeMention,
  detectM9Stage3Handoff,
  extractM9TurnSignals,
  hasUnresolvedNamedInstitutionReference,
  proposeM9FollowUps,
  proposeM9HandoffActions,
  type M9Stage3HandoffSignal,
} from "./m9-handoff.ts";
import { findMatchingStudentQaIds, selectContextualQaSuggestions } from "./student-qa-knowledge.ts";
import { buildVettedFallbackReply } from "./fallback-replies.ts";
import { selectM9AnswerPolicy } from "./m9-answer-policy.ts";
import { asksForBranchLearningOrCurriculum, buildM9PracticalGuidance } from "./m9-practical-guidance.ts";
import {
  formatBranchCareerSummary,
  getBranchCareerProfile,
} from "../m4/branch-career-enrichment.ts";
import {
  buildCollegeBranchComparison,
  isStructuredComparisonCandidate,
  requiresAdaptiveComparisonScope,
} from "./college-branch-comparison.ts";
import { tryHandlePracticalCounselling } from "./practical-counselling.ts";
import {
  AdaptiveResourceGuard,
  AdaptiveResourceLimitError,
  createGeminiAdaptiveInterpreter,
  detectSensitiveReentryReference,
  detectSubjectEligibilityContext,
  estimateAdaptiveCostInr,
  extractExplicitInstitutionTypes,
  inferActiveGuidanceTrack,
  inferLearnerStage,
  reconcileAdaptivePlanWithTurn,
  resolveEffectiveTurnLanguage,
  sanitizePriorPublicContext,
  scrubSensitiveInputsForLlm,
  validateAndSanitizeInterpretation,
  type AdaptiveInterpreterProvider,
} from "./adaptive-orchestration.ts";
import { buildTrackBGroundedContext } from "./evidence-registry.ts";
import {
  buildStudentBudgetBreakdown,
  buildTneaDecisionReview,
  buildTrackBPathwayComparison,
  composeTrackBGuidance,
  isExplicitBudgetBreakdownQuery,
  isExplicitTneaDecisionRequest,
} from "./decision-support.ts";
import {
  buildNormalizedExecutionContract,
  commitTurnConversationState,
  enforceResponseConformanceBoundary,
  institutionMatchesTypes,
  requestsCounsellingSchedule,
  type NormalizedExecutionContract,
} from "./execution-contract.ts";
import { completeRequestedOfficialKnowledge, extractRequestedKnowledgeUnitIds, getOfficialKnowledgeText, getOfficialKnowledgeUnit } from "./official-tnea-knowledge.ts";
import { COHORT_300_METADATA } from "../m5/cohort-metadata.ts";
import { getApprovedCollegeFields } from "../m4/approved-college-fields.ts";
import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";
import {
  buildGovernedHistoricalPresentation,
  extractRequestedRounds,
  extractRequestedYears,
  findOfferingsForDiscipline,
  formatGovernedHistoricalReply,
  retrieveGovernedHistoricalRecords,
  type GovernedHistoricalQuery,
} from "./governed-admission-retrieval.ts";
import { buildM10GuidanceReply, classifyM10GuidanceScope } from "./m10-guidance-scope.ts";
import { buildTamilNaduPathwayOrientation, isBiologyWithoutMathsQuestion } from "./tn-awareness-guidance.ts";
import {
  buildMentorWorkspaceContext,
  classifyMentorTopic,
  sanitizeExplicitPreferences,
} from "./conversation-state.ts";
import { buildSafeMentorActions } from "./action-validator.ts";
import { createAuthorizedGeminiProvider, type GeminiStagingMentorProvider } from "./gemini-staging-provider.ts";
import { buildUntrustedConversationContext } from "./continuity-context.ts";
import { buildMentorGroundingPacket } from "./grounding-packet.ts";
import {
  getApprovedKnowledgeItemsForActiveTopic,
  retrieveGovernedKnowledge,
  type GovernedKnowledgeItem,
} from "./knowledge-retriever.ts";
import { MockMentorExplanationProvider, MockMentorProvider } from "./mock-provider.ts";
import {
  UnsafeModelOutputError,
  validateLlmReply,
  validateSafetyAndPrivacyInvariants,
  enforceAnswerCompleteness,
  resolveGroundedResponseLimit,
} from "./output-validator.ts";
import {
  getAiIdentityDisclosure,
  getSourceProvenanceLabel,
  minimizeQuestionText,
  resolveMentorConfig,
} from "./policy.ts";
import { routeMentorRequest, type RoutedDecision } from "./router.ts";
import {
  defaultMentorSessionStore,
  MentorSessionStore,
  recordServerTurn,
} from "./session-store.ts";
import {
  MAX_CONVERSATION_TURNS,
  MAX_QUESTION_LENGTH,
  MAX_RESPONSE_LENGTH,
  MAX_GROUNDED_COMPARISON_EXPLANATION_LENGTH,
  type ExplanationSource,
  type GovernedPracticalFact,
  type GovernedRetrievalGroundingItem,
  type MentorExplanationProvider,
  type MentorFallbackSource,
  type MentorComparisonContext,
  type MentorHistoricalContext,
  type MentorComparisonOptionState,
  type MentorStructuredPresentation,
  type M9SearchState,
  type MentorSiteAction,
  type MentorProvider,
  type MentorRequest,
  type MentorResponse,
  type MentorResponseStatus,
  type OfficialEscalation,
  type SeparatedMentorContext,
} from "./types.ts";

export * from "./types.ts";
export * from "./policy.ts";
export * from "./context-resolver.ts";
export * from "./router.ts";
export * from "./mock-provider.ts";
export * from "./faq-registry.ts";
export * from "./official-tnea-knowledge.ts";
export * from "./governed-admission-retrieval.ts";
export * from "./college-branch-comparison.ts";
export * from "./practical-counselling.ts";
export * from "./output-validator.ts";
export * from "./gemini-staging-provider.ts";
export * from "./conversation-state.ts";
export * from "./grounding-packet.ts";
export * from "./action-validator.ts";
export * from "./session-store.ts";
export * from "./request-schema.ts";
export * from "./runtime.ts";
export * from "./practical-facts.ts";
export * from "./knowledge-retriever.ts";
export * from "./m9-handoff.ts";

function normalizeGuidedPoints(paragraphs: readonly string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const bulletPrefixRe = /^\s*(?:[•▪▫‣◦●○]|[-*–—])+\s+/;
  for (const para of paragraphs) {
    const lines = para
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
    const hasMultipleBulletLines = lines.length > 1 && lines.some((line) => bulletPrefixRe.test(line));
    const candidates = hasMultipleBulletLines ? lines : [para.trim()];
    for (const raw of candidates) {
      const cleaned = raw.replace(bulletPrefixRe, "").trim();
      if (!cleaned) continue;
      const key = cleaned.replace(/\s+/g, " ").toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(cleaned);
    }
  }
  return out;
}

function buildGuidedPresentationFromReply(
  reply: string,
  language: "ta" | "en",
  track: "tnea" | "tn_awareness" = "tnea",
): MentorStructuredPresentation {
  const paragraphs = reply.trim().split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  const summary = (paragraphs.shift() ?? reply.trim()).replace(/^\s*(?:[•▪▫‣◦●○]|[-*–—])+\s+/, "").trim();
  return {
    kind: "guided_explanation",
    track,
    title: language === "ta" ? "வழிகாட்டல்" : "Guidance",
    summary,
    points: normalizeGuidedPoints(paragraphs),
    sources: [],
  };
}

function attachComparisonNarrative(
  presentation: MentorStructuredPresentation | undefined,
  reply: string,
): MentorStructuredPresentation | undefined {
  return presentation?.kind === "comparison_factors"
    ? { ...presentation, narrative: reply }
    : presentation;
}

function buildBoundedComparisonRecoveryReply(
  presentation: MentorStructuredPresentation | undefined,
  language: "ta" | "en",
): string | undefined {
  if (presentation?.kind !== "comparison_factors") return undefined;
  const max = MAX_GROUNDED_COMPARISON_EXPLANATION_LENGTH;
  const details = language === "ta"
    ? "விரிவான ஆதார நிலைகள் மற்றும் மூல இணைப்புகள் கீழே உள்ள ஒப்பீட்டு அட்டவணையில் உள்ளன."
    : "The full evidence statuses and source links are in the comparison table below.";
  const lines: string[] = [presentation.summary];
  for (const option of presentation.options) {
    lines.push(`• ${option.label}${option.badge ? ` — ${option.badge}` : ""}`);
  }
  const verified = presentation.factors
    .map((factor) => {
      const values = factor.values.filter((value) => value.status === "verified");
      return values.length > 0
        ? `• ${factor.factor}: ${values.map((value) => value.text).join(" | ")}`
        : "";
    })
    .filter(Boolean)
    .slice(0, 3);
  if (verified.length > 0) {
    lines.push(language === "ta" ? "சரிபார்க்கப்பட்ட வேறுபாடுகள்:" : "Verified distinctions:", ...verified);
  }
  const unknowns = [...new Set([
    ...(presentation.unknowns ?? []),
    ...presentation.factors.flatMap((factor) => factor.values
      .filter((value) => value.status === "unknown" || value.status === "held" || value.status === "expired")
      .map((value) => `${factor.factor}: ${value.text}`)),
  ])].slice(0, 4);
  if (unknowns.length > 0) {
    lines.push(language === "ta" ? "இங்கு உறுதிப்படுத்தப்படாதவை:" : "Not verified here:", ...unknowns.map((item) => `• ${item}`));
  }
  if (presentation.caveat) lines.push(presentation.caveat);
  if (presentation.tradeOffs?.length) lines.push(...presentation.tradeOffs.map((item) => `• ${item}`));
  if (presentation.nextStep) lines.push(`${language === "ta" ? "அடுத்த படி:" : "Next step:"} ${presentation.nextStep}`);
  lines.push(details);
  let reply = "";
  for (const line of lines) {
    const candidate = reply ? `${reply}\n${line}` : line;
    if (candidate.length <= max) reply = candidate;
  }
  return reply || (presentation.summary.length <= max ? presentation.summary : undefined);
}

function isHistoricalContextModification(question: string, active: MentorHistoricalContext | undefined): boolean {
  if (!active?.collegeCodes?.length || !active.branch) return false;
  const q = minimizeQuestionText(question);
  const namedCodes = detectM9ExplicitCollegeCodes(q);
  if (hasSpecificUnresolvedCollegeReference(q, namedCodes)) return false;
  const continuation = /(?:what\s+about|same|actually|change|switch|replace|instead|also|now|அதே|மாற்று|மாற்றி|பதிலாக|இப்போ|இப்போது)/i.test(q);
  const changedEntity = namedCodes.length > 0 || detectM9EducationalBranchCodes(q).length > 0;
  const changedDimension = /(?:20(?:2\d|3[0-5])|round|\br[123]\b|quota|7\.5|general\s+academic|open\s+competition|சுற்று|ஒதுக்கீடு)/i.test(q);
  const retainedDimensionReference = /(?:same\s+(?:college|branch|year|round|quota)|அதே\s*(?:கல்லூரி|பிரிவு|ஆண்டு|சுற்று|ஒதுக்கீடு))/i.test(q);
  const bareHistoricalDimension = /^(?:20(?:2\d|3[0-5])|round\s*[123]|r[123]|7\.5\s*%?|general\s+academic|open\s+competition|முதல்\s*சுற்று|இரண்டாம்\s*சுற்று|மூன்றாம்\s*சுற்று|அதே\s*ஒதுக்கீடு)[?.! ]*$/i.test(q);
  const explicitHistoricalCue = /(?:historical|allotment|cut[- ]?off|202\d|round\s*[123]|\br[123]\b|quota|7\.5|சுற்று|ஒதுக்கீடு)/i.test(q);
  const topicChanged = /(?:career|jobs?|placements?|salary|internships?|labs?|subjects?|syllabus|curriculum|what\s+(?:do|would|will)\s+(?:i|students?)\s+(?:learn|study)|தொழில்|வேலை|பாடங்கள்|பாடத்திட்ட|ஆய்வகம்)/i.test(q);
  const eligibilityQuestion = /(?:who\s+is\s+eligible|eligibility|eligible|தகுதியானவர்|தகுதி\s*(?:என்ன|யார்))/i.test(q);
  if (eligibilityQuestion && !/(?:historical|allotment|cut[- ]?off|same\s+(?:info|data|records?)|அதே.*(?:தரவு|பதிவு))/i.test(q)) return false;
  if (topicChanged && !explicitHistoricalCue && !retainedDimensionReference) return false;
  return bareHistoricalDimension || (continuation && (changedEntity || changedDimension || retainedDimensionReference));
}

export interface MentorOperationalEvent {
  readonly mentor_route: MentorResponse["route"];
  readonly mentor_status: MentorResponse["status"];
  readonly mentor_mode: MentorResponse["mentorMode"];
  readonly provider?: MentorResponse["provider"];
  readonly response_status?: MentorResponseStatus;
  readonly validation_result?: "PASS" | "FALLBACK" | "BYPASS";
  readonly retrieval_status?:
    | NonNullable<MentorResponse["groundingPacket"]>["retrievalStatus"]
    | "NOT_USED";
  readonly fallback_source?: MentorFallbackSource | null;
  readonly validator_category?: string | null;
  readonly provider_status?: string | null;
  readonly latency_ms?: number;
}

export interface ExplainWithMentorOptions {
  readonly env?: Record<string, string | undefined>;
  readonly provider?: MentorProvider;
  readonly explanationProvider?: MentorExplanationProvider;
  readonly geminiProvider?: GeminiStagingMentorProvider;
  readonly sessionStore?: MentorSessionStore;
  readonly governedPracticalFacts?: readonly GovernedPracticalFact[];
  readonly knowledgeCorpus?: readonly GovernedKnowledgeItem[];
  readonly includeSyntheticKnowledgeFixtures?: boolean;
  readonly allowHistoricalStaleKnowledge?: boolean;
  readonly adaptiveInterpreter?: AdaptiveInterpreterProvider;
  readonly resourceGuard?: AdaptiveResourceGuard;
  readonly onEvent?: (event: MentorOperationalEvent) => void;
}

function mapRouteToStatus(decision: RoutedDecision): MentorResponseStatus {
  if (decision.route === "CANONICAL_REVIEWED") return "CANONICAL";
  if (decision.route === "DETERMINISTIC") return "DETERMINISTIC";
  if (decision.route === "BLOCKED_REQUEST") return "BLOCKED";
  if (
    decision.insufficientReason === "OFFICIAL_SCHEDULE_ESCALATION" ||
    decision.insufficientReason === "SEVEN_POINT_FIVE_VERIFICATION" ||
    decision.insufficientReason === "UNSUPPORTED_FACT_DOMAIN"
  ) {
    return "OFFICIAL_ESCALATION";
  }
  if (
    decision.insufficientReason === "COMPARISON_NEEDS_TWO_OPTIONS" ||
    decision.insufficientReason === "NO_SELECTED_CONTEXT"
  ) {
    return "CLARIFICATION_REQUIRED";
  }
  return "INSUFFICIENT_EVIDENCE";
}

function buildOfficialEscalation(
  decision: RoutedDecision,
  language: "ta" | "en"
): OfficialEscalation | null {
  if (decision.route !== "INSUFFICIENT_EVIDENCE") return null;
  if (decision.insufficientReason === "OFFICIAL_SCHEDULE_ESCALATION") {
    return {
      reason: "OUTSIDE_PLATFORM_EVIDENCE",
      officialSourceType: "TNEA_PORTAL",
      officialDestination: "https://www.tneaonline.org/",
      explanation:
        language === "ta"
          ? "அதிகாரப்பூர்வ TNEA தேதிகள் tneaonline.org தளத்தில் மட்டுமே கிடைக்கும்."
          : "Official TNEA dates are published only on tneaonline.org.",
    };
  }
  if (decision.insufficientReason === "SEVEN_POINT_FIVE_VERIFICATION") {
    return {
      reason: "UNCLEAR_ELIGIBILITY",
      officialSourceType: "TFC_CENTRE",
      officialDestination: "TFC_LOCATOR",
      explanation:
        language === "ta"
          ? "7.5% தகுதிச் சான்றிதழ் TNEA/TFC வழியாக மட்டுமே உறுதிப்படுத்தப்படும்."
          : "7.5% quota eligibility requires official TNEA/TFC document verification.",
    };
  }
  if (decision.insufficientReason === "UNSUPPORTED_FACT_DOMAIN") {
    return {
      reason: "UNSUPPORTED_OFFICIAL_FACT",
      officialSourceType: "TNEA_PORTAL",
      officialDestination: "https://www.tneaonline.org/",
      explanation:
        language === "ta"
          ? "விடுதி/கட்டணம்/வேலைவாய்ப்பு விவரங்களை அதிகாரப்பூர்வ கல்லூரி/TNEA தளத்தில் சரிபார்க்கவும்."
          : "Verify hostel, fee, and placement details on the official college or TNEA portal.",
    };
  }

  return null;
}

function prepareOrchestration(
  request: MentorRequest,
  options: ExplainWithMentorOptions
) {
  const pageLanguage: "ta" | "en" = request.language === "en" ? "en" : "ta";
  const language: "ta" | "en" =
    request.m9Mode && options.adaptiveInterpreter && typeof request.question === "string" && request.question.trim().length > 0
      ? resolveEffectiveTurnLanguage(request.question, pageLanguage)
      : pageLanguage;
  const disclosure = getAiIdentityDisclosure(language);
  const provenance = getSourceProvenanceLabel(language);
  const env =
    options.env ??
    ((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {});
  const config = resolveMentorConfig(env);
  const sessionStore = options.sessionStore ?? defaultMentorSessionStore;

  return { language, disclosure, provenance, env, config, sessionStore };
}

function buildPreCheckFailure(
  request: MentorRequest,
  options: ExplainWithMentorOptions
): MentorResponse | null {
  const { language, disclosure, provenance, config, sessionStore } = prepareOrchestration(request, options);

  if (config.configError) {
    const res: MentorResponse = {
      status: "blocked",
      responseStatus: "BLOCKED",
      mentorMode: "MOCK_ONLY",
      provider: "none",
      route: "BLOCKED_REQUEST",
      contextOutcome: "NO_CONTEXT",
      language,
      disclosure,
      provenance,
      reply:
        language === "ta"
          ? "தற்போது mock விளக்க முறை மட்டுமே அனுமதிக்கப்பட்டுள்ளது; வெளிப்புற AI வழங்குநர் முடக்கப்பட்டுள்ளது."
          : "Only mock explanation mode is authorized; external AI providers are disabled.",
      contextCount: 0,
      suggestedActions: [],
      officialEscalation: null,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: res.mentorMode,
      provider: res.provider,
      response_status: res.responseStatus,
      validation_result: "BYPASS",
      retrieval_status: "NOT_USED",
      fallback_source: null,
      validator_category: null,
      provider_status: "CONFIG_ERROR",
    });
    return res;
  }

  if (!config.enabled) {
    const res: MentorResponse = {
      status: "disabled",
      responseStatus: "INSUFFICIENT_EVIDENCE",
      mentorMode: "MOCK_ONLY",
      provider: "none",
      route: "INSUFFICIENT_EVIDENCE",
      contextOutcome: "NO_CONTEXT",
      language,
      disclosure,
      provenance,
      reply:
        language === "ta"
          ? "AI உதவி விளக்கம் தற்போது முடக்கப்பட்டுள்ளது (Offline mode). கீழே உள்ள அதிகாரப்பூர்வ கட்-ஆஃப் மற்றும் விருப்பப் பட்டியல் கருவிகளைப் பயன்படுத்தலாம்."
          : "AI-assisted explanation is currently disabled (offline mode). Please use the deterministic cutoff and choice planner tools.",
      contextCount: 0,
      suggestedActions: [],
      officialEscalation: null,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: res.mentorMode,
      provider: res.provider,
      response_status: res.responseStatus,
      validation_result: "BYPASS",
      retrieval_status: "NOT_USED",
      fallback_source: null,
      validator_category: null,
      provider_status: "DISABLED",
    });
    return res;
  }

  const rawQuestion = String(request.question ?? "");
  if (rawQuestion.length > MAX_QUESTION_LENGTH) {
    const res: MentorResponse = {
      status: "error",
      responseStatus: "BLOCKED",
      mentorMode: "MOCK_ONLY",
      provider: "none",
      route: "BLOCKED_REQUEST",
      contextOutcome: "NO_CONTEXT",
      language,
      disclosure,
      provenance,
      reply:
        language === "ta"
          ? `கேள்வி ${MAX_QUESTION_LENGTH} எழுத்துகளுக்குள் இருக்க வேண்டும்.`
          : `Question must be within ${MAX_QUESTION_LENGTH} characters.`,
      contextCount: 0,
      suggestedActions: [],
      officialEscalation: null,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: res.mentorMode,
      provider: res.provider,
      response_status: res.responseStatus,
      validation_result: "BYPASS",
      retrieval_status: "NOT_USED",
      fallback_source: null,
      validator_category: null,
      provider_status: "NONE",
    });
    return res;
  }

  if (request.sessionId && !sessionStore.checkSessionRateLimit(request.sessionId)) {
    const rateReply =
      language === "ta"
        ? "குறுகிய நேரத்தில் அதிக கோரிக்கைகள் அனுப்பப்பட்டுள்ளன. சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்."
        : "Too many Mentor requests in a short period. Please wait a moment and continue using the deterministic tools.";
    const res: MentorResponse = {
      status: "ok",
      responseStatus: "CLARIFICATION_REQUIRED",
      mentorMode: config.provider === "mock" ? "MOCK_ONLY" : "EXTERNAL_PROVIDER",
      provider: "none",
      route: "DETERMINISTIC",
      contextOutcome: "NO_CONTEXT",
      language,
      disclosure,
      provenance,
      reply: rateReply,
      contextCount: 0,
      officialEscalation: null,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: res.mentorMode,
      provider: res.provider,
      response_status: res.responseStatus,
      validation_result: "BYPASS",
      retrieval_status: "NOT_USED",
      fallback_source: null,
      validator_category: null,
      provider_status: "RATE_LIMITED",
    });
    return res;
  }

  return null;
}

function resolveAuthoritativeContext(
  request: MentorRequest,
  options: ExplainWithMentorOptions
) {
  const { language, disclosure, provenance, config, sessionStore } = prepareOrchestration(
    request,
    options
  );
  const minimizedQuestion = minimizeQuestionText(String(request.question ?? ""));
  const context = resolveBoundedContext({ ...request, language });
  const governedWorkspace = buildMentorWorkspaceContext(request, context);
  const nextTopicId = classifyMentorTopic(minimizedQuestion, request.intent);

  // Server-authoritative session state: ignores client-supplied turnCount/history/revision
  // When sessionId is present, server store is strictly authoritative (cannot reset by omission).
  // When sessionId is omitted, use explicit reset/none without trusting forged turnCount.
  let temporaryConversation = request.sessionId
    ? sessionStore.restoreState({
        sessionId: request.sessionId,
        nextTopicId,
        currentWorkspaceRevision: governedWorkspace.workspaceRevision,
        resetRequested: request.resetTopic,
        m9Mode: request.m9Mode,
      })
    : sessionStore.restoreState({
        sessionId: undefined,
        nextTopicId,
        currentWorkspaceRevision: governedWorkspace.workspaceRevision,
        resetRequested: request.resetTopic,
      });

  const effectiveRequest = request.m9Mode ? resolveM9EffectiveRequest({
    question: minimizedQuestion,
    language,
    priorInterests: temporaryConversation.preferences,
    priorSearch: temporaryConversation.m9Search,
    priorPendingTask: temporaryConversation.m9PendingTask,
    explicitPreferences: request.explicitPreferences,
    reset: request.resetTopic || temporaryConversation.resetTriggered,
  }) : undefined;
  const priorTrack =
    !request.resetTopic && !temporaryConversation.resetTriggered
      ? temporaryConversation.m9Search?.activeTrack
      : undefined;
  const activeTrack = request.m9Mode
    ? inferActiveGuidanceTrack(minimizedQuestion, priorTrack)
    : undefined;
  const switchedToAwareness = Boolean(priorTrack === "tnea" && activeTrack === "tn_awareness");
  const explicitPreferences = effectiveRequest?.educationalInterests ?? sanitizeExplicitPreferences(request.explicitPreferences);
  if (request.m9Mode && effectiveRequest) temporaryConversation = {
    ...temporaryConversation,
    maxTurns: 8,
    preferences: explicitPreferences,
    m9Search: switchedToAwareness
      ? { activeTrack: "tn_awareness" }
      : {
          ...(activeTrack ? { activeTrack } : {}),
          ...effectiveRequest.activeSearch,
          ...(temporaryConversation.m9Search?.lastCollegeCodes?.length
            ? { lastCollegeCodes: temporaryConversation.m9Search.lastCollegeCodes }
            : {}),
          ...(temporaryConversation.m9Search?.comparisonContext &&
            !request.resetTopic &&
            !temporaryConversation.resetTriggered
            ? { comparisonContext: temporaryConversation.m9Search.comparisonContext }
            : {}),
          ...(temporaryConversation.m9Search?.historicalContext &&
            !request.resetTopic &&
            !temporaryConversation.resetTriggered
            ? { historicalContext: temporaryConversation.m9Search.historicalContext }
            : {}),
          ...(temporaryConversation.m9Search?.activeTopic
            ? { activeTopic: temporaryConversation.m9Search.activeTopic }
            : {}),
          ...(temporaryConversation.m9Search?.trackBPathways?.length &&
            !request.resetTopic &&
            !temporaryConversation.resetTriggered
            ? { trackBPathways: temporaryConversation.m9Search.trackBPathways }
            : {}),
        },
    m9PendingTask: switchedToAwareness ? undefined : (effectiveRequest.pendingTask ?? undefined),
  };
  const separated: SeparatedMentorContext = {
    governedWorkspace,
    temporaryConversation,
    explicitPreferences,
    effectiveRequest,
  };
  const routed = routeMentorRequest(
    request.m9Mode && effectiveRequest ? { ...request, activeFilters: effectiveRequest.activeSearch } : request,
    minimizedQuestion,
    context,
    {
      hasActiveHistoricalContext: Boolean(temporaryConversation.m9Search?.historicalContext),
      hasActiveComparisonContext: Boolean(
        temporaryConversation.m9Search?.comparisonContext?.options &&
        temporaryConversation.m9Search.comparisonContext.options.length >= 2
      ),
      activeTopic: temporaryConversation.m9Search?.activeTopic,
    }
  );

  return {
    language,
    disclosure,
    provenance,
    config,
    sessionStore,
    minimizedQuestion,
    context,
    separated,
    routed,
  };
}

function m9HandoffPreferences(resolved: ReturnType<typeof resolveAuthoritativeContext>["separated"]) {
  const search = resolved.effectiveRequest?.intent === "EDUCATIONAL_EXPLORATION" ? undefined : resolved.effectiveRequest?.activeSearch;
  return {
    ...resolved.explicitPreferences,
    ...(search?.districts?.length ? { location: search.districts.join(",") } : search?.district ? { location: search.district } : {}),
    ...(search?.branch ? { branchInterest: search.branch } : {}),
    ...(search?.institutionType ? { collegeType: search.institutionType } : {}),
    constraints: "",
  };
}

function buildAdaptivePriorPublicContext(search?: M9SearchState) {
  if (!search) return null;
  const comparisonEntities = [...new Set((search.comparisonContext?.options ?? [])
    .map((option) => option.collegeCode)
    .filter((code): code is string => Boolean(code)))];
  const comparisonBranches = [...new Set((search.comparisonContext?.options ?? [])
    .map((option) => option.branchCode)
    .filter((code): code is string => Boolean(code)))];
  const historicalEntities = [...new Set(search.historicalContext?.collegeCodes ?? [])];
  const activeEntities = historicalEntities.length > 0
    ? historicalEntities
    : comparisonEntities.length > 0
      ? comparisonEntities
      : search.lastCollegeCodes ?? [];
  const activeTask =
    (search.comparisonContext?.options?.length ?? 0) >= 2 ||
    comparisonEntities.length >= 2 ||
    (search.lastCollegeCodes?.length ?? 0) >= 2
    ? "comparison"
    : search.historicalContext
      ? "historical_lookup"
      : search.activeTrack === "tn_awareness"
        ? "awareness"
        : search.district || search.districts?.length || search.branch || search.institutionType
          ? "exploration"
          : undefined;
  return sanitizePriorPublicContext({
    activeTrack: search.activeTrack ?? "tnea",
    subjectEligibilityContext: search.subjectEligibilityContext,
    activeTask,
    isDistrictDiscoveryScope: search.historicalContext?.isDistrictDiscoveryScope,
    activeEntities,
    comparisonEntities,
    comparisonBranches,
    district: search.historicalContext?.district ?? search.district,
    districts: search.historicalContext?.districts ?? search.districts,
    branch:
      search.historicalContext?.branch ??
      search.branch ??
      (comparisonBranches.length === 1 ? comparisonBranches[0] : undefined),
    branchCodes: search.historicalContext?.branchCodes ?? comparisonBranches,
    institutionType: search.historicalContext?.institutionType ?? search.institutionType,
    institutionTypes: search.historicalContext?.institutionTypes ?? search.institutionTypes,
    quota: search.historicalContext?.quota,
    years: search.historicalContext?.years,
    rounds: search.historicalContext?.rounds,
  });
}

function buildComparativeAffordabilityReply(
  options: readonly MentorComparisonOptionState[],
  language: "ta" | "en"
): string {
  const ta = language === "ta";
  const compared = options.flatMap((option) => {
    if (!option.collegeCode) return [];
    const college = COHORT_300_METADATA[option.collegeCode];
    if (!college) return [];
    const type = college.type === "GOVERNMENT" ? (ta ? "அரசு" : "Government")
      : college.type === "AIDED" ? (ta ? "அரசு உதவி பெறும்" : "Government-Aided")
      : college.type === "UNIVERSITY" ? (ta ? "பல்கலைக்கழகம்" : "University")
      : college.type === "CONSTITUENT" ? (ta ? "பல்கலைக்கழக உறுப்பு" : "University constituent")
      : (ta ? "சுயநிதி" : "Self-Financing");
    const site = getApprovedCollegeFields(option.collegeCode)?.officialWebsite?.href;
    return [{ code: option.collegeCode, name: college.name, type, site }];
  });
  const facts = compared.map(({ code, name, type }) => `${name} (${code}) — ${type}`).join("; ");
  const sites = compared.map(({ code, site }) => site ? `${code}: ${site}` : `${code}: ${ta ? "இங்கு உறுதிப்படுத்தப்பட்ட இணையதளம் இல்லை" : "no verified website here"}`).join("; ");
  return ta
    ? `சரிபார்க்கப்பட்ட கல்லூரி வகைகள்: ${facts}. அரசு உதவி பெறும் கல்லூரியில் Aided/Regular மற்றும் Self-Supporting இடங்களுக்கு வெவ்வேறு கட்டண அமைப்புகள் இருக்கலாம். வகையை மட்டும் வைத்து எது மலிவு என்று முடிவு செய்ய முடியாது.\n\nஇந்தச் சரிபார்க்கப்பட்ட கட்-ஆஃப் தரவில் கல்லூரி வாரியான நடப்பு ஆண்டு கல்வி மற்றும் விடுதிக் கட்டண அட்டவணைகள் இல்லை; துல்லியமான ரூபாய் தொகையோ இறுதி மலிவான தேர்வையோ உறுதிப்படுத்த முடியாது.\n\nசரிபார்க்க வேண்டியது:\n• நடப்பு கல்விக் கட்டணம் — Aided/Regular மற்றும் Self-Supporting இட வகை வாரியாக.\n• விடுதி, உணவு மற்றும் பயணச் செலவுகள்.\n• பொருந்தினால் 7.5% அரசுப் பள்ளி ஒதுக்கீட்டின் கல்வி/விடுதி/வளர்ச்சிக் கட்டண ஆதரவு, முதல் பட்டதாரி சலுகை, புதுமைப் பெண் அல்லது தமிழ் புதல்வன் மாதம் ₹1,000 திட்டத் தகுதி.\n• அதிகாரப்பூர்வ கட்டண அறிவிப்பு / இணையதளங்கள்: ${sites}.`
    : `Verified institution types: ${facts}. Government-Aided colleges may have Aided/Regular and Self-Supporting seats with different fee structures. Institution type alone cannot establish which option costs less.\n\nThis verified cutoff dataset does not contain current college-specific annual tuition or hostel fee schedules, so I cannot give an exact rupee total or declare a cheaper college.\n\nCheck:\n• Current tuition for the applicable Aided/Regular or Self-Supporting seat type.\n• Hostel, mess and travel costs.\n• If eligible, 7.5% Government School tuition/hostel/development-fee support, First Graduate concession, and Pudhumai Penn or Tamil Pudhalvan ₹1,000 monthly support.\n• Current official fee circulars and websites: ${sites}.`;
}

function buildAffordabilityPresentation(base: MentorStructuredPresentation | undefined, language: "ta" | "en"): MentorStructuredPresentation | undefined {
  if (!base || base.kind !== "comparison_factors") return base;
  const ta = language === "ta";
  const byName = (name: string) => base.factors.find((factor) => factor.factor === name);
  const types = byName(ta ? "கல்லூரி வகை" : "Institution type");
  const fees = byName(ta ? "கட்டண அட்டவணை" : "Fee schedule");
  const sites = byName(ta ? "அதிகாரப்பூர்வ இணையதளம்" : "Official website");
  const schemes = { factor: ta ? "கட்டணச் சலுகைகள்" : "Fee-relief schemes",
    values: base.options.map(() => ({ text: ta ? "7.5%, முதல் பட்டதாரி, புதுமைப் பெண் / தமிழ் புதல்வன்: தகுதியைச் சரிபார்க்கவும்" : "7.5%, First Graduate, Pudhumai Penn / Tamil Pudhalvan: verify eligibility", status: "unknown" as const })) };
  return { ...base, title: ta ? "செலவு ஒப்பீடு" : "Affordability comparison",
    summary: ta ? "சரிபார்க்கப்பட்ட கல்லூரி வகை வேறுபாடு கீழே உள்ளது; துல்லியமான நடப்புக் கட்டணங்கள் இங்கு இல்லை." : "Verified institution types differ; exact current fees are unavailable here.",
    unknowns: [ta ? "கல்லூரி வாரியான நடப்பு கல்வி/விடுதிக் கட்டணத்தை அதிகாரப்பூர்வமாகச் சரிபார்க்கவும்." : "Verify current college-specific tuition and hostel fees officially."],
    factors: [types, fees, schemes, sites].filter((factor): factor is NonNullable<typeof factor> => Boolean(factor)),
  };
}

/** A comparative affordability request names the comparison scope, then asks about cost. */
function isComparativeAffordabilityRequest(
  question: string,
  activeComparisonContext: MentorComparisonContext | undefined,
): boolean {
  if ((activeComparisonContext?.options.length ?? 0) < 2) return false;
  const comparativeCost =
    /\b(?:which\s+(?:one|is)\s+(?:more\s+)?(?:affordable|cheaper)|which\s+is\s+cheaper|more\s+affordable|fee\s+difference|compare\s+(?:the\s+)?(?:fees|costs)|(?:cost|expense|tuition|hostel|fee)s?\s+(?:difference|between|for\s+(?:them|these|each))|(?:them|these)\s+(?:cost|expense|fee)|(?:compare|comparison|versus|vs\.?).{0,72}(?:fees?|costs?|expenses?|tuition|hostel|mess|budget|affordability)|(?:fees?|costs?|expenses?|tuition|hostel|mess|budget|affordability).{0,72}(?:both|each|these|those)\s+(?:colleges?|options?))\b|எது\s*(?:குறைந்த\s*செலவு|மலிவு)|(?:செலவு|கட்டண|விடுதி).{0,24}(?:வேறுபாடு|குறை|மலிவு|எது|எவ்வளவு)|(?:selavu|kattana|hostel|expense|fee|cost).{0,36}(?:difference|edhu|yaaruku|kammi|kurai|evlo|compare|cheaper|affordable)/i;
  return comparativeCost.test(question);
}

function buildM9EffectivePayload(
  request: MentorRequest,
  separated: SeparatedMentorContext
): Pick<MentorResponse, "m9Effective"> {
  if (!request.m9Mode || !separated.effectiveRequest) return {};
  const { lastCollegeCodes: _omitLast, ...cleanActiveSearch } = separated.effectiveRequest.activeSearch;
  return {
    m9Effective: {
      intent: separated.effectiveRequest.intent,
      activeSearch: cleanActiveSearch,
      operations: separated.effectiveRequest.operations,
      explicitCurrentFilters: separated.effectiveRequest.explicitCurrentFilters,
    },
  };
}

function buildContextualFollowUps(input: {
  signal: ReturnType<typeof detectM9Stage3Handoff>;
  question: string;
  separated: SeparatedMentorContext;
  language: "ta" | "en";
  turnCount: number;
  sessionStore: MentorSessionStore;
  sessionId?: string;
}): string[] {
  const { signal, question, separated, language, turnCount, sessionStore, sessionId } = input;
  if (turnCount >= 8) return [];
  const currentMatchedIds = findMatchingStudentQaIds(question);
  if (currentMatchedIds.length > 0) {
    sessionStore.recordAskedQaIds(sessionId, currentMatchedIds);
  }
  const activeBranches = [
    ...(signal.branch ? [signal.branch] : []),
    ...((separated.explicitPreferences.branchInterest ?? "").split(",").map((b) => b.trim()).filter(Boolean)),
  ];
  const lastTopicLabel = [...separated.temporaryConversation.recentTurns]
    .reverse()
    .find((t) => t.role === "student" && t.topicLabel)?.topicLabel ?? null;
  const qaMatches = selectContextualQaSuggestions({
    question,
    language,
    activeIntent: separated.effectiveRequest?.intent ?? null,
    activeBranches: [...new Set(activeBranches)],
    activeColleges: signal.explicitCollegeCodes,
    studentInterests: separated.explicitPreferences.interests ?? null,
    excludedIds: sessionStore.getAskedQaIds(sessionId),
    topicLabel: lastTopicLabel,
    turnCount,
    maxSuggestions: 3,
  });
  if (qaMatches.length > 0) return qaMatches;
  return proposeM9FollowUps({
    signal,
    question,
    preferences: separated.explicitPreferences,
    language,
    turnCount,
  }).slice(0, 3);
}

function withBypassTelemetry(
  response: MentorResponse,
  bypassReason: string,
  selectedTools: readonly string[] = []
): MentorResponse {
  if (response.adaptiveTelemetry) return response;
  const classification =
    response.responseStatus === "FALLBACK"
      ? "FALLBACK"
      : response.explanationSource === "EXTERNAL_PROVIDER"
        ? "AI_LIVE"
        : response.explanationSource === "MOCK_PROVIDER"
          ? "AI_MOCK"
          : response.responseStatus === "REVIEWED_EDUCATIONAL" || response.explanationSource === "REVIEWED_EDUCATIONAL"
            ? "REVIEWED_EDUCATIONAL"
            : "DETERMINISTIC";
  return {
    ...response,
    adaptiveTelemetry: {
      responseClassification: classification,
      interpretation: {
        invoked: false,
        model: null,
        attempts: 0,
        succeeded: 0,
        failed: 0,
        inputTokens: 0,
        outputTokens: 0,
        latencyMs: 0,
        estimatedCostInr: 0,
        contribution: `BYPASSED_${bypassReason}`,
        bypassReason,
      },
      generation: {
        invoked: false,
        model: null,
        attempts: 0,
        succeeded: 0,
        failed: 0,
        inputTokens: 0,
        outputTokens: 0,
        latencyMs: 0,
        estimatedCostInr: 0,
        contribution: "NOT_INVOKED_DIRECT_OR_REVIEWED",
      },
      fallbackUsed: response.responseStatus === "FALLBACK",
      fallbackReason: response.fallbackSource ?? null,
      validatedIntent: null,
      selectedTools,
      legacyOverrideDetected: false,
    },
  };
}

function handleNonExplanationOrLimit(
  request: MentorRequest,
  resolved: ReturnType<typeof resolveAuthoritativeContext>,
  mentorMode: MentorResponse["mentorMode"],
  started: number,
  options: ExplainWithMentorOptions,
  narrowStage0Only = false
): MentorResponse | null {
  const {
    language,
    disclosure,
    provenance,
    sessionStore,
    minimizedQuestion,
    context,
    separated,
    routed,
  } = resolved;
  const { governedWorkspace, temporaryConversation } = separated;
  const m9EffectivePayload = buildM9EffectivePayload(request, separated);

  if (
    (routed.route === "AI_EXPLANATION_MOCK" || request.m9Mode) &&
    temporaryConversation.turnCount >= (temporaryConversation.maxTurns ?? MAX_CONVERSATION_TURNS) &&
    !request.resetTopic
  ) {
    const limitReply = request.m9Mode
      ? (language === "ta" ? "இந்த உரையாடலின் 8 கேள்விகள் முடிந்தன. புதிய உரையாடலைத் தொடங்கவும்." : "This conversation reached its 8-turn limit. Start a new conversation to continue.")
      :
      language === "ta"
        ? "இந்தத் தலைப்பிற்கான 3 கேள்வி-பதில் வரம்பு முடிந்தது. சுருக்கமாக: மேலே உள்ள ஆளுகை செய்யப்பட்ட தரவு மட்டுமே அதிகாரப்பூர்வமானது. தொடர 'புதிய கேள்வி தொடங்கவும்' என்பதைக் கிளிக் செய்யவும்."
        : "This topic reached the 3-turn limit. Summary: only the governed data above is authoritative. Click 'Start a new topic' or use the deterministic tools below.";
    const res: MentorResponse = {
      status: "ok",
      responseStatus: "CLARIFICATION_REQUIRED",
      mentorMode,
      provider: "none",
      route: "DETERMINISTIC",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: limitReply,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeOfficialGuidance: true,
        includeReset: true,
      }),
      officialEscalation: null,
      conversationState: temporaryConversation,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: mentorMode,
      provider: res.provider,
      response_status: res.responseStatus,
      validation_result: "BYPASS",
      retrieval_status: "NOT_USED",
      fallback_source: null,
      validator_category: null,
      provider_status: "NONE",
      latency_ms: Date.now() - started,
    });
    return withBypassTelemetry(res, "TURN_LIMIT_REACHED", ["session_turn_guard"]);
  }

  if (routed.blockedReason === "CONTEXT_VALIDATION_ERROR") {
    const res: MentorResponse = {
      status: "error",
      responseStatus: "BLOCKED",
      mentorMode,
      provider: "none",
      route: "BLOCKED_REQUEST",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: routed.canonicalAnswer ?? "",
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeOfficialGuidance: false,
        includeReset: temporaryConversation.turnCount >= 1,
      }),
      officialEscalation: null,
      conversationState: temporaryConversation,
      ...m9EffectivePayload,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: mentorMode,
      provider: res.provider,
      response_status: "BLOCKED",
      validation_result: "BYPASS",
      retrieval_status: "NOT_USED",
      fallback_source: null,
      validator_category: null,
      provider_status: "NONE",
      latency_ms: Date.now() - started,
    });
    return withBypassTelemetry(res, "INVALID_REQUEST_CONTEXT_IDS", ["context_validator"]);
  }

  const shortReply = request.m9Mode ? offeredReplyKind(minimizedQuestion) : "OTHER";
  if (shortReply !== "OTHER") {
    const activeBranch = separated.explicitPreferences.branchInterest?.split(",")[0]?.trim();
    const reply = shortReply === "ACCEPT"
      ? activeBranch
        ? language === "ta"
          ? `${activeBranch} பற்றி மேலும் அறிய, அதன் முக்கியப் பாடங்கள், அன்றாட உதாரணங்கள், அல்லது அந்தப் படிப்பு உள்ள கல்லூரிகள் — இதில் எதைப் பார்க்க விரும்புகிறீர்கள்?`
          : `Sure — for ${activeBranch}, would you like to explore typical subjects, a daily-life example, or colleges that list it?`
        : language === "ta" ? "எந்தத் தலைப்பைப் பற்றி அறிய விரும்புகிறீர்கள்?" : "Which topic would you like to know about?"
      : language === "ta" ? "சரி. அடுத்து எதைப் பற்றி அறிய விரும்புகிறீர்கள்?" : "Okay. What would you like to explore next?";
    const nextConv = recordServerTurn(temporaryConversation, minimizedQuestion, reply, "CLARIFICATION_REQUIRED");
    sessionStore.saveTurn(request.sessionId, nextConv);
    return withBypassTelemetry({
      status: "ok", responseStatus: "CLARIFICATION_REQUIRED", answerPolicy: "CLARIFICATION",
      mentorMode, provider: "none", route: "DETERMINISTIC", explanationSource: "DETERMINISTIC",
      contextOutcome: context.context_outcome, language, disclosure, provenance, reply,
      contextCount: context.selected_evidence.length, provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, { includeReset: true }),
      suggestedFollowUps: [], officialEscalation: null, conversationState: nextConv, ...m9EffectivePayload,
    }, "PENDING_OFFER_REPLY", ["offered_question"]);
  }

  const rawQForClarify = String(request.question ?? minimizedQuestion);
  const beginnerEngineeringOrientation = request.m9Mode
    ? buildTamilNaduPathwayOrientation({
        question: minimizedQuestion,
        language,
        activeTrack: inferActiveGuidanceTrack(minimizedQuestion),
        learnerStage: inferLearnerStage(minimizedQuestion, inferActiveGuidanceTrack(minimizedQuestion)),
      })
    : null;
  const activeComparisonCollegeCodes = new Set(
    (temporaryConversation.m9Search?.comparisonContext?.options ?? [])
      .map((o) => o.collegeCode)
      .filter((c): c is string => Boolean(c))
  );
  const rawAmbiguousResolvedByContext =
    activeComparisonCollegeCodes.size > 0 &&
    hasAmbiguousM9CollegeMention(rawQForClarify) &&
    detectM9NamedCollegeCodes(rawQForClarify).filter((c) => activeComparisonCollegeCodes.has(c)).length === 1;
  const isT04ComparisonBypassClarify =
    (!hasAmbiguousM9CollegeMention(rawQForClarify) || rawAmbiguousResolvedByContext) &&
    (Boolean(temporaryConversation.m9Search?.comparisonContext) ||
      isStructuredComparisonCandidate(rawQForClarify));
  if (request.m9Mode && separated.effectiveRequest?.clarification && !isT04ComparisonBypassClarify && beginnerEngineeringOrientation?.activeTrack !== "tnea" && !options.adaptiveInterpreter) {
    const collegeClarification = buildM9CollegeClarification(
      minimizedQuestion,
      detectM9NamedCollegeCodes(minimizedQuestion),
      language,
    );
    const clarificationTurn = recordServerTurn(
      temporaryConversation,
      minimizedQuestion,
      "",
      "CLARIFICATION_REQUIRED"
    );
    sessionStore.saveTurn(request.sessionId, clarificationTurn);
    const res: MentorResponse = {
      status: "ok",
      responseStatus: "CLARIFICATION_REQUIRED",
      mentorMode,
      explanationSource: "DETERMINISTIC",
      provider: "none",
      route: "DETERMINISTIC",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: collegeClarification ?? separated.effectiveRequest.clarification,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, { includeReset: clarificationTurn.turnCount > 0 }),
      suggestedFollowUps: [],
      officialEscalation: null,
      conversationState: clarificationTurn,
      ...m9EffectivePayload,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: mentorMode,
      provider: res.provider,
      response_status: res.responseStatus,
      validation_result: "BYPASS",
      retrieval_status: "NOT_USED",
      fallback_source: null,
      validator_category: null,
      provider_status: "NONE",
      latency_ms: Date.now() - started,
    });
    return res;
  }

  const rawQuestionForScope = String(request.question ?? minimizedQuestion);
  const isT04StructuredCompare = isStructuredComparisonCandidate(rawQuestionForScope);
  const activeComparisonContext = temporaryConversation.m9Search?.comparisonContext;
  const hasComparisonContextModification = Boolean(
    request.m9Mode && (activeComparisonContext?.options?.length ?? 0) >= 2 &&
    requiresAdaptiveComparisonScope(rawQuestionForScope, activeComparisonContext)
  );
  const hasActiveComparisonBranchFollowUp = Boolean(
    request.m9Mode && (activeComparisonContext?.options?.length ?? 0) >= 2 &&
    detectM9Stage3Handoff(rawQuestionForScope).branch &&
    detectM9ExplicitCollegeCodes(rawQuestionForScope).length === 0 &&
    !hasSpecificUnresolvedCollegeReference(rawQuestionForScope, [])
  );
  const isPureComparisonQuotaSwitch = Boolean(
    request.m9Mode &&
    (activeComparisonContext?.options?.length ?? 0) >= 2 &&
    /(?:7\.5\s*%?|government[- ]school\s+quota|govt\.?\s*school\s+quota|general\s+academic|அரசுப்?\s*பள்ளி\s*ஒதுக்கீடு)/i.test(rawQuestionForScope) &&
    detectM9EducationalBranchCodes(rawQuestionForScope).length === 0
  );
  const needsAdaptiveComparisonScope = Boolean(
    request.m9Mode && options.adaptiveInterpreter && (activeComparisonContext?.options?.length ?? 0) >= 2 &&
    !isPureComparisonQuotaSwitch &&
    (hasComparisonContextModification || detectM9Stage3Handoff(rawQuestionForScope).isCutoffOrCommunityQuery)
  );
  const isPersonalHostelPreferenceQuestion =
    request.m9Mode &&
    !hasSpecificUnresolvedCollegeReference(rawQuestionForScope, detectM9ExplicitCollegeCodes(rawQuestionForScope)) &&
    /(?:hostel|விடுதி)/i.test(rawQuestionForScope) &&
    /(?:branch|course|field|engineering|study|choose|interested|எந்த\s*பிரிவு|பாடப்பிரிவு|படிக்க|பாடம்|தேர்வு|ஆர்வம்|வேண்டாம்|prefer|விருப்பம்)/i.test(rawQuestionForScope) &&
    !/(?:exact|current|actual|how\s+much|fee\s+schedule|கட்டணம்\s*எவ்வளவு|சரியான\s*கட்டணம்)/i.test(rawQuestionForScope);
  const isEducationalTradeoffQuestion = request.m9Mode && (
    classifyM10GuidanceScope(minimizedQuestion) === "COLLEGE_BRANCH_TRADEOFF" ||
    /(?:branch.{0,24}(?:interest|prefer|choose|weigh)|(?:weigh|torn\s+between).{0,32}branch|family.{0,40}(?:branch|software)|குடும்பம்.{0,30}(?:பிரிவு|பொறியியல்))/i.test(minimizedQuestion)
  );
  const activeHistorical = temporaryConversation.m9Search?.historicalContext;
  const hasHistoricalDimensionFollowUp = Boolean(
    request.m9Mode && isHistoricalContextModification(rawQuestionForScope, activeHistorical)
  );
  const isComparativeAffordabilityFollowUp = Boolean(
    request.m9Mode && isComparativeAffordabilityRequest(rawQuestionForScope, activeComparisonContext)
  );
  const hasContextualHistoricalBranchFollowUp =
    Boolean(
      request.m9Mode &&
      temporaryConversation.m9Search?.historicalContext?.collegeCodes?.length &&
      temporaryConversation.m9Search?.historicalContext?.branch &&
      detectM9EducationalBranchCodes(minimizedQuestion).length > 0 &&
      detectM9ExplicitCollegeCodes(minimizedQuestion).length === 0 &&
      !detectM9Stage3Handoff(minimizedQuestion).districts.some((district) => district !== temporaryConversation.m9Search?.historicalContext?.district) &&
      /(?:same\s+college|that\s+college|there|what\s+about|அதே\s*கல்லூரி|அந்தக்?\s*கல்லூரி)/i.test(minimizedQuestion)
    );
  const isContextualQuotaSwitchFollowUp =
    Boolean(
      request.m9Mode &&
      (temporaryConversation.m9Search?.historicalContext?.collegeCodes?.length ||
        (activeComparisonContext?.options && activeComparisonContext.options.length >= 2))
    ) &&
    /(?:same\s+(?:info|information|data|(?:two\s+)?(?:options?|colleges?))|under\s+(?:the\s+)?7\.5\s*%?|what\s+about\s+(?:the\s+)?7\.5|7\.5\s*%?\s*(?:quota|ல|ல்)|அதே.*(?:தரவு|விவரம்|விருப்ப)|7\.5.*(?:ஒதுக்கீடு|கட்-?ஆஃப்))/i.test(minimizedQuestion) &&
    !/(?:who\s+is\s+eligible|eligibility|eligible|தகுதியானவர்|தகுதி\s*என்ன)/i.test(minimizedQuestion);
  const earlyStage3Signal = request.m9Mode
    ? detectM9Stage3Handoff(minimizedQuestion, m9HandoffPreferences(separated), separated.effectiveRequest)
    : null;
  const skipEarlyForGovernedHistoricalLookup = Boolean(
    earlyStage3Signal &&
    (earlyStage3Signal.isCutoffOrCommunityQuery || separated.effectiveRequest?.intent === "HISTORICAL_COMPARISON") &&
    routed.route !== "BLOCKED_REQUEST" &&
    (earlyStage3Signal.explicitCollegeCodes.length > 0 || earlyStage3Signal.branch || activeHistorical?.collegeCodes?.length)
  );

  // Privacy-safe non-persistent sensitive re-entry guard: when a student refers to
  // a prior cutoff/marks ("same cutoff", "adhe cutoff", "அதே கட்-ஆஃப்") without
  // re-entering them in this turn, ask cleanly for re-entry instead of silently
  // substituting stale historical context.
  if (request.m9Mode && routed.blockedReason !== "PROHIBITED_ACTION" && detectSensitiveReentryReference(rawQuestionForScope)) {
    const namedForPublicInfo = detectM9ExplicitCollegeCodes(rawQuestionForScope).filter((c) => COHORT_300_METADATA[c] !== undefined);
    const publicCollegeNotes = namedForPublicInfo.slice(0, 2).map((code) => {
      const meta = COHORT_300_METADATA[code]!;
      const offerings = [...new Set(
        HISTORICAL_OBSERVATIONS.getAllGovernedOfferings()
          .filter((o) => o.collegeCode === code && !HISTORICAL_OBSERVATIONS.isOfferingHeld(code, o.programmeCode))
          .map((o) => o.programmeCode)
      )];
      const branchSample = offerings.slice(0, 12).join(", ") + (offerings.length > 12 ? ` (+${offerings.length - 12})` : "");
      return language === "ta"
        ? `• ${meta.name} (${meta.code}, ${meta.district} — ${meta.type}): ஆளுகை செய்யப்பட்ட பிரிவுகள் — ${branchSample}.`
        : `• ${meta.name} (${meta.code}, ${meta.district} — ${meta.type}): governed branches — ${branchSample}.`;
    });
    const publicInfoAddon = publicCollegeNotes.length > 0
      ? (language === "ta"
          ? `\n\nபொது ஆளுகை விவரம் (மதிப்பெண்/சமூகப் பிரிவு சேமிக்கப்படவில்லை):\n${publicCollegeNotes.join("\n")}`
          : `\n\nPublic governed information (no marks/community stored):\n${publicCollegeNotes.join("\n")}`)
      : "";
    const reentryReply =
      (language === "ta"
        ? "தனியுரிமைப் பாதுகாப்புக்காக உங்கள் முந்தைய கட்-ஆஃப் மதிப்பெண்ணும் சமூகப் பிரிவும் (Community) உரையாடல்களில் சேமிக்கப்படுவதில்லை. முந்தைய ஒதுக்கீட்டுப் பதிவுகளைப் பார்க்க, இந்தக் கேள்வியில் உங்கள் கட்-ஆஃப் மற்றும் சமூகப் பிரிவை மீண்டும் உள்ளிடவும் (அல்லது கீழே உள்ள ஒப்பீட்டுப் படிவத்தைப் பயன்படுத்தவும்)."
        : "For your privacy, your previous cutoff mark and community are not stored across turns. To check historical allotment records for the college, district, year, or branch you asked about, please re-enter your cutoff mark and community in this turn (or use the private comparison form below).") +
      publicInfoAddon;
    const publicCollegeActions: MentorSiteAction[] = namedForPublicInfo.slice(0, 2).map((code) => ({
      actionKind: "OPEN_COLLEGE",
      canonicalIds: { collegeCode: code },
      payload: { collegeCode: code },
      displayLabel: `${COHORT_300_METADATA[code]?.name.split(",")[0] ?? code} (${code})`,
      requiresConfirmation: false,
      validationResult: "VALID",
    }));
    const convCleared = {
      ...temporaryConversation,
      m9Search: temporaryConversation.m9Search
        ? { ...temporaryConversation.m9Search, historicalContext: undefined, ...(namedForPublicInfo.length > 0 ? { lastCollegeCodes: namedForPublicInfo } : {}) }
        : undefined,
    };
    const nextConv = recordServerTurn(convCleared, minimizedQuestion, reentryReply, "CLARIFICATION_REQUIRED");
    sessionStore.saveTurn(request.sessionId, nextConv);
    const res: MentorResponse = {
      status: "ok",
      responseStatus: "CLARIFICATION_REQUIRED",
      answerPolicy: "CLARIFICATION",
      mentorMode,
      providerMode: mentorMode,
      explanationSource: "DETERMINISTIC",
      provider: "none",
      route: "DETERMINISTIC",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: reentryReply,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeOfficialGuidance: false,
        includeReset: temporaryConversation.turnCount >= 1,
        extraActions: publicCollegeActions,
      }),
      suggestedFollowUps:
        language === "ta"
          ? ["178.5 MBC 2024 Round 2 திருச்சி ECE தரவு காட்டுங்க", "கட்-ஆஃப் எப்படி கணக்கிடுவது?"]
          : ["Show 178.5 MBC 2024 Round 2 Trichy ECE records", "How is TNEA cutoff calculated?"],
      officialEscalation: null,
      conversationState: nextConv,
      groundingPacket: undefined,
      fallbackSource: null,
      validatorError: null,
    };
    return withBypassTelemetry(res, "PRIVACY_SENSITIVE_REENTRY", ["privacy_reentry_guard"]);
  }

  // Stage 1 LLM-first boundary: when authoritative adaptive mode is active, do NOT allow
  // legacy regex handlers (practicalCounselling, m10Scope, routed.route early returns) to
  // intercept the raw student question before adaptiveInterpreter classifies it.
  if (narrowStage0Only) {
    return null;
  }

  // M11-T05: Practical counselling, choice-order strategy, pre-lock checklist,
  // low-cutoff/alternative pathways, family alignment, affordability & official
  // rule guidance — executes BEFORE generic cutoff/round handoffs (GAP-04B) and
  // suppresses stale activeSearch filter chips (GAP-08), while NEVER bypassing
  // BLOCKED_REQUEST safety guards or T04 structured comparisons.
  const hasReleaseCDecisionPath =
    isExplicitBudgetBreakdownQuery(rawQuestionForScope) ||
    isExplicitTneaDecisionRequest(rawQuestionForScope) ||
    Boolean(buildTrackBPathwayComparison({ question: rawQuestionForScope, language }));

  const explicitTneaQuestionInPreCheck =
    (/\b(?:tnea|7\.5\s*%?|government[- ]school\s+quota|govt\.?\s*school\s+quota|engineering\s+counselling)\b|7\.5\s*%?\s*(?:அரசுப்?\s*பள்ளி|ஒதுக்கீடு)/i.test(rawQuestionForScope)) ||
    detectM9ExplicitCollegeCodes(rawQuestionForScope).length > 0;
  const isActiveNonEngTrackInPreCheck = Boolean(
    request.m9Mode &&
    !explicitTneaQuestionInPreCheck &&
    (temporaryConversation.m9Search?.activeTrack === "tn_awareness" ||
      temporaryConversation.m9Search?.subjectEligibilityContext === "BIO_NO_MATH" ||
      temporaryConversation.m9Search?.subjectEligibilityContext === "COMMERCE_ARTS")
  );
  const routedNamedAssistance =
    routed.route === "INSUFFICIENT_EVIDENCE" &&
    routed.insufficientReason === "UNSUPPORTED_FACT_DOMAIN" &&
    extractRequestedKnowledgeUnitIds(rawQuestionForScope).some((id) => id === "K08" || id === "K09");
  const practicalCounselling =
    request.m9Mode &&
    !isActiveNonEngTrackInPreCheck &&
    routed.route !== "BLOCKED_REQUEST" &&
    routed.route !== "CANONICAL_REVIEWED" &&
    (routed.route !== "INSUFFICIENT_EVIDENCE" || routedNamedAssistance) &&
    !hasReleaseCDecisionPath &&
    !isContextualQuotaSwitchFollowUp &&
    !isComparativeAffordabilityFollowUp &&
    !hasHistoricalDimensionFollowUp &&
    !needsAdaptiveComparisonScope &&
    !isPersonalHostelPreferenceQuestion &&
    !isT04StructuredCompare &&
    !/(?:compare|versus|\bvs\.?\b|ஒப்பி)/i.test(rawQuestionForScope)
      ? tryHandlePracticalCounselling(
          rawQuestionForScope,
          language,
          temporaryConversation.m9Search?.historicalContext,
          temporaryConversation.m9Search?.activeTopic
        )
      : null;
  if (practicalCounselling?.handled &&
      (!routedNamedAssistance || practicalCounselling.intent !== "AFFORDABILITY_AND_SCHOLARSHIPS")) {
    const isVerified = practicalCounselling.evidenceCategories.includes("VERIFIED");
    const responseStatus: MentorResponseStatus = isVerified ? "CANONICAL" : "REVIEWED_EDUCATIONAL";
    const nextHistoricalContext =
      practicalCounselling.updatedHistoricalContext !== undefined
        ? practicalCounselling.updatedHistoricalContext ?? undefined
        : practicalCounselling.suppressStaleSearchActions
          ? undefined
          : temporaryConversation.m9Search?.historicalContext;
    const nextTopic =
      practicalCounselling.intent === "AFFORDABILITY_AND_SCHOLARSHIPS"
        ? (/(?:7\.5|government\s*school|govt\.?\s*school|g\.?o\.?\s*221|அரசுப்?\s*பள்ளி)/i.test(rawQuestionForScope) ? "seven_point_five" as const : "scholarships" as const)
        : practicalCounselling.intent === "CHOICE_ORDER_BACKUP_TRAP" || practicalCounselling.intent === "CHOICE_FILLING_STRATEGY" || practicalCounselling.intent === "PRE_LOCK_CHECKLIST" || practicalCounselling.intent === "POST_ALLOTMENT_AND_MISSED_DEADLINE"
          ? "counselling" as const
          : temporaryConversation.m9Search?.activeTopic;
    const convCleaned = {
      ...temporaryConversation,
      m9Search: {
        ...(temporaryConversation.m9Search ?? {}),
        ...(practicalCounselling.suppressStaleSearchActions
          ? { lastCollegeCodes: undefined, comparisonContext: undefined }
          : {}),
        historicalContext: nextHistoricalContext,
        ...(nextTopic ? { activeTopic: nextTopic } : {}),
      },
    };
    const nextConv = recordServerTurn(convCleaned, minimizedQuestion, practicalCounselling.reply, responseStatus);
    sessionStore.saveTurn(request.sessionId, nextConv);
    const res: MentorResponse = {
      status: "ok",
      responseStatus,
      answerPolicy: isVerified ? "GOVERNED_DETERMINISTIC" : "REVIEWED_EDUCATIONAL",
      mentorMode,
      explanationSource: isVerified ? "CANONICAL" : "REVIEWED_EDUCATIONAL",
      evidenceCategories: practicalCounselling.evidenceCategories,
      provider: "none",
      route: isVerified ? "CANONICAL_REVIEWED" : "DETERMINISTIC",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: practicalCounselling.reply,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeOfficialGuidance: false,
        includeReset: nextConv.turnCount > 0,
        extraActions: practicalCounselling.actions,
      }),
      suggestedFollowUps: practicalCounselling.followUps,
      officialEscalation: null,
      conversationState: nextConv,
      ...m9EffectivePayload,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: mentorMode,
      provider: res.provider,
      response_status: res.responseStatus,
      validation_result: "PASS",
      retrieval_status: "NOT_USED",
      fallback_source: null,
      validator_category: null,
      provider_status: "NONE",
      latency_ms: Date.now() - started,
    });
    return res;
  }

  const namedCollegeBranchLearningRequest = Boolean(
    request.m9Mode && earlyStage3Signal?.explicitCollegeCodes.length && earlyStage3Signal.branch &&
    asksForBranchLearningOrCurriculum(rawQuestionForScope)
  );
  const isOfficialScheduleEscalation =
    routed.route === "INSUFFICIENT_EVIDENCE" &&
    routed.insufficientReason === "OFFICIAL_SCHEDULE_ESCALATION";
  const m10Scope =
    request.m9Mode &&
    !isOfficialScheduleEscalation &&
    !hasReleaseCDecisionPath &&
    !isT04StructuredCompare &&
    !isComparativeAffordabilityFollowUp &&
    !hasContextualHistoricalBranchFollowUp &&
    !isContextualQuotaSwitchFollowUp &&
    !hasHistoricalDimensionFollowUp &&
    !isPersonalHostelPreferenceQuestion &&
    !needsAdaptiveComparisonScope &&
    !namedCollegeBranchLearningRequest &&
    (routed.route !== "BLOCKED_REQUEST" || /\b(?:best\s+order|arrange|choice\s*list)\b/i.test(minimizedQuestion))
      ? classifyM10GuidanceScope(minimizedQuestion, separated.effectiveRequest?.pendingTask?.missingSlots.includes("metricType"))
      : null;
  // AI Orchestration Principle: When an active explanation provider is configured (live or mock spy),
  // allow open-ended educational trade-off mentorship (COLLEGE_BRANCH_TRADEOFF) to flow to grounded
  // LLM reasoning rather than suppressing it deterministically. Keep deterministic authority for
  // facts, numbers, eligibility, rank metrics, and official procedures.
  const hasConfiguredExplanationProvider = Boolean(
    options.explanationProvider || options.provider || mentorMode !== "MOCK_ONLY"
  );
  if (m10Scope && !(m10Scope === "COLLEGE_BRANCH_TRADEOFF" && (hasConfiguredExplanationProvider || options.adaptiveInterpreter))) {
    const governedMetric = m10Scope === "RANK_METRIC" || m10Scope === "HISTORICAL_MEANING" || m10Scope === "CHOICE_ORDER";
    let reply = buildM10GuidanceReply(
      m10Scope,
      language,
      separated.explicitPreferences.branchInterest?.split(",")[0],
      rawQuestionForScope,
    );
    let choiceExtraActions: ReturnType<typeof proposeM9HandoffActions> = [];
    if (m10Scope === "CHOICE_ORDER") {
      const m9ChoiceHandoff = detectM9Stage3Handoff(
        rawQuestionForScope,
        m9HandoffPreferences(separated),
        separated.effectiveRequest
      );
      if (m9ChoiceHandoff.cutoff !== null && m9ChoiceHandoff.community !== null) {
        const preview = buildM9DeterministicCollegePreview(m9ChoiceHandoff, language);
        if (preview.lines.length > 0) {
          reply += language === "ta"
            ? `\n\nஉங்கள் கட்-ஆஃப் மதிப்பெண்ணுக்கு அருகிலுள்ள 2026 சுற்று-1 மாதிரிப் பட்டியல் (அதிகம் → குறைவு; இது தரவரிசை அல்லது சேர்க்கை உத்தரவாதம் அல்ல):\n${preview.lines.join("\n")}\n\nசரியான மற்றும் முழுமையான விருப்பப் பட்டியல் (Choice List) தயாரிக்க, பிற கல்லூரிகளையும் சுற்றுகளையும் கீழே உள்ள முழுப் பட்டியல் பொத்தானில் சரிபார்க்கவும்.`
            : `\n\nSample 2026 Round 1 colleges around your cutoff (high to low — not a ranking or admission guarantee):\n${preview.lines.join("\n")}\n\nTo prepare a proper choice list across all colleges and rounds, check the full deterministic comparison list below.`;
        }
        choiceExtraActions = proposeM9HandoffActions(m9ChoiceHandoff, language);
      }
    }
    const responseStatus = governedMetric ? "DETERMINISTIC" : "REVIEWED_EDUCATIONAL";
    const nextConv = recordServerTurn(temporaryConversation, minimizedQuestion, reply, responseStatus);
    sessionStore.saveTurn(request.sessionId, nextConv);
    const res: MentorResponse = {
      status: "ok",
      responseStatus,
      answerPolicy: governedMetric ? "GOVERNED_DETERMINISTIC" : "REVIEWED_EDUCATIONAL",
      mentorMode,
      explanationSource: governedMetric ? "DETERMINISTIC" : "REVIEWED_EDUCATIONAL",
      evidenceCategories: governedMetric ? ["VERIFIED"] : ["GENERAL_GUIDANCE", "UNKNOWN"],
      provider: "none",
      route: "DETERMINISTIC",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeOfficialGuidance: governedMetric,
        includeReset: nextConv.turnCount > 0,
        ...(choiceExtraActions.length > 0 ? { extraActions: choiceExtraActions } : {}),
      }),
      suggestedFollowUps: [],
      officialEscalation: null,
      conversationState: nextConv,
      ...m9EffectivePayload,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: mentorMode,
      provider: res.provider,
      response_status: res.responseStatus,
      validation_result: "BYPASS",
      retrieval_status: "NOT_USED",
      fallback_source: null,
      validator_category: null,
      provider_status: "NONE",
      latency_ms: Date.now() - started,
    });
    return res;
  }

  const skipEarlyNeedsTwoOptionsForT04 =
    Boolean(request.m9Mode) &&
    routed.route === "INSUFFICIENT_EVIDENCE" &&
    (routed.insufficientReason === "COMPARISON_NEEDS_TWO_OPTIONS" ||
      (routed.insufficientReason === "UNSUPPORTED_FACT_DOMAIN" && isT04StructuredCompare)) &&
    (isT04StructuredCompare || Boolean(temporaryConversation.m9Search?.comparisonContext));
  const skipEarlyVariantFaqForT04 =
    Boolean(request.m9Mode) &&
    routed.route === "CANONICAL_REVIEWED" &&
    /(?:self[\s-]*supporting|\(ss\))/i.test(String(request.question ?? minimizedQuestion)) &&
    (isT04StructuredCompare || Boolean(temporaryConversation.m9Search?.comparisonContext));
  const skipEarlyForHistoricalBranchFollowUp = hasContextualHistoricalBranchFollowUp;
  const skipEarlyForComparisonAffordabilityFollowUp = isComparativeAffordabilityFollowUp;
  const skipEarlyForContextualQuotaSwitch = isContextualQuotaSwitchFollowUp;
  const explicitDistrictDiscovery = isExplicitDistrictDiscoveryRequest(rawQuestionForScope);
  const earlyDistrictEntitySignal = request.m9Mode
    ? detectM9Stage3Handoff(rawQuestionForScope)
    : null;
  const unresolvedDistrictEntityReference = Boolean(
    request.m9Mode && earlyDistrictEntitySignal &&
    hasUnresolvedInstitutionDistrictScope(rawQuestionForScope, earlyDistrictEntitySignal) &&
    !explicitDistrictDiscovery && !hasContextualHistoricalBranchFollowUp &&
    !isContextualQuotaSwitchFollowUp && !hasHistoricalDimensionFollowUp &&
    !hasComparisonContextModification && !hasActiveComparisonBranchFollowUp
  );
  const adaptiveDistrictEntityResolution = Boolean(
    unresolvedDistrictEntityReference && options.adaptiveInterpreter
  );
  const failClosedDistrictEntityResolution = unresolvedDistrictEntityReference && !options.adaptiveInterpreter;
  const skipEarlyForAdaptiveEntityResolution = Boolean(
    request.m9Mode && options.adaptiveInterpreter &&
    (hasSpecificUnresolvedCollegeReference(rawQuestionForScope, detectM9ExplicitCollegeCodes(rawQuestionForScope)) ||
      adaptiveDistrictEntityResolution ||
      (Boolean(separated.effectiveRequest?.clarification) &&
        (earlyDistrictEntitySignal?.districts.length ?? 0) > 0 &&
        (earlyDistrictEntitySignal?.explicitCollegeCodes.length ?? 0) === 0))
  );

  if (failClosedDistrictEntityResolution) {
    const reply = language === "ta"
      ? "இந்த மாவட்டம் மற்றும் பாடப்பிரிவு குறிப்புடன் ஒரு கல்லூரி தொடர்பான கேள்வி இருப்பது தெரிகிறது; ஆனால் எந்த ஆளுகை செய்யப்பட்ட கல்லூரி என்பதை உறுதிப்படுத்த முடியவில்லை. சரியான பெயர் அல்லது TNEA குறியீட்டைத் தெரிவிக்கவும். மாவட்டத்தில் உள்ள கல்லூரிகளைப் பொதுவாகப் பார்க்க விரும்பினால், மாவட்டப் பட்டியலைத் தெளிவாகக் கேளுங்கள்."
      : "This looks like a college-specific question for the district and programme you mentioned, but I could not identify a governed institution. Please give its official name or TNEA code. If you meant a district-wide list, ask for that explicitly. ";
    const clarificationBase = {
      ...temporaryConversation,
      m9Search: {
        ...temporaryConversation.m9Search,
        district: undefined,
        districts: undefined,
        branch: undefined,
        historicalContext: undefined,
        comparisonContext: undefined,
      },
    };
    const nextConv = recordServerTurn(clarificationBase, minimizedQuestion, reply, "CLARIFICATION_REQUIRED");
    sessionStore.saveTurn(request.sessionId, nextConv);
    const res: MentorResponse = {
      status: "ok",
      responseStatus: "CLARIFICATION_REQUIRED",
      answerPolicy: "CLARIFICATION",
      explanationSource: "DETERMINISTIC",
      mentorMode,
      provider: "none",
      route: "DETERMINISTIC",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, { includeOfficialGuidance: true, includeReset: true }),
      suggestedFollowUps: [],
      officialEscalation: null,
      conversationState: nextConv,
      ...m9EffectivePayload,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: mentorMode,
      provider: res.provider,
      response_status: res.responseStatus,
      validation_result: "BYPASS",
      retrieval_status: "NOT_USED",
      fallback_source: null,
      validator_category: null,
      provider_status: "NONE",
      latency_ms: Date.now() - started,
    });
    return res;
  }

  const skipEarlyTneaCanonicalForNonEngTrack = Boolean(
    request.m9Mode &&
    !explicitTneaQuestionInPreCheck &&
    routed.route !== "BLOCKED_REQUEST" &&
    (temporaryConversation.m9Search?.activeTrack === "tn_awareness" ||
      temporaryConversation.m9Search?.subjectEligibilityContext === "BIO_NO_MATH" ||
      temporaryConversation.m9Search?.subjectEligibilityContext === "COMMERCE_ARTS")
  );

  if (routed.route !== "AI_EXPLANATION_MOCK" && beginnerEngineeringOrientation?.activeTrack !== "tnea" && !skipEarlyTneaCanonicalForNonEngTrack && !hasReleaseCDecisionPath && !skipEarlyNeedsTwoOptionsForT04 && !skipEarlyVariantFaqForT04 && !skipEarlyForHistoricalBranchFollowUp && !skipEarlyForComparisonAffordabilityFollowUp && !skipEarlyForContextualQuotaSwitch && !skipEarlyForAdaptiveEntityResolution && !isPersonalHostelPreferenceQuestion && !isEducationalTradeoffQuestion && !hasHistoricalDimensionFollowUp && !skipEarlyForGovernedHistoricalLookup && !namedCollegeBranchLearningRequest && !needsAdaptiveComparisonScope && !hasActiveComparisonBranchFollowUp) {
    const status: MentorResponse["status"] = routed.route === "BLOCKED_REQUEST" ? "blocked" : "ok";
    const responseStatus = mapRouteToStatus(routed);
    const officialEscalation = buildOfficialEscalation(routed, language);
    const m9HandoffEarly = earlyStage3Signal;
    const rawEarlyQuestion = String(request.question ?? minimizedQuestion);
    const isSystemOrGeneralCollegeQuery =
      /\b(?:autonomous|affiliated|govt\.?\s*aided|self[- ]?financing|university\s+campus)\b|தன்னாட்சி|இணைப்பு|tamil\s*pudhalvan|pudhumai\s*penn|தமிழ்\s*புதல்வன்|புதுமைப்\s*பெண்/i.test(rawEarlyQuestion) ||
      /(?:hostel\s*(?:fee|fees)|விடுதி(?:\s*கட்டணம்)?).*(?:கட்ட\s*முடியாது|முடியாது|cannot|can't|avoid|no\s+hostel)|(?:daily\s*(?:bus|commute|travel)|day\s*scholar|தினமும்\s*(?:பஸ்|பேருந்து|வந்து\s*போக)|வீட்டிலிருந்து)/i.test(rawEarlyQuestion);
    const unresolvedCollegeMention = m9HandoffEarly
      ? hasSpecificUnresolvedCollegeReference(minimizedQuestion, m9HandoffEarly.explicitCollegeCodes)
      : false;
  const lastCollegeCodes = temporaryConversation.m9Search?.lastCollegeCodes ?? [];
  const hasCollegeAnaphora =
    /\b(?:that\s+college|this\s+college|there)\b|அந்தக்?\s*கல்லூரி|இந்தக்?\s*கல்லூரி|அங்கு(?:ள்ள)?/i.test(minimizedQuestion);
  const resolvedEarlyCollegeCodes = (() => {
    const explicit = m9HandoffEarly?.explicitCollegeCodes ?? [];
    if (explicit.length > 0) return explicit;
    return hasCollegeAnaphora ? [...lastCollegeCodes] : [];
  })();
  const m9EarlyGrounding = request.m9Mode && m9HandoffEarly && context.selected_evidence.length === 0
    ? buildM9DirectoryGrounding({
        signal: { ...m9HandoffEarly, explicitCollegeCodes: resolvedEarlyCollegeCodes },
        question: minimizedQuestion,
        language,
      })
    : null;
  const allowEarlyPractical =
    request.m9Mode &&
    m9HandoffEarly &&
    !isT04StructuredCompare &&
    !isSystemOrGeneralCollegeQuery &&
    (resolvedEarlyCollegeCodes.length > 0 ||
      (routed.route === "INSUFFICIENT_EVIDENCE" && routed.insufficientReason === "UNSUPPORTED_FACT_DOMAIN"));
  const m9EarlyPractical = allowEarlyPractical
    ? buildM9PracticalGuidance({
        question: rawEarlyQuestion,
        language,
        colleges: (m9EarlyGrounding?.directoryMatches ?? []).filter((college) =>
          resolvedEarlyCollegeCodes.includes(college.college_code)
        ),
        branchOverviews: m9EarlyGrounding?.branchOverviews ?? [],
        hasUnresolvedCollegeReference: Boolean(unresolvedCollegeMention) && resolvedEarlyCollegeCodes.length === 0,
        asksForOutcomes: /placement|placed|salary|package|recruiters?|internships?|labs?|laborator|projects?|career|jobs?|வேலைவாய்ப்பு|சம்பளம்|பயிற்சி|இன்டர்ன்|ஆய்வகம்|திட்டப்பணி/i.test(rawEarlyQuestion),
      })
    : null;
  let replyText = m9EarlyPractical?.reply ?? routed.canonicalAnswer ?? "";
  if (
    request.m9Mode &&
    routed.route === "DETERMINISTIC" &&
    routed.blockedReason !== "PROHIBITED_ACTION" &&
    !hasSpecificUnresolvedCollegeReference(minimizedQuestion, resolvedEarlyCollegeCodes)
  ) {
    const earlyRequestedBranches = detectM9EducationalBranchCodes(minimizedQuestion);
    if (earlyRequestedBranches.length >= 2) {
      replyText = enforceAnswerCompleteness({
        reply: replyText,
        language,
        requestedBranchCodes: earlyRequestedBranches,
        branchOverviews: m9EarlyGrounding?.branchOverviews,
        maxLength: MAX_RESPONSE_LENGTH,
      });
    }
  }
  const clearComparisonOnTopicReset =
    Boolean(request.m9Mode) &&
    Boolean(temporaryConversation.m9Search?.comparisonContext) &&
    !isT04StructuredCompare &&
    !/(?:instead\s+of|replace|swap|change|switch|what\s+about|tell\s+me\s+more|more\s+about|focus\s+on|பதிலாக|மாற்றி|பதில்|பற்றி\s*மேலும்)/i.test(rawEarlyQuestion);
  const baseConvForEarly = clearComparisonOnTopicReset
    ? {
        ...temporaryConversation,
        m9Search: { ...temporaryConversation.m9Search, comparisonContext: undefined, historicalContext: undefined },
      }
    : routed.route === "CANONICAL_REVIEWED" && temporaryConversation.m9Search?.historicalContext
      ? {
          ...temporaryConversation,
          m9Search: { ...temporaryConversation.m9Search, historicalContext: undefined },
        }
      : temporaryConversation;
  const earlyActiveTopic =
    routed.canonicalTopic === "SEVEN_POINT_FIVE" || routed.insufficientReason === "SEVEN_POINT_FIVE_VERIFICATION"
      ? ("seven_point_five" as const)
      : routed.canonicalTopic === "COUNSELLING_TERMS"
        ? ("counselling" as const)
        : undefined;
  const convWithLastCollege =
    request.m9Mode && (resolvedEarlyCollegeCodes.length > 0 || earlyActiveTopic)
      ? {
          ...baseConvForEarly,
          m9Search: {
            ...baseConvForEarly.m9Search,
            ...(resolvedEarlyCollegeCodes.length > 0 ? { lastCollegeCodes: resolvedEarlyCollegeCodes.slice(0, 2) } : {}),
            ...(earlyActiveTopic ? { activeTopic: earlyActiveTopic } : {}),
          },
        }
      : baseConvForEarly;
  const nextConv = recordServerTurn(
    convWithLastCollege,
    minimizedQuestion,
    replyText,
    responseStatus
  );
    sessionStore.saveTurn(request.sessionId, nextConv);
    const allowEarlyHandoffActions = Boolean(
      request.m9Mode &&
        m9HandoffEarly &&
        (m9HandoffEarly.isCutoffOrCommunityQuery ||
          m9HandoffEarly.districts.length > 0 ||
          m9HandoffEarly.type !== null) &&
        (routed.route === "DETERMINISTIC" ||
          (routed.route === "BLOCKED_REQUEST" && routed.blockedReason === "PREDICTION_OR_RANKING") ||
          (routed.route === "INSUFFICIENT_EVIDENCE" &&
            routed.insufficientReason === "SEVEN_POINT_FIVE_VERIFICATION") ||
          routed.canonicalTopic === "SEVEN_POINT_FIVE")
    );
    const res: MentorResponse = {
      status,
      responseStatus,
      mentorMode,
      ...(m9EarlyPractical
        ? {
            answerPolicy: "UNKNOWN_VERIFICATION_REQUIRED" as const,
            explanationSource: "DETERMINISTIC" as const,
            evidenceCategories: m9EarlyPractical.evidenceCategories,
          }
        : {}),
      provider: "none",
      route: routed.route,
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: replyText,
      ...(m9EarlyPractical ? { presentation: buildGuidedPresentationFromReply(replyText, language, temporaryConversation.m9Search?.activeTrack ?? "tnea") } : {}),
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeOfficialGuidance:
          responseStatus === "OFFICIAL_ESCALATION" || responseStatus === "INSUFFICIENT_EVIDENCE",
        includeReset: temporaryConversation.turnCount >= 1,
        ...((allowEarlyHandoffActions || m9EarlyPractical) && m9HandoffEarly
          ? { extraActions: proposeM9HandoffActions(m9HandoffEarly, language) }
          : {}),
      }),
      ...(request.m9Mode && m9HandoffEarly
        ? {
            suggestedFollowUps: buildContextualFollowUps({
              signal: m9HandoffEarly,
              question: minimizedQuestion,
              separated,
              language,
              turnCount: nextConv.turnCount,
              sessionStore,
              sessionId: request.sessionId,
            }),
          }
        : {}),
      officialEscalation,
      conversationState: nextConv,
      ...m9EffectivePayload,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: mentorMode,
      provider: res.provider,
      response_status: responseStatus,
      validation_result: "BYPASS",
      retrieval_status: "NOT_USED",
      fallback_source: null,
      validator_category: null,
      provider_status: "NONE",
      latency_ms: Date.now() - started,
    });
    return res;
  }

  return null;
}

function labelEarlyM9AnswerPolicy(request: MentorRequest, response: MentorResponse | null): MentorResponse | null {
  if (!response || !request.m9Mode || response.answerPolicy) return response;
  const answerPolicy = response.responseStatus === "CLARIFICATION_REQUIRED"
    ? "CLARIFICATION"
    : response.responseStatus === "INSUFFICIENT_EVIDENCE" || response.responseStatus === "OFFICIAL_ESCALATION"
      ? "UNKNOWN_VERIFICATION_REQUIRED"
      : response.responseStatus === "AI_ASSISTED" || response.responseStatus === "AI_ASSISTED_MOCK"
        ? "LLM_GROUNDED_EXPLANATION"
        : "GOVERNED_DETERMINISTIC";
  const explanationSource = response.explanationSource ?? (
    response.route === "CANONICAL_REVIEWED" ? "CANONICAL"
      : response.route === "DETERMINISTIC" ? "DETERMINISTIC"
        : response.route === "AI_EXPLANATION_PROVIDER" ? "EXTERNAL_PROVIDER"
          : response.route === "AI_EXPLANATION_MOCK" ? "MOCK_PROVIDER"
            : "NONE"
  );
  const evidenceCategories = response.evidenceCategories ?? (
    explanationSource === "CANONICAL" || explanationSource === "DETERMINISTIC"
      ? ["VERIFIED" as const]
      : explanationSource === "REVIEWED_EDUCATIONAL" || explanationSource === "EXTERNAL_PROVIDER"
        ? ["GENERAL_GUIDANCE" as const]
        : answerPolicy === "UNKNOWN_VERIFICATION_REQUIRED"
          ? ["UNKNOWN" as const]
          : []
  );
  return { ...response, answerPolicy, explanationSource, evidenceCategories };
}

function hasSpecificUnresolvedCollegeReference(question: string, explicitCollegeCodes: readonly string[]): boolean {
  return hasUnresolvedNamedInstitutionReference(question, explicitCollegeCodes);
}

function hasUnresolvedInstitutionDistrictScope(
  question: string,
  signal: Pick<M9Stage3HandoffSignal, "districts" | "explicitCollegeCodes" | "type" | "branch" | "isCutoffOrCommunityQuery">
): boolean {
  if (signal.explicitCollegeCodes.length > 0 || signal.districts.length === 0 || signal.type !== null) {
    return false;
  }
  if (isExplicitDistrictDiscoveryRequest(question)) return false;
  const hasInstitutionScopeNoun =
    /\b(?:colleges?|campus|institutions?|institutes?|academ(?:y|ies)|universit(?:y|ies))\b|கல்லூரி|நிறுவனம்|பல்கலைக்கழகம்|அகாடமி/i.test(question);
  if (!hasInstitutionScopeNoun) return false;
  const isGenericOrPluralCollegePhrase =
    /\b(?:colleges|campuses|institutions|institutes|academies|universities)\b|கல்லூரிகள்|நிறுவனங்கள்|பல்கலைக்கழகங்கள்/i.test(question) ||
    /\b(?:any|a|an|every|some)\s+(?:[\p{L}]+\s+){0,2}(?:college|campus|institute|academy|university)\b|எந்த\s*(?:ஒரு\s*)?கல்லூரி/iu.test(question) ||
    /\b(?:autonomous|affiliated|govt\.?\s*aided|self[- ]?financing|university\s+campus)\b|தன்னாட்சி|இணைப்பு/i.test(question) ||
    /\bhow\s+(?:can|do|should)\s+i\s+(?:find\s+out|check|verify|know|compare)\b|எப்படி\s*(?:தெரிந்துகொள்வது|சரிபார்ப்பது|ஒப்பி)/i.test(question);
  if (isGenericOrPluralCollegePhrase) return false;
  return Boolean(
    signal.branch ||
    signal.isCutoffOrCommunityQuery ||
    /\b(?:historical|cut[- ]?off|allotment|admission|offer(?:s|ed)?|fees?|tuition|hostel|mess|placement|salary|package|internship|laborator(?:y|ies)|labs?|facilities|syllabus|curriculum|seat|seats)\b|கட்-?ஆஃப்|ஒதுக்கீடு|சேர்க்கை|கட்டணம்|விடுதி|வேலைவாய்ப்பு|சம்பளம்|பயிற்சி|ஆய்வகம்|பாடத்திட்டம்|இருக்கிறதா|உள்ளதா/i.test(question)
  );
}

function isExplicitDistrictDiscoveryRequest(question: string): boolean {
  const sameComparison = /\b(?:same|those|these|both)\b.{0,32}\b(?:options?|colleges?|branches?|choices?)\b|\b(?:same|those|these)\s+(?:two|2)\s+(?:options?|colleges?|branches?|choices?)\b|\b(?:compare|comparison|between|versus|vs\.?)\b.{0,48}\bcolleges?\b|அதே\s*இரண்டு\s*(?:கல்லூரி|விருப்பம்)|(?:அதே|இந்த|அந்த).{0,16}கல்லூரி|இரண்டிலும்/i.test(question);
  if (sameComparison) return false;
  return /\b(?:all|any|every|across\s+(?:the\s+)?district|district[- ]wide|all\s+colleges?|any\s+colleges?|which\s+colleges?|colleges|(?:government|govt|public|private|aided|university)\s+colleges?|colleges?\s+(?:in|near|around|within|list|nearby)|(?:list|show|find|search|browse)(?:\s+me)?\s+(?:(?:all|any|which|the)\s+)?colleges?|(?:list|show|find|search|browse).{0,40}\bcolleges\b)\b|(?:அனைத்து|எல்லா|மாவட்டம்\s*முழுவதும்|மாவட்டக்?\s*கல்லூரிகள்|எந்த.{0,18}கல்லூரி|கல்லூரி.{0,18}பட்டியல்|அரசு\s*கல்லூரிகள்|கல்லூரிகள்|(?:காட்டுங்க|காண்பி).{0,20}கல்லூரிகள்)/i.test(question);
}

/**
 * Synchronous deterministic/mock Mentor entrypoint using the unified state-aware orchestration pipeline.
 */
export function explainWithMentor(
  request: MentorRequest,
  options: ExplainWithMentorOptions = {}
): MentorResponse {
  const preCheck = buildPreCheckFailure(request, options);
  if (preCheck) return labelEarlyM9AnswerPolicy(request, preCheck)!;

  const started = Date.now();
  const resolved = resolveAuthoritativeContext(request, options);
  const early = labelEarlyM9AnswerPolicy(request, handleNonExplanationOrLimit(request, resolved, "MOCK_ONLY", started, options));
  if (early) return early;

  const {
    language,
    disclosure,
    provenance,
    sessionStore,
    minimizedQuestion,
    context,
    separated,
  } = resolved;
  const { governedWorkspace, temporaryConversation } = separated;
  const m9EffectivePayload = buildM9EffectivePayload(request, separated);
  const groundingPacket = buildMentorGroundingPacket(separated, context);
  const provider = options.provider ?? new MockMentorProvider();

  try {
    const rawReply = provider.explain(context, minimizedQuestion);
    const llmPayload = buildLlmContextPayload(
      context,
      request.intent ?? "EXPLAIN_SELECTED_RESULT",
      minimizedQuestion
    );
    let reply = rawReply;
    let responseStatus: MentorResponseStatus = "AI_ASSISTED_MOCK";
    let validationResult: "PASS" | "FALLBACK" = "PASS";
    let fallbackSource: MentorFallbackSource | null = null;
    let validatorError: { readonly category: string; readonly detail: string } | null = null;
    try {
      reply = validateLlmReply(rawReply, llmPayload);
    } catch (valErr) {
      validationResult = "FALLBACK";
      responseStatus = "FALLBACK";
      fallbackSource = "OUTPUT_VALIDATOR";
      validatorError =
        valErr instanceof UnsafeModelOutputError
          ? { category: valErr.category, detail: valErr.detail }
          : { category: "OTHER_VALIDATOR_ERROR", detail: "Output validation failed" };
      reply = new MockMentorProvider().explain(context, "");
    }

    const nextConv = recordServerTurn(
      temporaryConversation,
      minimizedQuestion,
      reply,
      responseStatus
    );
    sessionStore.saveTurn(request.sessionId, nextConv);

    const res: MentorResponse = {
      status: "ok",
      responseStatus,
      mentorMode: "MOCK_ONLY",
      provider: provider.name,
      route: "AI_EXPLANATION_MOCK",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeShortlist: governedWorkspace.shortlistIdsInOrder.length > 0,
        includeReset: temporaryConversation.turnCount >= 1,
      }),
      officialEscalation: null,
      conversationState: nextConv,
      groundingPacket,
      fallbackSource,
      validatorError,
      ...buildM9EffectivePayload(request, separated),
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: "MOCK_ONLY",
      provider: res.provider,
      response_status: responseStatus,
      validation_result: validationResult,
      retrieval_status: "NOT_USED",
      fallback_source: fallbackSource,
      validator_category: validatorError?.category ?? null,
      provider_status: validationResult === "FALLBACK" ? "VALIDATOR_FALLBACK" : "OK",
      latency_ms: Date.now() - started,
    });
    return res;
  } catch {
    const fallbackReply =
      language === "ta"
        ? "தற்போது விளக்கம் உருவாக்க முடியவில்லை. கீழே உள்ள அதிகாரப்பூர்வத் தரவைப் பார்க்கவும்."
        : "Explanation is temporarily unavailable. Please refer to the governed data directly.";
    const nextConv = recordServerTurn(
      temporaryConversation,
      minimizedQuestion,
      fallbackReply,
      "FALLBACK"
    );
    sessionStore.saveTurn(request.sessionId, nextConv);
    const res: MentorResponse = {
      status: "error",
      responseStatus: "FALLBACK",
      mentorMode: "MOCK_ONLY",
      provider: "none",
      route: "INSUFFICIENT_EVIDENCE",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: fallbackReply,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeOfficialGuidance: true,
      }),
      officialEscalation: {
        reason: "PROVIDER_FAILURE",
        officialSourceType: "TNEA_PORTAL",
        officialDestination: "https://www.tneaonline.org/",
        explanation:
          language === "ta"
            ? "அதிகாரப்பூர்வ தகவலுக்கு tneaonline.org தளத்தைப் பார்க்கவும்."
            : "Refer to tneaonline.org for official information.",
      },
      conversationState: nextConv,
      groundingPacket,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: "MOCK_ONLY",
      provider: res.provider,
      response_status: "FALLBACK",
      validation_result: "FALLBACK",
      retrieval_status: "NOT_USED",
      fallback_source: "ORCHESTRATION",
      validator_category: null,
      provider_status: "ORCHESTRATION_ERROR",
      latency_ms: Date.now() - started,
    });
    return res;
  }
}

/**
 * Single authoritative production Mentor orchestration path.
 * Provider-neutral: MockMentorExplanationProvider and external adapters enter through
 * the exact same context resolution, server session store, routing, grounding packet,
 * prose validator, action validator, and status/escalation construction.
 */
async function explainWithMentorCore(
  request: MentorRequest,
  options: ExplainWithMentorOptions = {}
): Promise<MentorResponse> {
  const preCheck = buildPreCheckFailure(request, options);
  if (preCheck) return labelEarlyM9AnswerPolicy(request, preCheck)!;

  const { config, env } = prepareOrchestration(request, options);
  const useExternalProvider = config.provider !== "mock" && !options.explanationProvider && !options.provider;
  const hasConfiguredExplanationProvider = Boolean(options.explanationProvider || options.provider || useExternalProvider);
  const providerMode: MentorResponse["mentorMode"] = useExternalProvider ? "EXTERNAL_PROVIDER" : "MOCK_ONLY";

  const started = Date.now();
  const useAuthoritativeAdaptive = Boolean(request.m9Mode && options.adaptiveInterpreter);
  const resolved = resolveAuthoritativeContext(request, options);
  const early = labelEarlyM9AnswerPolicy(
    request,
    handleNonExplanationOrLimit(request, resolved, providerMode, started, options, useAuthoritativeAdaptive)
  );
  if (early) return early;

  const {
    language,
    disclosure,
    provenance,
    sessionStore,
    minimizedQuestion,
    context,
    separated,
    routed,
  } = resolved;
  const { governedWorkspace, temporaryConversation: initialTemporaryConversation } = separated;
  let temporaryConversation = initialTemporaryConversation;
  const m9EffectivePayload = buildM9EffectivePayload(request, separated);
  let activeComparisonContext = temporaryConversation.m9Search?.comparisonContext;
  const rawQuestionForScope = String(request.question ?? minimizedQuestion);
  const explicitSingleCollege = detectM9ExplicitCollegeCodes(rawQuestionForScope);
  const isSingleCollegeFactFocus = Boolean(
    request.m9Mode && (activeComparisonContext?.options?.length ?? 0) >= 2 &&
    explicitSingleCollege.length === 1 &&
    !/\b(?:compare|comparison|versus|vs\.?|between|switch|swap|change|replace|instead|maathi|mathi)\b|ஒப்பி|ஒப்பீடு|மாற்று|பதிலாக/i.test(rawQuestionForScope) &&
    /\b(?:fee|fees|tuition|hostel|placement|laborator(?:y|ies)|labs?|syllabus|curriculum|offer(?:s|ed)?|programme|program|branch|department)\b|கட்டணம்|விடுதி|வேலைவாய்ப்பு|ஆய்வகம்|பாடத்திட்டம்|உள்ளதா/i.test(rawQuestionForScope)
  );
  if (isSingleCollegeFactFocus) {
    const focusedCode = explicitSingleCollege[0]!;
    temporaryConversation = {
      ...temporaryConversation,
      m9Search: {
        ...(temporaryConversation.m9Search ?? {}),
        district: COHORT_300_METADATA[focusedCode]?.district,
        districts: undefined,
        branch: undefined,
        institutionType: undefined,
        lastCollegeCodes: [focusedCode],
        comparisonContext: undefined,
        historicalContext: undefined,
      },
    };
    activeComparisonContext = undefined;
  }
  const needsAdaptiveComparisonScope = Boolean(
    request.m9Mode && options.adaptiveInterpreter &&
    (activeComparisonContext?.options?.length ?? 0) >= 2 &&
    (requiresAdaptiveComparisonScope(rawQuestionForScope, activeComparisonContext) ||
      detectM9Stage3Handoff(rawQuestionForScope).isCutoffOrCommunityQuery)
  );
  const isComparativeAffordabilityFollowUp = Boolean(
    request.m9Mode && isComparativeAffordabilityRequest(rawQuestionForScope, activeComparisonContext)
  );
  const isPersonalHostelPreferenceQuestion =
    request.m9Mode &&
    !hasSpecificUnresolvedCollegeReference(rawQuestionForScope, detectM9ExplicitCollegeCodes(rawQuestionForScope)) &&
    /(?:hostel|விடுதி)/i.test(rawQuestionForScope) &&
    /(?:branch|course|field|engineering|study|choose|interested|எந்த\s*பிரிவு|பாடப்பிரிவு|படிக்க|பாடம்|தேர்வு|ஆர்வம்|வேண்டாம்|prefer|விருப்பம்)/i.test(rawQuestionForScope) &&
    !/(?:exact|current|actual|how\s+much|fee\s+schedule|கட்டணம்\s*எவ்வளவு|சரியான\s*கட்டணம்)/i.test(rawQuestionForScope);
  const isEducationalTradeoffQuestion =
    request.m9Mode && (classifyM10GuidanceScope(minimizedQuestion) === "COLLEGE_BRANCH_TRADEOFF" ||
      (detectM9EducationalBranchCodes(minimizedQuestion).length >= 2 &&
        /\b(?:compare|versus|vs\.?|choose|should\s+i|trade[- ]?off|interested|prefer|which\s+one)\b|ஒப்பி|எதை\s*தேர்வு|விருப்ப/i.test(minimizedQuestion)) ||
      /(?:branch.{0,24}(?:interest|prefer|choose|weigh)|(?:weigh|torn\s+between).{0,32}branch|family.{0,40}(?:branch|software)|குடும்பம்.{0,30}(?:பிரிவு|பொறியியல்))/i.test(minimizedQuestion));
  const hasContextualHistoricalBranchFollowUp =
    Boolean(
      request.m9Mode &&
      temporaryConversation.m9Search?.historicalContext?.collegeCodes?.length &&
      temporaryConversation.m9Search?.historicalContext?.branch &&
      detectM9EducationalBranchCodes(minimizedQuestion).length > 0 &&
      detectM9ExplicitCollegeCodes(minimizedQuestion).length === 0 &&
      !detectM9Stage3Handoff(minimizedQuestion).districts.some((district) => district !== temporaryConversation.m9Search?.historicalContext?.district) &&
      /(?:same\s+college|that\s+college|there|what\s+about|அதே\s*கல்லூரி|அந்தக்?\s*கல்லூரி)/i.test(minimizedQuestion)
    );

  const activeHistorical = temporaryConversation.m9Search?.historicalContext;
  const hasHistoricalDimensionFollowUp = Boolean(
    request.m9Mode && isHistoricalContextModification(rawQuestionForScope, activeHistorical)
  );
  const hasUnresolvedNamedInstitutionReference = hasSpecificUnresolvedCollegeReference(
    rawQuestionForScope,
    detectM9ExplicitCollegeCodes(rawQuestionForScope)
  );
  const adaptiveDistrictEntitySignal = detectM9Stage3Handoff(rawQuestionForScope);
  const explicitDistrictDiscoveryForAdaptive = isExplicitDistrictDiscoveryRequest(rawQuestionForScope);
  const adaptiveDistrictEntityResolution = Boolean(
    request.m9Mode && options.adaptiveInterpreter &&
    hasUnresolvedInstitutionDistrictScope(rawQuestionForScope, adaptiveDistrictEntitySignal) &&
    !explicitDistrictDiscoveryForAdaptive
  );
  const activeComparisonBranchSet = new Set(
    (activeComparisonContext?.options ?? []).map((o) => o.branchCode).filter(Boolean)
  );
  const activeComparisonHasSingleSharedBranch = Boolean(
    activeComparisonContext &&
    activeComparisonContext.options.length >= 2 &&
    activeComparisonBranchSet.size === 1
  );
  const targetsComparisonOptionOrModifiesBranch = Boolean(
    activeComparisonContext &&
    activeComparisonContext.options.length >= 2 &&
    (requiresAdaptiveComparisonScope(rawQuestionForScope, activeComparisonContext) ||
      detectM9ExplicitCollegeCodes(rawQuestionForScope).length > 0 ||
      detectM9EducationalBranchCodes(rawQuestionForScope).length > 0 ||
      /\b(?:first|1st|option\s*a|second|2nd|latter|option\s*b|third|3rd|option\s*c|fourth|4th|fifth|5th|only|both|all|same\s+(?:options?|colleges?)|all\s+rounds?|7\.5\s*%?|quota)\b|முதல்|இரண்டாம்|இரண்டாவது|மூன்றாம்|நான்காம்|ஐந்தாம்|இரண்டிலும்|அனைத்திலும்|அதே/i.test(rawQuestionForScope))
  );
  const comparisonOwnsFollowUp = Boolean(
    activeComparisonContext &&
    activeComparisonContext.options.length >= 2 &&
    (!activeComparisonHasSingleSharedBranch || targetsComparisonOptionOrModifiesBranch)
  );
  const contextualQuotaSwitch =
    Boolean(request.m9Mode && activeHistorical?.branch && activeHistorical.collegeCodes?.length) &&
    /(?:same\s+(?:info|information|data)|under\s+(?:the\s+)?7\.5\s*%?|what\s+about\s+(?:the\s+)?7\.5|7\.5\s*%?\s*(?:quota|ல|ல்)|அதே.*(?:தரவு|விவரம்)|7\.5.*(?:ஒதுக்கீடு|கட்-?ஆஃப்))/i.test(minimizedQuestion) &&
    !/(?:who\s+is\s+eligible|eligibility|eligible|தகுதியானவர்|தகுதி\s*என்ன)/i.test(minimizedQuestion);
  const hasSeparateHistoricalObligations = requestsCounsellingSchedule(rawQuestionForScope) ||
    extractRequestedKnowledgeUnitIds(rawQuestionForScope).some((id) => id !== "K03");
  const isUnambiguousContextualHistoricalFollowUp = Boolean(
    useAuthoritativeAdaptive && !hasSeparateHistoricalObligations &&
    activeHistorical?.collegeCodes?.length &&
    activeHistorical.branch &&
    !comparisonOwnsFollowUp &&
    (hasContextualHistoricalBranchFollowUp || hasHistoricalDimensionFollowUp) &&
    !/(?:7\.5|quota|compare|versus|vs\b|eligible|eligibility|scholarship|fee|fees|hostel|career|syllabus|curriculum|learn|study|நடைமுறை|கட்டணம்|விடுதி|தகுதி)/i.test(rawQuestionForScope) &&
    !hasSpecificUnresolvedCollegeReference(rawQuestionForScope, detectM9ExplicitCollegeCodes(rawQuestionForScope))
  );
  if (
    ((!useAuthoritativeAdaptive &&
      (contextualQuotaSwitch || hasContextualHistoricalBranchFollowUp || hasHistoricalDimensionFollowUp) &&
      !comparisonOwnsFollowUp) ||
      isUnambiguousContextualHistoricalFollowUp) && !hasSeparateHistoricalObligations &&
    activeHistorical
  ) {
    const currentTurn = extractM9TurnSignals(rawQuestionForScope);
    const currentHandoff = detectM9Stage3Handoff(rawQuestionForScope);
    const explicitCollegeCodes = [...currentTurn.collegeCodes];
    const explicitBranches = [...currentTurn.programmeCodes];
    const yearSelection = extractRequestedYears(rawQuestionForScope, HISTORICAL_OBSERVATIONS.getAvailableYears());
    const explicitRoundMention = /(?:\bround\s*[123]\b|\br[123]\b|முதல்\s*சுற்று|இரண்டாம்\s*சுற்று|மூன்றாம்\s*சுற்று|சுற்று\s*[- ]?[123])/i.test(rawQuestionForScope);
    const parsedRounds = extractRequestedRounds(rawQuestionForScope, activeHistorical.quota ?? "GENERAL_ACADEMIC");
    const explicitQuota = /(?:7\.5\s*%?|7.5\s*சதவீத|அரசுப்?\s*பள்ளி.*ஒதுக்கீடு)/i.test(rawQuestionForScope)
      ? "GOVT_SCHOOL_7_5" as const
      : /(?:general\s+academic|open\s+competition|பொதுக்?\s*கல்வி)/i.test(rawQuestionForScope)
        ? "GENERAL_ACADEMIC" as const
        : undefined;
    const followupContract = buildNormalizedExecutionContract({
      interpretation: {
        activeTrack: "tnea",
        learnerStage: "deciding",
        primaryIntent: "HISTORICAL_ADMISSION_QUERY",
        secondaryIntents: [],
        requestedEntities: {
          collegeCodes: explicitCollegeCodes,
          ambiguousCollegeAliases: [],
          branchCodes: explicitBranches,
        },
        publicFilters: {
          ...(currentHandoff.districts.length > 0 ? { districts: currentHandoff.districts } : {}),
          branchCodes: explicitBranches,
          ...(explicitQuota ? { quota: explicitQuota } : {}),
          ...(yearSelection.explicit ? { years: yearSelection.years, unsupportedYears: yearSelection.unsupportedYears } : {}),
          ...(explicitRoundMention ? { rounds: parsedRounds } : {}),
        },
        contextReference: "FOLLOW_UP_MODIFICATION",
        comparisonContextScope: "UNSPECIFIED",
        topicTransition: "CONTINUE",
        clarificationRequirement: { needed: false },
        requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
        responseComplexity: "DIRECT",
        recommendedResponseMode: "DIRECT_VERIFIED",
      },
      rawQuestion: rawQuestionForScope,
      turnLanguage: language,
      explicitTurnColleges: explicitCollegeCodes,
      explicitInstTypesInTurn: extractExplicitInstitutionTypes(rawQuestionForScope),
      priorHistoricalContext: activeHistorical,
      priorActiveTrack: temporaryConversation.m9Search?.activeTrack,
      lockedToNonEngineeringTrack: false,
      interpTrackBCrossStream: false,
      hasUnresolvedInstitution: false,
      shortlistIdsInOrder: [],
      knowledgeUnitIds: [],
      availableYears: HISTORICAL_OBSERVATIONS.getAvailableYears(),
      asksPreviousYear: /\b(?:previous[- ]?year|last[- ]?year|latest)\b|கடந்த\s*ஆண்டு|முந்தைய\s*ஆண்டு/i.test(rawQuestionForScope),
    });
    const nextCollegeCodes = [...followupContract.entities.effectiveTargetColleges];
    const nextBranchCodes = [...followupContract.entities.effectiveBranchCodes];
    const nextBranch = nextBranchCodes[0] ?? activeHistorical.branch!;
    const nextYears = [...followupContract.discoveryScopeAndFilters.years];
    const rounds = followupContract.discoveryScopeAndFilters.rounds === "ALL"
      ? "ALL" as const
      : [...followupContract.discoveryScopeAndFilters.rounds];
    const nextQuota = followupContract.discoveryScopeAndFilters.quota;
    const govQuery = {
      collegeCodes: nextCollegeCodes,
      programmeCodes: nextBranchCodes.length > 0 ? nextBranchCodes : [nextBranch],
      years: nextYears,
      unsupportedYears: yearSelection.explicit ? yearSelection.unsupportedYears : [],
      rounds,
      quota: nextQuota,
      communities: currentTurn.community ? [currentTurn.community] : [],
      communityExplicit: Boolean(currentTurn.community),
      language,
    };
    const governedResult = retrieveGovernedHistoricalRecords(govQuery, HISTORICAL_OBSERVATIONS);
    const privateScopeNote = [
      currentTurn.cutoff
        ? (language === "ta"
            ? `நீங்கள் உள்ளிட்ட ${currentTurn.cutoff} cutoff மதிப்பெண் இந்த முறை உள்ளூர் ஒப்பீட்டிற்கு மட்டும் பயன்படுத்தப்பட்டது; சேமிக்கப்படவில்லை.`
            : `${currentTurn.cutoff} cutoff entered for this lookup was used locally only and was not saved.`)
        : "",
      currentTurn.community
        ? (language === "ta"
            ? `நீங்கள் உள்ளிட்ட ${currentTurn.community} community filter இந்த முறை உள்ளூர் தேடலுக்கு மட்டும் பயன்படுத்தப்பட்டது; உரையாடல் நிலையில் சேமிக்கப்படவில்லை.`
            : `${currentTurn.community} community filter entered for this lookup was used locally only and was not saved in conversation state.`)
        : (language === "ta"
            ? "இந்தத் தேடலில் community filter பயன்படுத்தப்படவில்லை; முந்தைய சமூகப் பிரிவு சேமிக்கப்படுவதில்லை."
            : "No community-specific filter was applied; a previous community category is not stored here."),
    ].filter(Boolean).join(" ");
    const scopeNote = language === "ta"
      ? `இந்தத் தேடலில் ${nextQuota === "GOVT_SCHOOL_7_5" ? "7.5% அரசுப் பள்ளி ஒதுக்கீடு" : "General Academic ஒதுக்கீடு"} பயன்படுத்தப்பட்டது.`
      : `This lookup uses the ${nextQuota === "GOVT_SCHOOL_7_5" ? "7.5% Government School" : "General Academic"} quota.`;
    const reply = formatGovernedHistoricalReply(governedResult, govQuery) + "\n\n" + privateScopeNote + (scopeNote ? ` ${scopeNote}` : "");
    const historicalPresentation = buildGovernedHistoricalPresentation(governedResult, govQuery);
    const nextComparisonContext =
      activeComparisonContext && activeComparisonContext.options.length >= 2
        ? {
            ...activeComparisonContext,
            years: nextYears,
            rounds: rounds === "ALL" ? undefined : [...rounds],
          }
        : undefined;
    const nextConversation = commitTurnConversationState({
      baseConversation: temporaryConversation,
      requestM9Mode: request.m9Mode,
      responseStatus: "DETERMINISTIC",
      turnText: minimizedQuestion,
      replyText: reply,
      activeTrackUpdate: "tnea",
      ...(nextComparisonContext ? { comparisonContextUpdate: nextComparisonContext } : {}),
      historicalContextUpdate: {
        ...activeHistorical,
        collegeCodes: nextCollegeCodes,
        branch: nextBranch,
        branchCodes: govQuery.programmeCodes,
        quota: nextQuota,
        years: nextYears,
        rounds: rounds === "ALL" ? "ALL" : [...rounds],
        ...(explicitCollegeCodes.length > 0 ? { district: COHORT_300_METADATA[explicitCollegeCodes[0]!]?.district } : {}),
      },
    });
    sessionStore.saveTurn(request.sessionId, nextConversation);
    const histFollowUpRes: MentorResponse = {
      status: "ok",
      responseStatus: "DETERMINISTIC",
      answerPolicy: "GOVERNED_DETERMINISTIC",
      mentorMode: providerMode,
      providerMode,
      explanationSource: "DETERMINISTIC",
      evidenceCategories: ["VERIFIED", "UNKNOWN"],
      provider: "none",
      route: "DETERMINISTIC",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply,
      presentation: historicalPresentation,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeOfficialGuidance: true,
        includeReset: nextConversation.turnCount > 0,
      }),
      suggestedFollowUps: [],
      officialEscalation: null,
      conversationState: nextConversation,
      ...m9EffectivePayload,
    };
    return isUnambiguousContextualHistoricalFollowUp
      ? withBypassTelemetry(histFollowUpRes, "DIRECT_CONTEXTUAL_HISTORICAL_FOLLOWUP", ["governed_historical_retrieval"])
      : histFollowUpRes;
  }

  // Deterministic Release C decision support when adaptiveInterpreter is omitted
  if (request.m9Mode && !useAuthoritativeAdaptive && routed.blockedReason !== "PROHIBITED_ACTION") {
    const rawQDet = String(request.question ?? minimizedQuestion);
    const detBudget = buildStudentBudgetBreakdown({
      question: rawQDet,
      language,
      collegeCodes: detectM9ExplicitCollegeCodes(rawQDet),
      priorComparisonOptions: temporaryConversation.m9Search?.comparisonContext?.options,
    });
    const detTrackB = !detBudget ? buildTrackBPathwayComparison({ question: rawQDet, language }) : null;
    const detTneaDecision =
      !detBudget && !detTrackB && (temporaryConversation.m9Search?.activeTrack ?? "tnea") === "tnea"
        ? buildTneaDecisionReview({
            question: rawQDet,
            language,
            comparisonOptions: temporaryConversation.m9Search?.comparisonContext?.options,
            shortlistIdsInOrder: governedWorkspace.shortlistIdsInOrder,
          })
        : null;
    const detDecision = detBudget ?? detTrackB ?? detTneaDecision;
    if (detDecision?.handled) {
      const nextStatus: MentorResponseStatus =
        detDecision.kind === "TRACK_B_COMPARISON" ? "REVIEWED_EDUCATIONAL" : "DETERMINISTIC";
      const detPolicy =
        detDecision.kind === "TRACK_B_COMPARISON" ? "REVIEWED_EDUCATIONAL" : "GOVERNED_DETERMINISTIC";
      const savedConv = commitTurnConversationState({
        baseConversation: temporaryConversation,
        requestM9Mode: request.m9Mode,
        responseStatus: nextStatus,
        turnText: scrubSensitiveInputsForLlm(minimizedQuestion).scrubbedText,
        replyText: detDecision.reply,
        ...(detDecision.suppressStaleSearch
          ? { activeTrackUpdate: "tn_awareness" as const, suppressStaleSearch: true }
          : {}),
      });
      sessionStore.saveTurn(request.sessionId, savedConv);
      return {
        status: "ok",
        responseStatus: nextStatus,
        answerPolicy: detPolicy,
        mentorMode: providerMode,
        providerMode,
        explanationSource: detDecision.kind === "TRACK_B_COMPARISON" ? "REVIEWED_EDUCATIONAL" : "DETERMINISTIC",
        evidenceCategories: detDecision.evidenceCategories,
        provider: "none",
        route: "DETERMINISTIC",
        contextOutcome: context.context_outcome,
        language,
        disclosure,
        provenance,
        reply: detDecision.reply,
        presentation: detDecision.presentation,
        contextCount: context.selected_evidence.length,
        provenanceRecords: governedWorkspace.historicalEvidenceRefs,
        suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
          includeOfficialGuidance: detDecision.kind !== "TRACK_B_COMPARISON",
          includeShortlist: detDecision.kind === "TNEA_DECISION_REVIEW",
          includeReset: savedConv.turnCount > 0,
          extraActions: detDecision.actions,
        }),
        suggestedFollowUps: [],
        officialEscalation: null,
        conversationState: savedConv,
        ...m9EffectivePayload,
      };
    }
  }

  const pathwayOrientation =
    request.m9Mode && !useAuthoritativeAdaptive
      ? buildTamilNaduPathwayOrientation({
          question: minimizedQuestion,
          language,
          activeTrack: temporaryConversation.m9Search?.activeTrack ??
            inferActiveGuidanceTrack(minimizedQuestion),
          learnerStage: inferLearnerStage(
            minimizedQuestion,
            temporaryConversation.m9Search?.activeTrack ?? inferActiveGuidanceTrack(minimizedQuestion)
          ),
        })
      : null;
  if (pathwayOrientation) {
    const nextConv = commitTurnConversationState({
      baseConversation: temporaryConversation,
      requestM9Mode: request.m9Mode,
      responseStatus: "REVIEWED_EDUCATIONAL",
      turnText: minimizedQuestion,
      replyText: pathwayOrientation.reply,
      activeTrackUpdate: pathwayOrientation.activeTrack,
      suppressStaleSearch: true,
    });
    sessionStore.saveTurn(request.sessionId, nextConv);
    return {
      status: "ok",
      responseStatus: "REVIEWED_EDUCATIONAL",
      answerPolicy: "REVIEWED_EDUCATIONAL",
      mentorMode: providerMode,
      providerMode,
      explanationSource: "REVIEWED_EDUCATIONAL",
      evidenceCategories: ["GENERAL_GUIDANCE", "UNKNOWN"],
      provider: "none",
      route: "DETERMINISTIC",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: pathwayOrientation.reply,
      presentation: pathwayOrientation.presentation,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeOfficialGuidance: pathwayOrientation.activeTrack === "tnea",
        includeReset: nextConv.turnCount > 0,
      }),
      suggestedFollowUps: [],
      officialEscalation: null,
      conversationState: nextConv,
      ...m9EffectivePayload,
    };
  }

  // Empty-question bypass: never invoke retrieval or external provider when question is blank
  if (minimizedQuestion.trim() === "") {
    const groundingPacket = buildMentorGroundingPacket(separated, context, {
      retrievalStatus: "NOT_INVOKED",
    });
    const mockReply = new MockMentorProvider().explain(context, "");
    const nextConv = recordServerTurn(
      temporaryConversation,
      "",
      mockReply,
      "AI_ASSISTED_MOCK"
    );
    sessionStore.saveTurn(request.sessionId, nextConv);
    const res: MentorResponse = {
      status: "ok",
      responseStatus: "AI_ASSISTED_MOCK",
      mentorMode: providerMode,
      providerMode,
      explanationSource: "MOCK_PROVIDER",
      provider: "mock",
      route: "AI_EXPLANATION_MOCK",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: mockReply,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeShortlist: governedWorkspace.shortlistIdsInOrder.length > 0,
        includeReset: temporaryConversation.turnCount >= 1,
      }),
      officialEscalation: null,
      conversationState: nextConv,
      groundingPacket,
      fallbackSource: null,
      validatorError: null,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: providerMode,
      provider: res.provider,
      response_status: "AI_ASSISTED_MOCK",
      validation_result: "BYPASS",
      retrieval_status: "NOT_USED",
      fallback_source: null,
      validator_category: null,
      provider_status: "BYPASS_MOCK",
      latency_ms: Date.now() - started,
    });
    return withBypassTelemetry(res, "EMPTY_QUESTION", ["empty_question_bypass"]);
  }

  const m9Handoff = request.m9Mode
    ? detectM9Stage3Handoff(minimizedQuestion, m9HandoffPreferences(separated), separated.effectiveRequest)
    : null;
  const extraM9Actions = isEducationalTradeoffQuestion ? [] : m9Handoff
    ? proposeM9HandoffActions(
        m9Handoff,
        language,
        separated.effectiveRequest?.intent === "DIRECTORY_SEARCH" &&
          Boolean(separated.effectiveRequest.activeSearch.branch)
      )
    : [];

  const pendingTask = separated.effectiveRequest?.pendingTask;
  if (request.m9Mode && separated.effectiveRequest?.resumedPendingTask && pendingTask) {
    const needsDistrict = pendingTask.missingSlots.includes("district");
    const needsCollege = pendingTask.missingSlots.includes("college");
    const needsSensitiveReentry = pendingTask.missingSlots.some((slot) => slot === "cutoff" || slot === "community");
    const pendingReply = needsDistrict
      ? language === "ta"
        ? "இந்தத் தேடல் முன்பு தொடங்கிய ஒப்பீட்டையே தொடர்கிறது. எந்த மாவட்டத்தைப் பார்க்க வேண்டும்?"
        : "This continues your earlier comparison request. Which district should I use?"
      : needsCollege
        ? language === "ta"
          ? "சரியான கல்லூரியை இன்னும் உறுதிப்படுத்த வேண்டும். கல்லூரியின் முழுப் பெயர் அல்லது ஆளுகை செய்யப்பட்ட பட்டியலில் உள்ள நகரத்தைத் தெரிவிக்கவும்."
          : "I still need the exact college. Please give its full governed name or the city that distinguishes it."
      : language === "ta"
        ? "மாவட்டத்தைப் பொருத்தியுள்ளேன். முந்தைய மதிப்பெண்/கட்-ஆஃப் மற்றும் சமூகப் பிரிவு உரையாடலுக்கு இடையில் சேமிக்கப்படாது; தனிப்பட்ட ஒப்பீட்டு படிவத்தில் அவற்றை மீண்டும் உள்ளிடுங்கள்."
        : "I’ve applied the district to your earlier comparison. Cutoff and community aren’t retained between messages; re-enter them in the private comparison form to continue."
    const pendingSignal = m9Handoff
      ? { ...m9Handoff, isCutoffOrCommunityQuery: needsSensitiveReentry, cutoff: null, community: null, subjectMarks: null, isRawSubjectMarksQuery: false }
      : null;
    const pendingActions = !needsDistrict && !needsCollege && needsSensitiveReentry && pendingSignal
      ? proposeM9HandoffActions(pendingSignal, language)
      : [];
    const packet = buildMentorGroundingPacket(separated, context, { retrievalStatus: "NOT_INVOKED" });
    const nextConv = recordServerTurn(temporaryConversation, "[pending-task-resumed]", pendingReply, "DETERMINISTIC");
    sessionStore.saveTurn(request.sessionId, nextConv);
    const res: MentorResponse = {
      status: "ok",
      responseStatus: "DETERMINISTIC",
      answerPolicy: "GOVERNED_DETERMINISTIC",
      mentorMode: providerMode,
      providerMode,
      explanationSource: "DETERMINISTIC",
      provider: "none",
      route: "DETERMINISTIC",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: pendingReply,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeReset: temporaryConversation.turnCount >= 1,
        extraActions: pendingActions,
      }),
      suggestedFollowUps: [],
      officialEscalation: null,
      conversationState: nextConv,
      groundingPacket: packet,
      fallbackSource: null,
      validatorError: null,
      ...m9EffectivePayload,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: res.mentorMode,
      provider: res.provider,
      response_status: res.responseStatus,
      validation_result: "BYPASS",
      retrieval_status: "NOT_USED",
      fallback_source: null,
      validator_category: null,
      provider_status: "PENDING_TASK_RESUMED",
      latency_ms: Date.now() - started,
    });
    return withBypassTelemetry(res, "PENDING_TASK_RESUMED", ["pending_task_resumption"]);
  }

  // M11-T04: Structured College & Branch Comparison (C01–C07) with session continuity.
  // Preserves existing GQ-04B fees/placements practical guidance and bare two-college directory comparison.
  const rawQuestionForT04 = String(request.question ?? minimizedQuestion);
  const isCrossDegreeCompare =
    /\b(?:b\.?\s*sc\.?|m\.?\s*sc\.?|b\.?\s*com\.?|b\.?\s*b\.?\s*a\.?|b\.?\s*c\.?\s*a\.?|diploma|polytechnic|allied\s+health)\b|பி\.?\s*எஸ்சி|டிப்ளமோ|பாலிடெக்னிக்|அலைட்\s*ஹெல்த்/i.test(rawQuestionForT04) &&
    /\b(?:b\.?\s*e\.?|b\.?\s*tech\.?|engineering|cse|ece|eee|mech(?:anical)?|civil|ai\s*&?\s*ds)\b|பொறியியல்|இன்ஜினியரிங்/i.test(rawQuestionForT04) &&
    /\b(?:compare|versus|\bvs\.?\b|difference|differ)\b|ஒப்பி|வித்தியாசம்|வேறுபாடு/i.test(rawQuestionForT04);
  if (!useAuthoritativeAdaptive && isCrossDegreeCompare && request.m9Mode && context.selected_evidence.length === 0) {
    const degCmp = buildCollegeBranchComparison({
      question: rawQuestionForT04,
      language,
      priorContext: undefined,
    });
    if (degCmp.handled) {
      const nextConv = recordServerTurn(
        { ...temporaryConversation, m9Search: temporaryConversation.m9Search ? { ...temporaryConversation.m9Search, comparisonContext: undefined } : undefined },
        minimizedQuestion,
        degCmp.reply,
        "REVIEWED_EDUCATIONAL"
      );
      sessionStore.saveTurn(request.sessionId, nextConv);
    const res: MentorResponse = {
      status: "ok",
      responseStatus: "REVIEWED_EDUCATIONAL",
      answerPolicy: "REVIEWED_EDUCATIONAL",
      mentorMode: providerMode,
      providerMode,
      explanationSource: "REVIEWED_EDUCATIONAL",
      evidenceCategories: degCmp.evidenceCategories ?? ["GENERAL_GUIDANCE", "UNKNOWN"],
      provider: "none",
      route: "DETERMINISTIC",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: degCmp.reply,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeOfficialGuidance: true,
        includeReset: nextConv.turnCount >= 1,
      }),
      suggestedFollowUps: [],
      officialEscalation: null,
      conversationState: nextConv,
      ...m9EffectivePayload,
    };
    return res;
    }
  }
  const isFeesOrPlacementsPracticalQuery =
    /\b(?:fee|fees|tuition|hostel|mess|placement|placed|salary|package|recruiters?|internships?)\b|கட்டணம்|விடுதி|வேலைவாய்ப்பு|சம்பளம்/i.test(rawQuestionForT04) &&
    !isComparativeAffordabilityFollowUp &&
    !isPersonalHostelPreferenceQuestion &&
    !/(?:self[\s-]*supporting|\(ss\)|\bCM\b|\bEM\b|\bIM\b|cut[- ]?off|historical|2024|2025|2026|round\s*[123])/i.test(rawQuestionForT04);
  const isBareTwoCollegeCompareWithoutBranch =
    (m9Handoff?.explicitCollegeCodes.length ?? 0) >= 2 &&
    !m9Handoff?.branch &&
    !isStructuredComparisonCandidate(rawQuestionForT04) &&
    !temporaryConversation.m9Search?.comparisonContext;

  const t04CollegeCount = detectM9ExplicitCollegeCodes(rawQuestionForT04).length;
  const t04BranchCount = detectM9EducationalBranchCodes(rawQuestionForT04).length;
  const isPersonalizedNoCollegeBranchQuery =
    t04CollegeCount === 0 &&
    !temporaryConversation.m9Search?.comparisonContext &&
    (/\bbased\s+on\s+my\s+interests?\s+and\s+strengths?\b/i.test(rawQuestionForT04) ||
      (t04BranchCount >= 3 &&
        !/\b(?:compare|versus|vs\.?|cut[- ]?off|202[4-7]|round\s*[123])\b|ஒப்பி/i.test(rawQuestionForT04)));

  const isUnambiguousSingleOptionComparisonSwap = Boolean(
    useAuthoritativeAdaptive &&
    (activeComparisonContext?.options?.length ?? 0) >= 2 &&
    /\b(?:only\s+(?:the\s+)?(?:first|1st|second|2nd|latter|option\s*[ab])|(?:first|1st|second|2nd)\s+(?:college|option)\s+(?:only|mattum))\b/i.test(rawQuestionForT04) &&
    detectM9EducationalBranchCodes(rawQuestionForT04).length === 1 &&
    !/(?:7\.5|quota|202\d|round\s*[123]|\br[123]\b|fee|fees|hostel|eligible|eligibility|career|syllabus|learn|what\s+will|ஒதுக்கீடு|கட்டணம்|விடுதி)/i.test(rawQuestionForT04) &&
    !hasAmbiguousM9CollegeMention(rawQuestionForT04) &&
    !hasSpecificUnresolvedCollegeReference(rawQuestionForT04, detectM9ExplicitCollegeCodes(rawQuestionForT04))
  );

  if (
    (!useAuthoritativeAdaptive &&
      request.m9Mode &&
      context.selected_evidence.length === 0 &&
      !isFeesOrPlacementsPracticalQuery &&
      !isBareTwoCollegeCompareWithoutBranch &&
      !isPersonalizedNoCollegeBranchQuery &&
      !needsAdaptiveComparisonScope) ||
    isUnambiguousSingleOptionComparisonSwap
  ) {
    const t04Cmp = buildCollegeBranchComparison({
      question: isComparativeAffordabilityFollowUp ? "fee difference between them" : rawQuestionForT04,
      language,
      priorContext: temporaryConversation.m9Search?.comparisonContext,
      ...(isComparativeAffordabilityFollowUp && activeComparisonContext
        ? {
            resolvedCollegeCodes: activeComparisonContext.options.flatMap((option) => option.collegeCode ? [option.collegeCode] : []),
            resolvedBranchCodes: activeComparisonContext.options.flatMap((option) => option.branchCode ? [option.branchCode] : []),
          }
        : {}),
    });
    if (t04Cmp.updatedContext === null && temporaryConversation.m9Search?.comparisonContext) {
      // Persist cleared comparison context immutably on topic change
      sessionStore.saveTurn(request.sessionId, {
        ...temporaryConversation,
        m9Search: { ...temporaryConversation.m9Search, comparisonContext: undefined },
      });
    }
    if (t04Cmp.handled) {
      const comparisonReply = isComparativeAffordabilityFollowUp && !t04Cmp.clarificationRequired
        ? buildComparativeAffordabilityReply(t04Cmp.updatedContext?.options ?? activeComparisonContext?.options ?? [], language)
        : t04Cmp.reply;
      const responseStatus: MentorResponseStatus = t04Cmp.clarificationRequired
        ? "CLARIFICATION_REQUIRED"
        : "DETERMINISTIC";
      const updatedBranches = (t04Cmp.updatedContext?.options ?? []).map((o) => o.branchCode).filter(Boolean);
      const comparisonHasDivergentBranches = updatedBranches.length >= 2 && new Set(updatedBranches).size > 1;
      const nextConv = commitTurnConversationState({
        baseConversation: temporaryConversation,
        requestM9Mode: request.m9Mode,
        responseStatus,
        turnText: minimizedQuestion,
        replyText: comparisonReply,
        comparisonContextUpdate: t04Cmp.updatedContext ?? null,
        ...(comparisonHasDivergentBranches ? { historicalContextUpdate: null } : {}),
      });
      sessionStore.saveTurn(request.sessionId, nextConv);
      const cmpPacket = buildMentorGroundingPacket(separated, context, { retrievalStatus: "NOT_INVOKED" });
      const isPureBranchComparison =
        t04Cmp.kind === "C02_DIFFERENT_BRANCHES" &&
        !(t04Cmp.updatedContext?.options.some((o) => Boolean(o.collegeCode)));
      const res: MentorResponse = {
        status: "ok",
        responseStatus,
        answerPolicy: t04Cmp.clarificationRequired
          ? "CLARIFICATION"
          : isPureBranchComparison
            ? "REVIEWED_EDUCATIONAL"
            : "GOVERNED_DETERMINISTIC",
        mentorMode: providerMode,
        providerMode,
        explanationSource: isPureBranchComparison ? "REVIEWED_EDUCATIONAL" : "DETERMINISTIC",
        evidenceCategories: t04Cmp.evidenceCategories ?? ["VERIFIED", "GENERAL_GUIDANCE", "UNKNOWN"],
        provider: "none",
        route: "DETERMINISTIC",
        contextOutcome: context.context_outcome,
        language,
        disclosure,
        provenance,
        reply: comparisonReply,
        presentation: attachComparisonNarrative(
          isComparativeAffordabilityFollowUp ? buildAffordabilityPresentation(t04Cmp.presentation, language) : t04Cmp.presentation,
          comparisonReply,
        ),
        contextCount: context.selected_evidence.length,
        provenanceRecords: governedWorkspace.historicalEvidenceRefs,
        suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
          includeShortlist: governedWorkspace.shortlistIdsInOrder.length > 0,
          includeReset: nextConv.turnCount >= 1,
          extraActions: (t04Cmp.actions && t04Cmp.actions.length > 0 ? [...t04Cmp.actions] : t04Cmp.clarificationRequired ? [] : extraM9Actions).slice(0, 4),
        }),
        suggestedFollowUps: m9Handoff
          ? buildContextualFollowUps({
              signal: m9Handoff,
              question: minimizedQuestion,
              separated,
              language,
              turnCount: nextConv.turnCount,
              sessionStore,
              sessionId: request.sessionId,
            })
          : [],
        officialEscalation: null,
        conversationState: nextConv,
        groundingPacket: cmpPacket,
        fallbackSource: null,
        validatorError: null,
        ...m9EffectivePayload,
      };
      options.onEvent?.({
        mentor_route: res.route,
        mentor_status: res.status,
        mentor_mode: providerMode,
        provider: res.provider,
        response_status: responseStatus,
        validation_result: "BYPASS",
        retrieval_status: "NOT_USED",
        fallback_source: null,
        validator_category: null,
        provider_status: "NONE",
        latency_ms: Date.now() - started,
      });
      return isUnambiguousSingleOptionComparisonSwap
        ? withBypassTelemetry(res, "DIRECT_EXPLICIT_OPTION_COMPARISON_SWAP", ["college_branch_comparison"])
        : res;
    }
  }

  if (
    !useAuthoritativeAdaptive &&
    request.m9Mode &&
    m9Handoff?.isCutoffOrCommunityQuery &&
    !adaptiveDistrictEntityResolution &&
    !needsAdaptiveComparisonScope &&
    !hasHistoricalDimensionFollowUp &&
    !isEducationalTradeoffQuestion &&
    !hasUnresolvedNamedInstitutionReference &&
    context.selected_evidence.length === 0
  ) {
    const handoffPacket = buildMentorGroundingPacket(separated, context, {
      retrievalStatus: "NOT_INVOKED",
    });
    let governedHistoricalContext: MentorHistoricalContext | undefined;
    let handoffProgrammes: readonly string[] = [];
    const handoffReply = buildM9CutoffHandoffReply(
      m9Handoff,
      language,
      String(request.question ?? minimizedQuestion),
      (scope, extra) => {
        governedHistoricalContext = scope;
        if (extra?.programmeCodes?.length) {
          handoffProgrammes = extra.programmeCodes;
        }
      }
    );
    const handoffScope = governedHistoricalContext as MentorHistoricalContext | undefined;
    const scopeDistricts = handoffScope?.districts?.length
      ? handoffScope.districts
      : handoffScope?.district
        ? [handoffScope.district]
        : [];
    const presentationCollegeCodes = handoffScope?.collegeCodes?.length
      ? handoffScope.collegeCodes
      : scopeDistricts.length > 0 && handoffScope?.branch
        ? Object.entries(COHORT_300_METADATA)
            .filter(([code, meta]) => scopeDistricts.some((d) => meta.district === d) &&
              (!handoffScope.institutionType ||
                (handoffScope.institutionType === "GOVERNMENT"
                  ? meta.type === "GOVERNMENT" || meta.type === "UNIVERSITY" || meta.type === "CONSTITUENT"
                  : meta.type === handoffScope.institutionType)) &&
              HISTORICAL_OBSERVATIONS.getGovernedOffering(code, handoffScope.branch!))
            .map(([code]) => code)
        : [];
    const presentationProgrammes =
      handoffProgrammes.length > 0
        ? [...handoffProgrammes]
        : handoffScope?.branch
          ? [handoffScope.branch]
          : [];
    const handoffPresentation = presentationCollegeCodes.length && presentationProgrammes.length
      ? (() => {
          const query: GovernedHistoricalQuery = {
            collegeCodes: presentationCollegeCodes, programmeCodes: presentationProgrammes,
            years: handoffScope?.years ?? [], unsupportedYears: [],
            rounds: handoffScope?.rounds === "ALL" || !handoffScope?.rounds ? "ALL" : handoffScope.rounds.filter((round): round is "ROUND_1" | "ROUND_2" | "ROUND_3" => round === "ROUND_1" || round === "ROUND_2" || round === "ROUND_3"),
            quota: handoffScope?.quota ?? "GENERAL_ACADEMIC", communities: m9Handoff.community ? [m9Handoff.community] : [],
            communityExplicit: Boolean(m9Handoff.community), language,
          };
          return buildGovernedHistoricalPresentation(retrieveGovernedHistoricalRecords(query, HISTORICAL_OBSERVATIONS), query);
        })()
      : undefined;
    // Persist ONLY non-sensitive public governed search scope (district/type/branch/quota) for
    // historical follow-ups — strictly never cutoff or community!
    const nonSensitiveHistCtx = governedHistoricalContext ?? (
      m9Handoff.branch || m9Handoff.districts.length > 0 || m9Handoff.isCutoffOrCommunityQuery || m9Handoff.type
        ? {
            ...(m9Handoff.districts[0] ? { district: m9Handoff.districts[0] } : {}),
            ...(m9Handoff.type ? { institutionType: m9Handoff.type } : {}),
            ...(m9Handoff.branch ? { branch: m9Handoff.branch } : {}),
            ...(m9Handoff.branch ? { branchCodes: [m9Handoff.branch] } : {}),
            ...(m9Handoff.isCutoffOrCommunityQuery ? { quota: m9Handoff.quota ?? "GENERAL_ACADEMIC" as const } : {}),
          }
        : undefined);
    const convWithHist = nonSensitiveHistCtx
      ? {
          ...temporaryConversation,
          m9Search: { ...(temporaryConversation.m9Search ?? {}), historicalContext: nonSensitiveHistCtx },
        }
      : temporaryConversation;
    const nextConv = recordServerTurn(
      convWithHist,
      "[cutoff-comparison-handoff]",
      "",
      "DETERMINISTIC"
    );
    sessionStore.saveTurn(request.sessionId, nextConv);
    const res: MentorResponse = {
      status: "ok",
      responseStatus: "DETERMINISTIC",
      answerPolicy: "GOVERNED_DETERMINISTIC",
      mentorMode: providerMode,
      providerMode,
      explanationSource: "DETERMINISTIC",
      provider: "none",
      route: "DETERMINISTIC",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: handoffReply,
      presentation: handoffPresentation,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeShortlist: governedWorkspace.shortlistIdsInOrder.length > 0,
        includeReset: temporaryConversation.turnCount >= 1,
        extraActions: extraM9Actions,
      }),
      suggestedFollowUps: buildContextualFollowUps({
        signal: m9Handoff,
        question: minimizedQuestion,
        separated,
        language,
        turnCount: nextConv.turnCount,
        sessionStore,
        sessionId: request.sessionId,
      }),
      officialEscalation: null,
      conversationState: nextConv,
      groundingPacket: handoffPacket,
      fallbackSource: null,
      validatorError: null,
      ...m9EffectivePayload,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: providerMode,
      provider: res.provider,
      response_status: "DETERMINISTIC",
      validation_result: "BYPASS",
      retrieval_status: "NOT_USED",
      fallback_source: null,
      validator_category: null,
      provider_status: "NONE",
      latency_ms: Date.now() - started,
    });
    return res;
  }

  // Governed knowledge retrieval (runs ONLY after canonical, deterministic, blocked, and empty-question routes)
  const retrievalResult = retrieveGovernedKnowledge(
    {
      question: minimizedQuestion,
      intent: request.intent,
      language,
      year: request.year ?? context.historical_year,
      collegeCode: governedWorkspace.selectedCollegeCode,
      branchCode: governedWorkspace.selectedBranchCode,
      boundedContext: context,
      allowHistoricalStale: options.allowHistoricalStaleKnowledge,
      includeSyntheticTestFixtures: options.includeSyntheticKnowledgeFixtures,
    },
    options.knowledgeCorpus
  );

  if (retrievalResult.status === "INVALID_KNOWLEDGE_CORPUS") {
    const invalidPacket = buildMentorGroundingPacket(separated, context, {
      retrievalStatus: "INVALID_KNOWLEDGE_CORPUS",
      retrievedKnowledge: [],
    });
    const safeReply =
      language === "ta"
        ? "இந்தத் தலைப்பிற்கான சரிபார்க்கப்பட்ட அதிகாரப்பூர்வத் தகவல் தற்போது கிடைக்கவில்லை. அதிகாரப்பூர்வ tneaonline.org தளத்தில் சரிபார்க்கவும்."
        : "Verified governed guidance for this request is currently unavailable. Please refer to official information on tneaonline.org.";
    const nextConv = recordServerTurn(
      temporaryConversation,
      minimizedQuestion,
      safeReply,
      "OFFICIAL_ESCALATION"
    );
    sessionStore.saveTurn(request.sessionId, nextConv);
    const res: MentorResponse = {
      status: "ok",
      responseStatus: "OFFICIAL_ESCALATION",
      mentorMode: providerMode,
      providerMode,
      explanationSource: "NONE",
      provider: "none",
      route: "INSUFFICIENT_EVIDENCE",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: safeReply,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeOfficialGuidance: true,
        includeReset: temporaryConversation.turnCount >= 1,
      }),
      officialEscalation: {
        reason: "MISSING_OR_HELD_EVIDENCE",
        officialSourceType: "TNEA_PORTAL",
        officialDestination: "https://www.tneaonline.org/",
        explanation: safeReply,
      },
      conversationState: nextConv,
      groundingPacket: invalidPacket,
      fallbackSource: null,
      validatorError: null,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: providerMode,
      provider: res.provider,
      response_status: "OFFICIAL_ESCALATION",
      validation_result: "BYPASS",
      retrieval_status: "INVALID_KNOWLEDGE_CORPUS",
      fallback_source: null,
      validator_category: null,
      provider_status: "NONE",
      latency_ms: Date.now() - started,
    });
    return res;
  }

  if (retrievalResult.status === "CONFLICTING") {
    const conflictPacket = buildMentorGroundingPacket(separated, context, {
      retrievalStatus: "CONFLICTING",
      retrievedKnowledge: [],
    });
    const conflictReply =
      language === "ta"
        ? "ஒரே தலைப்பில் முரண்பட்ட அதிகாரப்பூர்வ தகவல்கள் உள்ளதால் தானாகத் தேர்ந்தெடுக்க முடியாது. அதிகாரப்பூர்வ tneaonline.org தளத்தில் சரிபார்க்கவும்."
        : "Conflicting governed sources were detected for this topic, so no single source can be selected automatically. Please verify on tneaonline.org.";
    const nextConv = recordServerTurn(
      temporaryConversation,
      minimizedQuestion,
      conflictReply,
      "OFFICIAL_ESCALATION"
    );
    sessionStore.saveTurn(request.sessionId, nextConv);
    const res: MentorResponse = {
      status: "ok",
      responseStatus: "OFFICIAL_ESCALATION",
      mentorMode: providerMode,
      providerMode,
      explanationSource: "NONE",
      provider: "none",
      route: "INSUFFICIENT_EVIDENCE",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: conflictReply,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeOfficialGuidance: true,
        includeReset: temporaryConversation.turnCount >= 1,
      }),
      officialEscalation: {
        reason: "MISSING_OR_HELD_EVIDENCE",
        officialSourceType: "TNEA_PORTAL",
        officialDestination: "https://www.tneaonline.org/",
        explanation: conflictReply,
      },
      conversationState: nextConv,
      groundingPacket: conflictPacket,
      fallbackSource: null,
      validatorError: null,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: providerMode,
      provider: res.provider,
      response_status: "OFFICIAL_ESCALATION",
      validation_result: "BYPASS",
      retrieval_status: "CONFLICTING",
      fallback_source: null,
      validator_category: null,
      provider_status: "NONE",
      latency_ms: Date.now() - started,
    });
    return res;
  }

  const retrievedKnowledge: readonly GovernedRetrievalGroundingItem[] =
    retrievalResult.status === "RETRIEVED"
      ? retrievalResult.items.map((item) => ({
          knowledgeId: item.knowledgeId,
          factFamily: item.factFamily,
          content: item.content,
          sourceType: item.provenance.sourceType,
          sourceId: item.provenance.sourceId,
          effectiveYear: item.effectiveYear,
          yearClassification: item.yearClassification,
          entityScope: item.entityScope,
          entityId: item.entityId,
          governanceState: item.governanceState,
          officialOrExplanatory: item.provenance.officialOrExplanatory,
          provenance: {
            sourceName: item.provenance.sourceName,
            sourceReference: item.provenance.sourceReference,
            publisher: item.provenance.publisher,
            publicationDate: item.provenance.publicationDate,
            pageOrSection: item.provenance.pageOrSection ?? null,
          },
          retrievalReason: retrievalResult.reason,
        }))
      : [];

  const groundingPacket = buildMentorGroundingPacket(separated, context, {
    retrievalStatus:
      retrievalResult.status === "RETRIEVED" ? "RETRIEVED" : "NO_GOVERNED_KNOWLEDGE",
    retrievedKnowledge,
  });

  const localM9Fallback = Boolean(request.m9Mode && !options.explanationProvider && !options.provider && !useExternalProvider);
  let activeProvider: MentorExplanationProvider;
  if (options.explanationProvider) {
    activeProvider = options.explanationProvider;
  } else if (options.provider) {
    activeProvider = new MockMentorExplanationProvider(options.provider);
  } else if (useExternalProvider) {
    activeProvider = createAuthorizedGeminiProvider(env, options.geminiProvider);
  } else if (localM9Fallback) {
    activeProvider = {
      name: "mock",
      async explain() { return { reply: vettedFallbackReply() }; },
    };
  } else {
    activeProvider = new MockMentorExplanationProvider();
  }

  const untrustedContinuity = buildUntrustedConversationContext(
    temporaryConversation.recentTurns,
    context
  );

  const llmPayload = buildLlmContextPayload(
    context,
    request.intent ?? "EXPLAIN_SELECTED_RESULT",
    request.m9Mode ? scrubSensitiveInputsForLlm(minimizedQuestion).scrubbedText : minimizedQuestion,
    options.governedPracticalFacts,
    retrievedKnowledge,
    untrustedContinuity
  );
  if (request.m9Mode) {
    Object.assign(llmPayload, { student_preferences: separated.explicitPreferences });
    if (m9Handoff && (context.selected_evidence.length === 0 || m9Handoff.explicitCollegeCodes.length > 0)) {
      const grounding = buildM9DirectoryGrounding({
        signal: m9Handoff,
        question: minimizedQuestion,
        preferences: separated.explicitPreferences,
        language,
      });
      const shouldAttachDirectoryMatches =
        separated.effectiveRequest?.intent !== "EDUCATIONAL_EXPLORATION" ||
        m9Handoff.explicitCollegeCodes.length > 0;
      if (shouldAttachDirectoryMatches && grounding.directoryMatches.length > 0) {
        Object.assign(llmPayload, { directory_matches: grounding.directoryMatches });
      }
      if (grounding.branchOverviews.length > 0) {
        Object.assign(llmPayload, { branch_overviews: grounding.branchOverviews });
      }
    }
  }

  const vettedFallbackReply = (concise = false): string =>
    buildVettedFallbackReply({
      question: minimizedQuestion,
      language,
      context,
      llmPayload,
      untrustedContinuity,
      concise,
    });

  const explicitlyDetectedBranches = detectRequestedBranchCodes(minimizedQuestion);
  const requestedM9Branches = m9Handoff?.explicitCollegeCodes.length === 1 && m9Handoff.branch
    ? [m9Handoff.branch]
    : explicitlyDetectedBranches.length > 0
      ? explicitlyDetectedBranches
      : detectM9ExplicitProgrammeCodes(minimizedQuestion);
  const m9PersonalHostelReply = isPersonalHostelPreferenceQuestion
    ? `${buildM10GuidanceReply("COLLEGE_BRANCH_TRADEOFF", language, undefined, minimizedQuestion)}\n\n${language === "ta" ? "விடுதி விருப்பத்தை தனிப்பட்ட தேவையாகக் கருதுங்கள்: பயண நேரம், மொத்த செலவு மற்றும் அதிகாரப்பூர்வமாக உறுதிப்படுத்திய வசதிகளை ஒவ்வொரு தேர்வுக்கும் சரிபார்க்கவும். இது கல்லூரி வசதி அல்லது கட்டணத்தை உறுதிப்படுத்தாது." : "Treat hostel preference as a personal constraint: compare commute time, total cost and verified facilities for each option. This does not verify any college's hostel availability or fee."}`
    : null;
  const m9AnswerPolicy = isPersonalHostelPreferenceQuestion
    ? hasConfiguredExplanationProvider ? "LLM_GROUNDED_EXPLANATION" as const : "REVIEWED_EDUCATIONAL" as const
    : request.m9Mode && separated.effectiveRequest
    ? selectM9AnswerPolicy({
        intent: separated.effectiveRequest.intent,
        question: minimizedQuestion,
        hasReviewedBranchContent: (llmPayload.branch_overviews?.length ?? 0) > 0,
        hasGovernedDirectoryMatch: (llmPayload.directory_matches?.length ?? 0) > 0,
        hasNamedCollege: (m9Handoff?.explicitCollegeCodes.length ?? 0) > 0,
        hasExplicitDirectoryRequest: Boolean(m9Handoff?.isCollegeFilterQuery) ||
          (separated.effectiveRequest.intent === "DIRECTORY_SEARCH" &&
            /\b(?:show|list|find|browse|search|clear|remove|reset|all\s+college\s+types?)\b|காட்டு|தேடு/i.test(minimizedQuestion)),
        hasExplicitReviewedBranchQuestion: requestedM9Branches.length > 0,
        hasGovernedDirectoryAction: extraM9Actions.some((action) => action.actionKind === "REQUEST_FILTER_VIEW"),
        requestedBranchCodes: requestedM9Branches,
        reviewedBranchCodes: (llmPayload.branch_overviews ?? []).map((overview) => overview.code),
        namedCollegeCount: m9Handoff?.explicitCollegeCodes.length ?? 0,
        hasExactGovernedProgrammeMatch: Boolean(m9Handoff?.explicitCollegeCodes.length && m9Handoff.branch &&
          (llmPayload.directory_matches ?? []).some((entry) =>
            m9Handoff.explicitCollegeCodes.includes(entry.college_code) && entry.matching_branches.includes(m9Handoff.branch!)
          )),
        hasUnresolvedInstitutionReference: hasSpecificUnresolvedCollegeReference(minimizedQuestion, m9Handoff?.explicitCollegeCodes ?? []) &&
          /\b(?:offer|list|have|syllabus|curriculum|placement|fees?|labs?)\b|உள்ளதா|இருக்கிறதா/i.test(minimizedQuestion),
        hasAmbiguousInstitutionReference: hasAmbiguousM9CollegeMention(minimizedQuestion),
        hasRetainedReviewedBranchContext: Boolean(separated.explicitPreferences?.branchInterest),
      })
    : undefined;
  let activeAnswerPolicy = useAuthoritativeAdaptive ? undefined : m9AnswerPolicy;
  let selectedKnowledgeAnswer = useAuthoritativeAdaptive
    ? false
    : Boolean(activeAnswerPolicy && activeAnswerPolicy !== "LLM_GROUNDED_EXPLANATION");
  if (
    request.m9Mode &&
    options.adaptiveInterpreter &&
    (activeComparisonContext?.options?.length ?? 0) >= 2 &&
    !isSingleCollegeFactFocus &&
    activeAnswerPolicy === "GOVERNED_DETERMINISTIC" &&
    separated.effectiveRequest?.intent === "DIRECTORY_SEARCH" &&
    !explicitDistrictDiscoveryForAdaptive &&
    !m9Handoff?.isCollegeFilterQuery
  ) {
    selectedKnowledgeAnswer = false;
  }
  const m9CollegeClarification = request.m9Mode && m9Handoff
    ? buildM9CollegeClarification(minimizedQuestion, m9Handoff.explicitCollegeCodes, language)
    : null;
  const m9PracticalGuidance = request.m9Mode && m9Handoff && !isPersonalHostelPreferenceQuestion && (!useAuthoritativeAdaptive && m9AnswerPolicy !== "LLM_GROUNDED_EXPLANATION")
    ? buildM9PracticalGuidance({
        question: String(request.question ?? minimizedQuestion),
        language,
        colleges: (llmPayload.directory_matches ?? []).filter((college) =>
          m9Handoff.explicitCollegeCodes.includes(college.college_code)
        ),
        branchOverviews: llmPayload.branch_overviews ?? [],
        requestedBranchCodes: requestedM9Branches,
        hasUnresolvedCollegeReference: hasSpecificUnresolvedCollegeReference(minimizedQuestion, m9Handoff.explicitCollegeCodes),
        asksForOutcomes: /placement|placed|salary|package|recruiters?|internships?|labs?|laborator|projects?|career|jobs?|வேலைவாய்ப்பு|சம்பளம்|பயிற்சி|இன்டர்ன்|ஆய்வகம்|திட்டப்பணி/i.test(String(request.question ?? "")),
      })
    : null;
  const directorySearchPreview =
    !useAuthoritativeAdaptive && request.m9Mode && m9Handoff && m9AnswerPolicy === "GOVERNED_DETERMINISTIC" && separated.effectiveRequest?.intent === "DIRECTORY_SEARCH"
      ? buildM9DeterministicCollegePreview(m9Handoff, language)
      : null;
  const selectedAnswerText = m9PersonalHostelReply ?? m9PracticalGuidance?.reply ?? (m9AnswerPolicy === "CLARIFICATION"
    ? m9CollegeClarification ?? (/\b(?:where do i start|where should i start|i don.t know where to begin|i.m not sure what to ask)\b|எங்கிருந்து தொடங்க|என்ன கேட்கணும்.*தெரியல|எனக்கு எது பிடிக்கும்.*தெரிய/i.test(minimizedQuestion)
      ? language === "ta"
        ? "பொறியியல் அறிவியலையும் கணிதத்தையும் பயன்படுத்தி பொருட்கள் மற்றும் அமைப்புகளை வடிவமைத்து உருவாக்கும் துறை. எந்தப் பிரிவை இப்போது தேர்ந்தெடுக்க வேண்டிய அவசியமில்லை; உங்களுக்கு பிடித்த பாடம் அல்லது செயலைச் சொல்லலாம், அல்லது முதலில் எந்தப் பிரிவுகள் என்ன கற்பிக்கின்றன என்று பார்க்கலாம்."
        : "Engineering uses science and mathematics to design, build and improve products and systems. You don’t need to choose a branch now; tell me a subject or activity you enjoy, or start by asking what different branches teach."
      : language === "ta"
        ? "எந்தப் பாடப்பிரிவு அல்லது கல்லூரியைப் பற்றி அறிய விரும்புகிறீர்கள்?"
        : "Which branch or college would you like to explore?")
    : m9AnswerPolicy === "GOVERNED_DETERMINISTIC" && separated.effectiveRequest?.intent === "DIRECTORY_SEARCH"
      ? directorySearchPreview && directorySearchPreview.lines.length > 0
        ? (language === "ta"
            ? `பொருந்தும் கல்லூரிகள் (மாதிரி):\n${directorySearchPreview.lines.join("\n")}\n\nமுழுப் பட்டியலையும் விருப்பப் பட்டியலையும் கீழே உள்ள பொத்தான் வழியாகப் பார்க்கலாம். இது கல்லூரி தரவரிசை அல்ல.`
            : `Matching governed colleges:\n${directorySearchPreview.lines.join("\n")}\n\nOpen the button below to view the full list and filters. This is not a college ranking.`)
        : language === "ta"
          ? "நீங்கள் கேட்ட வடிகட்டலுடன் ஆளுகை செய்யப்பட்ட கல்லூரிப் பட்டியலை கீழே உள்ள பொத்தான் வழியாகப் பாருங்கள். இது கல்லூரி தரவரிசை அல்ல."
          : "Use the button below to browse the governed college directory with your requested filters. This is not a college ranking."
      : vettedFallbackReply(true));
  if (selectedKnowledgeAnswer) {
    activeProvider = {
      name: "mock",
      async explain() { return { reply: selectedAnswerText }; },
    };
  }
  let validationPayload =
    directorySearchPreview && directorySearchPreview.directoryMatches.length > 0
      ? { ...llmPayload, directory_matches: directorySearchPreview.directoryMatches }
      : llmPayload;

  const turnBudgetKey = `${request.sessionId ?? "anon"}:${temporaryConversation.turnCount + 1}`;
  let interpTelemetry: {
    invoked: boolean;
    model: string | null;
    attempts: number;
    succeeded: number;
    failed: number;
    inputTokens: number;
    outputTokens: number;
    latencyMs: number;
    estimatedCostInr: number;
    contribution: string;
    bypassReason?: string | null;
  } = {
    invoked: false,
    model: null,
    attempts: 0,
    succeeded: 0,
    failed: 0,
    inputTokens: 0,
    outputTokens: 0,
    latencyMs: 0,
    estimatedCostInr: 0,
    contribution: "NOT_NEEDED_DETERMINISTIC_OR_REVIEWED",
    bypassReason: null,
  };
  const stripTneaFromAwarenessPresentation = (
    pres: MentorStructuredPresentation
  ): MentorStructuredPresentation => {
    if (pres.kind !== "awareness_cards") return pres;
    return {
      ...pres,
      sources: (pres.sources ?? []).filter(
        (src) => !String(src.url ?? "").toLowerCase().includes("tneaonline.org")
      ),
      cards: pres.cards.filter(
        (card) => card.id !== "tnea" && !/tneaonline\.org|engineering/i.test(`${card.officialUrl ?? ""} ${card.title}`)
      ),
    };
  };
  let interpResolvedDirectReply: string | null = null;
  let interpRecoveredComparisonResult: {
    readonly reply: string;
    readonly presentation?: MentorStructuredPresentation;
    readonly actions?: readonly MentorSiteAction[];
    readonly options?: readonly { readonly collegeCode?: string; readonly institutionType?: string; readonly branchCode?: string }[];
    readonly updatedContext?: MentorComparisonContext;
  } | null = null;
  let recoveredGovernedSafeFallback = false;
  let interpPresentation: MentorStructuredPresentation | undefined;
  let interpResolvedAsClarification = false;
  let interpResolvedAsHistorical = false;
  let interpResolvedAsComparison = false;
  let interpUpdatedComparisonContext: MentorComparisonContext | undefined = temporaryConversation.m9Search?.comparisonContext;
  let interpComparisonContextModified = false;
  let interpResolvedCollegeCodes: readonly string[] = [];
  let interpComparisonActions: readonly MentorSiteAction[] = [];
  let interpUpdatedHistoricalContext = temporaryConversation.m9Search?.historicalContext;
  let interpDistrictReplaced = false;
  let interpGroundedNumbers: number[] = [];
  let interpSessionTurnText: string | undefined;
  let interpSessionReplyText: string | undefined;
  let interpStatusOverride: MentorResponseStatus | undefined;
  let interpStatusCodeOverride: MentorResponse["status"] | undefined;
  let interpRouteOverride: MentorResponse["route"] | undefined;
  let interpExplanationSourceOverride: ExplanationSource | undefined;
  let interpOfficialEscalationOverride: OfficialEscalation | null | undefined;
  let interpEvidenceCategoriesOverride: readonly ("VERIFIED" | "GENERAL_GUIDANCE" | "UNKNOWN")[] | undefined;
  let interpActiveTopicOverride: M9SearchState["activeTopic"] | undefined;
  let interpSuppressStaleSearch = false;
  let interpValidatedIntent: string | null = null;
  let interpTrackBCrossStream = false;
  let interpReconciledBranchCodes: readonly string[] = [];
  let executionContract: NormalizedExecutionContract | null = null;
  let contractOperationsExecuted = false;
  const interpSelectedTools: string[] = [];

  if (
    request.m9Mode && options.adaptiveInterpreter
  ) {
    const { scrubbedText, hadSensitiveMarksOrCommunity } = scrubSensitiveInputsForLlm(
      String(request.question ?? minimizedQuestion)
    );
    const interpModel = options.adaptiveInterpreter.model;
    const priorPublicContext = buildAdaptivePriorPublicContext(temporaryConversation.m9Search);
    interpTelemetry = { ...interpTelemetry, invoked: true, model: interpModel, attempts: 0, bypassReason: null };
    try {
      let interpRes: Awaited<ReturnType<NonNullable<typeof options.adaptiveInterpreter>["interpret"]>> | null = null;
      let validatedInterp: ReturnType<typeof validateAndSanitizeInterpretation> | null = null;
      let lastInterpErr: unknown = null;
      for (let attempt = 1; attempt <= 2; attempt += 1) {
        interpTelemetry = { ...interpTelemetry, attempts: attempt };
        try {
          options.resourceGuard?.reserveBeforeDispatch({
            turnKey: turnBudgetKey,
            model: interpModel,
            projectedInputTokens: Math.max(250, Math.ceil(scrubbedText.length * 1.4) + 220),
            projectedOutputTokens: 256,
          });
          const resAttempt = await options.adaptiveInterpreter.interpret({
            scrubbedQuestion: scrubbedText,
            language,
            priorPublicContext,
            hadSensitiveInput: hadSensitiveMarksOrCommunity,
          });
          const attemptCost = options.resourceGuard
            ? options.resourceGuard.recordSuccess(resAttempt.model, resAttempt.inputTokens, resAttempt.outputTokens)
            : estimateAdaptiveCostInr(resAttempt.model, resAttempt.inputTokens, resAttempt.outputTokens);
          const candidateValidation = validateAndSanitizeInterpretation(resAttempt.rawJson, scrubbedText);
          const isMalformedNonObject = typeof resAttempt.rawJson !== "object" || resAttempt.rawJson === null;
          interpRes = resAttempt;
          validatedInterp = candidateValidation;
          interpTelemetry = {
            ...interpTelemetry,
            model: resAttempt.model,
            inputTokens: interpTelemetry.inputTokens + resAttempt.inputTokens,
            outputTokens: interpTelemetry.outputTokens + resAttempt.outputTokens,
            latencyMs: interpTelemetry.latencyMs + resAttempt.latencyMs,
            estimatedCostInr: interpTelemetry.estimatedCostInr + attemptCost,
          };
          if (attempt === 1 && isMalformedNonObject) {
            await new Promise((r) => setTimeout(r, 600));
            continue;
          }
          break;
        } catch (attemptErr) {
          lastInterpErr = attemptErr;
          if (attemptErr instanceof AdaptiveResourceLimitError) {
            throw attemptErr;
          }
          options.resourceGuard?.recordFailure(interpModel, Math.ceil(scrubbedText.length * 1.2) + 180);
          const errMsg = attemptErr instanceof Error ? attemptErr.message : String(attemptErr);
          const isTransient = /\b(?:429|500|502|503|504|Timeout|Abort|network|fetch|ECONNRESET|ETIMEDOUT)\b/i.test(errMsg) ||
            (attemptErr instanceof Error && (attemptErr.name === "TimeoutError" || attemptErr.name === "AbortError"));
          if (attempt === 1 && isTransient) {
            await new Promise((r) => setTimeout(r, 900));
            continue;
          }
          throw attemptErr;
        }
      }
      if (!interpRes || !validatedInterp) {
        throw lastInterpErr ?? new Error("Interpreter unavailable");
      }
      interpTelemetry = {
        ...interpTelemetry,
        succeeded: 1,
        contribution: "INTERPRETED_AND_VALIDATED",
      };
      if (validatedInterp.valid) {
        const planCheck = reconcileAdaptivePlanWithTurn({
          plan: validatedInterp.sanitized,
          question: rawQuestionForScope,
          priorComparisonContext: temporaryConversation.m9Search?.comparisonContext,
          priorPublicContext,
          hasExplicitCutoff: m9Handoff?.cutoff !== null && m9Handoff?.cutoff !== undefined,
          hasExplicitCommunity: Boolean(m9Handoff?.community),
          hasStructuredComparisonInTurn: isStructuredComparisonCandidate(rawQuestionForScope),
        });
        let s = planCheck.reconciled;
        if (hasConflictingM9CollegeNameAndCode(rawQuestionForScope)) {
          s = {
            ...s,
            primaryIntent: "AMBIGUOUS_ENTITY_OR_CLARIFICATION",
            requestedEntities: { ...s.requestedEntities, collegeCodes: [], ambiguousCollegeAliases: ["college name and code"] },
          };
        }
        const preserveComparisonFromPlan = planCheck.preserveComparison;
        interpReconciledBranchCodes = s.requestedEntities.branchCodes;
        const activeEligibilityCtx =
          detectSubjectEligibilityContext(rawQuestionForScope) ??
          temporaryConversation.m9Search?.subjectEligibilityContext;
        const explicitGovernedCollegeReference = [...new Set([
          ...s.requestedEntities.collegeCodes,
          ...detectM9ExplicitCollegeCodes(rawQuestionForScope),
        ])].some((code) => Boolean(COHORT_300_METADATA[code]) && !HISTORICAL_OBSERVATIONS.isCollegeHeld(code));
        const explicitSwitchToEngineering =
          /\b(?:tnea\s+engineering|b\.?\s*e\.?|b\.?\s*tech|salem\s+gce|mit\s+chromepet|ceg|psg|gct|tce|cit)\b/i.test(rawQuestionForScope) &&
          !/\b(?:without\s+engineering|engineering\s+illama|engineering\s+venam)\b|பொறியியல்\s*வேண்டாம்/i.test(rawQuestionForScope);
        // A uniquely resolved governed college is stronger evidence of the current
        // TNEA task than a stale/general awareness track label. Explicit non-engineering
        // subject constraints still take precedence below.
        if (s.activeTrack === "tn_awareness" && explicitGovernedCollegeReference) {
          s = { ...s, activeTrack: "tnea" };
        }
        const lockedToNonEngineeringTrack = Boolean(
          (activeEligibilityCtx === "BIO_NO_MATH" || activeEligibilityCtx === "COMMERCE_ARTS") &&
          !explicitSwitchToEngineering
        );
        const explicitEngineeringBranchFocus =
          !lockedToNonEngineeringTrack &&
          (activeEligibilityCtx === "MATHS_SCIENCE" ||
            /\b(?:which\s+engineering\s+branch|engineering\s+(?:branch(?:es)?|course(?:s)?|speciali[sz]ations?))\b|பொறியியல்\s*(?:பிரிவு|பாடப்பிரிவு)/i.test(
              rawQuestionForScope
            )) &&
          !/\b(?:mbbs|bds|neet|paramedical|allied\s+health|nursing|b\.?\s*pharm|agriculture|horticulture|law|llb|tngasa|tndalu|tnpoly|tnau|tnmedical|polytechnic|diploma|iti)\b|துணை\s*மருத்துவ|வேளாண்|சட்டம்|பாலிடெக்னிக்|டிப்ளமோ|ஐடிஐ/i.test(
            rawQuestionForScope
          );
        const explicitNonEngineeringChoice = /\b(?:without\s+engineering|engineering\s+(?:venam|vendaam|vendam|illa|illama)|non[- ]engineering)\b|பொறியியல்\s*(?:வேண்டாம்|இல்லாமல்)/i.test(rawQuestionForScope);
        const explicitTneaTask = !explicitNonEngineeringChoice && (explicitGovernedCollegeReference ||
          (s.activeTrack === "tnea" && s.requestedEntities.branchCodes.length > 0 &&
            (s.primaryIntent === "COLLEGE_OR_BRANCH_COMPARISON" || s.primaryIntent === "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION")));
        const hasExplicitTrackBStreamCue =
          !explicitEngineeringBranchFocus && !explicitTneaTask &&
          /\b(?:10th|12th|class\s*(?:10|12)|after\s+school|without\s+(?:engineering|maths?)|non[- ]engineering|agriculture|horticulture|law|llb|medical|neet|paramedical|allied|polytechnic|diploma|iti|skill|arts|commerce|tngasa|tndalu|tnpoly|tnau|tnmedical|dote|b\.?\s*pharm|nursing|life\s+sciences?)\b|10[\s-]*(?:ம்|ஆம்)\s*வகுப்பு|12[\s-]*(?:ம்|ஆம்)\s*வகுப்பு|வேளாண்|தோட்டக்கலை|சட்டம்|மருத்துவ|பாலிடெக்னிக்|டிப்ளமோ|ஐடிஐ|திறன்|கலை|வணிகவியல்|துணை\s*மருத்துவ|கணிதம்\s*(?:இல்லை|இல்லாமல்)/i.test(
            rawQuestionForScope
          );
        const isPhysicsOrBranchInterestWithinTnea =
          !lockedToNonEngineeringTrack &&
          !hasExplicitTrackBStreamCue &&
          (/\b(?:physics|chemistry|maths|mathematics|computer|branch|engineering|mech|eee|ece|civil|biology|biomedical|biotech)\b|இயற்பியல்|வேதியியல்|கணிதம்|கம்ப்யூட்டர்|பொறியியல்|பிரிவு|உயிரியல்/i.test(rawQuestionForScope));
        const isTneaProceduralContinuation =
          !lockedToNonEngineeringTrack &&
          !explicitNonEngineeringChoice &&
          !hasExplicitTrackBStreamCue &&
          ((priorPublicContext?.activeTrack === "tnea" || temporaryConversation.m9Search?.activeTrack === "tnea") &&
            /\b(?:certificate|certificates|documents?|verification|counselling|counseling|tnea|choice|allotment|registration)\b|சான்றிதழ்|ஆவண|கலந்தாய்வு|சரிபார்|விருப்பப்?\s*பட்டியல்/i.test(
              rawQuestionForScope
            ) ||
            s.primaryIntent === "OFFICIAL_PROCEDURE_OR_ELIGIBILITY");
        if (s.activeTrack === "tn_awareness" && isTneaProceduralContinuation) {
          s = { ...s, activeTrack: "tnea" };
        }
        interpTrackBCrossStream =
          lockedToNonEngineeringTrack || explicitNonEngineeringChoice ||
          hasExplicitTrackBStreamCue ||
          (s.activeTrack === "tn_awareness" && !isPhysicsOrBranchInterestWithinTnea && !explicitGovernedCollegeReference && !isTneaProceduralContinuation) ||
          (s.primaryIntent === "LOW_CUTOFF_OR_ALTERNATIVE_PATHWAYS" && !isPhysicsOrBranchInterestWithinTnea);
        if (activeEligibilityCtx || (isPhysicsOrBranchInterestWithinTnea && temporaryConversation.m9Search?.activeTrack === "tn_awareness")) {
          temporaryConversation = {
            ...temporaryConversation,
            m9Search: {
              ...(temporaryConversation.m9Search ?? {}),
              ...(activeEligibilityCtx ? { subjectEligibilityContext: activeEligibilityCtx } : {}),
              ...(isPhysicsOrBranchInterestWithinTnea && temporaryConversation.m9Search?.activeTrack === "tn_awareness"
                ? { activeTrack: "tnea" }
                : {}),
            },
          };
        }
        const switchedAdaptiveToAwareness = Boolean(
          priorPublicContext?.activeTrack === "tnea" &&
          (s.activeTrack === "tn_awareness" || interpTrackBCrossStream) &&
          !isPhysicsOrBranchInterestWithinTnea &&
          s.primaryIntent !== "HISTORICAL_ADMISSION_QUERY"
        );
        if (switchedAdaptiveToAwareness) {
          interpSuppressStaleSearch = true;
          interpUpdatedComparisonContext = undefined;
          interpUpdatedHistoricalContext = undefined;
          temporaryConversation = {
            ...temporaryConversation,
            m9Search: {
              activeTrack: "tn_awareness",
              ...(activeEligibilityCtx ? { subjectEligibilityContext: activeEligibilityCtx } : {}),
              district: undefined,
              districts: undefined,
              branch: undefined,
              institutionType: undefined,
              lastCollegeCodes: undefined,
              comparisonContext: undefined,
              historicalContext: undefined,
              activeTopic: undefined,
            },
          };
        }
        const hasLocalSensitiveReentry = detectSensitiveReentryReference(rawQuestionForScope);
        const hasLocalCategoryOrComparisonData = Boolean(
          m9Handoff?.community ||
          ((temporaryConversation.m9Search?.comparisonContext?.options?.length ?? 0) >= 2 && s.requestedEntities.branchCodes.length > 0)
        );
        const spuriousPrivacyReentry =
          s.primaryIntent === "PRIVACY_SENSITIVE_REENTRY_REQUIRED" &&
          !hasLocalSensitiveReentry &&
          hasLocalCategoryOrComparisonData;
        const activeComparisonOptsCount = temporaryConversation.m9Search?.comparisonContext?.options?.length ?? 0;
        const hasHardPredictionOrRankingAsk =
          /\b(?:predict|forecast|guarantee|guaranteed|definitely|sure\s+seat|probability|\d+%\s*chance|safe\s+college|safest|dream\s+college|target\s+college|best\s+college|top\s+college|rank\s+(?:all\s+|the\s+|these\s+)?colleges?)\b|உறுதியாக\s*கிடைக்குமா|கண்டிப்பாக\s*கிடைக்கும்|பாதுகாப்பான\s*கல்லூரி|சிறந்த\s*கல்லூரி|டாப்\s*கல்லூரி/i.test(
            rawQuestionForScope
          );
        const hasPredictionOrRankingAsk = hasHardPredictionOrRankingAsk;
        const isNaturalAdmissionExplorationWithTarget = Boolean(
          !hasHardPredictionOrRankingAsk &&
          (s.requestedEntities.collegeCodes.length > 0 || detectM9ExplicitCollegeCodes(rawQuestionForScope).length > 0) &&
          (m9Handoff?.cutoff !== null && m9Handoff?.cutoff !== undefined || Boolean(m9Handoff?.community) || /\b(?:can\s+i\s+get|will\s+i\s+get|any\s+branch|which\s+branch)\b|கிடைக்குமா/i.test(rawQuestionForScope))
        );
        const spuriousBlockedHistoricalSwitch =
          s.primaryIntent === "OUT_OF_SCOPE_OR_BLOCKED" &&
          !hasHardPredictionOrRankingAsk &&
          (isNaturalAdmissionExplorationWithTarget ||
            (routed.blockedReason !== "PROHIBITED_ACTION" &&
              activeComparisonOptsCount >= 2 &&
              (Boolean(s.publicFilters.quota) ||
                (s.publicFilters.years?.length ?? 0) > 0 ||
                s.requestedEntities.branchCodes.length > 0 ||
                /\b(?:7\.?5%|quota|round\s*[123]|202[4-6])\b/i.test(rawQuestionForScope))));
        const contextualComparisonAffordability = isComparativeAffordabilityRequest(
          rawQuestionForScope,
          temporaryConversation.m9Search?.comparisonContext,
        );
        const effectivePrimaryIntent = spuriousPrivacyReentry
          ? ((activeComparisonOptsCount >= 2 ||
             s.requestedEntities.branchCodes.length > 0 ||
             Boolean(m9Handoff?.community))
              ? "HISTORICAL_ADMISSION_QUERY" as const
              : "COLLEGE_OR_BRANCH_COMPARISON" as const)
          : spuriousBlockedHistoricalSwitch
            ? "HISTORICAL_ADMISSION_QUERY" as const
            : contextualComparisonAffordability &&
                (s.primaryIntent === "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION" ||
                  s.primaryIntent === "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION")
              ? "COLLEGE_OR_BRANCH_COMPARISON" as const
            : s.primaryIntent;
        interpValidatedIntent = effectivePrimaryIntent;
        const sameTwoComparisonOptionsFollowUp =
          activeComparisonOptsCount >= 2 &&
          s.topicTransition !== "RESET_NEW_TOPIC" &&
          (s.comparisonContextScope === "UNSPECIFIED" || effectivePrimaryIntent === "HISTORICAL_ADMISSION_QUERY") &&
          /\b(?:same(?:\s+(?:two|2|pair|options?|colleges?|programmes?))?|both(?:\s+(?:options?|colleges?|branches?))?|those\s+two)\b|இரண்டிலும்|இரண்டு\s*(?:கல்லூரி|விருப்பம்)/i.test(
            rawQuestionForScope
          );
        const effectiveContextReference =
          (spuriousPrivacyReentry || spuriousBlockedHistoricalSwitch || sameTwoComparisonOptionsFollowUp) && priorPublicContext
            ? "FOLLOW_UP_MODIFICATION" as const
            : s.contextReference;
        const effectiveScope =
          (spuriousPrivacyReentry || sameTwoComparisonOptionsFollowUp) &&
          activeComparisonOptsCount >= 2 &&
          s.comparisonContextScope === "UNSPECIFIED"
            ? "ALL_ACTIVE_OPTIONS" as const
            : spuriousBlockedHistoricalSwitch &&
                (s.comparisonContextScope === "NEW_TASK" || s.comparisonContextScope === "UNSPECIFIED")
              ? "ALL_ACTIVE_OPTIONS" as const
              : s.comparisonContextScope;
        const sameCollegeHistoricalFollowUp =
          effectivePrimaryIntent === "HISTORICAL_ADMISSION_QUERY" &&
          priorPublicContext?.activeTask === "historical_lookup" &&
          (priorPublicContext.activeEntities?.length ?? 0) > 0 &&
          s.requestedEntities.collegeCodes.length === 0 &&
          (!s.publicFilters.district || s.publicFilters.district === priorPublicContext.district) &&
          (s.requestedEntities.branchCodes.length > 0 || Boolean(s.publicFilters.quota));
        const explicitInstTypesInTurnForContract = extractExplicitInstitutionTypes(rawQuestionForScope);
        const explicitTurnCollegesForContract =
          s.requestedEntities.collegeCodes.length > 0
            ? [...s.requestedEntities.collegeCodes]
            : detectM9ExplicitCollegeCodes(rawQuestionForScope);
        executionContract = buildNormalizedExecutionContract({
          interpretation: {
            ...s,
            activeTrack: interpTrackBCrossStream ? "tn_awareness" : "tnea",
            primaryIntent: effectivePrimaryIntent,
            contextReference: effectiveContextReference,
            comparisonContextScope: effectiveScope,
          },
          rawQuestion: rawQuestionForScope,
          turnLanguage: language,
          explicitTurnColleges: explicitTurnCollegesForContract,
          explicitInstTypesInTurn: explicitInstTypesInTurnForContract,
          priorComparisonOptions: temporaryConversation.m9Search?.comparisonContext?.options,
          priorHistoricalContext: temporaryConversation.m9Search?.historicalContext,
          priorTrackBPathways: temporaryConversation.m9Search?.trackBPathways,
          priorActiveTrack: temporaryConversation.m9Search?.activeTrack,
          activeEligibilityCtx,
          lockedToNonEngineeringTrack,
          interpTrackBCrossStream,
          hasUnresolvedInstitution: hasUnresolvedNamedInstitutionReference || (adaptiveDistrictEntityResolution && !explicitDistrictDiscoveryForAdaptive && !s.publicFilters.institutionType),
          comparisonRequested: isStructuredComparisonCandidate(rawQuestionForScope) || /\b(?:compare|versus|vs\.?|difference|differ)\b|ஒப்பி|வித்தியாசம்/i.test(rawQuestionForScope),
          shortlistIdsInOrder: governedWorkspace.shortlistIdsInOrder,
          knowledgeUnitIds: extractRequestedKnowledgeUnitIds(rawQuestionForScope),
          availableYears: HISTORICAL_OBSERVATIONS.getAvailableYears(),
          asksPreviousYear: /\b(?:previous[- ]?year|last[- ]?year|latest)\b|கடந்த\s*ஆண்டு|முந்தைய\s*ஆண்டு/i.test(rawQuestionForScope),
        });
        const contractBranchCodes = [...executionContract.entities.effectiveBranchCodes];
        const interpretedDistricts = [...executionContract.discoveryScopeAndFilters.districts];
        const priorDistricts = [
          ...new Set([
            ...(priorPublicContext?.districts ?? []),
            ...(priorPublicContext?.district ? [priorPublicContext.district] : []),
          ]),
        ];
        const districtWasReplaced = executionContract.discoveryScopeAndFilters.districtWasReplaced;
        interpDistrictReplaced = districtWasReplaced && s.requestedEntities.collegeCodes.length === 0;
        const affinityTopic = effectivePrimaryIntent === "SCHOLARSHIP_OR_AFFORDABILITY" ||
          effectivePrimaryIntent === "COLLEGE_OR_BRANCH_COMPARISON";
        const refersToPriorColleges = /\b(?:both|these|those|their|them|same)\b|இந்த\s*இரண்டு|அந்த\s*இரண்டு|இரண்டிலும்/i.test(rawQuestionForScope);
        const retainedCollegeTargets = affinityTopic && refersToPriorColleges &&
          s.topicTransition !== "RESET_NEW_TOPIC" && interpretedDistricts.length === 0
          ? temporaryConversation.m9Search?.lastCollegeCodes ?? []
          : [];
        const effectiveInterpretedCollegeCodes = [...new Set(
          executionContract.entities.effectiveTargetColleges.length > 0
            ? executionContract.entities.effectiveTargetColleges
            : retainedCollegeTargets
        )].filter((code) => !HISTORICAL_OBSERVATIONS.isCollegeHeld(code));
        interpResolvedCollegeCodes = effectiveInterpretedCollegeCodes;
        const interpretedDirectoryMatches = effectiveInterpretedCollegeCodes.flatMap((code) => {
          const meta = COHORT_300_METADATA[code];
          if (!meta) return [];
          const branches = contractBranchCodes.length === 0
            ? [...new Set(
                HISTORICAL_OBSERVATIONS.getAllGovernedOfferings()
                  .filter((offering) => offering.collegeCode === code)
                  .map((offering) => offering.programmeCode)
              )]
            : [...new Set(
                contractBranchCodes.flatMap((reqBranch) =>
                  findOfferingsForDiscipline(code, reqBranch, HISTORICAL_OBSERVATIONS)
                    .offerings.filter((o) => !HISTORICAL_OBSERVATIONS.isOfferingHeld(code, o.programmeCode))
                    .map((o) => o.programmeCode)
                )
              )];
          return [{
            college_code: code,
            college_name: meta.name,
            district: meta.district,
            institution_type: meta.type,
            matching_branches: branches,
          }];
        });
        if (interpretedDirectoryMatches.length > 0) {
          const directoryMatchesByCode = new Map(
            [
              ...(llmPayload.directory_matches ?? []),
              ...interpretedDirectoryMatches,
              ...(directorySearchPreview?.directoryMatches ?? []),
            ].map((match) => [match.college_code, match] as const)
          );
          Object.assign(llmPayload, { directory_matches: [...directoryMatchesByCode.values()] });
          validationPayload = { ...llmPayload, directory_matches: [...directoryMatchesByCode.values()] };
        }
        // A compound comparison is executed from the normalized contract once, rather
        // than letting historical, comparison and affordability handlers compete.
        const requiredOperations = executionContract.execution.requiredOperations;
        const hasContractCompoundComparison =
          requiredOperations.includes("HISTORICAL_RETRIEVAL") &&
          requiredOperations.includes("COLLEGE_PROGRAMME_COMPARISON") &&
          effectiveInterpretedCollegeCodes.length >= 2 &&
          executionContract.execution.publicContext.historical !== "CLEAR" &&
          executionContract.execution.publicContext.comparison !== "CLEAR";
        if (hasContractCompoundComparison) {
          const options = temporaryConversation.m9Search?.comparisonContext?.options ?? [];
          const comparison = buildCollegeBranchComparison({
            question: rawQuestionForScope,
            language,
            priorContext: temporaryConversation.m9Search?.comparisonContext,
            resolvedCollegeCodes: effectiveInterpretedCollegeCodes,
            resolvedBranchCodes: contractBranchCodes,
            comparisonContextScope: s.comparisonContextScope,
            forceComparison: true,
            includeInstitutionalSnapshots: true,
          });
          if (comparison.handled && !comparison.clarificationRequired) {
            const programmeCodes = [...new Set(
              contractBranchCodes.length > 0
                ? contractBranchCodes
                : (comparison.updatedContext?.options ?? options)
                    .map((option) => option.branchCode)
                    .filter((code): code is string => Boolean(code))
            )];
            const historicalQuery: GovernedHistoricalQuery = {
              collegeCodes: effectiveInterpretedCollegeCodes,
              programmeCodes,
              years: [...executionContract.discoveryScopeAndFilters.years],
              unsupportedYears: [...executionContract.discoveryScopeAndFilters.unsupportedYears],
              rounds: executionContract.discoveryScopeAndFilters.rounds,
              quota: executionContract.discoveryScopeAndFilters.quota,
              communities: m9Handoff?.community ? [m9Handoff.community] : [],
              communityExplicit: Boolean(m9Handoff?.community),
              language,
            };
            const historical = retrieveGovernedHistoricalRecords(historicalQuery, HISTORICAL_OBSERVATIONS);
            // Match the structured view to the student's current-turn output request:
            // an explicit comparison keeps its comparison card, while a historical
            // request that changes the programme exposes the retrieved records table.
            const explicitComparisonRequest =
              executionContract.task.primaryTask === "COLLEGE_OR_BRANCH_COMPARISON" ||
              /\b(?:compare|comparison|versus|vs\.?|difference)\b|ஒப்பி|வித்தியாசம்/i.test(rawQuestionForScope);
            const explicitHistoricalProgrammeUpdate =
              executionContract.task.primaryTask === "HISTORICAL_ADMISSION_QUERY" &&
              s.requestedEntities.branchCodes.length > 0 &&
              !explicitComparisonRequest;
            const shouldSummarizeLargeUnscopedHistory =
              explicitComparisonRequest &&
              !m9Handoff?.community &&
              executionContract.discoveryScopeAndFilters.rounds.length === 0 &&
              historical.records.length > 12;
            const historicalYearsAvailable = [...new Set(historical.records.map((o) => o.year))].sort();
            const compactHistorySummary = shouldSummarizeLargeUnscopedHistory
              ? (language === "ta"
                  ? `ஆளுகை செய்யப்பட்ட முந்தைய ஒதுக்கீட்டுப் பதிவுகள்: இந்தத் தேர்வுகளுக்கு ${historicalYearsAvailable.join("–")} ஆண்டுகளில் மொத்தம் ${historical.records.length} சரிபார்க்கப்பட்ட பதிவுகள் உள்ளன. முழு அட்டவணையைப் பார்க்க உங்கள் ஆண்டு, சுற்று அல்லது சமூகப் பிரிவைக் குறிப்பிட்டுக் கேளுங்கள் (கட்-ஆஃப் மற்றும் சமூகப் பிரிவு சேமிக்கப்படாது).`
                  : `Governed historical allotment observations: ${historical.records.length} verified records across ${historicalYearsAvailable.join("–")} are available for these options. Ask with a specific year, round, or community to view the focused historical table (your marks and community are never saved).`)
              : formatGovernedHistoricalReply(historical, historicalQuery);
            const pieces = [
              comparison.reply,
              compactHistorySummary,
            ];
            if (requiredOperations.includes("AFFORDABILITY_GUIDANCE")) {
              pieces.push(buildComparativeAffordabilityReply(
                comparison.updatedContext?.options ?? options,
                language,
              ));
            }
            interpResolvedDirectReply = pieces.filter(Boolean).join("\n\n");
            interpPresentation = explicitHistoricalProgrammeUpdate
              ? buildGovernedHistoricalPresentation(historical, historicalQuery)
              : attachComparisonNarrative(comparison.presentation, interpResolvedDirectReply) ??
                buildGovernedHistoricalPresentation(historical, historicalQuery);
            interpResolvedAsComparison = true;
            interpResolvedAsHistorical = true;
            interpUpdatedComparisonContext = comparison.updatedContext ?? undefined;
            interpUpdatedHistoricalContext = {
              collegeCodes: effectiveInterpretedCollegeCodes,
              ...(programmeCodes.length === 1 ? { branch: programmeCodes[0] } : {}),
              quota: historicalQuery.quota,
              years: historicalQuery.years,
              rounds: historicalQuery.rounds,
            };
            interpSelectedTools.push(
              "execution_contract",
              "governed_historical_retrieval",
              "college_branch_comparison",
              ...(requiredOperations.includes("AFFORDABILITY_GUIDANCE") ? ["comparative_affordability"] : []),
            );
            interpStatusOverride = "DETERMINISTIC";
            activeAnswerPolicy = "GOVERNED_DETERMINISTIC";
            interpExplanationSourceOverride = "DETERMINISTIC";
            interpEvidenceCategoriesOverride = ["VERIFIED", "GENERAL_GUIDANCE", "UNKNOWN"];
            interpTelemetry = { ...interpTelemetry, contribution: "DROVE_GOVERNED_HISTORICAL_RETRIEVAL" };
            contractOperationsExecuted = true;
          }
        }
        const hasActiveBranchComparisonFollowUp =
          contractBranchCodes.length === 0 &&
          s.topicTransition !== "RESET_NEW_TOPIC" &&
          !interpSuppressStaleSearch &&
          (temporaryConversation.m9Search?.comparisonContext?.options?.length ?? 0) >= 2 &&
          (s.contextReference !== "NONE" ||
            effectivePrimaryIntent === "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION" ||
            effectivePrimaryIntent === "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION" ||
            effectivePrimaryIntent === "COLLEGE_OR_BRANCH_COMPARISON");
        const comparisonContextBranchCodes = hasActiveBranchComparisonFollowUp
          ? [...new Set((temporaryConversation.m9Search?.comparisonContext?.options ?? []).map((o) => o.branchCode).filter((b): b is string => Boolean(b)))]
          : [];
        const groundingBranchCodes =
          contractBranchCodes.length > 0
            ? contractBranchCodes
            : comparisonContextBranchCodes;
        if (groundingBranchCodes.length > 0) {
          const extraGrounding = buildM9DirectoryGrounding({
            signal: {
              ...(m9Handoff ?? {
                cutoff: null,
                community: null,
                quota: null,
                subjectMarks: null,
                isRawSubjectMarksQuery: false,
                districts: interpretedDistricts,
                branch: groundingBranchCodes[0] ?? null,
                type: s.publicFilters.institutionType ?? null,
                explicitCollegeCodes: effectiveInterpretedCollegeCodes,
                isCollegeFilterQuery: false,
                isCutoffOrCommunityQuery: false,
                hasAmbiguousCollegeMention: false,
              }),
              branch: groundingBranchCodes[0] ?? null,
              explicitCollegeCodes: effectiveInterpretedCollegeCodes,
            },
            question: minimizedQuestion,
            explicitBranchCodes: groundingBranchCodes,
            preferences: separated.explicitPreferences,
            language,
          });
          if (extraGrounding.branchOverviews.length > 0) {
            const groundingBranchSet = new Set(groundingBranchCodes.map((b) => b.toUpperCase()));
            const scopedOverviews = extraGrounding.branchOverviews.filter((b) =>
              groundingBranchSet.has(b.code.toUpperCase())
            );
            const nextOverviews = scopedOverviews.length > 0 ? scopedOverviews : extraGrounding.branchOverviews;
            Object.assign(llmPayload, { branch_overviews: nextOverviews });
            validationPayload = { ...llmPayload, branch_overviews: nextOverviews };
          }
        }
        if (s.topicTransition === "RESET_NEW_TOPIC") {
          interpSelectedTools.push("context_reset");
          interpUpdatedHistoricalContext = undefined;
          interpUpdatedComparisonContext = undefined;
          temporaryConversation = {
            ...temporaryConversation,
            preferences: {},
            m9Search: {
              ...(activeEligibilityCtx ? { subjectEligibilityContext: activeEligibilityCtx } : {}),
              district: undefined,
              districts: undefined,
              branch: undefined,
              institutionType: undefined,
              lastCollegeCodes: undefined,
              comparisonContext: undefined,
              historicalContext: undefined,
              activeTopic: undefined,
            },
          };
        }
        const priorComparisonCtx = temporaryConversation.m9Search?.comparisonContext;
        const isDistrictOrTypeDiscoverySwitch = Boolean(
          (s.publicFilters.institutionType ||
            (interpretedDistricts.length > 0 &&
              !sameTwoComparisonOptionsFollowUp &&
              !/\b(?:same|these|those|both|all|options?|colleges?)\b|அதே|இரண்டிலும்|அனைத்திலும்/i.test(rawQuestionForScope))) &&
          s.requestedEntities.collegeCodes.length === 0
        );
        const shouldPreserveActiveComparison = Boolean(
          (priorComparisonCtx?.options.length ?? 0) >= 2 &&
          s.topicTransition !== "RESET_NEW_TOPIC" &&
          !isDistrictOrTypeDiscoverySwitch &&
          !isComparativeAffordabilityFollowUp &&
          (effectivePrimaryIntent === "HISTORICAL_ADMISSION_QUERY" ||
            effectivePrimaryIntent === "COLLEGE_OR_BRANCH_COMPARISON")
        );
        let activeComparisonResult: ReturnType<typeof buildCollegeBranchComparison> | null = null;
        const isTopicalComparisonFollowUp = Boolean(
          hasConfiguredExplanationProvider &&
          (activeComparisonContext?.options?.length ?? 0) >= 2 &&
          !/\b(?:202[4-7]|round\s*[123]|\br[123]\b|all\s+rounds?|7\.5\s*%?|quota)\b|சுற்று|ஒதுக்கீடு/i.test(rawQuestionForScope) &&
          /\b(?:suitable|suitability|interest|interested|fee|fees|cost|budget|affordable|hostel|mess|placement|placements|package|salary|campus\s+life|labs?|facilities|career|compare\s+their|what\s+should\s+i\s+compare|how\s+to\s+decide)\b|கட்டண|செலவு|பட்ஜெட்|விடுதி|வேலைவாய்ப்பு|ஆய்வக|பொருத்த|முடிவு\s*எடுக்க|என்னென்ன\s*விஷயங்கள்/i.test(rawQuestionForScope)
        );
        if (shouldPreserveActiveComparison && priorComparisonCtx) {
          const comparisonUpdate = buildCollegeBranchComparison({
            question: String(request.question ?? minimizedQuestion),
            language,
            priorContext: priorComparisonCtx,
            resolvedCollegeCodes: s.requestedEntities.collegeCodes,
            resolvedBranchCodes: contractBranchCodes,
            comparisonContextScope: effectiveScope,
            includeInstitutionalSnapshots: true,
            forceComparison: true,
          });
          if (comparisonUpdate.clarificationRequired) {
            interpSelectedTools.push("college_branch_comparison");
            interpResolvedAsClarification = true;
            interpResolvedDirectReply = comparisonUpdate.reply || (language === "ta"
              ? "இந்தப் பாடப்பிரிவு மாற்றத்தை எந்த ஒப்பீட்டு விருப்பங்களுக்கு பயன்படுத்த வேண்டும் என்பதைத் தெளிவுபடுத்துங்கள்."
              : "Please clarify which comparison option or options should use this programme change.");
            interpTelemetry = { ...interpTelemetry, contribution: "SAFE_COMPARISON_SCOPE_CLARIFICATION" };
          } else if (comparisonUpdate.handled) {
            activeComparisonResult = comparisonUpdate;
            interpUpdatedComparisonContext = comparisonUpdate.updatedContext ?? priorComparisonCtx;
            interpComparisonContextModified = true;
          }
        }
        const comparisonOptions = interpUpdatedComparisonContext?.options ?? [];
        const comparisonBranches = comparisonOptions.map((o) => o.branchCode).filter(Boolean);
        const comparisonHasDivergentBranches =
          comparisonOptions.length >= 2 &&
          comparisonBranches.length >= 2 &&
          new Set(comparisonBranches).size > 1;
        const bioNoMathOrientation =
          isBiologyWithoutMathsQuestion(rawQuestionForScope) &&
          routed.blockedReason !== "PROHIBITED_ACTION"
            ? buildTamilNaduPathwayOrientation({
                question: minimizedQuestion,
                language,
                activeTrack: "tn_awareness",
                learnerStage: "zero_knowledge",
              })
            : null;
        if (contractOperationsExecuted) {
          // The contract already executed every required operation for this turn.
        } else if (interpResolvedAsClarification) {
          // A scope ambiguity from the validated interpretation takes precedence
          // over historical retrieval for this turn.
        } else if (bioNoMathOrientation) {
          interpSelectedTools.push("bio_no_math_eligibility_orientation");
          interpResolvedDirectReply = bioNoMathOrientation.reply;
          interpPresentation = stripTneaFromAwarenessPresentation(bioNoMathOrientation.presentation);
          activeAnswerPolicy = "REVIEWED_EDUCATIONAL";
          interpStatusOverride = "REVIEWED_EDUCATIONAL";
          interpExplanationSourceOverride = "REVIEWED_EDUCATIONAL";
          interpEvidenceCategoriesOverride = ["GENERAL_GUIDANCE", "UNKNOWN"];
          interpSuppressStaleSearch = true;
          temporaryConversation = {
            ...temporaryConversation,
            m9Search: {
              ...temporaryConversation.m9Search,
              subjectEligibilityContext: activeEligibilityCtx ?? "BIO_NO_MATH",
              activeTrack: bioNoMathOrientation.activeTrack,
              comparisonContext: undefined,
              historicalContext: undefined,
            },
          };
        } else if (effectivePrimaryIntent === "PRIVACY_SENSITIVE_REENTRY_REQUIRED") {
          interpSelectedTools.push("privacy_reentry_guard");
          interpResolvedAsClarification = true;
          interpUpdatedHistoricalContext = undefined;
          interpResolvedDirectReply =
            language === "ta"
              ? "தனியுரிமைப் பாதுகாப்புக்காக உங்கள் முந்தைய கட்-ஆஃப் மதிப்பெண்ணும் சமூகப் பிரிவும் (Community) இங்கு சேமிக்கப்படுவதில்லை. முந்தைய ஒதுக்கீட்டுப் பதிவுகளைப் பார்க்க, இந்தக் கேள்வியில் உங்கள் கட்-ஆஃப் மற்றும் சமூகப் பிரிவை மீண்டும் உள்ளிடவும்."
              : "For your privacy, your previous cutoff mark and community are not stored across turns. Please re-enter your cutoff mark and community in this turn to inspect historical allotment observations.";
          interpTelemetry = { ...interpTelemetry, contribution: "ROUTED_PRIVACY_REENTRY_CLARIFICATION" };
        } else if (effectivePrimaryIntent === "AMBIGUOUS_ENTITY_OR_CLARIFICATION") {
          interpSelectedTools.push("governed_entity_resolution");
          interpResolvedAsClarification = true;
          const aliasList = s.requestedEntities.ambiguousCollegeAliases.join(", ");
          interpResolvedDirectReply = aliasList
            ? language === "ta"
              ? `‘${aliasList}’ என்பது ஒன்றுக்கும் மேற்பட்ட கல்லூரிகளைக் குறிக்கலாம். சரியான கல்லூரிப் பெயர் அல்லது TNEA குறியீட்டைக் குறிப்பிடுங்கள்.`
              : `‘${aliasList}’ may refer to more than one college. Please specify the full college name or TNEA code.`
            : language === "ta"
              ? "நீங்கள் கேட்கும் கல்லூரி, பாடப்பிரிவு அல்லது தலைப்பை இன்னும் தெளிவாகக் குறிப்பிடுங்கள்."
              : "Please clarify which college, branch, or counselling topic you would like to explore.";
          interpTelemetry = { ...interpTelemetry, contribution: "ROUTED_ENTITY_CLARIFICATION" };
        } else if ((hasUnresolvedNamedInstitutionReference ||
            (adaptiveDistrictEntityResolution && !explicitDistrictDiscoveryForAdaptive && !s.publicFilters.institutionType) ||
            (Boolean(separated.effectiveRequest?.clarification) && m9Handoff?.districts.length && m9Handoff.explicitCollegeCodes.length === 0 && !s.publicFilters.institutionType)) &&
            effectiveInterpretedCollegeCodes.length === 0 &&
            (effectivePrimaryIntent === "HISTORICAL_ADMISSION_QUERY" ||
             effectivePrimaryIntent === "MISSING_HISTORICAL_RECORD_EXPLANATION" ||
             effectivePrimaryIntent === "SCHOLARSHIP_OR_AFFORDABILITY" ||
             effectivePrimaryIntent === "OUT_OF_SCOPE_OR_BLOCKED" ||
             effectivePrimaryIntent === "COLLEGE_OR_BRANCH_COMPARISON" ||
             resolved.routed.insufficientReason === "UNSUPPORTED_FACT_DOMAIN" ||
             s.clarificationRequirement.needed ||
             s.recommendedResponseMode === "CLARIFICATION_OR_LIMITATION" ||
             s.requestedEntities.ambiguousCollegeAliases.length > 0)) {
          interpSelectedTools.push("governed_entity_resolution");
          interpResolvedAsClarification = true;
          interpResolvedDirectReply = language === "ta"
            ? "இந்தக் கல்லூரியை ஆளுகை செய்யப்பட்ட TNEA குறியீட்டுடன் உறுதிப்படுத்த முடியவில்லை; அதனால் வேறு மாவட்டக் கல்லூரிகளின் வரலாற்றுப் பதிவுகளை இதற்குப் பதிலாகக் காட்டவில்லை. முழுப் பெயர் அல்லது நான்கு இலக்க TNEA குறியீட்டைச் சொல்லுங்கள். தற்போதைய பட்டியல் மற்றும் தகவலுக்கு tneaonline.org-ஐப் பார்க்கவும்; விரும்பினால் பிற ஆளுகை செய்யப்பட்ட கல்லூரிகளை தனியாகத் தேடலாம்."
            : "I could not resolve this institution to a governed TNEA code, so I have not substituted historical rows from other colleges in its district. Please provide its full official name or four-digit TNEA code. Check the current official directory at tneaonline.org; if you want, we can separately explore other governed colleges. ";
          interpTelemetry = { ...interpTelemetry, contribution: "ROUTED_UNRESOLVED_INSTITUTION_CLARIFICATION" };
        } else if (
          (effectivePrimaryIntent === "OUT_OF_SCOPE_OR_BLOCKED" ||
            (routed.blockedReason === "PROHIBITED_ACTION" && !isNaturalAdmissionExplorationWithTarget)) &&
          !isNaturalAdmissionExplorationWithTarget
        ) {
          interpSelectedTools.push("policy_guard");
          const blockReply =
            routed.route === "BLOCKED_REQUEST" && routed.canonicalAnswer
              ? routed.canonicalAnswer
              : language === "ta"
                ? "சேர்க்கை கிடைக்குமா என்பதையோ, 'சிறந்த/பாதுகாப்பான' கல்லூரிப் பட்டியலையோ அல்லது தரவரிசையையோ கணிக்கவோ பரிந்துரைக்கவோ முடியாது. ஆளுகை செய்யப்பட்ட முந்தைய ஒதுக்கீட்டுத் தரவையும் விதிகளையும் கொண்டு ஒப்பிட உதவலாம்."
                : "I cannot predict or guarantee admission chances, recommend safe/best colleges, or rank institutions. I can help you compare governed historical allotment data and official TNEA rules neutrally.";
          interpResolvedDirectReply = blockReply;
          interpStatusOverride = "BLOCKED";
          interpStatusCodeOverride = "blocked";
          interpRouteOverride = "BLOCKED_REQUEST";
          interpExplanationSourceOverride = "NONE";
          activeAnswerPolicy = "GOVERNED_DETERMINISTIC";
          interpEvidenceCategoriesOverride = ["VERIFIED"];
        } else if (!interpResolvedAsClarification && (
          (activeComparisonResult?.handled &&
            (comparisonHasDivergentBranches ||
              contractBranchCodes.length === 0 ||
              effectivePrimaryIntent === "COLLEGE_OR_BRANCH_COMPARISON")) ||
          comparisonHasDivergentBranches ||
          (preserveComparisonFromPlan && comparisonOptions.length === 0 && !isComparativeAffordabilityFollowUp)
        ) && (effectivePrimaryIntent === "HISTORICAL_ADMISSION_QUERY" || effectivePrimaryIntent === "COLLEGE_OR_BRANCH_COMPARISON")) {
          interpSelectedTools.push("college_branch_comparison");
          const activeDistinctBranches = new Set(comparisonOptions.map((o) => o.branchCode).filter(Boolean));
          const cmpHistorical = activeComparisonResult ?? buildCollegeBranchComparison({
            question: String(request.question ?? minimizedQuestion),
            language,
            priorContext: comparisonOptions.length >= 2 ? interpUpdatedComparisonContext : undefined,
            resolvedCollegeCodes:
              comparisonOptions.length >= 2
                ? comparisonOptions.map((o) => o.collegeCode).filter((c): c is string => Boolean(c))
                : effectiveInterpretedCollegeCodes,
            resolvedBranchCodes:
              activeDistinctBranches.size > 1 && effectiveScope !== "ALL_ACTIVE_OPTIONS"
                ? []
                : contractBranchCodes,
            comparisonContextScope: effectiveScope,
            includeInstitutionalSnapshots: true,
            forceComparison: preserveComparisonFromPlan || effectivePrimaryIntent === "COLLEGE_OR_BRANCH_COMPARISON",
          });
          if (cmpHistorical.handled) {
            interpPresentation = cmpHistorical.presentation;
            interpResolvedAsComparison = true;
            interpRecoveredComparisonResult = {
              reply: cmpHistorical.reply,
              presentation: cmpHistorical.presentation,
              actions: cmpHistorical.actions ?? [],
              options: cmpHistorical.updatedContext?.options ?? comparisonOptions,
              updatedContext: cmpHistorical.updatedContext ?? undefined,
            };
            interpUpdatedComparisonContext = cmpHistorical.updatedContext ?? interpUpdatedComparisonContext;
            interpUpdatedHistoricalContext = undefined;
            interpComparisonActions = cmpHistorical.actions ?? [];
            if (isTopicalComparisonFollowUp) {
              interpSelectedTools.push("grounded_llm_explanation");
              const comparedDirMatches = [
                ...new Set(
                  (cmpHistorical.updatedContext?.options ?? comparisonOptions)
                    .map((o) => o.collegeCode)
                    .filter((c): c is string => Boolean(c))
                ),
              ]
                .map((code) => {
                  const meta = COHORT_300_METADATA[code];
                  if (!meta) return null;
                  const branches = HISTORICAL_OBSERVATIONS.getAllGovernedOfferings("ALL")
                    .filter((o) => o.collegeCode === meta.code && !HISTORICAL_OBSERVATIONS.isOfferingHeld(o.collegeCode, o.programmeCode))
                    .map((o) => o.programmeCode);
                  return {
                    college_code: meta.code,
                    college_name: meta.name,
                    district: meta.district,
                    institution_type: meta.type,
                    matching_branches: branches,
                  };
                })
                .filter((d): d is NonNullable<typeof d> => Boolean(d));
              const cmpGroundingItem: GovernedRetrievalGroundingItem = {
                knowledgeId: "GOVERNED_COMPARISON_SNAPSHOT",
                factFamily: "INSTITUTIONAL_COMPARISON",
                content: cmpHistorical.reply,
                sourceType: "OFFICIAL_TNEA_BROCHURE",
                sourceId: "GOVERNED_COMPARISON",
                effectiveYear: 2026,
                yearClassification: "YEAR_SCOPED",
                entityScope: "GLOBAL",
                entityId: "comparison_snapshot",
                governanceState: "APPROVED",
                officialOrExplanatory: "OFFICIAL",
                provenance: {
                  sourceName: "Governed TNEA 2026 Directory, Institutional Profiles & Historical Observations",
                  sourceReference: "Verified governed comparison snapshot",
                  publisher: "DoTE / Approved Institutional Sources",
                  publicationDate: "2026",
                  pageOrSection: null,
                },
                retrievalReason: "TOPICAL_COMPARISON_FOLLOWUP_SYNTHESIS",
              };
              const budgetK =
                /\b(?:budget|fee|fees|cost|scholarship|affordable)\b|பட்ஜெட்|கட்டண|செலவு|உதவித்தொகை/i.test(rawQuestionForScope)
                  ? getApprovedKnowledgeItemsForActiveTopic("scholarships").slice(0, 3).map((item) => ({
                      knowledgeId: item.knowledgeId,
                      factFamily: item.factFamily,
                      content: item.content,
                      sourceType: item.provenance.sourceType,
                      sourceId: item.provenance.sourceId,
                      effectiveYear: item.effectiveYear,
                      yearClassification: item.yearClassification,
                      entityScope: item.entityScope,
                      entityId: item.entityId,
                      governanceState: "APPROVED" as const,
                      officialOrExplanatory: item.provenance.officialOrExplanatory,
                      provenance: {
                        sourceName: item.provenance.sourceName,
                        sourceReference: item.provenance.sourceReference,
                        publisher: item.provenance.publisher,
                        publicationDate: item.provenance.publicationDate,
                        pageOrSection: item.provenance.pageOrSection ?? null,
                      },
                      retrievalReason: "COMPARISON_BUDGET_SCHEME_GROUNDING",
                    }))
                  : [];
              const mergedK = [...(llmPayload.retrieved_knowledge ?? []), cmpGroundingItem, ...budgetK];
              const existingDirMap = new Map((llmPayload.directory_matches ?? []).map((d) => [d.college_code, d] as const));
              for (const dm of comparedDirMatches) {
                if (!existingDirMap.has(dm.college_code)) existingDirMap.set(dm.college_code, dm);
              }
              const mergedDirs = [...existingDirMap.values()];
              Object.assign(llmPayload, {
                retrieved_knowledge: mergedK,
                adaptive_request_interpretation: s,
                ...(mergedDirs.length > 0 ? { directory_matches: mergedDirs } : {}),
              });
              validationPayload = {
                ...llmPayload,
                retrieved_knowledge: mergedK,
                ...(mergedDirs.length > 0 ? { directory_matches: mergedDirs } : {}),
              };
              activeAnswerPolicy = "LLM_GROUNDED_EXPLANATION";
              selectedKnowledgeAnswer = false;
              if (options.explanationProvider) activeProvider = options.explanationProvider;
              else if (options.provider) activeProvider = new MockMentorExplanationProvider(options.provider);
              else if (useExternalProvider) activeProvider = createAuthorizedGeminiProvider(env, options.geminiProvider);
            } else {
              interpResolvedDirectReply = cmpHistorical.reply;
              const isPureBranchCmp =
                cmpHistorical.kind === "C02_DIFFERENT_BRANCHES" &&
                !(cmpHistorical.updatedContext?.options.some((o) => Boolean(o.collegeCode)));
              interpStatusOverride = isPureBranchCmp ? "REVIEWED_EDUCATIONAL" : "DETERMINISTIC";
              activeAnswerPolicy = isPureBranchCmp ? "REVIEWED_EDUCATIONAL" : "GOVERNED_DETERMINISTIC";
              interpExplanationSourceOverride = isPureBranchCmp ? "REVIEWED_EDUCATIONAL" : "DETERMINISTIC";
              interpEvidenceCategoriesOverride = cmpHistorical.evidenceCategories ?? ["VERIFIED", "GENERAL_GUIDANCE", "UNKNOWN"];
              interpTelemetry = { ...interpTelemetry, contribution: "DROVE_GOVERNED_COMPARISON" };
            }
          }
        } else if (!interpResolvedAsClarification && (
          effectivePrimaryIntent === "HISTORICAL_ADMISSION_QUERY" ||
          effectivePrimaryIntent === "MISSING_HISTORICAL_RECORD_EXPLANATION" ||
          isNaturalAdmissionExplorationWithTarget
        )) {
          const effDistricts = interpretedDistricts.length > 0
            ? interpretedDistricts
            : interpUpdatedHistoricalContext?.districts && interpUpdatedHistoricalContext.districts.length > 0
              ? [...interpUpdatedHistoricalContext.districts]
              : interpUpdatedHistoricalContext?.district
                ? [interpUpdatedHistoricalContext.district]
                : priorDistricts.length > 0
                  ? priorDistricts
                  : (m9Handoff?.districts ?? []);
          const effDistrict = effDistricts.length === 1 ? effDistricts[0] : undefined;
          const effInstType = s.publicFilters.institutionType ?? interpUpdatedHistoricalContext?.institutionType ?? priorPublicContext?.institutionType;
          const explicitInstTypesInTurn = extractExplicitInstitutionTypes(rawQuestionForScope);
          const effInstTypes = [
            ...new Set([
              ...explicitInstTypesInTurn,
              ...(s.publicFilters.institutionTypes ?? []),
              ...(explicitInstTypesInTurn.length === 0 && !(s.publicFilters.institutionTypes?.length)
                ? [
                    ...(interpUpdatedHistoricalContext?.institutionTypes ?? []),
                    ...(priorPublicContext?.institutionTypes ?? []),
                    ...(effInstType ? [effInstType] : []),
                  ]
                : []),
            ]),
          ];
          const fallbackComparisonBranches = [...new Set(comparisonOptions.map((o) => o.branchCode).filter((b): b is string => Boolean(b)))];
          const fallbackComparisonColleges = [...new Set(comparisonOptions.map((o) => o.collegeCode).filter((c): c is string => Boolean(c)))];
          const effBranch = contractBranchCodes[0] ?? interpUpdatedHistoricalContext?.branch ?? fallbackComparisonBranches[0];
          const targetCollegesFromInterpOrCmp =
            effectiveInterpretedCollegeCodes.length > 0
              ? effectiveInterpretedCollegeCodes
              : fallbackComparisonColleges.length > 0 ? fallbackComparisonColleges
                : priorPublicContext?.activeEntities ?? [];
          const hasHistoricalTarget = Boolean(
            effBranch ||
            targetCollegesFromInterpOrCmp.length > 0 ||
            effDistricts.length > 0 ||
            effInstType ||
            effInstTypes.length > 0
          );
          if (effectivePrimaryIntent === "MISSING_HISTORICAL_RECORD_EXPLANATION" && !effBranch && targetCollegesFromInterpOrCmp.length === 0) {
            interpSelectedTools.push("governed_historical_meaning");
            const missingReply = tryHandlePracticalCounselling(rawQuestionForScope, language, interpUpdatedHistoricalContext, temporaryConversation.m9Search?.activeTopic);
            interpResolvedDirectReply = missingReply?.handled
              ? missingReply.reply
              : buildM10GuidanceReply("HISTORICAL_MEANING", language, undefined, rawQuestionForScope);
            interpStatusOverride = "DETERMINISTIC";
            activeAnswerPolicy = "GOVERNED_DETERMINISTIC";
            interpEvidenceCategoriesOverride = ["VERIFIED", "UNKNOWN"];
          } else if (m9Handoff?.isCutoffOrCommunityQuery && m9Handoff.cutoff !== null && effectiveInterpretedCollegeCodes.length === 0 && contractBranchCodes.length === 0) {
            interpSelectedTools.push("governed_cutoff_handoff", "governed_historical_retrieval");
            let governedHistCtx: MentorHistoricalContext | undefined;
            let handoffProgs: readonly string[] = [];
            const handoffReply = buildM9CutoffHandoffReply(m9Handoff, language, rawQuestionForScope, (scope, extra) => {
              governedHistCtx = scope;
              if (extra?.programmeCodes?.length) handoffProgs = extra.programmeCodes;
            });
            interpResolvedDirectReply = handoffReply;
            const presColleges = governedHistCtx?.collegeCodes?.length ? governedHistCtx.collegeCodes : [];
            const presProgs = handoffProgs.length > 0 ? [...handoffProgs] : governedHistCtx?.branch ? [governedHistCtx.branch] : [];
            if (presColleges.length && presProgs.length) {
              const qObj: GovernedHistoricalQuery = {
                collegeCodes: presColleges, programmeCodes: presProgs,
                years: governedHistCtx?.years ?? [], unsupportedYears: [],
                rounds: governedHistCtx?.rounds === "ALL" || !governedHistCtx?.rounds ? "ALL" : governedHistCtx.rounds.filter((r): r is "ROUND_1" | "ROUND_2" | "ROUND_3" => r === "ROUND_1" || r === "ROUND_2" || r === "ROUND_3"),
                quota: governedHistCtx?.quota ?? "GENERAL_ACADEMIC", communities: m9Handoff.community ? [m9Handoff.community] : [],
                communityExplicit: Boolean(m9Handoff.community), language,
              };
              interpPresentation = buildGovernedHistoricalPresentation(retrieveGovernedHistoricalRecords(qObj, HISTORICAL_OBSERVATIONS), qObj);
            }
            if (governedHistCtx) {
              interpUpdatedHistoricalContext = governedHistCtx;
              interpResolvedAsHistorical = true;
            }
            interpSessionTurnText = "[cutoff-comparison-handoff]";
            interpSessionReplyText = "";
            interpTelemetry = { ...interpTelemetry, contribution: "DROVE_GOVERNED_CUTOFF_HANDOFF" };
          } else if (hasHistoricalTarget && (effBranch || targetCollegesFromInterpOrCmp.length > 0)) {
            interpSelectedTools.push("governed_historical_retrieval");
            const effQuota = executionContract
              ? executionContract.discoveryScopeAndFilters.quota
              : ((s.publicFilters.quota ?? interpUpdatedHistoricalContext?.quota ?? priorPublicContext?.quota ?? "GENERAL_ACADEMIC") as "GENERAL_ACADEMIC" | "GOVT_SCHOOL_7_5");
            const availableYears = HISTORICAL_OBSERVATIONS.getAvailableYears();
            const latestYear = availableYears.length > 0 ? Math.max(...availableYears) : 2025;
            const asksPreviousYear = /\b(?:previous[- ]?year|last[- ]?year|latest)\b|கடந்த\s*ஆண்டு|முந்தைய\s*ஆண்டு/i.test(rawQuestionForScope);
            const effYears = executionContract
              ? [...executionContract.discoveryScopeAndFilters.years]
              : s.publicFilters.years && s.publicFilters.years.length > 0
                ? [...s.publicFilters.years]
                : asksPreviousYear
                  ? [latestYear]
                  : interpUpdatedHistoricalContext?.years && interpUpdatedHistoricalContext.years.length > 0
                    ? [...interpUpdatedHistoricalContext.years]
                    : priorPublicContext?.years?.length
                      ? [...priorPublicContext.years]
                      : !effBranch && targetCollegesFromInterpOrCmp.length > 0
                        ? [latestYear]
                        : availableYears;
            const rawRounds = s.publicFilters.rounds ?? interpUpdatedHistoricalContext?.rounds ?? priorPublicContext?.rounds ?? ("ALL" as const);
            const effRounds: "ALL" | ("ROUND_1" | "ROUND_2" | "ROUND_3")[] = executionContract
              ? (executionContract.discoveryScopeAndFilters.rounds === "ALL" ? "ALL" : [...executionContract.discoveryScopeAndFilters.rounds])
              : rawRounds === "ALL"
                ? "ALL"
                : rawRounds.filter(
                    (r): r is "ROUND_1" | "ROUND_2" | "ROUND_3" =>
                      r === "ROUND_1" || r === "ROUND_2" || r === "ROUND_3"
                  );
            const rawMatchingColleges =
              targetCollegesFromInterpOrCmp.length > 0
                ? (effInstTypes.length > 0 && (executionContract?.entities.explicitTurnColleges.length ?? 0) === 0
                    ? targetCollegesFromInterpOrCmp.filter((code) =>
                        institutionMatchesTypes(COHORT_300_METADATA[code]?.type, effInstTypes)
                      )
                    : [...targetCollegesFromInterpOrCmp])
                : Object.entries(COHORT_300_METADATA)
                    .filter(([, m]) => {
                      if (
                        effDistricts.length > 0 &&
                        !effDistricts.some((d) => m.district.toLowerCase() === d.toLowerCase())
                      ) {
                        return false;
                      }
                      return institutionMatchesTypes(m.type, effInstTypes);
                    })
                    .map(([code]) => code);
            const matchingColleges = rawMatchingColleges;
            const effColleges = [...matchingColleges];
            const effProgrammes = contractBranchCodes.length > 0
              ? contractBranchCodes
              : effBranch
                ? [effBranch]
              : [
                  ...new Set(
                    HISTORICAL_OBSERVATIONS.getAllGovernedOfferings("ALL")
                      .filter((o) => effColleges.includes(o.collegeCode) && !HISTORICAL_OBSERVATIONS.isOfferingHeld(o.collegeCode, o.programmeCode))
                      .map((o) => o.programmeCode)
                  ),
                ];
            const requestCommunity = m9Handoff?.community ?? null;
            const requestCutoff = m9Handoff?.cutoff ?? null;
            const govQuery = {
              collegeCodes: effColleges,
              programmeCodes: effProgrammes,
              years: effYears,
              unsupportedYears: s.publicFilters.unsupportedYears ?? [],
              rounds: effRounds,
              quota: effQuota,
              communities: requestCommunity ? [requestCommunity] : [],
              communityExplicit: Boolean(requestCommunity),
              language,
            };
            const govResult = retrieveGovernedHistoricalRecords(govQuery, HISTORICAL_OBSERVATIONS);
            interpGroundedNumbers = [...govResult.exactGroundedNumbers];
            const districtLabel = effDistricts.length >= 2 ? ` (${effDistricts.join(", ")})` : "";
            const instTypeLabel = effInstTypes.length > 0 ? ` [${effInstTypes.join(" + ")}]` : "";
            const nonGuaranteePrefix = isNaturalAdmissionExplorationWithTarget
              ? (language === "ta"
                  ? "முக்கியக் குறிப்பு: கடந்த ஆண்டு தற்காலிக ஒதுக்கீட்டுத் தரவை வைத்து இந்த ஆண்டு சேர்க்கை உறுதியாகக் கிடைக்கும் என்றோ கிடைக்காது என்றோ கணிக்கவோ உத்தரவாதம் அளிக்கவோ முடியாது. இருப்பினும், உங்கள் முடிவுக்கு உதவ ஆளுகை செய்யப்பட்ட கடந்த ஆண்டு ஒதுக்கீட்டுப் பதிவுகளைக் கீழே காட்டுகிறேன்.\n\n"
                  : "Important boundary: I cannot predict or guarantee whether you will get admission this year because TNEA cutoffs shift every cycle. However, I can show the governed historical provisional allotment observations below to help you explore realistically.\n\n")
              : "";
            let localCutoffComparisonNote = "";
            const numericCutoff = requestCutoff !== null ? Number(requestCutoff) : null;
            if (numericCutoff !== null && Number.isFinite(numericCutoff) && govResult.records.length > 0) {
              const byProg = new Map<string, { label: string; minMark: number; year: number }>();
              for (const rec of govResult.records) {
                const key = `${rec.collegeCode}~${rec.programmeCode}`;
                const prev = byProg.get(key);
                if (!prev || rec.derivedMinimumMark < prev.minMark) {
                  byProg.set(key, {
                    label: `${rec.programmeName} (${rec.programmeCode})`,
                    minMark: rec.derivedMinimumMark,
                    year: rec.year,
                  });
                }
              }
              const atOrBelow = [...byProg.values()].filter((p) => p.minMark <= numericCutoff).sort((a, b) => b.minMark - a.minMark);
              const above = [...byProg.values()].filter((p) => p.minMark > numericCutoff).sort((a, b) => a.minMark - b.minMark);
              localCutoffComparisonNote = language === "ta"
                ? `தனிப்பட்ட ஒப்பீட்டுக் குறிப்பு (இந்த முறை மட்டும்; சேமிக்கப்படாது): நீங்கள் குறிப்பிட்ட ${numericCutoff} மதிப்பெண்ணுக்குக் கீழே அல்லது சமமாகக் குறைந்தபட்சம் காணப்பட்ட பிரிவுகள்: ${atOrBelow.length} (${atOrBelow.slice(0, 6).map((p) => `${p.label}: ${p.minMark}`).join(", ") || "எதுவுமில்லை"}). அதைவிட அதிகமாகக் காணப்பட்ட பிரிவுகள்: ${above.length}. இது சேர்க்கை உத்தரவாதமோ 'safe/target' வகைப்பாடோ அல்ல.`
                : `Private comparison note (this turn only; never saved): Among these governed observations, ${atOrBelow.length} branch(es) had an observed provisional minimum at or below ${numericCutoff} (${atOrBelow.slice(0, 6).map((p) => `${p.label}: ${p.minMark}`).join(", ") || "none"}), and ${above.length} branch(es) were above ${numericCutoff}. This is purely historical arithmetic — never a guarantee or safe/target label.`;
            }
            const resultScopeNote = [
              localCutoffComparisonNote,
              numericCutoff !== null && Number.isFinite(numericCutoff)
                ? (language === "ta"
                    ? `நீங்கள் உள்ளிட்ட ${numericCutoff} cutoff மதிப்பெண் இந்த முறை உள்ளூர் ஒப்பீட்டிற்கு மட்டும் பயன்படுத்தப்பட்டது; சேமிக்கப்படவில்லை.`
                    : `${numericCutoff} cutoff entered for this lookup was used locally only and was not saved.`)
                : "",
              matchingColleges.length > 0
                ? (language === "ta"
                    ? `பொருந்திய ஆளுகைக் கல்லூரிகள்${districtLabel}${instTypeLabel}: ${matchingColleges.length}.`
                    : `Matching governed colleges${districtLabel}${instTypeLabel}: ${matchingColleges.length}.`)
                : "",
              requestCommunity
                ? (language === "ta"
                    ? `நீங்கள் உள்ளிட்ட ${requestCommunity} community filter இந்த முறை உள்ளூர் தேடலுக்கு மட்டும் பயன்படுத்தப்பட்டது; உரையாடல் நிலையில் சேமிக்கப்படவில்லை.`
                    : `${requestCommunity} community filter entered for this lookup was used locally only and was not saved in conversation state.`)
                : (language === "ta" ? "Community அடிப்படையிலான வடிகட்டல் பயன்படுத்தப்படவில்லை." : "No community-specific filter was applied."),
            ].filter(Boolean).join(" ");
            interpResolvedDirectReply = nonGuaranteePrefix + formatGovernedHistoricalReply(govResult, govQuery) + "\n\n" + resultScopeNote;
            interpPresentation = buildGovernedHistoricalPresentation(govResult, govQuery);
            interpResolvedAsHistorical = true;
            interpUpdatedHistoricalContext = {
              ...(effColleges.length > 0 ? { collegeCodes: effColleges } : {}),
              isDistrictDiscoveryScope: targetCollegesFromInterpOrCmp.length === 0 && effDistricts.length > 0,
              ...(effDistrict ? { district: effDistrict } : {}),
              ...(effDistricts.length > 0 ? { districts: effDistricts } : {}),
              ...(effInstTypes.length === 1 ? { institutionType: effInstTypes[0] } : effInstType ? { institutionType: effInstType } : {}),
              ...(effInstTypes.length > 0 ? { institutionTypes: effInstTypes } : {}),
              ...(effBranch ? { branch: effBranch } : {}),
              ...(effProgrammes.length > 0 ? { branchCodes: effProgrammes } : {}),
              quota: effQuota,
              years: effYears,
              rounds: effRounds === "ALL" ? "ALL" : [...effRounds],
            };
            const safeTurnQuestion = scrubSensitiveInputsForLlm(minimizedQuestion).scrubbedText;
            const safeTurnReply = language === "ta"
              ? "வரலாற்று ஒதுக்கீட்டு பதிவுகள் காட்டப்பட்டன. இந்தத் தேடலில் பயன்படுத்திய cutoff/community உள்ளீடுகள் உரையாடல் நிலையில் சேமிக்கப்படவில்லை."
              : "Historical allotment observations were shown. Cutoff and community inputs used for this lookup were not saved in conversation state.";
            interpSessionTurnText = safeTurnQuestion;
            interpSessionReplyText = safeTurnReply;
            interpTelemetry = { ...interpTelemetry, contribution: "DROVE_GOVERNED_HISTORICAL_RETRIEVAL" };
          } else if (m9Handoff?.isCutoffOrCommunityQuery) {
            interpSelectedTools.push("governed_cutoff_handoff");
            let governedHistCtx: MentorHistoricalContext | undefined;
            const handoffReply = buildM9CutoffHandoffReply(m9Handoff, language, rawQuestionForScope, (scope) => {
              governedHistCtx = scope;
            });
            interpResolvedDirectReply = handoffReply;
            if (governedHistCtx) {
              interpUpdatedHistoricalContext = governedHistCtx;
              interpResolvedAsHistorical = true;
            }
            interpTelemetry = { ...interpTelemetry, contribution: "DROVE_GOVERNED_CUTOFF_HANDOFF" };
          }
        } else if (effectivePrimaryIntent === "COLLEGE_OR_BRANCH_COMPARISON") {
          const trackBComparisonInCompareIntent =
            (lockedToNonEngineeringTrack || s.activeTrack === "tn_awareness" || interpTrackBCrossStream) &&
            effectiveInterpretedCollegeCodes.length === 0
              ? composeTrackBGuidance({
                  question: rawQuestionForScope,
                  language,
                  subjectEligibilityContext: activeEligibilityCtx,
                  resolvedPathwayIds: executionContract?.requestedTopicsAndPathways.trackBPathwayIds,
                })
              : null;
          if (trackBComparisonInCompareIntent?.handled) {
            interpSelectedTools.push("track_b_pathway_comparison");
            interpResolvedDirectReply = trackBComparisonInCompareIntent.reply;
            interpPresentation = trackBComparisonInCompareIntent.presentation;
            interpComparisonActions = trackBComparisonInCompareIntent.actions;
            interpSuppressStaleSearch = true;
            interpStatusOverride = "REVIEWED_EDUCATIONAL";
            activeAnswerPolicy = "REVIEWED_EDUCATIONAL";
            interpExplanationSourceOverride = "REVIEWED_EDUCATIONAL";
            interpRouteOverride = "DETERMINISTIC";
            interpEvidenceCategoriesOverride = trackBComparisonInCompareIntent.evidenceCategories;
            temporaryConversation = {
              ...temporaryConversation,
              m9Search: {
                activeTrack: "tn_awareness",
                ...(activeEligibilityCtx ? { subjectEligibilityContext: activeEligibilityCtx } : {}),
                ...(executionContract?.requestedTopicsAndPathways.trackBPathwayIds.length
                  ? { trackBPathways: executionContract.requestedTopicsAndPathways.trackBPathwayIds }
                  : {}),
                district: undefined,
                districts: undefined,
                branch: undefined,
                institutionType: undefined,
                lastCollegeCodes: undefined,
                comparisonContext: undefined,
                historicalContext: undefined,
              },
            };
          } else {
          const hasCompoundBranchAndCollege =
            hasConfiguredExplanationProvider &&
            effectiveInterpretedCollegeCodes.length === 1 &&
            (s.secondaryIntents.includes("OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION") ||
              s.requiredEvidenceTypes.includes("BRANCH_CAREER_PROFILE") ||
              (asksForBranchLearningOrCurriculum(rawQuestionForScope) && /\b(?:offer|list|have|available|உள்ளதா|இருக்கிறதா)\b/i.test(rawQuestionForScope))) &&
            !/(?:self[\s-]*supporting|\(ss\)|regular|versus|\bvs\.?\b|compare|ஒப்பி)/i.test(rawQuestionForScope);
          if (hasCompoundBranchAndCollege) {
            interpSelectedTools.push("governed_directory_and_branch", "branch_career_profile", "grounded_llm_explanation");
            activeAnswerPolicy = "LLM_GROUNDED_EXPLANATION";
            selectedKnowledgeAnswer = false;
            Object.assign(llmPayload, { adaptive_request_interpretation: s });
            if (options.explanationProvider) activeProvider = options.explanationProvider;
            else if (options.provider) activeProvider = new MockMentorExplanationProvider(options.provider);
            else if (useExternalProvider) activeProvider = createAuthorizedGeminiProvider(env, options.geminiProvider);
          } else {
          interpSelectedTools.push("college_branch_comparison");
          const cmpFromInterp = buildCollegeBranchComparison({
            question: isComparativeAffordabilityFollowUp ? "fee difference between them" : String(request.question ?? minimizedQuestion),
            language,
            priorContext: temporaryConversation.m9Search?.comparisonContext,
            resolvedCollegeCodes: isComparativeAffordabilityFollowUp && activeComparisonContext
              ? activeComparisonContext.options.flatMap((o) => o.collegeCode ? [o.collegeCode] : [])
              : effectiveInterpretedCollegeCodes,
            resolvedBranchCodes: isComparativeAffordabilityFollowUp && activeComparisonContext
              ? activeComparisonContext.options.flatMap((o) => o.branchCode ? [o.branchCode] : [])
              : contractBranchCodes,
            comparisonContextScope: effectiveScope,
            includeInstitutionalSnapshots: true,
            forceComparison: true,
          });
          if (cmpFromInterp.handled) {
            const compareCosts = isComparativeAffordabilityFollowUp ||
              (refersToPriorColleges && /\b(?:budget|fees?|costs?|affordability)\b|பட்ஜெட்|செலவு|கட்டண/i.test(rawQuestionForScope));
            const cmpReply = compareCosts && !cmpFromInterp.clarificationRequired
              ? buildComparativeAffordabilityReply(cmpFromInterp.updatedContext?.options ?? activeComparisonContext?.options ?? [], language)
              : cmpFromInterp.reply;
            interpResolvedDirectReply = cmpReply;
            interpPresentation = compareCosts
              ? buildAffordabilityPresentation(cmpFromInterp.presentation, language)
              : cmpFromInterp.presentation;
            interpResolvedAsComparison = true;
            interpResolvedAsClarification = Boolean(cmpFromInterp.clarificationRequired);
            const isPureBranchCmp =
              cmpFromInterp.kind === "C02_DIFFERENT_BRANCHES" &&
              !(cmpFromInterp.updatedContext?.options.some((o) => Boolean(o.collegeCode)));
            interpStatusOverride = cmpFromInterp.clarificationRequired
              ? "CLARIFICATION_REQUIRED"
              : isPureBranchCmp ? "REVIEWED_EDUCATIONAL" : "DETERMINISTIC";
            activeAnswerPolicy = cmpFromInterp.clarificationRequired
              ? "CLARIFICATION"
              : isPureBranchCmp ? "REVIEWED_EDUCATIONAL" : "GOVERNED_DETERMINISTIC";
            interpExplanationSourceOverride = isPureBranchCmp ? "REVIEWED_EDUCATIONAL" : "DETERMINISTIC";
            interpEvidenceCategoriesOverride = cmpFromInterp.evidenceCategories ?? ["VERIFIED", "GENERAL_GUIDANCE", "UNKNOWN"];
            interpUpdatedComparisonContext = cmpFromInterp.updatedContext ?? undefined;
            interpComparisonActions = cmpFromInterp.actions ?? [];
            interpTelemetry = { ...interpTelemetry, contribution: "DROVE_GOVERNED_COMPARISON" };
          } else {
            // Single-college practical facts + compound branch learning: if provider configured, synthesize cleanly
            if (hasConfiguredExplanationProvider && (s.secondaryIntents.length > 0 || asksForBranchLearningOrCurriculum(rawQuestionForScope) || /career|jobs?|scope|future|வேலை|தொழில்/i.test(rawQuestionForScope))) {
              interpSelectedTools.push("governed_directory_and_branch", "grounded_llm_explanation");
              activeAnswerPolicy = "LLM_GROUNDED_EXPLANATION";
              selectedKnowledgeAnswer = false;
              Object.assign(llmPayload, { adaptive_request_interpretation: s });
              if (options.explanationProvider) activeProvider = options.explanationProvider;
              else if (options.provider) activeProvider = new MockMentorExplanationProvider(options.provider);
              else if (useExternalProvider) activeProvider = createAuthorizedGeminiProvider(env, options.geminiProvider);
            } else {
              const singlePractical = buildM9PracticalGuidance({
                question: rawQuestionForScope,
                language,
                colleges: (llmPayload.directory_matches ?? []).filter((c) => effectiveInterpretedCollegeCodes.includes(c.college_code)),
                branchOverviews: llmPayload.branch_overviews ?? [],
                requestedBranchCodes: contractBranchCodes,
                hasUnresolvedCollegeReference: hasUnresolvedNamedInstitutionReference,
                asksForOutcomes: /placement|placed|salary|package|recruiters?|internships?|labs?|laborator|projects?|career|jobs?|வேலைவாய்ப்பு|சம்பளம்|பயிற்சி|இன்டர்ன்|ஆய்வகம்|திட்டப்பணி/i.test(rawQuestionForScope),
              });
              if (singlePractical) {
                interpSelectedTools.push("college_practical_facts_guard");
                interpResolvedDirectReply = singlePractical.reply;
                interpStatusOverride = "DETERMINISTIC";
                activeAnswerPolicy = "UNKNOWN_VERIFICATION_REQUIRED";
                interpExplanationSourceOverride = "DETERMINISTIC";
                interpEvidenceCategoriesOverride = singlePractical.evidenceCategories;
              }
            }
          }
          }
          }
        } else if (effectivePrimaryIntent === "OFFICIAL_PROCEDURE_OR_ELIGIBILITY" || effectivePrimaryIntent === "SCHOLARSHIP_OR_AFFORDABILITY") {
          const contractCostComparison = executionContract.task.activeTrack === "tnea" &&
            requiredOperations.includes("AFFORDABILITY_GUIDANCE") &&
            requiredOperations.includes("COLLEGE_PROGRAMME_COMPARISON") &&
            effectiveInterpretedCollegeCodes.length >= 2;
          const budgetBreakdown = buildStudentBudgetBreakdown({
            question: rawQuestionForScope,
            language,
            collegeCodes: effectiveInterpretedCollegeCodes,
            priorComparisonOptions: activeComparisonContext?.options ?? temporaryConversation.m9Search?.comparisonContext?.options,
          });
          const trackBPolicyOrAffordability =
            !budgetBreakdown && (lockedToNonEngineeringTrack || s.activeTrack === "tn_awareness" || interpTrackBCrossStream)
              ? composeTrackBGuidance({
                  question: rawQuestionForScope,
                  language,
                  subjectEligibilityContext: activeEligibilityCtx,
                  resolvedPathwayIds: executionContract?.requestedTopicsAndPathways.trackBPathwayIds,
                })
              : null;
          if (budgetBreakdown?.handled) {
            interpSelectedTools.push("deterministic_budget_breakdown");
            interpResolvedDirectReply = budgetBreakdown.reply;
            interpPresentation = budgetBreakdown.presentation;
            interpComparisonActions = budgetBreakdown.actions;
            interpStatusOverride = "DETERMINISTIC";
            activeAnswerPolicy = "GOVERNED_DETERMINISTIC";
            interpExplanationSourceOverride = "DETERMINISTIC";
            interpRouteOverride = "DETERMINISTIC";
            interpEvidenceCategoriesOverride = budgetBreakdown.evidenceCategories;
            interpSessionTurnText = scrubSensitiveInputsForLlm(minimizedQuestion).scrubbedText;
            interpTelemetry = { ...interpTelemetry, contribution: "DROVE_GOVERNED_BUDGET_BREAKDOWN" };
          } else if (trackBPolicyOrAffordability?.handled) {
            interpSelectedTools.push("track_b_pathway_comparison");
            interpResolvedDirectReply = trackBPolicyOrAffordability.reply;
            interpPresentation = trackBPolicyOrAffordability.presentation;
            interpComparisonActions = trackBPolicyOrAffordability.actions;
            interpSuppressStaleSearch = true;
            interpStatusOverride = "REVIEWED_EDUCATIONAL";
            activeAnswerPolicy = "REVIEWED_EDUCATIONAL";
            interpExplanationSourceOverride = "REVIEWED_EDUCATIONAL";
            interpRouteOverride = "DETERMINISTIC";
            interpEvidenceCategoriesOverride = trackBPolicyOrAffordability.evidenceCategories;
            temporaryConversation = {
              ...temporaryConversation,
              m9Search: {
                activeTrack: "tn_awareness",
                ...(activeEligibilityCtx ? { subjectEligibilityContext: activeEligibilityCtx } : {}),
                ...(executionContract?.requestedTopicsAndPathways.trackBPathwayIds.length
                  ? { trackBPathways: executionContract.requestedTopicsAndPathways.trackBPathwayIds }
                  : {}),
                district: undefined,
                districts: undefined,
                branch: undefined,
                institutionType: undefined,
                lastCollegeCodes: undefined,
                comparisonContext: undefined,
                historicalContext: undefined,
              },
            };
          } else if (contractCostComparison || (isComparativeAffordabilityFollowUp && (activeComparisonContext?.options.length ?? 0) >= 2)) {
            interpSelectedTools.push("comparative_affordability");
            const costOptions: readonly MentorComparisonOptionState[] = contractCostComparison
              ? effectiveInterpretedCollegeCodes.map((collegeCode) =>
                  activeComparisonContext?.options.find((option) => option.collegeCode === collegeCode) ?? { collegeCode })
              : activeComparisonContext!.options;
            const cmpAff = buildCollegeBranchComparison({
              question: "fee difference between them",
              language,
              priorContext: activeComparisonContext,
              resolvedCollegeCodes: costOptions.flatMap((o) => o.collegeCode ? [o.collegeCode] : []),
              resolvedBranchCodes: costOptions.flatMap((o) => o.branchCode ? [o.branchCode] : []),
              comparisonContextScope: effectiveScope,
              includeInstitutionalSnapshots: false,
            });
            interpResolvedDirectReply = buildComparativeAffordabilityReply(costOptions, language);
            if (cmpAff.handled) interpUpdatedComparisonContext = cmpAff.updatedContext ?? undefined;
            interpPresentation = cmpAff.handled ? buildAffordabilityPresentation(cmpAff.presentation, language) : undefined;
            interpResolvedAsComparison = true;
            interpStatusOverride = "DETERMINISTIC";
            activeAnswerPolicy = "GOVERNED_DETERMINISTIC";
          } else {
            const deferToGroundedContextualReasoning = Boolean(
              hasConfiguredExplanationProvider &&
                executionContract?.task.activeTrack === "tnea" &&
                executionContract.obligations.needsContextualReasoning
            );
            const pcResult = deferToGroundedContextualReasoning
              ? null
              : tryHandlePracticalCounselling(
                  rawQuestionForScope,
                  language,
                  interpUpdatedHistoricalContext,
                  temporaryConversation.m9Search?.activeTopic
                );
            if (pcResult?.handled && effectiveInterpretedCollegeCodes.length === 0) {
              interpSelectedTools.push("practical_counselling");
              const isVerified = pcResult.evidenceCategories.includes("VERIFIED");
              interpResolvedDirectReply = pcResult.reply;
              interpStatusOverride = isVerified ? "CANONICAL" : "REVIEWED_EDUCATIONAL";
              activeAnswerPolicy = isVerified ? "GOVERNED_DETERMINISTIC" : "REVIEWED_EDUCATIONAL";
              interpExplanationSourceOverride = isVerified ? "CANONICAL" : "REVIEWED_EDUCATIONAL";
              interpRouteOverride = isVerified ? "CANONICAL_REVIEWED" : "DETERMINISTIC";
              interpEvidenceCategoriesOverride = pcResult.evidenceCategories;
              interpComparisonActions = pcResult.actions;
              interpSuppressStaleSearch = pcResult.suppressStaleSearchActions;
              if (pcResult.updatedHistoricalContext !== undefined) {
                interpUpdatedHistoricalContext = pcResult.updatedHistoricalContext ?? undefined;
                interpResolvedAsHistorical = true;
              }
              interpActiveTopicOverride =
                pcResult.intent === "AFFORDABILITY_AND_SCHOLARSHIPS"
                  ? (/(?:7\.5|government\s*school|govt\.?\s*school|g\.?o\.?\s*221|அரசுப்?\s*பள்ளி)/i.test(rawQuestionForScope) ? "seven_point_five" : "scholarships")
                  : pcResult.intent === "CHOICE_ORDER_BACKUP_TRAP" || pcResult.intent === "CHOICE_FILLING_STRATEGY" || pcResult.intent === "PRE_LOCK_CHECKLIST" || pcResult.intent === "POST_ALLOTMENT_AND_MISSED_DEADLINE"
                    ? "counselling"
                    : temporaryConversation.m9Search?.activeTopic;
            } else if (!deferToGroundedContextualReasoning && (executionContract?.obligations.requestedKnowledgeIds.length ?? 0) >= 2 && effectiveInterpretedCollegeCodes.length === 0) {
              interpSelectedTools.push("official_tnea_knowledge");
              interpResolvedDirectReply = executionContract!.obligations.requestedKnowledgeIds
                .map((id) => getOfficialKnowledgeText(id, language))
                .join("\n\n");
              interpStatusOverride = "CANONICAL";
              interpRouteOverride = "CANONICAL_REVIEWED";
              interpExplanationSourceOverride = "CANONICAL";
              activeAnswerPolicy = "GOVERNED_DETERMINISTIC";
              interpActiveTopicOverride = "scholarships";
            } else if (!deferToGroundedContextualReasoning && (routed.route === "CANONICAL_REVIEWED" || (routed.route === "INSUFFICIENT_EVIDENCE" && (routed.insufficientReason === "OFFICIAL_SCHEDULE_ESCALATION" || routed.insufficientReason === "SEVEN_POINT_FIVE_VERIFICATION")))) {
              interpSelectedTools.push("official_tnea_knowledge");
              interpResolvedDirectReply = routed.canonicalAnswer ?? "";
              interpStatusOverride = mapRouteToStatus(routed);
              interpRouteOverride = routed.route;
              interpOfficialEscalationOverride = buildOfficialEscalation(routed, language);
              interpExplanationSourceOverride = routed.route === "CANONICAL_REVIEWED" ? "CANONICAL" : "DETERMINISTIC";
              activeAnswerPolicy = routed.route === "CANONICAL_REVIEWED" ? "GOVERNED_DETERMINISTIC" : "UNKNOWN_VERIFICATION_REQUIRED";
              interpActiveTopicOverride =
                routed.canonicalTopic === "SEVEN_POINT_FIVE" || routed.insufficientReason === "SEVEN_POINT_FIVE_VERIFICATION"
                  ? "seven_point_five"
                  : routed.canonicalTopic === "COUNSELLING_TERMS"
                    ? "counselling"
                    : undefined;
            } else if (!deferToGroundedContextualReasoning && effectiveInterpretedCollegeCodes.length > 0 && /fee|fees|tuition|hostel|mess|placement|salary|package|internships?|labs?|கட்டணம்|விடுதி|வேலைவாய்ப்பு/i.test(rawQuestionForScope)) {
              const singlePractical = buildM9PracticalGuidance({
                question: rawQuestionForScope,
                language,
                colleges: (llmPayload.directory_matches ?? []).filter((c) => effectiveInterpretedCollegeCodes.includes(c.college_code)),
                branchOverviews: llmPayload.branch_overviews ?? [],
                requestedBranchCodes: contractBranchCodes,
                hasUnresolvedCollegeReference: false,
                asksForOutcomes: /placement|salary|internships?|labs?/i.test(rawQuestionForScope),
              });
              if (singlePractical) {
                interpSelectedTools.push("college_practical_facts_guard");
                interpResolvedDirectReply = singlePractical.reply;
                interpStatusOverride = "DETERMINISTIC";
                activeAnswerPolicy = "UNKNOWN_VERIFICATION_REQUIRED";
                interpExplanationSourceOverride = "DETERMINISTIC";
                interpEvidenceCategoriesOverride = singlePractical.evidenceCategories;
              }
            }
          }
          if (!interpResolvedDirectReply && hasConfiguredExplanationProvider) {
            interpSelectedTools.push("governed_knowledge_retriever", "grounded_llm_explanation");
            const activeTopic = temporaryConversation.m9Search?.activeTopic;
            if ((executionContract?.obligations.requestedKnowledgeIds.length ?? 0) > 0) {
              const existingIds = new Set((llmPayload.retrieved_knowledge ?? []).map((k) => k.knowledgeId));
              const officialItems: GovernedRetrievalGroundingItem[] = executionContract!.obligations.requestedKnowledgeIds
                .filter((id) => !existingIds.has(`M11_T02_${id}`))
                .map((id) => {
                  const unit = getOfficialKnowledgeUnit(id);
                  return {
                    knowledgeId: `M11_T02_${id}`,
                    factFamily: `M11_T02_${id}`,
                    content: language === "ta" ? unit.ta : unit.en,
                    sourceType: "OFFICIAL_TNEA_BROCHURE",
                    sourceId: unit.sourceId,
                    effectiveYear: 2026,
                    yearClassification: "YEAR_SCOPED" as const,
                    entityScope: "GLOBAL" as const,
                    entityId: id,
                    governanceState: "APPROVED" as const,
                    officialOrExplanatory: "OFFICIAL",
                    provenance: {
                      sourceName: unit.issuingAuthority,
                      sourceReference: unit.clauseReference,
                      publisher: unit.issuingAuthority,
                      publicationDate: "2026",
                      pageOrSection: unit.clauseReference,
                    },
                    retrievalReason: `CONTRACT_OBLIGATION:${id}`,
                  };
                });
              if (officialItems.length > 0) {
                const merged = [...(llmPayload.retrieved_knowledge ?? []), ...officialItems];
                Object.assign(llmPayload, { retrieved_knowledge: merged });
                validationPayload = { ...llmPayload, retrieved_knowledge: merged };
              }
            }
            if ((llmPayload.retrieved_knowledge?.length ?? 0) === 0 && activeTopic) {
              const topicItems = getApprovedKnowledgeItemsForActiveTopic(activeTopic);
              if (topicItems.length > 0) {
                const mappedItems: readonly GovernedRetrievalGroundingItem[] = topicItems.map((item) => ({
                  knowledgeId: item.knowledgeId,
                  factFamily: item.factFamily,
                  content: item.content,
                  sourceType: item.provenance.sourceType,
                  sourceId: item.provenance.sourceId,
                  effectiveYear: item.effectiveYear,
                  yearClassification: item.yearClassification,
                  entityScope: item.entityScope,
                  entityId: item.entityId,
                  governanceState: "APPROVED" as const,
                  officialOrExplanatory: item.provenance.officialOrExplanatory,
                  provenance: {
                    sourceName: item.provenance.sourceName,
                    sourceReference: item.provenance.sourceReference,
                    publisher: item.provenance.publisher,
                    publicationDate: item.provenance.publicationDate,
                    pageOrSection: item.provenance.pageOrSection ?? null,
                  },
                  retrievalReason: `ACTIVE_TOPIC_GROUNDING:${activeTopic}`,
                }));
                Object.assign(llmPayload, { retrieved_knowledge: mappedItems });
                validationPayload = { ...llmPayload, retrieved_knowledge: mappedItems };
              }
            }
            if (interpTrackBCrossStream) {
              const trackBGrounding = buildTrackBGroundedContext(rawQuestionForScope, language);
              const mergedKnowledge = [
                ...(llmPayload.retrieved_knowledge ?? []),
                ...trackBGrounding.portalItems,
              ];
              Object.assign(llmPayload, { retrieved_knowledge: mergedKnowledge });
              validationPayload = { ...llmPayload, retrieved_knowledge: mergedKnowledge };
              if (!interpPresentation) interpPresentation = trackBGrounding.presentation;
            }
            const recoveryColleges =
              effectiveInterpretedCollegeCodes.length >= 2
                ? effectiveInterpretedCollegeCodes
                : (activeComparisonContext?.options ?? []).map((o) => o.collegeCode).filter((c): c is string => Boolean(c));
            if (!lockedToNonEngineeringTrack && !interpRecoveredComparisonResult && recoveryColleges.length >= 2) {
              const cmpRecovery = buildCollegeBranchComparison({
                question: String(request.question ?? minimizedQuestion),
                language,
                priorContext: activeComparisonContext,
                resolvedCollegeCodes: recoveryColleges,
                resolvedBranchCodes: contractBranchCodes,
                comparisonContextScope: effectiveScope,
                includeInstitutionalSnapshots: true,
                forceComparison: true,
              });
              if (cmpRecovery.handled) {
                const isBudgetFocus = /\b(?:budget|fee|fees|cost|scholarship|affordable)\b|பட்ஜெட்|கட்டண|செலவு|உதவித்தொகை/i.test(rawQuestionForScope);
                const recoveredReplyText = isBudgetFocus && !cmpRecovery.clarificationRequired
                  ? buildComparativeAffordabilityReply(cmpRecovery.updatedContext?.options ?? activeComparisonContext?.options ?? [], language)
                  : cmpRecovery.reply;
                const recoveredPres = isBudgetFocus
                  ? buildAffordabilityPresentation(cmpRecovery.presentation, language)
                  : cmpRecovery.presentation;
                interpRecoveredComparisonResult = {
                  reply: recoveredReplyText,
                  presentation: recoveredPres,
                  actions: cmpRecovery.actions ?? [],
                  options: cmpRecovery.updatedContext?.options ?? activeComparisonContext?.options ?? [],
                  updatedContext: cmpRecovery.updatedContext ?? undefined,
                };
                if (!interpPresentation && recoveredPres) {
                  interpPresentation = recoveredPres;
                }
                const cmpSnapshotItem: GovernedRetrievalGroundingItem = {
                  knowledgeId: "GOVERNED_COMPARISON_SNAPSHOT",
                  factFamily: "INSTITUTIONAL_COMPARISON",
                  content: cmpRecovery.reply,
                  sourceType: "OFFICIAL_TNEA_BROCHURE",
                  sourceId: "GOVERNED_COMPARISON",
                  effectiveYear: 2026,
                  yearClassification: "YEAR_SCOPED",
                  entityScope: "GLOBAL",
                  entityId: "comparison_snapshot",
                  governanceState: "APPROVED",
                  officialOrExplanatory: "OFFICIAL",
                  provenance: {
                    sourceName: "Governed TNEA 2026 Directory, Institutional Profiles & Historical Observations",
                    sourceReference: "Verified governed comparison snapshot",
                    publisher: "DoTE / Approved Institutional Sources",
                    publicationDate: "2026",
                    pageOrSection: null,
                  },
                  retrievalReason: "TRADEOFF_COMPARISON_SNAPSHOT_GROUNDING",
                };
                const extraBudgetKnowledge = isBudgetFocus
                  ? getApprovedKnowledgeItemsForActiveTopic("scholarships").slice(0, 3).map((item) => ({
                      knowledgeId: item.knowledgeId,
                      factFamily: item.factFamily,
                      content: item.content,
                      sourceType: item.provenance.sourceType,
                      sourceId: item.provenance.sourceId,
                      effectiveYear: item.effectiveYear,
                      yearClassification: item.yearClassification,
                      entityScope: item.entityScope,
                      entityId: item.entityId,
                      governanceState: "APPROVED" as const,
                      officialOrExplanatory: item.provenance.officialOrExplanatory,
                      provenance: {
                        sourceName: item.provenance.sourceName,
                        sourceReference: item.provenance.sourceReference,
                        publisher: item.provenance.publisher,
                        publicationDate: item.provenance.publicationDate,
                        pageOrSection: item.provenance.pageOrSection ?? null,
                      },
                      retrievalReason: "TRADEOFF_BUDGET_SCHEME_GROUNDING",
                    }))
                  : [];
                const mergedRecoveryK = [...(llmPayload.retrieved_knowledge ?? []), cmpSnapshotItem, ...extraBudgetKnowledge];
                const recoveryDirMatches = recoveryColleges
                  .map((code) => COHORT_300_METADATA[code])
                  .filter((meta): meta is NonNullable<typeof meta> => Boolean(meta))
                  .map((meta) => ({
                    college_code: meta.code,
                    college_name: meta.name,
                    district: meta.district,
                    institution_type: meta.type,
                    matching_branches: HISTORICAL_OBSERVATIONS.getAllGovernedOfferings("ALL")
                      .filter((o) => o.collegeCode === meta.code && !HISTORICAL_OBSERVATIONS.isOfferingHeld(o.collegeCode, o.programmeCode))
                      .map((o) => o.programmeCode),
                  }));
                const dirMap = new Map((llmPayload.directory_matches ?? []).map((d) => [d.college_code, d] as const));
                for (const dm of recoveryDirMatches) if (!dirMap.has(dm.college_code)) dirMap.set(dm.college_code, dm);
                const mergedDir = [...dirMap.values()];
                Object.assign(llmPayload, {
                  retrieved_knowledge: mergedRecoveryK,
                  ...(mergedDir.length > 0 ? { directory_matches: mergedDir } : {}),
                });
                validationPayload = {
                  ...llmPayload,
                  retrieved_knowledge: mergedRecoveryK,
                  ...(mergedDir.length > 0 ? { directory_matches: mergedDir } : {}),
                };
              }
            }
            activeAnswerPolicy = "LLM_GROUNDED_EXPLANATION";
            selectedKnowledgeAnswer = false;
            Object.assign(llmPayload, { adaptive_request_interpretation: s });
            if (options.explanationProvider) activeProvider = options.explanationProvider;
            else if (options.provider) activeProvider = new MockMentorExplanationProvider(options.provider);
            else if (useExternalProvider) activeProvider = createAuthorizedGeminiProvider(env, options.geminiProvider);
          }
        } else {
          // OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION, PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION, LOW_CUTOFF_OR_ALTERNATIVE_PATHWAYS
          const budgetInExploration = buildStudentBudgetBreakdown({
            question: rawQuestionForScope,
            language,
            collegeCodes: effectiveInterpretedCollegeCodes,
            priorComparisonOptions: activeComparisonContext?.options,
          });
          const tneaDecisionInStage =
            !budgetInExploration && !lockedToNonEngineeringTrack && (s.activeTrack === "tnea" && !interpTrackBCrossStream)
              ? buildTneaDecisionReview({
                  question: rawQuestionForScope,
                  language,
                  forceFromValidatedIntent: Boolean(executionContract?.obligations.mustIncludeShortlistReview),
                  comparisonOptions: (() => {
                    const turnColleges = executionContract?.entities.effectiveTargetColleges ?? [];
                    const turnBranches = executionContract?.obligations.requestedBranchCodes ?? [];
                    if (turnColleges.length > 0 && turnBranches.length > 0) {
                      return turnColleges.flatMap((collegeCode) =>
                        turnBranches.map((branchCode) => ({ collegeCode, branchCode }))
                      ).slice(0, 4);
                    }
                    if (activeComparisonContext?.options && activeComparisonContext.options.length > 0) {
                      return activeComparisonContext.options;
                    }
                    return (interpUpdatedHistoricalContext?.collegeCodes ?? []).slice(0, 5).map((collegeCode) => ({
                      collegeCode,
                      ...(interpUpdatedHistoricalContext?.branch ? { branchCode: interpUpdatedHistoricalContext.branch } : {}),
                    }));
                  })(),
                  shortlistIdsInOrder: governedWorkspace.shortlistIdsInOrder,
                })
              : null;
          const trackBCmp =
            !budgetInExploration && !tneaDecisionInStage && (lockedToNonEngineeringTrack || s.activeTrack === "tn_awareness" || interpTrackBCrossStream) && effectiveInterpretedCollegeCodes.length === 0
              ? composeTrackBGuidance({
                  question: rawQuestionForScope,
                  language,
                  subjectEligibilityContext: activeEligibilityCtx,
                  resolvedPathwayIds: executionContract?.requestedTopicsAndPathways.trackBPathwayIds,
                  requireExplicitDecisionCue: hasConfiguredExplanationProvider,
                })
              : null;
          if (budgetInExploration?.handled) {
            interpSelectedTools.push("deterministic_budget_breakdown");
            interpResolvedDirectReply = budgetInExploration.reply;
            interpPresentation = budgetInExploration.presentation;
            interpComparisonActions = budgetInExploration.actions;
            interpStatusOverride = "DETERMINISTIC";
            activeAnswerPolicy = "GOVERNED_DETERMINISTIC";
            interpExplanationSourceOverride = "DETERMINISTIC";
            interpRouteOverride = "DETERMINISTIC";
            interpEvidenceCategoriesOverride = budgetInExploration.evidenceCategories;
          } else if (tneaDecisionInStage?.handled) {
            interpSelectedTools.push("tnea_decision_shortlist_review");
            interpResolvedDirectReply = tneaDecisionInStage.reply;
            interpPresentation = tneaDecisionInStage.presentation;
            interpComparisonActions = tneaDecisionInStage.actions;
            interpStatusOverride = "DETERMINISTIC";
            activeAnswerPolicy = "GOVERNED_DETERMINISTIC";
            interpExplanationSourceOverride = "DETERMINISTIC";
            interpRouteOverride = "DETERMINISTIC";
            interpEvidenceCategoriesOverride = tneaDecisionInStage.evidenceCategories;
          } else if (trackBCmp?.handled) {
            interpSelectedTools.push("track_b_pathway_comparison");
            interpResolvedDirectReply = trackBCmp.reply;
            interpPresentation = trackBCmp.presentation;
            interpComparisonActions = trackBCmp.actions;
            interpSuppressStaleSearch = true;
            interpStatusOverride = "REVIEWED_EDUCATIONAL";
            activeAnswerPolicy = "REVIEWED_EDUCATIONAL";
            interpExplanationSourceOverride = "REVIEWED_EDUCATIONAL";
            interpRouteOverride = "DETERMINISTIC";
            interpEvidenceCategoriesOverride = trackBCmp.evidenceCategories;
            temporaryConversation = {
              ...temporaryConversation,
              m9Search: {
                activeTrack: "tn_awareness",
                ...(activeEligibilityCtx ? { subjectEligibilityContext: activeEligibilityCtx } : {}),
                ...(executionContract?.requestedTopicsAndPathways.trackBPathwayIds.length
                  ? { trackBPathways: executionContract.requestedTopicsAndPathways.trackBPathwayIds }
                  : {}),
                district: undefined,
                districts: undefined,
                branch: undefined,
                institutionType: undefined,
                lastCollegeCodes: undefined,
                comparisonContext: undefined,
                historicalContext: undefined,
              },
            };
          } else if (s.activeTrack === "tn_awareness" && s.learnerStage === "zero_knowledge" && effectiveInterpretedCollegeCodes.length === 0) {
            const interpretedOrientation = buildTamilNaduPathwayOrientation({
              question: minimizedQuestion,
              language,
              activeTrack: s.activeTrack,
              learnerStage: s.learnerStage,
            });
            if (interpretedOrientation) {
              interpSelectedTools.push("tn_pathway_orientation");
              const isBioOrNonEngOrientation =
                lockedToNonEngineeringTrack ||
                isBiologyWithoutMathsQuestion(minimizedQuestion) ||
                activeEligibilityCtx === "BIO_NO_MATH" ||
                activeEligibilityCtx === "COMMERCE_ARTS";
              interpPresentation = isBioOrNonEngOrientation
                ? stripTneaFromAwarenessPresentation(interpretedOrientation.presentation)
                : interpretedOrientation.presentation;
              interpResolvedDirectReply = interpretedOrientation.reply;
              activeAnswerPolicy = "REVIEWED_EDUCATIONAL";
              interpStatusOverride = "REVIEWED_EDUCATIONAL";
              interpExplanationSourceOverride = "REVIEWED_EDUCATIONAL";
              interpEvidenceCategoriesOverride = ["GENERAL_GUIDANCE", "UNKNOWN"];
              interpSuppressStaleSearch = true;
              temporaryConversation = {
                ...temporaryConversation,
                m9Search: {
                  activeTrack: interpretedOrientation.activeTrack,
                  ...(activeEligibilityCtx ? { subjectEligibilityContext: activeEligibilityCtx } : {}),
                  district: undefined,
                  districts: undefined,
                  branch: undefined,
                  institutionType: undefined,
                  lastCollegeCodes: undefined,
                  comparisonContext: undefined,
                  historicalContext: undefined,
                },
              };
            }
          }
          if (!interpResolvedDirectReply && effectivePrimaryIntent === "LOW_CUTOFF_OR_ALTERNATIVE_PATHWAYS" && (!hasConfiguredExplanationProvider || s.recommendedResponseMode !== "GROUNDED_EXPLANATION")) {
            const pcLow = tryHandlePracticalCounselling(rawQuestionForScope, language, interpUpdatedHistoricalContext, temporaryConversation.m9Search?.activeTopic);
            if (pcLow?.handled) {
              interpSelectedTools.push("practical_counselling");
              interpResolvedDirectReply = pcLow.reply;
              interpStatusOverride = "REVIEWED_EDUCATIONAL";
              activeAnswerPolicy = "REVIEWED_EDUCATIONAL";
              interpExplanationSourceOverride = "REVIEWED_EDUCATIONAL";
              interpEvidenceCategoriesOverride = pcLow.evidenceCategories;
            }
          }
          if (!interpResolvedDirectReply && hasConfiguredExplanationProvider && (s.recommendedResponseMode === "GROUNDED_EXPLANATION" || effectivePrimaryIntent === "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION" || effectivePrimaryIntent === "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION" || effectivePrimaryIntent === "LOW_CUTOFF_OR_ALTERNATIVE_PATHWAYS")) {
            interpSelectedTools.push("governed_directory_and_branch", "grounded_llm_explanation");
            if (interpTrackBCrossStream || lockedToNonEngineeringTrack || (s.activeTrack === "tn_awareness" && hasExplicitTrackBStreamCue)) {
              const trackBGrounding = buildTrackBGroundedContext(
                lockedToNonEngineeringTrack === true && activeEligibilityCtx === "BIO_NO_MATH"
                  ? `${rawQuestionForScope} biology without maths`
                  : lockedToNonEngineeringTrack === true && activeEligibilityCtx === "COMMERCE_ARTS"
                    ? `${rawQuestionForScope} commerce arts`
                    : rawQuestionForScope,
                language,
                {
                  resolvedPathwayIds: executionContract?.requestedTopicsAndPathways.trackBPathwayIds,
                  excludeEngineering: executionContract?.applicabilityConstraints.stripTneaPortalAccess,
                }
              );
              const eligibilityGuardItem = lockedToNonEngineeringTrack
                ? [{
                    knowledgeId: "NON_ENGINEERING_ELIGIBILITY_BOUNDARY",
                    factFamily: "OFFICIAL_ELIGIBILITY",
                    content:
                      activeEligibilityCtx === "BIO_NO_MATH"
                        ? "Official TNEA rule: B.E./B.Tech. engineering admissions through tneaonline.org require Class 12 Mathematics, Physics, and Chemistry. A Biology-without-Maths student is NOT eligible for general TNEA engineering (do NOT recommend B.E. Biomedical or tneaonline.org); guide them exclusively to non-engineering Tamil Nadu pathways (Allied Health/Paramedical/Nursing via tnmedicalselection.org, B.Sc. Agriculture via tnau.ucanapply.com, B.Sc. Life Sciences via admissionportal.tngasa.in)."
                        : "Official TNEA rule: B.E./B.Tech. engineering admissions through tneaonline.org require Mathematics, Physics, and Chemistry. A Commerce/Arts student without Mathematics is NOT eligible for general TNEA engineering; guide them to Arts & Science (admissionportal.tngasa.in), Law (www.tndalu.ac.in), and Skill Training (skilltraining.tn.gov.in).",
                    sourceType: "OFFICIAL_TNEA_BROCHURE" as const,
                    sourceId: "K01_ELIGIBILITY",
                    effectiveYear: 2026,
                    yearClassification: "YEAR_SCOPED" as const,
                    entityScope: "GLOBAL" as const,
                    entityId: "TNEA_ELIGIBILITY",
                    governanceState: "APPROVED" as const,
                    officialOrExplanatory: "OFFICIAL" as const,
                    provenance: {
                      sourceName: "TNEA 2026 Information Brochure — Academic Eligibility",
                      sourceReference: "Academic Stream HSC (Maths, Physics, Chemistry required for B.E./B.Tech.)",
                      publisher: "DoTE Tamil Nadu",
                      publicationDate: "2026",
                      pageOrSection: null,
                    },
                    retrievalReason: "NON_MATHS_ELIGIBILITY_BOUNDARY",
                  }]
                : [];
              const mergedKnowledge = [
                ...(llmPayload.retrieved_knowledge ?? []),
                ...eligibilityGuardItem,
                ...trackBGrounding.portalItems,
              ];
              Object.assign(llmPayload, {
                retrieved_knowledge: mergedKnowledge,
                ...(lockedToNonEngineeringTrack ? { branch_overviews: undefined, directory_matches: undefined } : {}),
              });
              validationPayload = {
                ...llmPayload,
                retrieved_knowledge: mergedKnowledge,
              };
              if (!interpPresentation && (lockedToNonEngineeringTrack || hasExplicitTrackBStreamCue)) {
                interpPresentation = lockedToNonEngineeringTrack
                  ? stripTneaFromAwarenessPresentation(trackBGrounding.presentation)
                  : trackBGrounding.presentation;
              }
            } else if (
              m9Handoff?.cutoff !== null &&
              m9Handoff?.cutoff !== undefined &&
              (interpretedDistricts.length > 0 || contractBranchCodes.length > 0) &&
              effectiveInterpretedCollegeCodes.length === 0
            ) {
              // Local private historical exploration table preview (cutoff/community never sent to Gemini)
              const expDistricts = interpretedDistricts.length > 0 ? interpretedDistricts : (m9Handoff.districts ?? []);
              const expBranch = contractBranchCodes[0] ?? m9Handoff.branch;
              if (expBranch) {
                const expColleges = Object.entries(COHORT_300_METADATA)
                  .filter(([, m]) => expDistricts.length === 0 || expDistricts.some((d) => m.district.toLowerCase() === d.toLowerCase()))
                  .map(([code]) => code);
                const latestYr = Math.max(...(HISTORICAL_OBSERVATIONS.getAvailableYears().length ? HISTORICAL_OBSERVATIONS.getAvailableYears() : [2025]));
                const expQuery: GovernedHistoricalQuery = {
                  collegeCodes: expColleges,
                  programmeCodes: [expBranch],
                  years: [latestYr],
                  unsupportedYears: [],
                  rounds: "ALL",
                  quota: "GENERAL_ACADEMIC",
                  communities: m9Handoff.community ? [m9Handoff.community] : [],
                  communityExplicit: Boolean(m9Handoff.community),
                  language,
                };
                const expRes = retrieveGovernedHistoricalRecords(expQuery, HISTORICAL_OBSERVATIONS);
                if (expRes.records.length > 0) {
                  interpSelectedTools.push("governed_historical_retrieval");
                  interpPresentation = buildGovernedHistoricalPresentation(expRes, expQuery);
                  interpUpdatedHistoricalContext = {
                    ...(expDistricts.length === 1 ? { district: expDistricts[0] } : {}),
                    ...(expDistricts.length > 0 ? { districts: expDistricts } : {}),
                    branch: expBranch,
                    quota: "GENERAL_ACADEMIC",
                    years: [latestYr],
                    rounds: "ALL",
                  };
                  interpResolvedAsHistorical = true;
                }
              }
            }
            const recoveryColleges =
              effectiveInterpretedCollegeCodes.length >= 2
                ? effectiveInterpretedCollegeCodes
                : (activeComparisonContext?.options ?? []).map((o) => o.collegeCode).filter((c): c is string => Boolean(c));
            if (!lockedToNonEngineeringTrack && !interpRecoveredComparisonResult && recoveryColleges.length >= 2) {
              const cmpRecovery = buildCollegeBranchComparison({
                question: String(request.question ?? minimizedQuestion),
                language,
                priorContext: activeComparisonContext,
                resolvedCollegeCodes: recoveryColleges,
                resolvedBranchCodes: contractBranchCodes,
                comparisonContextScope: effectiveScope,
                includeInstitutionalSnapshots: true,
                forceComparison: true,
              });
              if (cmpRecovery.handled) {
                const isBudgetFocus = /\b(?:budget|fee|fees|cost|scholarship|affordable)\b|பட்ஜெட்|கட்டண|செலவு|உதவித்தொகை/i.test(rawQuestionForScope);
                const recoveredReplyText = isBudgetFocus && !cmpRecovery.clarificationRequired
                  ? buildComparativeAffordabilityReply(cmpRecovery.updatedContext?.options ?? activeComparisonContext?.options ?? [], language)
                  : cmpRecovery.reply;
                const recoveredPres = isBudgetFocus
                  ? buildAffordabilityPresentation(cmpRecovery.presentation, language)
                  : cmpRecovery.presentation;
                interpRecoveredComparisonResult = {
                  reply: recoveredReplyText,
                  presentation: recoveredPres,
                  actions: cmpRecovery.actions ?? [],
                  options: cmpRecovery.updatedContext?.options ?? activeComparisonContext?.options ?? [],
                  updatedContext: cmpRecovery.updatedContext ?? undefined,
                };
                if (!interpPresentation && recoveredPres) {
                  interpPresentation = recoveredPres;
                }
                const cmpSnapshotItem: GovernedRetrievalGroundingItem = {
                  knowledgeId: "GOVERNED_COMPARISON_SNAPSHOT",
                  factFamily: "INSTITUTIONAL_COMPARISON",
                  content: cmpRecovery.reply,
                  sourceType: "OFFICIAL_TNEA_BROCHURE",
                  sourceId: "GOVERNED_COMPARISON",
                  effectiveYear: 2026,
                  yearClassification: "YEAR_SCOPED",
                  entityScope: "GLOBAL",
                  entityId: "comparison_snapshot",
                  governanceState: "APPROVED",
                  officialOrExplanatory: "OFFICIAL",
                  provenance: {
                    sourceName: "Governed TNEA 2026 Directory, Institutional Profiles & Historical Observations",
                    sourceReference: "Verified governed comparison snapshot",
                    publisher: "DoTE / Approved Institutional Sources",
                    publicationDate: "2026",
                    pageOrSection: null,
                  },
                  retrievalReason: "TRADEOFF_COMPARISON_SNAPSHOT_GROUNDING",
                };
                const extraBudgetKnowledge = isBudgetFocus
                  ? getApprovedKnowledgeItemsForActiveTopic("scholarships").slice(0, 3).map((item) => ({
                      knowledgeId: item.knowledgeId,
                      factFamily: item.factFamily,
                      content: item.content,
                      sourceType: item.provenance.sourceType,
                      sourceId: item.provenance.sourceId,
                      effectiveYear: item.effectiveYear,
                      yearClassification: item.yearClassification,
                      entityScope: item.entityScope,
                      entityId: item.entityId,
                      governanceState: "APPROVED" as const,
                      officialOrExplanatory: item.provenance.officialOrExplanatory,
                      provenance: {
                        sourceName: item.provenance.sourceName,
                        sourceReference: item.provenance.sourceReference,
                        publisher: item.provenance.publisher,
                        publicationDate: item.provenance.publicationDate,
                        pageOrSection: item.provenance.pageOrSection ?? null,
                      },
                      retrievalReason: "TRADEOFF_BUDGET_SCHEME_GROUNDING",
                    }))
                  : [];
                const mergedRecoveryK = [...(llmPayload.retrieved_knowledge ?? []), cmpSnapshotItem, ...extraBudgetKnowledge];
                const recoveryDirMatches = recoveryColleges
                  .map((code) => COHORT_300_METADATA[code])
                  .filter((meta): meta is NonNullable<typeof meta> => Boolean(meta))
                  .map((meta) => ({
                    college_code: meta.code,
                    college_name: meta.name,
                    district: meta.district,
                    institution_type: meta.type,
                    matching_branches: HISTORICAL_OBSERVATIONS.getAllGovernedOfferings("ALL")
                      .filter((o) => o.collegeCode === meta.code && !HISTORICAL_OBSERVATIONS.isOfferingHeld(o.collegeCode, o.programmeCode))
                      .map((o) => o.programmeCode),
                  }));
                const dirMap = new Map((llmPayload.directory_matches ?? []).map((d) => [d.college_code, d] as const));
                for (const dm of recoveryDirMatches) if (!dirMap.has(dm.college_code)) dirMap.set(dm.college_code, dm);
                const mergedDir = [...dirMap.values()];
                Object.assign(llmPayload, {
                  retrieved_knowledge: mergedRecoveryK,
                  ...(mergedDir.length > 0 ? { directory_matches: mergedDir } : {}),
                });
                validationPayload = {
                  ...llmPayload,
                  retrieved_knowledge: mergedRecoveryK,
                  ...(mergedDir.length > 0 ? { directory_matches: mergedDir } : {}),
                };
              }
            }
            activeAnswerPolicy = "LLM_GROUNDED_EXPLANATION";
            selectedKnowledgeAnswer = false;
            Object.assign(llmPayload, { adaptive_request_interpretation: s });
            if (options.explanationProvider) activeProvider = options.explanationProvider;
            else if (options.provider) activeProvider = new MockMentorExplanationProvider(options.provider);
            else if (useExternalProvider) activeProvider = createAuthorizedGeminiProvider(env, options.geminiProvider);
          } else if (!interpResolvedDirectReply) {
            const fallbackGuided = buildM9PracticalGuidance({
              question: rawQuestionForScope,
              language,
              colleges: (llmPayload.directory_matches ?? []).filter((c) => effectiveInterpretedCollegeCodes.includes(c.college_code)),
              branchOverviews: llmPayload.branch_overviews ?? [],
              requestedBranchCodes: contractBranchCodes,
              hasUnresolvedCollegeReference: false,
              asksForOutcomes: /placement|salary|internships?|labs?/i.test(rawQuestionForScope),
            });
            interpSelectedTools.push(fallbackGuided ? "governed_directory_and_branch" : "m10_governed_guidance");
            const interestOptions = !fallbackGuided && s.primaryIntent === "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION" &&
              contractBranchCodes.length >= 2 && effectiveInterpretedCollegeCodes.length === 0
              ? buildCollegeBranchComparison({ question: rawQuestionForScope, language, resolvedBranchCodes: contractBranchCodes, forceComparison: true })
              : null;
            if (interestOptions?.handled) interpPresentation = interestOptions.presentation;
            interpResolvedDirectReply = fallbackGuided?.reply ?? interestOptions?.reply ?? buildM10GuidanceReply("COLLEGE_BRANCH_TRADEOFF", language, contractBranchCodes[0], rawQuestionForScope);
            interpStatusOverride = fallbackGuided ? "DETERMINISTIC" : "REVIEWED_EDUCATIONAL";
            activeAnswerPolicy = fallbackGuided ? "UNKNOWN_VERIFICATION_REQUIRED" : "REVIEWED_EDUCATIONAL";
          }
        }
      } else {
        interpTelemetry = { ...interpTelemetry, contribution: `VALIDATION_REJECTED:${validatedInterp.rejections.join(",")}` };
        const governedIdentityRejected = validatedInterp.rejections.some((rejection) =>
          /^(?:UNVERIFIED_COLLEGE_IDENTITY|AMBIGUOUS_COLLEGE_IDENTITY|AMBIGUOUS_DISTRICT|UNKNOWN_DISTRICT|INVALID_INSTITUTION_TYPE|INVALID_QUOTA|INVALID_YEAR|INVALID_ROUND_FILTER|AMBIGUOUS_PROGRAMME_IDENTITY|UNSUPPORTED_PROGRAMME_IDENTITY)(?::|$)/.test(rejection)
        );
        if (governedIdentityRejected) {
          interpResolvedAsClarification = true;
          interpResolvedDirectReply = language === "ta"
            ? "இந்த வடிகட்டலில் உள்ள கல்லூரி, மாவட்டம் அல்லது பாடப்பிரிவை ஆளுகை செய்யப்பட்ட பதிவுகளுடன் உறுதிப்படுத்த முடியவில்லை. சரியான அதிகாரப்பூர்வ கல்லூரிப் பெயர் அல்லது TNEA குறியீடு, மாவட்டம், பாடப்பிரிவு குறியீடு ஆகியவற்றைத் தெரிவிக்கவும். அடையாளம் உறுதியாகும் வரை வரலாற்றுத் தரவைத் தேடவோ வேறு கல்லூரிகளை மாற்றிக் காட்டவோ மாட்டேன்."
            : "I could not match one of the requested college, district, programme, or admission filters to a governed identity. Please provide the official college name or TNEA code and the programme code. I will not run historical retrieval or substitute other colleges until the requested identity and filters are clear.";
          interpTelemetry = { ...interpTelemetry, contribution: `CLARIFIED_UNVALIDATED_GOVERNED_IDENTITY:${validatedInterp.rejections.join(",")}` };
        }
      }
    } catch (err) {
      const errDetail = err instanceof Error ? `${err.name}:${err.message.slice(0, 60)}` : "error";
      interpTelemetry = {
        ...interpTelemetry,
        failed: 1,
        contribution: `FAILED_SAFE_FALLBACK:${errDetail}`,
      };
      // Fail closed to existing safe governed fallback without mutating student intent.
    }
  }

  if (
    useAuthoritativeAdaptive &&
    interpTelemetry.succeeded === 0 &&
    !interpResolvedDirectReply
  ) {
    const bioFallback =
      isBiologyWithoutMathsQuestion(rawQuestionForScope) && routed.blockedReason !== "PROHIBITED_ACTION"
        ? buildTamilNaduPathwayOrientation({
            question: minimizedQuestion,
            language,
            activeTrack: "tn_awareness",
            learnerStage: "zero_knowledge",
          })
        : null;
    if (bioFallback) {
      interpSelectedTools.push("bio_no_math_eligibility_orientation", "deterministic_interpreter_fallback");
      interpResolvedDirectReply = bioFallback.reply;
      interpPresentation = stripTneaFromAwarenessPresentation(bioFallback.presentation);
      interpStatusOverride = "REVIEWED_EDUCATIONAL";
      activeAnswerPolicy = "REVIEWED_EDUCATIONAL";
      interpExplanationSourceOverride = "REVIEWED_EDUCATIONAL";
      interpEvidenceCategoriesOverride = ["GENERAL_GUIDANCE", "UNKNOWN"];
    }
    // Entity Scope Invariant FIRST in Stage-1 fallback: unresolved institution never broadens into district cutoff lookup
    if (
      !interpResolvedDirectReply &&
      resolved.routed.route !== "BLOCKED_REQUEST" &&
      (m9Handoff?.explicitCollegeCodes.length ?? 0) === 0 &&
      (hasUnresolvedNamedInstitutionReference ||
        (adaptiveDistrictEntityResolution && !explicitDistrictDiscoveryForAdaptive))
    ) {
      interpResolvedAsClarification = true;
      interpSelectedTools.push("unresolved_institution_clarification", "deterministic_interpreter_fallback");
      interpResolvedDirectReply = language === "ta"
        ? "இந்தக் கல்லூரியை ஆளுகை செய்யப்பட்ட TNEA குறியீட்டுடன் உறுதிப்படுத்த முடியவில்லை; அதனால் வேறு மாவட்டக் கல்லூரிகளின் வரலாற்றுப் பதிவுகளை இதற்குப் பதிலாகக் காட்டவில்லை. முழுப் பெயர் அல்லது நான்கு இலக்க TNEA குறியீட்டைச் சொல்லுங்கள். தற்போதைய பட்டியல் மற்றும் தகவலுக்கு tneaonline.org-ஐப் பார்க்கவும்; விரும்பினால் பிற ஆளுகை செய்யப்பட்ட கல்லூரிகளை தனியாகத் தேடலாம்."
        : "I could not resolve this institution to a governed TNEA code, so I have not substituted historical rows from other colleges in its district. Please provide its full official name or four-digit TNEA code. Check the current official directory at tneaonline.org; if you want, we can separately explore other governed colleges. ";
      interpStatusOverride = "CLARIFICATION_REQUIRED";
      activeAnswerPolicy = "CLARIFICATION";
      interpExplanationSourceOverride = "DETERMINISTIC";
      interpRouteOverride = "DETERMINISTIC";
    }
    if (!interpResolvedDirectReply) {
      const legacyFallback = labelEarlyM9AnswerPolicy(
        request,
        handleNonExplanationOrLimit(request, resolved, providerMode, started, options, false)
      );
      if (legacyFallback) {
        return {
          ...legacyFallback,
          adaptiveTelemetry: {
            responseClassification: legacyFallback.responseStatus === "FALLBACK" ? "FALLBACK" : legacyFallback.responseStatus === "REVIEWED_EDUCATIONAL" ? "REVIEWED_EDUCATIONAL" : "DETERMINISTIC",
            interpretation: interpTelemetry,
            generation: {
              invoked: false,
              model: null,
              attempts: 0,
              succeeded: 0,
              failed: 0,
              inputTokens: 0,
              outputTokens: 0,
              latencyMs: 0,
              estimatedCostInr: 0,
              contribution: "NOT_INVOKED_DIRECT_OR_REVIEWED",
            },
            fallbackUsed: legacyFallback.responseStatus === "FALLBACK",
            fallbackReason: legacyFallback.fallbackSource ?? null,
            validatedIntent: null,
            selectedTools: ["deterministic_interpreter_fallback"],
            legacyOverrideDetected: false,
          },
        };
      }
    }
    // Try governed comparison BEFORE cutoff handoff when explicit colleges or non-multi-district comparison cues exist
    if (
      !interpResolvedDirectReply &&
      ((m9Handoff?.explicitCollegeCodes.length ?? 0) > 0 || (m9Handoff?.districts.length ?? 0) < 2)
    ) {
      const cmpFb = buildCollegeBranchComparison({
        question: rawQuestionForScope,
        language,
        priorContext: temporaryConversation.m9Search?.comparisonContext,
        includeInstitutionalSnapshots: false,
      });
      if (cmpFb.handled) {
        interpSelectedTools.push("college_branch_comparison", "deterministic_interpreter_fallback");
        interpResolvedDirectReply = cmpFb.reply;
        interpPresentation = cmpFb.presentation;
        interpResolvedAsComparison = true;
        interpResolvedAsClarification = Boolean(cmpFb.clarificationRequired);
        interpUpdatedComparisonContext = cmpFb.updatedContext ?? undefined;
        interpComparisonActions = cmpFb.actions ?? [];
        interpStatusOverride = cmpFb.clarificationRequired ? "CLARIFICATION_REQUIRED" : "DETERMINISTIC";
      }
    }
    if (!interpResolvedDirectReply && m9Handoff?.isCutoffOrCommunityQuery) {
      const effDistricts = m9Handoff.districts;
      if (effDistricts.length >= 2 && m9Handoff.branch) {
        const matchingColleges = Object.entries(COHORT_300_METADATA)
          .filter(([, m]) => {
            if (!effDistricts.some((d) => m.district.toLowerCase() === d.toLowerCase())) return false;
            if (m9Handoff.type === "GOVERNMENT") {
              return m.type === "GOVERNMENT" || m.type === "UNIVERSITY" || m.type === "CONSTITUENT";
            }
            if (m9Handoff.type && m.type !== m9Handoff.type) return false;
            return true;
          })
          .map(([code]) => code);
        const yearSel = extractRequestedYears(rawQuestionForScope, HISTORICAL_OBSERVATIONS.getAvailableYears());
        const govQuery: GovernedHistoricalQuery = {
          collegeCodes: matchingColleges,
          programmeCodes: [m9Handoff.branch],
          years: yearSel.years,
          unsupportedYears: yearSel.unsupportedYears,
          rounds: extractRequestedRounds(rawQuestionForScope, m9Handoff.quota ?? "GENERAL_ACADEMIC"),
          quota: m9Handoff.quota ?? "GENERAL_ACADEMIC",
          communities: m9Handoff.community ? [m9Handoff.community] : [],
          communityExplicit: Boolean(m9Handoff.community),
          language,
        };
        const govResult = retrieveGovernedHistoricalRecords(govQuery, HISTORICAL_OBSERVATIONS);
        interpSelectedTools.push("governed_historical_retrieval", "deterministic_interpreter_fallback");
        interpResolvedDirectReply = formatGovernedHistoricalReply(govResult, govQuery);
        interpPresentation = buildGovernedHistoricalPresentation(govResult, govQuery);
        interpResolvedAsHistorical = true;
        interpUpdatedHistoricalContext = {
          ...(matchingColleges.length > 0 ? { collegeCodes: matchingColleges } : {}),
          districts: effDistricts,
          ...(m9Handoff.type ? { institutionType: m9Handoff.type } : {}),
          branch: m9Handoff.branch,
          quota: govQuery.quota,
          years: govQuery.years,
          rounds: govQuery.rounds === "ALL" ? "ALL" : [...govQuery.rounds],
        };
      } else {
        const handoffCmp = buildM9CutoffHandoffReply(m9Handoff, language, rawQuestionForScope);
        interpSelectedTools.push("governed_cutoff_handoff", "deterministic_interpreter_fallback");
        interpResolvedDirectReply = handoffCmp;
      }
      interpStatusOverride = "DETERMINISTIC";
      activeAnswerPolicy = "GOVERNED_DETERMINISTIC";
    }
    if (!interpResolvedDirectReply) {
      const cmpFb = buildCollegeBranchComparison({
        question: rawQuestionForScope,
        language,
        priorContext: temporaryConversation.m9Search?.comparisonContext,
        includeInstitutionalSnapshots: false,
      });
      if (cmpFb.handled) {
        interpSelectedTools.push("college_branch_comparison", "deterministic_interpreter_fallback");
        interpResolvedDirectReply = cmpFb.reply;
        interpPresentation = cmpFb.presentation;
        interpResolvedAsComparison = true;
        interpResolvedAsClarification = Boolean(cmpFb.clarificationRequired);
        interpUpdatedComparisonContext = cmpFb.updatedContext ?? undefined;
        interpComparisonActions = cmpFb.actions ?? [];
        interpStatusOverride = cmpFb.clarificationRequired ? "CLARIFICATION_REQUIRED" : "DETERMINISTIC";
      }
    }
  }

  if (
    request.m9Mode &&
    interpTelemetry.succeeded === 0 &&
    !interpResolvedAsComparison &&
    !interpResolvedAsHistorical &&
    !interpResolvedDirectReply &&
    resolved.routed.route !== "BLOCKED_REQUEST" &&
    (hasUnresolvedNamedInstitutionReference ||
      (adaptiveDistrictEntityResolution && !explicitDistrictDiscoveryForAdaptive))
  ) {
    interpResolvedAsClarification = true;
    interpResolvedDirectReply = language === "ta"
      ? "இந்தக் கல்லூரியை ஆளுகை செய்யப்பட்ட TNEA குறியீட்டுடன் உறுதிப்படுத்த முடியவில்லை; அதனால் வேறு மாவட்டக் கல்லூரிகளின் வரலாற்றுப் பதிவுகளை இதற்குப் பதிலாகக் காட்டவில்லை. முழுப் பெயர் அல்லது நான்கு இலக்க TNEA குறியீட்டைச் சொல்லுங்கள். தற்போதைய பட்டியல் மற்றும் தகவலுக்கு tneaonline.org-ஐப் பார்க்கவும்; விரும்பினால் பிற ஆளுகை செய்யப்பட்ட கல்லூரிகளை தனியாகத் தேடலாம்."
      : "I could not resolve this institution to a governed TNEA code, so I have not substituted historical rows from other colleges in its district. Please provide its full official name or four-digit TNEA code. Check the current official directory at tneaonline.org; if you want, we can separately explore other governed colleges. ";
    interpTelemetry = { ...interpTelemetry, contribution: "ROUTED_UNRESOLVED_INSTITUTION_CLARIFICATION" };
  }

  if (needsAdaptiveComparisonScope && !interpResolvedAsComparison && !interpResolvedAsHistorical && !interpResolvedDirectReply) {
    const explicitAllOptionsScope =
      /\b(?:both|all|same\s+two)\b.{0,32}\b(?:options?|colleges?|branches?|choices?)\b|\b(?:same\s+two\s+(?:options?|colleges?|branches?|choices?)|both\s+of\s+them|both\s+colleges|both\s+options)\b|இரண்டிலும்|அதே\s*இரண்டு\s*(?:கல்லூரி|விருப்பம்)/i.test(rawQuestionForScope);
    const explicitQuotaOnComparison =
      /(?:7\.5\s*%?|government[- ]school\s+quota|govt\.?\s*school\s+quota|அரசுப்?\s*பள்ளி\s*ஒதுக்கீடு)/i.test(rawQuestionForScope);
    if ((explicitAllOptionsScope || explicitQuotaOnComparison) && activeComparisonContext?.options && activeComparisonContext.options.length >= 2) {
      const detCmp = buildCollegeBranchComparison({
        question: rawQuestionForScope,
        language,
        priorContext: activeComparisonContext,
        comparisonContextScope: "ALL_ACTIVE_OPTIONS",
        includeInstitutionalSnapshots: false,
      });
      if (detCmp.handled && !detCmp.clarificationRequired) {
        interpResolvedDirectReply = detCmp.reply;
        interpPresentation = detCmp.presentation;
        interpResolvedAsComparison = true;
        interpUpdatedComparisonContext = detCmp.updatedContext ?? activeComparisonContext;
        interpComparisonActions = detCmp.actions ?? [];
        interpTelemetry = { ...interpTelemetry, contribution: "DROVE_GOVERNED_COMPARISON" };
      }
    }
    if (!interpResolvedDirectReply) {
      interpResolvedAsClarification = true;
      interpResolvedDirectReply = language === "ta"
        ? "இந்த மாற்றத்தை ஒப்பீட்டில் எந்த விருப்பங்களுக்கு பயன்படுத்த வேண்டும்—முதல் கல்லூரி, இரண்டாவது கல்லூரி, அல்லது இரண்டிற்குமா?"
        : "Which comparison option should receive that change: the first college, the second college, or both?";
      interpTelemetry = { ...interpTelemetry, contribution: "SAFE_COMPARISON_SCOPE_CLARIFICATION" };
    }
  }

  if (interpResolvedDirectReply) {
    interpPresentation = attachComparisonNarrative(interpPresentation, interpResolvedDirectReply);
  }

  const recoverGovernedFallbackReply = (preferredComparisonResult: {
    readonly reply: string;
    readonly presentation?: MentorStructuredPresentation;
    readonly actions?: readonly MentorSiteAction[];
    readonly updatedContext?: MentorComparisonContext;
  } | null, allowExecutedDeterministic = false): {
    reply: string;
    presentation?: MentorStructuredPresentation;
    actions?: MentorSiteAction[];
  } | null => {
    if (!request.m9Mode) {
      return null;
    }
    if (!allowExecutedDeterministic && (selectedKnowledgeAnswer || interpResolvedDirectReply)) {
      return null;
    }
    const finalizeRecovery = (
      reply: string,
      presentation?: MentorStructuredPresentation,
      actions: readonly MentorSiteAction[] = []
    ) => {
      const requestedKnowledgeIds = executionContract?.obligations.requestedKnowledgeIds ?? extractRequestedKnowledgeUnitIds(rawQuestionForScope);
      const completeReply = completeRequestedOfficialKnowledge(reply, requestedKnowledgeIds, language);
      const recoveryPresentation = presentation ?? (requestedKnowledgeIds.length > 0
        ? buildGuidedPresentationFromReply(
            completeReply,
            language,
            executionContract?.task.activeTrack ?? (interpTrackBCrossStream ? "tn_awareness" : "tnea")
          )
        : undefined);
      return {
        reply: completeReply,
        presentation: requestedKnowledgeIds.length > 0 && recoveryPresentation?.kind === "guided_explanation"
          ? { ...recoveryPresentation, summary: completeReply }
          : recoveryPresentation,
        actions: [...actions],
      };
    };
    // A transport/provider failure must not erase a deterministic result that was
    // already executed from the same contract. Validator failures do not reuse it.
    if (allowExecutedDeterministic && interpResolvedDirectReply) {
      return finalizeRecovery(interpResolvedDirectReply, interpPresentation, interpComparisonActions);
    }
    if (executionContract?.obligations.preferredRecoveryMode === "SHORTLIST_DECISION") {
      const currentTurnOptions: MentorComparisonOptionState[] = executionContract.entities.effectiveTargetColleges.flatMap((collegeCode): MentorComparisonOptionState[] => {
        if (!COHORT_300_METADATA[collegeCode] || HISTORICAL_OBSERVATIONS.isCollegeHeld(collegeCode)) return [];
        const branchCodes = executionContract?.entities.effectiveBranchCodes ?? [];
        if (branchCodes.length === 0) return [{ collegeCode }];
        return branchCodes.flatMap((branchCode) => {
          const offering = findOfferingsForDiscipline(collegeCode, branchCode, HISTORICAL_OBSERVATIONS).offerings
            .find((item) => !HISTORICAL_OBSERVATIONS.isOfferingHeld(collegeCode, item.programmeCode));
          return offering ? [{ collegeCode, branchCode: offering.programmeCode }] : [];
        });
      });
      const shortlistRecovery = buildTneaDecisionReview({
        question: rawQuestionForScope,
        language,
        forceFromValidatedIntent: true,
        comparisonOptions: currentTurnOptions.length > 0 ? currentTurnOptions : activeComparisonContext?.options ?? [],
        shortlistIdsInOrder: governedWorkspace.shortlistIdsInOrder,
      });
      if (shortlistRecovery?.handled) {
        const requestedIdentityLines = currentTurnOptions.filter((option) => Boolean(option.collegeCode)).map((option) => {
          const collegeCode = option.collegeCode!;
          const college = COHORT_300_METADATA[collegeCode];
          const branch = option.branchCode ? formatM9BranchLabel(option.branchCode, language) : undefined;
          return `• ${college?.name ?? collegeCode}${branch ? ` — ${branch} (${option.branchCode})` : ""}`;
        });
        const reply = requestedIdentityLines.length > 0
          ? `${language === "ta" ? "இந்தக் கேள்வியில் நீங்கள் குறிப்பிட்ட, சரிபார்க்கப்பட்ட விருப்பங்கள்:" : "Verified options named in this request:"}\n${requestedIdentityLines.join("\n")}\n\n${shortlistRecovery.reply}`
          : shortlistRecovery.reply;
        return finalizeRecovery(reply, shortlistRecovery.presentation, shortlistRecovery.actions);
      }
    }
    if (executionContract?.obligations.preferredRecoveryMode === "TRACK_B_COMPOSED") {
      const trackBRecovery = composeTrackBGuidance({
        question: rawQuestionForScope,
        language,
        subjectEligibilityContext: executionContract.applicabilityConstraints.subjectEligibilityContext,
        resolvedPathwayIds: executionContract.requestedTopicsAndPathways.trackBPathwayIds,
      });
      if (trackBRecovery?.handled) {
        return finalizeRecovery(trackBRecovery.reply, trackBRecovery.presentation, trackBRecovery.actions);
      }
    }
    if (
      executionContract?.obligations.preferredRecoveryMode === "MULTI_KNOWLEDGE" &&
      executionContract.obligations.requestedKnowledgeIds.length >= 2
    ) {
      return finalizeRecovery(executionContract.obligations.requestedKnowledgeIds
          .map((id) => getOfficialKnowledgeText(id, language))
          .join("\n\n"));
    }
    if (preferredComparisonResult) {
      if (preferredComparisonResult.updatedContext) {
        interpUpdatedComparisonContext = preferredComparisonResult.updatedContext;
        interpResolvedAsComparison = true;
      }
      const needsAffordability = executionContract?.execution.requiredOperations.includes("AFFORDABILITY_GUIDANCE") ?? false;
      const budgetRecovery = needsAffordability
        ? buildStudentBudgetBreakdown({
            question: rawQuestionForScope,
            language,
            collegeCodes: executionContract?.entities.effectiveTargetColleges ?? [],
            priorComparisonOptions: interpUpdatedComparisonContext?.options ?? activeComparisonContext?.options,
          })
        : null;
      const budgetAppendix = budgetRecovery?.handled ? `\n\n${budgetRecovery.reply}` : "";
      return finalizeRecovery(
        `${preferredComparisonResult.reply}${budgetAppendix}`,
        preferredComparisonResult.presentation,
        [
          ...(preferredComparisonResult.actions ?? []),
          ...(budgetRecovery?.actions ?? []),
        ]
      );
    }
    const contractBranchCodes = [...new Set([
      ...(executionContract?.entities.effectiveBranchCodes ?? []),
      ...interpReconciledBranchCodes,
    ])].slice(0, 4);
    if (executionContract && contractBranchCodes.length > 0 && executionContract.obligations.preferredRecoveryMode !== "SHORTLIST_DECISION") {
      const nextStep = language === "ta"
        ? "அடுத்ததாக, நீங்கள் விரும்பும் விருப்பங்களின் தற்போதைய அதிகாரப்பூர்வ பாடத்திட்டங்களை ஒப்பிடுங்கள்."
        : "Next, compare the current official curriculum for the options you want to explore.";
      const intro = language === "ta"
        ? "நீங்கள் குறிப்பிட்ட ஒவ்வொரு பிரிவுக்கும் கிடைக்கும் பொதுவான, மதிப்பாய்வு செய்யப்பட்ட வழிகாட்டல்:"
        : "Reviewed general guidance for each branch you named:";
      const branchLines = contractBranchCodes.map((code) => {
        const profile = getBranchCareerProfile(code);
        const overview = llmPayload.branch_overviews?.find((item) => item.code === code)?.overview;
        const reviewedSummary = profile?.overview[language] ?? overview?.split(/\n+/).map((part) => part.trim()).find(Boolean);
        return reviewedSummary
          ? `• ${formatM9BranchLabel(code, language)} (${code}): ${reviewedSummary}`
          : `• ${formatM9BranchLabel(code, language)} (${code}): ${language === "ta" ? "மதிப்பாய்வு செய்யப்பட்ட பொதுவழிகாட்டல் இல்லை; அதிகாரப்பூர்வ பாடத்திட்டத்தைச் சரிபார்க்கவும்." : "No reviewed general guide is available here; check the official curriculum."}`;
      });
      const disclosureReserve = (executionContract.obligations.omittedRequestedProgrammeCount ?? 0) > 0 ? 190 : 0;
      const reply = enforceAnswerCompleteness({
        reply: `${intro}\n${branchLines.join("\n")}\n\n${nextStep}`,
        language,
        requestedBranchCodes: contractBranchCodes,
        branchOverviews: llmPayload.branch_overviews,
        directoryMatches: llmPayload.directory_matches,
        maxLength: Math.max(350, MAX_RESPONSE_LENGTH - disclosureReserve),
      });
      return finalizeRecovery(
        reply,
        executionContract.obligations.omittedRequestedProgrammeCount > 0 ||
        (!executionContract.execution.requiredOperations.includes("COLLEGE_PROGRAMME_COMPARISON") &&
          (activeComparisonContext?.options.length ?? 0) < 2)
          ? buildGuidedPresentationFromReply(reply, language, executionContract.task.activeTrack)
          : undefined,
        interpComparisonActions
      );
    }
    if (interpTrackBCrossStream || temporaryConversation.m9Search?.activeTrack === "tn_awareness" || isBiologyWithoutMathsQuestion(rawQuestionForScope)) {
      const recoveredOrientation = buildTamilNaduPathwayOrientation({
        question: minimizedQuestion,
        language,
        activeTrack: "tn_awareness",
        learnerStage: "zero_knowledge",
      });
      if (recoveredOrientation?.reply) {
        return finalizeRecovery(
          recoveredOrientation.reply,
          buildTrackBGroundedContext(rawQuestionForScope, language).presentation
        );
      }
    }
    const overviewBranchCodes = (llmPayload.branch_overviews ?? []).map((b) => b.code);
    const effectiveFallbackBranchCodes =
      interpReconciledBranchCodes.length > 0 ? interpReconciledBranchCodes : overviewBranchCodes;
    if (
      (llmPayload.branch_overviews?.length ?? 0) > 0 ||
      (llmPayload.directory_matches?.length ?? 0) > 0 ||
      (llmPayload.retrieved_knowledge?.length ?? 0) > 0
    ) {
      const practicalRecovery = buildM9PracticalGuidance({
        question: rawQuestionForScope,
        language,
        colleges: llmPayload.directory_matches ?? [],
        branchOverviews: llmPayload.branch_overviews ?? [],
        requestedBranchCodes: effectiveFallbackBranchCodes,
        hasUnresolvedCollegeReference: false,
        asksForOutcomes: /placement|placed|salary|package|recruiters?|internships?|labs?|laborator|projects?|fee|fees|budget|hostel|வேலைவாய்ப்பு|சம்பளம்|பயிற்சி|ஆய்வகம்|கட்டணம்|பட்ஜெட்|விடுதி/i.test(rawQuestionForScope),
      });
      if (practicalRecovery) {
        return finalizeRecovery(practicalRecovery.reply);
      }
      if ((llmPayload.branch_overviews?.length ?? 0) > 0) {
        const branchSummaryLines = (llmPayload.branch_overviews ?? [])
          .slice(0, 3)
          .map((b) => {
            const snippet = b.overview.split(/\n+/).filter(Boolean).join(" ").trim();
            return `• ${formatM9BranchLabel(b.code, language)}: ${snippet}`;
          });
        return finalizeRecovery(
          `${branchSummaryLines.join("\n")}\n\n${language === "ta" ? "கல்லூரி-குறிப்பிட்ட கட்டணம், ஆய்வக வசதி மற்றும் 2024–2026 முந்தைய ஒதுக்கீட்டுத் தரவை அதிகாரப்பூர்வத் தளத்தில் சரிபார்க்கவும்." : "Verify college-specific fees, laboratory facilities, and 2024–2026 historical observations on official portals before deciding."}`
        );
      }
    }
    return null;
  };

  const boundaryEligibilityLock =
    detectSubjectEligibilityContext(rawQuestionForScope) ?? temporaryConversation.m9Search?.subjectEligibilityContext;
  const enforceFinalPathwayApplicabilityBoundary = (candidate: {
    replyText: string;
    presentationData: MentorStructuredPresentation | undefined;
    actionsData: MentorSiteAction[];
    escalationData: OfficialEscalation | null;
    isNonFatalTransportFallback?: boolean;
  }): {
    safeReply: string;
    safePresentation: MentorStructuredPresentation | undefined;
    safeActions: MentorSiteAction[];
    safeEscalation: OfficialEscalation | null;
  } => {
    if (executionContract) {
      return enforceResponseConformanceBoundary({
        contract: executionContract,
        language,
        isNonFatalTransportFallback: candidate.isNonFatalTransportFallback,
        rawQuestion: rawQuestionForScope,
        candidate,
      });
    }
    const isBioNoMath =
      boundaryEligibilityLock === "BIO_NO_MATH" || isBiologyWithoutMathsQuestion(rawQuestionForScope);
    const isCommerceArts = boundaryEligibilityLock === "COMMERCE_ARTS";
    const isIneligibleForTnea = isBioNoMath || isCommerceArts;
    const isTrackBAwareness =
      isIneligibleForTnea ||
      temporaryConversation.m9Search?.activeTrack === "tn_awareness" ||
      interpTrackBCrossStream;
    const explicitNonEngineeringChoice =
      isTrackBAwareness &&
      (/\b(?:without\s+engineering|engineering\s+(?:venam|vendaam|vendam|illa|illama)|non[- ]engineering)\b|பொறியியல்\s*(?:வேண்டாம்|இல்லாமல்)/i.test(rawQuestionForScope) ||
        !/\b(?:engineering|tnea|b\.?\s*e|b\.?\s*tech)\b|பொறியியல்/i.test(rawQuestionForScope));
    const stripTneaPortalAccess = isIneligibleForTnea || explicitNonEngineeringChoice;
    let safeReply = candidate.replyText;
    if (stripTneaPortalAccess && /tneaonline\.org/i.test(safeReply) && /colleges\s*\/\s*choice\s*planner|அதிகாரப்பூர்வ\s*TNEA\s*விதிகள்|கல்லூரிப்\s*பட்டியல்\s*மற்றும்\s*கலந்தாய்வுத்\s*தகவல்களுக்கு/i.test(safeReply)) {
      safeReply = isBioNoMath
        ? (language === "ta"
            ? "கணிதம் இல்லாத உயிரியல் பாடப்பிரிவுக்கு, தமிழ்நாடு மருத்துவத் தேர்வு (tnmedicalselection.org), TNAU வேளாண்மை (tnau.ucanapply.com), அரசு கலை மற்றும் அறிவியல் (admissionportal.tngasa.in), மற்றும் பாலிடெக்னிக் (tnpoly.in) ஆகிய அதிகாரப்பூர்வத் தளங்களில் நேரடியாகத் தகுதியைச் சரிபார்க்கவும்."
            : "For Biology without Maths, verify current eligibility and admission notices directly on tnmedicalselection.org, tnau.ucanapply.com, admissionportal.tngasa.in, and tnpoly.in.")
        : isCommerceArts
          ? (language === "ta"
              ? "வணிகவியல் / கலைப் பிரிவுக்கு, அரசு கலை மற்றும் அறிவியல் கல்லூரிகள் (admissionportal.tngasa.in), சட்டப் படிப்புகள் (tndalu.ac.in), மற்றும் திறன் பயிற்சி (skilltraining.tn.gov.in) ஆகிய அதிகாரப்பூர்வத் தளங்களில் தகுதியைச் சரிபார்க்கவும்."
              : "For Commerce/Arts streams, verify current eligibility and applications directly on admissionportal.tngasa.in, www.tndalu.ac.in, and skilltraining.tn.gov.in.")
          : (language === "ta"
              ? "பொறியியல் அல்லாத படிப்புகளுக்கு tnmedicalselection.org, tnau.ucanapply.com, admissionportal.tngasa.in, tndalu.ac.in, மற்றும் tnpoly.in ஆகிய அதிகாரப்பூர்வத் தளங்களில் தகுதி மற்றும் சேர்க்கை விவரங்களைச் சரிபார்க்கவும்."
              : "For non-engineering pathways, verify current eligibility and admission details directly on tnmedicalselection.org, tnau.ucanapply.com, admissionportal.tngasa.in, www.tndalu.ac.in, and tnpoly.in.");
    }

    let safePresentation = candidate.presentationData;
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

    const safeActions = candidate.actionsData.filter((action) => {
      if (isTrackBAwareness && (action.actionKind === "REQUEST_FILTER_VIEW" || action.actionKind === "OPEN_SHORTLIST" || action.actionKind === "OPEN_COLLEGE")) {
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

    const safeEscalation =
      stripTneaPortalAccess && candidate.escalationData && /tneaonline\.org/i.test(candidate.escalationData.officialDestination)
        ? null
        : candidate.escalationData;

    return { safeReply, safePresentation, safeActions, safeEscalation };
  };

  let reservedExternalDispatch = false;
  const dispatchModel = activeProvider.name === "gemini" ? "gemini-3.5-flash-lite" : activeProvider.name;
  let genTelemetry = {
    invoked: false,
    model: null as string | null,
    attempts: 0,
    succeeded: 0,
    failed: 0,
    inputTokens: 0,
    outputTokens: 0,
    latencyMs: 0,
    estimatedCostInr: 0,
    contribution: "NOT_INVOKED_DIRECT_OR_REVIEWED",
  };
  try {
    const willInvokeExternalGen = !selectedKnowledgeAnswer && !localM9Fallback && !interpResolvedDirectReply;
    if (willInvokeExternalGen && options.resourceGuard) {
      const projectedIn = Math.max(400, Math.ceil(JSON.stringify(llmPayload).length / 4));
      options.resourceGuard.reserveBeforeDispatch({
        turnKey: turnBudgetKey,
        model: dispatchModel,
        projectedInputTokens: projectedIn,
        projectedOutputTokens: 450,
      });
      reservedExternalDispatch = true;
    }
    const genStart = Date.now();
    const result = interpResolvedDirectReply
      ? { reply: interpResolvedDirectReply }
      : await activeProvider.explain({ payload: llmPayload, groundingPacket });
    const genLat = Date.now() - genStart;
    if (willInvokeExternalGen) {
      const actualIn = result.usage?.inputTokens ?? Math.ceil(JSON.stringify(llmPayload).length / 4);
      const actualOut = result.usage?.outputTokens ?? Math.ceil(result.reply.length / 4);
      const genCost = reservedExternalDispatch && options.resourceGuard
        ? options.resourceGuard.recordSuccess(result.model ?? dispatchModel, actualIn, actualOut)
        : activeProvider.name === "gemini"
          ? estimateAdaptiveCostInr(result.model ?? dispatchModel, actualIn, actualOut)
          : 0;
      genTelemetry = {
        invoked: true,
        model: result.model ?? dispatchModel,
        attempts: 1,
        succeeded: 1,
        failed: 0,
        inputTokens: actualIn,
        outputTokens: actualOut,
        latencyMs: genLat,
        estimatedCostInr: genCost,
        contribution: activeProvider.name === "gemini" ? "LIVE_GROUNDED_EXPLANATION" : "MOCK_GROUNDED_EXPLANATION",
      };
    }
    const latencyMs = Date.now() - started;

    // Mandatory post-generation validation for ALL providers (zero bypass paths)
    let reply = result.reply;
    let responseStatus: MentorResponseStatus = interpResolvedDirectReply
      ? interpStatusOverride ?? (interpResolvedAsClarification ? "CLARIFICATION_REQUIRED" : "DETERMINISTIC")
      : selectedKnowledgeAnswer
        ? activeAnswerPolicy === "REVIEWED_EDUCATIONAL" ? "REVIEWED_EDUCATIONAL" : activeAnswerPolicy === "CLARIFICATION" ? "CLARIFICATION_REQUIRED" : "DETERMINISTIC"
        : localM9Fallback ? "FALLBACK" : activeProvider.name === "mock" ? "AI_ASSISTED_MOCK" : "AI_ASSISTED";
    let validationResult: "PASS" | "FALLBACK" = localM9Fallback && !selectedKnowledgeAnswer && !interpResolvedDirectReply ? "FALLBACK" : "PASS";
    let usedProvider: MentorResponse["provider"] = selectedKnowledgeAnswer || localM9Fallback || interpResolvedDirectReply ? "none" : activeProvider.name;
    let route: MentorResponse["route"] =
      interpRouteOverride ??
      (selectedKnowledgeAnswer || localM9Fallback || interpResolvedDirectReply ? "DETERMINISTIC" : activeProvider.name === "mock" ? "AI_EXPLANATION_MOCK" : "AI_EXPLANATION_PROVIDER");
    let explanationSource: ExplanationSource =
      interpResolvedDirectReply
        ? interpExplanationSourceOverride ?? "DETERMINISTIC"
        : activeAnswerPolicy === "REVIEWED_EDUCATIONAL" ? "REVIEWED_EDUCATIONAL" : selectedKnowledgeAnswer ? "DETERMINISTIC" : localM9Fallback ? "NONE" : activeProvider.name === "mock" ? "MOCK_PROVIDER" : "EXTERNAL_PROVIDER";
    let fallbackSource: MentorFallbackSource | null = localM9Fallback && !selectedKnowledgeAnswer && !interpResolvedDirectReply ? "OTHER" : null;
    let validatorError: { readonly category: string; readonly detail: string } | null = null;

    const groundedApprovedSnippets = selectedKnowledgeAnswer
      ? (llmPayload.branch_overviews ?? []).map((overview) => overview.overview)
      : [];
    const validatedExplanationLength = resolveGroundedResponseLimit(llmPayload);
    const explicitMultiQuestionRequest =
      /\b(?:comparison\s+questions?|questions?\s+to\s+ask|what\s+questions|give\s+me\s+\d*\s*questions)\b|கேள்வி(?:கள்)?\s*(?:கொடு|சொல்லு|கேட்க)/i.test(
        minimizedQuestion
      );
    try {
      // Keep strict factual and safety validation on every path, while scoping
      // approved branch-overview disclaimer wording and LLM-only style checks
      // away from deterministic/reviewed educational responses.
      const isDeterministicOrReviewed =
        Boolean(interpResolvedDirectReply) || selectedKnowledgeAnswer;
      if (interpResolvedDirectReply) {
        validateSafetyAndPrivacyInvariants(result.reply, language);
      }
      const validatedText = isDeterministicOrReviewed
        ? (selectedKnowledgeAnswer
            ? validateLlmReply(
                result.reply,
                validationPayload,
                groundedApprovedSnippets,
                [...(directorySearchPreview?.groundedNumbers ?? []), ...interpGroundedNumbers],
                validatedExplanationLength
              )
            : result.reply.trim())
        : validateLlmReply(
            result.reply,
            validationPayload,
            groundedApprovedSnippets,
            [...(directorySearchPreview?.groundedNumbers ?? []), ...interpGroundedNumbers],
            validatedExplanationLength
          );
      // Preserve clean line breaks for deterministic college-preview / governed replies after passing strict validation.
      reply =
        interpResolvedDirectReply || (directorySearchPreview && directorySearchPreview.lines.length > 0)
          ? result.reply.trim()
          : validatedText;
      if (!isDeterministicOrReviewed) {
        const maxQuestions = explicitMultiQuestionRequest ? 5 : 1;
        const nonBulletedProse = reply
          .split(/\n+/)
          .filter((line) => !/^\s*(?:•|\*|-|\d+[.)])\s+/.test(line))
          .join(" ");
        const trailingQuestionCount = (nonBulletedProse.match(/[?？]/g) ?? []).length;
        if (request.m9Mode && trailingQuestionCount > maxQuestions) {
          throw new UnsafeModelOutputError("Multiple follow-up questions", "OTHER_VALIDATOR_ERROR");
        }
        if (
          request.m9Mode &&
          reply
            .split(/[.!?]/)
            .some(
              (sentence) =>
                /first.year|year.one|முதல(?:ாம்)?\s*(வருட|ஆண்ட)/i.test(sentence) &&
                /teach|taught|கற்றுக்கொ|கற்பி/i.test(sentence) &&
                !/\b(?:not|cannot|ask|check|verify|whether|what)\b|முடியாது|இல்லை|கேட்க|சரிபார்க்க|என்ன/i.test(sentence)
            )
        ) {
          throw new UnsafeModelOutputError("Unsupported teaching sequence", "OTHER_VALIDATOR_ERROR");
        }
        if (
          request.m9Mode &&
          isBiologyWithoutMathsQuestion(minimizedQuestion) &&
          /\b(?:through\s+tnea|tnea\s+counselling|join\s+(?:b\.?\s*e|biomedical)|apply\s+for\s+tnea|can\s+join\s+b\.?\s*e)\b|(?:TNEA\s*வழியாக|TNEA\s*மூலம்).*(?:சேரலாம்|சேர\s*முடியும்)/i.test(reply) &&
          !/\b(?:may\s+not\s+apply|requires?\s+mathematics|not\s+eligible|do\s+not\s+assume|not\s+directly\s+eligible)\b|கணிதம்\s*அவசியம்|பொருந்தாமல்|சேர\s*முடியாது/i.test(reply)
        ) {
          throw new UnsafeModelOutputError("Unsupported TNEA eligibility claim for non-Maths Biology student", "OTHER_VALIDATOR_ERROR");
        }
      }
      // Deterministic Answer Completeness Guard (P02-T11 Closure & Release C):
      // Reserves budget within MAX_RESPONSE_LENGTH for every requested branch/college
      // across both AI-assisted and deterministic/reviewed paths, using concise structured
      // summaries when length pressure or single-branch fallback omits an option.
      if (
        request.m9Mode &&
        !interpResolvedDirectReply &&
        responseStatus !== "CLARIFICATION_REQUIRED" &&
        routed.blockedReason !== "PROHIBITED_ACTION"
      ) {
        const explicitTurnBranches = [
          ...new Set([
            ...interpReconciledBranchCodes,
            ...requestedM9Branches,
            ...detectM9EducationalBranchCodes(minimizedQuestion),
          ]),
        ];
        if (explicitTurnBranches.length >= 2) {
          reply = enforceAnswerCompleteness({
            reply,
            language,
            requestedBranchCodes: explicitTurnBranches,
            branchOverviews: llmPayload.branch_overviews,
            directoryMatches: llmPayload.directory_matches?.filter((college) =>
              executionContract?.entities.explicitTurnColleges.includes(college.college_code) ??
              detectM9ExplicitCollegeCodes(rawQuestionForScope).includes(college.college_code)),
            requireCareerGuidance:
              /\b(?:careers?|jobs?|work|higher\s+stud(?:y|ies))\b|வேலை|பணி|மேற்படிப்/i.test(rawQuestionForScope),
            maxLength: validatedExplanationLength,
          });
          if (!isDeterministicOrReviewed) {
            reply = validateLlmReply(
              reply, validationPayload, groundedApprovedSnippets,
              [...(directorySearchPreview?.groundedNumbers ?? []), ...interpGroundedNumbers],
              validatedExplanationLength
            );
          }
        }
      }
    } catch (valErr) {
      if (interpTrackBCrossStream && valErr instanceof UnsafeModelOutputError && valErr.category === "EVIDENCE_FIDELITY") {
        const trackBGrounding = buildTrackBGroundedContext(rawQuestionForScope, language);
        const recoveredOrientation = buildTamilNaduPathwayOrientation({
          question: minimizedQuestion,
          language,
          activeTrack: "tn_awareness",
          learnerStage: "zero_knowledge",
        });
        validationResult = "PASS";
        responseStatus = "REVIEWED_EDUCATIONAL";
        usedProvider = "none";
        route = "DETERMINISTIC";
        explanationSource = "REVIEWED_EDUCATIONAL";
        fallbackSource = null;
        validatorError = null;
        interpPresentation = trackBGrounding.presentation;
        reply =
          recoveredOrientation?.reply ??
          (language === "ta"
            ? "தமிழ்நாட்டில் உள்ள பிற கல்விப் பாதைகளின் தகுதி மற்றும் சேர்க்கை அறிவிப்புகளைக் கீழே உள்ள அதிகாரப்பூர்வ தளங்களில் சரிபார்க்கவும்."
            : "Verify current eligibility and admission details for these Tamil Nadu educational pathways directly on the official portals shown below.");
      } else {
        validationResult = "FALLBACK";
        responseStatus = "FALLBACK";
        usedProvider = selectedKnowledgeAnswer || localM9Fallback || interpResolvedDirectReply ? "none" : activeProvider.name;
        route = selectedKnowledgeAnswer || localM9Fallback || interpResolvedDirectReply ? "DETERMINISTIC" : activeProvider.name === "mock" ? "AI_EXPLANATION_MOCK" : "AI_EXPLANATION_PROVIDER";
        explanationSource = selectedKnowledgeAnswer
          ? m9AnswerPolicy === "REVIEWED_EDUCATIONAL" ? "REVIEWED_EDUCATIONAL" : "DETERMINISTIC"
          : localM9Fallback || interpResolvedDirectReply ? "NONE" : activeProvider.name === "mock" ? "MOCK_PROVIDER" : "EXTERNAL_PROVIDER";
        fallbackSource = "OUTPUT_VALIDATOR";
        validatorError =
          valErr instanceof UnsafeModelOutputError
            ? { category: valErr.category, detail: valErr.detail }
            : { category: "OTHER_VALIDATOR_ERROR", detail: "Output validation failed" };
        const recoveredInnerFallback = recoverGovernedFallbackReply(interpRecoveredComparisonResult);
        if (recoveredInnerFallback) {
          reply = recoveredInnerFallback.reply;
          if (recoveredInnerFallback.presentation) {
            interpPresentation = recoveredInnerFallback.presentation;
          }
          if ((recoveredInnerFallback.actions?.length ?? 0) > 0) {
            interpComparisonActions = recoveredInnerFallback.actions!;
          }
          recoveredGovernedSafeFallback = true;
        } else {
          reply = vettedFallbackReply();
        }
      }
    }

    if (
      request.m9Mode &&
      activeAnswerPolicy === "LLM_GROUNDED_EXPLANATION" &&
      validationResult === "PASS" &&
      (explanationSource === "EXTERNAL_PROVIDER" || explanationSource === "MOCK_PROVIDER") &&
      interpPresentation?.kind === "comparison_factors"
    ) {
      interpPresentation = {
        ...interpPresentation,
        summary: reply.trim(),
      };
    } else if (
      request.m9Mode &&
      activeAnswerPolicy === "LLM_GROUNDED_EXPLANATION" &&
      validationResult === "PASS" &&
      (explanationSource === "EXTERNAL_PROVIDER" || explanationSource === "MOCK_PROVIDER") &&
      !interpPresentation
    ) {
      const paragraphs = reply.trim().split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
      const summary = (paragraphs.shift() ?? reply.trim()).replace(/^\s*(?:[•▪▫‣◦●○]|[-*–—])+\s+/, "").trim();
      const approvedSources = (groundingPacket.retrievedKnowledge ?? [])
        .filter((item) => item.governanceState === "APPROVED")
        .map((item) => ({
          title: item.provenance.sourceName,
          locator: [item.provenance.sourceReference, item.provenance.pageOrSection].filter(Boolean).join(" · "),
          authority: item.provenance.publisher,
          cycle: item.effectiveYear === null ? undefined : String(item.effectiveYear),
        }));
      interpPresentation = {
        kind: "guided_explanation",
        track: executionContract?.task.activeTrack ?? temporaryConversation.m9Search?.activeTrack ?? "tnea",
        title: language === "ta" ? "வழிகாட்டல்" : "Guidance",
        summary,
        points: normalizeGuidedPoints(paragraphs),
        sources: approvedSources,
      };
    }

    if (willInvokeExternalGen && activeProvider.name !== "mock" && validationResult === "PASS") console.log(
      `mentor_provider_ok provider=${activeProvider.name} model=${result.model ?? "external"} latency_ms=${latencyMs} in_tokens=${result.usage?.inputTokens ?? "na"} out_tokens=${result.usage?.outputTokens ?? "na"} chars=${reply.length}`
    );

    const detectedEligForSave = detectSubjectEligibilityContext(rawQuestionForScope) ?? temporaryConversation.m9Search?.subjectEligibilityContext;
    const isExplicitNewResetForSave = Boolean(
      request.resetTopic ||
      interpSelectedTools.includes("context_reset")
    );
    const nextConv = commitTurnConversationState({
      baseConversation: temporaryConversation,
      requestM9Mode: request.m9Mode,
      responseStatus,
      isGovernedRecovery: recoveredGovernedSafeFallback,
      turnText: interpSessionTurnText ?? minimizedQuestion,
      replyText: interpSessionReplyText ?? reply,
      activeTrackUpdate: executionContract?.task.activeTrack,
      subjectEligibilityUpdate: detectedEligForSave,
      trackBPathwaysUpdate:
        executionContract?.task.activeTrack === "tn_awareness" && executionContract.requestedTopicsAndPathways.trackBPathwayIds.length > 0
          ? executionContract.requestedTopicsAndPathways.trackBPathwayIds
          : executionContract?.task.activeTrack === "tnea"
            ? null
            : undefined,
      comparisonContextUpdate:
        interpSuppressStaleSearch
          ? null
          : interpResolvedAsComparison || interpComparisonContextModified
            ? (interpUpdatedComparisonContext ?? null)
            : undefined,
      historicalContextUpdate:
        interpResolvedAsHistorical
          ? (interpUpdatedHistoricalContext ?? null)
          : interpSuppressStaleSearch
            ? null
            : undefined,
      explicitCollegeCodes:
        interpResolvedAsComparison && interpResolvedCollegeCodes.length > 0
          ? interpResolvedCollegeCodes
          : m9Handoff && m9Handoff.explicitCollegeCodes.length > 0
            ? m9Handoff.explicitCollegeCodes
            : undefined,
      activeTopicUpdate: interpActiveTopicOverride,
      districtWasReplaced: interpDistrictReplaced,
      suppressStaleSearch: interpSuppressStaleSearch,
      isExplicitNewTopicReset: isExplicitNewResetForSave,
      scrubSensitiveTurnText: false,
    });
    sessionStore.saveTurn(request.sessionId, nextConv);

    const isTrueFallback =
      responseStatus === "FALLBACK" &&
      !(explanationSource === "DETERMINISTIC" &&
        (activeAnswerPolicy === "GOVERNED_DETERMINISTIC" || activeAnswerPolicy === "UNKNOWN_VERIFICATION_REQUIRED"));
    const isUnresolvedClarification =
      responseStatus === "CLARIFICATION_REQUIRED" &&
      (interpTelemetry.contribution === "ROUTED_UNRESOLVED_INSTITUTION_CLARIFICATION" ||
        interpTelemetry.contribution === "ROUTED_ENTITY_CLARIFICATION" ||
        interpTelemetry.contribution === "CLARIFIED_UNVALIDATED_GOVERNED_IDENTITY" ||
        interpTelemetry.contribution === "ROUTED_PRIVACY_REENTRY_CLARIFICATION");

    // Validator/provider recovery can replace the generated prose. Restore any
    // explicitly requested, reviewed official knowledge from the same contract
    // before deriving the visible structured explanation.
    if (recoveredGovernedSafeFallback && executionContract?.obligations.requestedKnowledgeIds.length) {
      reply = completeRequestedOfficialKnowledge(
        reply,
        executionContract.obligations.requestedKnowledgeIds,
        language
      );
      if (!interpPresentation) {
        interpPresentation = buildGuidedPresentationFromReply(reply, language, executionContract.task.activeTrack);
      }
      if (interpPresentation.kind === "guided_explanation") {
        interpPresentation = { ...interpPresentation, summary: reply };
      }
    }

    const hasExplicitCollegeAndKnowledgeAnswer = Boolean(
      request.m9Mode &&
      responseStatus === "DETERMINISTIC" &&
      extractRequestedKnowledgeUnitIds(rawQuestionForScope).length > 0 &&
      !isStructuredComparisonCandidate(rawQuestionForScope) &&
      detectM9ExplicitCollegeCodes(rawQuestionForScope).some((code) =>
        Boolean(COHORT_300_METADATA[code]) && !HISTORICAL_OBSERVATIONS.isCollegeHeld(code)
      )
    );
    const rawPresentation: MentorStructuredPresentation | undefined =
      isTrueFallback || (responseStatus === "CLARIFICATION_REQUIRED" && !interpResolvedAsComparison)
        ? undefined
        : interpPresentation
          ? interpPresentation
          : request.m9Mode && (responseStatus === "REVIEWED_EDUCATIONAL" || responseStatus === "AI_ASSISTED" || responseStatus === "AI_ASSISTED_MOCK" || hasExplicitCollegeAndKnowledgeAnswer)
            ? buildGuidedPresentationFromReply(
                reply,
                language,
                hasExplicitCollegeAndKnowledgeAnswer
                  ? "tnea"
                  : executionContract?.task.activeTrack ?? temporaryConversation.m9Search?.activeTrack ?? "tnea"
              )
            : undefined;
    const rawActions = buildSafeMentorActions(governedWorkspace, language, {
      includeOfficialGuidance: isTrueFallback || Boolean(interpOfficialEscalationOverride),
      includeShortlist:
        temporaryConversation.m9Search?.activeTrack !== "tn_awareness" &&
        !interpTrackBCrossStream &&
        !interpSuppressStaleSearch &&
        !isTrueFallback &&
        responseStatus !== "CLARIFICATION_REQUIRED" &&
        (governedWorkspace.shortlistIdsInOrder.length > 0 ||
          isExplicitTneaDecisionRequest(rawQuestionForScope) ||
          Boolean(executionContract?.obligations.mustIncludeShortlistReview)),
      includeReset: temporaryConversation.turnCount >= 1,
      extraActions:
        isTrueFallback
          ? []
          : responseStatus === "CLARIFICATION_REQUIRED"
            ? (
                isUnresolvedClarification
                  ? [...interpComparisonActions]
                  : [...extraM9Actions.filter((a) => a.actionKind !== "REQUEST_FILTER_VIEW"), ...interpComparisonActions]
              )
            : [...(interpSuppressStaleSearch && !recoveredGovernedSafeFallback ? [] : extraM9Actions), ...interpComparisonActions],
    }).filter((action) =>
      ((temporaryConversation.m9Search?.activeTrack !== "tn_awareness" && !interpTrackBCrossStream && (!interpSuppressStaleSearch || recoveredGovernedSafeFallback)) ||
        (action.actionKind !== "REQUEST_FILTER_VIEW" && action.actionKind !== "OPEN_SHORTLIST" && action.actionKind !== "OPEN_COLLEGE")) &&
      ((!isEducationalTradeoffQuestion && !isTrueFallback && responseStatus !== "CLARIFICATION_REQUIRED") ||
        action.actionKind !== "REQUEST_FILTER_VIEW")
    );
    const boundedFinal = enforceFinalPathwayApplicabilityBoundary({
      replyText: reply,
      presentationData: rawPresentation,
      actionsData: rawActions,
      escalationData: interpOfficialEscalationOverride ?? null,
    });
    reply = boundedFinal.safeReply;

    const res: MentorResponse = {
      status: interpStatusCodeOverride ?? "ok",
      responseStatus,
      mentorMode: providerMode,
      providerMode,
      explanationSource,
      answerPolicy: activeAnswerPolicy,
      ...(interpEvidenceCategoriesOverride
        ? { evidenceCategories: interpEvidenceCategoriesOverride }
        : m9PracticalGuidance
          ? { evidenceCategories: m9PracticalGuidance.evidenceCategories }
          : {
              evidenceCategories: activeAnswerPolicy === "REVIEWED_EDUCATIONAL" || activeAnswerPolicy === "LLM_GROUNDED_EXPLANATION"
                ? ["GENERAL_GUIDANCE" as const]
                : activeAnswerPolicy === "UNKNOWN_VERIFICATION_REQUIRED"
                  ? ["UNKNOWN" as const]
                  : activeAnswerPolicy === "GOVERNED_DETERMINISTIC"
                    ? ["VERIFIED" as const]
                    : [],
            }),
      provider: usedProvider,
      route,
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply,
      ...(boundedFinal.safePresentation ? { presentation: boundedFinal.safePresentation } : {}),
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: boundedFinal.safeActions,
      ...(request.m9Mode && m9Handoff && !isTrueFallback
        ? {
            suggestedFollowUps: buildContextualFollowUps({
              signal: m9Handoff,
              question: minimizedQuestion,
              separated,
              language,
              turnCount: nextConv.turnCount,
              sessionStore,
              sessionId: request.sessionId,
            }),
          }
        : {}),
      officialEscalation: boundedFinal.safeEscalation,
      conversationState: nextConv,
      groundingPacket,
      fallbackSource,
      validatorError,
      adaptiveTelemetry: {
        responseClassification:
          responseStatus === "FALLBACK"
            ? "FALLBACK"
            : explanationSource === "EXTERNAL_PROVIDER"
              ? "AI_LIVE"
              : explanationSource === "MOCK_PROVIDER"
                ? "AI_MOCK"
                : explanationSource === "REVIEWED_EDUCATIONAL"
                  ? "REVIEWED_EDUCATIONAL"
                  : "DETERMINISTIC",
        interpretation: interpTelemetry,
        generation: genTelemetry,
        fallbackUsed: responseStatus === "FALLBACK",
        fallbackReason: fallbackSource ?? null,
        validatedIntent: interpValidatedIntent,
        selectedTools: interpSelectedTools,
        legacyOverrideDetected: false,
        planToolAligned: interpSelectedTools.length > 0 || !interpTelemetry.invoked,
        planDiscrepancy: interpTelemetry.invoked && interpSelectedTools.length === 0 ? "NO_GOVERNED_TOOL_RECORDED" : null,
      },
      ...m9EffectivePayload,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: providerMode,
      provider: res.provider,
      response_status: responseStatus,
      validation_result: validationResult,
      retrieval_status: groundingPacket.retrievalStatus,
      fallback_source: fallbackSource,
      validator_category: validatorError?.category ?? null,
      provider_status: localM9Fallback ? "LOCAL_VETTED_FALLBACK" : validationResult === "FALLBACK" ? "VALIDATOR_FALLBACK" : "OK",
      latency_ms: latencyMs,
    });
    return res;
  } catch (err) {
    if (reservedExternalDispatch && !(err instanceof AdaptiveResourceLimitError)) {
      options.resourceGuard?.recordFailure(dispatchModel);
    }
    const safeReason = err instanceof Error ? err.name : "provider_error";
    const httpMatch = err instanceof Error ? err.message.match(/Gemini staging HTTP (\d{3})/) : null;
    const safeHttpDetail =
      httpMatch && err instanceof Error
        ? err.message
            .replace(/AIza[0-9A-Za-z_-]+/g, "[redacted]")
            .replace(/[\r\n]+/g, " ")
            .slice(0, 120)
        : null;
    console.warn(
      `mentor_provider_fallback reason=${safeReason}${httpMatch ? ` http_status=${httpMatch[1]}` : ""}${safeHttpDetail ? ` detail="${safeHttpDetail}"` : ""}`
    );
    const fallbackSource: MentorFallbackSource =
      err instanceof UnsafeModelOutputError
        ? "OUTPUT_VALIDATOR"
        : err instanceof Error &&
            (err.name === "AbortError" || /timeout/i.test(err.message))
          ? "PROVIDER_TIMEOUT"
          : err instanceof SyntaxError ||
              (err instanceof Error &&
                /malformed|empty_response|invalid.*json/i.test(err.message))
            ? "MALFORMED_PROVIDER_OUTPUT"
            : err instanceof Error &&
                /http|status|fetch|network|rate_limit|\b(?:429|5\d\d)\b/i.test(
                  err.message
                )
              ? "PROVIDER_HTTP_ERROR"
              : "ORCHESTRATION";
    const validatorError =
      err instanceof UnsafeModelOutputError
        ? { category: err.category, detail: err.detail ?? err.message }
        : null;
    let recoveredOuterFallback = useAuthoritativeAdaptive
      ? recoverGovernedFallbackReply(interpRecoveredComparisonResult, !(err instanceof UnsafeModelOutputError))
      : null;
    const recoveryCollegeCodes = [...new Set([
      ...interpResolvedCollegeCodes,
      ...(m9Handoff?.explicitCollegeCodes ?? []),
    ])];
    const recoveryComparisonContext = interpUpdatedComparisonContext ?? activeComparisonContext;
    const recoveryBranchCodes = [...new Set([
      ...requestedM9Branches,
      ...interpReconciledBranchCodes,
      ...(recoveryComparisonContext?.options ?? []).flatMap((option) => option.branchCode ? [option.branchCode] : []),
    ])];
    if (
      useAuthoritativeAdaptive &&
      (recoveryCollegeCodes.length >= 2 || recoveryBranchCodes.length >= 2) &&
      !recoveredOuterFallback?.presentation
    ) {
      const comparisonRecovery = buildCollegeBranchComparison({
        question: rawQuestionForScope,
        language,
        priorContext: recoveryComparisonContext,
        resolvedCollegeCodes: recoveryCollegeCodes,
        resolvedBranchCodes: recoveryBranchCodes,
        comparisonContextScope: recoveryComparisonContext ? "ALL_ACTIVE_OPTIONS" : "UNSPECIFIED",
        includeInstitutionalSnapshots: true,
        forceComparison: true,
      });
      if (comparisonRecovery.handled && !comparisonRecovery.clarificationRequired) {
        interpUpdatedComparisonContext = comparisonRecovery.updatedContext ?? recoveryComparisonContext;
        interpResolvedAsComparison = true;
        interpComparisonActions = comparisonRecovery.actions ?? interpComparisonActions;
        const compactComparisonReply = buildBoundedComparisonRecoveryReply(comparisonRecovery.presentation, language);
        recoveredOuterFallback = {
          reply: compactComparisonReply ?? comparisonRecovery.reply,
          presentation: comparisonRecovery.presentation,
          actions: [
            ...(recoveredOuterFallback?.actions ?? []),
            ...(comparisonRecovery.actions ?? []),
          ],
        };
      }
    }
    if (recoveredOuterFallback?.presentation && recoveredOuterFallback.reply.length > MAX_GROUNDED_COMPARISON_EXPLANATION_LENGTH) {
      const compactReply = buildBoundedComparisonRecoveryReply(recoveredOuterFallback.presentation, language);
      if (compactReply) recoveredOuterFallback = { ...recoveredOuterFallback, reply: compactReply };
    }
    const rawOuterFallback =
      recoveredOuterFallback?.reply ??
      (request.m9Mode && useAuthoritativeAdaptive
        ? vettedFallbackReply()
        : request.m9Mode && !selectedKnowledgeAnswer
          ? language === "ta"
            ? "தற்போது AI விளக்கச் சேவை தற்காலிகமாகக் கிடைக்கவில்லை (அதிக கோரிக்கை அல்லது இணைப்புத் தாமதம்). சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்; அதிகாரப்பூர்வ TNEA விதிகள், கல்லூரிப் பட்டியல் மற்றும் கலந்தாய்வுத் தகவல்களுக்கு tneaonline.org தளத்தைப் பார்க்கவும்."
            : "Live AI explanation is temporarily unavailable right now (service busy or timeout). Please try again shortly, or use the Colleges / Choice Planner tabs and tneaonline.org for verified TNEA information."
          : vettedFallbackReply());
    const rawOuterActions = [
      ...buildSafeMentorActions(governedWorkspace, language, {
      includeOfficialGuidance: true,
      includeReset: temporaryConversation.turnCount >= 1,
      }),
      ...interpComparisonActions,
      ...(recoveredOuterFallback?.actions ?? []),
    ].filter((action, index, all) => all.findIndex((candidate) =>
      candidate.actionKind === action.actionKind && JSON.stringify(candidate.payload) === JSON.stringify(action.payload)
    ) === index);
    const rawOuterEscalation: OfficialEscalation = {
      reason: "PROVIDER_FAILURE",
      officialSourceType: "TNEA_PORTAL",
      officialDestination: "https://www.tneaonline.org/",
      explanation:
        language === "ta"
          ? "அதிகாரப்பூர்வ தகவலுக்கு tneaonline.org தளத்தைப் பார்க்கவும்."
          : "Refer to tneaonline.org for official information.",
    };
    const boundedOuterFallback = enforceFinalPathwayApplicabilityBoundary({
      replyText: rawOuterFallback,
      presentationData: recoveredOuterFallback?.presentation ?? interpPresentation,
      actionsData: rawOuterActions,
      escalationData: rawOuterEscalation,
      isNonFatalTransportFallback: !(err instanceof UnsafeModelOutputError),
    });
    const fallback = boundedOuterFallback.safeReply;
    const nextConv = commitTurnConversationState({
      baseConversation: temporaryConversation,
      requestM9Mode: request.m9Mode,
      responseStatus: "FALLBACK",
      isGovernedRecovery: Boolean(recoveredOuterFallback),
      turnText: interpSessionTurnText ?? minimizedQuestion,
      replyText: interpSessionReplyText ?? fallback,
      activeTrackUpdate: recoveredOuterFallback ? executionContract?.task.activeTrack : undefined,
      subjectEligibilityUpdate:
        detectSubjectEligibilityContext(rawQuestionForScope) ?? temporaryConversation.m9Search?.subjectEligibilityContext,
      trackBPathwaysUpdate:
        recoveredOuterFallback && executionContract?.task.activeTrack === "tn_awareness" && executionContract.requestedTopicsAndPathways.trackBPathwayIds.length > 0
          ? executionContract.requestedTopicsAndPathways.trackBPathwayIds
          : recoveredOuterFallback && executionContract?.task.activeTrack === "tnea"
            ? null
            : undefined,
      comparisonContextUpdate:
        recoveredOuterFallback
          ? (interpSuppressStaleSearch
              ? null
              : interpResolvedAsComparison || interpComparisonContextModified
                ? (interpUpdatedComparisonContext ?? null)
                : undefined)
          : undefined,
      historicalContextUpdate:
        recoveredOuterFallback
          ? (interpResolvedAsHistorical
              ? (interpUpdatedHistoricalContext ?? null)
              : interpSuppressStaleSearch
                ? null
                : undefined)
          : undefined,
      activeTopicUpdate: recoveredOuterFallback ? interpActiveTopicOverride : undefined,
      suppressStaleSearch: Boolean(recoveredOuterFallback && interpSuppressStaleSearch),
      scrubSensitiveTurnText: Boolean(recoveredOuterFallback),
    });
    sessionStore.saveTurn(request.sessionId, nextConv);
    const res: MentorResponse = {
      status: "ok",
      responseStatus: "FALLBACK",
      mentorMode: providerMode,
      providerMode,
      explanationSource: recoveredOuterFallback ? "DETERMINISTIC" : "MOCK_PROVIDER",
      provider: recoveredOuterFallback ? "none" : "mock",
      route: recoveredOuterFallback ? "DETERMINISTIC" : "AI_EXPLANATION_MOCK",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: fallback,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: boundedOuterFallback.safeActions,
      ...(request.m9Mode && m9Handoff
        ? {
            suggestedFollowUps: buildContextualFollowUps({
              signal: m9Handoff,
              question: minimizedQuestion,
              separated,
              language,
              turnCount: nextConv.turnCount,
              sessionStore,
              sessionId: request.sessionId,
            }),
          }
        : {}),
      ...(boundedOuterFallback.safeEscalation ? { officialEscalation: boundedOuterFallback.safeEscalation } : {}),
      conversationState: nextConv,
      ...(boundedOuterFallback.safePresentation ? { presentation: boundedOuterFallback.safePresentation } : {}),
      groundingPacket,
      fallbackSource,
      validatorError,
      adaptiveTelemetry: {
        responseClassification: "FALLBACK",
        interpretation: interpTelemetry,
        generation: {
          ...genTelemetry,
          failed: reservedExternalDispatch ? 1 : genTelemetry.failed,
          contribution: reservedExternalDispatch ? `FAILED_SAFE_FALLBACK:${safeReason}` : genTelemetry.contribution,
        },
        fallbackUsed: true,
        fallbackReason: fallbackSource ?? null,
        validatedIntent: interpValidatedIntent,
        selectedTools: interpSelectedTools,
        legacyOverrideDetected: false,
      },
      ...m9EffectivePayload,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: providerMode,
      provider: res.provider,
      response_status: "FALLBACK",
      validation_result: "FALLBACK",
      retrieval_status: groundingPacket.retrievalStatus,
      fallback_source: fallbackSource,
      validator_category: validatorError?.category ?? null,
      provider_status: safeReason,
      latency_ms: Date.now() - started,
    });
    return res;
  }
}

export {
  AdaptiveResourceGuard,
  AdaptiveResourceLimitError,
  createGeminiAdaptiveInterpreter,
  detectSensitiveReentryReference,
  scrubSensitiveInputsForLlm,
  validateAndSanitizeInterpretation,
  type AdaptiveInterpreterProvider,
} from "./adaptive-orchestration.ts";

/** Resolve one reviewed, non-sensitive offer before normal intent routing. */
export async function explainWithMentorAsync(
  request: MentorRequest,
  options: ExplainWithMentorOptions = {}
): Promise<MentorResponse> {
  const store = options.sessionStore ?? defaultMentorSessionStore;
  const pending = request.m9Mode && request.sessionId && !request.resetTopic
    ? store.pendingOffer(request.sessionId) : null;
  const offer = pending?.page === request.activePage ? pending : null;
  const kind = request.m9Mode ? offeredReplyKind(request.question ?? "") : "OTHER";
  if (request.sessionId && request.m9Mode) store.setPendingOffer(request.sessionId, null);
  const resolvedRequest = kind === "ACCEPT" && offer
    ? { ...request, question: reviewedOfferQuestion(offer.topic, request.language === "ta" ? "ta" : "en") }
    : request;
  const response = await explainWithMentorCore(resolvedRequest, options);
  if (request.m9Mode && request.sessionId && !request.resetTopic && kind !== "DECLINE" &&
      !(offer && kind === "OTHER") && response.status === "ok" &&
      response.responseStatus !== "FALLBACK") {
    const nextOffer = detectReviewedOffer(response.reply);
    if (!(offer && kind === "ACCEPT" && nextOffer?.topic === offer.topic))
      store.setPendingOffer(request.sessionId, nextOffer ? { ...nextOffer, page: request.activePage } : null);
  }
  if (!response.adaptiveTelemetry) {
    const classification =
      response.responseStatus === "FALLBACK"
        ? "FALLBACK"
        : response.explanationSource === "EXTERNAL_PROVIDER"
          ? "AI_LIVE"
          : response.explanationSource === "MOCK_PROVIDER"
            ? "AI_MOCK"
            : response.responseStatus === "REVIEWED_EDUCATIONAL" || response.explanationSource === "REVIEWED_EDUCATIONAL"
              ? "REVIEWED_EDUCATIONAL"
              : "DETERMINISTIC";
    return {
      ...response,
      adaptiveTelemetry: {
        responseClassification: classification,
        interpretation: {
          invoked: false,
          model: null,
          attempts: 0,
          succeeded: 0,
          failed: 0,
          inputTokens: 0,
          outputTokens: 0,
          latencyMs: 0,
          estimatedCostInr: 0,
          contribution: "NOT_NEEDED_EARLY_DETERMINISTIC_OR_REVIEWED",
        },
        generation: {
          invoked: false,
          model: null,
          attempts: 0,
          succeeded: 0,
          failed: 0,
          inputTokens: 0,
          outputTokens: 0,
          latencyMs: 0,
          estimatedCostInr: 0,
          contribution: "NOT_INVOKED_DIRECT_OR_REVIEWED",
        },
        fallbackUsed: response.responseStatus === "FALLBACK",
        fallbackReason: response.fallbackSource ?? null,
      },
    };
  }
  return response;
}
