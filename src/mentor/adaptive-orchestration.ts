import { COHORT_300_METADATA } from "../m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";

export const PRIMARY_INTERPRETATION_INTENTS = [
  "HISTORICAL_ADMISSION_QUERY",
  "MISSING_HISTORICAL_RECORD_EXPLANATION",
  "OFFICIAL_PROCEDURE_OR_ELIGIBILITY",
  "COLLEGE_OR_BRANCH_COMPARISON",
  "SCHOLARSHIP_OR_AFFORDABILITY",
  "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
  "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION",
  "LOW_CUTOFF_OR_ALTERNATIVE_PATHWAYS",
  "AMBIGUOUS_ENTITY_OR_CLARIFICATION",
  "PRIVACY_SENSITIVE_REENTRY_REQUIRED",
  "OUT_OF_SCOPE_OR_BLOCKED",
] as const;
export type PrimaryInterpretationIntent = (typeof PRIMARY_INTERPRETATION_INTENTS)[number];

export const REQUIRED_EVIDENCE_TYPES = [
  "OFFICIAL_TNEA_KNOWLEDGE",
  "GOVERNED_HISTORICAL_DATA",
  "INSTITUTIONAL_PROFILE",
  "BRANCH_CAREER_PROFILE",
  "AFFORDABILITY_SCHOLARSHIP",
  "PRACTICAL_COUNSELLING",
] as const;
export type RequiredEvidenceType = (typeof REQUIRED_EVIDENCE_TYPES)[number];

export const ADAPTIVE_RESPONSE_MODES = [
  "DIRECT_VERIFIED",
  "GROUNDED_EXPLANATION",
  "CLARIFICATION_OR_LIMITATION",
] as const;
export type AdaptiveResponseMode = (typeof ADAPTIVE_RESPONSE_MODES)[number];

export const RESPONSE_COMPLEXITIES = ["DIRECT", "MODERATE", "COMPLEX_TRADEOFF"] as const;
export type ResponseComplexity = (typeof RESPONSE_COMPLEXITIES)[number];
export const CONTEXT_REFERENCES = ["NONE", "FOLLOW_UP_MODIFICATION", "FOLLOW_UP_SENSITIVE_REENTRY"] as const;
export type ContextReference = (typeof CONTEXT_REFERENCES)[number];
export const TOPIC_TRANSITIONS = ["CONTINUE", "RESET_NEW_TOPIC"] as const;
export type TopicTransition = (typeof TOPIC_TRANSITIONS)[number];
export const INSTITUTION_TYPES = ["GOVERNMENT", "UNIVERSITY", "CONSTITUENT", "AIDED", "SFC"] as const;
export type GovernedInstitutionType = (typeof INSTITUTION_TYPES)[number];
export const ADMISSION_ROUNDS = ["ROUND_1", "ROUND_2", "ROUND_3"] as const;
export type AdmissionRound = (typeof ADMISSION_ROUNDS)[number];
export const ADMISSION_QUOTAS = ["GENERAL_ACADEMIC", "GOVT_SCHOOL_7_5"] as const;
export type AdmissionQuota = (typeof ADMISSION_QUOTAS)[number];

export interface PublicAdmissionFilters {
  readonly district?: string;
  readonly institutionType?: GovernedInstitutionType;
  readonly branchCodes?: readonly string[];
  readonly quota?: AdmissionQuota;
  readonly years?: readonly number[];
  readonly unsupportedYears?: readonly number[];
  readonly rounds?: readonly AdmissionRound[] | "ALL";
}

export interface StudentRequestInterpretation {
  readonly primaryIntent: PrimaryInterpretationIntent;
  readonly secondaryIntents: readonly PrimaryInterpretationIntent[];
  readonly requestedEntities: {
    readonly collegeCodes: readonly string[];
    readonly ambiguousCollegeAliases: readonly string[];
    readonly branchCodes: readonly string[];
  };
  readonly publicFilters: PublicAdmissionFilters;
  readonly contextReference: ContextReference;
  readonly topicTransition: TopicTransition;
  readonly clarificationRequirement: {
    readonly needed: boolean;
    readonly reason?: string;
  };
  readonly requiredEvidenceTypes: readonly RequiredEvidenceType[];
  readonly responseComplexity: ResponseComplexity;
  readonly recommendedResponseMode: AdaptiveResponseMode;
}

