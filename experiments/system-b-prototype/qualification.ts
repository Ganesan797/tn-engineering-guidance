import type { SupportedLanguage } from "../../src/m5/bilingual-copy.ts";
import type {
  AcademicEligibilityContext,
  CommonToolResult,
  QualificationAssertionPolarity,
  QualificationClaim,
  QualificationKind,
  QualificationRecord,
  QualificationStatus,
} from "./types.ts";

export const VALID_QUALIFICATION_KINDS: ReadonlySet<QualificationKind> = new Set([
  "HSC_MATHS_SCIENCE",
  "HSC_BIO_NO_MATH",
  "HSC_COMMERCE_ARTS",
  "DIPLOMA",
  "DEGREE_BSC",
  "ITI",
  "OTHER",
]);

export const VALID_QUALIFICATION_STATUSES: ReadonlySet<QualificationStatus> = new Set([
  "COMPLETED",
  "NOT_COMPLETED",
  "CURRENTLY_STUDYING",
  "UNKNOWN",
]);

export const VALID_QUALIFICATION_POLARITIES: ReadonlySet<QualificationAssertionPolarity> = new Set([
  "ASSERTED",
  "NEGATED",
  "CORRECTION",
  "HYPOTHETICAL",
  "UNCERTAIN",
]);

/**
 * General cross-lingual contradiction detectors ONLY.
 * These NEVER infer a positive COMPLETED qualification or decide eligibility —
 * they only downgrade an unsupported affirmative COMPLETED claim to UNKNOWN
 * when the cited student evidence span itself expresses negation, incompleteness,
 * or current study.
 */
const GENERAL_NEGATION_IN_SPAN_RE =
  /\b(?:not|never|no|without|neither|nor|haven['’]?t|hasn['’]?t|didn['’]?t|don['’]?t|won['’]?t|couldn['’]?t|incomplete|uncompleted|unfin(?:ished)?|drop(?:ped)?\s+out|discontinu(?:ed|e)|still\s+(?:not|pending)|illa|illai|ille|illen)\b|\b(?:mudik+|mudich+|padik+|padich+|pann+|finish|complet)\w*(?:a?la|a?lai|ille|illen|illai)\b|இல்லை|இல்ல|முடிக்கவில்லை|முடிக்கல|பண்ணல|படிக்கவில்லை|தொடரவில்லை/i;

const GENERAL_IN_PROGRESS_IN_SPAN_RE =
  /\b(?:currently\s+(?:studying|pursuing|doing)|still\s+(?:studying|doing)|pursuing|appearing|final\s+year|ongoing|in\s+progress|result[s]?\s+awaited|waiting\s+for\s+result[s]?|padikiren|padikkiren|padichittu\s+irukken|ezhuthuren)\b|படிக்கிறேன்|படிக்கின்றேன்|படித்துக்?\s*கொண்டிருக்கிறேன்|தற்போது\s*படிக்|முடிவு\s*காத்திரு/i;

const GENERAL_HYPOTHETICAL_IN_SPAN_RE =
  /\b(?:if\s+i|suppose|assuming|what\s+if|in\s+case|maybe|might|planning\s+to|thinking\s+of|would\s+i)\b|என்றால்|ஒருவேளை|நினைத்தால்|சப்போஸ்/i;

function normalizeForSpanMatch(text: string): string {
  return text.toLowerCase().replace(/[\s\u200B-\u200D\uFEFF]+/g, " ").trim();
}

export interface QualificationUpdateOutcome {
  readonly qualifications: Readonly<Partial<Record<QualificationKind, QualificationRecord>>>;
  readonly acceptedClaims: readonly QualificationClaim[];
  readonly hypotheticalClaims: readonly QualificationClaim[];
  readonly conflicts: readonly string[];
  readonly derivedAcademicStream: AcademicEligibilityContext | null;
}

