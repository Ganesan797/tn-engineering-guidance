import { buildLlmContextPayload, resolveBoundedContext } from "./context-resolver.ts";
import { appendConversationTurn, buildSeparatedMentorContext } from "./conversation-state.ts";
import { buildSafeMentorActions } from "./action-validator.ts";
import { GeminiStagingMentorProvider } from "./gemini-staging-provider.ts";
import { buildMentorGroundingPacket } from "./grounding-packet.ts";
import { MockMentorProvider } from "./mock-provider.ts";
import { validateLlmReply } from "./output-validator.ts";
import {
  getAiIdentityDisclosure,
  getSourceProvenanceLabel,
  minimizeQuestionText,
  resolveMentorConfig,
} from "./policy.ts";
import { routeMentorRequest, type RoutedDecision } from "./router.ts";
import {
  MAX_CONVERSATION_TURNS,
  MAX_QUESTION_LENGTH,
  type MentorProvider,
  type MentorRequest,
  type MentorResponse,
  type MentorResponseStatus,
  type OfficialEscalation,
} from "./types.ts";

export * from "./types.ts";
export * from "./policy.ts";
export * from "./context-resolver.ts";
export * from "./router.ts";
export * from "./mock-provider.ts";
export * from "./faq-registry.ts";
export * from "./output-validator.ts";
export * from "./gemini-staging-provider.ts";
export * from "./conversation-state.ts";
export * from "./grounding-packet.ts";
export * from "./action-validator.ts";

export interface MentorOperationalEvent {
  readonly mentor_route: MentorResponse["route"];
  readonly mentor_status: MentorResponse["status"];
  readonly mentor_mode: MentorResponse["mentorMode"];
  readonly response_status?: MentorResponseStatus;
  readonly validation_result?: "PASS" | "FALLBACK" | "BYPASS";
  readonly latency_ms?: number;
}

export interface ExplainWithMentorOptions {
  readonly env?: Record<string, string | undefined>;
  readonly provider?: MentorProvider;
  readonly geminiProvider?: GeminiStagingMentorProvider;
  readonly onEvent?: (event: MentorOperationalEvent) => void;
}

