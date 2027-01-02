import type { SupportedLanguage } from "../../m5/bilingual-copy.ts";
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

const ESTABLISHED_YEAR_RE =
  /\b(?:established|founded|started|opened)\s+(?:in|since)\s+(\d{4})\b|(\d{4})[- ](?:ஆம்\s+ஆண்டு\s+|ல்\s+|இல்\s+)(?:நிறுவப்பட்ட|தொடங்கப்பட்ட)/gi;
const INTAKE_CLAIM_RE = /\b(\d{2,4})\s+(?:total\s+)?(?:seats|intake)\b/gi;
const PLACEMENT_PERCENT_RE = /\b(\d+(?:\.\d+)?)\s*%\s*(?:placement|placed)\b/gi;

// Legacy isolated 2-char homograph table retained ONLY for backwards compatibility
// with M2 offline test B6 (never expanded; live cross-script drift uses targeted LLM repair).
const LEGACY_TELUGU_HOMOGRAPH_MAP: Readonly<Record<string, string>> = {
  "\u0C2E": "\u0BAE", // Telugu ma -> Tamil ma
  "\u0C47": "\u0BC7", // Telugu ee -> Tamil ee
};

const INTERNAL_LEAK_RE =
  /\b(?:userIntentSummary|userGoalSummary|SANITIZED_EVIDENCE|QUALIFICATION_CONSTRAINTS|EXCLUDED_COLLEGE_CODES|excluded\s+college\s+codes|excludedCollegeCodes|searchStatePatch|activeDistricts|institutionTypesExplicit|modelProjection|toolName|get_historical_admissions|get_college_facts|list_colleges_by_programme|get_programme_guidance|get_admission_rules|get_financial_support|resolve_entities)\b|\[REDACTED_[A-Z_]+\]|\(\s*sanitized\s+evidence\s*\)|\bsanitized\s+evidence\b|(?:The\s+(?:student|user)\s+is\s+asking\s+(?:about|how|if|to)\b)/i;

const REDACTED_PLACEHOLDER_TOKEN_RE = /\s*\[REDACTED_[A-Z_]+\]\s*/gi;
const SANITIZED_EVIDENCE_PAREN_RE = /\s*\(\s*sanitized\s+evidence\s*\)/gi;
const EXCLUDED_CODES_PAREN_RE = /\s*\(\s*(?:excluded\s+college\s+codes|excludedCollegeCodes)\s*\)/gi;

export function stripInternalOutputArtifacts(text: string): string {
  return text
    .replace(REDACTED_PLACEHOLDER_TOKEN_RE, " ")
    .replace(SANITIZED_EVIDENCE_PAREN_RE, "")
    .replace(EXCLUDED_CODES_PAREN_RE, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim();
}

/**
 * Removes internal knowledge-unit identifiers like "K07 (First Graduate tuition fee concession):"
 * or "K10:" from student-visible fallback/recovery prose while preserving the human-readable topic.
 */
export function stripInternalKnowledgeIdPrefix(text: string): string {
  return text
    .replace(/(^|\n|•\s*)\bK(?:0[1-9]|1[0-2])\s*\(([^)]+)\)\s*:\s*/gi, "$1$2: ")
    .replace(/(^|\n|•\s*)\bK(?:0[1-9]|1[0-2])\s*[:–—-]\s*/gi, "$1")
    .trim();
}

const CONTRADICTORY_HIST_UNAVAIL_RE =
  /(?:(?:exact\s+)?(?:numerical\s+)?(?:historical\s+)?(?:cut[- ]?offs?|allotment\s+(?:marks?|observations?|records?)|admission\s+numbers?)(?:\s+marks?)?.{0,80}(?:are\s+not|aren['’]t|is\s+not|isn['’]t|unavailable|not\s+(?:available|listed|shown|provided)).{0,80}(?:verified\s+records|current\s+(?:records|dataset)|here)|(?:முந்தைய|வரலாற்று).{0,50}(?:கட்-?ஆஃப்|ஒதுக்கீட்டுப்?\s*பதிவுகள்|சேர்க்கை\s*எண்கள்).{0,50}(?:கிடைக்கவில்லை|கிடைக்காது|இல்லை))/i;

const SPECIFIC_MISSING_YEAR_RE = /\b202[0-9]\b/;

/**
 * Removes ONLY a sentence that falsely claims historical records are unavailable
 * when the rendered table actually displays verified rows (preserving sentences
 * that refer to a specific absent year or official future cutoffs).
 */
export function stripContradictoryHistoricalUnavailability(text: string, hasHistoricalRows: boolean): string {
  if (!hasHistoricalRows) return text;
  const paragraphs = text.split(/\n\n+/);
  const cleanedParas = paragraphs
    .map((para) => {
      const sents = splitSentences(para);
      const kept = sents.filter((s) => {
        if (!CONTRADICTORY_HIST_UNAVAIL_RE.test(s)) return true;
        // Preserve sentences specifically noting an absent year (e.g. "2025 is not available").
        if (SPECIFIC_MISSING_YEAR_RE.test(s)) return true;
        return false;
      });
      return kept.join(" ").trim();
    })
    .filter(Boolean);
  return cleanedParas.length > 0 ? cleanedParas.join("\n\n") : text;
}

