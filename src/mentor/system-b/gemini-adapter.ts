import type { SupportedLanguage } from "../../m5/bilingual-copy.ts";
import { redactSecrets } from "./privacy.ts";
import { normalizeQualificationClaims } from "./qualification.ts";
import { normalizeSearchStatePatch } from "./search-state.ts";
import { TOOL_SCHEMA_DESCRIPTION_FOR_PLANNER } from "./tool-schemas.ts";
import type {
  ActiveSearchState,
  PlannerDecision,
  ProviderCallTelemetry,
  SystemBPublicState,
} from "./types.ts";

export const SYSTEM_B_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_TIMEOUT_MS = 12_000;

// Approximate INR pricing per 1M tokens for telemetry parity with System A reporting
const INR_PER_1M_INPUT = 25;
const INR_PER_1M_OUTPUT = 100;

export interface SystemBModelAdapter {
  readonly model: string;
  planTools(input: {
    readonly scrubbedQuestion: string;
    readonly uiLanguage: SupportedLanguage;
    readonly publicState: SystemBPublicState;
    readonly pass: 1 | 2;
    readonly priorToolProjections?: readonly Record<string, unknown>[];
  }): Promise<{ readonly decision: PlannerDecision; readonly telemetry: ProviderCallTelemetry }>;
  generateExplanation(input: {
    readonly scrubbedQuestion: string;
    readonly language: SupportedLanguage;
    readonly activeTrack?: "tnea" | "tn_awareness";
    readonly academicStream?: SystemBPublicState["academicStream"];
    readonly learnerStage: PlannerDecision["learnerStage"];
    readonly userIntentSummary: string;
    readonly sanitizedEvidence: readonly Record<string, unknown>[];
    readonly unknowns: readonly string[];
    readonly localPrivateNotePresent: boolean;
    readonly qualificationConstraints?: readonly string[];
    readonly activeSearchScope?: Partial<ActiveSearchState>;
    readonly excludedCollegeCodes?: readonly string[];
  }): Promise<{ readonly draftReply: string; readonly telemetry: ProviderCallTelemetry }>;
  repairLanguage?(input: {
    readonly draftReply: string;
    readonly language: SupportedLanguage;
    readonly contaminatedSpans: readonly string[];
    readonly sanitizedEvidence: readonly Record<string, unknown>[];
    readonly unknowns: readonly string[];
  }): Promise<{ readonly repairedReply: string; readonly telemetry: ProviderCallTelemetry }>;
}

function estimateCostInr(inTok: number, outTok: number): number {
  return Number((((inTok * INR_PER_1M_INPUT) + (outTok * INR_PER_1M_OUTPUT)) / 1_000_000).toFixed(6));
}

function normalizePlannerJson(raw: unknown, uiLanguage: SupportedLanguage): PlannerDecision {
  const obj = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const activeTrack = obj.activeTrack === "tn_awareness" ? "tn_awareness" : "tnea";
  const learnerStage =
    obj.learnerStage === "zero_knowledge" || obj.learnerStage === "deciding"
      ? obj.learnerStage
      : "exploring";
  const responseLanguage: SupportedLanguage =
    obj.responseLanguage === "ta" || obj.responseLanguage === "en" ? obj.responseLanguage : uiLanguage;
  const toolCalls = Array.isArray(obj.toolCalls) ? obj.toolCalls.slice(0, 6) : [];
  const validStream =
    obj.academicStreamDetected === "MATHS_SCIENCE" ||
    obj.academicStreamDetected === "BIO_NO_MATH" ||
    obj.academicStreamDetected === "COMMERCE_ARTS" ||
    obj.academicStreamDetected === "DIPLOMA"
      ? obj.academicStreamDetected
      : null;

  return {
    activeTrack,
    learnerStage,
    responseLanguage,
    userIntentSummary: typeof obj.userIntentSummary === "string" ? obj.userIntentSummary.slice(0, 220) : "",
    toolCalls: toolCalls as PlannerDecision["toolCalls"],
    needsClarification: Boolean(obj.needsClarification),
    clarificationQuestion:
      typeof obj.clarificationQuestion === "string" && obj.clarificationQuestion.trim()
        ? obj.clarificationQuestion.trim().slice(0, 400)
        : null,
    topicTransition: obj.topicTransition === "RESET_NEW_TOPIC" ? "RESET_NEW_TOPIC" : "CONTINUE",
    academicStreamDetected: validStream,
    qualificationClaims: normalizeQualificationClaims(obj.qualificationClaims),
    asksEligibilityDecision: Boolean(obj.asksEligibilityDecision),
    searchStatePatch: normalizeSearchStatePatch(obj.searchStatePatch),
    followUpRequest: Boolean(obj.followUpRequest),
    needsSecondPassAfterEntityResolution: Boolean(obj.needsSecondPassAfterEntityResolution),
  };
}

