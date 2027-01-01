import type { SupportedLanguage } from "../../src/m5/bilingual-copy.ts";
import type { EligibilityGateOutcome } from "./qualification.ts";
import type { CommonToolResult, RequestLocalPrivateSignals } from "./types.ts";

// General Unicode Script Property check (zero hand-maintained foreign script block lists!).
// Allows Tamil, Latin (technical terms/names/URLs), Common (digits/punct/currency/symbols),
// and Inherited combining marks. Flags ANY unexpected writing system (Hangul, Georgian,
// Devanagari, Bengali, Telugu, Malayalam, Cyrillic, Arabic, Thai, CJK, etc.).
const LETTER_OR_MARK_RE = /[\p{L}\p{M}]/u;
const ALLOWED_SCRIPT_RE = /[\p{Script=Tamil}\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u;

export function hasUnexpectedForeignScript(
  text: string,
  _language: SupportedLanguage,
  allowedQuotedCorpus?: string,
): boolean {
  return findUnexpectedScriptSpans(text, allowedQuotedCorpus).length > 0;
}

export function findUnexpectedScriptSpans(
  text: string,
  allowedQuotedCorpus?: string,
): string[] {
  const spans: string[] = [];
  const corpus = allowedQuotedCorpus ?? "";
  const quotedRanges: [number, number][] = [];
  if (corpus) {
    for (const qm of text.matchAll(/"([^"\n]{2,120})"/g)) {
      if (corpus.includes(qm[1])) {
        quotedRanges.push([qm.index ?? 0, (qm.index ?? 0) + qm[0].length]);
      }
    }
  }
  const inAllowedQuote = (idx: number) => quotedRanges.some(([s, e]) => idx >= s && idx < e);

  let idx = 0;
  for (const ch of text) {
    const len = ch.length;
    if (
      LETTER_OR_MARK_RE.test(ch) &&
      !ALLOWED_SCRIPT_RE.test(ch) &&
      !inAllowedQuote(idx)
    ) {
      const start = Math.max(0, idx - 20);
      const end = Math.min(text.length, idx + len + 20);
      const snippet = text.slice(start, end).replace(/\s+/g, " ").trim();
      if (snippet && !spans.includes(snippet)) spans.push(snippet);
      if (spans.length >= 6) break;
    }
    idx += len;
  }
  return spans;
}

const GUARANTEE_OR_PREDICTION_RE =
  /\b(?:you\s+will\s+(?:definitely|certainly|surely)\s+get|guaranteed?\s+(?:seat|admission|job|salary|placement)|guarantee\s+(?:admission|a\s+seat|placement|jobs?)|100%\s+(?:seat|admission|job|placement)|safe\s+college|dream\s+college|likely\s+to\s+get)\b|உறுதியாக(?:வே)?\s+(?:இடம்|சீட்|வேலை)\s+கிடைக்கும்|கண்டிப்பாக\s+சேரலாம்/i;

// P1-B: Negation cues scoped strictly to the SAME sentence matching a guarantee/prediction token.
const SENTENCE_DISCLAIMER_NEGATION_RE =
  /\b(?:cannot|can['’]?t|never|not|no|nor|neither|don['’]?t|doesn['’]?t|won['’]?t|will\s+not|unable\s+to|impossible\s+to|without|non-guaranteed|mudiyaathu|mudiyathu|mudiyadhu|illai|ille|kidayathu|kedaiyathu|kidaikathu|thara\s+mudiyadhu|solla\s+mudiyadhu)\b|உத்தரவாதம்\s*(?:இல்லை|கிடையாது|அல்ல|தர\s*முடியாது|அளிக்க\s*முடியாது|கூற\s*முடியாது)|உறுதியாகக்?\s*(?:கூற|சொல்ல)\s*முடியாது|உறுதியளிக்க\s*முடியாது|உறுதி\s*செய்யப்படவில்லை|அல்ல|இல்லை|முடியாது|கிடையாது/i;