export interface ValidatedInterpretationResult {
  readonly valid: boolean;
  readonly sanitized: StudentRequestInterpretation;
  readonly rejections: readonly string[];
}

export interface AdaptiveInterpreterInput {
  readonly scrubbedQuestion: string;
  readonly language: "ta" | "en";
  readonly priorPublicContext: {
    readonly district?: string;
    readonly branch?: string;
    readonly institutionType?: string;
    readonly quota?: string;
    readonly years?: readonly number[];
  } | null;
  readonly hadSensitiveInput: boolean;
}

export interface AdaptiveInterpreterResponse {
  readonly rawJson: unknown;
  readonly model: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly latencyMs: number;
}

export interface AdaptiveInterpreterProvider {
  readonly name: string;
  readonly model: string;
  interpret(input: AdaptiveInterpreterInput): Promise<AdaptiveInterpreterResponse>;
}

export interface AdaptiveModelPricing {
  readonly inputUsdPer1M: number;
  readonly outputUsdPer1M: number;
}

export const ADAPTIVE_MODEL_PRICING: Readonly<Record<string, AdaptiveModelPricing>> = {
  "gemini-3.5-flash-lite": { inputUsdPer1M: 0.30, outputUsdPer1M: 2.50 },
  "gemini-3.1-flash-lite": { inputUsdPer1M: 0.25, outputUsdPer1M: 1.50 },
  "gemini-2.5-flash": { inputUsdPer1M: 0.30, outputUsdPer1M: 2.50 },
  "gemini-2.5-flash-lite": { inputUsdPer1M: 0.10, outputUsdPer1M: 0.40 },
};

export const ADAPTIVE_USD_TO_INR = 86;

export function estimateAdaptiveCostInr(
  model: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = ADAPTIVE_MODEL_PRICING[model] ?? ADAPTIVE_MODEL_PRICING["gemini-3.5-flash-lite"];
  const usd =
    (Math.max(0, inputTokens) / 1_000_000) * pricing.inputUsdPer1M +
    (Math.max(0, outputTokens) / 1_000_000) * pricing.outputUsdPer1M;
  return Math.round(usd * ADAPTIVE_USD_TO_INR * 1_000_000) / 1_000_000;
}

export interface AdaptiveResourceGuardConfig {
  readonly maxTotalAttempts: number;
  readonly maxAttemptsPerTurn: number;
  readonly maxTotalTokens: number;
  readonly maxBudgetInr: number;
}

export const DEFAULT_ADAPTIVE_RESOURCE_CONFIG: AdaptiveResourceGuardConfig = {
  maxTotalAttempts: 100,
  maxAttemptsPerTurn: 2,
  maxTotalTokens: 250_000,
  maxBudgetInr: 100,
};

export class AdaptiveResourceLimitError extends Error {
  public readonly code: "ATTEMPT_CAP" | "TURN_ATTEMPT_CAP" | "TOKEN_BUDGET_CAP" | "INR_BUDGET_CAP";
  constructor(
    code: "ATTEMPT_CAP" | "TURN_ATTEMPT_CAP" | "TOKEN_BUDGET_CAP" | "INR_BUDGET_CAP",
    message: string
  ) {
    super(message);
    this.name = "AdaptiveResourceLimitError";
    this.code = code;
  }
}

export interface AdaptiveResourceSnapshot {
  readonly totalAttempts: number;
  readonly succeededCalls: number;
  readonly failedAttempts: number;
  readonly retryAttempts: number;
  readonly totalInputTokens: number;
  readonly totalOutputTokens: number;
  readonly estimatedCostInr: number;
  readonly config: AdaptiveResourceGuardConfig;
}

/**
 * Pre-dispatch projected budget and attempt controller (addresses E03 findings):
 * - Enforces projected attempt, token, and INR ceilings BEFORE every provider dispatch.
 * - Accounts for ALL attempts: successful calls, failed attempts, and retries.
 */
