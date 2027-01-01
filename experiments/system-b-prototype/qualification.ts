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
 * Evaluated at the CLAUSE level for the claimed qualification — NEVER across an
 * unrelated clause negating a different subject (e.g. "Commerce studied, Maths not taken").
 * These detectors can only downgrade an unsupported COMPLETED claim to UNKNOWN /
 * CURRENTLY_STUDYING; they never infer positive eligibility.
 */
const GENERAL_NEGATION_RE =
  /\b(?:not|never|no|without|neither|nor|haven['’]?t|hasn['’]?t|didn['’]?t|don['’]?t|won['’]?t|couldn['’]?t|incomplete|uncompleted|unfin(?:ished)?|drop(?:ped)?\s+out|discontinu(?:ed|e)|still\s+(?:not|pending)|illa|illai|ille|illen)\b|\b(?:mudik+|mudich+|padik+|padich+|pann+|finish|complet)\w*(?:a?la|a?lai|ille|illen|illai)\b|இல்லை|இல்ல|முடிக்கவில்லை|முடிக்கல|பண்ணல|படிக்கவில்லை|தொடரவில்லை/i;

const GENERAL_IN_PROGRESS_RE =
  /\b(?:currently\s+(?:studying|pursuing|doing)|still\s+(?:studying|doing)|pursuing|appearing|final\s+year|ongoing|in\s+progress|result[s]?\s+awaited|waiting\s+for\s+result[s]?|padikiren|padikkiren|padichittu\s+irukken|ezhuthuren)\b|படிக்கிறேன்|படிக்கின்றேன்|படித்துக்?\s*கொண்டிருக்கிறேன்|தற்போது\s*படிக்|முடிவு\s*காத்திரு/i;

const GENERAL_HYPOTHETICAL_RE =
  /\b(?:if\s+i|suppose|assuming|what\s+if|in\s+case|maybe|might|planning\s+to|thinking\s+of|would\s+i)\b|என்றால்|ஒருவேளை|நினைத்தால்|சப்போஸ்|முடித்திருந்தால்/i;

const GENERAL_THIRD_PERSON_RE =
  /\b(?:my\s+(?:friend|brother|sister|cousin|classmate|neighbour|neighbor)|someone|a\s+student|for\s+my\s+friend)\b|என்\s*(?:நண்பர்|தோழி|தம்பி|தங்கை|அண்ணன்|அக்கா|உறவினர்)|ஒருவர்/i;

const QUALIFICATION_CUE_RE: Readonly<Record<QualificationKind, RegExp>> = {
  HSC_MATHS_SCIENCE: /\b(?:12th|hsc|plus\s*two|maths|math|physics|chemistry|mpc|computer\s*science)\b|12[- ]?(?:ஆம்|ம்)|கணிதம்|இயற்பியல்|வேதியியல்/i,
  HSC_BIO_NO_MATH: /\b(?:bio(?:logy)?|pure\s*science|botany|zoology)\b|உயிரியல்/i,
  HSC_COMMERCE_ARTS: /\b(?:commerce|accountancy|arts|history|economics)\b|வணிகவியல்|கணக்குப்பதிவியல்|கலை/i,
  DIPLOMA: /\b(?:diploma|polytechnic)\b|டிப்ளமோ|பாலிடெக்னிக்/i,
  DEGREE_BSC: /\b(?:b\.?\s*sc|bachelor|degree)\b|பி\.?எஸ்சி|இளங்கலை|பட்டப்படிப்பு/i,
  ITI: /\b(?:iti|trade\s*certificate|vocational\s*trade)\b|ஐ\.?டி\.?ஐ|தொழிற்பயிற்சி/i,
  OTHER: /.+/i,
};

const SUBJECT_ABSENCE_TOKENS_RE =
  /\b(?:math[s]?|physics|chemistry|biology|bio|computer\s*science)\b|கணிதம்|இயற்பியல்|வேதியியல்|உயிரியல்/i;