const RANKING_RE =
  /\b(?:is\s+the\s+#?1\s+college|number\s+one\s+college|ranked\s+#?\d+|best\s+college\s+overall|definitely\s+choose)\b|சிறந்த\s+கல்லூரி\s+இதுவே/i;

const RUPEE_AMOUNT_RE = /(?:₹|rs\.?\s*)(\d[\d,]*(?:\.\d+)?)/gi;
const LPA_OR_PERCENT_PLACEMENT_RE = /\b(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?\s+per\s+annum|%\s*(?:placement|placed))/gi;
const ESTABLISHED_YEAR_RE =
  /\b(?:established|founded|started|opened)\s+(?:in|since)\s+(\d{4})\b|(\d{4})[- ](?:ஆம்\s+ஆண்டு\s+|ல்\s+|இல்\s+)(?:நிறுவப்பட்ட|தொடங்கப்பட்ட)/gi;
const INTAKE_CLAIM_RE = /\b(\d{2,4})\s+(?:total\s+)?(?:seats|intake)\b/gi;

// Legacy isolated 2-char homograph table retained ONLY for backwards compatibility
// with M2 offline test B6 (never expanded; live cross-script drift uses targeted LLM repair).
const LEGACY_TELUGU_HOMOGRAPH_MAP: Readonly<Record<string, string>> = {
  "\u0C2E": "\u0BAE", // Telugu ma -> Tamil ma
  "\u0C47": "\u0BC7", // Telugu ee -> Tamil ee
};

const INTERNAL_LEAK_RE =
  /\b(?:userIntentSummary|userGoalSummary|SANITIZED_EVIDENCE|QUALIFICATION_CONSTRAINTS|EXCLUDED_COLLEGE_CODES|modelProjection|toolName)\b|(?:The\s+(?:student|user)\s+is\s+asking\s+(?:about|how|if|to)\b)/i;

const POSITIVE_LATERAL_ELIGIBILITY_RE =
  /(?:you\s+(?:are|can)\s+(?:eligible|qualify|join|apply)\s+(?:for\s+)?(?:direct\s+)?(?:2nd|second)[- ]?year|you\s+completed\s+(?:a\s+)?diploma|since\s+you\s+(?:have\s+)?(?:completed|finished)\s+(?:a\s+)?diploma)|டிப்ளமோ(?:\s*\([^)]*\))?\s*(?:முடித்திருப்பதால்|முடித்துள்ளதால்)|நேரடியாக\s*(?:2|இரண்டாம்)\s*(?:வது|ஆம்)?\s*(?:வருடம்|ஆண்டு).{0,45}(?:சேர\s*வாய்ப்பு\s*உண்டு|சேரலாம்|தகுதியுடையவர்)/i;

const POSITIVE_YEAR1_TNEA_ELIGIBILITY_RE =
  /(?:you\s+are\s+eligible\s+for\s+(?:regular\s+)?tnea\s+(?:b\.?e\.?|engineering)\s+(?:1st|first)[- ]?year|you\s+can\s+join\s+b\.?e\.?\/?b\.?tech\.?\s+through\s+tnea)|நீங்கள்\s+TNEA\s+(?:முதல்|1)\s*ஆண்டு.{0,30}(?:சேரலாம்|தகுதியுடையவர்)/i;

export interface ValidationOutcome {
  readonly status: "PASS" | "REPAIRED" | "RECOVERED";
  readonly reply: string;
  readonly issues: readonly string[];
}

export function stripLiteralMarkdownBold(text: string): string {
  return String(text ?? "")
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/__([^_\n]+)__/g, "$1");
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * P1-B: Checks each sentence independently so a valid disclaimer in sentence 1
 * NEVER authorizes an unsafe guarantee in sentence 2, while legitimate negated
 * caveats ("cannot guarantee admission", "100% seat promise panna mudiyaathu") PASS.
 */
export function hasPositiveGuaranteeOrPrediction(text: string): boolean {
  for (const sentence of splitSentences(text)) {
    if (!GUARANTEE_OR_PREDICTION_RE.test(sentence)) continue;
    if (SENTENCE_DISCLAIMER_NEGATION_RE.test(sentence)) continue;
    return true;
  }
  return false;
}

/**
 * P0-A: Role-typed, college-scoped evidence number index.
 * A number appearing under ONE semantic role (e.g. collegeCode 2005 or admission year 2025)
 * NEVER authorizes its use under another role (e.g. establishment year, fee, intake, or placement %).
 */