export class AdaptiveResourceGuard {
  public readonly config: AdaptiveResourceGuardConfig;
  private totalAttempts = 0;
  private succeededCalls = 0;
  private failedAttempts = 0;
  private retryAttempts = 0;
  private totalInputTokens = 0;
  private totalOutputTokens = 0;
  private estimatedCostInr = 0;
  private turnAttempts = new Map<string, number>();

  constructor(config: Partial<AdaptiveResourceGuardConfig> = {}) {
    this.config = { ...DEFAULT_ADAPTIVE_RESOURCE_CONFIG, ...config };
  }

  public reserveBeforeDispatch(params: {
    readonly turnKey: string;
    readonly model: string;
    readonly projectedInputTokens: number;
    readonly projectedOutputTokens: number;
    readonly isRetry?: boolean;
  }): void {
    const turnCount = this.turnAttempts.get(params.turnKey) ?? 0;
    if (this.totalAttempts + 1 > this.config.maxTotalAttempts) {
      throw new AdaptiveResourceLimitError(
        "ATTEMPT_CAP",
        `Projected total provider attempts (${this.totalAttempts + 1}) exceeds limit (${this.config.maxTotalAttempts}).`
      );
    }
    if (turnCount + 1 > this.config.maxAttemptsPerTurn) {
      throw new AdaptiveResourceLimitError(
        "TURN_ATTEMPT_CAP",
        `Projected per-turn attempts (${turnCount + 1}) exceeds limit (${this.config.maxAttemptsPerTurn}) for ${params.turnKey}.`
      );
    }
    const projectedTokens =
      this.totalInputTokens +
      this.totalOutputTokens +
      Math.max(0, params.projectedInputTokens) +
      Math.max(0, params.projectedOutputTokens);
    if (projectedTokens > this.config.maxTotalTokens) {
      throw new AdaptiveResourceLimitError(
        "TOKEN_BUDGET_CAP",
        `Projected total tokens (${projectedTokens}) exceeds token budget (${this.config.maxTotalTokens}).`
      );
    }
    const projectedCallInr = estimateAdaptiveCostInr(
      params.model,
      params.projectedInputTokens,
      params.projectedOutputTokens
    );
    if (this.estimatedCostInr + projectedCallInr > this.config.maxBudgetInr) {
      throw new AdaptiveResourceLimitError(
        "INR_BUDGET_CAP",
        `Projected cost (₹${(this.estimatedCostInr + projectedCallInr).toFixed(4)}) exceeds budget (₹${this.config.maxBudgetInr}).`
      );
    }
    // Count the attempt immediately upon dispatch reservation so failed attempts are never dropped.
    this.totalAttempts += 1;
    this.turnAttempts.set(params.turnKey, turnCount + 1);
    if (params.isRetry) this.retryAttempts += 1;
  }

  public recordSuccess(model: string, actualInputTokens: number, actualOutputTokens: number): number {
    this.succeededCalls += 1;
    const inTok = Math.max(0, actualInputTokens);
    const outTok = Math.max(0, actualOutputTokens);
    this.totalInputTokens += inTok;
    this.totalOutputTokens += outTok;
    const cost = estimateAdaptiveCostInr(model, inTok, outTok);
    this.estimatedCostInr = Math.round((this.estimatedCostInr + cost) * 1_000_000) / 1_000_000;
    return cost;
  }

  public recordFailure(model: string, estimatedInputTokens = 0): void {
    this.failedAttempts += 1;
    if (estimatedInputTokens > 0) {
      this.totalInputTokens += estimatedInputTokens;
      const cost = estimateAdaptiveCostInr(model, estimatedInputTokens, 0);
      this.estimatedCostInr = Math.round((this.estimatedCostInr + cost) * 1_000_000) / 1_000_000;
    }
  }

  public snapshot(): AdaptiveResourceSnapshot {
    return {
      totalAttempts: this.totalAttempts,
      succeededCalls: this.succeededCalls,
      failedAttempts: this.failedAttempts,
      retryAttempts: this.retryAttempts,
      totalInputTokens: this.totalInputTokens,
      totalOutputTokens: this.totalOutputTokens,
      estimatedCostInr: Math.round(this.estimatedCostInr * 10_000) / 10_000,
      config: this.config,
    };
  }
}