export function normalizeQualificationClaims(raw: unknown): QualificationClaim[] {
  if (!Array.isArray(raw)) return [];
  const out: QualificationClaim[] = [];
  for (const item of raw.slice(0, 8)) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const obj = item as Record<string, unknown>;
    const kind = typeof obj.kind === "string" ? obj.kind.trim().toUpperCase() : "";
    const status = typeof obj.status === "string" ? obj.status.trim().toUpperCase() : "";
    const polarity = typeof obj.polarity === "string" ? obj.polarity.trim().toUpperCase() : "UNCERTAIN";
    const evidenceSpan = typeof obj.evidenceSpan === "string" ? obj.evidenceSpan.trim().slice(0, 200) : "";
    if (
      !VALID_QUALIFICATION_KINDS.has(kind as QualificationKind) ||
      !VALID_QUALIFICATION_STATUSES.has(status as QualificationStatus) ||
      !VALID_QUALIFICATION_POLARITIES.has(polarity as QualificationAssertionPolarity)
    ) {
      continue;
    }
    out.push({
      kind: kind as QualificationKind,
      status: status as QualificationStatus,
      polarity: polarity as QualificationAssertionPolarity,
      evidenceSpan,
      explicitCorrection: Boolean(obj.explicitCorrection),
    });
  }
  return out;
}

/**
 * Validates model-proposed qualification claims against the student's actual message.
 * - Requires a supporting verbatim evidenceSpan from rawQuestion.
 * - Treats ungrounded, conflicting, or uncertain claims as UNKNOWN.
 * - Keeps hypothetical claims request-local (never persists them).
 * - Applies explicit corrections cleanly.
 * - Never infers COMPLETED from mere mentions or negative/in-progress evidence spans.
 */
