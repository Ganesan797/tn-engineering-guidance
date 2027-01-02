import type { SupportedLanguage } from "../../m5/bilingual-copy.ts";
import { selectContextualFollowUps } from "../guided-question-catalogue.ts";
import type { MentorRequest, MentorStructuredPresentation } from "../types.ts";
import { GeminiSystemBAdapter, SYSTEM_B_MODEL, type SystemBModelAdapter } from "./gemini-adapter.ts";
import { runSystemBTurn, SystemBSessionStore } from "./orchestrator.ts";
import { extractRequestLocalPrivateSignals, scrubQuestionForModel } from "./privacy.ts";
import type { SystemBResponse } from "./types.ts";

export type MentorEngineName = "system_a" | "system_b";

export interface MentorEngineResolution {
  readonly ok: boolean;
  readonly engine: MentorEngineName | null;
  readonly raw: string;
  readonly error: string | null;
}

/**
 * Resolves the authoritative Mentor runtime engine from `MENTOR_ENGINE`:
 * - Unset / empty -> safe default `"system_a"` (preserves existing production behavior)
 * - `"system_a"` -> existing System A orchestrator
 * - `"system_b"` -> System B LLM-led 6-tool orchestrator
 * - Anything else -> fails safely (`ok: false`) with zero silent mock fallback
 */
const nodeProcessEnv = (): Readonly<Record<string, string | undefined>> =>
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};

export function resolveMentorEngine(env: Readonly<Record<string, string | undefined>> = nodeProcessEnv()): MentorEngineResolution {
  const raw = (env.MENTOR_ENGINE ?? "").trim().toLowerCase();
  if (!raw) return { ok: true, engine: "system_a", raw: "", error: null };
  if (raw === "system_a" || raw === "system_b") {
    return { ok: true, engine: raw, raw, error: null };
  }
  return {
    ok: false,
    engine: null,
    raw,
    error: `Invalid MENTOR_ENGINE configuration: expected "system_a" or "system_b".`,
  };
}

/** Shared server-side System B session store (completely isolated from System A state!). */
export const defaultSystemBSessionStore = new SystemBSessionStore();

/**
 * Scrubbed (marks-free, community-free, PII-free) recent question history per session,
 * used strictly to avoid repeating recently answered contextual follow-up suggestions.
 */
const recentlyAskedByStore = new WeakMap<SystemBSessionStore, Map<string, string[]>>();

function getRecentAsked(store: SystemBSessionStore, sessionId: string): string[] {
  return recentlyAskedByStore.get(store)?.get(sessionId) ?? [];
}

function recordRecentAsked(store: SystemBSessionStore, sessionId: string, scrubbedText: string): void {
  const clean = scrubbedText.trim();
  if (!clean) return;
  let map = recentlyAskedByStore.get(store);
  if (!map) {
    map = new Map();
    recentlyAskedByStore.set(store, map);
  }
  const prev = map.get(sessionId) ?? [];
  const next = [...prev, clean].slice(-12);
  map.set(sessionId, next);
}

function clearRecentAsked(store: SystemBSessionStore, sessionId: string): void {
  recentlyAskedByStore.get(store)?.delete(sessionId);
}

export interface SystemBEngineTurnOptions {
  readonly modelAdapter?: SystemBModelAdapter;
  readonly sessionStore?: SystemBSessionStore;
  readonly env?: Readonly<Record<string, string | undefined>>;
}

function mapResponseStatus(status: SystemBResponse["responseStatus"]): string {
  if (status === "AI_ASSISTED") return "AI_ASSISTED";
  if (status === "CLARIFICATION_REQUIRED") return "CLARIFICATION_REQUIRED";
  if (status === "FALLBACK") return "FALLBACK";
  return "DETERMINISTIC";
}

function mapExplanationSource(res: SystemBResponse): string {
  if (res.responseStatus === "AI_ASSISTED") return "EXTERNAL_PROVIDER";
  if (res.responseStatus === "FALLBACK") return "NONE";
  return "DETERMINISTIC";
}

