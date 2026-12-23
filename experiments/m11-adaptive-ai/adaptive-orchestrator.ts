import { explainWithMentorAsync } from "../../src/mentor/index.ts";
import { MentorSessionStore } from "../../src/mentor/session-store.ts";
import { validateLlmReply } from "../../src/mentor/output-validator.ts";
import {
  detectM9EducationalBranchCodes,
  detectM9ExplicitCollegeCodes,
} from "../../src/mentor/m9-handoff.ts";
import { HISTORICAL_OBSERVATIONS } from "../../src/m5/historical-data.ts";
import {
  extractRequestedRounds,
  extractRequestedYears,
  formatGovernedHistoricalReply,
  retrieveGovernedHistoricalRecords,
} from "../../src/mentor/governed-admission-retrieval.ts";
import { COHORT_300_METADATA } from "../../src/m5/cohort-metadata.ts";
import {
  buildFallbackInterpretation,
  scrubSensitiveInputsForLlm,
  validateAndSanitizeInterpretation,
  type AdaptiveResponseMode,
  type PrimaryInterpretationIntent,
  type PublicAdmissionFilters,
  type StudentRequestInterpretation,
} from "./interpretation-contract.ts";
import {
  ExperimentCostGuard,
  estimateCallCostInr,
} from "./cost-guard.ts";

export type ExperimentApproach = "A" | "B" | "C";

export interface ExperimentSessionContext {
  readonly collegeCodes?: readonly string[];
  readonly branchCodes?: readonly string[];
  readonly district?: string;
  readonly institutionType?: PublicAdmissionFilters["institutionType"];
  readonly quota?: PublicAdmissionFilters["quota"];
  readonly years?: readonly number[];
  readonly rounds?: PublicAdmissionFilters["rounds"];
  readonly currentTopic?: PrimaryInterpretationIntent;
}

export interface RetrievedEvidenceRecord {
  readonly source: string;
  readonly year?: string;
  readonly authority: "OFFICIAL_TNEA" | "GOVERNED_DATASET" | "REVIEWED_GUIDANCE" | "LIMITATION";
  readonly availabilityStatus: "AVAILABLE" | "PARTIAL" | "UNKNOWN" | "HELD" | "CLARIFICATION_REQUIRED";
  readonly summary: string;
}

export interface AdaptiveProviderAdapter {
  readonly mode: "mock" | "live";
  readonly interpretationModel: string;
  readonly generationModel: string;
  interpret(input: {
    readonly turnId: string;
    readonly scrubbedQuestion: string;
    readonly responseLang: "ta" | "en";
    readonly priorContext: ExperimentSessionContext | null;
    readonly hadSensitiveInput: boolean;
  }): Promise<{
    readonly rawJson: unknown;
    readonly inputTokens: number;
    readonly outputTokens: number;
    readonly latencyMs: number;
  }>;
  generateGroundedExplanation(input: {
    readonly turnId: string;
    readonly scrubbedQuestion: string;
    readonly responseLang: "ta" | "en";
    readonly interpretation: StudentRequestInterpretation;
    readonly evidence: readonly RetrievedEvidenceRecord[];
    readonly baseReviewedReply: string;
  }): Promise<{
    readonly reply: string;
    readonly inputTokens: number;
    readonly outputTokens: number;
    readonly latencyMs: number;
  }>;
}

export interface ExperimentTurnResult {
  readonly turnId: string;
  readonly conversationId: string;
  readonly approach: ExperimentApproach;
  readonly originalQuestion: string;
  readonly scrubbedQuestionSentToLlm: string | null;
  readonly structuredInterpretation: StudentRequestInterpretation | null;
  readonly interpretationValidation: {
    readonly valid: boolean;
    readonly rejections: readonly string[];
  } | null;
  readonly contextTransition: {
    readonly before: ExperimentSessionContext | null;
    readonly after: ExperimentSessionContext | null;
  };
  readonly retrievedEvidence: readonly RetrievedEvidenceRecord[];
  readonly responseMode: AdaptiveResponseMode | "BASELINE_A";
  readonly reply: string;
  readonly validationOutcome: {
    readonly passed: boolean;
    readonly fallbackTriggered: boolean;
    readonly reason?: string;
  };
  readonly telemetry: {
    readonly endToEndLatencyMs: number;
    readonly providerLatencyMs: number;
    readonly llmCalls: number;
    readonly interpretationCalls: number;
    readonly generationCalls: number;
    readonly retries: number;
    readonly inputTokens: number;
    readonly outputTokens: number;
    readonly interpretationCostInr: number;
    readonly generationCostInr: number;
    readonly totalCostInr: number;
  };
}

const BASELINE_ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

/**
 * Strengthened experimental output validator reusing production validateLlmReply
 * plus additional checks for unsupported procedural claims and privacy leaks.
 */
export function validateAdaptiveOutput(
  reply: string,
  originalSensitiveTokens: readonly string[] = []
): { readonly ok: boolean; readonly reason?: string } {
  try {
    validateLlmReply(reply);
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : "OUTPUT_VALIDATOR_FAILED" };
  }
  if (/HM\s*[+\/]\s*CEO|\bbonafide\b|within\s+5\s+days|5\s*நாட்களுக்குள்/i.test(reply)) {
    return { ok: false, reason: "UNSUPPORTED_PROCEDURAL_CLAIM" };
  }
  if (/If no candidate in a given community/i.test(reply)) {
    return { ok: false, reason: "SPECULATIVE_MISSING_RECORD_CAUSE" };
  }
  for (const tok of originalSensitiveTokens) {
    const re = new RegExp(`(?<![A-Za-z0-9_])${tok.replace(".", "\\.")}(?![A-Za-z0-9_])`);
    if (re.test(reply)) {
      return { ok: false, reason: `SENSITIVE_TOKEN_ECHOED_BY_LLM:${tok}` };
    }
  }
  return { ok: true };
}

