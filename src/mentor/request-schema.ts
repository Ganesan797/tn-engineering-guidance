import { MAX_CONTEXT_IDS, MAX_QUESTION_LENGTH, type MentorRequest } from "./types.ts";

const VALID_INTENTS = new Set([
  "EXPLAIN_SELECTED_RESULT",
  "EXPLAIN_CUTOFF_RECORD",
  "COMPARE_SELECTED_OPTIONS",
  "EXPLAIN_SHORTLIST",
  "SIMPLIFY_FOR_PARENT",
  "GENERAL_GUIDANCE",
]);
const VALID_LANGUAGES = new Set(["ta", "en"]);
const VALID_ROUNDS = new Set(["ROUND_1", "ROUND_2", "ROUND_3", "ALL"]);
const VALID_QUOTAS = new Set(["GENERAL_ACADEMIC", "GOVT_SCHOOL_7_5"]);
const VALID_COMMUNITIES = new Set(["OC", "BC", "BCM", "MBC", "SC", "SCA", "ST"]);
const VALID_STAGES = new Set(["BEGINNER", "EXPLORING", "SHORTLISTING"]);
const VALID_PAGES = new Set([
  "guidance",
  "colleges",
  "shortlist",
  "choice-planner",
  "cutoff-calculator",
  "counselling-guide",
]);

export interface RequestValidationResult {
  readonly ok: boolean;
  readonly error?: string;
  readonly value?: MentorRequest;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === "object" && !Array.isArray(v);
}

/**
 * Runtime schema validator for POST /api/mentor/explain.
 * Rejects wrong types, malformed arrays, unknown enums, and excessive lengths
 * with a controlled client validation error (never HTTP 500).
 */
