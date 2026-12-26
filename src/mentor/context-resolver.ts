import { COHORT_300_METADATA, normalizeCanonicalDistrictKey } from "../m5/cohort-metadata.ts";
import { compareOffering } from "../m5/comparison-engine.ts";
import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";
import { toNormalizedMentorText } from "./tamil-language-aliases.ts";
import type { AllotmentRoundOrAll, CommunityCategory, QuotaStream } from "../m5/types.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import {
  MAX_CONTEXT_IDS,
  type ActiveFilterContext,
  type BoundedExplanationContext,
  type ContextResolutionOutcome,
  type ContextValidationErrorCode,
  type GovernedPracticalFact,
  type GovernedRetrievalGroundingItem,
  type LlmContextPayload,
  type LlmOfferingContextEntry,
  type MentorIntent,
  type MentorRequest,
  type SelectedEvidenceSummary,
  type UntrustedConversationContext,
} from "./types.ts";
import { selectQuestionRelevantPracticalFacts } from "./practical-facts.ts";

const VALID_QUOTAS = new Set<QuotaStream>(["GENERAL_ACADEMIC", "GOVT_SCHOOL_7_5"]);
const VALID_COMMUNITIES = new Set<CommunityCategory>(["OC", "BC", "BCM", "MBC", "SC", "SCA", "ST"]);
const VALID_ROUNDS = new Set<AllotmentRoundOrAll>(["ROUND_1", "ROUND_2", "ROUND_3", "ALL"]);
const CONTEXT_ID_PATTERN = /^[0-9]+~[A-Z0-9]+$/;

function resolveRequestedYear(raw?: number): { year: number; available: boolean } {
  const available = HISTORICAL_OBSERVATIONS.getAvailableYears();
  if (raw === undefined) {
    return { year: available[0] ?? 2026, available: true };
  }
  return { year: raw, available: available.includes(raw) };
}

function isFilteredOut(
  collegeDistrict: string,
  institutionType: string,
  programmeCode: string,
  filters?: ActiveFilterContext
): boolean {
  if (!filters) return false;
  if (filters.district && filters.district.trim()) {
    if (normalizeCanonicalDistrictKey(collegeDistrict) !== normalizeCanonicalDistrictKey(filters.district)) {
      return true;
    }
  }
  if (filters.branch && filters.branch.trim()) {
    if (programmeCode.toUpperCase() !== filters.branch.trim().toUpperCase()) {
      return true;
    }
  }
  if (filters.type && filters.type.trim() && filters.type !== "all") {
    if (institutionType.toUpperCase() !== filters.type.trim().toUpperCase()) {
      return true;
    }
  }
  return false;
}

function resolveGovernedShortlist(
  rawShortlist?: readonly string[]
): { valid: boolean; resolvedIds: string[] } {
  if (!rawShortlist || rawShortlist.length === 0) {
    return { valid: true, resolvedIds: [] };
  }
  const resolvedIds: string[] = [];
  for (const raw of rawShortlist) {
    const trimmed = String(raw).trim();
    const parts = trimmed.split("~");
    const norm = parts.length === 2 ? `${parts[0].trim()}~${parts[1].trim().toUpperCase()}` : trimmed;
    if (!CONTEXT_ID_PATTERN.test(norm)) {
      return { valid: false, resolvedIds: [] };
    }
    const [collegeCode, programmeCode] = norm.split("~");
    const meta = COHORT_300_METADATA[collegeCode];
    const offering = HISTORICAL_OBSERVATIONS.getGovernedOffering(collegeCode, programmeCode);
    if (!meta || !offering) {
      return { valid: false, resolvedIds: [] };
    }
    resolvedIds.push(`${offering.collegeCode}~${offering.programmeCode}`);
  }
  return { valid: true, resolvedIds };
}

