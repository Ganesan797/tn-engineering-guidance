import type { SupportedLanguage } from "../../src/m5/bilingual-copy.ts";
import { HistoricalRepository } from "../../src/m5/historical-data.ts";
import type { MentorStructuredPresentation } from "../../src/mentor/types.ts";
import type { SystemBModelAdapter } from "./gemini-adapter.ts";
import {
  detectLocalAcademicStream,
  extractRequestLocalPrivateSignals,
  scrubQuestionForModel,
  verifyOutboundPrivacy,
} from "./privacy.ts";
import { validateToolCall } from "./tool-schemas.ts";
import { executeSystemBTool } from "./tools.ts";
import type {
  CommonToolResult,
  PlannerDecision,
  ProviderCallTelemetry,
  SourceReference,
  SystemBPublicState,
  SystemBRequest,
  SystemBResponse,
} from "./types.ts";
import { buildTaskAlignedRecoveryReply, validateAndRepairDraft } from "./validator.ts";

const MAX_PROVIDER_ATTEMPTS_PER_TURN = 3;
const MAX_TOOL_CALLS_PER_TURN = 6;

export class SystemBSessionStore {
  private readonly sessions = new Map<string, SystemBPublicState>();

  public get(sessionId: string): SystemBPublicState {
    return (
      this.sessions.get(sessionId) ?? {
        sessionId,
        turnCount: 0,
        activeTrack: "tnea",
        academicStream: null,
        selectedCollegeCodes: [],
        selectedBranchCodes: [],
        lastPublicFilters: {},
        recentTurnSummaries: [],
      }
    );
  }

  public set(state: SystemBPublicState): void {
    this.sessions.set(state.sessionId, state);
  }

  public clear(sessionId: string): void {
    this.sessions.delete(sessionId);
  }
}

export interface SystemBRunOptions {
  readonly modelAdapter: SystemBModelAdapter;
  readonly sessionStore?: SystemBSessionStore;
  readonly repository?: HistoricalRepository;
}

function chooseBestPresentation(
  results: readonly CommonToolResult[],
  activeTrack: "tnea" | "tn_awareness",
  language: SupportedLanguage,
  reply: string,
): MentorStructuredPresentation | null {
  // Prefer historical_table when historical admissions returned rows, else comparison_factors
  const hist = results.find((r) => r.toolName === "get_historical_admissions" && r.presentationData);
  if (hist?.presentationData) {
    return hist.presentationData as MentorStructuredPresentation;
  }
  const cmp = results.find((r) => r.toolName === "get_college_facts" && r.presentationData);
  if (cmp?.presentationData) {
    const base = cmp.presentationData as MentorStructuredPresentation;
    return base.kind === "comparison_factors" ? { ...base, narrative: reply } : base;
  }
  // Clean guided explanation with deduplicated bullet markers
  const bulletRe = /^\s*(?:[•▪▫‣◦●○]|[-*–—])+\s+/;
  const paragraphs = reply.trim().split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const summary = (paragraphs.shift() ?? reply.trim()).replace(bulletRe, "").trim();
  const points: string[] = [];
  for (const para of paragraphs) {
    const lines = para.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    const items = lines.length > 1 && lines.some((l) => bulletRe.test(l)) ? lines : [para];
    for (const item of items) {
      const cleaned = item.replace(bulletRe, "").trim();
      if (cleaned) points.push(cleaned);
    }
  }
  return {
    kind: "guided_explanation",
    track: activeTrack,
    title: language === "ta" ? "வழிகாட்டல்" : "Guidance",
    summary,
    points,
    sources: [],
  };
}