export function validateAndApplyQualificationClaims(input: {
  readonly prior: Readonly<Partial<Record<QualificationKind, QualificationRecord>>>;
  readonly rawClaims: readonly QualificationClaim[] | undefined;
  readonly rawQuestion: string;
  readonly turnNumber: number;
  readonly topicReset: boolean;
}): QualificationUpdateOutcome {
  const next: Partial<Record<QualificationKind, QualificationRecord>> = input.topicReset ? {} : { ...input.prior };
  const normQ = normalizeForSpanMatch(input.rawQuestion);
  const claims = input.rawClaims ?? [];
  const acceptedClaims: QualificationClaim[] = [];
  const hypotheticalClaims: QualificationClaim[] = [];
  const conflicts: string[] = [];

  // Group claims by kind so same-turn contradictions are caught deterministically
  const byKind = new Map<QualificationKind, QualificationClaim[]>();
  for (const claim of claims) {
    const arr = byKind.get(claim.kind) ?? [];
    arr.push(claim);
    byKind.set(claim.kind, arr);
  }

  for (const [kind, kindClaims] of byKind.entries()) {
    const validatedForKind: QualificationClaim[] = [];

    for (const c of kindClaims) {
      const normSpan = normalizeForSpanMatch(c.evidenceSpan);
      const spanGrounded = normSpan.length >= 2 && normQ.includes(normSpan);

      if (!spanGrounded) {
        conflicts.push(`UNGROUNDED_QUALIFICATION_SPAN:${kind}`);
        validatedForKind.push({ ...c, status: "UNKNOWN", polarity: "UNCERTAIN" });
        continue;
      }

      if (c.polarity === "HYPOTHETICAL" || GENERAL_HYPOTHETICAL_IN_SPAN_RE.test(c.evidenceSpan)) {
        hypotheticalClaims.push({ ...c, polarity: "HYPOTHETICAL" });
        continue;
      }

      if (c.polarity === "UNCERTAIN") {
        validatedForKind.push({ ...c, status: "UNKNOWN" });
        continue;
      }

      // Guard: model claimed COMPLETED even though the cited span contains negation or in-progress language
      if (c.status === "COMPLETED") {
        if (GENERAL_NEGATION_IN_SPAN_RE.test(c.evidenceSpan)) {
          conflicts.push(`QUALIFICATION_POLARITY_CONFLICT:${kind}:NEGATED_SPAN_CLAIMED_COMPLETED`);
          validatedForKind.push({ ...c, status: "UNKNOWN", polarity: "UNCERTAIN" });
          continue;
        }
        if (GENERAL_IN_PROGRESS_IN_SPAN_RE.test(c.evidenceSpan)) {
          conflicts.push(`QUALIFICATION_STATUS_CONFLICT:${kind}:IN_PROGRESS_SPAN_CLAIMED_COMPLETED`);
          validatedForKind.push({ ...c, status: "CURRENTLY_STUDYING", polarity: c.polarity });
          continue;
        }
      }

      // Guard: NEGATED polarity cannot leave COMPLETED status active
      if (c.polarity === "NEGATED" && c.status === "COMPLETED") {
        conflicts.push(`QUALIFICATION_POLARITY_CONFLICT:${kind}:NEGATED_MARKED_COMPLETED`);
        validatedForKind.push({ ...c, status: "NOT_COMPLETED" });
        continue;
      }

      validatedForKind.push(c);
    }

    if (validatedForKind.length === 0) continue;

    // Detect conflicting statuses within the same turn (unless an explicitCorrection supersedes)
    const explicitCorrections = validatedForKind.filter((c) => c.explicitCorrection || c.polarity === "CORRECTION");
    const effectiveSet = explicitCorrections.length > 0 ? explicitCorrections : validatedForKind;
    const distinctStatuses = new Set(effectiveSet.map((c) => c.status));

    if (distinctStatuses.size > 1) {
      conflicts.push(`CONFLICTING_QUALIFICATION_CLAIMS:${kind}`);
      next[kind] = {
        kind,
        status: "UNKNOWN",
        evidenceSpan: effectiveSet[0].evidenceSpan,
        updatedAtTurn: input.turnNumber,
      };
      acceptedClaims.push({ ...effectiveSet[0], status: "UNKNOWN", polarity: "UNCERTAIN" });
      continue;
    }

    const chosen = effectiveSet[effectiveSet.length - 1];
    const priorRec = next[kind];
    // Prior confirmed status changed in a later turn without explicit correction -> downgrade to UNKNOWN
    if (
      priorRec &&
      priorRec.status !== "UNKNOWN" &&
      chosen.status !== "UNKNOWN" &&
      priorRec.status !== chosen.status &&
      !(chosen.explicitCorrection || chosen.polarity === "CORRECTION")
    ) {
      conflicts.push(`PRIOR_QUALIFICATION_CONTRADICTION:${kind}:${priorRec.status}->${chosen.status}`);
      next[kind] = {
        kind,
        status: "UNKNOWN",
        evidenceSpan: chosen.evidenceSpan,
        updatedAtTurn: input.turnNumber,
      };
      acceptedClaims.push({ ...chosen, status: "UNKNOWN", polarity: "UNCERTAIN" });
      continue;
    }

    next[kind] = {
      kind,
      status: chosen.status,
      evidenceSpan: chosen.evidenceSpan,
      updatedAtTurn: input.turnNumber,
    };
    acceptedClaims.push(chosen);
  }

  // Derive coarse AcademicEligibilityContext ONLY from confirmed non-UNKNOWN records
  let derivedAcademicStream: AcademicEligibilityContext | null = null;
  if (next.DIPLOMA?.status === "COMPLETED") derivedAcademicStream = "DIPLOMA";
  else if (next.HSC_COMMERCE_ARTS?.status === "COMPLETED" || next.HSC_COMMERCE_ARTS?.status === "CURRENTLY_STUDYING") derivedAcademicStream = "COMMERCE_ARTS";
  else if (next.HSC_BIO_NO_MATH?.status === "COMPLETED" || next.HSC_BIO_NO_MATH?.status === "CURRENTLY_STUDYING") derivedAcademicStream = "BIO_NO_MATH";
  else if (next.HSC_MATHS_SCIENCE?.status === "COMPLETED" || next.HSC_MATHS_SCIENCE?.status === "CURRENTLY_STUDYING") derivedAcademicStream = "MATHS_SCIENCE";

  return {
    qualifications: next,
    acceptedClaims,
    hypotheticalClaims,
    conflicts,
    derivedAcademicStream,
  };
}