/**
 * Resolves authoritative context strictly on the server from offering/shortlist IDs.
 * Note: Performs bounded governed lookup on server-known IDs; does not prove prior UI visibility
 * unless activeFilters are supplied to verify filter alignment.
 * Never trusts client-supplied cutoff marks or eligibility claims, and never silently truncates IDs.
 */
export function resolveBoundedContext(request: MentorRequest): BoundedExplanationContext {
  const language: SupportedLanguage = request.language === "en" ? "en" : "ta";
  const yearInfo = resolveRequestedYear(request.year);
  const year = yearInfo.year;
  const round: AllotmentRoundOrAll = request.round && VALID_ROUNDS.has(request.round) ? request.round : "ROUND_1";
  const quota: QuotaStream = request.quota && VALID_QUOTAS.has(request.quota) ? request.quota : "GENERAL_ACADEMIC";
  const community: CommunityCategory =
    request.community && VALID_COMMUNITIES.has(request.community) ? request.community : "OC";
  const knowledgeStage = request.knowledgeStage ?? "EXPLORING";

  const rawIds = (request.contextIds ?? []).map((id) => String(id).trim()).filter(Boolean);

  const makeEmpty = (
    outcome: ContextResolutionOutcome,
    errorCode: ContextValidationErrorCode | null,
    evidenceState: BoundedExplanationContext["evidence_state"] = "NONE_SELECTED"
  ): BoundedExplanationContext => ({
    language,
    knowledge_stage: knowledgeStage,
    selected_college: null,
    selected_branch: null,
    selected_evidence: [],
    historical_year: year,
    historical_round: round,
    quota_context: quota,
    neutral_arithmetic_delta: null,
    evidence_state: evidenceState,
    context_outcome: outcome,
    context_error_code: errorCode,
    shortlist_items_selected_by_student: [],
    relevant_reviewed_guidance: [],
    source_provenance: [],
  });

  const shortlistCheck = resolveGovernedShortlist(request.shortlistIdsInOrder);
  if (!shortlistCheck.valid) {
    return makeEmpty("INVALID_CONTEXT_ID", "INVALID_CONTEXT_ID");
  }

  if (!yearInfo.available) {
    return makeEmpty("NO_HISTORICAL_DATA", null, "NO_HISTORICAL_DATA");
  }

  if (rawIds.length === 0) {
    const empty = makeEmpty("NO_CONTEXT", null);
    return shortlistCheck.resolvedIds.length > 0
      ? { ...empty, shortlist_items_selected_by_student: shortlistCheck.resolvedIds }
      : empty;
  }

  // Reject excessive IDs rather than silently truncating
  if (rawIds.length > MAX_CONTEXT_IDS) {
    return makeEmpty("INVALID_CONTEXT_ID", "TOO_MANY_CONTEXT_IDS");
  }

  // Reject duplicates explicitly
  const normalizedIds = rawIds.map((id) => {
    const parts = id.split("~");
    return parts.length === 2 ? `${parts[0].trim()}~${parts[1].trim().toUpperCase()}` : id;
  });
  if (new Set(normalizedIds).size !== normalizedIds.length) {
    return makeEmpty("INVALID_CONTEXT_ID", "DUPLICATE_CONTEXT_IDS");
  }

  const selectedEvidence: SelectedEvidenceSummary[] = [];
  const provenanceSet = new Set<string>();
  const shortlistIds: string[] = [];
  let hasFilteredOut = false;

  for (const id of normalizedIds) {
    if (!CONTEXT_ID_PATTERN.test(id)) {
      return makeEmpty("INVALID_CONTEXT_ID", "INVALID_CONTEXT_ID");
    }
    const [collegeCode, programmeCode] = id.split("~");
    const meta = COHORT_300_METADATA[collegeCode];
    const offering = HISTORICAL_OBSERVATIONS.getGovernedOffering(collegeCode, programmeCode);
    if (!meta || !offering) {
      return makeEmpty("OUTSIDE_GOVERNED_SCOPE", "OUTSIDE_GOVERNED_SCOPE");
    }

    if (isFilteredOut(meta.district, meta.type, offering.programmeCode, request.activeFilters)) {
      hasFilteredOut = true;
    }

    shortlistIds.push(`${offering.collegeCode}~${offering.programmeCode}`);
    const cmp = compareOffering({
      studentCutoff: null,
      year,
      stage: "PROVISIONAL_ALLOTMENT",
      round,
      quota,
      community,
      collegeCode: offering.collegeCode,
      programmeCode: offering.programmeCode,
      metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
    });

    const evidenceState: SelectedEvidenceSummary["evidenceState"] = cmp.isHeld
      ? "HELD_NEEDS_REVIEW"
      : cmp.status === "NO_HISTORICAL_DATA"
      ? "NO_HISTORICAL_DATA"
      : "AVAILABLE";

    if (cmp.locator) provenanceSet.add(cmp.locator);

    selectedEvidence.push({
      contextId: `${offering.collegeCode}~${offering.programmeCode}`,
      collegeCode: offering.collegeCode,
      collegeName: meta.name,
      district: meta.district,
      institutionType: meta.type,
      programmeCode: offering.programmeCode,
      programmeName: offering.programmeName,
      year,
      round: cmp.round ?? round,
      quota,
      community,
      evidenceType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
      observedMinimumMark: cmp.historicalMin,
      evidenceState,
      holdNotice: cmp.holdNotice ?? null,
      sourceLocator: cmp.locator ?? null,
    });
  }

  const first = selectedEvidence[0] ?? null;
  const overallState: BoundedExplanationContext["evidence_state"] =
    selectedEvidence.some((e) => e.evidenceState === "HELD_NEEDS_REVIEW")
      ? "HELD_NEEDS_REVIEW"
      : selectedEvidence.every((e) => e.evidenceState === "NO_HISTORICAL_DATA")
      ? "NO_HISTORICAL_DATA"
      : "AVAILABLE";

  const contextOutcome: ContextResolutionOutcome = hasFilteredOut
    ? "FILTERED_OUT"
    : overallState === "HELD_NEEDS_REVIEW"
    ? "HELD_NEEDS_REVIEW"
    : overallState === "NO_HISTORICAL_DATA"
    ? "NO_HISTORICAL_DATA"
    : "VALID_CONTEXT";

  return {
    language,
    knowledge_stage: knowledgeStage,
    selected_college: first ? `${first.collegeName} (${first.collegeCode})` : null,
    selected_branch: first ? `${first.programmeName} (${first.programmeCode})` : null,
    selected_evidence: selectedEvidence,
    historical_year: year,
    historical_round: round,
    quota_context: quota,
    neutral_arithmetic_delta: null,
    evidence_state: overallState,
    context_outcome: contextOutcome,
    context_error_code: null,
    shortlist_items_selected_by_student:
      shortlistCheck.resolvedIds.length > 0 ? shortlistCheck.resolvedIds : shortlistIds,
    relevant_reviewed_guidance: [],
    source_provenance: [...provenanceSet],
  };
}