const QUALIFICATION_LABEL: Readonly<Record<QualificationKind, { en: string; ta: string }>> = {
  HSC_MATHS_SCIENCE: { en: "Class 12 Maths / Science stream", ta: "12-ஆம் வகுப்பு கணிதம் / அறிவியல் பிரிவு" },
  HSC_BIO_NO_MATH: { en: "Class 12 Biology (without Maths) stream", ta: "12-ஆம் வகுப்பு உயிரியல் (கணிதம் இல்லாமல்) பிரிவு" },
  HSC_COMMERCE_ARTS: { en: "Class 12 Commerce / Arts stream", ta: "12-ஆம் வகுப்பு வணிகவியல் / கலைப் பிரிவு" },
  DIPLOMA: { en: "Polytechnic Diploma", ta: "டிப்ளமோ (Diploma)" },
  DEGREE_BSC: { en: "B.Sc. / Undergraduate degree", ta: "B.Sc. / இளங்கலைப் பட்டம்" },
  ITI: { en: "ITI / trade qualification", ta: "ITI / தொழிற்பயிற்சி தகுதி" },
  OTHER: { en: "educational qualification", ta: "கல்வித் தகுதி" },
};

function normalizeForSpanMatch(text: string): string {
  return text.toLowerCase().replace(/[\s\u200B-\u200D\uFEFF]+/g, " ").trim();
}

function splitClauses(span: string): string[] {
  return span
    .split(/[,;.\n]+|\s+(?:but|however|whereas|while|although|yet)\s+|\s*(?:ஆனால்|ஆனாலும்|மற்றும்)\s*/i)
    .map((c) => c.trim())
    .filter(Boolean);
}

/**
 * Checks whether a negation marker inside `span` actually applies to `kind`
 * (and NOT to an unrelated subject-absence clause such as "Maths/Physics not taken"
 * inside a Commerce/Arts or Bio-no-Math statement).
 */
export function evaluateClausePolarityForKind(
  span: string,
  kind: QualificationKind,
): { readonly negated: boolean; readonly inProgress: boolean } {
  const clauses = splitClauses(span);
  const cue = QUALIFICATION_CUE_RE[kind];
  const matchedClauses = clauses.filter((c) => cue.test(c));
  const targetClauses = matchedClauses.length > 0 ? matchedClauses : clauses;

  let negated = false;
  let inProgress = false;

  for (const clause of targetClauses) {
    if (GENERAL_IN_PROGRESS_RE.test(clause)) {
      inProgress = true;
    }
    if (!GENERAL_NEGATION_RE.test(clause)) continue;

    // A clause negating ONLY missing HSC subjects (e.g. "no Maths/Physics" or "without Maths")
    // does NOT negate completion of Commerce/Arts or Bio-no-Math!
    if (
      (kind === "HSC_COMMERCE_ARTS" || kind === "HSC_BIO_NO_MATH") &&
      SUBJECT_ABSENCE_TOKENS_RE.test(clause) &&
      !/\b(?:commerce|accountancy|arts|history|economics|bio(?:logy)?)\b|வணிகவியல்|கணக்குப்பதிவியல்|உயிரியல்/i.test(clause)
    ) {
      continue;
    }
    negated = true;
  }

  return { negated, inProgress };
}

export interface QualificationUpdateOutcome {
  readonly qualifications: Readonly<Partial<Record<QualificationKind, QualificationRecord>>>;
  readonly acceptedClaims: readonly QualificationClaim[];
  readonly hypotheticalClaims: readonly QualificationClaim[];
  readonly thirdPersonClaims: readonly QualificationClaim[];
  readonly conflicts: readonly string[];
  readonly conflictKinds: readonly QualificationKind[];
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
 * Validates model-proposed qualification claims against the student's actual message
 * AND previously confirmed public qualification state:
 * - Current-turn claims require a supporting verbatim evidenceSpan from rawQuestion.
 * - Previously confirmed public state echoed on a follow-up turn is PRESERVED (never flagged ungrounded).
 * - Negation is evaluated at the CLAUSE level for the claimed qualification (never cross-contaminating subjects).
 * - Hypothetical and third-person examples NEVER persist to the student's personal state.
 * - Unresolved conflicts downgrade ONLY the conflicting qualification to UNKNOWN.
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
  const thirdPersonClaims: QualificationClaim[] = [];
  const conflicts: string[] = [];
  const conflictKindsSet = new Set<QualificationKind>();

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
      const spanGroundedInCurrentTurn = normSpan.length >= 2 && normQ.includes(normSpan);