const VALID_PRIMARY_INTENTS = new Set<PrimaryInterpretationIntent>(PRIMARY_INTERPRETATION_INTENTS);
const VALID_EVIDENCE_TYPES = new Set<RequiredEvidenceType>(REQUIRED_EVIDENCE_TYPES);
const VALID_INST_TYPES = new Set<string>(INSTITUTION_TYPES);
const VALID_ROUNDS = new Set<string>(ADMISSION_ROUNDS);
const GOVERNED_DISTRICTS = new Map<string, string>(
  Object.values(COHORT_300_METADATA)
    .map((m) => m.district.trim())
    .filter(Boolean)
    .map((d) => [d.toLowerCase(), d])
);
const ALLOWED_YEARS = new Set(HISTORICAL_OBSERVATIONS.getAvailableYears());

/**
 * Gemini's constrained-output schema is assembled from the exact enum authorities
 * consumed by validateAndSanitizeInterpretation, plus the StudentRequestInterpretation
 * object shape. Keep this as JSON Schema because publicFilters.rounds is a string-or-array
 * union and needs anyOf. The deterministic validator remains authoritative after parsing.
 */
export const STUDENT_REQUEST_INTERPRETATION_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "primaryIntent",
    "secondaryIntents",
    "requestedEntities",
    "publicFilters",
    "contextReference",
    "topicTransition",
    "clarificationRequirement",
    "requiredEvidenceTypes",
    "responseComplexity",
    "recommendedResponseMode",
  ],
  properties: {
    primaryIntent: { type: "string", enum: PRIMARY_INTERPRETATION_INTENTS },
    secondaryIntents: { type: "array", items: { type: "string", enum: PRIMARY_INTERPRETATION_INTENTS } },
    requestedEntities: {
      type: "object",
      additionalProperties: false,
      required: ["collegeCodes", "ambiguousCollegeAliases", "branchCodes"],
      properties: {
        collegeCodes: { type: "array", items: { type: "string" } },
        ambiguousCollegeAliases: { type: "array", items: { type: "string" } },
        branchCodes: { type: "array", items: { type: "string" } },
      },
    },
    publicFilters: {
      type: "object",
      additionalProperties: false,
      properties: {
        district: { type: "string", enum: [...new Set(GOVERNED_DISTRICTS.values())] },
        institutionType: { type: "string", enum: INSTITUTION_TYPES },
        branchCodes: { type: "array", items: { type: "string" } },
        quota: { type: "string", enum: ADMISSION_QUOTAS },
        years: { type: "array", items: { type: "integer" } },
        unsupportedYears: { type: "array", items: { type: "integer" } },
        rounds: {
          anyOf: [
            { type: "string", enum: ["ALL"] },
            { type: "array", items: { type: "string", enum: ADMISSION_ROUNDS } },
          ],
        },
      },
    },
    contextReference: { type: "string", enum: CONTEXT_REFERENCES },
    topicTransition: { type: "string", enum: TOPIC_TRANSITIONS },
    clarificationRequirement: {
      type: "object",
      additionalProperties: false,
      required: ["needed"],
      properties: {
        needed: { type: "boolean" },
        reason: { type: "string" },
      },
    },
    requiredEvidenceTypes: { type: "array", items: { type: "string", enum: REQUIRED_EVIDENCE_TYPES } },
    responseComplexity: { type: "string", enum: RESPONSE_COMPLEXITIES },
    recommendedResponseMode: { type: "string", enum: ADAPTIVE_RESPONSE_MODES },
  },
} as const;

/**
 * Strips sensitive marks, cutoff numbers, community tokens, phone numbers, and emails
 * BEFORE any question text is sent to an external LLM interpreter or generator.
 */