/**
 * Builds the minimal LLM_CONTEXT_SCHEMA payload, stripping internal engine flags,
 * provenance arrays, and unverified eligibility/fee-waiver claims.
 */
/**
 * Detects canonical TNEA branch codes explicitly named in the student's question.
 */
export function detectRequestedBranchCodes(question: string): string[] {
  const q = toNormalizedMentorText(question).trim();
  if (!q) return [];
  // Do not let bare "Computer Science" -> CS shadow distinct specialized degrees such as
  // Computer Science and Business Systems or Computer Science and Design.
  const qForCsRule = q.replace(
    /\bcomputer\s+science\s+(?:and|&)\s+(?:engineering\s+(?:and|&)\s+)?(?:business|bussiness)\s+systems\b|\bcomputer\s+science\s+(?:and|&)\s+(?:design|cyber\s*security|data\s*science|artificial\s+intelligence|financial\s+technology|medical|biosciences)\b/gi,
    " "
  );
  const rules: readonly { code: string; pattern: RegExp; text?: string }[] = [
    { code: "CS", pattern: /\b(?:cse|computer\s+science)\b/i, text: qForCsRule },
    { code: "CS", pattern: /\bCS\b/ },
    { code: "EC", pattern: /\b(?:ece|electronics\s+and\s+communication)\b/i },
    { code: "EC", pattern: /\bEC\b/ },
    { code: "EI", pattern: /\b(?:ei|electronics\s+and\s+instrumentation)\b/i },
    { code: "EE", pattern: /\b(?:eee|electrical\s+and\s+electronics)\b/i },
    { code: "EE", pattern: /\bEE\b/ },
    { code: "IC", pattern: /\b(?:instrumentation(?:\s+and\s+control)?|control\s+and\s+instrumentation)\b|கருவியியல்/i },
    { code: "ME", pattern: /\b(?:mech|mechanical(?:\s+engineering)?)\b|மெக்கானிக்கல்|இயந்திரப்\s*பொறியியல(?:்|ில்|ுக்கு|ை|்?பற்றி)?/i },
    { code: "ME", pattern: /\bME\b/ },
    { code: "CE", pattern: /\b(?:civil|civil\s+engineering)\b|சிவில்/i },
    { code: "CE", pattern: /\bCE\b/ },
    { code: "IT", pattern: /\binformation\s+technology\b/i },
    { code: "IT", pattern: /\bIT\b/ },
    { code: "AD", pattern: /\b(?:ai\s*&?\s*ds|aids|artificial\s+intelligence\s+and\s+data\s+science)\b/i },
  ];
  const matched: string[] = [];
  for (const r of rules) {
    if (r.pattern.test(r.text ?? q)) matched.push(r.code);
  }
  return matched;
}

