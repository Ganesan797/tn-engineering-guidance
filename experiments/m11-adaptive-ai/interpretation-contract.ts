import { COHORT_300_METADATA } from "../../src/m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS } from "../../src/m5/historical-data.ts";

export type PrimaryInterpretationIntent =
  | "HISTORICAL_ADMISSION_QUERY"
  | "MISSING_HISTORICAL_RECORD_EXPLANATION"
  | "OFFICIAL_PROCEDURE_OR_ELIGIBILITY"
  | "COLLEGE_OR_BRANCH_COMPARISON"
  | "SCHOLARSHIP_OR_AFFORDABILITY"
  | "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION"
  | "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION"
  | "LOW_CUTOFF_OR_ALTERNATIVE_PATHWAYS"
  | "AMBIGUOUS_ENTITY_OR_CLARIFICATION"
  | "PRIVACY_SENSITIVE_REENTRY_REQUIRED"
  | "OUT_OF_SCOPE_OR_BLOCKED";

export type RequiredEvidenceType =
  | "OFFICIAL_TNEA_KNOWLEDGE"
  | "GOVERNED_HISTORICAL_DATA"
  | "INSTITUTIONAL_PROFILE"
  | "BRANCH_CAREER_PROFILE"
  | "AFFORDABILITY_SCHOLARSHIP"
  | "PRACTICAL_COUNSELLING";

export type AdaptiveResponseMode =
  | "DIRECT_VERIFIED"
  | "GROUNDED_EXPLANATION"
  | "CLARIFICATION_OR_LIMITATION";

export type ResponseComplexity = "DIRECT" | "MODERATE" | "COMPLEX_TRADEOFF";

export interface PublicAdmissionFilters {
  readonly district?: string;
  readonly institutionType?: "GOVERNMENT" | "UNIVERSITY" | "CONSTITUENT" | "AIDED" | "SFC";
  readonly branchCodes?: readonly string[];
  readonly quota?: "GENERAL_ACADEMIC" | "GOVT_SCHOOL_7_5";
  readonly years?: readonly number[];
  readonly unsupportedYears?: readonly number[];
  readonly rounds?: readonly ("ROUND_1" | "ROUND_2" | "ROUND_3")[] | "ALL";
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
  readonly contextReference: "NONE" | "FOLLOW_UP_MODIFICATION" | "FOLLOW_UP_SENSITIVE_REENTRY";
  readonly topicTransition: "CONTINUE" | "RESET_NEW_TOPIC";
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

const VALID_PRIMARY_INTENTS = new Set<PrimaryInterpretationIntent>([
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
]);

const VALID_EVIDENCE_TYPES = new Set<RequiredEvidenceType>([
  "OFFICIAL_TNEA_KNOWLEDGE",
  "GOVERNED_HISTORICAL_DATA",
  "INSTITUTIONAL_PROFILE",
  "BRANCH_CAREER_PROFILE",
  "AFFORDABILITY_SCHOLARSHIP",
  "PRACTICAL_COUNSELLING",
]);

const VALID_INST_TYPES = new Set(["GOVERNMENT", "UNIVERSITY", "CONSTITUENT", "AIDED", "SFC"]);
const VALID_ROUNDS = new Set(["ROUND_1", "ROUND_2", "ROUND_3"]);
const GOVERNED_DISTRICTS = new Map<string, string>(
  Object.values(COHORT_300_METADATA)
    .map((m) => m.district.trim())
    .filter(Boolean)
    .map((d) => [d.toLowerCase(), d])
);

const ALLOWED_YEARS = new Set(HISTORICAL_OBSERVATIONS.getAvailableYears());

/**
 * Strips sensitive marks, cutoff numbers, community tokens, phone/email patterns
 * BEFORE any question text is sent to an external LLM interpreter or generator.
 */
export function scrubSensitiveInputsForLlm(text: string): {
  readonly scrubbedText: string;
  readonly hadSensitiveMarksOrCommunity: boolean;
} {
  let out = text;
  let hadSensitive = false;
  const patterns: readonly [RegExp, string][] = [
    [/\b(?:cutoff|cut-off|mark|marks|கட்-?ஆஃப்|மதிப்பெண்)\s*(?:is|=|:|-)?\s*(?:1\d{2}|[789]\d)(?:\.\d{1,2})?\b/gi, "[REDACTED_CUTOFF]"],
    [/\b(?:1\d{2}|[789]\d)(?:\.\d{1,2})?\s*(?:cutoff|cut-off|marks?|கட்-?ஆஃப்|மதிப்பெண்)\b/gi, "[REDACTED_CUTOFF]"],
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
 * Deterministically validates any structured interpretation produced by an LLM or mock interpreter.
 * Rejects unverified college codes, unknown districts, unsupported years, and any sensitive fields.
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

  // Reject any attempt to smuggle sensitive cutoff/community fields into structured state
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
      if (COHORT_300_METADATA[s]) {
        collegeCodes.push(s);
      } else {
        rejections.push(`UNVERIFIED_COLLEGE_CODE:${s}`);
      }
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
    if (canon) {
      district = canon;
    } else {
      rejections.push(`UNKNOWN_DISTRICT:${pf.district}`);
    }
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
    pf.quota === "GOVT_SCHOOL_7_5" || pf.quota === "GENERAL_ACADEMIC"
      ? pf.quota
      : undefined;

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
    requestedEntities: {
      collegeCodes,
      ambiguousCollegeAliases,
      branchCodes,
    },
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

  return {
    valid: !hasHardRejection,
    sanitized,
    rejections,
  };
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
