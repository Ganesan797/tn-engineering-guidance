import type { SupportedLanguage } from "../../m5/bilingual-copy.ts";
import { HistoricalRepository } from "../../m5/historical-data.ts";
import {
  detectM9ExplicitCollegeCodes,
} from "../m9-handoff.ts";
import type { MentorStructuredPresentation } from "../types.ts";
import type { SystemBModelAdapter } from "./gemini-adapter.ts";
import {
  detectLocalAcademicStream,
  extractRequestLocalPrivateSignals,
  scrubQuestionForModel,
  verifyOutboundEvidencePrivacy,
  verifyOutboundPrivacy,
} from "./privacy.ts";
import {
  evaluateEligibilityGate,
  validateAndApplyQualificationClaims,
} from "./qualification.ts";
import {
  applySearchStatePatch,
  createEmptySearchState,
  enforceSearchStateOnToolArgs,
  getExplicitlyClearedFields,
  updateSearchStateAfterTools,
} from "./search-state.ts";
import { reconcileToolBranchCodes } from "./programme-identity.ts";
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
import {
  buildTaskAlignedRecoveryReply,
  checkHardInvariants,
  extractContaminatedSpans,
  extractSafeParagraphs,
  stripContradictoryHistoricalUnavailability,
  stripInternalKnowledgeIdPrefix,
  stripInternalOutputArtifacts,
  stripLiteralMarkdownBold,
  stripPhantomTableReferences,
  validateAndRepairDraft,
} from "./validator.ts";

const MAX_PROVIDER_ATTEMPTS_PER_TURN = 3;
const MAX_LANGUAGE_REPAIR_CALLS_PER_TURN = 1;
const MAX_TOOL_CALLS_PER_TURN = 6;

function createInitialState(sessionId: string): SystemBPublicState {
  return {
    sessionId,
    turnCount: 0,
    activeTrack: "tnea",
    academicStream: null,
    qualifications: {},
    searchState: createEmptySearchState(),
    selectedCollegeCodes: [],
    selectedBranchCodes: [],
    lastPublicFilters: {},
    recentTurnSummaries: [],
  };
}

export class SystemBSessionStore {
  private readonly sessions = new Map<string, SystemBPublicState>();