const CUTOFF_MENTION_RE =
  /\b(cutoff|cut-off|marks?|score|round|allotment|rank|why\s+is\s+this\s+shown|historical)\b|கட்-?ஆஃப்|மதிப்பெண்|சுற்று|ஒதுக்கீடு|தரவரிசை|ஏன்\s*காட்டப்படுகிறது/i;

/**
 * Returns true when the student is specifically asking about coding/programming readiness.
 */
export function isCodingReadinessQuery(
  question: string,
  untrustedContinuity?: UntrustedConversationContext
): boolean {
  const q = toNormalizedMentorText(question).trim();
  if (!q || CUTOFF_MENTION_RE.test(q)) return false;
  if (/\b(coding|programming|without\s+coding|prior\s+coding)\b|கோடிங்|நிரலாக்கம்/i.test(q)) {
    return true;
  }
  const hasCodingOrBranchPrior = untrustedContinuity?.prior_cues.some(
    (c) => c.intent_cue === "BRANCH_EXPLANATION" || c.intent_cue === "CAREER_SOFTWARE_FOLLOWUP"
  );
  return Boolean(
    hasCodingOrBranchPrior &&
      /\b(suit|fit|ready|difficult|hard)\b|தெரியாது|கஷ்டமா|பொருந்தாதா|பொருந்துமா/i.test(q)
  );
}

/**
 * Returns true when the student is asking about branch study scope or branch-vs-branch academic differences
 * rather than historical cutoff / allotment marks.
 */
export function isBranchStudyQuery(question: string): boolean {
  const q = toNormalizedMentorText(question).trim();
  if (!q || CUTOFF_MENTION_RE.test(q)) return false;
  if (/என்ன\s*படிப்ப(?:ார்கள்|ோம்|ேன்|ீர்கள்)|what\s+(?:will\s+i|do\s+(?:you|students))\s+study|பத்தி\s*சொல்லுங்க/i.test(q)) {
    return true;
  }
  if (detectRequestedBranchCodes(q).length > 0 && /\b(?:course|curriculum|learn|learning|application|career|work|job|good\s+(?:choice|option)|worth\s+(?:choosing|taking)|suit|fit|field)\b|என்ன\s*கற்றல்|வேலை|தொழில்|பயன்பாடு|பாடத்திட்டம்|பொருத்தமா|பொருந்துமா|பொருந்தாதா|நல்ல\s*தேர்வ|சரியான\s*தேர்வ/i.test(q)) return true;
  return (
    detectRequestedBranchCodes(q).length >= 2 &&
    /\b(difference|compare|vs)\b|வித்தியாசம்/i.test(q)
  );
}