export function validateMentorRequestPayload(raw: unknown): RequestValidationResult {
  if (!isPlainObject(raw)) {
    return { ok: false, error: "Expected JSON object." };
  }

  if (raw.intent !== undefined && (typeof raw.intent !== "string" || !VALID_INTENTS.has(raw.intent))) {
    return { ok: false, error: "Invalid mentor intent." };
  }
  if (raw.language !== undefined && (typeof raw.language !== "string" || !VALID_LANGUAGES.has(raw.language))) {
    return { ok: false, error: "Invalid language." };
  }
  if (raw.question !== undefined) {
    if (typeof raw.question !== "string") {
      return { ok: false, error: "Question must be a string." };
    }
    if (raw.question.length > MAX_QUESTION_LENGTH) {
      return { ok: false, error: `Question must be within ${MAX_QUESTION_LENGTH} characters.` };
    }
  }
  if (raw.contextIds !== undefined) {
    if (!Array.isArray(raw.contextIds) || raw.contextIds.some((x) => typeof x !== "string" || x.length > 32)) {
      return { ok: false, error: "contextIds must be an array of short strings." };
    }
    if (raw.contextIds.length > MAX_CONTEXT_IDS) {
      return { ok: false, error: `At most ${MAX_CONTEXT_IDS} contextIds are allowed.` };
    }
  }
  if (raw.shortlistIdsInOrder !== undefined) {
    if (
      !Array.isArray(raw.shortlistIdsInOrder) ||
      raw.shortlistIdsInOrder.length > 20 ||
      raw.shortlistIdsInOrder.some((x) => typeof x !== "string" || x.length > 32)
    ) {
      return { ok: false, error: "shortlistIdsInOrder must be an array of up to 20 short strings." };
    }
  }
  if (raw.activeFilters !== undefined) {
    if (!isPlainObject(raw.activeFilters)) {
      return { ok: false, error: "activeFilters must be an object." };
    }
    for (const k of ["district", "branch", "type"]) {
      const val = raw.activeFilters[k];
      if (val !== undefined && (typeof val !== "string" || val.length > 64)) {
        return { ok: false, error: `activeFilters.${k} must be a short string.` };
      }
    }
  }
  if (raw.year !== undefined && (typeof raw.year !== "number" || !Number.isInteger(raw.year))) {
    return { ok: false, error: "year must be an integer." };
  }
  if (raw.round !== undefined && (typeof raw.round !== "string" || !VALID_ROUNDS.has(raw.round))) {
    return { ok: false, error: "Invalid round." };
  }
  if (raw.quota !== undefined && (typeof raw.quota !== "string" || !VALID_QUOTAS.has(raw.quota))) {
    return { ok: false, error: "Invalid quota." };
  }
  if (raw.community !== undefined && (typeof raw.community !== "string" || !VALID_COMMUNITIES.has(raw.community))) {
    return { ok: false, error: "Invalid community." };
  }
  if (
    raw.knowledgeStage !== undefined &&
    (typeof raw.knowledgeStage !== "string" || !VALID_STAGES.has(raw.knowledgeStage))
  ) {
    return { ok: false, error: "Invalid knowledgeStage." };
  }
  if (raw.activePage !== undefined && (typeof raw.activePage !== "string" || !VALID_PAGES.has(raw.activePage))) {
    return { ok: false, error: "Invalid activePage." };
  }
  if (raw.resetTopic !== undefined && typeof raw.resetTopic !== "boolean") {
    return { ok: false, error: "resetTopic must be a boolean." };
  }
  if (raw.m9Mode !== undefined && typeof raw.m9Mode !== "boolean") {
    return { ok: false, error: "m9Mode must be a boolean." };
  }
  if (raw.m9StateOnly !== undefined && typeof raw.m9StateOnly !== "boolean") return { ok: false, error: "m9StateOnly must be a boolean." };
  if (
    raw.computedCutoff !== undefined &&
    raw.computedCutoff !== null &&
    (typeof raw.computedCutoff !== "number" || !Number.isFinite(raw.computedCutoff) || raw.computedCutoff < 0 || raw.computedCutoff > 200)
  ) {
    return { ok: false, error: "computedCutoff must be a number between 0 and 200 or null." };
  }
  if (raw.staleContext !== undefined && typeof raw.staleContext !== "boolean") {
    return { ok: false, error: "staleContext must be a boolean." };
  }
  if (raw.explicitPreferences !== undefined) {
    if (!isPlainObject(raw.explicitPreferences)) {
      return { ok: false, error: "explicitPreferences must be an object." };
    }
    for (const k of ["preferredDistrict", "branchInterest", "collegeType", "familyLocationConstraint", "interests", "strengths", "concerns", "location", "constraints"]) {
      const val = raw.explicitPreferences[k];
      if (val !== undefined && (typeof val !== "string" || val.length > 80)) {
        return { ok: false, error: `explicitPreferences.${k} must be a short string.` };
      }
    }
  }

  return {
    ok: true,
    value: {
      m9Mode: raw.m9Mode as MentorRequest["m9Mode"],
      m9StateOnly: raw.m9StateOnly as MentorRequest["m9StateOnly"],
      intent: raw.intent as MentorRequest["intent"],
      language: raw.language as MentorRequest["language"],
      question: raw.question as MentorRequest["question"],
      contextIds: raw.contextIds as MentorRequest["contextIds"],
      activeFilters: raw.activeFilters as MentorRequest["activeFilters"],
      year: raw.year as MentorRequest["year"],
      round: raw.round as MentorRequest["round"],
      quota: raw.quota as MentorRequest["quota"],
      community: raw.community as MentorRequest["community"],
      knowledgeStage: raw.knowledgeStage as MentorRequest["knowledgeStage"],
      activePage: raw.activePage as MentorRequest["activePage"],
      shortlistIdsInOrder: raw.shortlistIdsInOrder as MentorRequest["shortlistIdsInOrder"],
      explicitPreferences: raw.explicitPreferences as MentorRequest["explicitPreferences"],
      resetTopic: raw.resetTopic as MentorRequest["resetTopic"],
      computedCutoff: raw.computedCutoff as MentorRequest["computedCutoff"],
      staleContext: raw.staleContext as MentorRequest["staleContext"],
    },
  };
}