  public get(sessionId: string): SystemBPublicState {
    return this.sessions.get(sessionId) ?? createInitialState(sessionId);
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

function cleanStudentProseForPresentation(rawReply: string): string {
  // Strip raw Markdown bold/italic/heading syntax cleanly while preserving readable lines & headings.
  return stripLiteralMarkdownBold(rawReply)
    .replace(/^[ \t]*#{1,6}[ \t]+(.+)$/gm, "$1")
    .replace(/(^|[\s(])\*([^*\n]{1,60})\*(?=[\s.,;:!?)]|$)/g, "$1$2")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const ANAPHORIC_COLLEGE_FOLLOWUP_RE =
  /\b(?:these|those|them|their|both|same\s+colleges?|above\s+colleges?|two\s+colleges?|from\s+that\s+list)\b|இவை|இந்தக்?\s*கல்லூரி|இரண்டு\s*கல்லூரி|அவற்றின்|அந்தக்?\s*கல்லூரி/i;

const GENERIC_CONCEPTUAL_COMPARISON_RE =
  /\b(?:how\s+(?:do\s+i|to)\s+compare|hostel\s+(?:far\s+from\s+home|vs|or)|day\s+scholar|distant\s+hostel)\b|எப்படி\s*ஒப்பிடு|விடுதிக்?\s*கல்லூரி.*நாள்\s*மாணவர்|நாள்\s*மாணவர்.*விடுதிக்?\s*கல்லூரி/i;

function chooseBestPresentation(
  results: readonly CommonToolResult[],
  activeTrack: "tnea" | "tn_awareness",
  language: SupportedLanguage,
  rawReply: string,
  suppressUnrelatedComparisonCard = false,
): MentorStructuredPresentation | null {
  const reply = cleanStudentProseForPresentation(rawReply);
  const histRes = results.find((r) => r.toolName === "get_historical_admissions" && r.presentationData);
  const hist = histRes?.presentationData as MentorStructuredPresentation | undefined;
  const cmpRes = suppressUnrelatedComparisonCard
    ? undefined
    : results.find((r) => r.toolName === "get_college_facts" && r.presentationData);
  const cmp = cmpRes?.presentationData as MentorStructuredPresentation | undefined;

  // SE-02-C Checkpoint 1: Respect the student's primary task.
  // When comparison factors are present (e.g. comparing 2+ colleges), lead with comparison_factors
  // and attach any historical table as expandable supporting evidence instead of overwriting it.
  if (cmp && cmp.kind === "comparison_factors") {
    const mergedSources = [...cmp.sources];
    const seenSrc = new Set(mergedSources.map((s) => `${s.title}|${s.cycle ?? ""}|${s.url ?? ""}`));
    if (hist) {
      for (const s of hist.sources) {
        const k = `${s.title}|${s.cycle ?? ""}|${s.url ?? ""}`;
        if (!seenSrc.has(k)) { seenSrc.add(k); mergedSources.push(s); }
      }
    }
    const supportingHistory =
      hist && hist.kind === "historical_table" && hist.rows.length > 0
        ? {
            subjectLabel: hist.subjectLabel,
            quotaLabel: hist.quotaLabel,
            yearsLabel: hist.yearsLabel,
            scopeDisclosure: hist.scopeDisclosure,
            totalRecords: hist.totalRecords,
            totalColleges: hist.totalColleges,
            totalProgrammes: hist.totalProgrammes,
            rows: hist.rows,
          }
        : undefined;
    // Filter any supporting-history footer notes so unrelated college codes never leak onto the comparison card.
    const allowedCmpCodes = new Set(cmp.options.map((o) => String(o.id ?? "")));
    const isScopedToCmp = (line: string): boolean => {
      if (allowedCmpCodes.size === 0) return true;
      const m = line.match(/\bCollege\s+(\d{1,4})\b/i) ?? line.match(/\((\d{1,4})\)/);
      if (!m) return true;
      const code = String(parseInt(m[1], 10));
      return /^20[23]\d$/.test(code) || allowedCmpCodes.has(code);
    };
    const scopedHistUnknowns = (hist?.unknowns ?? []).filter(isScopedToCmp);
    const scopedHistUnknownDetails = (hist?.unknownDetails ?? []).filter(isScopedToCmp);
    const mergedUnknowns = [...new Set([...(cmp.unknowns ?? []), ...scopedHistUnknowns])];
    const mergedUnknownDetails = [...new Set([...(cmp.unknownDetails ?? []), ...scopedHistUnknownDetails])];
    return {
      ...cmp,
      narrative: reply,
      sources: mergedSources,
      ...(mergedUnknowns.length > 0 ? { unknowns: mergedUnknowns } : {}),
      ...(mergedUnknownDetails.length > 0 ? { unknownDetails: mergedUnknownDetails } : {}),
      ...(supportingHistory ? { supportingHistory } : {}),
    };
  }

  // Always preserve validated Gemini explanations alongside historical_table!
  if (hist && hist.kind === "historical_table") {
    return {
      ...hist,
      narrative: reply,
    };
  }
  const offeringDir = results.find((r) => r.toolName === "list_colleges_by_programme" && r.presentationData);
  if (offeringDir?.presentationData) {
    return {
      ...(offeringDir.presentationData as MentorStructuredPresentation),
      narrative: reply,
    };
  }
  if (cmp) {
    return { ...cmp, narrative: reply };
  }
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
  const priorState = request.resetTopic ? createInitialState(request.sessionId) : store.get(request.sessionId);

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
        languageRepairAttempted: false,
        languageRepairSucceeded: false,
        qualificationConflicts: [],
        excludedCollegeCodes: priorState.searchState.excludedCollegeCodes,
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

  // 2. Pass-1 Gemini conversational understanding, qualification extraction & search-state patch
  const pass1 = await options.modelAdapter.planTools({
    scrubbedQuestion,
    uiLanguage: request.language,
    publicState: priorState,
    pass: 1,
  });
  providerCalls.push(pass1.telemetry);
  plannerDecisions.push(pass1.decision);

  const effectiveLang: SupportedLanguage = pass1.decision.responseLanguage ?? request.language;
  const topicReset = pass1.decision.topicTransition === "RESET_NEW_TOPIC";

  // M3.1A: Validate & apply typed qualification claims (verbatim span, negation/conflict guards, hypothetical isolation)
  const qualUpdate = validateAndApplyQualificationClaims({
    prior: priorState.qualifications,
    rawClaims: pass1.decision.qualificationClaims,
    rawQuestion: request.question,
    turnNumber: priorState.turnCount + 1,
    topicReset,
  });

  // M3.1B: Apply validated search-state patch (KEEP/ADD/REPLACE/REMOVE/CLEAR)
  const clearedFields = getExplicitlyClearedFields(pass1.decision.searchStatePatch, topicReset);
  let workingSearchState = applySearchStatePatch(
    priorState.searchState,
    pass1.decision.searchStatePatch,
    topicReset,
  );

  const effectiveAcademicStream =
    qualUpdate.derivedAcademicStream ??
    localAcademicStream ??
    pass1.decision.academicStreamDetected ??
    (topicReset ? null : priorState.academicStream);

  const activeTrack: "tnea" | "tn_awareness" =
    effectiveAcademicStream === "BIO_NO_MATH" || effectiveAcademicStream === "COMMERCE_ARTS"
      ? "tn_awareness"
      : pass1.decision.activeTrack;

  // M3.3B: Dependency-ordered Pass-1 execution — ALWAYS execute resolve_entities FIRST
  // so dependent tools receive resolved entity IDs without requiring an extra Gemini call.
  const orderedPass1Calls = [
    ...pass1.decision.toolCalls.filter((c) => c.toolName === "resolve_entities"),
    ...pass1.decision.toolCalls.filter((c) => c.toolName !== "resolve_entities"),
  ];

  let resolvedCollegeCodesFromPass1: string[] = [];
  let resolvedBranchCodesFromPass1: string[] = [];
  const explicitFilterConflicts: string[] = [];

  const explicitCollegesInRawTurn = detectM9ExplicitCollegeCodes(request.question);
  const isAnaphoricCollegeFollowUp =
    Boolean(pass1.decision.followUpRequest) || ANAPHORIC_COLLEGE_FOLLOWUP_RE.test(request.question);
  const isGenericConceptualQuery =
    explicitCollegesInRawTurn.length === 0 && GENERIC_CONCEPTUAL_COMPARISON_RE.test(request.question);

  const patchForTurn = pass1.decision.searchStatePatch;
  const turnMentionsTypeFilter = /\b(govt|government|aided|private|self[- ]financing|sfc|university|constituent)\b|அரசு|உதவி\s*பெறும்|தனியார்|சுயநிதி/i.test(request.question);
  const turnReplacesProgramme =
    patchForTurn?.programmeCodes?.op === "REPLACE" ||
    /\b(instead\s+of|switch\s+to|change\s+to|badhila|badila|bathila)\b|பதிலாக|பதிலா|மாற்றி/i.test(request.question);
  const turnClearsDiscoveryForExplicitColleges =
    !turnMentionsTypeFilter &&
    !(patchForTurn?.institutionTypes && (patchForTurn.institutionTypes.op === "ADD" || patchForTurn.institutionTypes.op === "REPLACE")) &&
    !(patchForTurn?.districts && (patchForTurn.districts.op === "ADD" || patchForTurn.districts.op === "REPLACE")) &&
    (priorState.searchState.activeDistricts.length > 0 || priorState.searchState.institutionTypes.length > 0);

  for (const rawCall of orderedPass1Calls) {
    if (toolExecutions.length >= MAX_TOOL_CALLS_PER_TURN) break;
    const validated = validateToolCall(rawCall);
    if (!validated.ok || !validated.call) {
      rejectedToolErrors.push(...validated.errors);
      continue;
    }

    // SE-04B Authoritative Entity Boundary: Never invoke get_college_facts with stale session
    // colleges on generic conceptual questions (e.g. hostel vs day scholar) that name zero colleges.
    if (
      validated.call.toolName === "get_college_facts" &&
      explicitCollegesInRawTurn.length === 0 &&
      resolvedCollegeCodesFromPass1.length === 0 &&
      (isGenericConceptualQuery || !isAnaphoricCollegeFollowUp)
    ) {
      continue;
    }

    const enforced = enforceSearchStateOnToolArgs(
      validated.call.toolName,
      validated.call.args,
      workingSearchState,
      options.repository,
      {
        resolvedBranchCodes: resolvedBranchCodesFromPass1,
        resolvedCollegeCodes: resolvedCollegeCodesFromPass1,
        clearedFields,
      },
    );
    // M3.5-E Phase 2A / SE-02-C: Reconcile planner-proposed branchCodes against explicit governed
    // programme aliases in the student's current message (prevents Production -> PE, BT -> EC/EI, MS, TS).
    if (
      validated.call.toolName === "get_programme_guidance" ||
      validated.call.toolName === "get_historical_admissions" ||
      validated.call.toolName === "list_colleges_by_programme"
    ) {
      const reconciled = reconcileToolBranchCodes({
        toolName: validated.call.toolName,
        rawQuestion: request.question,
        proposedBranchCodes: (enforced.args.branchCodes as string[] | undefined) ?? [],
        resolvedBranchCodesFromPass1,
        isTopicReset: topicReset,
      });
      if (reconciled.explicitTurnBranchCodes.length > 0) {
        enforced.args.branchCodes = reconciled.branchCodes;
      }
    }
    if (enforced.explicitFilterConflicts.length > 0) {
      explicitFilterConflicts.push(...enforced.explicitFilterConflicts);
    }
    if (validated.call.toolName === "get_college_facts" && ((enforced.args.collegeCodes as string[] | undefined)?.length ?? 0) === 0 && enforced.droppedExcluded.length > 0) {
      workingSearchState = {
        ...workingSearchState,
        excludedCollegeCodes: [...new Set([...workingSearchState.excludedCollegeCodes, ...enforced.droppedExcluded])],
      };
      continue;
    }

    const res = executeSystemBTool(validated.call.toolName, enforced.args, {
      rawQuestion: request.question,
      language: effectiveLang,
      privateSignals,
      repository: options.repository,
      resolvedCollegeCodesFromPass1,
      resolvedBranchCodesFromPass1,
    });
    toolExecutions.push({ toolName: validated.call.toolName, status: res.status, args: enforced.args });
    toolResults.push(res);

    if (validated.call.toolName === "resolve_entities") {
      resolvedCollegeCodesFromPass1 = [...new Set([...resolvedCollegeCodesFromPass1, ...res.resolvedEntities.colleges.map((c) => c.collegeCode)])];
      resolvedBranchCodesFromPass1 = turnReplacesProgramme && res.resolvedEntities.branchCodes.length > 0
        ? [...new Set(res.resolvedEntities.branchCodes)]
        : [...new Set([...resolvedBranchCodesFromPass1, ...res.resolvedEntities.branchCodes])];
    }

    const mpExcluded = (res.modelProjection as { excludedCollegeCodes?: readonly string[] }).excludedCollegeCodes ?? [];
    const explicitMentionsOnly =
      validated.call.toolName === "resolve_entities" &&
      ((((enforced.args.collegeMentions as string[] | undefined)?.length ?? 0) > 0) ||
        (((enforced.args.collegeCodes as string[] | undefined)?.length ?? 0) > 0));

    workingSearchState = updateSearchStateAfterTools({
      state: workingSearchState,
      toolName: validated.call.toolName,
      toolArgs: enforced.args,
      resolvedCollegeCodes: res.resolvedEntities.colleges.map((c) => c.collegeCode),
      resolvedBranchCodes: res.resolvedEntities.branchCodes,
      excludedCollegeCodes: [...enforced.droppedExcluded, ...mpExcluded],
      explicitMentionsOnly,
      replacedProgrammes: turnReplacesProgramme,
      clearedDiscoveryFiltersForExplicitColleges: turnClearsDiscoveryForExplicitColleges,
    });
  }

  // M3.5-D P1: If the planner refined an already-active historical search via searchStatePatch
  // but omitted the corresponding get_historical_admissions call, execute the missing governed
  // retrieval locally (zero extra Gemini call, zero keyword intent router, zero duplicates).
  const patch = pass1.decision.searchStatePatch;
  const refinedSearchFilter = Boolean(
    patch &&
    ((patch.districts && patch.districts.op !== "KEEP") ||
      (patch.institutionTypes && patch.institutionTypes.op !== "KEEP") ||
      (patch.programmeCodes && patch.programmeCodes.op !== "KEEP") ||
      (patch.years && patch.years.op !== "KEEP") ||
      (patch.rounds && patch.rounds.op !== "KEEP") ||
      (patch.quota && patch.quota.op !== "KEEP")),
  );
  const hasHistoricalInPass1 = toolExecutions.some((e) => e.toolName === "get_historical_admissions");
  const hasDirectoryInPass1 = toolExecutions.some((e) => e.toolName === "list_colleges_by_programme");
  const hasOtherPrimaryTool = toolExecutions.some((e) => e.toolName !== "resolve_entities");
  const hadActiveHistorical = Boolean(
    priorState.searchState.hasActiveHistoricalSearch ||
    priorState.searchState.lastDisplayedSampleCollegeCodes.length > 0,
  );
  const hadActiveDirectory = Boolean(
    priorState.searchState.hasActiveDirectorySearch ||
    (priorState.searchState.activeDistricts.length > 0 && priorState.searchState.requestedProgrammeCodes.length > 0),
  );
  const hasValidRetrievalScope =
    workingSearchState.activeDistricts.length > 0 ||
    workingSearchState.explicitlySelectedCollegeCodes.length > 0;
  const resolveBlockedForClarification = toolResults.some(
    (r) => r.toolName === "resolve_entities" && r.status === "CLARIFICATION_REQUIRED",
  );
  const shouldExecuteMissingHistorical =
    !topicReset &&
    !pass1.decision.needsClarification &&
    !resolveBlockedForClarification &&
    refinedSearchFilter &&
    !hasHistoricalInPass1 &&
    !hasOtherPrimaryTool &&
    hadActiveHistorical &&
    hasValidRetrievalScope &&
    toolExecutions.length < MAX_TOOL_CALLS_PER_TURN;

  // SE-04B Filter Execution Guard: Execute list_colleges_by_programme locally when a follow-up
  // refines filters (e.g. "government and aided colleges only") on an active directory search
  // and the planner omitted the tool call (zero extra Gemini calls, zero generic portal prose).
  const shouldExecuteMissingDirectory =
    !topicReset &&
    !pass1.decision.needsClarification &&
    !resolveBlockedForClarification &&
    (refinedSearchFilter || (turnMentionsTypeFilter && hadActiveDirectory)) &&
    !hasHistoricalInPass1 &&
    !hasDirectoryInPass1 &&
    !hasOtherPrimaryTool &&
    !hadActiveHistorical &&
    hadActiveDirectory &&
    workingSearchState.requestedProgrammeCodes.length > 0 &&
    toolExecutions.length < MAX_TOOL_CALLS_PER_TURN;

  if (shouldExecuteMissingDirectory) {
    const inferredTypes = [...workingSearchState.institutionTypes];
    if (inferredTypes.length === 0 && turnMentionsTypeFilter) {
      if (/\b(?:govt|government)\b|அரசு/i.test(request.question)) inferredTypes.push("GOVERNMENT");
      if (/\baided\b|உதவி\s*பெறும்/i.test(request.question)) inferredTypes.push("AIDED");
      if (/\b(?:private|self[- ]financing|sfc)\b|தனியார்|சுயநிதி/i.test(request.question)) inferredTypes.push("SFC");
    }
    const dirEnforced = enforceSearchStateOnToolArgs(
      "list_colleges_by_programme",
      {
        branchCodes: workingSearchState.requestedProgrammeCodes,
        districts: workingSearchState.activeDistricts,
        institutionTypes: inferredTypes,
      },
      { ...workingSearchState, institutionTypes: inferredTypes, institutionTypesExplicit: inferredTypes.length > 0 },
      options.repository,
      {
        resolvedBranchCodes: resolvedBranchCodesFromPass1,
        resolvedCollegeCodes: resolvedCollegeCodesFromPass1,
        clearedFields,
      },
    );
    const res = executeSystemBTool("list_colleges_by_programme", dirEnforced.args, {
      rawQuestion: request.question,
      language: effectiveLang,
      privateSignals,
      repository: options.repository,
      resolvedCollegeCodesFromPass1,
      resolvedBranchCodesFromPass1,
    });
    toolExecutions.push({ toolName: "list_colleges_by_programme", status: res.status, args: dirEnforced.args });
    toolResults.push(res);
    workingSearchState = updateSearchStateAfterTools({
      state: { ...workingSearchState, institutionTypes: inferredTypes, institutionTypesExplicit: inferredTypes.length > 0 },
      toolName: "list_colleges_by_programme",
      toolArgs: dirEnforced.args,
      resolvedCollegeCodes: res.resolvedEntities.colleges.map((c) => c.collegeCode),
      resolvedBranchCodes: res.resolvedEntities.branchCodes,
      excludedCollegeCodes: [],
      explicitMentionsOnly: false,
    });
  }

  // SE-02-E Task-Completion Guard: when the student supplies a cutoff mark or community
  // for a district/college/branch query and the planner ran only list_colleges_by_programme
  // (offering directory), execute get_historical_admissions locally alongside it using
  // already-validated filters so the student receives both directory and historical observations.
  // ZERO cutoff/community values are ever sent to Gemini.
  const directoryOnlyCall = toolExecutions.find((e) => e.toolName === "list_colleges_by_programme");
  const isPurePolicyOrFinancialQuery = toolExecutions.some(
    (e) => e.toolName === "get_financial_support" || e.toolName === "get_admission_rules",
  );
  const shouldExecuteHistoricalForCutoffExploration =
    privateSignals.suppliedInCurrentTurn &&
    !hasHistoricalInPass1 &&
    !isPurePolicyOrFinancialQuery &&
    !pass1.decision.needsClarification &&
    !resolveBlockedForClarification &&
    Boolean(directoryOnlyCall) &&
    toolExecutions.length < MAX_TOOL_CALLS_PER_TURN;

  if (shouldExecuteHistoricalForCutoffExploration && directoryOnlyCall) {
    const dirArgs = directoryOnlyCall.args;
    const histArgsRaw: Record<string, unknown> = {
      ...(Array.isArray(dirArgs.branchCodes) && dirArgs.branchCodes.length > 0 ? { branchCodes: dirArgs.branchCodes } : {}),
      ...(Array.isArray(dirArgs.districts) && dirArgs.districts.length > 0 ? { districts: dirArgs.districts } : {}),
      ...(Array.isArray(dirArgs.institutionTypes) && dirArgs.institutionTypes.length > 0 ? { institutionTypes: dirArgs.institutionTypes } : {}),
    };
    const hasHistScope =
      Array.isArray(histArgsRaw.districts) ||
      workingSearchState.activeDistricts.length > 0 ||
      workingSearchState.explicitlySelectedCollegeCodes.length > 0;
    if (hasHistScope) {
      const enforced = enforceSearchStateOnToolArgs(
        "get_historical_admissions",
        histArgsRaw,
        workingSearchState,
        options.repository,
        {
          resolvedBranchCodes: resolvedBranchCodesFromPass1,
          resolvedCollegeCodes: resolvedCollegeCodesFromPass1,
          clearedFields,
        },
      );
      if (enforced.explicitFilterConflicts.length > 0) {
        explicitFilterConflicts.push(...enforced.explicitFilterConflicts);
      }
      const res = executeSystemBTool("get_historical_admissions", enforced.args, {
        rawQuestion: request.question,
        language: effectiveLang,
        privateSignals,
        repository: options.repository,
        resolvedCollegeCodesFromPass1,
        resolvedBranchCodesFromPass1,
      });
      toolExecutions.push({ toolName: "get_historical_admissions", status: res.status, args: enforced.args });
      toolResults.push(res);
      const mpExcluded = (res.modelProjection as { excludedCollegeCodes?: readonly string[] }).excludedCollegeCodes ?? [];
      workingSearchState = updateSearchStateAfterTools({
        state: workingSearchState,
        toolName: "get_historical_admissions",
        toolArgs: enforced.args,
        resolvedCollegeCodes: res.resolvedEntities.colleges.map((c) => c.collegeCode),
        resolvedBranchCodes: res.resolvedEntities.branchCodes,
        excludedCollegeCodes: [...enforced.droppedExcluded, ...mpExcluded],
        explicitMentionsOnly: false,
      });
    }
  }

  if (shouldExecuteMissingHistorical) {
    const enforced = enforceSearchStateOnToolArgs(
      "get_historical_admissions",
      {},
      workingSearchState,
      options.repository,
      {
        resolvedBranchCodes: resolvedBranchCodesFromPass1,
        resolvedCollegeCodes: resolvedCollegeCodesFromPass1,
        clearedFields,
      },
    );
    if (enforced.explicitFilterConflicts.length > 0) {
      explicitFilterConflicts.push(...enforced.explicitFilterConflicts);
    }
    try {
      const res = executeSystemBTool("get_historical_admissions", enforced.args, {
        rawQuestion: request.question,
        language: effectiveLang,
        privateSignals,
        repository: options.repository,
        resolvedCollegeCodesFromPass1,
        resolvedBranchCodesFromPass1,
      });
      toolExecutions.push({ toolName: "get_historical_admissions", status: res.status, args: enforced.args });
      toolResults.push(res);

      const mpExcluded = (res.modelProjection as { excludedCollegeCodes?: readonly string[] }).excludedCollegeCodes ?? [];
      workingSearchState = updateSearchStateAfterTools({
        state: workingSearchState,
        toolName: "get_historical_admissions",
        toolArgs: enforced.args,
        resolvedCollegeCodes: res.resolvedEntities.colleges.map((c) => c.collegeCode),
        resolvedBranchCodes: res.resolvedEntities.branchCodes,
        excludedCollegeCodes: [...enforced.droppedExcluded, ...mpExcluded],
        explicitMentionsOnly: false,
      });
    } catch {
      // Never reuse stale prior rows on retrieval failure.
      workingSearchState = {
        ...workingSearchState,
        lastDisplayedSampleCollegeCodes: [],
        excludedCollegeCodes: [...new Set([...workingSearchState.excludedCollegeCodes, ...enforced.droppedExcluded])],
      };
      toolExecutions.push({ toolName: "get_historical_admissions", status: "UNAVAILABLE", args: enforced.args });
      toolResults.push({
        toolName: "get_historical_admissions",
        status: "UNAVAILABLE",
        resolvedEntities: {
          colleges: [],
          branchCodes: [],
          offerings: [],
          unverifiedOfferings: [],
          ambiguousCollegeMentions: [],
          unresolvedCollegeMentions: [],
          conflictingNameAndCode: false,
        },
        effectivePublicFilters: {
          collegeCodes: (enforced.args.collegeCodes as string[] | undefined) ?? [],
          branchCodes: (enforced.args.branchCodes as string[] | undefined) ?? [],
          districts: (enforced.args.districts as string[] | undefined) ?? [],
          institutionTypes: (enforced.args.institutionTypes as SystemBPublicState["searchState"]["institutionTypes"] | undefined) ?? [],
          years: (enforced.args.years as number[] | undefined) ?? [],
          rounds: (enforced.args.rounds as SystemBPublicState["searchState"]["rounds"] | undefined) ?? [],
          quota: enforced.args.quota as SystemBPublicState["searchState"]["quota"] | undefined,
        },
        verifiedFacts: [],
        evidenceIds: [],
        sourceReferences: [],
        applicability: "Governed historical retrieval failed for the refined filters; stale results were not reused.",
        unknowns: [
          effectiveLang === "ta"
            ? "தேர்ந்தெடுத்த புதிய வடிகட்டலுக்கு முந்தைய சேர்க்கைத் தரவுகளை தற்போது பெற முடியவில்லை; பழைய முடிவுகள் மீண்டும் காட்டப்படவில்லை."
            : "Historical admission records could not be retrieved for the refined filters right now; stale results were not reused.",
        ],
        presentationData: null,
        modelProjection: {
          totalMatchingRecords: 0,
          totalMatchingColleges: 0,
          retrievalFailed: true,
          staleResultsSuppressed: true,
        },
        requestLocalPrivate: null,
      });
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

    const nextState = buildNextPublicState(priorState, {
      activeTrack,
      academicStream: effectiveAcademicStream,
      qualifications: qualUpdate.qualifications,
      searchState: workingSearchState,
      summary: pass1.decision.userIntentSummary || "clarification",
    });
    store.set(nextState);
    return buildFinalResponse({
      reply: stripLiteralMarkdownBold(clarificationText),
      language: effectiveLang,
      responseStatus: "CLARIFICATION_REQUIRED",
      activeTrack,
      presentation: null,
      toolResults,
      toolExecutions,
      validationStatus: "SKIPPED",
      validationIssues: [...rejectedToolErrors, ...qualUpdate.conflicts],
      fallbackReason: null,
      providerCalls,
      publicState: nextState,
      scrubbedQuestion,
      plannerDecisions,
      rawDraftReply: null,
      languageRepairAttempted: false,
      languageRepairSucceeded: false,
      qualificationConflicts: qualUpdate.conflicts,
      eligibilityGateStatus: "ALLOW",
      excludedCollegeCodes: workingSearchState.excludedCollegeCodes,
      privacyCheckPassed: true,
    });
  }

  // 3. Optional Pass-2 dependent planning (verify outbound privacy before Pass-2 dispatch too!)
  const totalAttemptsSoFar = providerCalls.reduce((s, c) => s + c.attempts, 0);
  const priorToolProjectionsForPass2 = toolResults.map((r) => ({ toolName: r.toolName, ...r.modelProjection }));
  const pass2Privacy = verifyOutboundPrivacy(
    scrubbedQuestion,
    privateSignals,
  );
  const pass2EvidencePrivacy = verifyOutboundEvidencePrivacy(
    toolResults.map((r) => ({ toolName: r.toolName, evidence: r.modelProjection })),
    privateSignals,
  );
  if (
    pass1.decision.needsSecondPassAfterEntityResolution &&
    pass2Privacy.ok &&
    pass2EvidencePrivacy.ok &&
    toolExecutions.length < MAX_TOOL_CALLS_PER_TURN &&
    totalAttemptsSoFar <= MAX_PROVIDER_ATTEMPTS_PER_TURN - 2
  ) {
    const pass2 = await options.modelAdapter.planTools({
      scrubbedQuestion,
      uiLanguage: effectiveLang,
      publicState: {
        ...priorState,
        qualifications: qualUpdate.qualifications,
        searchState: workingSearchState,
        selectedCollegeCodes: workingSearchState.explicitlySelectedCollegeCodes,
        selectedBranchCodes: workingSearchState.requestedProgrammeCodes,
      },
      pass: 2,
      priorToolProjections: priorToolProjectionsForPass2,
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
      if (
        validated.call.toolName === "get_college_facts" &&
        explicitCollegesInRawTurn.length === 0 &&
        resolvedCollegeCodesFromPass1.length === 0 &&
        (isGenericConceptualQuery || !isAnaphoricCollegeFollowUp)
      ) {
        continue;
      }
      const enforced = enforceSearchStateOnToolArgs(
        validated.call.toolName,
        validated.call.args,
        workingSearchState,
        options.repository,
        {
          resolvedBranchCodes: resolvedBranchCodesFromPass1,
          resolvedCollegeCodes: resolvedCollegeCodesFromPass1,
          clearedFields,
        },
      );
      if (validated.call.toolName === "get_college_facts" && ((enforced.args.collegeCodes as string[] | undefined)?.length ?? 0) === 0 && enforced.droppedExcluded.length > 0) {
        workingSearchState = {
          ...workingSearchState,
          excludedCollegeCodes: [...new Set([...workingSearchState.excludedCollegeCodes, ...enforced.droppedExcluded])],
        };
        continue;
      }
      const res = executeSystemBTool(validated.call.toolName, enforced.args, {
        rawQuestion: request.question,
        language: effectiveLang,
        privateSignals,
        repository: options.repository,
        resolvedCollegeCodesFromPass1,
        resolvedBranchCodesFromPass1,
      });
      toolExecutions.push({ toolName: validated.call.toolName, status: res.status, args: enforced.args });
      toolResults.push(res);

      const mpExcluded = (res.modelProjection as { excludedCollegeCodes?: readonly string[] }).excludedCollegeCodes ?? [];
      workingSearchState = updateSearchStateAfterTools({
        state: workingSearchState,
        toolName: validated.call.toolName,
        toolArgs: enforced.args,
        resolvedCollegeCodes: res.resolvedEntities.colleges.map((c) => c.collegeCode),
        resolvedBranchCodes: res.resolvedEntities.branchCodes,
        excludedCollegeCodes: [...enforced.droppedExcluded, ...mpExcluded],
        explicitMentionsOnly: false,
      });
    }
  }

  // M3.1A: Deterministic eligibility gate executed before explanation generation
  const eligibilityGate = evaluateEligibilityGate({
    language: effectiveLang,
    qualifications: qualUpdate.qualifications,
    hypotheticalClaims: qualUpdate.hypotheticalClaims,
    thirdPersonClaims: qualUpdate.thirdPersonClaims,
    conflicts: qualUpdate.conflicts,
    conflictKinds: qualUpdate.conflictKinds,
    asksEligibilityDecision: Boolean(pass1.decision.asksEligibilityDecision),
    toolResults,
  });

  if (eligibilityGate.status === "REQUIRE_CLARIFICATION" && eligibilityGate.requiredClarificationQuestion) {
    // Ask ONE simple clarification while preserving ONLY relevant scope facts (never K12 reporting on stream checks!).
    const parts: string[] = [eligibilityGate.requiredClarificationQuestion];
    const hasDiplomaConflict = qualUpdate.conflictKinds.includes("DIPLOMA");
    const scopeNotes = toolResults
      .filter((t) => t.toolName === "get_admission_rules")
      .flatMap((t) => t.verifiedFacts)
      .filter((f) => {
        if (/^\s*K12\b/i.test(f)) return false;
        if (hasDiplomaConflict) return /lateral\s*entry|K0[1-4]\b/i.test(f);
        return /K0[1-4]\b|lateral\s*entry/i.test(f);
      })
      .slice(0, 2);
    if (scopeNotes.length > 0) {
      parts.push(scopeNotes.map((n) => stripInternalKnowledgeIdPrefix(stripLiteralMarkdownBold(n))).join("\n\n"));
    }
    const nextState = buildNextPublicState(priorState, {
      activeTrack,
      academicStream: effectiveAcademicStream,
      qualifications: qualUpdate.qualifications,
      searchState: workingSearchState,
      summary: pass1.decision.userIntentSummary || "qualification clarification",
    });
    store.set(nextState);
    return buildFinalResponse({
      reply: parts.join("\n\n"),
      language: effectiveLang,
      responseStatus: "CLARIFICATION_REQUIRED",
      activeTrack,
      presentation: null,
      toolResults,
      toolExecutions,
      validationStatus: "SKIPPED",
      validationIssues: [...rejectedToolErrors, ...qualUpdate.conflicts],
      fallbackReason: null,
      providerCalls,
      publicState: nextState,
      scrubbedQuestion,
      plannerDecisions,
      rawDraftReply: null,
      languageRepairAttempted: false,
      languageRepairSucceeded: false,
      qualificationConflicts: qualUpdate.conflicts,
      eligibilityGateStatus: eligibilityGate.status,
      excludedCollegeCodes: workingSearchState.excludedCollegeCodes,
      privacyCheckPassed: true,
    });
  }

  // 4. Construct strictly sanitized model-facing evidence projection
  const sanitizedEvidence = toolResults.map((r) => ({
    toolName: r.toolName,
    status: r.status,
    applicability: r.applicability,
    evidence: r.modelProjection,
  }));
  const allUnknowns = [...new Set(toolResults.flatMap((r) => r.unknowns))];
  const outboundCheck2 = verifyOutboundEvidencePrivacy(sanitizedEvidence, privateSignals);
  const localPrivateComp = toolResults.find((r) => r.requestLocalPrivate !== null)?.requestLocalPrivate ?? null;

  let finalReply = "";
  let rawDraftReply: string | null = null;
  let validationStatus: SystemBResponse["validationStatus"] = "SKIPPED";
  let validationIssues: string[] = [...rejectedToolErrors];
  let responseStatus: SystemBResponse["responseStatus"] = "DETERMINISTIC";
  let fallbackReason: string | null = null;
  let languageRepairAttempted = false;
  let languageRepairSucceeded = false;

  const attemptsRemaining = MAX_PROVIDER_ATTEMPTS_PER_TURN - providerCalls.reduce((s, c) => s + c.attempts, 0);
  if (!outboundCheck2.ok) {
    finalReply = buildTaskAlignedRecoveryReply(effectiveLang, toolResults, undefined, {
      excludedCollegeCodes: workingSearchState.excludedCollegeCodes,
      eligibilityGate,
      activeTrack,
    });
    validationStatus = "RECOVERED";
    validationIssues = [...validationIssues, ...outboundCheck2.reasons];
    fallbackReason = "OUTBOUND_EVIDENCE_PRIVACY_GUARD";
    responseStatus = "FALLBACK";
  } else if (pass1.telemetry.error !== null || attemptsRemaining <= 0) {
    finalReply = buildTaskAlignedRecoveryReply(effectiveLang, toolResults, undefined, {
      excludedCollegeCodes: workingSearchState.excludedCollegeCodes,
      eligibilityGate,
      activeTrack,
    });
    validationStatus = "RECOVERED";
    fallbackReason = pass1.telemetry.error ? `PLANNER_ERROR:${pass1.telemetry.error}` : "ATTEMPT_BUDGET_REACHED";
    responseStatus = "FALLBACK";
  } else {
    // 5. Gemini evidence-grounded explanation
    const unresolvedNames = toolResults
      .filter((r) => r.toolName === "resolve_entities")
      .flatMap((r) => r.resolvedEntities.unresolvedCollegeMentions);
    const gen = await options.modelAdapter.generateExplanation({
      scrubbedQuestion,
      language: effectiveLang,
      activeTrack,
      academicStream: effectiveAcademicStream,
      learnerStage: pass1.decision.learnerStage,
      userIntentSummary: pass1.decision.userIntentSummary,
      sanitizedEvidence,
      unknowns: allUnknowns,
      localPrivateNotePresent: Boolean(localPrivateComp),
      qualificationConstraints: [
        ...eligibilityGate.modelConstraints,
        ...explicitFilterConflicts.map((c) => `EXPLICIT FILTER CONFLICT: ${c}. Clearly disclose this governed institution-type conflict without falsely claiming filter compliance.`),
        ...unresolvedNames.map((n) => `UNRESOLVED INSTITUTION: '${n}' could not be verified in the governed cohort. Explicitly state this instead of substituting another college.`),
      ],
      activeSearchScope: {
        scope: workingSearchState.scope,
        activeDistricts: workingSearchState.activeDistricts,
        institutionTypes: workingSearchState.institutionTypes,
        explicitlySelectedCollegeCodes: workingSearchState.explicitlySelectedCollegeCodes,
        requestedProgrammeCodes: workingSearchState.requestedProgrammeCodes,
      },
      excludedCollegeCodes: workingSearchState.excludedCollegeCodes,
    });
    providerCalls.push(gen.telemetry);
    rawDraftReply = gen.draftReply;

    if (gen.telemetry.error !== null || !gen.draftReply) {
      finalReply = buildTaskAlignedRecoveryReply(effectiveLang, toolResults, undefined, {
        excludedCollegeCodes: workingSearchState.excludedCollegeCodes,
        eligibilityGate,
        activeTrack,
      });
      validationStatus = "RECOVERED";
      fallbackReason = gen.telemetry.error ? `EXPLANATION_ERROR:${gen.telemetry.error}` : "EMPTY_EXPLANATION";
      responseStatus = "FALLBACK";
    } else {
      // 6. Hard factual/script/privacy/qualification/exclusion validation
      const initialIssues = checkHardInvariants(
        stripLiteralMarkdownBold(gen.draftReply),
        effectiveLang,
        toolResults,
        privateSignals,
        {
          eligibilityGate,
          excludedCollegeCodes: workingSearchState.excludedCollegeCodes,
        },
      );

      // M3.3C: One bounded targeted language-repair model call for unexpected foreign scripts
      // (verify outbound privacy on draftReply BEFORE dispatching to language repair!)
      const repairDraftPrivacy = verifyOutboundPrivacy(gen.draftReply, privateSignals);
      if (
        initialIssues.includes("UNEXPECTED_FOREIGN_SCRIPT") &&
        options.modelAdapter.repairLanguage &&
        repairDraftPrivacy.ok &&
        outboundCheck2.ok &&
        MAX_LANGUAGE_REPAIR_CALLS_PER_TURN > 0
      ) {
        languageRepairAttempted = true;
        const repairEvidenceCorpus = toolResults
          .map((tr) => JSON.stringify(tr.modelProjection) + " " + tr.verifiedFacts.join(" "))
          .join(" ");
        const contaminatedSpans = extractContaminatedSpans(gen.draftReply, repairEvidenceCorpus);
        const repairRes = await options.modelAdapter.repairLanguage({
          draftReply: gen.draftReply,
          language: effectiveLang,
          contaminatedSpans,
          sanitizedEvidence,
          unknowns: allUnknowns,
        });
        providerCalls.push(repairRes.telemetry);

        if (repairRes.telemetry.error === null && repairRes.repairedReply) {
          const repairedCheck = validateAndRepairDraft({
            draftReply: repairRes.repairedReply,
            language: effectiveLang,
            toolResults,
            privateSignals,
            userIntentSummary: "",
            eligibilityGate,
            excludedCollegeCodes: workingSearchState.excludedCollegeCodes,
            disableLegacyCharMap: true,
            activeTrack,
          });
          if (repairedCheck.status === "PASS") {
            languageRepairSucceeded = true;
            finalReply = repairedCheck.reply;
            validationStatus = "REPAIRED";
            validationIssues = [...validationIssues, ...initialIssues];
            responseStatus = "AI_ASSISTED";
          } else {
            // P1-A: Preserve independently validated safe paragraphs from repaired draft (or original draft)
            // and revalidate the final composed recovery reply!
            const recOpts = { eligibilityGate, excludedCollegeCodes: workingSearchState.excludedCollegeCodes, activeTrack };
            const safeFromRepair = extractSafeParagraphs(repairRes.repairedReply, effectiveLang, toolResults, privateSignals, recOpts);
            const safeFromDraft = safeFromRepair.length > 0
              ? safeFromRepair
              : extractSafeParagraphs(gen.draftReply, effectiveLang, toolResults, privateSignals, recOpts);
            const composed = buildTaskAlignedRecoveryReply(effectiveLang, toolResults, undefined, {
              preservedSafeParagraphs: safeFromDraft,
              ...recOpts,
            });
            const finalRecheck = checkHardInvariants(composed, effectiveLang, toolResults, privateSignals, recOpts);
            finalReply = finalRecheck.length === 0
              ? composed
              : buildTaskAlignedRecoveryReply(effectiveLang, toolResults, undefined, recOpts);
            validationStatus = "RECOVERED";
            validationIssues = [...validationIssues, ...initialIssues, ...repairedCheck.issues.map((i) => `REPAIR_REJECTED:${i}`)];
            fallbackReason = "LANGUAGE_REPAIR_REJECTED";
            responseStatus = "FALLBACK";
          }
        } else {
          // P1-A: Timeout / provider failure path ALSO preserves independently safe paragraphs from original draft!
          const recOpts = { eligibilityGate, excludedCollegeCodes: workingSearchState.excludedCollegeCodes, activeTrack };
          const safeFromDraft = extractSafeParagraphs(gen.draftReply, effectiveLang, toolResults, privateSignals, recOpts);
          const composed = buildTaskAlignedRecoveryReply(effectiveLang, toolResults, undefined, {
            preservedSafeParagraphs: safeFromDraft,
            ...recOpts,
          });
          const finalRecheck = checkHardInvariants(composed, effectiveLang, toolResults, privateSignals, recOpts);
          finalReply = finalRecheck.length === 0
            ? composed
            : buildTaskAlignedRecoveryReply(effectiveLang, toolResults, undefined, recOpts);
          validationStatus = "RECOVERED";
          validationIssues = [...validationIssues, ...initialIssues, repairRes.telemetry.error ? `REPAIR_ERROR:${repairRes.telemetry.error}` : "REPAIR_EMPTY"];
          fallbackReason = "LANGUAGE_REPAIR_FAILED";
          responseStatus = "FALLBACK";
        }
      } else {
        const val = validateAndRepairDraft({
          draftReply: gen.draftReply,
          language: effectiveLang,
          toolResults,
          privateSignals,
          userIntentSummary: "",
          eligibilityGate,
          excludedCollegeCodes: workingSearchState.excludedCollegeCodes,
          activeTrack,
        });
        finalReply = val.reply;
        validationStatus = val.status;
        validationIssues = [...validationIssues, ...val.issues];
        responseStatus = val.status === "RECOVERED" ? "FALLBACK" : "AI_ASSISTED";
        if (val.status === "RECOVERED") fallbackReason = "VALIDATOR_TASK_RECOVERY";
      }
    }
  }

  finalReply = stripInternalOutputArtifacts(stripLiteralMarkdownBold(finalReply));
  finalReply = cleanStudentProseForPresentation(finalReply);

  const hasRenderedTable = toolResults.some(
    (r) => r.toolName === "get_historical_admissions" && r.presentationData && ((r.presentationData as { rows?: unknown[] }).rows?.length ?? 0) > 0,
  );
  finalReply = stripPhantomTableReferences(finalReply, hasRenderedTable);
  finalReply = stripContradictoryHistoricalUnavailability(finalReply, hasRenderedTable);
  finalReply = stripInternalKnowledgeIdPrefix(finalReply);

  let visiblePrivacyNote: string | null = null;
  // Append local-only private historical comparison note (never seen by Gemini, never persisted!)
  if (localPrivateComp) {
    const privateNote = effectiveLang === "ta"
      ? `தனிப்பட்ட ஒப்பீடு (இந்தக் கேள்விக்கு மட்டுமே; சேமிக்கப்படாது): ${localPrivateComp.cutoffMark}${localPrivateComp.community ? ` ${localPrivateComp.community}` : ""} மதிப்பெண்ணிற்குக் கீழே அல்லது சமமாக ${localPrivateComp.atOrBelowCount} முந்தைய பதிவுகளும், மேலே ${localPrivateComp.aboveCount} பதிவுகளும் உள்ளன (இது உத்தரவாதம் அல்ல).`
      : `Private comparison note (this turn only; never saved): ${localPrivateComp.atOrBelowCount} historical observation(s) were at or below ${localPrivateComp.cutoffMark}${localPrivateComp.community ? ` (${localPrivateComp.community})` : ""} and ${localPrivateComp.aboveCount} were above (purely historical arithmetic, not a guarantee).`;
    visiblePrivacyNote = privateNote;
    finalReply += `\n\n${privateNote}`;
  } else if (
    hasRenderedTable &&
    !privateSignals.community &&
    !privateSignals.cutoffMark &&
    (workingSearchState.activeDistricts.length > 0 || workingSearchState.explicitlySelectedCollegeCodes.length > 0) &&
    priorState.turnCount > 0 &&
    refinedSearchFilter
  ) {
    // Request-local privacy explanation surfaced visibly outside collapsed explanation on filter-only follow-ups.
    visiblePrivacyNote = effectiveLang === "ta"
      ? "குறிப்பு: தனிப்பட்ட பாதுகாப்பிற்காக மதிப்பெண் மற்றும் சமூகப் பிரிவு (community) அடுத்த கேள்விக்கு சேமிக்கப்படாது. பிரிவு வாரியான பதிவுகளுக்கு மீண்டும் உள்ளிடவும் (எ.கா., 172 MBC)."
      : "Note: For your privacy, cutoff marks and community are never saved across turns. Re-enter them (e.g., \"172 MBC\") if you want category-specific rows.";
    finalReply += `\n\n${visiblePrivacyNote}`;
  }

  const nextState = buildNextPublicState(priorState, {
    activeTrack,
    academicStream: effectiveAcademicStream,
    qualifications: qualUpdate.qualifications,
    searchState: workingSearchState,
    summary: pass1.decision.userIntentSummary || "turn",
  });
  store.set(nextState);

  const suppressUnrelatedCard =
    (responseStatus === "FALLBACK" && isGenericConceptualQuery) ||
    (isGenericConceptualQuery && explicitCollegesInRawTurn.length === 0);
  const rawPresentation = chooseBestPresentation(toolResults, activeTrack, effectiveLang, finalReply, suppressUnrelatedCard);
  const presentation =
    rawPresentation && rawPresentation.kind === "historical_table" && visiblePrivacyNote
      ? { ...rawPresentation, privacyNote: visiblePrivacyNote }
      : rawPresentation;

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
    languageRepairAttempted,
    languageRepairSucceeded,
    qualificationConflicts: qualUpdate.conflicts,
    eligibilityGateStatus: eligibilityGate.status,
    excludedCollegeCodes: workingSearchState.excludedCollegeCodes,
    explicitFilterConflicts,
    privacyCheckPassed: outboundCheck1.ok && outboundCheck2.ok,
  });
}

function buildNextPublicState(
  prior: SystemBPublicState,
  update: {
    readonly activeTrack: "tnea" | "tn_awareness";
    readonly academicStream: SystemBPublicState["academicStream"];
    readonly qualifications: SystemBPublicState["qualifications"];
    readonly searchState: SystemBPublicState["searchState"];
    readonly summary: string;
  },
): SystemBPublicState {
  const ss = update.searchState;
  return {
    sessionId: prior.sessionId,
    turnCount: prior.turnCount + 1,
    activeTrack: update.activeTrack,
    academicStream: update.academicStream,
    qualifications: update.qualifications,
    searchState: ss,
    // Mirror authoritative state for backwards compatibility (never sample results!)
    selectedCollegeCodes: ss.explicitlySelectedCollegeCodes,
    selectedBranchCodes: ss.requestedProgrammeCodes,
    lastPublicFilters: {
      collegeCodes: ss.explicitlySelectedCollegeCodes,
      branchCodes: ss.requestedProgrammeCodes,
      districts: ss.activeDistricts,
      institutionTypes: ss.institutionTypes,
      years: ss.years,
      rounds: ss.rounds,
      quota: ss.quota,
    },
    recentTurnSummaries: [...prior.recentTurnSummaries.slice(-4), update.summary],
  };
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
  readonly languageRepairAttempted: boolean;
  readonly languageRepairSucceeded: boolean;
  readonly qualificationConflicts: readonly string[];
  readonly eligibilityGateStatus: "ALLOW" | "REQUIRE_CLARIFICATION" | "DISCLOSE_UNAVAILABLE";
  readonly excludedCollegeCodes: readonly string[];
  readonly explicitFilterConflicts?: readonly string[];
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
      languageRepairAttempted: input.languageRepairAttempted,
      languageRepairSucceeded: input.languageRepairSucceeded,
      qualificationConflicts: input.qualificationConflicts,
      eligibilityGateStatus: input.eligibilityGateStatus,
      excludedCollegeCodes: input.excludedCollegeCodes,
      explicitFilterConflicts: input.explicitFilterConflicts ?? [],
      modelFacingEvidenceKeys: input.toolResults.flatMap((r) => Object.keys(r.modelProjection)),
      privacyCheckPassed: input.privacyCheckPassed,
    },
  };
}