/**
 * Returns true when the student is asking about coding readiness or branch study scope
 * rather than historical cutoff / allotment marks.
 */
export function isCodingReadinessOrBranchStudyQuery(
  question: string,
  untrustedContinuity?: UntrustedConversationContext
): boolean {
  return isCodingReadinessQuery(question, untrustedContinuity) || isBranchStudyQuery(question);
}

export function buildLlmContextPayload(
  context: BoundedExplanationContext,
  intent: MentorIntent,
  minimizedQuestion: string,
  governedPracticalFacts: readonly GovernedPracticalFact[] = [],
  retrievedKnowledge: readonly GovernedRetrievalGroundingItem[] = [],
  untrustedConversationContext?: UntrustedConversationContext
): LlmContextPayload {
  const omitHistoricalMarks = isCodingReadinessOrBranchStudyQuery(
    minimizedQuestion,
    untrustedConversationContext
  );
  const lookupMark = (item: SelectedEvidenceSummary, targetYear: number): number | null => {
    if (item.evidenceState === "HELD_NEEDS_REVIEW") return null;
    if (targetYear === item.year) return item.observedMinimumMark;
    const res = compareOffering({
      studentCutoff: null,
      year: targetYear,
      stage: "PROVISIONAL_ALLOTMENT",
      round: item.round,
      quota: item.quota,
      community: item.community,
      collegeCode: item.collegeCode,
      programmeCode: item.programmeCode,
      metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
    });
    return res.isHeld ? null : res.historicalMin;
  };

  const availableYears = HISTORICAL_OBSERVATIONS.getAvailableYears().slice().sort((a, b) => a - b);
  const selected_offerings: LlmOfferingContextEntry[] = context.selected_evidence.map((item, idx) => {
    const observed_marks: Record<string, number | null> = {};
    if (!omitHistoricalMarks) {
      for (const yr of availableYears) {
        observed_marks[String(yr)] = lookupMark(item, yr);
      }
    }
    return {
      order: idx + 1,
      college_code: item.collegeCode,
      college_name: item.collegeName,
      district: item.district,
      institution_type: item.institutionType,
      branch_code: item.programmeCode,
      branch_name: item.programmeName,
      evidence_type: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
      is_official_closing_cutoff: false,
      round: item.round,
      quota: item.quota,
      community: item.community,
      evidence_state: item.evidenceState,
      observed_marks,
      hold_notice: item.holdNotice,
    };
  });

  const practical_facts = selectQuestionRelevantPracticalFacts(
    minimizedQuestion,
    intent,
    context,
    governedPracticalFacts
  );

  return {
    intent,
    language: context.language,
    student_question: minimizedQuestion,
    selected_offerings,
    shortlist_order_immutable: context.shortlist_items_selected_by_student,
    ...(practical_facts.length > 0 ? { practical_facts } : {}),
    ...(retrievedKnowledge.length > 0 ? { retrieved_knowledge: retrievedKnowledge } : {}),
    ...(untrustedConversationContext ? { untrusted_conversation_context: untrustedConversationContext } : {}),
    truth_boundary: omitHistoricalMarks
      ? "Branch-study and coding-readiness guidance only; historical cutoff marks are omitted because the student did not ask about cutoffs. Do not decide the branch for the student and do not predict admission or job outcomes."
      : "Derived provisional allotment minimum marks only; not official closing cutoffs, not admission predictions, and final choice order belongs strictly to the student.",
  };
}