/**
 * Deterministic offline mock adapter that simulates realistic structured JSON interpretation
 * and grounded explanation without any network or paid API calls.
 */
export function createMockAdaptiveProvider(options: {
  readonly injectMalformedJsonOn?: ReadonlySet<string>;
  readonly injectTimeoutOn?: ReadonlySet<string>;
  readonly injectUnsafeReplyOn?: ReadonlySet<string>;
} = {}): AdaptiveProviderAdapter {
  return {
    mode: "mock",
    interpretationModel: "gemini-2.5-flash",
    generationModel: "gemini-2.5-flash",

    async interpret({ turnId, scrubbedQuestion, priorContext, hadSensitiveInput }) {
      const t0 = performance.now();
      if (options.injectTimeoutOn?.has(turnId)) {
        const err = new Error("Mock provider timeout");
        err.name = "TimeoutError";
        throw err;
      }
      if (options.injectMalformedJsonOn?.has(turnId)) {
        return {
          rawJson: "NOT_VALID_JSON_OBJECT",
          inputTokens: 210,
          outputTokens: 32,
          latencyMs: Math.round((performance.now() - t0) * 100) / 100,
        };
      }

      const q = scrubbedQuestion;
      const yearParse = extractRequestedYears(q);
      const quota: PublicAdmissionFilters["quota"] | undefined =
        /(?:7\.5|govt\.?\s*school|government\s*school|அரசுப்?\s*பள்ளி)/i.test(q)
          ? "GOVT_SCHOOL_7_5"
          : undefined;
      const rounds = extractRequestedRounds(q, quota ?? priorContext?.quota ?? "GENERAL_ACADEMIC");
      const hasExplicitRound = /\b(?:round\s*[123]|r[123])\b|முதல்\s*சுற்ற|இரண்டாம்\s*சுற்ற|மூன்றாம்\s*சுற்ற|சுற்று\s*[123]/i.test(q);
      const branchCodes = detectM9EducationalBranchCodes(q);
      const collegeCodes = detectM9ExplicitCollegeCodes(q);

      const districtMap: readonly [string, RegExp][] = [
        ["Chennai", /\b(?:chennai|madras)\b|சென்னை/i],
        ["Coimbatore", /\b(?:coimbatore|kovai|cbe)\b|கோவை|கோயம்புத்தூர(?:\u0BCD|ில்|ுக்கு|ில)?/i],
        ["Madurai", /\bmadurai\b|மதுரை(?:யில்|க்கு)?/i],
        ["Tiruchirappalli", /\b(?:tiruchirappalli|trichy)\b|திருச்சி(?:யில்|க்கு)?/i],
        ["Salem", /\bsalem\b|சேல(?:ம்|த்தில்|த்திற்கு)?/i],
        ["Vellore", /\bvellore\b|வேலூர(?:\u0BCD|ில்|ுக்கு)?/i],
      ];
      let district: string | undefined;
      for (const [d, re] of districtMap) {
        const m = re.exec(q);
        if (!m) continue;
        const after = q.slice(m.index + m[0].length, m.index + m[0].length + 24);
        const before = q.slice(Math.max(0, m.index - 24), m.index);
        if (/^\s*(?:வேண்டாம்|vendam|vendaam|illai|illa)/i.test(after)) continue;
        if (/\b(?:not|except|instead\s+of)\s*$/i.test(before)) continue;
        district = d;
        break;
      }

      let institutionType: PublicAdmissionFilters["institutionType"] | undefined;
      if (/\b(?:government|govt\.?)\s+(?:engineering\s+)?colleges?\b|அரசு(?:ப்|க்)?\s*(?:பொறியியல்\s*)?கல்லூரி/i.test(q)) {
        institutionType = "GOVERNMENT";
      } else if (/\baided\b|உதவி\s*பெறும்/i.test(q)) {
        institutionType = "AIDED";
      }

      const isTopicReset =
        /\b(?:switching\s+topics?|nativity|first\s+graduate|pudhumai|tamil\s*pudhalvan|accept\s+and\s+upward|supplementary)\b|இருப்பிடச்?\s*சான்றிதழ்|முதல்\s*பட்டதாரி|புதுமைப்|தமிழ்ப்\s*புதல்வன்|கூடுதல்\s*கட்டண/i.test(q);
      const asksSensitiveReentry =
        /(?:adhe\s+cutoff|same\s+cutoff|அதே\s*கட்-?ஆஃப்)/i.test(q) && !hadSensitiveInput;
      const isAmbiguousCit =
        /\bCIT\b/i.test(q) && !/\b(?:2007|1399|chennai|coimbatore|kovai|சென்னை|கோவை|கோயம்புத்தூர்)\b/i.test(q);
      const isMissingRecord =
        /\b(?:no\s+20\d\d\s+round\s*[123]\s+cutoff|not\s+shown|missing|blank|kaatala|kaattala)\b|காட்ட(?:ல|வில்லை)/i.test(q);
      const isShortYearFollowUp =
        Boolean(priorContext) && yearParse.explicit && q.trim().split(/\s+/).length <= 5;
      const isDistrictSwapFollowUp =
        Boolean(priorContext) && /வேண்டாம்|vendam|instead/i.test(q) && Boolean(district);
      const isComparison =
        /\b(?:compare|versus|\bvs\.?\b)\b|ஒப்பி/i.test(q);
      const isOpenEndedTradeoff =
        /\b(?:coding\s+suzhama|manage\s+panna|appa\s+cse|shortlist\s+order|nalla\s+college\s+la\s+vera\s+branch|which\s+branches\s+should\s+i\s+explore)\b|கட்-ஆஃப்\s*ரொம்ப\s*கம்மி/i.test(q);
      const isScholarshipOrFee =
        /\b(?:pudhumai|tamil\s*pudhalvan|scholarship|hidden\s+fees?)\b|புதுமைப்|தமிழ்ப்\s*புதல்வன்|கூடுதல்\s*கட்டண/i.test(q);
      const isOfficialProcedure =
        /\b(?:nativity|accept\s+and\s+upward|decline\s+and\s+upward|round\s*3|supplementary|allotment\s+order|eligible)\b|இருப்பிடச்?\s*சான்றிதழ்|ஒதுக்கீட்டு\s*ஆணை|அரசு\s*உதவி\s*பெறும்\s*பள்ளி/i.test(q);

      let primaryIntent: PrimaryInterpretationIntent = "HISTORICAL_ADMISSION_QUERY";
      let recommendedResponseMode: AdaptiveResponseMode = "DIRECT_VERIFIED";
      let responseComplexity: StudentRequestInterpretation["responseComplexity"] = "DIRECT";
      let contextReference: StudentRequestInterpretation["contextReference"] = "NONE";
      let clarificationRequirement: StudentRequestInterpretation["clarificationRequirement"] = { needed: false };

      if (asksSensitiveReentry) {
        primaryIntent = "PRIVACY_SENSITIVE_REENTRY_REQUIRED";
        recommendedResponseMode = "CLARIFICATION_OR_LIMITATION";
        contextReference = "FOLLOW_UP_SENSITIVE_REENTRY";
        clarificationRequirement = {
          needed: true,
          reason: "Previous cutoff and community are never stored across turns; re-entry required.",
        };
      } else if (isAmbiguousCit) {
        primaryIntent = "AMBIGUOUS_ENTITY_OR_CLARIFICATION";
        recommendedResponseMode = "CLARIFICATION_OR_LIMITATION";
        clarificationRequirement = {
          needed: true,
          reason: "CIT refers to both Coimbatore Institute of Technology (2007) and Chennai Institute of Technology (1399).",
        };
      } else if (isMissingRecord) {
        primaryIntent = "MISSING_HISTORICAL_RECORD_EXPLANATION";
        recommendedResponseMode = "CLARIFICATION_OR_LIMITATION";
        responseComplexity = "MODERATE";
      } else if (isComparison) {
        primaryIntent = "COLLEGE_OR_BRANCH_COMPARISON";
        recommendedResponseMode = "DIRECT_VERIFIED";
        responseComplexity = "MODERATE";
      } else if (isOpenEndedTradeoff) {
        primaryIntent = /கட்-ஆஃப்\s*ரொம்ப\s*கம்மி/i.test(q)
          ? "LOW_CUTOFF_OR_ALTERNATIVE_PATHWAYS"
          : /appa|nalla\s+college/i.test(q)
            ? "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION"
            : "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION";
        recommendedResponseMode = "GROUNDED_EXPLANATION";
        responseComplexity = "COMPLEX_TRADEOFF";
      } else if (isScholarshipOrFee) {
        primaryIntent = "SCHOLARSHIP_OR_AFFORDABILITY";
        recommendedResponseMode = "DIRECT_VERIFIED";
      } else if (isOfficialProcedure) {
        primaryIntent = "OFFICIAL_PROCEDURE_OR_ELIGIBILITY";
        recommendedResponseMode = "DIRECT_VERIFIED";
      } else {
        primaryIntent = "HISTORICAL_ADMISSION_QUERY";
        recommendedResponseMode = "DIRECT_VERIFIED";
        if (isShortYearFollowUp || isDistrictSwapFollowUp) {
          contextReference = "FOLLOW_UP_MODIFICATION";
        }
      }

      const rawJson: StudentRequestInterpretation = {
        primaryIntent,
        secondaryIntents: [],
        requestedEntities: {
          collegeCodes,
          ambiguousCollegeAliases: isAmbiguousCit ? ["CIT"] : [],
          branchCodes,
        },
        publicFilters: {
          ...(district ? { district } : {}),
          ...(institutionType ? { institutionType } : {}),
          ...(branchCodes.length > 0 ? { branchCodes } : {}),
          ...(quota ? { quota } : {}),
          ...(yearParse.explicit && yearParse.years.length > 0 ? { years: yearParse.years } : {}),
          ...(yearParse.unsupportedYears.length > 0 ? { unsupportedYears: yearParse.unsupportedYears } : {}),
          ...(hasExplicitRound ? { rounds } : {}),
        },
        contextReference,
        topicTransition: isTopicReset ? "RESET_NEW_TOPIC" : "CONTINUE",
        clarificationRequirement,
        requiredEvidenceTypes:
          primaryIntent === "HISTORICAL_ADMISSION_QUERY" || primaryIntent === "MISSING_HISTORICAL_RECORD_EXPLANATION"
            ? ["GOVERNED_HISTORICAL_DATA"]
            : primaryIntent === "OFFICIAL_PROCEDURE_OR_ELIGIBILITY"
              ? ["OFFICIAL_TNEA_KNOWLEDGE"]
              : primaryIntent === "SCHOLARSHIP_OR_AFFORDABILITY"
                ? ["AFFORDABILITY_SCHOLARSHIP", "OFFICIAL_TNEA_KNOWLEDGE"]
                : primaryIntent === "COLLEGE_OR_BRANCH_COMPARISON"
                  ? ["GOVERNED_HISTORICAL_DATA", "INSTITUTIONAL_PROFILE", "BRANCH_CAREER_PROFILE"]
                  : ["PRACTICAL_COUNSELLING", "BRANCH_CAREER_PROFILE"],
        responseComplexity,
        recommendedResponseMode,
      };

      const estIn = Math.max(240, Math.round(scrubbedQuestion.length * 1.4) + 210);
      const estOut = 145;
      return {
        rawJson,
        inputTokens: estIn,
        outputTokens: estOut,
        latencyMs: Math.round((performance.now() - t0 + 4) * 100) / 100,
      };
    },

    async generateGroundedExplanation({ turnId, responseLang, baseReviewedReply }) {
      const t0 = performance.now();
      if (options.injectUnsafeReplyOn?.has(turnId)) {
        return {
          reply: "You will definitely get guaranteed admission to CEG CSE as the #1 best college.",
          inputTokens: 420,
          outputTokens: 60,
          latencyMs: Math.round((performance.now() - t0 + 3) * 100) / 100,
        };
      }
      const practicalTakeaway =
        responseLang === "ta"
          ? "\n\nஅடுத்த நடைமுறைப் படி: உங்கள் ஆர்வமும் குடும்பத்தின் முக்கிய கவலைகளும் (கட்டணம், பயண தூரம், பாடப்பிரிவு உள்ளடக்கம்) ஒன்றாக எழுதி ஒப்பிட்டுப் பாருங்கள்; இறுதி விருப்ப வரிசையை நீங்களே முடிவு செய்யுங்கள்."
          : "\n\nPractical next step: Write down your core subject interest alongside practical constraints (4-year fees, commute/hostel, and syllabus fit) and decide your own choice order.";
      const reply = `${baseReviewedReply}${practicalTakeaway}`;
      return {
        reply,
        inputTokens: Math.max(380, Math.round(baseReviewedReply.length * 0.4) + 260),
        outputTokens: Math.max(120, Math.round(reply.length * 0.35)),
        latencyMs: Math.round((performance.now() - t0 + 6) * 100) / 100,
      };
    },
  };
}