export function explainWithMentor(
  request: MentorRequest,
  options: ExplainWithMentorOptions = {}
): MentorResponse {
  const language = request.language === "en" ? "en" : "ta";
  const disclosure = getAiIdentityDisclosure(language);
  const provenance = getSourceProvenanceLabel(language);
  const config = resolveMentorConfig(options.env);

  if (config.configError) {
    const res: MentorResponse = {
      status: "blocked",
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
    };
    options.onEvent?.({ mentor_route: res.route, mentor_status: res.status, mentor_mode: "MOCK_ONLY" });
    return res;
  }

  if (!config.enabled) {
    const res: MentorResponse = {
      status: "disabled",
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
    };
    options.onEvent?.({ mentor_route: res.route, mentor_status: res.status, mentor_mode: "MOCK_ONLY" });
    return res;
  }

  const rawQuestion = String(request.question ?? "");
  if (rawQuestion.length > MAX_QUESTION_LENGTH) {
    const res: MentorResponse = {
      status: "error",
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
    };
    options.onEvent?.({ mentor_route: res.route, mentor_status: res.status, mentor_mode: "MOCK_ONLY" });
    return res;
  }

  const started = Date.now();
  const minimizedQuestion = minimizeQuestionText(rawQuestion);
  const context = resolveBoundedContext({ ...request, language });
  const separated = buildSeparatedMentorContext(request, context, minimizedQuestion);
  const { governedWorkspace, temporaryConversation } = separated;
  const routed = routeMentorRequest(request, minimizedQuestion, context);

  // Bounded conversation turn limit check (max 3 conversational AI turns per topic;
  // deterministic, canonical, blocked, and official-escalation routes still execute safely)
  if (routed.route === "AI_EXPLANATION_MOCK" && temporaryConversation.turnCount >= MAX_CONVERSATION_TURNS && !request.resetTopic) {
    const limitReply =
      language === "ta"
        ? "இந்தத் தலைப்பிற்கான 3 கேள்வி-பதில் வரம்பு முடிந்தது. சுருக்கமாக: மேலே உள்ள ஆளுகை செய்யப்பட்ட தரவு மட்டுமே அதிகாரப்பூர்வமானது. தொடர 'புதிய கேள்வி தொடங்கவும்' என்பதைக் கிளிக் செய்யவும்."
        : "This topic reached the 3-turn limit. Summary: only the governed data above is authoritative. Click 'Start a new topic' or use the deterministic tools below.";
    const res: MentorResponse = {
      status: "ok",
      responseStatus: "CLARIFICATION_REQUIRED",
      mentorMode: "MOCK_ONLY",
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
      conversationState: temporaryConversation,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: "MOCK_ONLY",
      response_status: res.responseStatus,
      validation_result: "BYPASS",
      latency_ms: Date.now() - started,
    });
    return res;
  }

  const mapRouteToStatus = (decision: RoutedDecision): MentorResponseStatus => {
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
  };

  const buildEscalation = (decision: RoutedDecision): OfficialEscalation | null => {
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
  };

  if (routed.route !== "AI_EXPLANATION_MOCK") {
    const isValidationError = routed.blockedReason === "CONTEXT_VALIDATION_ERROR";
    const status: MentorResponse["status"] = isValidationError
      ? "error"
      : routed.route === "BLOCKED_REQUEST"
      ? "blocked"
      : "ok";
    const responseStatus = mapRouteToStatus(routed);
    const officialEscalation = buildEscalation(routed);
    const replyText = routed.canonicalAnswer ?? "";
    const res: MentorResponse = {
      status,
      responseStatus,
      mentorMode: "MOCK_ONLY",
      provider: "none",
      route: routed.route,
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: replyText,
      contextCount: context.selected_evidence.length,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, {
        includeOfficialGuidance: responseStatus === "OFFICIAL_ESCALATION" || responseStatus === "INSUFFICIENT_EVIDENCE",
        includeReset: temporaryConversation.turnCount >= 1,
      }),
      officialEscalation,
      conversationState: appendConversationTurn(temporaryConversation, minimizedQuestion, replyText, responseStatus),
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: "MOCK_ONLY",
      response_status: responseStatus,
      validation_result: "BYPASS",
      latency_ms: Date.now() - started,
    });
    return res;
  }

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
    try {
      reply = validateLlmReply(rawReply, llmPayload);
    } catch {
      validationResult = "FALLBACK";
      responseStatus = "FALLBACK";
      reply = new MockMentorProvider().explain(context, "");
    }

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
      conversationState: appendConversationTurn(temporaryConversation, minimizedQuestion, reply, responseStatus),
      groundingPacket,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: "MOCK_ONLY",
      response_status: responseStatus,
      validation_result: validationResult,
      latency_ms: Date.now() - started,
    });
    return res;
  } catch {
    const fallbackReply =
      language === "ta"
        ? "தற்போது விளக்கம் உருவாக்க முடியவில்லை. கீழே உள்ள அதிகாரப்பூர்வத் தரவைப் பார்க்கவும்."
        : "Explanation is temporarily unavailable. Please refer to the governed data directly.";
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
      suggestedActions: buildSafeMentorActions(governedWorkspace, language, { includeOfficialGuidance: true }),
      officialEscalation: {
        reason: "PROVIDER_FAILURE",
        officialSourceType: "TNEA_PORTAL",
        officialDestination: "https://www.tneaonline.org/",
        explanation:
          language === "ta"
            ? "அதிகாரப்பூர்வ தகவலுக்கு tneaonline.org தளத்தைப் பார்க்கவும்."
            : "Refer to tneaonline.org for official information.",
      },
      conversationState: appendConversationTurn(temporaryConversation, minimizedQuestion, fallbackReply, "FALLBACK"),
      groundingPacket,
    };
    options.onEvent?.({
      mentor_route: res.route,
      mentor_status: res.status,
      mentor_mode: "MOCK_ONLY",
      response_status: "FALLBACK",
      validation_result: "FALLBACK",
      latency_ms: Date.now() - started,
    });
    return res;
  }
}

let sharedGeminiProvider: GeminiStagingMentorProvider | null = null;
let sharedGeminiKey = "";