function mapSourcesIntoPresentation(
  presentation: MentorStructuredPresentation | null,
  res: SystemBResponse,
): MentorStructuredPresentation | null {
  if (!presentation) return null;
  if (Array.isArray(presentation.sources) && presentation.sources.length > 0) return presentation;
  if (res.sources.length === 0) return presentation;
  return {
    ...presentation,
    sources: res.sources.map((s) => ({
      title: s.title,
      authority: s.authority,
      locator: s.locator ?? "",
      url: s.url ?? "",
      cycle: s.applicableYear ?? "",
    })),
  } as MentorStructuredPresentation;
}

export interface SystemBApiResponse {
  readonly status: "ok" | "error";
  readonly engine: "system_b";
  readonly language: SupportedLanguage;
  readonly reply: string;
  readonly responseStatus: string;
  readonly explanationSource: string;
  readonly provider: string;
  readonly mentorMode: "EXTERNAL_PROVIDER" | "MOCK_ONLY";
  readonly route: string;
  readonly validationResult: "PASS" | "REPAIRED" | "FALLBACK" | "SKIPPED";
  readonly fallbackSource: string | null;
  readonly presentation: MentorStructuredPresentation | null;
  readonly sources: SystemBResponse["sources"];
  readonly evidenceIds: SystemBResponse["evidenceIds"];
  readonly unknowns: SystemBResponse["unknowns"];
  readonly suggestedActions: readonly {
    readonly actionKind: string;
    readonly canonicalIds: Record<string, string | undefined>;
    readonly payload: Record<string, string | boolean | undefined>;
    readonly displayLabel: string;
    readonly requiresConfirmation: boolean;
    readonly validationResult: "VALID";
  }[];
  readonly suggestedFollowUps: readonly string[];
  readonly conversationState: {
    readonly turnCount: number;
    readonly activeTrack: "tnea" | "tn_awareness";
    readonly selectedCollegeCodes: readonly string[];
    readonly selectedBranchCodes: readonly string[];
  };
  readonly m9Effective: {
    readonly intent: string;
    readonly activeTrack: "tnea" | "tn_awareness";
    readonly districts: readonly string[];
    readonly institutionTypes: readonly string[];
    readonly branchCodes: readonly string[];
    readonly collegeCodes: readonly string[];
    readonly years: readonly number[];
    readonly rounds: readonly string[];
    readonly quota: string;
  };
  readonly telemetry: SystemBResponse["telemetry"];
  readonly latencyMs: number;
}

/**
 * Executes a single System B turn using the existing server-side Gemini authorization
 * guards — NEVER falling back silently to a mock provider.
 */