export async function runSystemBTurn(
  request: SystemBRequest,
  options: SystemBRunOptions,
): Promise<SystemBResponse> {
  const store = options.sessionStore ?? new SystemBSessionStore();
  const priorState = request.resetTopic
    ? {
        sessionId: request.sessionId,
        turnCount: 0,
        activeTrack: "tnea" as const,
        academicStream: null,
        selectedCollegeCodes: [],
        selectedBranchCodes: [],
        lastPublicFilters: {},
        recentTurnSummaries: [],
      }
    : store.get(request.sessionId);

  // 1. Local privacy extraction & outbound scrubbing (ZERO private marks/community leave this boundary)
  const privateSignals = extractRequestLocalPrivateSignals(request.question);
  const scrubbedQuestion = scrubQuestionForModel(request.question, privateSignals);
  const localAcademicStream = detectLocalAcademicStream(request.question);

  const outboundCheck1 = verifyOutboundPrivacy(scrubbedQuestion, privateSignals);
  if (!outboundCheck1.ok) {
    return {
      reply: request.language === "ta"
        ? "தனிப்பட்ட தகவல் பாதுகாப்புக் காரணங்களுக்காக இந்தக் கோரிக்கை நிறுத்தப்பட்டது; தயவுசெய்து மீண்டும் முயற்சிக்கவும்."
        : "This request was stopped by the local privacy boundary before contacting the model.",
      language: request.language,
      responseStatus: "FALLBACK",
      activeTrack: priorState.activeTrack,
      presentation: null,
      sources: [],
      evidenceIds: [],
      unknowns: outboundCheck1.reasons,
      toolExecutions: [],
      validationStatus: "RECOVERED",
      validationIssues: outboundCheck1.reasons,
      fallbackReason: "PRIVACY_BOUNDARY_BLOCK",
      telemetry: {
        providerCalls: [],
        totalProviderAttempts: 0,
        totalToolCalls: 0,
        totalInputTokens: 0,
        totalOutputTokens: 0,
        totalCostInr: 0,
        totalLatencyMs: 0,
      },
      publicState: priorState,
      debugTrace: {
        scrubbedQuestion,
        plannerDecisions: [],
        rawDraftReply: null,
        modelFacingEvidenceKeys: [],
        privacyCheckPassed: false,
      },
    };
  }

  const providerCalls: ProviderCallTelemetry[] = [];
  const plannerDecisions: PlannerDecision[] = [];
  const toolExecutions: { toolName: CommonToolResult["toolName"]; status: CommonToolResult["status"]; args: Record<string, unknown> }[] = [];
  const toolResults: CommonToolResult[] = [];
  const rejectedToolErrors: string[] = [];

  // 2. Pass-1 Gemini conversational understanding & tool planning
  const pass1 = await options.modelAdapter.planTools({
    scrubbedQuestion,
    uiLanguage: request.language,
    publicState: priorState,
    pass: 1,
  });
  providerCalls.push(pass1.telemetry);
  plannerDecisions.push(pass1.decision);

  const effectiveLang: SupportedLanguage = pass1.decision.responseLanguage ?? request.language;
  const baseState = pass1.decision.topicTransition === "RESET_NEW_TOPIC"
    ? {
        ...priorState,
        selectedCollegeCodes: [],
        selectedBranchCodes: [],
        lastPublicFilters: {},
      }
    : priorState;

  const effectiveAcademicStream = localAcademicStream ?? pass1.decision.academicStreamDetected ?? baseState.academicStream;
  const activeTrack: "tnea" | "tn_awareness" =
    effectiveAcademicStream === "BIO_NO_MATH" || effectiveAcademicStream === "COMMERCE_ARTS"
      ? "tn_awareness"
      : pass1.decision.activeTrack;

  // Execute validated Pass-1 tool calls (strict schema check; bounded count)
  let resolvedCollegeCodesFromPass1: string[] = [];
  let resolvedBranchCodesFromPass1: string[] = [];

  for (const rawCall of pass1.decision.toolCalls) {
    if (toolExecutions.length >= MAX_TOOL_CALLS_PER_TURN) break;
    const validated = validateToolCall(rawCall);
    if (!validated.ok || !validated.call) {
      rejectedToolErrors.push(...validated.errors);
      continue;
    }
    const res = executeSystemBTool(validated.call.toolName, validated.call.args, {
      rawQuestion: request.question,
      language: effectiveLang,
      privateSignals,
      repository: options.repository,
    });
    toolExecutions.push({ toolName: validated.call.toolName, status: res.status, args: validated.call.args });
    toolResults.push(res);
    if (validated.call.toolName === "resolve_entities") {
      resolvedCollegeCodesFromPass1 = res.resolvedEntities.colleges.map((c) => c.collegeCode);
      resolvedBranchCodesFromPass1 = [...res.resolvedEntities.branchCodes];
    }
  }

  // Stop immediately for honest clarification on conflicting name/code or ambiguous institution
  const resolveRes = toolResults.find((r) => r.toolName === "resolve_entities");
  if (resolveRes?.status === "CLARIFICATION_REQUIRED" || (pass1.decision.needsClarification && toolResults.length === 0)) {
    const clarificationText =
      pass1.decision.clarificationQuestion ??
      resolveRes?.unknowns.join(" ") ??
      (effectiveLang === "ta"
        ? "நீங்கள் குறிப்பிடும் கல்லூரியின் சரியான பெயர் அல்லது TNEA குறியீட்டைத் தெளிவாகக் குறிப்பிடுங்கள்."
        : "Please clarify the exact college name or TNEA code so I do not substitute another institution.");

    const nextState: SystemBPublicState = {
      ...baseState,
      turnCount: priorState.turnCount + 1,
      activeTrack,
      academicStream: effectiveAcademicStream,
      recentTurnSummaries: [...priorState.recentTurnSummaries.slice(-4), pass1.decision.userIntentSummary || "clarification"],
    };
    store.set(nextState);
    return buildFinalResponse({
      reply: clarificationText,
      language: effectiveLang,
      responseStatus: "CLARIFICATION_REQUIRED",
      activeTrack,
      presentation: null,
      toolResults,
      toolExecutions,
      validationStatus: "SKIPPED",
      validationIssues: rejectedToolErrors,
      fallbackReason: null,
      providerCalls,
      publicState: nextState,
      scrubbedQuestion,
      plannerDecisions,
      rawDraftReply: null,
      privacyCheckPassed: true,
    });
  }

  // 3. Optional Pass-2 dependent planning (e.g. resolve_entities -> get_college_facts / get_historical_admissions)
  const totalAttemptsSoFar = providerCalls.reduce((s, c) => s + c.attempts, 0);
  if (
    pass1.decision.needsSecondPassAfterEntityResolution &&
    toolExecutions.length < MAX_TOOL_CALLS_PER_TURN &&
    totalAttemptsSoFar <= MAX_PROVIDER_ATTEMPTS_PER_TURN - 2
  ) {
    const pass2 = await options.modelAdapter.planTools({
      scrubbedQuestion,
      uiLanguage: effectiveLang,
      publicState: {
        ...baseState,
        selectedCollegeCodes: resolvedCollegeCodesFromPass1.length > 0 ? resolvedCollegeCodesFromPass1 : baseState.selectedCollegeCodes,
        selectedBranchCodes: resolvedBranchCodesFromPass1.length > 0 ? resolvedBranchCodesFromPass1 : baseState.selectedBranchCodes,
      },
      pass: 2,
      priorToolProjections: toolResults.map((r) => ({ toolName: r.toolName, ...r.modelProjection })),
    });
    providerCalls.push(pass2.telemetry);
    plannerDecisions.push(pass2.decision);

    for (const rawCall of pass2.decision.toolCalls) {
      if (toolExecutions.length >= MAX_TOOL_CALLS_PER_TURN) break;
      const validated = validateToolCall(rawCall);
      if (!validated.ok || !validated.call) {
        rejectedToolErrors.push(...validated.errors);
        continue;
      }
      const res = executeSystemBTool(validated.call.toolName, validated.call.args, {
        rawQuestion: request.question,
        language: effectiveLang,
        privateSignals,
        repository: options.repository,
        resolvedCollegeCodesFromPass1,
        resolvedBranchCodesFromPass1,
      });
      toolExecutions.push({ toolName: validated.call.toolName, status: res.status, args: validated.call.args });
      toolResults.push(res);
    }
  }

  // 4. Construct strictly sanitized model-facing evidence projection
  const sanitizedEvidence = toolResults.map((r) => ({
    toolName: r.toolName,
    status: r.status,
    applicability: r.applicability,
    evidence: r.modelProjection,
  }));
  const allUnknowns = [...new Set(toolResults.flatMap((r) => r.unknowns))];
  const evidenceJson = JSON.stringify(sanitizedEvidence);
  const outboundCheck2 = verifyOutboundPrivacy(evidenceJson, privateSignals);
  const localPrivateComp = toolResults.find((r) => r.requestLocalPrivate !== null)?.requestLocalPrivate ?? null;

  let finalReply = "";
  let rawDraftReply: string | null = null;
  let validationStatus: SystemBResponse["validationStatus"] = "SKIPPED";
  let validationIssues: string[] = [...rejectedToolErrors];
  let responseStatus: SystemBResponse["responseStatus"] = "DETERMINISTIC";
  let fallbackReason: string | null = null;

  const attemptsRemaining = MAX_PROVIDER_ATTEMPTS_PER_TURN - providerCalls.reduce((s, c) => s + c.attempts, 0);
  if (!outboundCheck2.ok) {
    finalReply = buildTaskAlignedRecoveryReply(effectiveLang, toolResults, pass1.decision.userIntentSummary);
    validationStatus = "RECOVERED";
    validationIssues = [...validationIssues, ...outboundCheck2.reasons];
    fallbackReason = "OUTBOUND_EVIDENCE_PRIVACY_GUARD";
    responseStatus = "FALLBACK";
  } else if (pass1.telemetry.error !== null || attemptsRemaining <= 0) {
    finalReply = buildTaskAlignedRecoveryReply(effectiveLang, toolResults, pass1.decision.userIntentSummary);
    validationStatus = "RECOVERED";
    fallbackReason = pass1.telemetry.error ? `PLANNER_ERROR:${pass1.telemetry.error}` : "ATTEMPT_BUDGET_REACHED";
    responseStatus = "FALLBACK";
  } else {
    // 5. Gemini evidence-grounded explanation
    const gen = await options.modelAdapter.generateExplanation({
      scrubbedQuestion,
      language: effectiveLang,
      learnerStage: pass1.decision.learnerStage,
      userIntentSummary: pass1.decision.userIntentSummary,
      sanitizedEvidence,
      unknowns: allUnknowns,
      localPrivateNotePresent: Boolean(localPrivateComp),
    });
    providerCalls.push(gen.telemetry);
    rawDraftReply = gen.draftReply;

    if (gen.telemetry.error !== null || !gen.draftReply) {
      finalReply = buildTaskAlignedRecoveryReply(effectiveLang, toolResults, pass1.decision.userIntentSummary);
      validationStatus = "RECOVERED";
      fallbackReason = gen.telemetry.error ? `EXPLANATION_ERROR:${gen.telemetry.error}` : "EMPTY_EXPLANATION";
      responseStatus = "FALLBACK";
    } else {
      // 6. Hard factual, identity, script, safety validation + targeted repair / task-aligned recovery
      const val = validateAndRepairDraft({
        draftReply: gen.draftReply,
        language: effectiveLang,
        toolResults,
        privateSignals,
        userIntentSummary: pass1.decision.userIntentSummary,
      });
      finalReply = val.reply;
      validationStatus = val.status;
      validationIssues = [...validationIssues, ...val.issues];
      responseStatus = val.status === "RECOVERED" ? "FALLBACK" : "AI_ASSISTED";
      if (val.status === "RECOVERED") fallbackReason = "VALIDATOR_TASK_RECOVERY";
    }
  }

  // Append local-only private historical comparison note (never seen by Gemini, never persisted!)
  if (localPrivateComp) {
    const privateNote = effectiveLang === "ta"
      ? `\n\nதனிப்பட்ட ஒப்பீடு (இந்தக் கேள்விக்கு மட்டுமே; சேமிக்கப்படாது): ${localPrivateComp.cutoffMark}${localPrivateComp.community ? ` ${localPrivateComp.community}` : ""} மதிப்பெண்ணிற்குக் கீழே அல்லது சமமாக ${localPrivateComp.atOrBelowCount} முந்தைய பதிவுகளும், மேலே ${localPrivateComp.aboveCount} பதிவுகளும் உள்ளன (இது உத்தரவாதம் அல்ல).`
      : `\n\nPrivate comparison note (this turn only; never saved): ${localPrivateComp.atOrBelowCount} historical observation(s) were at or below ${localPrivateComp.cutoffMark}${localPrivateComp.community ? ` (${localPrivateComp.community})` : ""} and ${localPrivateComp.aboveCount} were above (purely historical arithmetic, not a guarantee).`;
    finalReply += privateNote;
  }

  // Update PUBLIC state only (ZERO marks/cutoff/community!)
  const newColleges = [...new Set(toolResults.flatMap((r) => r.resolvedEntities.colleges.map((c) => c.collegeCode)))].slice(0, 5);
  const newBranches = [...new Set(toolResults.flatMap((r) => r.resolvedEntities.branchCodes))].slice(0, 5);
  const lastHistFilters = toolResults.find((r) => r.toolName === "get_historical_admissions")?.effectivePublicFilters;

  const nextState: SystemBPublicState = {
    sessionId: request.sessionId,
    turnCount: priorState.turnCount + 1,
    activeTrack,
    academicStream: effectiveAcademicStream,
    selectedCollegeCodes: newColleges.length > 0 ? newColleges : baseState.selectedCollegeCodes,
    selectedBranchCodes: newBranches.length > 0 ? newBranches : baseState.selectedBranchCodes,
    lastPublicFilters: lastHistFilters ?? baseState.lastPublicFilters,
    recentTurnSummaries: [...priorState.recentTurnSummaries.slice(-4), pass1.decision.userIntentSummary || "turn"],
  };
  store.set(nextState);

  const presentation = chooseBestPresentation(toolResults, activeTrack, effectiveLang, finalReply);

  return buildFinalResponse({
    reply: finalReply,
    language: effectiveLang,
    responseStatus,
    activeTrack,
    presentation,
    toolResults,
    toolExecutions,
    validationStatus,
    validationIssues,
    fallbackReason,
    providerCalls,
    publicState: nextState,
    scrubbedQuestion,
    plannerDecisions,
    rawDraftReply,
    privacyCheckPassed: outboundCheck1.ok && outboundCheck2.ok,
  });
}