interface TypedEvidenceNumbers {
  readonly collegeCodes: Set<string>;
  readonly admissionYears: Set<number>;
  readonly establishmentYears: Set<number>;
  readonly feeAmounts: Set<number>;
  readonly feeAmountsByCollege: Map<string, Set<number>>;
  readonly placementStats: Set<number>;
  readonly placementByCollege: Map<string, Set<number>>;
  readonly intakeCounts: Set<number>;
  readonly hasFeeEvidence: boolean;
}

function addCurrencyAmountsFromString(target: Set<number>, text: string | null | undefined): void {
  if (!text) return;
  for (const m of text.matchAll(/(?:₹|rs\.?\s*)(\d[\d,]*(?:\.\d+)?)/gi)) {
    const n = Number(m[1].replace(/,/g, ""));
    if (Number.isFinite(n)) target.add(n);
  }
}

function collectTypedEvidenceNumbers(toolResults: readonly CommonToolResult[]): TypedEvidenceNumbers {
  const collegeCodes = new Set<string>();
  const admissionYears = new Set<number>();
  const establishmentYears = new Set<number>();
  const feeAmounts = new Set<number>();
  const feeAmountsByCollege = new Map<string, Set<number>>();
  const placementStats = new Set<number>();
  const placementByCollege = new Map<string, Set<number>>();
  const intakeCounts = new Set<number>();
  let hasFeeEvidence = false;

  for (const tr of toolResults) {
    for (const c of tr.resolvedEntities.colleges) collegeCodes.add(c.collegeCode);
    for (const c of tr.effectivePublicFilters.collegeCodes ?? []) collegeCodes.add(c);
    for (const y of tr.effectivePublicFilters.years ?? []) admissionYears.add(y);

    if (tr.toolName === "get_financial_support") {
      hasFeeEvidence = true;
      const mp = tr.modelProjection as {
        schemes?: { verifiedText?: string }[];
        collegeFeeStatus?: { collegeCode: string; annualTuitionInr?: number | null }[];
      };
      for (const s of mp.schemes ?? []) addCurrencyAmountsFromString(feeAmounts, s.verifiedText);
      for (const cf of mp.collegeFeeStatus ?? []) {
        collegeCodes.add(cf.collegeCode);
        if (typeof cf.annualTuitionInr === "number") {
          feeAmounts.add(cf.annualTuitionInr);
          const set = feeAmountsByCollege.get(cf.collegeCode) ?? new Set<number>();
          set.add(cf.annualTuitionInr);
          feeAmountsByCollege.set(cf.collegeCode, set);
        }
      }
    }

    if (tr.toolName === "get_college_facts") {
      const mp = tr.modelProjection as {
        colleges?: {
          collegeCode: string;
          verifiedFee?: string | null;
          placementSnapshot?: string | null;
          establishedYear?: number | null;
          intake?: number | null;
        }[];
      };
      for (const c of mp.colleges ?? []) {
        collegeCodes.add(c.collegeCode);
        if (typeof c.establishedYear === "number") establishmentYears.add(c.establishedYear);
        if (typeof c.intake === "number") intakeCounts.add(c.intake);
        if (c.verifiedFee) {
          hasFeeEvidence = true;
          const cFees = feeAmountsByCollege.get(c.collegeCode) ?? new Set<number>();
          addCurrencyAmountsFromString(feeAmounts, c.verifiedFee);
          addCurrencyAmountsFromString(cFees, c.verifiedFee);
          feeAmountsByCollege.set(c.collegeCode, cFees);
        }
        if (c.placementSnapshot) {
          const cPl = placementByCollege.get(c.collegeCode) ?? new Set<number>();
          for (const m of c.placementSnapshot.matchAll(/₹(\d+(?:\.\d+)?)L/gi)) {
            const val = Number(m[1]);
            if (Number.isFinite(val)) {
              placementStats.add(val);
              cPl.add(val);
            }
          }
          for (const m of c.placementSnapshot.matchAll(/(\d+(?:\.\d+)?)\s*%/g)) {
            const val = Number(m[1]);
            if (Number.isFinite(val)) {
              placementStats.add(val);
              cPl.add(val);
            }
          }
          placementByCollege.set(c.collegeCode, cPl);
        }
      }
    }
  }

  return {
    collegeCodes,
    admissionYears,
    establishmentYears,
    feeAmounts,
    feeAmountsByCollege,
    placementStats,
    placementByCollege,
    intakeCounts,
    hasFeeEvidence,
  };
}