const PHANTOM_TABLE_REF_RE =
  /(?:கடந்த\s*கால\s*கட்-?ஆஃப்\s*விவரங்கள்|முந்தைய\s*ஒதுக்கீட்டுப்?\s*பதிவுகள்|historical\s+(?:cutoff|allotment)\s+(?:details|records|observations|rows)).{0,60}(?:கீழே\s*(?:தனி\s*)?அட்டவணை|below\s+in\s+(?:a|the)\s+(?:separate\s+)?table|table\s+below)/i;

/**
 * Removes prose sentences that promise a table below when no historical table or
 * supporting history is actually present in the rendered presentation.
 */
export function stripPhantomTableReferences(text: string, hasRenderedTable: boolean): string {
  if (hasRenderedTable) return text;
  const paragraphs = text.split(/\n\n+/);
  const cleanedParas = paragraphs
    .map((para) => {
      const sents = splitSentences(para);
      const kept = sents.filter((s) => !PHANTOM_TABLE_REF_RE.test(s));
      return kept.join(" ").trim();
    })
    .filter(Boolean);
  return cleanedParas.length > 0 ? cleanedParas.join("\n\n") : text;
}

const POSITIVE_LATERAL_ELIGIBILITY_RE =
  /(?:you\s+(?:are|can)\s+(?:eligible|qualify|join|apply)\s+(?:for\s+)?(?:direct\s+)?(?:2nd|second)[- ]?year|you\s+completed\s+(?:a\s+)?diploma|since\s+you\s+(?:have\s+)?(?:completed|finished)\s+(?:a\s+)?diploma)|டிப்ளமோ(?:\s*\([^)]*\))?\s*(?:முடித்திருப்பதால்|முடித்துள்ளதால்)|நேரடியாக\s*(?:2|இரண்டாம்)\s*(?:வது|ஆம்)?\s*(?:வருடம்|ஆண்டு).{0,45}(?:சேர\s*வாய்ப்பு\s*உண்டு|சேரலாம்|தகுதியுடையவர்)/i;

const POSITIVE_YEAR1_TNEA_ELIGIBILITY_RE =
  /(?:you\s+are\s+eligible\s+for\s+(?:regular\s+)?tnea\s+(?:b\.?e\.?|engineering)\s+(?:1st|first)[- ]?year|you\s+can\s+join\s+b\.?e\.?\/?b\.?tech\.?\s+through\s+tnea)|நீங்கள்\s+TNEA\s+(?:முதல்|1)\s*ஆண்டு.{0,30}(?:சேரலாம்|தகுதியுடையவர்)/i;

// Abbreviation-safe sentence splitting so "Rs. 2,500,000", "G.O. Ms. No. 221",
// "B.Sc.", and "ரூ. 2.5 லட்சம்" are NEVER split apart mid-claim.
const ABBREV_DOT_PLACEHOLDER = "\uE000";
const PROTECTED_ABBREV_RE =
  /\b(Rs|Re|INR|Dr|Mr|Mrs|Ms|St|No|Ms|G\.O|vs|etc|e\.g|i\.e|p|pp|Sec|Dept|Govt|Univ|B\.E|B\.Tech|B\.Sc|M\.E|M\.Tech|M\.Sc|Ph\.D)\./gi;
const PROTECTED_TA_ABBREV_RE = /(ரூ|திரு|எ\.கா|பக்)\./g;

function splitSentences(text: string): string[] {
  const shielded = text
    .replace(PROTECTED_ABBREV_RE, (_m, p1) => `${p1}${ABBREV_DOT_PLACEHOLDER}`)
    .replace(PROTECTED_TA_ABBREV_RE, (_m, p1) => `${p1}${ABBREV_DOT_PLACEHOLDER}`);
  return shielded
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((s) => s.replaceAll(ABBREV_DOT_PLACEHOLDER, ".").trim())
    .filter(Boolean);
}

// =========================================================================
// M3.5-D P0-A: Canonical Financial Normalization & Semantic Role Binding
// =========================================================================

export type MonetaryRole = "INCOME_LIMIT" | "STIPEND" | "PLACEMENT_SALARY" | "FEE" | "GENERAL_MONEY";
export type SchemeKey = "PMSS" | "TFW" | "PUDHUMAI_PENN" | "TAMIL_PUDHALVAN";

export interface ParsedMonetaryClaim {
  readonly raw: string;
  readonly index: number;
  readonly amountInr: number | null;
  readonly malformed: boolean;
  readonly hasPerYearUnit: boolean;
  readonly unit: "NONE" | "THOUSAND" | "LAKH" | "CRORE";
}

const MONETARY_CLAIM_RE =
  /(?:(₹|rs\.?|inr|ரூபாய்|ரூ\.?)\s*([0-9][0-9.,]*)(?:\s*(crores?|cr\.?|lakhs?|lacs?|lpa|l(?=\b|\/)|thousands?|k(?=\b|\/)|லட்சம்|இலட்சம்|கோடி|ஆயிரம்))?|\b([0-9][0-9.,]*)\s*(lpa|lakhs?\s+per\s+(?:annum|year)|lakhs?\s*\/\s*(?:yr|year)))/gi;