export async function explainWithMentorAsync(
  request: MentorRequest,
  options: ExplainWithMentorOptions = {}
): Promise<MentorResponse> {
  const env =
    options.env ??
    ((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {});
  const config = resolveMentorConfig(env);

  if (config.configError || !config.enabled || config.provider !== "gemini") {
    return explainWithMentor(request, options);
  }

  const language = request.language === "en" ? "en" : "ta";
  const disclosure = getAiIdentityDisclosure(language);
  const provenance = getSourceProvenanceLabel(language);
  const rawQuestion = String(request.question ?? "");

  if (rawQuestion.length > MAX_QUESTION_LENGTH) {
    return explainWithMentor(request, options);
  }

  const minimizedQuestion = minimizeQuestionText(rawQuestion);
  const context = resolveBoundedContext({ ...request, language });
  const routed = routeMentorRequest(request, minimizedQuestion, context);

  if (routed.route !== "AI_EXPLANATION_MOCK") {
    const isValidationError = routed.blockedReason === "CONTEXT_VALIDATION_ERROR";
    const status: MentorResponse["status"] = isValidationError
      ? "error"
      : routed.route === "BLOCKED_REQUEST"
      ? "blocked"
      : "ok";
    const res: MentorResponse = {
      status,
      mentorMode: "STAGING_GEMINI",
      provider: "none",
      route: routed.route,
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: routed.canonicalAnswer ?? "",
      contextCount: context.selected_evidence.length,
    };
    options.onEvent?.({ mentor_route: res.route, mentor_status: res.status, mentor_mode: "STAGING_GEMINI" });
    return res;
  }

  // Task 1.2: Empty-question bypass -> never call live LLM when student did not type a question
  if (minimizedQuestion.trim() === "") {
    const mockReply = (options.provider ?? new MockMentorProvider()).explain(context, "");
    const res: MentorResponse = {
      status: "ok",
      mentorMode: "STAGING_GEMINI",
      provider: "mock",
      route: "AI_EXPLANATION_MOCK",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance,
      reply: mockReply,
      contextCount: context.selected_evidence.length,
    };
    options.onEvent?.({ mentor_route: res.route, mentor_status: res.status, mentor_mode: "STAGING_GEMINI" });
    return res;
  }

  const apiKey = env.GEMINI_API_KEY?.trim() ?? "";
  const configuredModel = env.MENTOR_GEMINI_MODEL?.trim() || undefined;
  let gemini = options.geminiProvider;
  if (!gemini) {
    if (!sharedGeminiProvider || sharedGeminiKey !== `${apiKey}|${configuredModel ?? ""}`) {
      sharedGeminiKey = `${apiKey}|${configuredModel ?? ""}`;
      sharedGeminiProvider = new GeminiStagingMentorProvider({
        apiKey,
        model: configuredModel,
      });
    }
    gemini = sharedGeminiProvider;
  }

  const llmPayload = buildLlmContextPayload(
    context,
    request.intent ?? "EXPLAIN_SELECTED_RESULT",
    minimizedQuestion
  );
  const started = Date.now();
  try {
    const result = await gemini.explainWithContract(llmPayload);
    const latencyMs = Date.now() - started;
    console.log(
      `mentor_gemini_ok model=${result.model ?? gemini.model} latency_ms=${latencyMs} in_tokens=${result.usage?.inputTokens ?? "na"} out_tokens=${result.usage?.outputTokens ?? "na"} chars=${result.reply.length}`
    );
    const res: MentorResponse = {
      status: "ok",
      mentorMode: "STAGING_GEMINI",
      provider: "gemini",
      route: "AI_EXPLANATION_GEMINI",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance: `${provenance} [Gemini]`,
      reply: result.reply,
      contextCount: context.selected_evidence.length,
    };
    options.onEvent?.({ mentor_route: res.route, mentor_status: res.status, mentor_mode: "STAGING_GEMINI" });
    return res;
  } catch (err) {
    const safeReason =
      err instanceof Error
        ? `${err.name}:${err.message.replace(/AIza[0-9A-Za-z_-]+/g, "[redacted]").slice(0, 80)}`
        : "unknown_error";
    console.warn(`mentor_gemini_fallback reason=${safeReason}`);
    // Fail-closed safe fallback to deterministic/mock explanation on timeout, 429, rate-limit, or unsafe output
    const fallback = (options.provider ?? new MockMentorProvider()).explain(context, minimizedQuestion);
    const res: MentorResponse = {
      status: "ok",
      mentorMode: "STAGING_GEMINI",
      provider: "mock",
      route: "AI_EXPLANATION_MOCK",
      contextOutcome: context.context_outcome,
      language,
      disclosure,
      provenance: `${provenance} [Mock fallback: ${err instanceof Error ? err.name : "error"}]`,
      reply: fallback,
      contextCount: context.selected_evidence.length,
    };
    options.onEvent?.({ mentor_route: res.route, mentor_status: res.status, mentor_mode: "STAGING_GEMINI" });
    return res;
  }
}