export async function runSystemBMentorTurn(
  request: MentorRequest & { readonly sessionId: string },
  options: SystemBEngineTurnOptions = {},
): Promise<SystemBApiResponse> {
  const env = options.env ?? nodeProcessEnv();
  const language: SupportedLanguage = request.language === "en" ? "en" : "ta";
  const store = options.sessionStore ?? defaultSystemBSessionStore;
  const question = String(request.question ?? "").trim();

  if (request.resetTopic && !question) {
    store.clear(request.sessionId);
    clearRecentAsked(store, request.sessionId);
    return {
      status: "ok",
      engine: "system_b",
      language,
      reply: "",
      responseStatus: "DETERMINISTIC",
      explanationSource: "NONE",
      provider: "none",
      mentorMode: "EXTERNAL_PROVIDER",
      route: "SYSTEM_B",
      validationResult: "SKIPPED",
      fallbackSource: null,
      presentation: null,
      sources: [],
      evidenceIds: [],
      unknowns: [],
      suggestedActions: [],
      suggestedFollowUps: [],
      conversationState: {
        turnCount: 0,
        activeTrack: "tnea",
        selectedCollegeCodes: [],
        selectedBranchCodes: [],
      },
      m9Effective: {
        intent: "RESET",
        activeTrack: "tnea",
        districts: [],
        institutionTypes: [],
        branchCodes: [],
        collegeCodes: [],
        years: [],
        rounds: [],
        quota: "GENERAL_ACADEMIC",
      },
      telemetry: {
        providerCalls: [],
        totalProviderAttempts: 0,
        totalToolCalls: 0,
        totalInputTokens: 0,
        totalOutputTokens: 0,
        totalCostInr: 0,
        totalLatencyMs: 0,
      },
      latencyMs: 0,
    };
  }

  let adapter = options.modelAdapter;
  if (!adapter) {
    const geminiAuthorized =
      env.MENTOR_STAGING_AUTHORIZED === "1" &&
      env.MENTOR_QA_PROVIDER === "gemini" &&
      Boolean((env.GEMINI_API_KEY ?? "").trim());
    if (!geminiAuthorized) {
      return {
        status: "error",
        engine: "system_b",
        language,
        reply:
          language === "ta"
            ? "தற்போது AI வழிகாட்டல் சேவை (Gemini) இயக்கப்படவில்லை. தயவுசெய்து அதிகாரப்பூர்வத் தரவு மற்றும் கல்லூரிப் பட்டியலைப் பயன்படுத்தவும்."
            : "Live AI guidance (Gemini) is currently unavailable or not enabled on this server. Please use the governed college directory and cutoff explorer directly.",
        responseStatus: "FALLBACK",
        explanationSource: "NONE",
        provider: "none",
        mentorMode: "EXTERNAL_PROVIDER",
        route: "SYSTEM_B",
        validationResult: "FALLBACK",
        fallbackSource: "PROVIDER_UNAVAILABLE",
        presentation: null,
        sources: [],
        evidenceIds: [],
        unknowns: ["PROVIDER_UNAVAILABLE"],
        suggestedActions: [
          {
            actionKind: "OPEN_OFFICIAL_SOURCE",
            canonicalIds: { guideSlug: "tnea-portal" },
            payload: { url: "https://www.tneaonline.org/" },
            displayLabel: language === "ta" ? "tneaonline.org திறக்க" : "Open tneaonline.org",
            requiresConfirmation: false,
            validationResult: "VALID",
          },
        ],
        suggestedFollowUps: [],
        conversationState: {
          turnCount: store.get(request.sessionId).turnCount,
          activeTrack: store.get(request.sessionId).activeTrack,
          selectedCollegeCodes: store.get(request.sessionId).selectedCollegeCodes,
          selectedBranchCodes: store.get(request.sessionId).selectedBranchCodes,
        },
        m9Effective: {
          intent: "PROVIDER_UNAVAILABLE",
          activeTrack: store.get(request.sessionId).activeTrack,
          districts: store.get(request.sessionId).searchState.activeDistricts,
          institutionTypes: store.get(request.sessionId).searchState.institutionTypes,
          branchCodes: store.get(request.sessionId).selectedBranchCodes,
          collegeCodes: store.get(request.sessionId).selectedCollegeCodes,
          years: store.get(request.sessionId).searchState.years,
          rounds: store.get(request.sessionId).searchState.rounds,
          quota: store.get(request.sessionId).searchState.quota,
        },
        telemetry: {
          providerCalls: [],
          totalProviderAttempts: 0,
          totalToolCalls: 0,
          totalInputTokens: 0,
          totalOutputTokens: 0,
          totalCostInr: 0,
          totalLatencyMs: 0,
        },
        latencyMs: 0,
      };
    }
    adapter = new GeminiSystemBAdapter({
      apiKey: env.GEMINI_API_KEY!.trim(),
      model: env.MENTOR_STAGING_MODEL?.trim() || SYSTEM_B_MODEL,
    });
  }

  const t0 = Date.now();
  if (request.resetTopic) {
    clearRecentAsked(store, request.sessionId);
  }
  const res = await runSystemBTurn(
    {
      sessionId: request.sessionId,
      question,
      language,
      resetTopic: Boolean(request.resetTopic),
    },
    { modelAdapter: adapter, sessionStore: store },
  );
  const latencyMs = Date.now() - t0;

  // Track ONLY the privacy-scrubbed question text (zero marks, community, or PII persisted)
  // so contextual follow-ups never repeat a recently answered question.
  const localPriv = extractRequestLocalPrivateSignals(question);
  const scrubbedForDedup = scrubQuestionForModel(question, localPriv);
  recordRecentAsked(store, request.sessionId, scrubbedForDedup);
  const recentTexts = getRecentAsked(store, request.sessionId);

  const ss = res.publicState.searchState;
  const suggestedActions: SystemBApiResponse["suggestedActions"][number][] = [];
  if (ss.explicitlySelectedCollegeCodes.length === 1) {
    suggestedActions.push({
      actionKind: "OPEN_COLLEGE",
      canonicalIds: {
        collegeCode: ss.explicitlySelectedCollegeCodes[0],
        ...(ss.requestedProgrammeCodes.length === 1 ? { branchId: ss.requestedProgrammeCodes[0] } : {}),
      },
      payload: {},
      displayLabel: language === "ta" ? "கல்லூரி விவரங்களைப் பார்" : "Open college details",
      requiresConfirmation: false,
      validationResult: "VALID",
    });
  }
  suggestedActions.push({
    actionKind: "OPEN_SHORTLIST",
    canonicalIds: {},
    payload: {},
    displayLabel: language === "ta" ? "என் shortlist திறக்க" : "Open my shortlist",
    requiresConfirmation: false,
    validationResult: "VALID",
  });
  if (res.activeTrack === "tnea") {
    suggestedActions.push({
      actionKind: "OPEN_OFFICIAL_SOURCE",
      canonicalIds: { guideSlug: "tnea-portal" },
      payload: { url: "https://www.tneaonline.org/" },
      displayLabel: "tneaonline.org",
      requiresConfirmation: false,
      validationResult: "VALID",
    });
  } else {
    suggestedActions.push({
      actionKind: "OPEN_OFFICIAL_SOURCE",
      canonicalIds: { guideSlug: "tn-awareness-portal" },
      payload: { url: "https://www.tngasa.in/" },
      displayLabel: "tngasa.in",
      requiresConfirmation: false,
      validationResult: "VALID",
    });
  }

  const presentation = mapSourcesIntoPresentation(res.presentation, res);
  const validationResult =
    res.validationStatus === "RECOVERED" ? "FALLBACK" : res.validationStatus;
  const contextualFollowUps = selectContextualFollowUps({
    language: res.language,
    activeTrack: res.activeTrack,
    responseStatus: mapResponseStatus(res.responseStatus),
    presentationKind: res.presentation?.kind ?? null,
    toolNames: res.toolExecutions.map((t) => t.toolName),
    branchCodes: ss.requestedProgrammeCodes,
    collegeCodes: ss.explicitlySelectedCollegeCodes,
    hasInstitutionTypeFilter: ss.institutionTypes.length > 0,
    recentlyAskedTexts: recentTexts,
    max: 3,
  });

  return {
    status: "ok",
    engine: "system_b",
    language: res.language,
    reply: res.reply,
    responseStatus: mapResponseStatus(res.responseStatus),
    explanationSource: mapExplanationSource(res),
    provider: res.responseStatus === "AI_ASSISTED" ? "gemini" : "none",
    mentorMode: "EXTERNAL_PROVIDER",
    route: "SYSTEM_B",
    validationResult,
    fallbackSource: res.fallbackReason,
    presentation,
    sources: res.sources,
    evidenceIds: res.evidenceIds,
    unknowns: res.unknowns,
    suggestedActions: suggestedActions.slice(0, 3),
    suggestedFollowUps: contextualFollowUps,
    conversationState: {
      turnCount: res.publicState.turnCount,
      activeTrack: res.activeTrack,
      selectedCollegeCodes: res.publicState.selectedCollegeCodes,
      selectedBranchCodes: res.publicState.selectedBranchCodes,
    },
    m9Effective: {
      intent: res.activeTrack === "tn_awareness" ? "TN_AWARENESS" : ss.scope !== "NONE" ? "HISTORICAL_OR_COLLEGE" : "GUIDED",
      activeTrack: res.activeTrack,
      districts: ss.activeDistricts,
      institutionTypes: ss.institutionTypes,
      branchCodes: ss.requestedProgrammeCodes,
      collegeCodes: ss.explicitlySelectedCollegeCodes,
      years: ss.years,
      rounds: ss.rounds,
      quota: ss.quota,
    },
    telemetry: res.telemetry,
    latencyMs,
  };
}