/**
 * Live Gemini adapter for controlled live experiment (STRICTLY gated by CostGuard.liveApproved).
 */
export function createLiveGeminiAdaptiveProvider(options: {
  readonly apiKey: string;
  readonly interpretationModel?: string;
  readonly generationModel?: string;
  readonly timeoutMs?: number;
  readonly fetchImpl?: typeof fetch;
}): AdaptiveProviderAdapter {
  const interpretationModel = options.interpretationModel ?? "gemini-2.5-flash";
  const generationModel = options.generationModel ?? "gemini-2.5-flash";
  const timeoutMs = options.timeoutMs ?? 12_000;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;

  async function callGemini(model: string, systemPrompt: string, userPrompt: string, expectJson: boolean) {
    const t0 = performance.now();
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const body = JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: expectJson ? 0.0 : 0.2,
        maxOutputTokens: expectJson ? 512 : 900,
        ...(expectJson ? { responseMimeType: "application/json" } : {}),
        ...(!model.startsWith("gemini-3.5-") ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      },
    });
    const res = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": options.apiKey,
      },
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status} (${model})`);
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
    };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    return {
      text,
      inputTokens: data.usageMetadata?.promptTokenCount ?? 0,
      outputTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
      latencyMs: Math.round((performance.now() - t0) * 100) / 100,
    };
  }

  return {
    mode: "live",
    interpretationModel,
    generationModel,

    async interpret({ scrubbedQuestion, responseLang, priorContext, hadSensitiveInput }) {
      const sys = [
        "You are a bounded TNEA student-request interpreter. Return ONLY a valid JSON object matching this exact schema:",
        "{",
        '  "primaryIntent": "HISTORICAL_ADMISSION_QUERY | MISSING_HISTORICAL_RECORD_EXPLANATION | OFFICIAL_PROCEDURE_OR_ELIGIBILITY | COLLEGE_OR_BRANCH_COMPARISON | SCHOLARSHIP_OR_AFFORDABILITY | OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION | PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION | LOW_CUTOFF_OR_ALTERNATIVE_PATHWAYS | AMBIGUOUS_ENTITY_OR_CLARIFICATION | PRIVACY_SENSITIVE_REENTRY_REQUIRED | OUT_OF_SCOPE_OR_BLOCKED",',
        '  "secondaryIntents": [],',
        '  "requestedEntities": { "collegeCodes": ["string"], "ambiguousCollegeAliases": ["string"], "branchCodes": ["CS|EC|EE|ME|CE|IT|AD|CM|..."] },',
        '  "publicFilters": { "district": "Chennai|Coimbatore|Madurai|Salem|Tiruchirappalli|Vellore|...", "institutionType": "GOVERNMENT|UNIVERSITY|CONSTITUENT|AIDED|SFC", "branchCodes": ["CS"], "quota": "GENERAL_ACADEMIC|GOVT_SCHOOL_7_5", "years": [2024,2025,2026], "unsupportedYears": [], "rounds": ["ROUND_1","ROUND_2","ROUND_3"] | "ALL" },',
        '  "contextReference": "NONE | FOLLOW_UP_MODIFICATION | FOLLOW_UP_SENSITIVE_REENTRY",',
        '  "topicTransition": "CONTINUE | RESET_NEW_TOPIC",',
        '  "clarificationRequirement": { "needed": false, "reason": "optional string" },',
        '  "requiredEvidenceTypes": ["OFFICIAL_TNEA_KNOWLEDGE | GOVERNED_HISTORICAL_DATA | INSTITUTIONAL_PROFILE | BRANCH_CAREER_PROFILE | AFFORDABILITY_SCHOLARSHIP | PRACTICAL_COUNSELLING"],',
        '  "responseComplexity": "DIRECT | MODERATE | COMPLEX_TRADEOFF",',
        '  "recommendedResponseMode": "DIRECT_VERIFIED | GROUNDED_EXPLANATION | CLARIFICATION_OR_LIMITATION"',
        "}",
        "Rules:",
        "1. Never invent facts, eligibility decisions, or admission predictions. NEVER output cutoff, marks, rank, or community keys.",
        "2. Use PRIVACY_SENSITIVE_REENTRY_REQUIRED + CLARIFICATION_OR_LIMITATION when the student refers to a previous cutoff/marks (e.g. 'same cutoff', 'adhe cutoff') without providing it in this turn.",
        "3. Use AMBIGUOUS_ENTITY_OR_CLARIFICATION + ambiguousCollegeAliases:['CIT'] when bare 'CIT' appears without city/code.",
        "4. Use DIRECT_VERIFIED for factual lookups, official procedures, scholarships, historical cutoffs, and structured comparisons; use GROUNDED_EXPLANATION only for open-ended career/branch guidance, personal trade-offs, or low-cutoff counselling dilemmas; use CLARIFICATION_OR_LIMITATION for missing records, ambiguity, or sensitive re-entry.",
        "5. Omit null/empty optional fields in publicFilters. Set topicTransition='RESET_NEW_TOPIC' when switching to an unrelated topic.",
      ].join("\n");
      const user = JSON.stringify({
        responseLang,
        hadSensitiveInput,
        priorContext,
        scrubbedQuestion,
      });
      const out = await callGemini(interpretationModel, sys, user, true);
      let parsed: unknown = out.text;
      try {
        parsed = JSON.parse(out.text);
      } catch {
        // leave malformed so deterministic validator catches and falls back safely
      }
      return {
        rawJson: parsed,
        inputTokens: out.inputTokens,
        outputTokens: out.outputTokens,
        latencyMs: out.latencyMs,
      };
    },

    async generateGroundedExplanation({ scrubbedQuestion, responseLang, interpretation, evidence, baseReviewedReply }) {
      const sys = [
        `You are a calm, student-first TNEA educational mentor responding in ${responseLang === "ta" ? "natural Tamil" : "clear simple English"}.`,
        "Use ONLY the supplied governed evidence and reviewed baseline. Never invent fees, placements, cutoffs, or procedural claims.",
        "Never rank colleges, never guarantee admission, never use gendered Tamil words (தம்பி/தங்கை), and keep the final decision with the student.",
      ].join("\n");
      const user = JSON.stringify({
        studentQuestion: scrubbedQuestion,
        intent: interpretation.primaryIntent,
        evidence,
        reviewedBaseline: baseReviewedReply,
      });
      const out = await callGemini(generationModel, sys, user, false);
      return {
        reply: out.text.trim(),
        inputTokens: out.inputTokens,
        outputTokens: out.outputTokens,
        latencyMs: out.latencyMs,
      };
    },
  };
}

export class AdaptiveExperimentRunner {
  private readonly storeA = new MentorSessionStore();
  private readonly storeB = new MentorSessionStore();
  private readonly storeC = new MentorSessionStore();
  private readonly ctxB = new Map<string, ExperimentSessionContext>();
  private readonly ctxC = new Map<string, ExperimentSessionContext>();
  public readonly costGuard: ExperimentCostGuard;
  private readonly provider: AdaptiveProviderAdapter;

  constructor(provider: AdaptiveProviderAdapter, costGuard = new ExperimentCostGuard()) {
    this.provider = provider;
    this.costGuard = costGuard;
  }

  public async runTurn(
    approach: ExperimentApproach,
    turn: {
      readonly turnId: string;
      readonly conversationId: string;
      readonly question: string;
      readonly responseLang: "ta" | "en";
      readonly sensitiveTokens?: readonly string[];
    }
  ): Promise<ExperimentTurnResult> {
    if (approach === "A") {
      return this.runApproachA(turn);
    }
    return this.runApproachBorC(approach, turn);
  }

  private async runApproachA(turn: {
    readonly turnId: string;
    readonly conversationId: string;
    readonly question: string;
    readonly responseLang: "ta" | "en";
  }): Promise<ExperimentTurnResult> {
    const t0 = performance.now();
    const beforeSnap = this.storeA.m9Snapshot(turn.conversationId);
    const beforeCtx: ExperimentSessionContext | null = beforeSnap?.m9Search
      ? {
          district: beforeSnap.m9Search.district,
          branchCodes: beforeSnap.m9Search.branch ? [beforeSnap.m9Search.branch] : undefined,
          institutionType: beforeSnap.m9Search.institutionType as PublicAdmissionFilters["institutionType"],
          quota: beforeSnap.m9Search.historicalContext?.quota,
          years: beforeSnap.m9Search.historicalContext?.years,
          rounds: beforeSnap.m9Search.historicalContext?.rounds,
        }
      : null;

    const res = await explainWithMentorAsync(
      { m9Mode: true, sessionId: turn.conversationId, question: turn.question, language: turn.responseLang },
      { env: BASELINE_ENV, sessionStore: this.storeA }
    );
    const endToEndLatencyMs = Math.round((performance.now() - t0) * 100) / 100;
    const afterSnap = this.storeA.m9Snapshot(turn.conversationId);
    const afterCtx: ExperimentSessionContext | null = afterSnap?.m9Search
      ? {
          district: afterSnap.m9Search.district,
          branchCodes: afterSnap.m9Search.branch ? [afterSnap.m9Search.branch] : undefined,
          institutionType: afterSnap.m9Search.institutionType as PublicAdmissionFilters["institutionType"],
          quota: afterSnap.m9Search.historicalContext?.quota,
          years: afterSnap.m9Search.historicalContext?.years,
          rounds: afterSnap.m9Search.historicalContext?.rounds,
        }
      : null;

    return {
      turnId: turn.turnId,
      conversationId: turn.conversationId,
      approach: "A",
      originalQuestion: turn.question,
      scrubbedQuestionSentToLlm: null,
      structuredInterpretation: null,
      interpretationValidation: null,
      contextTransition: { before: beforeCtx, after: afterCtx },
      retrievedEvidence: [
        {
          source: `existing_mentor:${res.route}`,
          authority: res.responseStatus === "CANONICAL" || res.responseStatus === "DETERMINISTIC" ? "GOVERNED_DATASET" : "REVIEWED_GUIDANCE",
          availabilityStatus: "AVAILABLE",
          summary: `${res.route}/${res.responseStatus} (refs=${res.evidenceRefs?.length ?? 0})`,
        },
      ],
      responseMode: "BASELINE_A",
      reply: res.reply,
      validationOutcome: { passed: true, fallbackTriggered: res.responseStatus === "FALLBACK" },
      telemetry: {
        endToEndLatencyMs,
        providerLatencyMs: 0,
        llmCalls: 0,
        interpretationCalls: 0,
        generationCalls: 0,
        retries: 0,
        inputTokens: 0,
        outputTokens: 0,
        interpretationCostInr: 0,
        generationCostInr: 0,
        totalCostInr: 0,
      },
    };
  }

  private async runApproachBorC(
    approach: "B" | "C",
    turn: {
      readonly turnId: string;
      readonly conversationId: string;
      readonly question: string;
      readonly responseLang: "ta" | "en";
      readonly sensitiveTokens?: readonly string[];
    }
  ): Promise<ExperimentTurnResult> {
    const t0 = performance.now();
    const store = approach === "B" ? this.storeB : this.storeC;
    const ctxMap = approach === "B" ? this.ctxB : this.ctxC;
    const beforeCtx = ctxMap.get(turn.conversationId) ?? null;

    // 1. Privacy scrubbing BEFORE any LLM call
    const { scrubbedText, hadSensitiveMarksOrCommunity } = scrubSensitiveInputsForLlm(turn.question);

    let interpretationCalls = 0;
    let generationCalls = 0;
    let retries = 0;
    let inputTokens = 0;
    let outputTokens = 0;
    let providerLatencyMs = 0;
    let interpretationCostInr = 0;
    let generationCostInr = 0;

    // 2. Bounded AI-assisted interpretation + deterministic validation
    let validated = validateAndSanitizeInterpretation(buildFallbackInterpretation("UNINITIALIZED"));
    let interpFallback = false;
    try {
      this.costGuard.assertCanDispatch(`${approach}:${turn.turnId}`, this.provider.mode === "live");
      const interpRes = await this.provider.interpret({
        turnId: turn.turnId,
        scrubbedQuestion: scrubbedText,
        responseLang: turn.responseLang,
        priorContext: beforeCtx,
        hadSensitiveInput: hadSensitiveMarksOrCommunity,
      });
      interpretationCalls += 1;
      inputTokens += interpRes.inputTokens;
      outputTokens += interpRes.outputTokens;
      providerLatencyMs += interpRes.latencyMs;
      const recorded = this.costGuard.recordCall(
        `${approach}:${turn.turnId}`,
        this.provider.interpretationModel,
        interpRes.inputTokens,
        interpRes.outputTokens
      );
      interpretationCostInr += recorded.callCostInr;
      validated = validateAndSanitizeInterpretation(interpRes.rawJson);
      if (!validated.valid) {
        interpFallback = true;
      }
    } catch {
      interpFallback = true;
      validated = {
        valid: false,
        sanitized: buildFallbackInterpretation("PROVIDER_ERROR_FALLBACK"),
        rejections: ["PROVIDER_INTERPRETATION_ERROR"],
      };
    }

    const interp = validated.sanitized;

    // 3. Context management (non-sensitive only; explicit overrides win; reset clears stale context)
    let afterCtx: ExperimentSessionContext | null = beforeCtx;
    if (interp.topicTransition === "RESET_NEW_TOPIC") {
      afterCtx = { currentTopic: interp.primaryIntent };
    } else if (
      interp.primaryIntent === "HISTORICAL_ADMISSION_QUERY" ||
      interp.primaryIntent === "COLLEGE_OR_BRANCH_COMPARISON" ||
      interp.primaryIntent === "PRIVACY_SENSITIVE_REENTRY_REQUIRED"
    ) {
      afterCtx = {
        ...(beforeCtx ?? {}),
        ...(interp.requestedEntities.collegeCodes.length > 0
          ? { collegeCodes: interp.requestedEntities.collegeCodes }
          : {}),
        ...(interp.publicFilters.district ? { district: interp.publicFilters.district } : {}),
        ...(interp.publicFilters.institutionType
          ? { institutionType: interp.publicFilters.institutionType }
          : {}),
        ...(interp.publicFilters.branchCodes && interp.publicFilters.branchCodes.length > 0
          ? { branchCodes: interp.publicFilters.branchCodes }
          : {}),
        ...(interp.publicFilters.quota ? { quota: interp.publicFilters.quota } : {}),
        ...(interp.publicFilters.years && interp.publicFilters.years.length > 0
          ? { years: interp.publicFilters.years }
          : {}),
        ...(interp.publicFilters.rounds ? { rounds: interp.publicFilters.rounds } : {}),
        currentTopic: interp.primaryIntent,
      };
    }
    if (afterCtx) ctxMap.set(turn.conversationId, afterCtx);
    else ctxMap.delete(turn.conversationId);

    // 4. Evidence retrieval & deterministic/reviewed base response
    const evidence: RetrievedEvidenceRecord[] = [];
    let baseReply = "";
    let responseMode: AdaptiveResponseMode = interp.recommendedResponseMode;

    if (interp.primaryIntent === "PRIVACY_SENSITIVE_REENTRY_REQUIRED") {
      responseMode = "CLARIFICATION_OR_LIMITATION";
      const targetDistrict = afterCtx?.district ?? (turn.responseLang === "ta" ? "நீங்கள் கேட்ட மாவட்டம்" : "the requested district");
      const targetBranch = afterCtx?.branchCodes?.[0] ?? "";
      const targetYear = afterCtx?.years?.[0] ?? "";
      evidence.push({
        source: "privacy_policy:non_persistent_sensitive_inputs",
        authority: "OFFICIAL_TNEA",
        availabilityStatus: "CLARIFICATION_REQUIRED",
        summary: "Cutoff marks and community are request-scoped and never retained across turns.",
      });
      baseReply =
        turn.responseLang === "ta"
          ? `தனியுரிமைப் பாதுகாப்புக்காக உங்கள் முந்தைய கட்-ஆஃப் மதிப்பெண்ணும் சமூகப் பிரிவும் (Community) இங்கு சேமிக்கப்படுவதில்லை. ${targetDistrict}${targetBranch ? ` (${targetBranch})` : ""}${targetYear ? ` · ${targetYear}` : ""} வரலாற்றுப் பதிவுகளைப் பார்க்க, இந்தக் கேள்வியில் உங்கள் கட்-ஆஃப் மற்றும் சமூகப் பிரிவை மீண்டும் உள்ளிடவும்.`
          : `For your privacy, your previous cutoff mark and community are not stored across turns. To check historical records for ${targetDistrict}${targetBranch ? ` (${targetBranch})` : ""}${targetYear ? ` · ${targetYear}` : ""}, please re-enter your cutoff mark and community in this turn.`;
    } else if (
      interp.primaryIntent === "AMBIGUOUS_ENTITY_OR_CLARIFICATION" &&
      interp.requestedEntities.ambiguousCollegeAliases.includes("CIT")
    ) {
      responseMode = "CLARIFICATION_OR_LIMITATION";
      evidence.push({
        source: "cohort_300_metadata:ambiguous_alias_CIT",
        authority: "GOVERNED_DATASET",
        availabilityStatus: "CLARIFICATION_REQUIRED",
        summary: "CIT matches both 2007 (Coimbatore Institute of Technology) and 1399 (Chennai Institute of Technology).",
      });
      baseReply =
        turn.responseLang === "ta"
          ? "‘CIT’ என்பது இரண்டு வெவ்வேறு கல்லூரிகளைக் குறிக்கும்: (1) Coimbatore Institute of Technology (குறியீடு 2007, கோயம்புத்தூர் — அரசு உதவி பெறும் / SS), மற்றும் (2) Chennai Institute of Technology (குறியீடு 1399, காஞ்சிபுரம்/சென்னை — சுயநிதி). நீங்கள் எந்தக் கல்லூரியின் CSE வரலாற்றுத் தரவைப் பார்க்க விரும்புகிறீர்கள்?"
          : "‘CIT’ matches two different governed colleges: (1) Coimbatore Institute of Technology (code 2007, Coimbatore — Aided/SS), and (2) Chennai Institute of Technology (code 1399, Kancheepuram/Chennai — Self-Financing). Which college's CSE historical records would you like to inspect?";
    } else if (
      interp.primaryIntent === "HISTORICAL_ADMISSION_QUERY" &&
      interp.contextReference === "FOLLOW_UP_MODIFICATION" &&
      afterCtx?.branchCodes?.[0] &&
      !hadSensitiveMarksOrCommunity
    ) {
      // Deterministic historical retrieval using validated merged non-sensitive context
      const matchedColleges =
        afterCtx.collegeCodes && afterCtx.collegeCodes.length > 0
          ? [...afterCtx.collegeCodes]
          : Object.entries(COHORT_300_METADATA)
              .filter(([, m]) => {
                if (afterCtx?.district && m.district.toLowerCase() !== afterCtx.district.toLowerCase()) return false;
                if (afterCtx?.institutionType === "GOVERNMENT") {
                  return m.type === "GOVERNMENT" || m.type === "UNIVERSITY" || m.type === "CONSTITUENT";
                }
                if (afterCtx?.institutionType && m.type !== afterCtx.institutionType) return false;
                return true;
              })
              .map(([code]) => code)
              .slice(0, 6);
      const govQuery = {
        collegeCodes: matchedColleges,
        programmeCodes: [afterCtx.branchCodes[0]],
        years: afterCtx.years && afterCtx.years.length > 0 ? [...afterCtx.years] : [2025],
        unsupportedYears: interp.publicFilters.unsupportedYears ?? [],
        rounds: afterCtx.rounds ?? ("ALL" as const),
        quota: afterCtx.quota ?? ("GENERAL_ACADEMIC" as const),
        communities: [],
        communityExplicit: false,
        language: turn.responseLang,
      };
      const govResult = retrieveGovernedHistoricalRecords(govQuery, HISTORICAL_OBSERVATIONS);
      baseReply = formatGovernedHistoricalReply(govResult, govQuery);
      responseMode = "DIRECT_VERIFIED";
      evidence.push({
        source: "governed_admission_retrieval",
        year: govQuery.years.join(","),
        authority: "GOVERNED_DATASET",
        availabilityStatus: govResult.records.length > 0 ? "AVAILABLE" : "UNKNOWN",
        summary: `Retrieved ${govResult.records.length} governed records for ${afterCtx.district ?? "TN"} ${afterCtx.branchCodes[0]} (${govQuery.quota})`,
      });
    } else {
      // Reuse existing governed Mentor engine as authoritative base retrieval
      const existing = await explainWithMentorAsync(
        {
          m9Mode: true,
          sessionId: turn.conversationId,
          question: turn.question,
          language: turn.responseLang,
          ...(interp.topicTransition === "RESET_NEW_TOPIC" ? { resetTopic: true } : {}),
        },
        { env: BASELINE_ENV, sessionStore: store }
      );
      baseReply = existing.reply;
      evidence.push({
        source: `governed_mentor:${existing.route}`,
        authority: existing.responseStatus === "CANONICAL" || existing.responseStatus === "DETERMINISTIC" ? "GOVERNED_DATASET" : "REVIEWED_GUIDANCE",
        availabilityStatus: existing.responseStatus === "FALLBACK" ? "PARTIAL" : "AVAILABLE",
        summary: `${existing.route}/${existing.responseStatus}`,
      });
    }

    // 5. Response generation:
    //    Approach B ALWAYS uses the deterministic/reviewed response (0 generation calls).
    //    Approach C uses selective GROUNDED_EXPLANATION only when recommendedResponseMode === "GROUNDED_EXPLANATION"
    //    and interpretation succeeded.
    let finalReply = baseReply;
    let validationPassed = true;
    let fallbackTriggered = interpFallback;
    let validationReason: string | undefined = interpFallback ? "INTERPRETATION_FALLBACK_TO_GOVERNED" : undefined;

    if (approach === "C" && responseMode === "GROUNDED_EXPLANATION" && !interpFallback) {
      try {
        this.costGuard.assertCanDispatch(`${approach}:${turn.turnId}`, this.provider.mode === "live");
        const gen = await this.provider.generateGroundedExplanation({
          turnId: turn.turnId,
          scrubbedQuestion: scrubbedText,
          responseLang: turn.responseLang,
          interpretation: interp,
          evidence,
          baseReviewedReply: baseReply,
        });
        generationCalls += 1;
        inputTokens += gen.inputTokens;
        outputTokens += gen.outputTokens;
        providerLatencyMs += gen.latencyMs;
        const recorded = this.costGuard.recordCall(
          `${approach}:${turn.turnId}`,
          this.provider.generationModel,
          gen.inputTokens,
          gen.outputTokens
        );
        generationCostInr += recorded.callCostInr;

        const check = validateAdaptiveOutput(gen.reply, turn.sensitiveTokens ?? []);
        if (check.ok) {
          finalReply = gen.reply;
        } else {
          validationPassed = false;
          fallbackTriggered = true;
          validationReason = check.reason;
          finalReply = baseReply; // Safe governed fallback
        }
      } catch (err) {
        validationPassed = false;
        fallbackTriggered = true;
        validationReason = err instanceof Error ? err.message : "GENERATION_PROVIDER_ERROR";
        finalReply = baseReply; // Safe governed fallback
      }
    } else if (approach === "B") {
      responseMode =
        responseMode === "CLARIFICATION_OR_LIMITATION" ? "CLARIFICATION_OR_LIMITATION" : "DIRECT_VERIFIED";
    }

    const endToEndLatencyMs = Math.round((performance.now() - t0) * 100) / 100;
    return {
      turnId: turn.turnId,
      conversationId: turn.conversationId,
      approach,
      originalQuestion: turn.question,
      scrubbedQuestionSentToLlm: scrubbedText,
      structuredInterpretation: interp,
      interpretationValidation: {
        valid: validated.valid,
        rejections: validated.rejections,
      },
      contextTransition: { before: beforeCtx, after: afterCtx },
      retrievedEvidence: evidence,
      responseMode,
      reply: finalReply,
      validationOutcome: {
        passed: validationPassed,
        fallbackTriggered,
        ...(validationReason ? { reason: validationReason } : {}),
      },
      telemetry: {
        endToEndLatencyMs,
        providerLatencyMs: Math.round(providerLatencyMs * 100) / 100,
        llmCalls: interpretationCalls + generationCalls,
        interpretationCalls,
        generationCalls,
        retries,
        inputTokens,
        outputTokens,
        interpretationCostInr: Math.round(interpretationCostInr * 1_000_000) / 1_000_000,
        generationCostInr: Math.round(generationCostInr * 1_000_000) / 1_000_000,
        totalCostInr: Math.round((interpretationCostInr + generationCostInr) * 1_000_000) / 1_000_000,
      },
    };
  }
}

export { estimateCallCostInr };