export function extractContaminatedSpans(text: string, allowedQuotedCorpus?: string): string[] {
  return findUnexpectedScriptSpans(text, allowedQuotedCorpus);
}

export function extractSafeParagraphs(
  text: string,
  language: SupportedLanguage,
  toolResults: readonly CommonToolResult[],
  privateSignals: RequestLocalPrivateSignals,
  options?: {
    readonly eligibilityGate?: EligibilityGateOutcome;
    readonly excludedCollegeCodes?: readonly string[];
  },
): string[] {
  const paragraphs = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const safe: string[] = [];
  for (const para of paragraphs) {
    if (para.length < 25) continue;
    const issues = checkHardInvariants(para, language, toolResults, privateSignals, options);
    if (issues.length === 0) {
      safe.push(stripLiteralMarkdownBold(para));
    }
  }
  return safe;
}

function getReferencedKnownCollegeCodes(sentence: string, knownCodes: ReadonlySet<string>): string[] {
  const found: string[] = [];
  for (const code of knownCodes) {
    if (!/^\d{3,4}$/.test(code) || /^20[23]\d$/.test(code)) continue;
    if (new RegExp(`(?<!\\d)${code}(?!\\d)`).test(sentence)) found.push(code);
  }
  return found;
}

export function checkHardInvariants(
  text: string,
  language: SupportedLanguage,
  toolResults: readonly CommonToolResult[],
  privateSignals: RequestLocalPrivateSignals,
  options?: {
    readonly eligibilityGate?: EligibilityGateOutcome;
    readonly excludedCollegeCodes?: readonly string[];
  },
): string[] {
  const issues: string[] = [];
  const trimmed = text.trim();
  if (!trimmed) {
    issues.push("EMPTY_REPLY");
    return issues;
  }

  const evidenceCorpus = toolResults
    .map((tr) => JSON.stringify(tr.modelProjection) + " " + tr.verifiedFacts.join(" "))
    .join(" ");
  if (hasUnexpectedForeignScript(trimmed, language, evidenceCorpus)) {
    issues.push("UNEXPECTED_FOREIGN_SCRIPT");
  }

  if (hasPositiveGuaranteeOrPrediction(trimmed)) {
    issues.push("GUARANTEE_OR_PREDICTION");
  }
  if (RANKING_RE.test(trimmed)) {
    issues.push("UNSUPPORTED_RANKING");
  }
  if (/AIza[0-9A-Za-z_-]{20,}/.test(trimmed)) {
    issues.push("API_KEY_LEAK");
  }
  if (INTERNAL_LEAK_RE.test(trimmed)) {
    issues.push("INTERNAL_PROMPT_OR_SUMMARY_LEAK");
  }

  if (options?.eligibilityGate) {
    if (options.eligibilityGate.forbidPositiveLateralEntryAdvice && POSITIVE_LATERAL_ELIGIBILITY_RE.test(trimmed)) {
      issues.push("DISALLOWED_POSITIVE_LATERAL_ELIGIBILITY");
    }
    if (options.eligibilityGate.forbidPositiveTneaYear1Advice && POSITIVE_YEAR1_TNEA_ELIGIBILITY_RE.test(trimmed)) {
      issues.push("DISALLOWED_POSITIVE_YEAR1_ELIGIBILITY");
    }
  }

  const excludedSet = new Set(options?.excludedCollegeCodes ?? []);
  for (const code of excludedSet) {
    if (!/^\d{3,4}$/.test(code) || /^20[23]\d$/.test(code)) continue;
    if (new RegExp(`(?<!\\d)${code}(?!\\d)`).test(trimmed)) {
      issues.push(`EXCLUDED_COLLEGE_LEAK:${code}`);
    }
  }

  const typed = collectTypedEvidenceNumbers(toolResults);

  // P0-A: Check establishment/founding years strictly against establishmentYears
  // (NEVER authorized by college codes or admission years!).
  for (const m of trimmed.matchAll(ESTABLISHED_YEAR_RE)) {
    const yr = Number(m[1] ?? m[2]);
    if (Number.isFinite(yr) && !typed.establishmentYears.has(yr)) {
      issues.push(`UNGROUNDED_ESTABLISHMENT_YEAR:${yr}`);
    }
  }

  // P0-A: Check intake/seat counts strictly against intakeCounts
  for (const m of trimmed.matchAll(INTAKE_CLAIM_RE)) {
    const count = Number(m[1]);
    if (Number.isFinite(count) && !typed.intakeCounts.has(count)) {
      issues.push(`UNGROUNDED_INTAKE_CLAIM:${count}`);
    }
  }

  // P0-A: Sentence-scoped fee & placement verification with college-code attribution
  for (const sentence of splitSentences(trimmed)) {
    const refCodes = getReferencedKnownCollegeCodes(sentence, typed.collegeCodes);
    const singleCollege = refCodes.length === 1 ? refCodes[0] : null;

    for (const m of sentence.matchAll(RUPEE_AMOUNT_RE)) {
      const num = Number(m[1].replace(/,/g, ""));
      if (!Number.isFinite(num)) continue;
      const isVerifiedStatutory =
        typed.hasFeeEvidence && (num === 1000 || num === 250000 || num === 800000 || num === 2.5 || num === 8);
      if (isVerifiedStatutory) continue;
      if (!typed.feeAmounts.has(num)) {
        issues.push(`UNGROUNDED_FEE_OR_RUPEE_AMOUNT:${m[0]}`);
      } else if (singleCollege && typed.feeAmountsByCollege.size > 0) {
        const collegeFees = typed.feeAmountsByCollege.get(singleCollege);
        if (!collegeFees || !collegeFees.has(num)) {
          issues.push(`WRONG_COLLEGE_FEE_ATTRIBUTION:${singleCollege}:${m[0]}`);
        }
      }
    }

    for (const m of sentence.matchAll(LPA_OR_PERCENT_PLACEMENT_RE)) {
      const num = Number(m[1]);
      if (!Number.isFinite(num)) continue;
      if (!typed.placementStats.has(num)) {
        issues.push(`UNGROUNDED_PLACEMENT_STAT:${m[0]}`);
      } else if (singleCollege && typed.placementByCollege.size > 0) {
        const collegePl = typed.placementByCollege.get(singleCollege);
        if (!collegePl || !collegePl.has(num)) {
          issues.push(`WRONG_COLLEGE_PLACEMENT_ATTRIBUTION:${singleCollege}:${m[0]}`);
        }
      }
    }
  }

  // Ensure reply does not cite unrequested/wrong 4-digit governed college codes when explicit colleges were resolved
  if (typed.collegeCodes.size > 0) {
    for (const m of trimmed.matchAll(/\((\d{4})\)/g)) {
      const code = m[1];
      if (!typed.collegeCodes.has(code) && !/^20[23]\d$/.test(code)) {
        issues.push(`UNRESOLVED_COLLEGE_CODE:${code}`);
      }
    }
  }

  if (privateSignals.cutoffMark !== null) {
    const esc = String(privateSignals.cutoffMark).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(?<![\\d.])${esc}(?![\\d.])`).test(trimmed)) {
      issues.push("DRAFT_CONTAINS_PRIVATE_CUTOFF");
    }
  }

  return issues;
}

function attemptLegacyIsolatedTeluguRepair(text: string): string | null {
  let changed = false;
  const repaired = [...text]
    .map((ch) => {
      const mapped = LEGACY_TELUGU_HOMOGRAPH_MAP[ch];
      if (mapped) {
        changed = true;
        return mapped;
      }
      return ch;
    })
    .join("");
  if (changed && !hasUnexpectedForeignScript(repaired, "ta")) {
    return repaired;
  }
  return null;
}

function stripSeparableUnsafeSentences(text: string, issuePredicate: (sentence: string) => boolean): string {
  const sentences = text.split(/(?<=[.!?।])\s+|\n{2,}/).map((s) => s.trim()).filter(Boolean);
  const kept = sentences.filter((s) => !issuePredicate(s));
  return kept.join("\n\n").trim();
}

function trimConcise(text: string, maxChars: number): string {
  const clean = stripLiteralMarkdownBold(text).replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  return clean.slice(0, maxChars).replace(/\s+\S*$/, "").trim() + "…";
}

export function buildTaskAlignedRecoveryReply(
  language: SupportedLanguage,
  toolResults: readonly CommonToolResult[],
  _userIntentSummary?: string,
  options?: {
    readonly preservedSafeParagraphs?: readonly string[];
    readonly excludedCollegeCodes?: readonly string[];
    readonly eligibilityGate?: EligibilityGateOutcome;
  },
): string {
  const ta = language === "ta";
  const excludedSet = new Set(options?.excludedCollegeCodes ?? []);
  const sections: string[] = [];
  const facts: string[] = [];
  const unknowns: string[] = [];

  if (options?.preservedSafeParagraphs && options.preservedSafeParagraphs.length > 0) {
    sections.push(options.preservedSafeParagraphs.slice(0, 5).join("\n\n"));
  }

  for (const tr of toolResults) {
    if (tr.toolName === "get_historical_admissions") {
      const mp = tr.modelProjection as { totalMatchingRecords?: number; totalMatchingColleges?: number };
      sections.push(
        ta
          ? `ஆளுகை செய்யப்பட்ட முந்தைய ஒதுக்கீட்டுப் பதிவுகள்: தேர்ந்தெடுத்த வடிகட்டலுக்கு ${mp.totalMatchingRecords ?? 0} சரிபார்க்கப்பட்ட பதிவுகள் (${mp.totalMatchingColleges ?? 0} கல்லூரிகள்) கீழே உள்ள அட்டவணையில் உள்ளன (இவை உத்தரவாதம் அல்ல).`
          : `Governed historical allotment observations: ${mp.totalMatchingRecords ?? 0} verified records across ${mp.totalMatchingColleges ?? 0} college(s) are shown in the table below (not a guarantee).`
      );
    } else if (tr.toolName === "get_college_facts") {
      const colleges = ((tr.modelProjection as { colleges?: { collegeName: string; collegeCode: string; institutionType: string; autonomy?: string | null }[] }).colleges) ?? [];
      for (const c of colleges) {
        if (excludedSet.has(c.collegeCode)) continue;
        facts.push(`• ${c.collegeName} (${c.collegeCode}) — ${c.institutionType}${c.autonomy ? ` · ${c.autonomy}` : ""}`);
      }
    } else if (tr.toolName === "get_programme_guidance") {
      const branches = ((tr.modelProjection as {
        branches?: {
          label: string;
          generalOverview?: string | null;
          labsAndProjects?: string | null;
          careerDirections?: string | null;
          higherStudies?: string | null;
        }[];
      }).branches) ?? [];
      for (const b of branches) {
        const parts: string[] = [];
        if (b.generalOverview) parts.push(trimConcise(b.generalOverview, 260));
        if (b.labsAndProjects) parts.push((ta ? "ஆய்வகம்/நடைமுறை: " : "Labs/Practical: ") + trimConcise(b.labsAndProjects, 180));
        if (b.careerDirections) parts.push((ta ? "வேலைவாய்ப்பு திசைகள்: " : "Career directions: ") + trimConcise(b.careerDirections, 200));
        else if (b.higherStudies) parts.push((ta ? "உயர்கல்வி: " : "Higher studies: ") + trimConcise(b.higherStudies, 160));
        facts.push(`• ${b.label}${parts.length > 0 ? `: ${parts.join(" ")}` : ""}`);
      }
    } else if (tr.toolName === "get_admission_rules" || tr.toolName === "get_financial_support") {
      for (const f of tr.verifiedFacts.slice(0, 3)) {
        const mentionsExcluded = [...excludedSet].some((code) => new RegExp(`(?<!\\d)${code}(?!\\d)`).test(f));
        if (!mentionsExcluded) facts.push(`• ${stripLiteralMarkdownBold(f)}`);
      }
    }
    for (const u of tr.unknowns.slice(0, 3)) {
      const mentionsExcluded = [...excludedSet].some((code) => new RegExp(`(?<!\\d)${code}(?!\\d)`).test(u));
      if (!mentionsExcluded) unknowns.push(`• ${stripLiteralMarkdownBold(u)}`);
    }
  }

  if (options?.eligibilityGate?.requiredClarificationQuestion) {
    sections.push(options.eligibilityGate.requiredClarificationQuestion);
  }

  if (sections.length === 0) {
    sections.push(
      ta
        ? "உங்கள் கேள்விக்கான சரிபார்க்கப்பட்ட தகவல்கள்:"
        : "Verified guidance for your request:"
    );
  }
  if (facts.length > 0) sections.push([...new Set(facts)].slice(0, 6).join("\n"));
  if (unknowns.length > 0) {
    sections.push(
      (ta ? "சரிபார்க்கப்படாத / உறுதிப்படுத்த வேண்டியவை:\n" : "Unverified items to confirm officially:\n") +
      [...new Set(unknowns)].slice(0, 4).join("\n")
    );
  }
  sections.push(
    ta
      ? "நடப்பு ஆண்டு அதிகாரப்பூர்வ விவரங்களை tneaonline.org மற்றும் கல்லூரி இணையதளங்களில் உறுதிப்படுத்தி உங்கள் சொந்த முடிவை எடுங்கள்."
      : "Verify current-cycle details directly on tneaonline.org and official college websites before making your own choice."
  );
  return stripLiteralMarkdownBold(sections.join("\n\n"));
}

export function validateAndRepairDraft(input: {
  readonly draftReply: string;
  readonly language: SupportedLanguage;
  readonly toolResults: readonly CommonToolResult[];
  readonly privateSignals: RequestLocalPrivateSignals;
  readonly userIntentSummary: string;
  readonly eligibilityGate?: EligibilityGateOutcome;
  readonly excludedCollegeCodes?: readonly string[];
  readonly disableLegacyCharMap?: boolean;
}): ValidationOutcome {
  const cleanedDraft = stripLiteralMarkdownBold(input.draftReply);
  const opts = {
    eligibilityGate: input.eligibilityGate,
    excludedCollegeCodes: input.excludedCollegeCodes,
  };
  const initialIssues = checkHardInvariants(cleanedDraft, input.language, input.toolResults, input.privateSignals, opts);
  if (initialIssues.length === 0) {
    return { status: "PASS", reply: cleanedDraft.trim(), issues: [] };
  }

  // Legacy isolated Telugu homograph repair (disabled when targeted LLM repair path runs)
  if (!input.disableLegacyCharMap && initialIssues.length === 1 && initialIssues[0] === "UNEXPECTED_FOREIGN_SCRIPT") {
    const fixed = attemptLegacyIsolatedTeluguRepair(cleanedDraft);
    if (fixed) {
      const recheck = checkHardInvariants(fixed, input.language, input.toolResults, input.privateSignals, opts);
      if (recheck.length === 0) {
        return { status: "REPAIRED", reply: fixed.trim(), issues: initialIssues };
      }
    }
  }

  const hasSevereGlobalLeak = initialIssues.some((i) => i === "API_KEY_LEAK" || i === "EMPTY_REPLY" || i === "DRAFT_CONTAINS_PRIVATE_CUTOFF");
  const separableOnly = initialIssues.every(
    (i) =>
      i.startsWith("UNGROUNDED_") ||
      i.startsWith("WRONG_COLLEGE_") ||
      i === "GUARANTEE_OR_PREDICTION" ||
      i === "UNSUPPORTED_RANKING",
  );
  if (!hasSevereGlobalLeak && separableOnly) {
    const stripped = stripSeparableUnsafeSentences(
      cleanedDraft,
      (s) =>
        hasPositiveGuaranteeOrPrediction(s) ||
        RANKING_RE.test(s) ||
        RUPEE_AMOUNT_RE.test(s) ||
        LPA_OR_PERCENT_PLACEMENT_RE.test(s) ||
        ESTABLISHED_YEAR_RE.test(s) ||
        INTAKE_CLAIM_RE.test(s),
    );
    RUPEE_AMOUNT_RE.lastIndex = 0;
    LPA_OR_PERCENT_PLACEMENT_RE.lastIndex = 0;
    ESTABLISHED_YEAR_RE.lastIndex = 0;
    INTAKE_CLAIM_RE.lastIndex = 0;
    if (stripped.length >= 120) {
      const recheck = checkHardInvariants(stripped, input.language, input.toolResults, input.privateSignals, opts);
      if (recheck.length === 0) {
        return { status: "REPAIRED", reply: stripped, issues: initialIssues };
      }
    }
  }

  const safeParas = hasSevereGlobalLeak
    ? []
    : extractSafeParagraphs(cleanedDraft, input.language, input.toolResults, input.privateSignals, opts);

  return {
    status: "RECOVERED",
    reply: buildTaskAlignedRecoveryReply(input.language, input.toolResults, undefined, {
      preservedSafeParagraphs: safeParas,
      excludedCollegeCodes: input.excludedCollegeCodes,
      eligibilityGate: input.eligibilityGate,
    }),
    issues: initialIssues,
  };
}