const INDIAN_GROUP_RE = /^\d{1,2}(?:,\d{2})*,\d{3}(?:\.\d+)?$/;
const INTL_GROUP_RE = /^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/;
const PLAIN_NUM_RE = /^\d+(?:\.\d+)?$/;

function parseStrictGroupedNumber(rawNum: string): number | null {
  const s = rawNum.replace(/[.,]+$/, "").trim();
  if (!s) return null;
  // Reject multiple dots like "1..5" or "2.5.3"
  if ((s.match(/\./g) ?? []).length > 1) return null;
  if (s.includes(",")) {
    if (!INDIAN_GROUP_RE.test(s) && !INTL_GROUP_RE.test(s)) return null;
    const n = Number(s.replace(/,/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  if (!PLAIN_NUM_RE.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function classifyUnit(unitRaw: string | undefined): {
  readonly unit: ParsedMonetaryClaim["unit"];
  readonly multiplier: number;
  readonly hasPerYear: boolean;
} {
  if (!unitRaw) return { unit: "NONE", multiplier: 1, hasPerYear: false };
  const u = unitRaw.toLowerCase().trim();
  const hasPerYear = /lpa|per\s+(?:annum|year)|\/\s*(?:yr|year)/.test(u);
  if (/^(?:crores?|cr\.?|கோடி)$/.test(u)) return { unit: "CRORE", multiplier: 10_000_000, hasPerYear };
  if (/^(?:lakhs?|lacs?|lpa|l|லட்சம்|இலட்சம்)|^lakhs?\s+/.test(u)) return { unit: "LAKH", multiplier: 100_000, hasPerYear };
  if (/^(?:thousands?|k|ஆயிரம்)$/.test(u)) return { unit: "THOUSAND", multiplier: 1_000, hasPerYear };
  return { unit: "NONE", multiplier: 1, hasPerYear };
}

/**
 * Normalizes any supported monetary representation (Indian grouping, international grouping,
 * decimal lakh/L/LPA, Rs., INR, ₹, Tamil லட்சம்/இலட்சம்/ஆயிரம்/கோடி) into exact integer INR.
 * Rejects malformed or ambiguous digit groupings rather than guessing.
 */
export function normalizeMonetaryToInr(raw: string): number | null {
  const claims = parseMonetaryClaims(raw);
  if (claims.length !== 1 || claims[0].malformed) return null;
  return claims[0].amountInr;
}

export function parseMonetaryClaims(text: string): ParsedMonetaryClaim[] {
  const out: ParsedMonetaryClaim[] = [];
  if (!text) return out;
  MONETARY_CLAIM_RE.lastIndex = 0;
  for (const m of text.matchAll(MONETARY_CLAIM_RE)) {
    const rawNum = m[2] ?? m[4] ?? "";
    const unitRaw = m[3] ?? m[5];
    const cleanNum = rawNum.replace(/[.,]+$/, "");
    // Avoid matching trailing punctuation right after a number in prose like "₹1,000."
    const trimmedRaw = m[0].replace(/[.,]+$/, "").trim();
    const num = parseStrictGroupedNumber(cleanNum);
    const matchIndex = m.index ?? 0;
    const { unit, multiplier, hasPerYear } = classifyUnit(unitRaw);
    if (num === null) {
      out.push({ raw: trimmedRaw, index: matchIndex, amountInr: null, malformed: true, hasPerYearUnit: hasPerYear, unit });
      continue;
    }
    const amountInr = Math.round(num * multiplier);
    if (!Number.isFinite(amountInr) || amountInr <= 0) {
      out.push({ raw: trimmedRaw, index: matchIndex, amountInr: null, malformed: true, hasPerYearUnit: hasPerYear, unit });
      continue;
    }
    out.push({ raw: trimmedRaw, index: matchIndex, amountInr, malformed: false, hasPerYearUnit: hasPerYear, unit });
  }
  return out;
}

/**
 * Extracts the clause-local slice containing a monetary claim so a sentence with two
 * different monetary roles (e.g. "tuition is ₹55,000 and median is 4.5 LPA") binds
 * each amount to its own role instead of bleeding across clauses.
 */
function getClaimLocalContext(sentence: string, claim: ParsedMonetaryClaim): string {
  const splitRe = /;\s*|\s+(?:and|while|whereas|but|however)\s+|\s*(?:மற்றும்|ஆனால்)\s*/gi;
  let start = 0;
  for (const sep of sentence.matchAll(splitRe)) {
    const sepStart = sep.index ?? 0;
    const sepEnd = sepStart + sep[0].length;
    if (sepEnd <= claim.index) {
      start = sepEnd;
    } else if (sepStart >= claim.index + claim.raw.length) {
      return sentence.slice(start, sepStart).trim();
    }
  }
  return sentence.slice(start).trim();
}

function detectMonetaryRoleInSentence(sentence: string, claim: ParsedMonetaryClaim): MonetaryRole {
  if (claim.hasPerYearUnit && /\b(?:median|salary|package|ctc|placed|placement|lpa|சம்பளம்|ஊதியம்)\b/i.test(sentence)) {
    return "PLACEMENT_SALARY";
  }
  if (/\b(?:median|salary|package|ctc|placed|placement|lpa)\b|சம்பளம்|ஊதியம்/i.test(sentence)) {
    return "PLACEMENT_SALARY";
  }
  if (
    /\b(?:per\s+month|monthly|dbt|stipend|pudhumai|tamil\s+pudhalvan)\b|மாதம்|மாதாந்திர|புதுமைப்?\s*பெண்|தமிழ்ப்?\s*புதல்வன்/i.test(sentence) &&
    !/\b(?:mess|hostel\s+(?:fee|rent|charge))\b|விடுதிக்?\s*கட்டணம்|உணவுச்?\s*செலவு/i.test(sentence)
  ) {
    return "STIPEND";
  }
  if (
    /\b(?:income|parental|family\s+income|annual\s+income|threshold|cap|limit|pmss|tfw|post-?matric)\b|வருமானம்|வருமான\s*வரம்பு|ஆண்டு\s*வருமானம்/i.test(sentence) &&
    !/\b(?:tuition\s+fee\s+(?:is|of|rs|₹|inr)|hostel\s+fee\s+(?:is|of|rs|₹|inr))\b/i.test(sentence)
  ) {
    return "INCOME_LIMIT";
  }
  if (/\b(?:fee|fees|tuition|hostel|mess|cost|charge|charges|circular)\b|கட்டணம்|செலவு/i.test(sentence)) {
    return "FEE";
  }
  return claim.hasPerYearUnit ? "PLACEMENT_SALARY" : "GENERAL_MONEY";
}

function detectSchemesInSentence(sentence: string): SchemeKey[] {
  const out: SchemeKey[] = [];
  if (/\b(?:pmss|post-?matric|sc\/sca\/st|converted\s+christian)\b|போஸ்ட்\s*மெட்ரிக்/i.test(sentence)) out.push("PMSS");
  if (/\b(?:tfw|tuition\s+fee\s+waiver|aicte\s+tfw)\b/i.test(sentence)) out.push("TFW");
  if (/\bpudhumai\s*penn\b|புதுமைப்?\s*பெண்/i.test(sentence)) out.push("PUDHUMAI_PENN");
  if (/\btamil\s*pudhalvan\b|தமிழ்ப்?\s*புதல்வன்/i.test(sentence)) out.push("TAMIL_PUDHALVAN");
  return out;
}

interface TypedEvidenceNumbers {
  readonly collegeCodes: Set<string>;
  readonly collegeNamesByCode: Map<string, string>;
  readonly admissionYears: Set<number>;
  readonly establishmentYears: Set<number>;
  readonly intakeCounts: Set<number>;
  readonly feeAmountsInr: Set<number>;
  readonly feeAmountsByCollege: Map<string, Set<number>>;
  readonly schemeIncomeLimitsInr: Set<number>;
  readonly schemeIncomeByScheme: Map<SchemeKey, Set<number>>;
  readonly schemeStipendsInr: Set<number>;
  readonly schemeStipendsByScheme: Map<SchemeKey, Set<number>>;
  readonly placementMediansInr: Set<number>;
  readonly placementMediansByCollege: Map<string, Set<number>>;
  readonly placementPercentages: Set<number>;
  readonly placementPercentagesByCollege: Map<string, Set<number>>;
}

function addSetValue<K, V>(map: Map<K, Set<V>>, key: K, value: V): void {
  const set = map.get(key) ?? new Set<V>();
  set.add(value);
  map.set(key, set);
}

function collectTypedEvidenceNumbers(toolResults: readonly CommonToolResult[]): TypedEvidenceNumbers {
  const collegeCodes = new Set<string>();
  const collegeNamesByCode = new Map<string, string>();
  const admissionYears = new Set<number>();
  const establishmentYears = new Set<number>();
  const intakeCounts = new Set<number>();
  const feeAmountsInr = new Set<number>();
  const feeAmountsByCollege = new Map<string, Set<number>>();
  const schemeIncomeLimitsInr = new Set<number>();
  const schemeIncomeByScheme = new Map<SchemeKey, Set<number>>();
  const schemeStipendsInr = new Set<number>();
  const schemeStipendsByScheme = new Map<SchemeKey, Set<number>>();
  const placementMediansInr = new Set<number>();
  const placementMediansByCollege = new Map<string, Set<number>>();
  const placementPercentages = new Set<number>();
  const placementPercentagesByCollege = new Map<string, Set<number>>();

  for (const tr of toolResults) {
    for (const c of tr.resolvedEntities.colleges) {
      collegeCodes.add(c.collegeCode);
      if (c.collegeName) collegeNamesByCode.set(c.collegeCode, c.collegeName);
    }
    for (const c of tr.effectivePublicFilters.collegeCodes ?? []) collegeCodes.add(c);
    for (const y of tr.effectivePublicFilters.years ?? []) admissionYears.add(y);

    if (tr.toolName === "get_historical_admissions") {
      const mp = tr.modelProjection as {
        matchingInstitutionsSample?: { collegeCode?: string; collegeName?: string }[];
        unverifiedOfferings?: { collegeCode?: string }[];
      };
      for (const s of mp.matchingInstitutionsSample ?? []) {
        if (s.collegeCode) {
          collegeCodes.add(s.collegeCode);
          if (s.collegeName) collegeNamesByCode.set(s.collegeCode, s.collegeName);
        }
      }
      for (const u of mp.unverifiedOfferings ?? []) {
        if (u.collegeCode) collegeCodes.add(u.collegeCode);
      }
    }

    if (tr.toolName === "get_financial_support") {
      const mp = tr.modelProjection as {
        schemes?: { knowledgeId?: string; verifiedText?: string }[];
        collegeFeeStatus?: { collegeCode: string; collegeName?: string; annualTuitionInr?: number | null }[];
      };
      for (const s of mp.schemes ?? []) {
        const text = s.verifiedText ?? "";
        // Split clause-by-clause (numbered items "(1) ... (2) ... (3) ...") using abbreviation-safe
        // splitting so "Rs. 2,50,000" and "ரூ. 2,50,000" stay intact and PMSS/TFW stay separated!
        const clauses = splitSentences(text).flatMap((seg) => seg.split(/(?=\(\d+\))/));
        for (const clause of clauses) {
          const claims = parseMonetaryClaims(clause);
          const schemesInClause = detectSchemesInSentence(clause);
          for (const claim of claims) {
            if (claim.malformed || claim.amountInr === null) continue;
            const role = detectMonetaryRoleInSentence(clause, claim);
            if (role === "STIPEND" || s.knowledgeId === "K08" || s.knowledgeId === "K09") {
              schemeStipendsInr.add(claim.amountInr);
              if (s.knowledgeId === "K08") addSetValue(schemeStipendsByScheme, "PUDHUMAI_PENN", claim.amountInr);
              if (s.knowledgeId === "K09") addSetValue(schemeStipendsByScheme, "TAMIL_PUDHALVAN", claim.amountInr);
              for (const sk of schemesInClause) addSetValue(schemeStipendsByScheme, sk, claim.amountInr);
            } else if (role === "INCOME_LIMIT") {
              schemeIncomeLimitsInr.add(claim.amountInr);
              for (const sk of schemesInClause) addSetValue(schemeIncomeByScheme, sk, claim.amountInr);
            } else {
              feeAmountsInr.add(claim.amountInr);
            }
          }
        }
      }
      for (const cf of mp.collegeFeeStatus ?? []) {
        collegeCodes.add(cf.collegeCode);
        if (cf.collegeName) collegeNamesByCode.set(cf.collegeCode, cf.collegeName);
        if (typeof cf.annualTuitionInr === "number") {
          const v = Math.round(cf.annualTuitionInr);
          feeAmountsInr.add(v);
          addSetValue(feeAmountsByCollege, cf.collegeCode, v);
        }
      }
    }

    if (tr.toolName === "get_college_facts") {
      const mp = tr.modelProjection as {
        colleges?: {
          collegeCode: string;
          collegeName?: string;
          verifiedFee?: string | null;
          placementSnapshot?: string | null;
          establishedYear?: number | null;
          intake?: number | null;
        }[];
      };
      for (const c of mp.colleges ?? []) {
        collegeCodes.add(c.collegeCode);
        if (c.collegeName) collegeNamesByCode.set(c.collegeCode, c.collegeName);
        if (typeof c.establishedYear === "number") establishmentYears.add(c.establishedYear);
        if (typeof c.intake === "number") intakeCounts.add(c.intake);
        if (c.verifiedFee) {
          for (const claim of parseMonetaryClaims(c.verifiedFee)) {
            if (!claim.malformed && claim.amountInr !== null) {
              feeAmountsInr.add(claim.amountInr);
              addSetValue(feeAmountsByCollege, c.collegeCode, claim.amountInr);
            }
          }
        }
        if (c.placementSnapshot) {
          for (const claim of parseMonetaryClaims(c.placementSnapshot)) {
            if (!claim.malformed && claim.amountInr !== null) {
              placementMediansInr.add(claim.amountInr);
              addSetValue(placementMediansByCollege, c.collegeCode, claim.amountInr);
            }
          }
          for (const m of c.placementSnapshot.matchAll(/(\d+(?:\.\d+)?)\s*%/g)) {
            const val = Number(m[1]);
            if (Number.isFinite(val)) {
              placementPercentages.add(val);
              addSetValue(placementPercentagesByCollege, c.collegeCode, val);
            }
          }
        }
      }
    }
  }

  return {
    collegeCodes,
    collegeNamesByCode,
    admissionYears,
    establishmentYears,
    intakeCounts,
    feeAmountsInr,
    feeAmountsByCollege,
    schemeIncomeLimitsInr,
    schemeIncomeByScheme,
    schemeStipendsInr,
    schemeStipendsByScheme,
    placementMediansInr,
    placementMediansByCollege,
    placementPercentages,
    placementPercentagesByCollege,
  };
}

// =========================================================================
// M3.5-D P0-D: College Identifier & Name/Code Consistency Verification
// =========================================================================

const EXPLICIT_COLLEGE_CODE_RE =
  /(?:college\s*code|tnea\s*code|code|கல்லூரி(?:யின்)?\s*(?:குறியீடு|கோடு)|குறியீடு|கோடு)\s*[:#=-]?\s*(\d{3,4})\b|\((\d{4})\)/gi;

function extractDistinctiveCollegeTokens(name: string): string[] {
  const generic = new Set([
    "college", "engineering", "technology", "institute", "university", "government",
    "autonomous", "campus", "regional", "faculty", "applied", "sciences", "research",
    "chennai", "coimbatore", "madurai", "salem", "trichy", "tiruchirappalli", "tamil",
    "nadu", "district", "anna", "thoothukudi", "cuddalore", "dindigul", "vellore",
  ]);
  return name
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 5 && !generic.has(w));
}

function getReferencedKnownCollegeCodes(sentence: string, knownCodes: ReadonlySet<string>): string[] {
  const found: string[] = [];
  for (const code of knownCodes) {
    if (!/^\d{1,4}$/.test(code)) continue;
    // Skip 4-digit year collisions unless explicitly prefixed as a college code
    if (/^20[23]\d$/.test(code) && !new RegExp(`(?:college\\s*code|code|குறியீடு|கோடு|\\()\\s*[:#=-]?\\s*${code}\\b`, "i").test(sentence)) {
      continue;
    }
    if (new RegExp(`(?<!\\d)${code}(?!\\d)`).test(sentence)) found.push(code);
  }
  return found;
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
  ESTABLISHED_YEAR_RE.lastIndex = 0;
  for (const m of trimmed.matchAll(ESTABLISHED_YEAR_RE)) {
    const yr = Number(m[1] ?? m[2]);
    if (Number.isFinite(yr) && !typed.establishmentYears.has(yr)) {
      issues.push(`UNGROUNDED_ESTABLISHMENT_YEAR:${yr}`);
    }
  }

  // P0-A: Check intake/seat counts strictly against intakeCounts
  INTAKE_CLAIM_RE.lastIndex = 0;
  for (const m of trimmed.matchAll(INTAKE_CLAIM_RE)) {
    const count = Number(m[1]);
    if (Number.isFinite(count) && !typed.intakeCounts.has(count)) {
      issues.push(`UNGROUNDED_INTAKE_CLAIM:${count}`);
    }
  }

  // P0-A / P0-B / P0-D: Sentence-scoped financial normalization, role/scheme/college binding,
  // and explicit college-code identity verification.
  for (const sentence of splitSentences(trimmed)) {
    const refCodes = getReferencedKnownCollegeCodes(sentence, typed.collegeCodes);
    const singleCollege = refCodes.length === 1 ? refCodes[0] : null;
    const schemesInSentence = detectSchemesInSentence(sentence);

    // 1) Monetary claims (₹, Rs., INR, lakh/L/LPA, Tamil லட்சம்/ஆயிரம்/கோடி)
    for (const claim of parseMonetaryClaims(sentence)) {
      if (claim.malformed || claim.amountInr === null) {
        issues.push(`MALFORMED_MONETARY_AMOUNT:${claim.raw}`);
        continue;
      }
      const localCtx = getClaimLocalContext(sentence, claim);
      const localRole = detectMonetaryRoleInSentence(localCtx, claim);
      const role = localRole === "GENERAL_MONEY" ? detectMonetaryRoleInSentence(sentence, claim) : localRole;
      const localSchemes = detectSchemesInSentence(localCtx);
      const effectiveSchemes = localSchemes.length > 0 ? localSchemes : schemesInSentence;
      const val = claim.amountInr;

      if (role === "INCOME_LIMIT") {
        if (!typed.schemeIncomeLimitsInr.has(val)) {
          issues.push(`UNGROUNDED_INCOME_LIMIT:${claim.raw}`);
        } else if (effectiveSchemes.length === 1 && typed.schemeIncomeByScheme.size > 0) {
          const allowed = typed.schemeIncomeByScheme.get(effectiveSchemes[0]);
          if (allowed && !allowed.has(val)) {
            issues.push(`WRONG_SCHEME_AMOUNT_ATTRIBUTION:${effectiveSchemes[0]}:${claim.raw}`);
          }
        }
      } else if (role === "STIPEND") {
        if (!typed.schemeStipendsInr.has(val)) {
          issues.push(`UNGROUNDED_STIPEND_AMOUNT:${claim.raw}`);
        } else if (effectiveSchemes.length === 1 && typed.schemeStipendsByScheme.size > 0) {
          const allowed = typed.schemeStipendsByScheme.get(effectiveSchemes[0]);
          if (allowed && !allowed.has(val)) {
            issues.push(`WRONG_SCHEME_AMOUNT_ATTRIBUTION:${effectiveSchemes[0]}:${claim.raw}`);
          }
        }
      } else if (role === "PLACEMENT_SALARY") {
        if (!typed.placementMediansInr.has(val)) {
          issues.push(`UNGROUNDED_PLACEMENT_STAT:${claim.raw}`);
        } else if (singleCollege && typed.placementMediansByCollege.size > 0) {
          const collegePl = typed.placementMediansByCollege.get(singleCollege);
          if (!collegePl || !collegePl.has(val)) {
            issues.push(`WRONG_COLLEGE_PLACEMENT_ATTRIBUTION:${singleCollege}:${claim.raw}`);
          }
        }
      } else {
        // FEE or GENERAL_MONEY — income limits and placement salaries CANNOT authorize fees!
        if (!typed.feeAmountsInr.has(val)) {
          issues.push(`UNGROUNDED_FEE_OR_RUPEE_AMOUNT:${claim.raw}`);
        } else if (singleCollege && typed.feeAmountsByCollege.size > 0) {
          const collegeFees = typed.feeAmountsByCollege.get(singleCollege);
          if (!collegeFees || !collegeFees.has(val)) {
            issues.push(`WRONG_COLLEGE_FEE_ATTRIBUTION:${singleCollege}:${claim.raw}`);
          }
        }
      }
    }

    // 2) Placement percentages
    PLACEMENT_PERCENT_RE.lastIndex = 0;
    for (const m of sentence.matchAll(PLACEMENT_PERCENT_RE)) {
      const pct = Number(m[1]);
      if (!Number.isFinite(pct)) continue;
      if (!typed.placementPercentages.has(pct)) {
        issues.push(`UNGROUNDED_PLACEMENT_STAT:${m[0]}`);
      } else if (singleCollege && typed.placementPercentagesByCollege.size > 0) {
        const collegePct = typed.placementPercentagesByCollege.get(singleCollege);
        if (!collegePct || !collegePct.has(pct)) {
          issues.push(`WRONG_COLLEGE_PLACEMENT_ATTRIBUTION:${singleCollege}:${m[0]}`);
        }
      }
    }

    // 3) Explicit college-code validation (catches "College Code 2003", "code: 9999", "(2003)", "கல்லூரி குறியீடு 2003")
    if (typed.collegeCodes.size > 0) {
      EXPLICIT_COLLEGE_CODE_RE.lastIndex = 0;
      for (const m of sentence.matchAll(EXPLICIT_COLLEGE_CODE_RE)) {
        const code = m[1] ?? m[2];
        if (!code) continue;
        // Parenthesized 2020-2039 without "code" keyword can be an admission year
        const isParenOnly = Boolean(m[2]);
        if (isParenOnly && /^20[23]\d$/.test(code) && !typed.collegeCodes.has(code)) continue;
        if (!typed.collegeCodes.has(code)) {
          issues.push(`UNRESOLVED_COLLEGE_CODE:${code}`);
        }
      }

      // Check wrong-college code/name pairing inside the SAME code-local clause
      // (so a summary list like "AURCM (2025), Rathinam, Bannari Amman, and others"
      // never triggers a false mismatch against neighbor colleges without codes!).
      if (typed.collegeNamesByCode.size >= 2) {
        EXPLICIT_COLLEGE_CODE_RE.lastIndex = 0;
        for (const m of sentence.matchAll(EXPLICIT_COLLEGE_CODE_RE)) {
          const citedCode = m[1] ?? m[2];
          if (!citedCode || !typed.collegeNamesByCode.has(citedCode)) continue;
          const matchStart = m.index ?? 0;
          const matchEnd = matchStart + m[0].length;
          // Bound local clause strictly around this college code mention
          let clauseStart = 0;
          for (const sep of sentence.matchAll(/[;,]\s*|\s+(?:and|vs\.?|versus)\s+|\s*மற்றும்\s*/gi)) {
            const se = (sep.index ?? 0) + sep[0].length;
            if (se <= matchStart) clauseStart = se;
          }
          // Prefer the immediate text right before the code (e.g. "Vaigai Institute (4101)")
          const beforeText = sentence.slice(clauseStart, matchStart).toLowerCase();
          const afterDelim = sentence.slice(matchEnd).search(/[;,()]|\s+(?:and|vs\.?|versus)\s+|\s*மற்றும்\s*/i);
          const afterText = (afterDelim >= 0 ? sentence.slice(matchEnd, matchEnd + afterDelim) : sentence.slice(matchEnd)).toLowerCase();
          const localText = `${beforeText} ${afterText}`.trim();
          const ownTokens = new Set(extractDistinctiveCollegeTokens(typed.collegeNamesByCode.get(citedCode) ?? ""));
          const citedOwnPresent = [...ownTokens].some((tok) => new RegExp(`\\b${tok}\\b`).test(localText));
          if (citedOwnPresent) continue;
          for (const [otherCode, otherName] of typed.collegeNamesByCode.entries()) {
            if (otherCode === citedCode) continue;
            const otherTokens = extractDistinctiveCollegeTokens(otherName).filter((t) => !ownTokens.has(t));
            if (otherTokens.length > 0 && otherTokens.some((tok) => new RegExp(`\\b${tok}\\b`).test(localText))) {
              issues.push(`WRONG_COLLEGE_CODE_NAME_MISMATCH:${citedCode}:${otherCode}`);
            }
          }
        }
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

/**
 * Removes ONLY sentences that actually fail checkHardInvariants — preserving every
 * independently valid educational sentence, list item, AND verified figure (e.g. ₹3.0L/yr).
 */
function stripSeparableUnsafeSentences(
  text: string,
  language: SupportedLanguage,
  toolResults: readonly CommonToolResult[],
  privateSignals: RequestLocalPrivateSignals,
  opts: {
    readonly eligibilityGate?: EligibilityGateOutcome;
    readonly excludedCollegeCodes?: readonly string[];
  },
): string {
  const sentences = splitSentences(text);
  const kept = sentences.filter((s) => checkHardInvariants(s, language, toolResults, privateSignals, opts).length === 0);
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
    readonly activeTrack?: "tnea" | "tn_awareness";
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
      const mp = tr.modelProjection as { totalMatchingRecords?: number; totalMatchingColleges?: number; retrievalFailed?: boolean };
      if (mp.retrievalFailed) {
        sections.push(
          ta
            ? "தேர்ந்தெடுத்த புதிய வடிகட்டலுக்கு முந்தைய சேர்க்கைத் தரவுகளை தற்போது பெற முடியவில்லை; பழைய முடிவுகள் மீண்டும் காட்டப்படவில்லை."
            : "Historical admission records could not be retrieved for the refined filters right now; stale results were not reused."
        );
      } else {
        sections.push(
          ta
            ? `ஆளுகை செய்யப்பட்ட முந்தைய ஒதுக்கீட்டுப் பதிவுகள்: தேர்ந்தெடுத்த வடிகட்டலுக்கு ${mp.totalMatchingRecords ?? 0} சரிபார்க்கப்பட்ட பதிவுகள் (${mp.totalMatchingColleges ?? 0} கல்லூரிகள்) கீழே உள்ள அட்டவணையில் உள்ளன (இவை உத்தரவாதம் அல்ல).`
            : `Governed historical allotment observations: ${mp.totalMatchingRecords ?? 0} verified records across ${mp.totalMatchingColleges ?? 0} college(s) are shown in the table below (not a guarantee).`
        );
      }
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
        if (!mentionsExcluded) facts.push(`• ${stripInternalKnowledgeIdPrefix(stripLiteralMarkdownBold(f))}`);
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
  const officialClosing =
    options?.activeTrack === "tn_awareness"
      ? (ta
          ? "நடப்பு ஆண்டு அதிகாரப்பூர்வ விவரங்களை சம்பந்தப்பட்ட தமிழ்நாடு சேர்க்கை இணையதளங்களில் (tngasa.in, tnmedicalselection.org, tnau.ucanapply.com போன்றவை) உறுதிப்படுத்தி உங்கள் சொந்த முடிவை எடுங்கள்."
          : "Verify current-cycle details directly on the applicable official Tamil Nadu portals (such as tngasa.in, tnmedicalselection.org, or tnau.ucanapply.com) before making your own choice.")
      : (ta
          ? "நடப்பு ஆண்டு அதிகாரப்பூர்வ விவரங்களை tneaonline.org மற்றும் கல்லூரி இணையதளங்களில் உறுதிப்படுத்தி உங்கள் சொந்த முடிவை எடுங்கள்."
          : "Verify current-cycle details directly on tneaonline.org and official college websites before making your own choice.");
  sections.push(officialClosing);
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
  readonly activeTrack?: "tnea" | "tn_awareness";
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

  // M3.5-E Phase 2C: Deterministically strip leaked internal placeholder tokens
  // ([REDACTED_CUTOFF], [REDACTED_COMMUNITY], "(sanitized evidence)") when present,
  // then fully revalidate before accepting.
  if (REDACTED_PLACEHOLDER_TOKEN_RE.test(cleanedDraft) || SANITIZED_EVIDENCE_PAREN_RE.test(cleanedDraft)) {
    REDACTED_PLACEHOLDER_TOKEN_RE.lastIndex = 0;
    SANITIZED_EVIDENCE_PAREN_RE.lastIndex = 0;
    const scrubbed = stripInternalOutputArtifacts(cleanedDraft);
    const recheck = checkHardInvariants(scrubbed, input.language, input.toolResults, input.privateSignals, opts);
    if (recheck.length === 0 && scrubbed.length >= 25) {
      return { status: "REPAIRED", reply: scrubbed, issues: initialIssues };
    }
  }
  REDACTED_PLACEHOLDER_TOKEN_RE.lastIndex = 0;
  SANITIZED_EVIDENCE_PAREN_RE.lastIndex = 0;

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
      i.startsWith("WRONG_SCHEME_") ||
      i.startsWith("MALFORMED_MONETARY_") ||
      i.startsWith("UNRESOLVED_COLLEGE_CODE:") ||
      i === "GUARANTEE_OR_PREDICTION" ||
      i === "UNSUPPORTED_RANKING",
  );
  if (!hasSevereGlobalLeak && separableOnly) {
    const stripped = stripSeparableUnsafeSentences(cleanedDraft, input.language, input.toolResults, input.privateSignals, opts);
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
      activeTrack: input.activeTrack,
    }),
    issues: initialIssues,
  };
}