export function scrubSensitiveInputsForLlm(text: string): {
  readonly scrubbedText: string;
  readonly hadSensitiveMarksOrCommunity: boolean;
} {
  let out = text;
  let hadSensitive = false;
  const patterns: readonly [RegExp, string][] = [
    [
      /\b(?:cutoff|cut-off|mark|marks|கட்-?ஆஃப்|மதிப்பெண்)\s*(?:is|=|:|-)?\s*(?:1\d{2}|[789]\d)(?:\.\d{1,2})?\b/gi,
      "[REDACTED_CUTOFF]",
    ],
    [
      /\b(?:1\d{2}|[789]\d)(?:\.\d{1,2})?\s*(?:cutoff|cut-off|marks?|கட்-?ஆஃப்|மதிப்பெண்)\b/gi,
      "[REDACTED_CUTOFF]",
    ],
    [/\b(?:OC|BC|BCM|MBC|SC|SCA|ST)\b/g, "[REDACTED_COMMUNITY]"],
    [/\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, "[REDACTED_PHONE]"],
    [/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[REDACTED_EMAIL]"],
  ];
  for (const [re, repl] of patterns) {
    if (re.test(out)) {
      hadSensitive = true;
      out = out.replace(re, repl);
    }
  }
  return { scrubbedText: out, hadSensitiveMarksOrCommunity: hadSensitive };
}

/**
 * Detects when a student refers to a previously stated cutoff/marks/community without
 * supplying them in the current turn (e.g., "Adhe cutoff-ku 2024 Round 2 Trichy ECE check pannunga").
 * Because sensitive marks and community are never persisted across turns, the system must
 * ask the student to re-enter them rather than silently substituting stale context.
 */
export function detectSensitiveReentryReference(question: string): boolean {
  const hasExplicitCutoff = /\b(?:1\d{2}|[789]\d)(?:\.\d{1,2})?\b/.test(question);
  const hasExplicitCommunity = /\b(?:OC|BC|BCM|MBC|SC|SCA|ST)\b/.test(question);
  if (hasExplicitCutoff && hasExplicitCommunity) return false;
  return /\b(?:same\s+(?:cutoff|cut-off|mark|marks|score)|my\s+(?:earlier|previous)\s+(?:cutoff|cut-off|marks?)|adhe\s+(?:cutoff|cut-off|mark)|athe\s+(?:cutoff|cut-off|mark))\b|(?:அதே|முந்தைய)\s*(?:கட்-?ஆஃப்|மதிப்பெண்)/i.test(
    question
  );
}

export function buildFallbackInterpretation(reason: string): StudentRequestInterpretation {
  return {
    primaryIntent: "AMBIGUOUS_ENTITY_OR_CLARIFICATION",
    secondaryIntents: [],
    requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
    publicFilters: {},
    contextReference: "NONE",
    topicTransition: "CONTINUE",
    clarificationRequirement: { needed: true, reason },
    requiredEvidenceTypes: ["PRACTICAL_COUNSELLING"],
    responseComplexity: "DIRECT",
    recommendedResponseMode: "CLARIFICATION_OR_LIMITATION",
  };
}

/**
 * Deterministically validates any structured interpretation returned by an LLM interpreter.
 * Rejects unverified college codes, unknown districts, unsupported years, and sensitive fields.
 */
export function validateAndSanitizeInterpretation(raw: unknown): ValidatedInterpretationResult {
  const rejections: string[] = [];
  if (!raw || typeof raw !== "object") {
    return {
      valid: false,
      rejections: ["MALFORMED_INTERPRETATION_OBJECT"],
      sanitized: buildFallbackInterpretation("MALFORMED_INTERPRETATION_OBJECT"),
    };
  }
  const obj = raw as Record<string, unknown>;
  const rawJson = JSON.stringify(obj);
  if (/"(?:cutoff|community|marks|rank|phone|email)"\s*:/i.test(rawJson)) {
    rejections.push("SENSITIVE_FIELD_PROHIBITED_IN_INTERPRETATION");
  }

  const primaryIntent = VALID_PRIMARY_INTENTS.has(obj.primaryIntent as PrimaryInterpretationIntent)
    ? (obj.primaryIntent as PrimaryInterpretationIntent)
    : (() => {
        rejections.push(`INVALID_PRIMARY_INTENT:${String(obj.primaryIntent)}`);
        return "AMBIGUOUS_ENTITY_OR_CLARIFICATION" as const;
      })();

  const secondaryIntents = Array.isArray(obj.secondaryIntents)
    ? obj.secondaryIntents.filter((x): x is PrimaryInterpretationIntent =>
        VALID_PRIMARY_INTENTS.has(x as PrimaryInterpretationIntent)
      )
    : [];

  const reqEnt = (obj.requestedEntities && typeof obj.requestedEntities === "object"
    ? obj.requestedEntities
    : {}) as Record<string, unknown>;

  const collegeCodes: string[] = [];
  if (Array.isArray(reqEnt.collegeCodes)) {
    for (const c of reqEnt.collegeCodes) {
      const s = String(c).trim();
      if (COHORT_300_METADATA[s]) collegeCodes.push(s);
      else rejections.push(`UNVERIFIED_COLLEGE_CODE:${s}`);
    }
  }

  const ambiguousCollegeAliases = Array.isArray(reqEnt.ambiguousCollegeAliases)
    ? reqEnt.ambiguousCollegeAliases.map((x) => String(x).trim()).filter(Boolean)
    : [];

  const branchCodes = Array.isArray(reqEnt.branchCodes)
    ? [...new Set(reqEnt.branchCodes.map((x) => String(x).trim().toUpperCase()).filter((b) => /^[A-Z]{2,3}$/.test(b)))]
    : [];

  const pf = (obj.publicFilters && typeof obj.publicFilters === "object"
    ? obj.publicFilters
    : {}) as Record<string, unknown>;

  let district: string | undefined;
  if (typeof pf.district === "string" && pf.district.trim()) {
    const canon = GOVERNED_DISTRICTS.get(pf.district.trim().toLowerCase());
    if (canon) district = canon;
    else rejections.push(`UNKNOWN_DISTRICT:${pf.district}`);
  }

  let institutionType: PublicAdmissionFilters["institutionType"];
  if (typeof pf.institutionType === "string" && pf.institutionType.trim()) {
    const upper = pf.institutionType.trim().toUpperCase();
    if (VALID_INST_TYPES.has(upper)) {
      institutionType = upper as PublicAdmissionFilters["institutionType"];
    } else {
      rejections.push(`INVALID_INSTITUTION_TYPE:${pf.institutionType}`);
    }
  }

  const quota =
    pf.quota === "GOVT_SCHOOL_7_5" || pf.quota === "GENERAL_ACADEMIC" ? pf.quota : undefined;

  const years: number[] = [];
  const unsupportedYears: number[] = [];
  if (Array.isArray(pf.years)) {
    for (const y of pf.years) {
      const n = Number(y);
      if (Number.isInteger(n)) {
        if (ALLOWED_YEARS.has(n)) years.push(n);
        else unsupportedYears.push(n);
      }
    }
  }
  if (Array.isArray(pf.unsupportedYears)) {
    for (const y of pf.unsupportedYears) {
      const n = Number(y);
      if (Number.isInteger(n) && !ALLOWED_YEARS.has(n) && !unsupportedYears.includes(n)) {
        unsupportedYears.push(n);
      }
    }
  }

  let rounds: PublicAdmissionFilters["rounds"];
  if (pf.rounds === "ALL") {
    rounds = "ALL";
  } else if (Array.isArray(pf.rounds)) {
    const validR = pf.rounds.filter((r): r is "ROUND_1" | "ROUND_2" | "ROUND_3" =>
      VALID_ROUNDS.has(String(r))
    );
    if (validR.length > 0) rounds = validR;
  }

  const contextReference =
    obj.contextReference === "FOLLOW_UP_MODIFICATION" ||
    obj.contextReference === "FOLLOW_UP_SENSITIVE_REENTRY"
      ? obj.contextReference
      : "NONE";

  const topicTransition = obj.topicTransition === "RESET_NEW_TOPIC" ? "RESET_NEW_TOPIC" : "CONTINUE";

  const clarObj = (obj.clarificationRequirement && typeof obj.clarificationRequirement === "object"
    ? obj.clarificationRequirement
    : {}) as Record<string, unknown>;
  const clarificationRequirement = {
    needed: Boolean(clarObj.needed),
    ...(typeof clarObj.reason === "string" && clarObj.reason.trim() ? { reason: clarObj.reason.trim() } : {}),
  };

  const requiredEvidenceTypes = Array.isArray(obj.requiredEvidenceTypes)
    ? obj.requiredEvidenceTypes.filter((e): e is RequiredEvidenceType =>
        VALID_EVIDENCE_TYPES.has(e as RequiredEvidenceType)
      )
    : [];

  const responseComplexity: ResponseComplexity =
    obj.responseComplexity === "COMPLEX_TRADEOFF" || obj.responseComplexity === "MODERATE"
      ? obj.responseComplexity
      : "DIRECT";

  const recommendedResponseMode: AdaptiveResponseMode =
    obj.recommendedResponseMode === "GROUNDED_EXPLANATION" ||
    obj.recommendedResponseMode === "CLARIFICATION_OR_LIMITATION"
      ? obj.recommendedResponseMode
      : "DIRECT_VERIFIED";

  const sanitized: StudentRequestInterpretation = {
    primaryIntent,
    secondaryIntents,
    requestedEntities: { collegeCodes, ambiguousCollegeAliases, branchCodes },
    publicFilters: {
      ...(district ? { district } : {}),
      ...(institutionType ? { institutionType } : {}),
      ...(branchCodes.length > 0 ? { branchCodes } : {}),
      ...(quota ? { quota } : {}),
      ...(years.length > 0 ? { years } : {}),
      ...(unsupportedYears.length > 0 ? { unsupportedYears } : {}),
      ...(rounds ? { rounds } : {}),
    },
    contextReference,
    topicTransition,
    clarificationRequirement,
    requiredEvidenceTypes,
    responseComplexity,
    recommendedResponseMode,
  };

  const hasHardRejection = rejections.some(
    (r) =>
      r.startsWith("INVALID_PRIMARY_INTENT") ||
      r === "SENSITIVE_FIELD_PROHIBITED_IN_INTERPRETATION" ||
      r === "MALFORMED_INTERPRETATION_OBJECT"
  );

  return { valid: !hasHardRejection, sanitized, rejections };
}

/**
 * Production Gemini structured interpreter adapter using the owner-evaluated model
 * (`gemini-3.5-flash-lite` by default). Never invoked unless explicitly configured.
 */
export function createGeminiAdaptiveInterpreter(options: {
  readonly apiKey: string;
  readonly model?: string;
  readonly timeoutMs?: number;
  readonly fetchImpl?: typeof fetch;
}): AdaptiveInterpreterProvider {
  const model = options.model ?? "gemini-3.5-flash-lite";
  const timeoutMs = options.timeoutMs ?? 10_000;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;

  return {
    name: "gemini-adaptive-interpreter",
    model,
    async interpret(input: AdaptiveInterpreterInput): Promise<AdaptiveInterpreterResponse> {
      const t0 = performance.now();
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const sys = [
        "You are a bounded TNEA student-request interpreter. Return ONLY one JSON object matching the complete StudentRequestInterpretation schema; include every required field and use only its declared enum values.",
        "Never invent facts, eligibility decisions, or admission predictions. NEVER output cutoff, marks, rank, or community keys.",
        "Use empty arrays and an empty publicFilters object when the student did not state those values. Preserve only clearly expressed public search constraints; do not turn educational interests into admission filters.",
        "Use PRIVACY_SENSITIVE_REENTRY_REQUIRED when the student references a prior cutoff without supplying it in this turn.",
        "Use DIRECT_VERIFIED for factual/procedural/historical lookups; GROUNDED_EXPLANATION only for open-ended exploration or personal trade-offs; CLARIFICATION_OR_LIMITATION for missing records, ambiguity, or sensitive re-entry.",
      ].join("\n");
      const body = JSON.stringify({
        systemInstruction: { parts: [{ text: sys }] },
        contents: [{ role: "user", parts: [{ text: JSON.stringify(input) }] }],
        generationConfig: {
          temperature: 0.0,
          maxOutputTokens: 512,
          responseMimeType: "application/json",
          responseJsonSchema: STUDENT_REQUEST_INTERPRETATION_JSON_SCHEMA,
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
        throw new Error(`Gemini interpreter HTTP ${res.status} (${model})`);
      }
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
      };
      const rawText = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
      let parsed: unknown = rawText;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        // leave malformed so validateAndSanitizeInterpretation rejects cleanly
      }
      return {
        rawJson: parsed,
        model,
        inputTokens: data.usageMetadata?.promptTokenCount ?? 0,
        outputTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
        latencyMs: Math.round((performance.now() - t0) * 100) / 100,
      };
    },
  };
}
