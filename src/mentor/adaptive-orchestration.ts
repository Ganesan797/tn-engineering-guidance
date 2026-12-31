import { COHORT_300_METADATA } from "../m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";
import { EVIDENCE_HELD_CODES } from "../m4/branch-copy.ts";
import { normalizeBaseProgrammeName } from "./governed-admission-retrieval.ts";
import {
  detectM9EducationalBranchCodes,
  detectM9ExplicitCollegeCodes,
  detectM9ExplicitProgrammeCodes,
  detectM9NamedCollegeCodes,
  detectM9Stage3Handoff,
  extractM9TurnSignals,
  type M9TurnSignals,
} from "./m9-handoff.ts";
import { toNormalizedMentorText } from "./tamil-language-aliases.ts";
import type { MentorComparisonContext } from "./types.ts";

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
export type ActiveGuidanceTrack = "tnea" | "tn_awareness";
export type LearnerStage = "zero_knowledge" | "exploring" | "deciding";
export type ActivePublicTask = "historical_lookup" | "comparison" | "awareness" | "exploration";
export const CONTEXT_REFERENCES = ["NONE", "FOLLOW_UP_MODIFICATION", "FOLLOW_UP_SENSITIVE_REENTRY"] as const;
export type ContextReference = (typeof CONTEXT_REFERENCES)[number];
export const TOPIC_TRANSITIONS = ["CONTINUE", "RESET_NEW_TOPIC"] as const;
export type TopicTransition = (typeof TOPIC_TRANSITIONS)[number];
export const COMPARISON_CONTEXT_SCOPES = [
  "UNSPECIFIED",
  "ALL_ACTIVE_OPTIONS",
  "FIRST_ACTIVE_OPTION",
  "SECOND_ACTIVE_OPTION",
  "NAMED_ACTIVE_OPTIONS",
  "NEW_TASK",
] as const;
export type ComparisonContextScope = (typeof COMPARISON_CONTEXT_SCOPES)[number];
export const INSTITUTION_TYPES = ["GOVERNMENT", "UNIVERSITY", "CONSTITUENT", "AIDED", "SFC"] as const;
export type GovernedInstitutionType = (typeof INSTITUTION_TYPES)[number];
export const ADMISSION_ROUNDS = ["ROUND_1", "ROUND_2", "ROUND_3"] as const;
export type AdmissionRound = (typeof ADMISSION_ROUNDS)[number];
export const ADMISSION_QUOTAS = ["GENERAL_ACADEMIC", "GOVT_SCHOOL_7_5"] as const;
export type AdmissionQuota = (typeof ADMISSION_QUOTAS)[number];
/** Maximum distinct programme identities in one governed retrieval/comparison request. */
export const MAX_REQUESTED_PROGRAMMES = 4;

export interface PublicAdmissionFilters {
  readonly district?: string;
  readonly districts?: readonly string[];
  readonly institutionType?: GovernedInstitutionType;
  readonly institutionTypes?: readonly GovernedInstitutionType[];
  readonly branchCodes?: readonly string[];
  readonly quota?: AdmissionQuota;
  readonly years?: readonly number[];
  readonly unsupportedYears?: readonly number[];
  readonly rounds?: readonly AdmissionRound[] | "ALL";
}

export interface StudentRequestInterpretation {
  readonly activeTrack: ActiveGuidanceTrack;
  readonly learnerStage: LearnerStage;
  readonly primaryIntent: PrimaryInterpretationIntent;
  readonly secondaryIntents: readonly PrimaryInterpretationIntent[];
  readonly requestedEntities: {
    readonly collegeCodes: readonly string[];
    readonly ambiguousCollegeAliases: readonly string[];
    readonly branchCodes: readonly string[];
    /** Count of additional valid current-turn programmes omitted by the per-request bound. */
    readonly branchLimitExceeded?: number;
  };
  readonly publicFilters: PublicAdmissionFilters;
  readonly contextReference: ContextReference;
  /** Scope of a contextual comparison change; omitted by older/injected interpreters means clarify safely. */
  readonly comparisonContextScope?: ComparisonContextScope;
  readonly topicTransition: TopicTransition;
  readonly clarificationRequirement: {
    readonly needed: boolean;
    readonly reason?: string;
  };
  readonly requiredEvidenceTypes: readonly RequiredEvidenceType[];
  readonly responseComplexity: ResponseComplexity;
  readonly recommendedResponseMode: AdaptiveResponseMode;
}

export interface PriorPublicContext {
  readonly activeTrack?: ActiveGuidanceTrack;
  readonly subjectEligibilityContext?: "BIO_NO_MATH" | "MATHS_SCIENCE" | "COMMERCE_ARTS" | "DIPLOMA_ITI";
  readonly activeTask?: string;
  readonly isDistrictDiscoveryScope?: boolean;
  readonly activeEntities?: readonly string[];
  readonly comparisonEntities?: readonly string[];
  readonly comparisonBranches?: readonly string[];
  readonly district?: string;
  readonly districts?: readonly string[];
  readonly branch?: string;
  readonly branchCodes?: readonly string[];
  readonly institutionType?: string;
  readonly institutionTypes?: readonly string[];
  readonly quota?: string;
  readonly years?: readonly number[];
  readonly rounds?: readonly AdmissionRound[] | "ALL";
}

export interface ValidatedInterpretationResult {
  readonly valid: boolean;
  readonly sanitized: StudentRequestInterpretation;
  readonly rejections: readonly string[];
}