export class GeminiSystemBAdapter implements SystemBModelAdapter {
  public readonly model: string;
  private readonly apiKey: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(options: {
    readonly apiKey: string;
    readonly model?: string;
    readonly fetchImpl?: typeof fetch;
    readonly timeoutMs?: number;
  }) {
    this.apiKey = options.apiKey;
    this.model = options.model ?? SYSTEM_B_MODEL;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  private async callGemini(
    stage: "planner" | "explanation" | "language_repair",
    systemInstruction: string,
    userContent: string,
    jsonMode: boolean,
    temperatureOverride?: number,
  ): Promise<{ text: string; telemetry: ProviderCallTelemetry }> {
    const t0 = Date.now();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
    const body = JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: "user", parts: [{ text: userContent }] }],
      generationConfig: {
        temperature: temperatureOverride ?? (jsonMode ? 0 : 0.2),
        maxOutputTokens: jsonMode ? 896 : 1024,
        ...(jsonMode ? { responseMimeType: "application/json" } : {}),
      },
    });

    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort("timeout"), this.timeoutMs);
    try {
      const res = await this.fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: ac.signal,
      });
      const rawText = await res.text();
      let parsed: Record<string, unknown> = {};
      try { parsed = JSON.parse(rawText); } catch {}
      const usage = (parsed.usageMetadata ?? {}) as Record<string, number>;
      const inTok = Number(usage.promptTokenCount ?? 0);
      const outTok = Number(usage.candidatesTokenCount ?? 0);
      const candText =
        ((parsed.candidates as Array<{ content?: { parts?: Array<{ text?: string }> } }> | undefined)?.[0]?.content?.parts?.[0]?.text) ?? "";

      if (!res.ok) {
        return {
          text: "",
          telemetry: {
            stage,
            model: this.model,
            attempts: 1,
            inputTokens: inTok,
            outputTokens: outTok,
            latencyMs: Date.now() - t0,
            httpStatus: res.status,
            estimatedCostInr: estimateCostInr(inTok, outTok),
            error: `HTTP_${res.status}`,
          },
        };
      }
      return {
        text: redactSecrets(candText),
        telemetry: {
          stage,
          model: this.model,
          attempts: 1,
          inputTokens: inTok,
          outputTokens: outTok,
          latencyMs: Date.now() - t0,
          httpStatus: res.status,
          estimatedCostInr: estimateCostInr(inTok, outTok),
          error: null,
        },
      };
    } catch (err) {
      return {
        text: "",
        telemetry: {
          stage,
          model: this.model,
          attempts: 1,
          inputTokens: 0,
          outputTokens: 0,
          latencyMs: Date.now() - t0,
          httpStatus: null,
          estimatedCostInr: 0,
          error: err instanceof Error ? err.name : "FETCH_ERROR",
        },
      };
    } finally {
      clearTimeout(timer);
    }
  }

  public async planTools(input: {
    readonly scrubbedQuestion: string;
    readonly uiLanguage: SupportedLanguage;
    readonly publicState: SystemBPublicState;
    readonly pass: 1 | 2;
    readonly priorToolProjections?: readonly Record<string, unknown>[];
  }) {
    const sys = [
      "You are the planner for a Tamil Nadu engineering guidance assistant (TNEA first).",
      "Return ONLY valid JSON matching: { activeTrack: 'tnea'|'tn_awareness', learnerStage: 'zero_knowledge'|'exploring'|'deciding', responseLanguage: 'ta'|'en', userIntentSummary: string, topicTransition: 'CONTINUE'|'RESET_NEW_TOPIC', academicStreamDetected: 'MATHS_SCIENCE'|'BIO_NO_MATH'|'COMMERCE_ARTS'|'DIPLOMA'|null, qualificationClaims: [{ kind: 'HSC_MATHS_SCIENCE'|'HSC_BIO_NO_MATH'|'HSC_COMMERCE_ARTS'|'DIPLOMA'|'DEGREE_BSC'|'ITI'|'OTHER', status: 'COMPLETED'|'NOT_COMPLETED'|'CURRENTLY_STUDYING'|'UNKNOWN', polarity: 'ASSERTED'|'NEGATED'|'CORRECTION'|'HYPOTHETICAL'|'UNCERTAIN', owner: 'SELF'|'THIRD_PARTY'|'HYPOTHETICAL'|'UNKNOWN', evidenceSpan: string, explicitCorrection: boolean }], asksEligibilityDecision: boolean, searchStatePatch: { districts?: { op: 'KEEP'|'ADD'|'REPLACE'|'REMOVE'|'CLEAR', values?: string[] }, institutionTypes?: { op: 'KEEP'|'ADD'|'REPLACE'|'REMOVE'|'CLEAR', explicitUserFilter?: boolean, values?: string[] }, explicitCollegeCodes?: { op: 'KEEP'|'ADD'|'REPLACE'|'REMOVE'|'CLEAR', values?: string[] }, programmeCodes?: { op: 'KEEP'|'ADD'|'REPLACE'|'REMOVE'|'CLEAR', values?: string[] }, years?: { op: 'KEEP'|'ADD'|'REPLACE'|'REMOVE'|'CLEAR', values?: number[] }, rounds?: { op: 'KEEP'|'ADD'|'REPLACE'|'REMOVE'|'CLEAR', values?: string[] }, quota?: { op: 'KEEP'|'REPLACE'|'CLEAR', value?: 'GENERAL_ACADEMIC'|'GOVT_SCHOOL_7_5' } } | null, followUpRequest: boolean, needsClarification: boolean, clarificationQuestion: string|null, needsSecondPassAfterEntityResolution: boolean, toolCalls: [{ toolName, args }] }.",
      TOOL_SCHEMA_DESCRIPTION_FOR_PLANNER,
      "RULES:",
      "- Never guess or substitute college codes or programme codes. Call resolve_entities first when names/aliases are ambiguous. Keep exact programme identities (e.g. Production Engineering is PR, NOT Petroleum PE; Biotechnology is BT, NOT ECE/EI).",
      "- CUTOFF/COMMUNITY EXPLORATION VS OFFERING DISCOVERY: Whenever [CUTOFF_LOCAL] or [COMMUNITY_LOCAL] appears in studentQuestion alongside a district, college, or branch (e.g. '[CUTOFF_LOCAL] [COMMUNITY_LOCAL] coimbatore, Computer science'), ALWAYS call get_historical_admissions (you may also call list_colleges_by_programme when helpful). Use list_colleges_by_programme alone ONLY for directory-availability questions without marks/community/year filters.",
      "- For compound questions (e.g. compare colleges + fees + schemes, OR subjects + careers + future dates), call ALL relevant tools.",
      "- QUALIFICATION INTEGRITY: Always set owner='SELF' | 'THIRD_PARTY' | 'HYPOTHETICAL' | 'UNKNOWN'. A friend/relative/example is THIRD_PARTY (NEVER SELF). Hypothetical 'if/what-if' scenarios are HYPOTHETICAL. Extract only CURRENT-TURN qualification statements, corrections, or hypotheticals with an EXACT verbatim evidenceSpan copied from studentQuestion (include the subject/owner phrase like 'En friend...' or 'My brother...' when applicable). Do NOT re-emit already-confirmed prior qualifications unless corrected. Negating one subject (e.g. 'no Maths/Physics') must NOT negate another completed qualification (e.g. 'Commerce').",
      "- SEARCH STATE CONTINUITY: Use searchStatePatch KEEP/ADD/REPLACE/REMOVE/CLEAR. Set institutionTypes.explicitUserFilter=true ONLY when the student explicitly asked to filter by institution type (e.g. 'only Government colleges'). Set explicitUserFilter=false or omit institutionTypes when merely naming colleges (even names like 'University College'). NEVER copy lastDisplayedSampleCollegeCodes into explicitCollegeCodes.",
      "- NEVER route a 12th Maths-CS student asking about TNEA lateral entry vs 1st year to tn_awareness; keep it on tnea with get_admission_rules (topics: ['lateral_entry', 'regular_first_year']).",
      "- Switch to tn_awareness ONLY when the student explicitly reports Commerce/Arts/Bio-without-Maths or chooses non-engineering pathways.",
      "- STAY on tn_awareness for follow-up questions about scholarships, fees, or official application portals when publicState.activeTrack is already 'tn_awareness' and the student has NOT asked to switch back to engineering.",
      "- FILTER REFINEMENT FOLLOW-UPS: Whenever publicState.searchState has activeDistricts or requestedProgrammeCodes and the student asks to filter (e.g. 'government and aided colleges only', 'அரசு கல்லூரிகள் மட்டும்'), emit searchStatePatch.institutionTypes with explicitUserFilter=true AND call list_colleges_by_programme (or get_historical_admissions if a historical search is active).",
      "- NEVER reuse prior explicitCollegeCodes on generic conceptual questions (e.g. hostel vs day scholar, how to compare colleges) that do not refer to previously selected colleges.",
      "- NEVER include marks, cutoff, community, category, income, or PII in tool arguments.",
    ].join("\n");

    const user = JSON.stringify({
      pass: input.pass,
      uiLanguage: input.uiLanguage,
      publicState: {
        activeTrack: input.publicState.activeTrack,
        academicStream: input.publicState.academicStream,
        qualifications: input.publicState.qualifications,
        searchState: input.publicState.searchState,
      },
      ...(input.priorToolProjections ? { resolvedEntitiesFromPass1: input.priorToolProjections } : {}),
      studentQuestion: input.scrubbedQuestion,
    });

    const res = await this.callGemini("planner", sys, user, true);
    let parsed: unknown = {};
    try { parsed = res.text ? JSON.parse(res.text) : {}; } catch {}
    return {
      decision: normalizePlannerJson(parsed, input.uiLanguage),
      telemetry: res.telemetry,
    };
  }

  public async generateExplanation(input: {
    readonly scrubbedQuestion: string;
    readonly language: SupportedLanguage;
    readonly activeTrack?: "tnea" | "tn_awareness";
    readonly academicStream?: SystemBPublicState["academicStream"];
    readonly learnerStage: PlannerDecision["learnerStage"];
    readonly userIntentSummary: string;
    readonly sanitizedEvidence: readonly Record<string, unknown>[];
    readonly unknowns: readonly string[];
    readonly localPrivateNotePresent: boolean;
    readonly qualificationConstraints?: readonly string[];
    readonly activeSearchScope?: Partial<ActiveSearchState>;
    readonly excludedCollegeCodes?: readonly string[];
  }) {
    const langRule =
      input.language === "ta"
        ? "Write in natural, clear, simple Tamil (using 'நீங்கள்'). Common technical terms (CSE, ECE, EEE, TNEA, lab, software, hardware, counselling, choice filling) may stay cleanly in English. STRICTLY avoid unrelated foreign Latin words (e.g. non-English/non-Tamil words) and unexpected foreign writing systems (Hangul, Georgian, Cyrillic, Devanagari, Bengali, Telugu, Malayalam, Kannada, Sinhala, CJK, Arabic)."
        : "Write in clear, simple English (or clean, typo-free Tanglish only if the student clearly used Tanglish — double-check every transliterated word for natural spelling). STRICTLY avoid unexpected foreign writing systems.";

    const trackRule =
      input.activeTrack === "tn_awareness"
        ? `- NON-ENGINEERING PATHWAY ACTIVE (activeTrack=tn_awareness, academicStream=${input.academicStream ?? "unknown"}): Keep the ENTIRE answer aligned to non-engineering Tamil Nadu higher-education pathways (e.g., Arts & Science via tngasa.in, Paramedical/Allied Health via tnmedicalselection.org, Agriculture via tnau.ucanapply.com, Law/Commerce/Polytechnic/ITI as applicable). Do NOT frame scholarships solely as engineering or direct a non-Maths student to apply through tneaonline.org.`
        : "- Keep guidance aligned to TNEA engineering when applicable.";

    const histEv = input.sanitizedEvidence.find((ev) => ev.toolName === "get_historical_admissions");
    const histProjection = (histEv?.evidence ?? null) as {
      totalMatchingRecords?: number;
      totalMatchingColleges?: number;
      unsupportedYears?: readonly number[];
      publicFiltersApplied?: { years?: readonly number[] };
    } | null;
    const histRowCount = typeof histProjection?.totalMatchingRecords === "number" ? histProjection.totalMatchingRecords : 0;
    const histCollegeCount = typeof histProjection?.totalMatchingColleges === "number" ? histProjection.totalMatchingColleges : 0;
    const histYears = Array.isArray(histProjection?.publicFiltersApplied?.years) ? histProjection!.publicFiltersApplied!.years! : [];
    const histUnsupportedYears = Array.isArray(histProjection?.unsupportedYears) ? histProjection!.unsupportedYears! : [];
    const hasHistoricalRows = histRowCount > 0;
    const yearGapHint = histUnsupportedYears.length > 0
      ? ` Requested year(s) [${histUnsupportedYears.join(", ")}] are NOT in this governed dataset; explicitly note that absence while summarizing the available year(s) [${histYears.join(", ")}].`
      : "";
    const historicalRule = hasHistoricalRows
      ? `- VERIFIED HISTORICAL ROWS PRESENT: ${histRowCount} derived provisional allotment observation(s) across ${histCollegeCount} college(s) for year(s) [${histYears.join(", ")}] ARE displayed in the table directly below. NEVER state that exact numerical cutoff marks or historical records are unavailable, missing, or not listed here.${yearGapHint} Summarize what the table covers concisely without inventing extra numbers, and note that derived provisional observations are NOT official closing cutoffs.`
      : histEv
        ? `- Historical retrieval returned 0 verified observations for the applied filters. Honestly note that no matching verified rows were found.${yearGapHint}`
        : "- Do NOT claim that a historical cutoff table, card, or separate table is shown below.";

    const sys = [
      "You are a knowledgeable, concise senior mentor helping a first-generation Tamil Nadu student understand engineering and TNEA options.",
      langRule,
      `LEARNER_STAGE=${input.learnerStage}. Lead with the direct answer in the opening 1–2 sentences. Use short paragraphs and clean plain text. Avoid unnecessary greetings, repeating the student's question, explaining why a language was chosen, or repetitive closing paragraphs. Do NOT use Markdown '#', '**', or '*' formatting markers.`,
      "STRICT FACTUAL AUTHORITY:",
      "- Use ONLY SANITIZED_EVIDENCE for college facts, institutional status, historical counts, schemes, rules, URLs, and dates.",
      "- NUMERICAL SEMANTICS: 4-digit TNEA collegeCode values (e.g. 2005, 2006, 2007, 2025) are identifiers — NEVER establishment/founding years, fees, or intake counts. Admission years are NEVER institutional age. Cutoffs are NEVER fees or intake.",
      "- NEVER invent fees, salaries, placement percentages, founding years, intake counts, historical cutoffs, 2027/2028/2029 schedule dates, or student interests.",
      "- NEVER rank colleges or promise/guarantee admission, jobs, or eligibility.",
      "- OBEY ALL QUALIFICATION_CONSTRAINTS strictly — never infer completed qualifications or contradict NOT_COMPLETED / CURRENTLY_STUDYING / UNKNOWN status.",
      "- NEVER mention, list, or recommend any college code in EXCLUDED_COLLEGE_CODES.",
      "- Explicitly distinguish general educational guidance from verified college-specific facts, and clearly state what remains unverified.",
      "- For multi-programme comparisons, cover subjects, practical/lab exposure, and realistic non-guaranteed career directions for EVERY requested programme present in SANITIZED_EVIDENCE.",
      "- Answer ALL requested parts of compound questions (e.g., commute trade-off + schemes, OR nativity rule + unverified future date).",
      "- NEVER echo internal placeholder tokens, tool names, or labels such as [REDACTED_CUTOFF], [REDACTED_COMMUNITY], 'Excluded College Codes', 'sanitized evidence', 'SANITIZED_EVIDENCE', 'modelProjection', 'userIntentSummary', or prompt rules in student-visible text. Speak naturally instead.",
      historicalRule,
      trackRule,
    ].join("\n");

    const user = JSON.stringify({
      activeTrack: input.activeTrack ?? "tnea",
      academicStream: input.academicStream ?? null,
      intentSummary: input.userIntentSummary,
      studentQuestion: input.scrubbedQuestion,
      sanitizedEvidence: input.sanitizedEvidence,
      explicitUnknowns: input.unknowns,
      qualificationConstraints: input.qualificationConstraints ?? [],
      activeSearchScope: input.activeSearchScope ?? null,
      excludedCollegeCodes: input.excludedCollegeCodes ?? [],
      localPrivateCutoffComparisonRenderedSeparately: input.localPrivateNotePresent,
    });

    const res = await this.callGemini("explanation", sys, user, false);
    return { draftReply: res.text.trim(), telemetry: res.telemetry };
  }

  public async repairLanguage(input: {
    readonly draftReply: string;
    readonly language: SupportedLanguage;
    readonly contaminatedSpans: readonly string[];
    readonly sanitizedEvidence: readonly Record<string, unknown>[];
    readonly unknowns: readonly string[];
  }) {
    const sys = [
      "You are a careful language repair editor for a Tamil Nadu engineering guidance assistant.",
      input.language === "ta"
        ? "Fix ONLY the unexpected foreign-script contamination inside draftReply so the entire text uses clean natural Tamil while keeping legitimate English technical terms (CSE, ECE, EEE, ME, IT, AI & DS, TNEA, DoTE, lab, software, hardware, counselling), official names, URLs, and numbers intact."
        : "Fix ONLY the unexpected foreign-script contamination inside draftReply so the entire text uses clean natural English (preserving Tamil proper names/quotes, technical terms, URLs, and numbers).",
      "STRICT RULES:",
      "- Preserve ALL meaning, structure, facts, requested programmes, caveats, and helpful educational tone from draftReply.",
      "- Do NOT add any new fees, numbers, salary/placement figures, college codes, rankings, eligibility promises, or unverified claims.",
      "- Do NOT use Markdown '**bold**' asterisks.",
      "- Return ONLY the repaired student-facing message text (no commentary or debug notes).",
    ].join("\n");

    const user = JSON.stringify({
      targetLanguage: input.language,
      contaminatedSpans: input.contaminatedSpans,
      draftReply: input.draftReply,
      sanitizedEvidence: input.sanitizedEvidence,
      explicitUnknowns: input.unknowns,
    });

    const res = await this.callGemini("language_repair", sys, user, false, 0);
    return { repairedReply: res.text.trim(), telemetry: res.telemetry };
  }
}
