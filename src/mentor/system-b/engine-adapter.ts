import type { SupportedLanguage } from "../../m5/bilingual-copy.ts";
import type { MentorRequest, MentorStructuredPresentation } from "../types.ts";
import { GeminiSystemBAdapter, SYSTEM_B_MODEL, type SystemBModelAdapter } from "./gemini-adapter.ts";
import { runSystemBTurn, SystemBSessionStore } from "./orchestrator.ts";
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

function buildContextualFollowUps(res: SystemBResponse, language: SupportedLanguage): string[] {
  const ta = language === "ta";
  const ss = res.publicState.searchState;
  const tools = new Set(res.toolExecutions.map((t) => t.toolName));
  const fups: string[] = [];

  if (res.activeTrack === "tn_awareness") {
    fups.push(
      ta ? "Allied Health மற்றும் Agriculture படிப்புகளை ஒப்பிடவும்" : "Compare Allied Health, Agriculture and B.Sc. options",
      ta ? "அரசு கல்லூரி மற்றும் உதவித்தொகை வழிகளைச் சொல்லுங்கள்" : "Explain government institutions and scholarship portals",
    );
    return fups.slice(0, 3);
  }
  if (res.presentation?.kind === "historical_table" || tools.has("get_historical_admissions")) {
    if (ss.institutionTypes.length === 0) {
      fups.push(ta ? "அரசு மற்றும் அரசு உதவி பெறும் கல்லூரிகள் மட்டும் காட்டுங்க" : "Filter to government and aided colleges only");
    }
    if (ss.requestedProgrammeCodes.length > 0 && ss.explicitlySelectedCollegeCodes.length === 0) {
      fups.push(ta ? "இந்தக் கல்லூரிகளில் கட்டணம் மற்றும் விடுதி விவரங்களை ஒப்பிடுவது எப்படி?" : "How should I compare fees and hostels across these colleges?");
    }
    fups.push(ta ? "இந்தப் பிரிவில் என்ன பாடங்கள் மற்றும் வேலை வாய்ப்புகள் உள்ளன?" : "What subjects and careers does this branch lead to?");
    return fups.slice(0, 3);
  }
  if (res.presentation?.kind === "comparison_factors" || tools.has("get_college_facts")) {
    fups.push(
      ta ? "இந்தக் கல்லூரிகளின் முந்தைய ஒதுக்கீட்டுப் பதிவுகளைக் காட்டுங்கள்" : "Show historical allotment records for these colleges",
      ta ? "இந்தக் கல்லூரிகளின் கட்டணம் மற்றும் உதவித்தொகைகளைச் சரிபார்க்க உதவுங்கள்" : "Explain how to check fees and scholarships for these colleges",
    );
    return fups.slice(0, 3);
  }
  if (tools.has("list_colleges_by_programme")) {
    fups.push(
      ta ? "இந்தப் பிரிவில் என்ன கற்கலாம், வேலை வாய்ப்புகள் என்ன?" : "What do students learn in this branch and what are its careers?",
      ta ? "அரசு கல்லூரிகள் மட்டும் வடிகட்டிக் காட்டுங்கள்" : "Filter these offerings to government colleges only",
    );
    return fups.slice(0, 3);
  }
  if (tools.has("get_programme_guidance")) {
    fups.push(
      ta ? "இந்தப் பிரிவை வழங்கும் தமிழ்நாடு கல்லூரிகளைக் காட்டுங்கள்" : "Which governed colleges offer this branch?",
      ta ? "என்னுடைய ஆர்வத்தின்படி பிரிவுகளை எப்படி ஒப்பிடுவது?" : "How should I compare this with another branch?",
    );
    return fups.slice(0, 3);
  }
  if (tools.has("get_financial_support")) {
    fups.push(
      ta ? "7.5% ஒதுக்கீடு மற்றும் புதுமைப் பெண் திட்ட விவரங்கள்" : "Does 7.5% quota cover hostel and mess fees?",
      ta ? "சான்றிதழ் சரிபார்ப்புக்கு என்ன ஆவணங்கள் தேவை?" : "What documents are needed for TNEA verification?",
    );
    return fups.slice(0, 3);
  }
  if (res.responseStatus === "CLARIFICATION_REQUIRED") {
    return [];
  }
  fups.push(
    ta ? "கலந்தாய்வில் choice filling எப்படி வரிசைப்படுத்தணும்?" : "How should I plan my TNEA choice order?",
    ta ? "கிடைக்கக்கூடிய உதவித்தொகைகளை விளக்கவும்" : "What scholarships should I check before joining?",
  );
  return fups.slice(0, 3);
}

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
  const contextualFollowUps = buildContextualFollowUps(res, res.language);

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