export interface AdaptiveInterpreterInput {
  readonly scrubbedQuestion: string;
  readonly language: "ta" | "en";
  readonly priorPublicContext: PriorPublicContext | null;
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
  maxAttemptsPerTurn: 3,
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
const GOVERNED_PROGRAMME_CODES = new Set(
  HISTORICAL_OBSERVATIONS.getAllGovernedOfferings().map((offering) => offering.programmeCode.toUpperCase())
);
const VALID_ACTIVE_TASKS = new Set<ActivePublicTask>(["historical_lookup", "comparison", "awareness", "exploration"]);
const SENSITIVE_PUBLIC_ENTITY_TOKENS = new Set(["OC", "BC", "BCM", "MBC", "SC", "SCA", "ST"]);

export function inferActiveGuidanceTrack(question: string, prior?: ActiveGuidanceTrack): ActiveGuidanceTrack {
  const q = question.toLowerCase();
  const explicitNoEngineering =
    /\b(?:without\s+(?:engineering|tnea)|engineering\s+illama|non[- ]engineering|b\.?\s*sc\.?\s+agri|allied\s+health|paramedical|tndalu|tngasa|tnpoly|skilltraining|\biti\b|5[- ]?year\s+law|ll\.?\s*b)\b|பொறியியல்\s*(?:இல்லாமல்|வேண்டாம்)|துணை\s*மருத்துவ|சட்டப்\s*படிப்/i.test(
      q
    );
  const namedEngineeringBranch = detectM9EducationalBranchCodes(question).length > 0;
  if (
    (/\b(?:tnea|cut[- ]?off|allotment|counselling|counseling|college\s+code|choice\s+order)\b|கட்-?ஆஃப்|ஒதுக்கீடு|கலந்தாய்வு/i.test(q) &&
      !explicitNoEngineering) ||
    namedEngineeringBranch ||
    (/\bengineering\b|பொறியியல்/i.test(q) && !explicitNoEngineering)
  ) return "tnea";
  if (
    /\b(?:12th|class\s*12|hsc|bio[- ]?maths?|commerce|arts|after\s+school|what\s+can\s+i\s+study|what\s+should\s+i\s+study|engineering\s+illama|without\s+engineering|other\s+options|polytechnic|diploma|\biti\b|allied\s+health|paramedical|tndalu|tngasa|tnau|tnmedicalselection|law|ca\/cma\/cs)\b|12(?:ம்|ஆம்)?\s*வகுப்பு|வணிகவியல்|என்ன\s*படிக்கலாம்|துணை\s*மருத்துவ|வேளாண்மை|பாலிடெக்னிக்|சட்டம்/i.test(
      q
    )
  ) return "tn_awareness";
  return prior ?? "tnea";
}

export function inferLearnerStage(question: string, activeTrack: ActiveGuidanceTrack): LearnerStage {
  const q = question.toLowerCase();
  if (/\b(?:where\s+(?:do|should)\s+i\s+start|don.t\s+know\s+(?:where|anything)|what\s+can\s+i\s+study|what\s+should\s+i\s+study|not\s+sure\s+what\s+to\s+study|what\s+are\s+my\s+options|what\s+options\s+are\s+there|without\s+(?:any\s+)?marks|no\s+marks|enna\s+padikkalam|enna\s+padikkanum|enna\s+(?:good\s+)?options?\s+irukku|where\s+should\s+i\s+begin)\b|எங்கிருந்து\s*(?:தொடங்க|ஆரம்பிக்க)|ஒன்றும்\s*தெரியாது|மதிப்பெண்(?:ணும்)?\s*(?:இல்லாமல்|இல்லாம)|என்ன\s*படிக்கலாம்|என்ன\s*படிக்கணும்|என்ன\s*(?:பாதைகள்|வாய்ப்புகள்)/i.test(q)) return "zero_knowledge";
  if (
    /\b(?:cut[- ]?off|rank|allotment|choice\s+order|shortlist|choice\s+planner|counselling|counseling|college\s+code|historical\s+records?|budget|tuition|compare.*before\s+applying|4[- ]year\s+cost)\b|கட்-?ஆஃப்|தரவரிசை|ஒதுக்கீடு|கலந்தாய்வு|விருப்பப்?\s*பட்டியல்/i.test(q) &&
    (activeTrack === "tnea" || /\b(?:shortlist|budget|tuition|before\s+applying|checklist)\b|சரிபார்க்க\s*வேண்டிய/i.test(q))
  ) return "deciding";
  return "exploring";
}

/** Whitelists public context fields; private/student values are never copied through. */
export function sanitizePriorPublicContext(raw: unknown): PriorPublicContext | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const input = raw as Record<string, unknown>;
  const activeTrack: ActiveGuidanceTrack | undefined = input.activeTrack === "tn_awareness" ? "tn_awareness" : input.activeTrack === "tnea" ? "tnea" : undefined;
  const safeContext: {
    activeTrack?: ActiveGuidanceTrack;
    subjectEligibilityContext?: "BIO_NO_MATH" | "MATHS_SCIENCE" | "COMMERCE_ARTS" | "DIPLOMA_ITI";
    activeTask?: string;
    isDistrictDiscoveryScope?: boolean;
    activeEntities?: string[];
    comparisonEntities?: string[];
    comparisonBranches?: string[];
    district?: string;
    districts?: string[];
    branch?: string;
    branchCodes?: string[];
    institutionType?: string;
    institutionTypes?: string[];
    quota?: string;
    years?: number[];
    rounds?: AdmissionRound[] | "ALL";
  } = {};
  if (activeTrack) safeContext.activeTrack = activeTrack;
  if (
    input.subjectEligibilityContext === "BIO_NO_MATH" ||
    input.subjectEligibilityContext === "MATHS_SCIENCE" ||
    input.subjectEligibilityContext === "COMMERCE_ARTS" ||
    input.subjectEligibilityContext === "DIPLOMA_ITI"
  ) {
    safeContext.subjectEligibilityContext = input.subjectEligibilityContext;
  }
  if (typeof input.activeTask === "string" && VALID_ACTIVE_TASKS.has(input.activeTask as ActivePublicTask)) safeContext.activeTask = input.activeTask;
  if (input.isDistrictDiscoveryScope === true) safeContext.isDistrictDiscoveryScope = true;
  const sanitizeEntities = (value: unknown): string[] | undefined => {
    if (!Array.isArray(value)) return undefined;
    const entries = [...new Set(value.filter((entry): entry is string => typeof entry === "string").map((entry) => entry.trim().toUpperCase()))]
      .filter((entry) => !SENSITIVE_PUBLIC_ENTITY_TOKENS.has(entry))
      .filter((entry) => COHORT_300_METADATA[entry] !== undefined || (activeTrack === "tn_awareness" && /^[A-Z][A-Z0-9_-]{1,31}$/.test(entry)));
    return entries.length > 0 ? entries : undefined;
  };
  const activeEntities = sanitizeEntities(input.activeEntities);
  const comparisonEntities = sanitizeEntities(input.comparisonEntities);
  if (activeEntities) safeContext.activeEntities = activeEntities;
  if (comparisonEntities) safeContext.comparisonEntities = comparisonEntities;
  if (Array.isArray(input.comparisonBranches)) {
    const comparisonBranches = [
      ...new Set(
        input.comparisonBranches
          .filter((b): b is string => typeof b === "string")
          .map((b) => b.trim().toUpperCase())
          .filter((b) => GOVERNED_PROGRAMME_CODES.has(b) && !SENSITIVE_PUBLIC_ENTITY_TOKENS.has(b))
      ),
    ];
    if (comparisonBranches.length > 0) safeContext.comparisonBranches = comparisonBranches;
  }
  if (typeof input.district === "string") {
    const canonical = GOVERNED_DISTRICTS.get(input.district.trim().toLowerCase());
    if (canonical) safeContext.district = canonical;
  }
  if (Array.isArray(input.districts)) {
    const districts = [...new Set(input.districts.filter((d): d is string => typeof d === "string").map((d) => GOVERNED_DISTRICTS.get(d.trim().toLowerCase())).filter((d): d is string => Boolean(d)))];
    if (districts.length > 0) safeContext.districts = districts;
  }
  if (typeof input.branch === "string" && /^[A-Z]{2,3}$/i.test(input.branch.trim()) && !SENSITIVE_PUBLIC_ENTITY_TOKENS.has(input.branch.trim().toUpperCase())) safeContext.branch = input.branch.trim().toUpperCase();
  if (Array.isArray(input.branchCodes)) {
    const branchCodes = [...new Set(
      input.branchCodes
        .filter((code): code is string => typeof code === "string")
        .map((code) => code.trim().toUpperCase())
        .filter((code) => GOVERNED_PROGRAMME_CODES.has(code) && !SENSITIVE_PUBLIC_ENTITY_TOKENS.has(code))
    )];
    if (branchCodes.length > 0) safeContext.branchCodes = branchCodes;
  }
  if (typeof input.institutionType === "string" && VALID_INST_TYPES.has(input.institutionType.trim().toUpperCase())) safeContext.institutionType = input.institutionType.trim().toUpperCase();
  if (Array.isArray(input.institutionTypes)) {
    const instTypes = [...new Set(input.institutionTypes.filter((t): t is string => typeof t === "string").map((t) => t.trim().toUpperCase()).filter((t) => VALID_INST_TYPES.has(t)))];
    if (instTypes.length > 0) safeContext.institutionTypes = instTypes;
  }
  if (input.quota === "GENERAL_ACADEMIC" || input.quota === "GOVT_SCHOOL_7_5") safeContext.quota = input.quota;
  if (Array.isArray(input.years)) {
    const years = [...new Set(input.years.filter((year): year is number => typeof year === "number" && Number.isInteger(year) && ALLOWED_YEARS.has(year)))];
    if (years.length > 0) safeContext.years = years;
  }
  if (input.rounds === "ALL") safeContext.rounds = "ALL";
  else if (Array.isArray(input.rounds)) {
    const rounds = [...new Set(input.rounds.filter((round): round is AdmissionRound => typeof round === "string" && VALID_ROUNDS.has(round)))];
    if (rounds.length > 0) safeContext.rounds = rounds;
  }
  return Object.keys(safeContext).length > 0 ? safeContext : null;
}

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
    "activeTrack",
    "learnerStage",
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
    activeTrack: { type: "string", enum: ["tnea", "tn_awareness"] },
    learnerStage: { type: "string", enum: ["zero_knowledge", "exploring", "deciding"] },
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
        districts: { type: "array", items: { type: "string", enum: [...new Set(GOVERNED_DISTRICTS.values())] } },
        institutionType: { type: "string", enum: INSTITUTION_TYPES },
        institutionTypes: { type: "array", items: { type: "string", enum: INSTITUTION_TYPES } },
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
    comparisonContextScope: { type: "string", enum: COMPARISON_CONTEXT_SCOPES },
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
      /\b(?:cutoff|cut-off|mark|marks|score|கட்-?ஆஃப்|மதிப்பெண்)\s*(?:(?:is|might\s+be|may\s+be|around|about|near|roughly|approx(?:imately)?|=|:|-)\s*)*(?:200(?:\.0{1,2})?|1\d{2}(?:\.\d{1,2})?|[789]\d(?:\.\d{1,2})?)\b/gi,
      "[REDACTED_CUTOFF]",
    ],
    [
      /\b(?:200(?:\.0{1,2})?|1\d{2}(?:\.\d{1,2})?|[789]\d(?:\.\d{1,2})?)\s*(?:cutoff|cut-off|marks?|score|கட்-?ஆஃப்|மதிப்பெண்)\b/gi,
      "[REDACTED_CUTOFF]",
    ],
    [
      /\b(?:200(?:\.0{1,2})?|1\d{2}(?:\.\d{1,2})?|[789]\d(?:\.\d{1,2})?)\b(?=\s*(?:OC|BC|BCM|MBC|SC|SCA|ST)\b)/g,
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
    activeTrack: "tnea",
    learnerStage: "exploring",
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
export function validateAndSanitizeInterpretation(raw: unknown, question = ""): ValidatedInterpretationResult {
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

  const ambiguousCollegeAliases = Array.isArray(reqEnt.ambiguousCollegeAliases)
    ? reqEnt.ambiguousCollegeAliases.map((x) => String(x).trim()).filter(Boolean)
    : [];

  const turnGovernedColleges = [...new Set([
    ...detectM9ExplicitCollegeCodes(question),
    ...detectM9NamedCollegeCodes(question),
  ])].filter((code) => Boolean(COHORT_300_METADATA[code]));

  const collegeCodes: string[] = [];
  if (Array.isArray(reqEnt.collegeCodes)) {
    for (const c of reqEnt.collegeCodes) {
      const rawIdentity = String(c).trim();
      const canonical = rawIdentity.toUpperCase();
      const numericNormalized = /^\d{1,4}$/.test(canonical) ? String(parseInt(canonical, 10)) : canonical;
      if (COHORT_300_METADATA[canonical] || COHORT_300_METADATA[numericNormalized]) {
        collegeCodes.push(COHORT_300_METADATA[canonical] ? canonical : numericNormalized);
        continue;
      }
      const matches = [...new Set([
        ...detectM9ExplicitCollegeCodes(rawIdentity),
        ...detectM9NamedCollegeCodes(rawIdentity),
      ])].filter((code) => Boolean(COHORT_300_METADATA[code]));
      if (matches.length === 1) collegeCodes.push(matches[0]!);
      else if (matches.length > 1) {
        rejections.push(`AMBIGUOUS_COLLEGE_IDENTITY:${rawIdentity}`);
        ambiguousCollegeAliases.push(rawIdentity);
      } else if (turnGovernedColleges.length === 0) {
        rejections.push(`UNVERIFIED_COLLEGE_IDENTITY:${rawIdentity}`);
      }
    }
  }
  for (const tc of turnGovernedColleges) {
    if (!collegeCodes.includes(tc)) collegeCodes.push(tc);
  }
  const normalizedAmbiguousAliases = ambiguousCollegeAliases.filter((alias) => {
    const m = [...new Set([...detectM9ExplicitCollegeCodes(alias), ...detectM9NamedCollegeCodes(alias)])];
    return !(m.length === 1 && COHORT_300_METADATA[m[0]!] !== undefined);
  });

  const pf = (obj.publicFilters && typeof obj.publicFilters === "object"
    ? obj.publicFilters
    : {}) as Record<string, unknown>;

  let district: string | undefined;
  if (typeof pf.district === "string" && pf.district.trim()) {
    const rawDistrict = pf.district.trim();
    const canon = GOVERNED_DISTRICTS.get(rawDistrict.toLowerCase());
    const aliasMatches = detectM9Stage3Handoff(rawDistrict).districts;
    const resolved = canon ? [canon] : [...new Set(aliasMatches)];
    if (resolved.length === 1) district = resolved[0];
    else rejections.push(`${resolved.length > 1 ? "AMBIGUOUS_DISTRICT" : "UNKNOWN_DISTRICT"}:${rawDistrict}`);
  }
  const districtsList: string[] = [];
  if (Array.isArray(pf.districts)) {
    for (const rawD of pf.districts) {
      const val = String(rawD).trim();
      if (!val) continue;
      const canon = GOVERNED_DISTRICTS.get(val.toLowerCase());
      const aliasMatches = detectM9Stage3Handoff(val).districts;
      const resolved = canon ? [canon] : [...new Set(aliasMatches)];
      if (resolved.length >= 1) {
        for (const item of resolved) if (!districtsList.includes(item)) districtsList.push(item);
      } else {
        rejections.push(`UNKNOWN_DISTRICT:${val}`);
      }
    }
  }
  if (district && !districtsList.includes(district)) districtsList.unshift(district);
  if (!district && districtsList.length === 1) district = districtsList[0];

  const rawBranchValues = [
    ...(Array.isArray(reqEnt.branchCodes) ? reqEnt.branchCodes : []),
    ...(Array.isArray(pf.branchCodes) ? pf.branchCodes : []),
  ];
  const VARIANT_MODIFIER_TOKEN_RE = /^(?:SS|SELF[\s_-]*SUPPORTING|REG|REGULAR|AIDED)$/i;
  const SYNTHETIC_SUFFIX_RE = /^([A-Z]{2,3})[\s_-]+(?:SS|SELF[\s_-]*SUPPORTING|REG|REGULAR|AIDED)$|^(?:SS|REG|REGULAR|AIDED)[\s_-]+([A-Z]{2,3})$/i;
  const branchCodes: string[] = [];
  for (const rawBranch of rawBranchValues) {
    let value = String(rawBranch).trim();
    if (!value) continue;
    if (VARIANT_MODIFIER_TOKEN_RE.test(value)) continue;
    const suffMatch = value.match(SYNTHETIC_SUFFIX_RE);
    if (suffMatch) {
      value = (suffMatch[1] ?? suffMatch[2] ?? "").toUpperCase();
    }
    if (value.toUpperCase() === "MH" && /\bmechatronics\b|மெக்காட்ரானிக்ஸ்/i.test(question)) {
      value = "MZ";
    }
    const canonical = value.toUpperCase();
    if (GOVERNED_PROGRAMME_CODES.has(canonical)) {
      branchCodes.push(canonical);
      continue;
    }
    const matches = [...new Set([
      ...detectM9EducationalBranchCodes(value),
      ...detectM9ExplicitProgrammeCodes(value),
    ])].map((code) => code.toUpperCase()).filter((code) => GOVERNED_PROGRAMME_CODES.has(code));
    const unique = [...new Set(matches)];
    if (unique.length === 1) branchCodes.push(unique[0]!);
    else rejections.push(`${unique.length > 1 ? "AMBIGUOUS_PROGRAMME_IDENTITY" : "UNSUPPORTED_PROGRAMME_IDENTITY"}:${value}`);
  }
  const allCanonicalBranchCodes = [...new Set(branchCodes)];
  const branchLimitExceeded = Math.max(0, allCanonicalBranchCodes.length - MAX_REQUESTED_PROGRAMMES);
  const canonicalBranchCodes = allCanonicalBranchCodes.slice(0, MAX_REQUESTED_PROGRAMMES);

  let institutionType: PublicAdmissionFilters["institutionType"];
  if (typeof pf.institutionType === "string" && pf.institutionType.trim()) {
    const upper = pf.institutionType.trim().toUpperCase();
    if (VALID_INST_TYPES.has(upper)) {
      institutionType = upper as PublicAdmissionFilters["institutionType"];
    } else {
      rejections.push(`INVALID_INSTITUTION_TYPE:${pf.institutionType}`);
    }
  }
  const institutionTypes: GovernedInstitutionType[] = [];
  if (Array.isArray(pf.institutionTypes)) {
    for (const rawT of pf.institutionTypes) {
      const upper = String(rawT).trim().toUpperCase();
      if (!upper) continue;
      if (VALID_INST_TYPES.has(upper)) {
        if (!institutionTypes.includes(upper as GovernedInstitutionType)) {
          institutionTypes.push(upper as GovernedInstitutionType);
        }
      } else {
        rejections.push(`INVALID_INSTITUTION_TYPE:${rawT}`);
      }
    }
  }
  if (institutionType && !institutionTypes.includes(institutionType)) {
    institutionTypes.unshift(institutionType);
  }
  if (!institutionType && institutionTypes.length === 1) {
    institutionType = institutionTypes[0];
  }

  let quota: PublicAdmissionFilters["quota"];
  if (pf.quota === "GOVT_SCHOOL_7_5" || pf.quota === "GENERAL_ACADEMIC") quota = pf.quota;
  else if (pf.quota !== undefined && pf.quota !== null && pf.quota !== "") rejections.push(`INVALID_QUOTA:${String(pf.quota)}`);

  const years: number[] = [];
  const unsupportedYears: number[] = [];
  if (Array.isArray(pf.years)) {
    for (const y of pf.years) {
      const n = Number(y);
      if (Number.isInteger(n)) {
        if (ALLOWED_YEARS.has(n)) years.push(n);
        else unsupportedYears.push(n);
      } else rejections.push(`INVALID_YEAR:${String(y)}`);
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
  if (
    pf.rounds === "ALL" ||
    (Array.isArray(pf.rounds) && pf.rounds.length === 1 && String(pf.rounds[0]).trim().toUpperCase() === "ALL")
  ) {
    rounds = "ALL";
  } else if (Array.isArray(pf.rounds)) {
    const validR = pf.rounds.filter((r): r is "ROUND_1" | "ROUND_2" | "ROUND_3" =>
      VALID_ROUNDS.has(String(r))
    );
    if (validR.length !== pf.rounds.length) rejections.push("INVALID_ROUND_FILTER");
    if (validR.length > 0) rounds = validR;
  } else if (pf.rounds !== undefined && pf.rounds !== null) {
    rejections.push("INVALID_ROUND_FILTER");
  }

  const contextReference =
    obj.contextReference === "FOLLOW_UP_MODIFICATION" ||
    obj.contextReference === "FOLLOW_UP_SENSITIVE_REENTRY"
      ? obj.contextReference
      : "NONE";
  const comparisonContextScope: ComparisonContextScope =
    typeof obj.comparisonContextScope === "string" &&
    (COMPARISON_CONTEXT_SCOPES as readonly string[]).includes(obj.comparisonContextScope)
      ? obj.comparisonContextScope as ComparisonContextScope
      : "UNSPECIFIED";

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

  const activeTrack: ActiveGuidanceTrack = obj.activeTrack === "tnea" || obj.activeTrack === "tn_awareness"
    ? obj.activeTrack
    : inferActiveGuidanceTrack(question);
  const learnerStage: LearnerStage = obj.learnerStage === "zero_knowledge" || obj.learnerStage === "exploring" || obj.learnerStage === "deciding"
    ? obj.learnerStage
    : inferLearnerStage(question, activeTrack);

  const sanitized: StudentRequestInterpretation = {
    activeTrack,
    learnerStage,
    primaryIntent,
    secondaryIntents,
    requestedEntities: {
      collegeCodes: [...new Set(collegeCodes)],
      ambiguousCollegeAliases: normalizedAmbiguousAliases,
      branchCodes: canonicalBranchCodes,
      ...(branchLimitExceeded > 0 ? { branchLimitExceeded } : {}),
    },
    publicFilters: {
      ...(district ? { district } : {}),
      ...(districtsList.length > 0 ? { districts: districtsList } : {}),
      ...(institutionType ? { institutionType } : {}),
      ...(institutionTypes.length > 0 ? { institutionTypes } : {}),
      ...(canonicalBranchCodes.length > 0 ? { branchCodes: canonicalBranchCodes } : {}),
      ...(quota ? { quota } : {}),
      ...(years.length > 0 ? { years } : {}),
      ...(unsupportedYears.length > 0 ? { unsupportedYears } : {}),
      ...(rounds ? { rounds } : {}),
    },
    contextReference,
    comparisonContextScope,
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
      r === "MALFORMED_INTERPRETATION_OBJECT" ||
      /^(?:UNVERIFIED_COLLEGE_IDENTITY|AMBIGUOUS_COLLEGE_IDENTITY|AMBIGUOUS_DISTRICT|UNKNOWN_DISTRICT|INVALID_INSTITUTION_TYPE|INVALID_QUOTA|INVALID_YEAR|INVALID_ROUND_FILTER|AMBIGUOUS_PROGRAMME_IDENTITY|UNSUPPORTED_PROGRAMME_IDENTITY)(?::|$)/.test(r)
  );

  return { valid: !hasHardRejection, sanitized, rejections };
}

export interface AdaptivePlanReconciliationResult {
  readonly reconciled: StudentRequestInterpretation;
  readonly preserveComparison: boolean;
  readonly correctionsApplied: readonly string[];
}

const RECONCILE_HIST_MARKER_RE =
  /\b(?:cut[\s-]?off|historical|allotment|round\s*[123]|r[123]|202[4-7]|marks?)\b|கட்[\s-]?ஆஃப்|கட்\s*ஆப்|வரலாற்று|முந்தைய\s*(?:ஆண்டு\s*)?(?:ஒதுக்கீட்|தரவு|சேர்க்கை)|ஒதுக்கீட்டுத்?\s*(?:தரவு|பதிவு|மதிப்பெண்)|சுற்று/i;
const RECONCILE_POLICY_EXPLAIN_RE =
  /\b(?:explain(?:\s+about)?|what\s+is|tell\s+me\s+about|how\s+does|eligibility|rules?|scheme|quota|certificate|scholarship|concession)\b|(?:பற்றி\s*(?:விளக்|சொல்|தெரி|கூறு)|என்றால்\s*என்ன|விதிமுறை|தகுதி|சான்றிதழ்|ஒதுக்கீடு\s*பற்றி|உதவித்தொகை)/i;
const RECONCILE_COMMON_2LETTER_WORDS = new Set([
  "AM", "AN", "AS", "AT", "BE", "BY", "DO", "GO", "HE", "IF", "IN", "IS", "IT",
  "ME", "MY", "NO", "OF", "ON", "OR", "SO", "TO", "UP", "US", "WE", "VS",
]);

const GOVERNED_PROGRAMME_BASE_NAMES = (() => {
  const byCode = new Map<string, Set<string>>();
  for (const off of HISTORICAL_OBSERVATIONS.getAllGovernedOfferings()) {
    const code = off.programmeCode.toUpperCase();
    let set = byCode.get(code);
    if (!set) {
      set = new Set<string>();
      byCode.set(code, set);
    }
    set.add(normalizeBaseProgrammeName(off.programmeName));
  }
  return byCode;
})();

/** True when two governed programme codes refer to the same underlying engineering discipline (e.g. PH & PM, CS & CM). */
export function sharesGovernedProgrammeFamily(codeA: string, codeB: string): boolean {
  const a = codeA.toUpperCase();
  const b = codeB.toUpperCase();
  if (a === b) return true;
  const basesA = GOVERNED_PROGRAMME_BASE_NAMES.get(a);
  const basesB = GOVERNED_PROGRAMME_BASE_NAMES.get(b);
  if (!basesA || !basesB) return false;
  for (const base of basesA) {
    if (basesB.has(base)) return true;
  }
  return false;
}

function extractTurnMentionedBranches(
  normQuestion: string,
  turnCollegeCodes: readonly string[],
  signals: M9TurnSignals
): Set<string> {
  if (signals.isRawSubjectMarksQuery) return new Set();
  const found = new Set(signals.programmeCodes);
  const scopedSet = new Set(turnCollegeCodes);
  const offered = new Set<string>();
  for (const off of HISTORICAL_OBSERVATIONS.getAllGovernedOfferings()) {
    if (scopedSet.size === 0 || scopedSet.has(off.collegeCode)) {
      offered.add(off.programmeCode.toUpperCase());
    }
  }
  const tokenRe = /(?:^|[^\p{L}\p{N}])([A-Z]{2})(?=$|[^\p{L}\p{N}]|[\u0B80-\u0BFF])/gu;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(normQuestion)) !== null) {
    const code = m[1]!;
    if (offered.has(code) && !SENSITIVE_PUBLIC_ENTITY_TOKENS.has(code) && !RECONCILE_COMMON_2LETTER_WORDS.has(code)) {
      found.add(code);
    }
  }
  return found;
}

/**
 * Shared deterministic execution-plan reconciliation invariant (P02-T11).
 * Reconciles LLM interpretations against explicit turn entities and active
 * comparison state before tool execution or session modification:
 * 1) Quota/year/round/fee follow-ups preserve prior comparison college & branch
 *    identities and prune ungrounded entity mutations.
 * 2) Multi-option comparisons keep comparison presentation even when labeled
 *    as HISTORICAL_ADMISSION_QUERY.
 * 3) Scheme/quota explanations without cutoff/historical retrieval cues never
 *    hijack into cutoff handoffs.
 */
export function extractExplicitInstitutionTypes(question: string): readonly GovernedInstitutionType[] {
  const q = question.trim();
  const out: GovernedInstitutionType[] = [];
  const hasAided =
    /\b(?:govt\.?\s*-?\s*aided|government\s*-?\s*aided|aided(?:\s+colleges?)?)\b|அரசு\s*உதவி\s*பெறும்|உதவி\s*பெறும்/i.test(q);
  const hasGovt =
    /\b(?:government|govt\.?)\b(?!\s*-?\s*aided\b)|அரசுப்?\s*(?:கல்லூரி|மற்றும்)|அரசு\s*(?:மற்றும்|,)/i.test(q) ||
    (/(?:government|govt\.?)\s*(?:and|&|\/|\+|மற்றும்)\s*(?:government\s*-?\s*|govt\.?\s*-?\s*)?aided/i.test(q)) ||
    (/அரசு\s*(?:மற்றும்|,)\s*அரசு\s*உதவி\s*பெறும்/i.test(q));
  const hasSfc = /\b(?:self[- ]?financing|private\s+colleges?|sfc)\b|சுயநிதி|தனியார்\s*கல்லூரி/i.test(q);
  const hasUniv = /\b(?:university\s+(?:campus|department)|anna\s+university\s+campus)\b|பல்கலைக்கழக\s*வளாக/i.test(q);
  const hasConstituent = /\bconstituent\b|உறுப்புக்?\s*கல்லூரி/i.test(q);
  if (hasGovt) out.push("GOVERNMENT");
  if (hasAided) out.push("AIDED");
  if (hasUniv) out.push("UNIVERSITY");
  if (hasConstituent) out.push("CONSTITUENT");
  if (hasSfc) out.push("SFC");
  return out;
}

export function resolveEffectiveTurnLanguage(
  question: string,
  pageLanguage: "ta" | "en"
): "ta" | "en" {
  const q = question.trim();
  if (!q) return pageLanguage;
  if (/[\u0B80-\u0BFF]/.test(q)) return "ta";
  // Tanglish cues stay on page language (or Tamil if page is Tamil); clear English sentences answer in English.
  const tanglishMarker =
    /\b(?:enna|epdi|eppadi|eppo|yeppadi|edhu|ethu|irukku|irukka|irukkum|irukinga|pannunga|pannalam|panna|padikka|padippanga|padichen|padichaan|sollunga|kaattunga|kidaikkuma|kedaikuma|venam|vendam|mudiyuma|la|ku|illa|illama|mattum|patti|pathi|naan|enaku|enakku|avanukku|indha|andha|nalla|kammi|kurai|selavu|kattanam|kidaikum|thevai)\b/i;
  if (tanglishMarker.test(q)) return pageLanguage;
  const englishWords = (q.match(/\b[a-zA-Z]{2,}\b/g) ?? []).length;
  if (englishWords >= 3) return "en";
  return pageLanguage;
}

export function detectSubjectEligibilityContext(
  question: string
): "BIO_NO_MATH" | "MATHS_SCIENCE" | "COMMERCE_ARTS" | "DIPLOMA_ITI" | undefined {
  const q = question.trim();
  if (
    (/(?:biology|bio|உயிரியல்)/i.test(q) &&
      /(?:without\s+math|no\s+math|not\s+(?:taken|studied)\s+math|did(?:n.t| not)\s+(?:study|take)\s+math|pure\s+science|(?:கணிதம்|maths?|mathematics)\s*(?:இல்லை|இல்லாமல்|இல்லாம|படிக்கவில்லை|படிக்கல|எடுக்கவில்லை)|maths?\s*(?:இல்லை|illa|illai|illama))/i.test(q))
  ) {
    return "BIO_NO_MATH";
  }
  if (
    /\b(?:12th\s+commerce|commerce(?:\s+(?:group|stream|student|background))?|arts\s+(?:group|stream)|humanities|accountancy)\b|வணிகவியல்|காமர்ஸ்/i.test(q) &&
    !/\b(?:b\.?\s*e\.?|b\.?\s*tech|engineering\s+cutoff)\b/i.test(q)
  ) {
    return "COMMERCE_ARTS";
  }
  if (/\b(?:polytechnic|diploma|iti(?:\s+trade)?|10th\s*(?:pass|finish|completed|std)?)\b|பாலிடெக்னிக்|டிப்ளமோ|ஐடிஐ|10[\s-]*(?:ம்|ஆம்)\s*வகுப்பு/i.test(q)) {
    return "DIPLOMA_ITI";
  }
  if (/\b(?:bio[- ]?maths?|maths[- ]?(?:cs|computer|science|biology)|pcm)\b|கணிதம்[–-]அறிவியல்|கணிதமும்\s*படித்திருக்கிறேன்/i.test(q)) {
    return "MATHS_SCIENCE";
  }
  return undefined;
}

export function reconcileAdaptivePlanWithTurn(params: {
  readonly plan: StudentRequestInterpretation;
  readonly question: string;
  readonly priorComparisonContext?: MentorComparisonContext;
  readonly priorPublicContext?: PriorPublicContext | null;
  readonly hasExplicitCutoff?: boolean;
  readonly hasExplicitCommunity?: boolean;
  readonly hasStructuredComparisonInTurn?: boolean;
}): AdaptivePlanReconciliationResult {
  const { plan, question, priorComparisonContext, priorPublicContext } = params;
  const normQ = toNormalizedMentorText(question);
  const corrections: string[] = [];

  const anaphoricComparisonContinuation =
    Boolean(priorComparisonContext && priorComparisonContext.options.length >= 2) &&
    plan.topicTransition === "RESET_NEW_TOPIC" &&
    /\b(?:these|those|the\s+same|indha|intha|andha)\s+(?:branches?|options?|colleges?|courses?|programmes?)\b|இந்த\s*(?:branches?|பிரிவுகள்?|பாடப்பிரிவுகள்?|துறைகள்?)|அந்த\s*(?:branches?|பிரிவுகள்?)/i.test(
      normQ
    ) &&
    !/\b(?:forget|ignore|reset|new\s+topic|instead|biology|allied\s+health|agriculture|law|polytechnic|diploma)\b|மறந்துவிடு|புதிய\s*தலைப்பு|பதிலாக/i.test(
      normQ
    );
  const effectiveTopicTransition = anaphoricComparisonContinuation ? "CONTINUE" as const : plan.topicTransition;
  const effectiveContextRef = anaphoricComparisonContinuation ? "FOLLOW_UP_MODIFICATION" as const : plan.contextReference;
  if (anaphoricComparisonContinuation) {
    corrections.push("PRESERVED_ANAPHORIC_COMPARISON_CONTINUATION");
  }

  const hasActiveComparison =
    Boolean(priorComparisonContext && priorComparisonContext.options.length >= 2) &&
    effectiveTopicTransition !== "RESET_NEW_TOPIC";

  const signals = extractM9TurnSignals(normQ);
  const turnExplicitColleges = signals.collegeCodes;
  const turnNamedColleges = detectM9NamedCollegeCodes(normQ);
  const turnCollegeSet = new Set([...turnExplicitColleges, ...turnNamedColleges]);
  const priorColleges = new Set(
    priorComparisonContext?.options.flatMap((o) => (o.collegeCode ? [o.collegeCode] : [])) ?? []
  );
  const turnBranchSet = extractTurnMentionedBranches(normQ, [
    ...turnCollegeSet,
    ...(hasActiveComparison ? [...priorColleges] : []),
  ], signals);

  let reconciledColleges = [...plan.requestedEntities.collegeCodes];
  let reconciledBranches = [...plan.requestedEntities.branchCodes];
  let reconciledFilterBranches = plan.publicFilters.branchCodes ? [...plan.publicFilters.branchCodes] : undefined;
  let reconciledPrimaryIntent = plan.primaryIntent;
  let reconciledMode = plan.recommendedResponseMode;

  // Authoritative College Reconciliation across ALL turns (first turn and follow-ups):
  // explicit turn colleges always govern over LLM guesses; unresolved ambiguous aliases
  // are never resolved via arbitrary LLM-guessed college codes.
  if (turnCollegeSet.size > 0) {
    const mergedColleges: string[] = [];
    for (const c of reconciledColleges) {
      if (turnCollegeSet.has(c) && !mergedColleges.includes(c)) mergedColleges.push(c);
    }
    for (const c of turnCollegeSet) {
      if (COHORT_300_METADATA[c] !== undefined && !mergedColleges.includes(c)) mergedColleges.push(c);
    }
    if (
      mergedColleges.length !== reconciledColleges.length ||
      mergedColleges.some((c, idx) => reconciledColleges[idx] !== c)
    ) {
      corrections.push("AUTHORITATIVE_TURN_COLLEGE_RECONCILIATION");
      if (hasActiveComparison && reconciledColleges.some((c) => !turnCollegeSet.has(c))) {
        corrections.push("PRUNED_UNGROUNDED_COMPARISON_COLLEGE");
      }
      reconciledColleges = mergedColleges;
    }
  } else if (priorPublicContext && (priorPublicContext.activeTask === "historical_lookup" || hasActiveComparison) &&
    !priorPublicContext.isDistrictDiscoveryScope &&
    effectiveContextRef === "FOLLOW_UP_MODIFICATION" &&
    (priorPublicContext.activeEntities?.length ?? 0) > 0 &&
    !params.hasStructuredComparisonInTurn &&
    effectiveTopicTransition !== "RESET_NEW_TOPIC") {
    const prior = new Set(priorPublicContext.activeEntities);
    const kept = reconciledColleges.filter((code) => prior.has(code));
    if (kept.length !== reconciledColleges.length || kept.length === 0) {
      reconciledColleges = kept.length > 0 ? kept : [...prior];
      corrections.push("PRESERVED_HISTORICAL_FOLLOW_UP_COLLEGE");
    }
  } else if (!hasActiveComparison && plan.requestedEntities.ambiguousCollegeAliases.length > 0 && reconciledColleges.length > 0) {
    const priorNamedColleges = new Set(priorPublicContext?.activeEntities ?? []);
    const survivingPrior = reconciledColleges.filter((c) => priorNamedColleges.has(c) && plan.contextReference === "FOLLOW_UP_MODIFICATION");
    if (survivingPrior.length !== reconciledColleges.length) {
      corrections.push("PRUNED_AMBIGUOUS_LLM_COLLEGE_GUESS");
      reconciledColleges = survivingPrior;
    }
  }

  // Authoritative Programme Reconciliation across ALL turns:
  // 1) An LLM-proposed branch code MUST belong to a governed discipline requested in the turn
  //    or carried in active comparison/prior public lookup context; otherwise it is purged
  //    (prevents FoodTech -> FT Fashion Tech, Pharma -> PT Printing Tech, CEG -> CE).
  // 2) Explicitly requested governed programmes in the turn omitted by Stage-1 (e.g. 'EE' in
  //    "Civil, Electrical, Metallurgy") are merged in deterministically.
  const priorComparisonBranchSet = new Set(
    hasActiveComparison
      ? (priorComparisonContext?.options.flatMap((o) => (o.branchCode ? [o.branchCode.toUpperCase()] : [])) ?? [])
      : []
  );
  const priorLookupBranch =
    plan.topicTransition !== "RESET_NEW_TOPIC" && priorPublicContext?.branch
      ? priorPublicContext.branch.toUpperCase()
      : undefined;
  const isAuthorizedBranchForTurn = (code: string): boolean => {
    const upper = code.toUpperCase();
    if (!GOVERNED_PROGRAMME_CODES.has(upper) || (EVIDENCE_HELD_CODES.has(upper) && !turnBranchSet.has(upper))) return false;
    if (turnBranchSet.size > 0) {
      for (const tb of turnBranchSet) {
        if (upper === tb || (sharesGovernedProgrammeFamily(upper, tb) && /\b(?:ss|self[- ]supporting|regular|aided)\b/i.test(normQ))) return true;
      }
      return false;
    }
    if (hasActiveComparison && priorComparisonBranchSet.has(upper)) return true;
    if (priorLookupBranch && sharesGovernedProgrammeFamily(upper, priorLookupBranch) && plan.contextReference === "FOLLOW_UP_MODIFICATION") {
      return true;
    }
    return false;
  };
  const openInterestDiscovery =
    (turnBranchSet.size === 0 || (turnBranchSet.size === 1 && /\b(?:show|find|browse|list)\s+(?:me\s+)?colleges\b/i.test(normQ))) &&
    reconciledPrimaryIntent === "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION" &&
    !hasActiveComparison;
  const nextBranches = reconciledBranches.filter((code) =>
    isAuthorizedBranchForTurn(code) ||
    (openInterestDiscovery && GOVERNED_PROGRAMME_CODES.has(code) && !EVIDENCE_HELD_CODES.has(code))
  );
  for (const tb of turnBranchSet) {
    if (!nextBranches.some((existing) => sharesGovernedProgrammeFamily(existing, tb))) {
      nextBranches.push(tb);
    }
  }
  if (
    nextBranches.length !== reconciledBranches.length ||
    nextBranches.some((b, idx) => reconciledBranches[idx]?.toUpperCase() !== b.toUpperCase())
  ) {
    corrections.push("AUTHORITATIVE_PROGRAMME_RECONCILIATION");
    if (hasActiveComparison && reconciledBranches.length > 0 && nextBranches.length === 0) {
      corrections.push("PRESERVED_COMPARISON_BRANCH_IDENTITY");
    }
    reconciledBranches = nextBranches;
  }
  if (reconciledFilterBranches) {
    const nextFilterBranches = reconciledFilterBranches.filter(isAuthorizedBranchForTurn);
    for (const tb of turnBranchSet) {
      if (!nextFilterBranches.some((existing) => sharesGovernedProgrammeFamily(existing, tb))) {
        nextFilterBranches.push(tb);
      }
    }
    reconciledFilterBranches = nextFilterBranches.length > 0 ? nextFilterBranches : undefined;
  }

  if (hasActiveComparison) {
    const hasExplicitPolicyExplainQuestion =
      /\b(?:explain(?:\s+about)?|what\s+is|tell\s+me\s+about|how\s+does|eligible|eligibility|who\s+can|rules?|certificate|documents?|tnea\s+rule)\b|(?:பற்றி\s*(?:விளக்|சொல்|தெரி|கூறு)|என்றால்\s*என்ன|விதிமுறை|தகுதி|சான்றிதழ்|ஒதுக்கீடு\s*பற்றி)/i.test(
        normQ
      );
    const hasComparisonQuotaYearRoundFollowUp =
      Boolean(plan.publicFilters.quota) ||
      (plan.publicFilters.years?.length ?? 0) > 0 ||
      Boolean(plan.publicFilters.rounds && plan.publicFilters.rounds !== "ALL") ||
      /\b(?:7\.5\s*%?|quota|round\s*[123]|all\s+rounds?|all\s+years?|202[4-6]|same\s+options?|same\s+two|both\s+options?|these\s+colleges?)\b|ஒதுக்கீடு|சுற்று|அதே|இரண்டிலும்|அனைத்திலும்/i.test(
        normQ
      );
    if (
      (reconciledPrimaryIntent === "OFFICIAL_PROCEDURE_OR_ELIGIBILITY" ||
        reconciledPrimaryIntent === "OUT_OF_SCOPE_OR_BLOCKED") &&
      !hasExplicitPolicyExplainQuestion &&
      hasComparisonQuotaYearRoundFollowUp &&
      !/\b(?:predict|expected|likely|chance|probability|guarantee|safe\s+college|dream\s+college|best\s+college|rank\s+colleges?)\b|உறுதியாக\s*கிடைக்குமா|சிறந்த\s*கல்லூரி/i.test(
        normQ
      )
    ) {
      reconciledPrimaryIntent = "HISTORICAL_ADMISSION_QUERY";
      reconciledMode = "DIRECT_VERIFIED";
      corrections.push("PRESERVED_COMPARISON_QUOTA_FOLLOWUP");
    }

    const isComparisonModificationOrHistory =
      plan.contextReference === "FOLLOW_UP_MODIFICATION" ||
      reconciledPrimaryIntent === "HISTORICAL_ADMISSION_QUERY" ||
      reconciledPrimaryIntent === "COLLEGE_OR_BRANCH_COMPARISON";
    if (isComparisonModificationOrHistory) {
      // Prune any LLM-hallucinated college code not grounded in the turn or active comparison,
      // and restore the full active option set if a pure quota/year/round follow-up dropped an option.
      const filteredColleges = reconciledColleges.filter(
        (c) => turnCollegeSet.has(c) || (turnCollegeSet.size === 0 && priorColleges.has(c))
      );
      if (
        filteredColleges.length !== reconciledColleges.length ||
        (turnCollegeSet.size === 0 &&
          priorColleges.size >= 2 &&
          filteredColleges.length > 0 &&
          filteredColleges.length < priorColleges.size)
      ) {
        corrections.push("PRUNED_UNGROUNDED_COMPARISON_COLLEGE");
        reconciledColleges =
          turnCollegeSet.size > 0
            ? (filteredColleges.length > 0
                ? filteredColleges
                : [...turnCollegeSet].filter((c) => COHORT_300_METADATA[c] !== undefined))
            : [...priorColleges];
      }

      // Prune any LLM-hallucinated branch code (e.g. confusing "CEG" for "CE") when no matching
      // branch token appears in the student's turn.
      const isPureOptionSelectionFollowUp =
        reconciledBranches.length > 0 && turnBranchSet.size === 0;
      const filteredBranches = reconciledBranches.filter((b) => turnBranchSet.has(b.toUpperCase()));
      if (isPureOptionSelectionFollowUp || filteredBranches.length !== reconciledBranches.length) {
        corrections.push("PRESERVED_COMPARISON_BRANCH_IDENTITY");
        reconciledBranches = filteredBranches;
        reconciledFilterBranches = filteredBranches.length > 0 ? filteredBranches : undefined;
      }
    }
  }

  // Shared Intent Reconciler: procedural/quota explanation without historical cutoff filters
  const noEntityFilters =
    reconciledColleges.length === 0 &&
    reconciledBranches.length === 0 &&
    (plan.publicFilters.districts?.length ?? 0) === 0 &&
    !plan.publicFilters.district &&
    (plan.publicFilters.years?.length ?? 0) === 0 &&
    !plan.publicFilters.rounds &&
    !params.hasExplicitCutoff &&
    !params.hasExplicitCommunity &&
    !hasActiveComparison;
  if (
    reconciledPrimaryIntent === "HISTORICAL_ADMISSION_QUERY" &&
    noEntityFilters &&
    !RECONCILE_HIST_MARKER_RE.test(normQ) &&
    RECONCILE_POLICY_EXPLAIN_RE.test(normQ)
  ) {
    reconciledPrimaryIntent =
      /\b(?:scholarship|fee|concession|stipend|hostel|mess)\b|உதவித்தொகை|கட்டண/i.test(normQ)
        ? "SCHOLARSHIP_OR_AFFORDABILITY"
        : "OFFICIAL_PROCEDURE_OR_ELIGIBILITY";
    reconciledMode = "DIRECT_VERIFIED";
    corrections.push("RECONCILED_PROCEDURAL_OVER_HISTORICAL");
  }

  const explicitTypesFromTurn = extractExplicitInstitutionTypes(normQ);
  const hasActiveHistoricalLookup =
    priorPublicContext?.activeTask === "historical_lookup" &&
    Boolean(priorPublicContext.branch || (priorPublicContext.districts?.length ?? 0) > 0 || (priorPublicContext.activeEntities?.length ?? 0) > 0) &&
    plan.topicTransition !== "RESET_NEW_TOPIC";
  const hasHistoricalFilterRefinementCue =
    explicitTypesFromTurn.length >= 1 ||
    /\b(?:only|round\s*[123]|r[123]|202[4-6]|all\s+rounds?|7\.5\s*%?)\b|மட்டும்|mattum/i.test(normQ);
  const hasProceduralOrShortlistOverrideCue =
    /\b(?:eligib\w*|who\s+can|certificate|shortlist|choice\s*list|order\b|fees?|scholarship|budget|hostel|placement)\b|தகுதி|சான்றிதழ்|விருப்பப்?\s*பட்டியல்|shortlist|கட்டணம்|உதவித்தொகை|விடுதி/i.test(
      normQ
    );
  if (
    hasActiveHistoricalLookup &&
    hasHistoricalFilterRefinementCue &&
    !hasProceduralOrShortlistOverrideCue &&
    reconciledPrimaryIntent !== "HISTORICAL_ADMISSION_QUERY" &&
    reconciledPrimaryIntent !== "OUT_OF_SCOPE_OR_BLOCKED"
  ) {
    reconciledPrimaryIntent = "HISTORICAL_ADMISSION_QUERY";
    reconciledMode = "DIRECT_VERIFIED";
    corrections.push("PRESERVED_HISTORICAL_FILTER_REFINEMENT");
  }

  const preserveComparison =
    Boolean(params.hasStructuredComparisonInTurn && (reconciledPrimaryIntent === "HISTORICAL_ADMISSION_QUERY" || reconciledPrimaryIntent === "COLLEGE_OR_BRANCH_COMPARISON")) ||
    Boolean(
      hasActiveComparison &&
      (reconciledPrimaryIntent === "HISTORICAL_ADMISSION_QUERY" ||
        reconciledPrimaryIntent === "COLLEGE_OR_BRANCH_COMPARISON" ||
        reconciledPrimaryIntent === "SCHOLARSHIP_OR_AFFORDABILITY")
    );

  const mergedInstTypes: GovernedInstitutionType[] = [
    ...new Set([
      ...(plan.publicFilters.institutionTypes ?? []),
      ...(plan.publicFilters.institutionType ? [plan.publicFilters.institutionType] : []),
      ...explicitTypesFromTurn,
    ]),
  ];
  if (explicitTypesFromTurn.length >= 2 && (plan.publicFilters.institutionTypes?.length ?? 0) < explicitTypesFromTurn.length) {
    corrections.push("PRESERVED_COMPOUND_INSTITUTION_TYPES");
  }

  const explicitYears = signals.years;
  return {
    reconciled: {
      ...plan,
      primaryIntent: reconciledPrimaryIntent,
      recommendedResponseMode: reconciledMode,
      topicTransition: effectiveTopicTransition,
      contextReference: effectiveContextRef,
      requestedEntities: {
        ...plan.requestedEntities,
        collegeCodes: reconciledColleges,
        branchCodes: reconciledBranches,
      },
      publicFilters: {
        ...plan.publicFilters,
        ...(explicitYears.explicit ? { years: explicitYears.years, unsupportedYears: explicitYears.unsupportedYears } : {}),
        ...(signals.rounds ? { rounds: signals.rounds } : {}),
        ...(signals.quota && reconciledPrimaryIntent === "HISTORICAL_ADMISSION_QUERY" ? { quota: signals.quota } : {}),
        ...(mergedInstTypes.length === 1 ? { institutionType: mergedInstTypes[0] } : {}),
        ...(mergedInstTypes.length > 0 ? { institutionTypes: mergedInstTypes } : {}),
        ...(reconciledFilterBranches ? { branchCodes: reconciledFilterBranches } : { branchCodes: undefined }),
      },
    },
    preserveComparison,
    correctionsApplied: corrections,
  };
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
  const timeoutMs = options.timeoutMs ?? 15_000;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;

  return {
    name: "gemini-adaptive-interpreter",
    model,
    async interpret(input: AdaptiveInterpreterInput): Promise<AdaptiveInterpreterResponse> {
      const t0 = performance.now();
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const sys = [
        "You are a bounded Tamil Nadu student-guidance request interpreter. Return ONLY one JSON object matching the complete StudentRequestInterpretation schema; include every required field and use only its declared enum values.",
        "Set activeTrack to tnea for TNEA admission, college, cutoff, historical, eligibility, or counselling work; set tn_awareness for broad post-Class-12 or non-engineering pathways (Arts/Science TNGASA, Commerce/Law TNDALU, Polytechnic Diploma/ITI skills, B.Sc. Agriculture TNAU, Medical/Paramedical/Allied Health) beyond TNEA. If priorPublicContext.subjectEligibilityContext is BIO_NO_MATH or COMMERCE_ARTS, keep activeTrack as tn_awareness on follow-up scholarship, government college, or portal application questions unless the student explicitly switches to TNEA. Set learnerStage to zero_knowledge for beginner/no-marks/open orientation, exploring for comparing subjects/skills/learning fit, or deciding for concrete cutoff/budget/shortlist/verification decisions. Never force a non-engineering question into engineering or TNEA.",
        "Distinguish natural historical exploration from bare admission prediction: questions asking 'Can I get <named college/branch>?' or mentioning a cutoff/category with a named college/district/branch are HISTORICAL_ADMISSION_QUERY (the system answers with a non-guarantee caveat plus governed historical observations) — NEVER OUT_OF_SCOPE_OR_BLOCKED. Similarly, eligibility rules, choice-list/shortlist preparation, and historical quota lookups are OFFICIAL_PROCEDURE_OR_ELIGIBILITY, PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION, or HISTORICAL_ADMISSION_QUERY. Use OUT_OF_SCOPE_OR_BLOCKED ONLY for bare admission-guarantee/probability predictions without a historical target, future-year cutoff forecasts, safe/target/dream labelling, or college rankings ('best/top college').",
        "When the student requests multiple institution types (e.g. 'Government and Government-Aided colleges' or 'அரசு மற்றும் அரசு உதவி பெறும் கல்லூரிகள்'), populate publicFilters.institutionTypes with EVERY requested type (e.g. ['GOVERNMENT', 'AIDED']).",
        "When a student asks a compound question (such as what subjects/careers a branch covers AND whether a specific college offers it, or asks for multiple dimensions), capture every requested dimension in secondaryIntents and requiredEvidenceTypes (e.g., BRANCH_CAREER_PROFILE + INSTITUTIONAL_PROFILE).",
        "For requestedEntities.branchCodes and publicFilters.branchCodes, output ONLY valid governed 2-letter uppercase TNEA programme codes (e.g., CS, CM, EC, EM, EE, ME, CE, IT, IM, MZ, EI, FD, AG, CH, BT, BY, AE, AO) or plain branch names from the question; NEVER invent underscore/hyphen suffixes like CS_SS or EC_SS, and use MZ (never MH) for Mechatronics.",
        "Never invent facts, eligibility decisions, or admission predictions. NEVER output cutoff, marks, rank, or community keys.",
        "Use empty arrays and an empty publicFilters object when the student did not state those values. Preserve only clearly expressed public search constraints; do not turn educational interests into admission filters.",
        "When the student refers to a prior college, branch, lookup, or comparison in priorPublicContext, use FOLLOW_UP_MODIFICATION. In scrubbedQuestion, [REDACTED_COMMUNITY] or [REDACTED_CUTOFF] means the student ALREADY supplied that value in this turn (do NOT treat it as missing). Use PRIVACY_SENSITIVE_REENTRY_REQUIRED only when an unprovided prior cutoff or mark (such as 'same cutoff') is needed and absent from this turn.",
        "For a change to an active comparison, set comparisonContextScope to ALL_ACTIVE_OPTIONS, FIRST_ACTIVE_OPTION, SECOND_ACTIVE_OPTION, or NAMED_ACTIVE_OPTIONS according to what the student asked. Use NEW_TASK when the student starts a separate task; use UNSPECIFIED only when the target cannot be determined. Never guess one option when the requested scope is unclear.",
        "Use DIRECT_VERIFIED for factual/procedural/historical lookups; GROUNDED_EXPLANATION only for open-ended exploration or personal trade-offs; CLARIFICATION_OR_LIMITATION for missing records, ambiguity, or sensitive re-entry.",
      ].join("\n");
      const body = JSON.stringify({
        systemInstruction: { parts: [{ text: sys }] },
        contents: [{ role: "user", parts: [{ text: JSON.stringify(input) }] }],
        generationConfig: {
          temperature: 0.0,
          maxOutputTokens: 768,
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
        const errBody = await res.text().catch(() => "");
        const snippet = errBody.replace(/\s+/g, " ").trim().slice(0, 140);
        throw new Error(`Gemini interpreter HTTP ${res.status} (${model})${snippet ? `: ${snippet}` : ""}`);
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
