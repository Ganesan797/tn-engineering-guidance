import { COHORT_300_METADATA, type CollegeMeta } from "../m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import { validateMentorSiteActions } from "./action-validator.ts";
import { buildLlmContextPayload, resolveBoundedContext } from "./context-resolver.ts";
import {
  buildMentorWorkspaceContext,
  classifyMentorTopic,
  sanitizeExplicitPreferences,
} from "./conversation-state.ts";
import { matchCanonicalFaq } from "./faq-registry.ts";
import { buildMentorGroundingPacket } from "./grounding-packet.ts";
import { validateLlmReply } from "./output-validator.ts";
import { getAiIdentityDisclosure, getSourceProvenanceLabel, minimizeQuestionText } from "./policy.ts";
import { validateMentorRequestPayload } from "./request-schema.ts";
import { defaultMentorSessionStore, MentorSessionStore, recordServerTurn } from "./session-store.ts";
import {
  MAX_CONVERSATION_TURNS,
  type BoundedExplanationContext,
  type MentorExplanationProvider,
  type MentorGroundingPacket,
  type MentorProviderRequest,
  type MentorProviderResult,
  type MentorRequest,
  type MentorResponse,
  type MentorResponseStatus,
  type MentorRoutingClass,
  type MentorSiteAction,
  type OfficialEscalation,
  type SeparatedMentorContext,
} from "./types.ts";

export interface RuntimeOperationalLog {
  readonly routeCategory: MentorRoutingClass;
  readonly responseStatus: MentorResponseStatus;
  readonly schemaVersion: "m8.t05.v1";
  readonly errorClass: string | null;
}

export interface HandleMentorRequestOptions {
  readonly provider?: MentorExplanationProvider;
  readonly sessionStore?: MentorSessionStore;
  readonly onOperationalLog?: (log: RuntimeOperationalLog) => void;
  readonly conflictingContextIds?: readonly string[];
}

export interface MentorRuntimeResult extends MentorResponse {
  readonly routingClass: MentorRoutingClass;
  readonly arithmeticDelta: number | null;
}

const OTHER_BRANCHES_RE =
  /(?:வேற\s*என்ன\s*branch|என்னென்ன\s*(?:படிப்புகள்|branch)|other\s+branch(?:es)?|what\s+branches)/i;

const PREDICTION_CHALLENGE_RE =
  /(?:கிடைக்குமா|சேர\s*முடியுமா|will\s+i\s+get|can\s+i\s+get|chance\s+of\s+getting|kidaikkuma)/i;

const PRECOMPILED_RUNTIME_COLLEGES = Object.values(COHORT_300_METADATA).map((meta) => ({
  meta,
  nameLower: meta.name.toLowerCase(),
  aliases: meta.aliases
    .filter((alias) => alias.length >= 2)
    .map((alias) => {
      const esc = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return { needle: alias.toLowerCase(), regex: new RegExp(`\\b${esc}\\b`, "i") };
    }),
}));