function buildFinalResponse(input: {
  readonly reply: string;
  readonly language: SupportedLanguage;
  readonly responseStatus: SystemBResponse["responseStatus"];
  readonly activeTrack: "tnea" | "tn_awareness";
  readonly presentation: MentorStructuredPresentation | null;
  readonly toolResults: readonly CommonToolResult[];
  readonly toolExecutions: SystemBResponse["toolExecutions"];
  readonly validationStatus: SystemBResponse["validationStatus"];
  readonly validationIssues: readonly string[];
  readonly fallbackReason: string | null;
  readonly providerCalls: readonly ProviderCallTelemetry[];
  readonly publicState: SystemBPublicState;
  readonly scrubbedQuestion: string;
  readonly plannerDecisions: readonly PlannerDecision[];
  readonly rawDraftReply: string | null;
  readonly privacyCheckPassed: boolean;
}): SystemBResponse {
  const sourcesMap = new Map<string, SourceReference>();
  for (const tr of input.toolResults) {
    for (const s of tr.sourceReferences) {
      if (!sourcesMap.has(s.sourceId)) sourcesMap.set(s.sourceId, s);
    }
  }
  return {
    reply: input.reply,
    language: input.language,
    responseStatus: input.responseStatus,
    activeTrack: input.activeTrack,
    presentation: input.presentation,
    sources: [...sourcesMap.values()],
    evidenceIds: [...new Set(input.toolResults.flatMap((r) => r.evidenceIds))],
    unknowns: [...new Set(input.toolResults.flatMap((r) => r.unknowns))],
    toolExecutions: input.toolExecutions,
    validationStatus: input.validationStatus,
    validationIssues: input.validationIssues,
    fallbackReason: input.fallbackReason,
    telemetry: {
      providerCalls: input.providerCalls,
      totalProviderAttempts: input.providerCalls.reduce((s, c) => s + c.attempts, 0),
      totalToolCalls: input.toolExecutions.length,
      totalInputTokens: input.providerCalls.reduce((s, c) => s + c.inputTokens, 0),
      totalOutputTokens: input.providerCalls.reduce((s, c) => s + c.outputTokens, 0),
      totalCostInr: Number(input.providerCalls.reduce((s, c) => s + c.estimatedCostInr, 0).toFixed(6)),
      totalLatencyMs: input.providerCalls.reduce((s, c) => s + c.latencyMs, 0),
    },
    publicState: input.publicState,
    debugTrace: {
      scrubbedQuestion: input.scrubbedQuestion,
      plannerDecisions: input.plannerDecisions,
      rawDraftReply: input.rawDraftReply,
      modelFacingEvidenceKeys: input.toolResults.flatMap((r) => Object.keys(r.modelProjection)),
      privacyCheckPassed: input.privacyCheckPassed,
    },
  };
}