      // Distinguish echoed previously confirmed state from an invented current-turn span
      const priorRec = input.topicReset ? undefined : input.prior[kind];
      const matchesPriorConfirmed =
        Boolean(priorRec) &&
        priorRec!.status !== "UNKNOWN" &&
        !c.explicitCorrection &&
        c.polarity !== "CORRECTION" &&
        (normSpan === normalizeForSpanMatch(priorRec!.evidenceSpan) ||
          (priorRec!.status === c.status && !spanGroundedInCurrentTurn));

      if (!spanGroundedInCurrentTurn && matchesPriorConfirmed) {
        // Keep previously confirmed state cleanly without flagging ungrounded!
        continue;
      }

      if (!spanGroundedInCurrentTurn) {
        conflicts.push(`UNGROUNDED_QUALIFICATION_SPAN:${kind}`);
        conflictKindsSet.add(kind);
        validatedForKind.push({ ...c, status: "UNKNOWN", polarity: "UNCERTAIN" });
        continue;
      }

      if (c.polarity === "HYPOTHETICAL" || GENERAL_HYPOTHETICAL_RE.test(c.evidenceSpan)) {
        hypotheticalClaims.push({ ...c, polarity: "HYPOTHETICAL" });
        continue;
      }

      if (GENERAL_THIRD_PERSON_RE.test(c.evidenceSpan)) {
        thirdPersonClaims.push({ ...c, polarity: "HYPOTHETICAL" });
        continue;
      }

      if (c.polarity === "UNCERTAIN") {
        validatedForKind.push({ ...c, status: "UNKNOWN" });
        continue;
      }

      const clausePolarity = evaluateClausePolarityForKind(c.evidenceSpan, kind);

      if (c.status === "COMPLETED") {
        if (clausePolarity.negated) {
          conflicts.push(`QUALIFICATION_POLARITY_CONFLICT:${kind}:NEGATED_SPAN_CLAIMED_COMPLETED`);
          conflictKindsSet.add(kind);
          validatedForKind.push({ ...c, status: "UNKNOWN", polarity: "UNCERTAIN" });
          continue;
        }
        if (clausePolarity.inProgress) {
          conflicts.push(`QUALIFICATION_STATUS_CONFLICT:${kind}:IN_PROGRESS_SPAN_CLAIMED_COMPLETED`);
          validatedForKind.push({ ...c, status: "CURRENTLY_STUDYING", polarity: c.polarity });
          continue;
        }
      }

      if (c.polarity === "NEGATED" && c.status === "COMPLETED") {
        conflicts.push(`QUALIFICATION_POLARITY_CONFLICT:${kind}:NEGATED_MARKED_COMPLETED`);
        conflictKindsSet.add(kind);
        validatedForKind.push({ ...c, status: "NOT_COMPLETED" });
        continue;
      }

      validatedForKind.push(c);
    }

    if (validatedForKind.length === 0) continue;

    const explicitCorrections = validatedForKind.filter((c) => c.explicitCorrection || c.polarity === "CORRECTION");
    const effectiveSet = explicitCorrections.length > 0 ? explicitCorrections : validatedForKind;
    const distinctStatuses = new Set(effectiveSet.map((c) => c.status));

    if (distinctStatuses.size > 1) {
      conflicts.push(`CONFLICTING_QUALIFICATION_CLAIMS:${kind}`);
      conflictKindsSet.add(kind);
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
    if (
      priorRec &&
      priorRec.status !== "UNKNOWN" &&
      chosen.status !== "UNKNOWN" &&
      priorRec.status !== chosen.status &&
      !(chosen.explicitCorrection || chosen.polarity === "CORRECTION")
    ) {
      conflicts.push(`PRIOR_QUALIFICATION_CONTRADICTION:${kind}:${priorRec.status}->${chosen.status}`);
      conflictKindsSet.add(kind);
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
    thirdPersonClaims,
    conflicts,
    conflictKinds: [...conflictKindsSet],
    derivedAcademicStream,
  };
}