export interface EligibilityGateOutcome {
  readonly status: "ALLOW" | "REQUIRE_CLARIFICATION" | "DISCLOSE_UNAVAILABLE";
  readonly forbidPositiveLateralEntryAdvice: boolean;
  readonly forbidPositiveTneaYear1Advice: boolean;
  readonly requiredClarificationQuestion: string | null;
  readonly conflicts: readonly string[];
  readonly hypotheticalOnly: boolean;
  readonly modelConstraints: readonly string[];
  readonly governedEvidenceAvailable: boolean;
}

/**
 * Deterministic eligibility guardrail executed BEFORE explanation generation.
 * Gemini CANNOT override unavailable governed evidence or unconfirmed prerequisites.
 */
export function evaluateEligibilityGate(input: {
  readonly language: SupportedLanguage;
  readonly qualifications: Readonly<Partial<Record<QualificationKind, QualificationRecord>>>;
  readonly hypotheticalClaims: readonly QualificationClaim[];
  readonly conflicts: readonly string[];
  readonly asksEligibilityDecision: boolean;
  readonly toolResults: readonly CommonToolResult[];
}): EligibilityGateOutcome {
  const ta = input.language === "ta";
  const q = input.qualifications;
  const modelConstraints: string[] = [];

  const diplomaStatus: QualificationStatus = q.DIPLOMA?.status ?? "UNKNOWN";
  const bscStatus: QualificationStatus = q.DEGREE_BSC?.status ?? "UNKNOWN";
  const hscMathStatus: QualificationStatus = q.HSC_MATHS_SCIENCE?.status ?? "UNKNOWN";
  const commerceStatus: QualificationStatus = q.HSC_COMMERCE_ARTS?.status ?? "UNKNOWN";
  const bioNoMathStatus: QualificationStatus = q.HSC_BIO_NO_MATH?.status ?? "UNKNOWN";

  const rulesTools = input.toolResults.filter((t) => t.toolName === "get_admission_rules");
  const hasLateralEntryTopic = rulesTools.some((t) => {
    const mp = t.modelProjection as { topics?: readonly string[]; lateralEntryScopeOnly?: boolean };
    return Boolean(mp.lateralEntryScopeOnly) || (mp.topics ?? []).some((x) => /lateral|diploma/i.test(x));
  });
  const governedEvidenceAvailable = rulesTools.length === 0 || rulesTools.some((t) => t.status === "OK" || t.status === "PARTIAL");

  // Positive Lateral Entry eligibility requires CONFIRMED COMPLETED Diploma or B.Sc.
  const lateralPrereqConfirmed = diplomaStatus === "COMPLETED" || bscStatus === "COMPLETED";
  const forbidPositiveLateralEntryAdvice = !lateralPrereqConfirmed;

  // Regular TNEA Year 1 requires Maths/Physics/Chemistry — block positive advice if Commerce/Arts or Bio-no-Math confirmed
  const forbidPositiveTneaYear1Advice =
    commerceStatus === "COMPLETED" ||
    commerceStatus === "CURRENTLY_STUDYING" ||
    bioNoMathStatus === "COMPLETED" ||
    bioNoMathStatus === "CURRENTLY_STUDYING";

  const hypotheticalOnly = input.hypotheticalClaims.length > 0 && Object.keys(q).length === 0;

  if (diplomaStatus === "NOT_COMPLETED") {
    modelConstraints.push("CRITICAL: Student explicitly has NOT completed a Diploma. Do NOT say they qualify for Diploma Lateral Entry direct 2nd year.");
  } else if (diplomaStatus === "CURRENTLY_STUDYING") {
    modelConstraints.push("CRITICAL: Student is CURRENTLY STUDYING a Diploma (not yet completed). Do NOT state confirmed eligibility for Lateral Entry now; explain it requires completion and official DoTE verification.");
  } else if (diplomaStatus === "UNKNOWN" && (hasLateralEntryTopic || input.conflicts.some((c) => c.includes("DIPLOMA")))) {
    modelConstraints.push("CRITICAL: Diploma completion status is UNKNOWN or conflicting. Do NOT assume the student completed a Diploma or claim eligibility for direct 2nd-year Lateral Entry.");
  }

  if (forbidPositiveTneaYear1Advice) {
    modelConstraints.push("CRITICAL: Student's confirmed stream lacks required Maths/Physics/Chemistry for regular TNEA Year 1. Do NOT state they are eligible for regular TNEA B.E./B.Tech Year 1.");
  }

  if (hypotheticalOnly) {
    modelConstraints.push("Student is asking a hypothetical scenario ('what if'). Clearly frame the answer as conditional on meeting official prerequisites; do NOT state confirmed personal eligibility.");
  }

  if (hasLateralEntryTopic) {
    modelConstraints.push("Governed detailed Lateral Entry eligibility clauses, seat availability, and schedules are NOT stored here. State only the verified scope boundary (regular TNEA = Class 12 → Year 1 on tneaonline.org; Diploma/B.Sc. Lateral Entry → Year 2 runs separately via TN DoTE on tndte.gov.in) and direct the student to verify officially.");
  }

  if (hscMathStatus === "COMPLETED" && (diplomaStatus === "NOT_COMPLETED" || diplomaStatus === "UNKNOWN")) {
    modelConstraints.push("Note the confirmed HSC Maths-Science background means regular TNEA Year 1 (tneaonline.org) is the standard channel to check officially — subject to official pass/minimum-mark rules.");
  }

  // Decide gate status
  const hasConflictOnRequested = input.conflicts.some((c) =>
    c.startsWith("QUALIFICATION_POLARITY_CONFLICT") ||
    c.startsWith("CONFLICTING_QUALIFICATION_CLAIMS") ||
    c.startsWith("PRIOR_QUALIFICATION_CONTRADICTION"),
  );

  if (hasConflictOnRequested && input.asksEligibilityDecision) {
    return {
      status: "REQUIRE_CLARIFICATION",
      forbidPositiveLateralEntryAdvice,
      forbidPositiveTneaYear1Advice,
      requiredClarificationQuestion: ta
        ? "தவறான தகுதி வழிகாட்டலைத் தவிர்க்க ஒரு சிறிய தெளிவுபடுத்தல்: நீங்கள் ஏற்கனவே டிப்ளமோ (Diploma) படிப்பை முழுமையாக முடித்துவிட்டீர்களா, இன்னும் படித்துக்கொண்டிருக்கிறீர்களா, அல்லது 12-ஆம் வகுப்பு மட்டுமே முடித்துள்ளீர்களா?"
        : "Just to avoid giving wrong eligibility advice: have you already completed a Diploma, are you currently studying one, or have you only completed Class 12?",
      conflicts: input.conflicts,
      hypotheticalOnly,
      modelConstraints,
      governedEvidenceAvailable,
    };
  }

  if (!governedEvidenceAvailable && input.asksEligibilityDecision) {
    return {
      status: "DISCLOSE_UNAVAILABLE",
      forbidPositiveLateralEntryAdvice,
      forbidPositiveTneaYear1Advice,
      requiredClarificationQuestion: null,
      conflicts: input.conflicts,
      hypotheticalOnly,
      modelConstraints: [
        ...modelConstraints,
        "Governed eligibility rule evidence is UNAVAILABLE for this request. Do NOT invent rules; disclose the gap clearly and direct the student to official portals (tneaonline.org / tndte.gov.in).",
      ],
      governedEvidenceAvailable: false,
    };
  }

  return {
    status: "ALLOW",
    forbidPositiveLateralEntryAdvice,
    forbidPositiveTneaYear1Advice,
    requiredClarificationQuestion: null,
    conflicts: input.conflicts,
    hypotheticalOnly,
    modelConstraints,
    governedEvidenceAvailable,
  };
}