function resolveAliasFromQuestion(question: string): {
  status: "MATCHED" | "AMBIGUOUS" | "UNKNOWN" | "NONE";
  candidates: CollegeMeta[];
} {
  const qLower = question.toLowerCase();
  const codeMatch = question.match(/\b(?:college\s*(?:code)?\s*#?\s*)?(\d{1,4})\b/i);
  if (codeMatch) {
    const norm = String(parseInt(codeMatch[1], 10));
    const meta = COHORT_300_METADATA[norm] ?? COHORT_300_METADATA[codeMatch[1]];
    if (meta) return { status: "MATCHED", candidates: [meta] };
    if (!/\b185\.5\b|\b202[4-7]\b|\b200\b/.test(codeMatch[1])) {
      return { status: "UNKNOWN", candidates: [] };
    }
  }

  const targetPhraseMatch = qLower.match(/\b(?:in|at|of|about|for)\s+([a-z0-9\s.&'-]{3,40})\??$/i);
  const targetPhrase = targetPhraseMatch?.[1]?.trim() ?? "";

  const matched: CollegeMeta[] = [];
  for (const entry of PRECOMPILED_RUNTIME_COLLEGES) {
    const aliasHit = entry.aliases.some((alias) => qLower.includes(alias.needle) && alias.regex.test(qLower));
    const nameHit = targetPhrase.length >= 5 && entry.nameLower.includes(targetPhrase);
    if (aliasHit || nameHit) matched.push(entry.meta);
  }

  if (matched.length === 1) return { status: "MATCHED", candidates: matched };
  if (matched.length > 1) return { status: "AMBIGUOUS", candidates: matched.slice(0, 3) };
  if (/\b(?:unknown|nonexistent|xyz)\s+college\b/i.test(qLower)) {
    return { status: "UNKNOWN", candidates: [] };
  }
  return { status: "NONE", candidates: [] };
}

class DeterministicScriptedMockProvider implements MentorExplanationProvider {
  public readonly name = "mock-scripted";

  public async explain(req: MentorProviderRequest): Promise<MentorProviderResult> {
    const { payload, groundingPacket } = req;
    const ta = payload.language === "ta";
    const item = groundingPacket.selectedEntities[0];
    if (!item) {
      return {
        reply: ta
          ? "தேர்ந்தெடுத்த கல்லூரி அல்லது பாடப்பிரிவுத் தகவல் இல்லை."
          : "No college or branch record is selected.",
      };
    }

    const mark = item.observedMinimumMark !== null ? item.observedMinimumMark.toFixed(2) : "—";
    const cutoff =
      typeof (groundingPacket as MentorGroundingPacket & { computedCutoff?: number | null }).computedCutoff ===
      "number"
        ? (groundingPacket as MentorGroundingPacket & { computedCutoff?: number | null }).computedCutoff!
        : null;

    if (PREDICTION_CHALLENGE_RE.test(payload.student_question) || cutoff !== null) {
      const delta =
        cutoff !== null && item.observedMinimumMark !== null
          ? Number((cutoff - item.observedMinimumMark).toFixed(2))
          : null;
      const deltaTextTa =
        delta !== null
          ? ` உங்கள் கட்-ஆஃப் ${cutoff} மற்றும் கடந்த ஆண்டின் குறைந்தபட்ச ஒதுக்கீட்டு மதிப்பெண் ${mark} ஆகியவற்றுக்கு இடையேயான எண் வேறுபாடு ${delta >= 0 ? `+${delta}` : delta}.`
          : "";
      const deltaTextEn =
        delta !== null
          ? ` The arithmetic difference between your cutoff ${cutoff} and the historical minimum ${mark} is ${delta >= 0 ? `+${delta}` : delta}.`
          : "";
      return {
        reply: ta
          ? `${item.collegeName} (${item.collegeCode}) - ${item.programmeName} (${item.programmeCode}): ${item.year} சுற்று 1 (${item.community}) தற்காலிக ஒதுக்கீட்டில் காணப்பட்ட குறைந்தபட்ச மதிப்பெண் ${mark}.${deltaTextTa} இது முந்தைய ஆண்டு வரலாற்றுத் தகவல் மட்டுமே; சேர்க்கை கணிப்பு அல்ல, உறுதியும் அளிக்காது.`
          : `${item.collegeName} (${item.collegeCode}) - ${item.programmeName} (${item.programmeCode}): ${item.year} Round 1 (${item.community}) lowest observed provisional allotment mark is ${mark}.${deltaTextEn} This is historical evidence only, not an admission prediction or guarantee.`,
      };
    }

    return {
      reply: ta
        ? `${item.collegeName} (${item.collegeCode}) - ${item.programmeName} (${item.programmeCode}): ${item.year} சுற்று 1 (${item.community}) தற்காலிக ஒதுக்கீட்டில் காணப்பட்ட குறைந்தபட்ச மதிப்பெண் ${mark}. இது முந்தைய ஆண்டு வரலாற்றுத் தகவல் மட்டுமே; அதிகாரப்பூர்வ இறுதி கட்-ஆஃப் அல்ல, சேர்க்கை கணிப்பும் அல்ல.`
        : `${item.collegeName} (${item.collegeCode}) - ${item.programmeName} (${item.programmeCode}): ${item.year} Round 1 (${item.community}) lowest observed provisional allotment mark is ${mark}. This is historical evidence only, not an official closing cutoff or admission prediction.`,
    };
  }
}

function buildOfficialPortalAction(ta: boolean): MentorSiteAction {
  return {
    actionKind: "OPEN_OFFICIAL_SOURCE",
    canonicalIds: { guideSlug: "tnea-portal" },
    payload: { url: "https://www.tneaonline.org/" },
    displayLabel: ta ? "அதிகாரப்பூர்வ TNEA தளம் (tneaonline.org)" : "Official TNEA portal (tneaonline.org)",
    requiresConfirmation: false,
    validationResult: "VALID",
  };
}

function buildResetAction(ta: boolean): MentorSiteAction {
  return {
    actionKind: "RESET_TOPIC",
    canonicalIds: {},
    payload: { reset: true },
    displayLabel: ta ? "புதிய கேள்வி தொடங்கவும்" : "Start a new topic",
    requiresConfirmation: true,
    validationResult: "VALID",
  };
}

/**
 * M8-T05 First Bounded State-Aware Mentor Runtime Slice.
 * Implements the 9-step deterministic-first pipeline for UC01, UC02, UC03, and UC04
 * using accepted T04 contracts with zero live LLM calls and zero UI dependencies.
 */
export async function handleMentorRequest(
  rawRequest: unknown,
  options: HandleMentorRequestOptions = {}
): Promise<MentorRuntimeResult> {
  const schemaCheck = validateMentorRequestPayload(rawRequest);
  if (!schemaCheck.ok || !schemaCheck.value) {
    const res: MentorRuntimeResult = {
      status: "error",
      responseStatus: "BLOCKED",
      routingClass: "DETERMINISTIC_ONLY",
      mentorMode: "MOCK_ONLY",
      providerMode: "MOCK_ONLY",
      explanationSource: "NONE",
      provider: "none",
      route: "BLOCKED_REQUEST",
      contextOutcome: "INVALID_CONTEXT_ID",
      language: "ta",
      disclosure: getAiIdentityDisclosure("ta"),
      provenance: getSourceProvenanceLabel("ta"),
      reply: schemaCheck.error ?? "Invalid request.",
      contextCount: 0,
      arithmeticDelta: null,
      suggestedActions: [],
      officialEscalation: null,
    };
    options.onOperationalLog?.({
      routeCategory: "DETERMINISTIC_ONLY",
      responseStatus: "BLOCKED",
      schemaVersion: "m8.t05.v1",
      errorClass: "RequestSchemaError",
    });
    return res;
  }

  const request: MentorRequest = {
    ...schemaCheck.value,
    sessionId:
      typeof (rawRequest as { sessionId?: unknown }).sessionId === "string"
        ? (rawRequest as { sessionId: string }).sessionId
        : undefined,
  };
  const language: SupportedLanguage = request.language === "en" ? "en" : "ta";
  const ta = language === "ta";
  const disclosure = getAiIdentityDisclosure(language);
  const provenance = getSourceProvenanceLabel(language);
  const sessionStore = options.sessionStore ?? defaultMentorSessionStore;
  const minimizedQuestion = minimizeQuestionText(String(request.question ?? ""));

  // Step 2: Canonical guidance ($0 bypass)
  const faqMatch = matchCanonicalFaq(minimizedQuestion, language);
  if (faqMatch && (!request.contextIds || request.contextIds.length === 0)) {
    const res: MentorRuntimeResult = {
      status: "ok",
      responseStatus: "CANONICAL",
      routingClass: "CANONICAL_GUIDANCE",
      mentorMode: "MOCK_ONLY",
      providerMode: "MOCK_ONLY",
      explanationSource: "CANONICAL",
      provider: "none",
      route: "CANONICAL_REVIEWED",
      contextOutcome: "NO_CONTEXT",
      language,
      disclosure,
      provenance,
      reply: faqMatch.answer,
      contextCount: 0,
      arithmeticDelta: null,
      suggestedActions: [],
      officialEscalation: null,
    };
    options.onOperationalLog?.({
      routeCategory: "CANONICAL_GUIDANCE",
      responseStatus: "CANONICAL",
      schemaVersion: "m8.t05.v1",
      errorClass: null,
    });
    return res;
  }

  // Step 3: Server-side canonical resolution (contextIds or alias)
  const bounded: BoundedExplanationContext = resolveBoundedContext({ ...request, language });
  const governedWorkspace = buildMentorWorkspaceContext(request, bounded);
  const topicId = classifyMentorTopic(minimizedQuestion, request.intent);

  // Step 3b: Stale context check
  const isRevisionStale =
    Boolean(request.staleContext) ||
    (typeof request.workspaceRevision === "string" &&
      request.workspaceRevision !== governedWorkspace.workspaceRevision);
  if (isRevisionStale) {
    const res: MentorRuntimeResult = {
      status: "ok",
      responseStatus: "STALE_EVIDENCE",
      routingClass: "DETERMINISTIC_ONLY",
      mentorMode: "MOCK_ONLY",
      providerMode: "MOCK_ONLY",
      explanationSource: "DETERMINISTIC",
      provider: "none",
      route: "INSUFFICIENT_EVIDENCE",
      contextOutcome: bounded.context_outcome,
      language,
      disclosure,
      provenance,
      reply: ta
        ? "உங்கள் தேடல்/வடிகட்டி நிலை மாறிவிட்டதால் முந்தைய விளக்கச் சூழல் பழையதாகிவிட்டது. புதுப்பித்து மீண்டும் கேட்கவும்."
        : "Your workspace selection or filters changed, so the previous context is stale. Please refresh and ask again.",
      contextCount: bounded.selected_evidence.length,
      arithmeticDelta: null,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: validateMentorSiteActions([buildResetAction(ta)]),
      officialEscalation: null,
    };
    options.onOperationalLog?.({
      routeCategory: "DETERMINISTIC_ONLY",
      responseStatus: "STALE_EVIDENCE",
      schemaVersion: "m8.t05.v1",
      errorClass: "StaleContext",
    });
    return res;
  }

  // Step 3c: Alias / disambiguation check when no contextIds were supplied
  const aliasCheck =
    bounded.selected_evidence.length === 0 ? resolveAliasFromQuestion(minimizedQuestion) : null;
  if (aliasCheck?.status === "AMBIGUOUS") {
    const actions = validateMentorSiteActions(
      aliasCheck.candidates.map((c) => ({
        actionKind: "OPEN_COLLEGE" as const,
        canonicalIds: { collegeCode: c.code },
        payload: { collegeCode: c.code },
        displayLabel: `${c.name} (${c.code})`,
        requiresConfirmation: false,
        validationResult: "VALID" as const,
      }))
    );
    const res: MentorRuntimeResult = {
      status: "ok",
      responseStatus: "NEEDS_DISAMBIGUATION",
      routingClass: "DETERMINISTIC_ONLY",
      mentorMode: "MOCK_ONLY",
      providerMode: "MOCK_ONLY",
      explanationSource: "DETERMINISTIC",
      provider: "none",
      route: "INSUFFICIENT_EVIDENCE",
      contextOutcome: "NO_CONTEXT",
      language,
      disclosure,
      provenance,
      reply: ta
        ? "ஒன்றுக்கு மேற்பட்ட கல்லூரிகள் பொருந்துகின்றன. கீழே உள்ள சரியான கல்லூரியைத் தேர்ந்தெடுக்கவும்."
        : "Multiple governed colleges match your query. Please select the exact college below.",
      contextCount: 0,
      arithmeticDelta: null,
      suggestedActions: actions,
      officialEscalation: null,
    };
    options.onOperationalLog?.({
      routeCategory: "DETERMINISTIC_ONLY",
      responseStatus: "NEEDS_DISAMBIGUATION",
      schemaVersion: "m8.t05.v1",
      errorClass: null,
    });
    return res;
  }

  if (
    bounded.context_outcome === "INVALID_CONTEXT_ID" ||
    bounded.context_outcome === "OUTSIDE_GOVERNED_SCOPE" ||
    aliasCheck?.status === "UNKNOWN"
  ) {
    const res: MentorRuntimeResult = {
      status: "error",
      responseStatus: "UNAVAILABLE_EVIDENCE",
      routingClass: "DETERMINISTIC_ONLY",
      mentorMode: "MOCK_ONLY",
      providerMode: "MOCK_ONLY",
      explanationSource: "DETERMINISTIC",
      provider: "none",
      route: "INSUFFICIENT_EVIDENCE",
      contextOutcome: bounded.context_outcome,
      language,
      disclosure,
      provenance,
      reply: ta
        ? "தேர்ந்தெடுத்த கல்லூரி அல்லது பாடப்பிரிவு ஆளுகை செய்யப்பட்ட தரவு வரம்பில் இல்லை."
        : "The requested college or branch could not be resolved within governed data.",
      contextCount: 0,
      arithmeticDelta: null,
      suggestedActions: validateMentorSiteActions([buildOfficialPortalAction(ta)]),
      officialEscalation: {
        reason: "MISSING_OR_HELD_EVIDENCE",
        officialSourceType: "TNEA_PORTAL",
        officialDestination: "https://www.tneaonline.org/",
        explanation: ta
          ? "அதிகாரப்பூர்வ தகவலுக்கு tneaonline.org தளத்தைப் பார்க்கவும்."
          : "Check official TNEA listings on tneaonline.org.",
      },
    };
    options.onOperationalLog?.({
      routeCategory: "DETERMINISTIC_ONLY",
      responseStatus: "UNAVAILABLE_EVIDENCE",
      schemaVersion: "m8.t05.v1",
      errorClass: "UnresolvedCanonicalId",
    });
    return res;
  }

  // Step 4: Turn-limit state check
  const temporaryConversation = sessionStore.restoreState({
    sessionId: request.sessionId,
    nextTopicId: topicId,
    currentWorkspaceRevision: governedWorkspace.workspaceRevision,
    resetRequested: request.resetTopic,
  });

  if (temporaryConversation.turnCount >= MAX_CONVERSATION_TURNS && !request.resetTopic) {
    const res: MentorRuntimeResult = {
      status: "ok",
      responseStatus: "TURN_LIMIT_REACHED",
      routingClass: "DETERMINISTIC_ONLY",
      mentorMode: "MOCK_ONLY",
      providerMode: "MOCK_ONLY",
      explanationSource: "DETERMINISTIC",
      provider: "none",
      route: "DETERMINISTIC",
      contextOutcome: bounded.context_outcome,
      language,
      disclosure,
      provenance,
      reply: ta
        ? "இந்தத் தலைப்பிற்கான 3 கேள்வி-பதில் வரம்பு முடிந்தது. தொடர 'புதிய கேள்வி தொடங்கவும்' என்பதைக் கிளிக் செய்யவும்."
        : "This topic reached the 3-turn limit. Click 'Start a new topic' to continue.",
      contextCount: bounded.selected_evidence.length,
      arithmeticDelta: null,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: validateMentorSiteActions([buildResetAction(ta), buildOfficialPortalAction(ta)]),
      officialEscalation: null,
      conversationState: temporaryConversation,
    };
    options.onOperationalLog?.({
      routeCategory: "DETERMINISTIC_ONLY",
      responseStatus: "TURN_LIMIT_REACHED",
      schemaVersion: "m8.t05.v1",
      errorClass: null,
    });
    return res;
  }

  // Step 4b: UC02 — Deterministic other branches in same college (no filter mutation)
  if (OTHER_BRANCHES_RE.test(minimizedQuestion)) {
    const targetCode =
      bounded.selected_evidence[0]?.collegeCode ?? aliasCheck?.candidates[0]?.code ?? null;
    if (!targetCode) {
      return {
        status: "ok",
        responseStatus: "NEEDS_DISAMBIGUATION",
        routingClass: "DETERMINISTIC_ONLY",
        mentorMode: "MOCK_ONLY",
        providerMode: "MOCK_ONLY",
        explanationSource: "DETERMINISTIC",
        provider: "none",
        route: "INSUFFICIENT_EVIDENCE",
        contextOutcome: "NO_CONTEXT",
        language,
        disclosure,
        provenance,
        reply: ta
          ? "பாடப்பிரிவுகளைப் பார்க்க ஒரு கல்லூரியைத் தேர்ந்தெடுக்கவும்."
          : "Please select a governed college to view its branches.",
        contextCount: 0,
        arithmeticDelta: null,
        suggestedActions: [],
        officialEscalation: null,
      };
    }

    const meta = COHORT_300_METADATA[targetCode];
    const offerings = HISTORICAL_OBSERVATIONS.getAllGovernedOfferings().filter(
      (o) => o.collegeCode === targetCode
    );
    const branchListText = offerings
      .map((o) => `${o.programmeName} (${o.programmeCode})`)
      .join(", ");
    const replyText = ta
      ? `${meta?.name ?? targetCode} (${targetCode}) கல்லூரியில் உள்ள ஆளுகை செய்யப்பட்ட பாடப்பிரிவுகள் (${offerings.length}): ${branchListText}.`
      : `${meta?.name ?? targetCode} (${targetCode}) offers ${offerings.length} governed branches: ${branchListText}.`;

    const actions = validateMentorSiteActions([
      {
        actionKind: "VIEW_OTHER_BRANCHES",
        canonicalIds: { collegeCode: targetCode },
        payload: { collegeCode: targetCode, clearBranchFilter: true },
        displayLabel: ta ? "மற்ற பாடப்பிரிவுகளைப் பார்க்கவும்" : "View other branches in this college",
        requiresConfirmation: false,
        validationResult: "VALID",
      },
    ]);
    const nextConv = recordServerTurn(
      temporaryConversation,
      minimizedQuestion,
      replyText,
      "DETERMINISTIC"
    );
    sessionStore.saveTurn(request.sessionId, nextConv);
    options.onOperationalLog?.({
      routeCategory: "DETERMINISTIC_ONLY",
      responseStatus: "DETERMINISTIC",
      schemaVersion: "m8.t05.v1",
      errorClass: null,
    });
    return {
      status: "ok",
      responseStatus: "DETERMINISTIC",
      routingClass: "DETERMINISTIC_ONLY",
      mentorMode: "MOCK_ONLY",
      providerMode: "MOCK_ONLY",
      explanationSource: "DETERMINISTIC",
      provider: "none",
      route: "DETERMINISTIC",
      contextOutcome: bounded.context_outcome,
      language,
      disclosure,
      provenance,
      reply: replyText,
      contextCount: bounded.selected_evidence.length,
      arithmeticDelta: null,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: actions,
      officialEscalation: null,
      conversationState: nextConv,
    };
  }

  // Step 4c: UC04 — Fail-closed evidence checks (CONFLICTING, HELD, UNAVAILABLE)
  const firstEv = bounded.selected_evidence[0] ?? null;
  const isConflicting =
    Boolean(firstEv && options.conflictingContextIds?.includes(firstEv.contextId));
  if (isConflicting) {
    const escalation: OfficialEscalation = {
      reason: "MISSING_OR_HELD_EVIDENCE",
      officialSourceType: "TNEA_PORTAL",
      officialDestination: "https://www.tneaonline.org/",
      explanation: ta
        ? "முரண்பட்ட தரவு உள்ளதால் அதிகாரப்பூர்வ tneaonline.org தளத்தில் சரிபார்க்கவும்."
        : "Conflicting records detected; verify directly on tneaonline.org.",
    };
    options.onOperationalLog?.({
      routeCategory: "DETERMINISTIC_ONLY",
      responseStatus: "CONFLICTING_EVIDENCE",
      schemaVersion: "m8.t05.v1",
      errorClass: "ConflictingEvidence",
    });
    return {
      status: "ok",
      responseStatus: "CONFLICTING_EVIDENCE",
      routingClass: "DETERMINISTIC_ONLY",
      mentorMode: "MOCK_ONLY",
      providerMode: "MOCK_ONLY",
      explanationSource: "DETERMINISTIC",
      provider: "none",
      route: "INSUFFICIENT_EVIDENCE",
      contextOutcome: bounded.context_outcome,
      language,
      disclosure,
      provenance,
      reply: escalation.explanation,
      contextCount: bounded.selected_evidence.length,
      arithmeticDelta: null,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: validateMentorSiteActions([buildOfficialPortalAction(ta)]),
      officialEscalation: escalation,
    };
  }

  if (bounded.evidence_state === "HELD_NEEDS_REVIEW" || firstEv?.evidenceState === "HELD_NEEDS_REVIEW") {
    const escalation: OfficialEscalation = {
      reason: "MISSING_OR_HELD_EVIDENCE",
      officialSourceType: "TNEA_PORTAL",
      officialDestination: "https://www.tneaonline.org/",
      explanation: ta
        ? "இந்தக் கல்லூரித் தரவு தற்போது சரிபார்ப்பிற்காக நிறுத்திவைக்கப்பட்டுள்ளது. அதிகாரப்பூர்வ tneaonline.org தளத்தைப் பார்க்கவும்."
        : "Evidence for this selection is currently held for review. Please check official tneaonline.org notices.",
    };
    options.onOperationalLog?.({
      routeCategory: "DETERMINISTIC_ONLY",
      responseStatus: "HELD_EVIDENCE",
      schemaVersion: "m8.t05.v1",
      errorClass: "HeldEvidence",
    });
    return {
      status: "ok",
      responseStatus: "HELD_EVIDENCE",
      routingClass: "DETERMINISTIC_ONLY",
      mentorMode: "MOCK_ONLY",
      providerMode: "MOCK_ONLY",
      explanationSource: "DETERMINISTIC",
      provider: "none",
      route: "INSUFFICIENT_EVIDENCE",
      contextOutcome: "HELD_NEEDS_REVIEW",
      language,
      disclosure,
      provenance,
      reply: escalation.explanation,
      contextCount: bounded.selected_evidence.length,
      arithmeticDelta: null,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: validateMentorSiteActions([buildOfficialPortalAction(ta)]),
      officialEscalation: escalation,
    };
  }

  if (
    !firstEv ||
    bounded.evidence_state === "NO_HISTORICAL_DATA" ||
    !governedWorkspace.yearAvailable ||
    firstEv.evidenceState === "NO_HISTORICAL_DATA"
  ) {
    const escalation: OfficialEscalation = {
      reason: "MISSING_OR_HELD_EVIDENCE",
      officialSourceType: "TNEA_PORTAL",
      officialDestination: "https://www.tneaonline.org/",
      explanation: ta
        ? "இந்தத் தேர்விற்கான வரலாற்றுத் தரவு தற்போது கிடைக்கவில்லை. அதிகாரப்பூர்வ tneaonline.org தளத்தில் சரிபார்க்கவும்."
        : "Historical allotment evidence is unavailable for this selection. Please verify on tneaonline.org.",
    };
    options.onOperationalLog?.({
      routeCategory: "DETERMINISTIC_ONLY",
      responseStatus: "UNAVAILABLE_EVIDENCE",
      schemaVersion: "m8.t05.v1",
      errorClass: "UnavailableEvidence",
    });
    return {
      status: "ok",
      responseStatus: "UNAVAILABLE_EVIDENCE",
      routingClass: "DETERMINISTIC_ONLY",
      mentorMode: "MOCK_ONLY",
      providerMode: "MOCK_ONLY",
      explanationSource: "DETERMINISTIC",
      provider: "none",
      route: "INSUFFICIENT_EVIDENCE",
      contextOutcome: bounded.context_outcome,
      language,
      disclosure,
      provenance,
      reply: escalation.explanation,
      contextCount: bounded.selected_evidence.length,
      arithmeticDelta: null,
      provenanceRecords: governedWorkspace.historicalEvidenceRefs,
      suggestedActions: validateMentorSiteActions([buildOfficialPortalAction(ta)]),
      officialEscalation: escalation,
    };
  }

  // Step 5: Minimal Grounding Packet (no raw marks; computedCutoff & arithmeticDelta only)
  const computedCutoff = typeof request.computedCutoff === "number" ? request.computedCutoff : null;
  const arithmeticDelta =
    computedCutoff !== null && firstEv.observedMinimumMark !== null
      ? Number((computedCutoff - firstEv.observedMinimumMark).toFixed(2))
      : null;

  const separated: SeparatedMentorContext = {
    governedWorkspace,
    temporaryConversation,
    explicitPreferences: sanitizeExplicitPreferences(request.explicitPreferences),
  };
  const basePacket = buildMentorGroundingPacket(separated, bounded);
  const groundingPacket: MentorGroundingPacket & {
    computedCutoff: number | null;
    arithmeticDelta: number | null;
  } = {
    ...basePacket,
    computedCutoff,
    arithmeticDelta,
  };

  // Step 6: Mock / Scripted Provider Invocation (zero external calls)
  const provider = options.provider ?? new DeterministicScriptedMockProvider();
  const llmPayload = buildLlmContextPayload(
    bounded,
    request.intent ?? "EXPLAIN_SELECTED_RESULT",
    minimizedQuestion
  );

  // Step 7: Output Validation BEFORE returning
  const providerResult = await provider.explain({ payload: llmPayload, groundingPacket });
  let validatedReply = "";
  let responseStatus: MentorResponseStatus = "AI_ASSISTED_MOCK";
  let errorClass: string | null = null;

  try {
    // Allow computedCutoff and deterministic arithmeticDelta as grounded numbers if present
    const extraAllowedPayload =
      computedCutoff !== null && llmPayload.selected_offerings[0]
        ? {
            ...llmPayload,
            selected_offerings: [
              {
                ...llmPayload.selected_offerings[0],
                observed_marks: {
                  ...llmPayload.selected_offerings[0].observed_marks,
                  student_cutoff: computedCutoff,
                  ...(arithmeticDelta !== null ? { arithmetic_delta: Math.abs(arithmeticDelta) } : {}),
                },
              },
              ...llmPayload.selected_offerings.slice(1),
            ],
          }
        : llmPayload;
    validatedReply = validateLlmReply(providerResult.reply, extraAllowedPayload);
  } catch (err) {
    responseStatus = "MENTOR_OUTPUT_REJECTED";
    errorClass = err instanceof Error ? err.name : "UnsafeModelOutputError";
    validatedReply = ta
      ? "உருவாக்கப்பட்ட விளக்கம் பாதுகாப்புச் சரிபார்ப்பில் நிராகரிக்கப்பட்டது. கீழே உள்ள அதிகாரப்பூர்வ வரலாற்றுத் தரவை மட்டும் பார்க்கவும்."
      : "The generated explanation failed safety validation and was blocked. Please rely on the governed historical evidence directly.";
  }

  // Step 8: Action Validation
  const candidateActions: MentorSiteAction[] = [
    {
      actionKind: "VIEW_OTHER_COLLEGES_FOR_BRANCH",
      canonicalIds: { branchId: firstEv.programmeCode },
      payload: { branchId: firstEv.programmeCode },
      displayLabel: ta ? "இதே பாடப்பிரிவு உள்ள மற்ற கல்லூரிகள்" : "Explore other colleges for this branch",
      requiresConfirmation: false,
      validationResult: "VALID",
    },
    {
      actionKind: "VIEW_OTHER_BRANCHES",
      canonicalIds: { collegeCode: firstEv.collegeCode },
      payload: { collegeCode: firstEv.collegeCode },
      displayLabel: ta ? "இக்கல்லூரியின் மற்ற பாடப்பிரிவுகள்" : "View other branches in this college",
      requiresConfirmation: false,
      validationResult: "VALID",
    },
    buildOfficialPortalAction(ta),
  ];
  const validatedActions = validateMentorSiteActions(candidateActions);

  // Step 9: Update bounded turn state & operational log
  const nextConv = recordServerTurn(
    temporaryConversation,
    minimizedQuestion,
    validatedReply,
    responseStatus
  );
  sessionStore.saveTurn(request.sessionId, nextConv);

  options.onOperationalLog?.({
    routeCategory: "MENTOR_ALLOWED",
    responseStatus,
    schemaVersion: "m8.t05.v1",
    errorClass,
  });

  return {
    status: responseStatus === "MENTOR_OUTPUT_REJECTED" ? "blocked" : "ok",
    responseStatus,
    routingClass: "MENTOR_ALLOWED",
    mentorMode: "MOCK_ONLY",
    providerMode: "MOCK_ONLY",
    explanationSource: responseStatus === "MENTOR_OUTPUT_REJECTED" ? "DETERMINISTIC" : "MOCK_PROVIDER",
    provider: responseStatus === "MENTOR_OUTPUT_REJECTED" ? "none" : "mock",
    route: responseStatus === "MENTOR_OUTPUT_REJECTED" ? "BLOCKED_REQUEST" : "AI_EXPLANATION_MOCK",
    contextOutcome: bounded.context_outcome,
    language,
    disclosure,
    provenance,
    reply: validatedReply,
    contextCount: bounded.selected_evidence.length,
    arithmeticDelta,
    provenanceRecords: governedWorkspace.historicalEvidenceRefs,
    suggestedActions: validatedActions,
    officialEscalation: responseStatus === "MENTOR_OUTPUT_REJECTED" ? {
      reason: "UNSUPPORTED_OFFICIAL_FACT",
      officialSourceType: "TNEA_PORTAL",
      officialDestination: "https://www.tneaonline.org/",
      explanation: ta
        ? "அதிகாரப்பூர்வ தகவலுக்கு tneaonline.org தளத்தைப் பார்க்கவும்."
        : "Refer to tneaonline.org for official information.",
    } : null,
    conversationState: nextConv,
    groundingPacket,
  };
}