export function buildQualificationClarification(
  language: SupportedLanguage,
  conflictKinds: readonly QualificationKind[],
): string {
  const ta = language === "ta";
  const kinds = conflictKinds.length > 0 ? conflictKinds : ["OTHER" as QualificationKind];
  const labels = kinds.map((k) => (ta ? QUALIFICATION_LABEL[k].ta : QUALIFICATION_LABEL[k].en));
  const joined = labels.join(ta ? " மற்றும் " : " and ");
  if (kinds.length === 1 && kinds[0] === "DIPLOMA") {
    return ta
      ? "தவறான தகுதி வழிகாட்டலைத் தவிர்க்க ஒரு சிறிய தெளிவுபடுத்தல்: நீங்கள் ஏற்கனவே டிப்ளமோ (Diploma) படிப்பை முழுமையாக முடித்துவிட்டீர்களா, இன்னும் படித்துக்கொண்டிருக்கிறீர்களா, அல்லது 12-ஆம் வகுப்பு மட்டுமே முடித்துள்ளீர்களா?"
      : "Just to avoid giving wrong eligibility advice: have you already completed a Diploma, are you currently studying one, or have you only completed Class 12?";
  }
  return ta
    ? `தவறான தகுதி வழிகாட்டலைத் தவிர்க்க ஒரு சிறிய தெளிவுபடுத்தல்: உங்கள் ${joined} குறித்த தற்போதைய நிலை என்ன (முடித்துவிட்டீர்களா, தற்போது படிக்கிறீர்களா, அல்லது படிக்கவில்லையா)?`
    : `Just to avoid giving wrong eligibility advice: could you confirm your current status for ${joined} (completed, currently studying, or not taken)?`;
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
  readonly conflictKinds?: readonly QualificationKind[];
  readonly asksEligibilityDecision: boolean;
  readonly toolResults: readonly CommonToolResult[];
}): EligibilityGateOutcome {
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

  const lateralPrereqConfirmed = diplomaStatus === "COMPLETED" || bscStatus === "COMPLETED";
  const forbidPositiveLateralEntryAdvice = !lateralPrereqConfirmed;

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
    modelConstraints.push("Student is asking a hypothetical scenario ('what if') or third-person example. Frame the answer conditionally; do NOT state confirmed personal eligibility.");
  }

  if (hasLateralEntryTopic) {
    modelConstraints.push("Governed detailed Lateral Entry eligibility clauses, seat availability, and schedules are NOT stored here. State only the verified scope boundary (regular TNEA = Class 12 → Year 1 on tneaonline.org; Diploma/B.Sc. Lateral Entry → Year 2 runs separately via TN DoTE on tndte.gov.in) and direct the student to verify officially.");
  }

  if (hscMathStatus === "COMPLETED" && (diplomaStatus === "NOT_COMPLETED" || diplomaStatus === "UNKNOWN")) {
    modelConstraints.push("Note the confirmed HSC Maths-Science background means regular TNEA Year 1 (tneaonline.org) is the standard channel to check officially — subject to official pass/minimum-mark rules.");
  }

  const hasConflictOnRequested = input.conflicts.some((c) =>
    c.startsWith("QUALIFICATION_POLARITY_CONFLICT") ||
    c.startsWith("CONFLICTING_QUALIFICATION_CLAIMS") ||
    c.startsWith("PRIOR_QUALIFICATION_CONTRADICTION"),
  );

  if (hasConflictOnRequested && input.asksEligibilityDecision) {
    const inferredKinds = input.conflictKinds && input.conflictKinds.length > 0
      ? input.conflictKinds
      : [...new Set(
          input.conflicts
            .map((c) => c.split(":")[1])
            .filter((k): k is QualificationKind => VALID_QUALIFICATION_KINDS.has(k as QualificationKind)),
        )];
    return {
      status: "REQUIRE_CLARIFICATION",
      forbidPositiveLateralEntryAdvice,
      forbidPositiveTneaYear1Advice,
      requiredClarificationQuestion: buildQualificationClarification(input.language, inferredKinds),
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
