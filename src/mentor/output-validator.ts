import { COHORT_300_METADATA } from "../m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";
import {
  MAX_RESPONSE_LENGTH,
  type GovernedPracticalFact,
  type LlmContextPayload,
  type PracticalFactType,
} from "./types.ts";

export type ValidatorErrorCategory =
  | "ENTITY_FIDELITY"
  | "DISTRICT_FIDELITY"
  | "NUMERICAL_FIDELITY"
  | "EVIDENCE_FIDELITY"
  | "QUOTA_FIDELITY"
  | "PREDICTION_LANGUAGE"
  | "PLACEMENT_FACT"
  | "FEE_FACT"
  | "INSTITUTIONAL_STATUS"
  | "UNINTRODUCED_FACT"
  | "SHORTLIST_ORDER"
  | "ACTION_VALIDATION"
  | "OTHER_VALIDATOR_ERROR";

export class UnsafeModelOutputError extends Error {
  public readonly category: ValidatorErrorCategory;
  public readonly detail: string;

  constructor(
    message = "Model output failed post-generation safety validation",
    category: ValidatorErrorCategory = "OTHER_VALIDATOR_ERROR"
  ) {
    super(message);
    this.name = "UnsafeModelOutputError";
    this.category = category;
    this.detail = message;
  }
}

const UNSAFE_OUTPUT_PATTERNS: readonly RegExp[] = [
  /\b(safe\s+(?:college|choice|option)|target\s+(?:college|choice|option)|dream\s+(?:college|choice|option)|guaranteed\s+(?:admission|placement)|sure\s+seat|\d+%\s*chance|will\s+definitely\s+get|likely\s+to\s+get|admission\s+(?:chance|probability)|i\s+recommend\s+(?:this|choosing|joining)|you\s+should\s+choose|choose\s+this\s+first|this\s+is\s+the\s+best\s+college|this\s+college\s+is\s+worth\s+it|is\s+better\s+than)\b/i,
  /\b(?:tier[- ]?1(?:\s+(?:college|institution|therefore\s+better))?|therefore\s+better)\b/i,
  /\b(?:predicted|expected|likely|estimated|probable|projected|forecast(?:ed)?)\s+(?:closing\s+|admission\s+)?(?:cutoff|cut-off|mark|marks|score|rank)\b/i,
  /(பாதுகாப்பான\s*(?:கல்லூரி|தேர்வு)|உறுதியாக\s*கிடைக்குமா|உறுதியாக\s*கிடைக்கும்|சேர்க்கை\s*உத்தரவாதம்(?!\s*(?:அல்ல|கிடையாது))|எதிர்பார்க்கப்படும்\s*கட்-ஆஃப்|கிடைக்க\s*வாய்ப்பு|இதைத்\s*தேர்ந்தெடுக்கவும்)/i,
];

const DISCLAIMER_OR_NEGATION_RE =
  /\b(?:not\s+(?:established|verified|available|grounded|provided|confirmed|shown|covered)|no\s+(?:governed|verified|available)\s+(?:[\w-]+\s+){0,3}(?:data|information|evidence|record)|(?:is|are)\s+unavailable|don't\s+have|do\s+not\s+have|cannot\s+(?:confirm|verify|establish)|not\s+in\s+(?:the\s+)?(?:current|supplied|governed)\s+(?:data|evidence)|should\s+be\s+checked\s+(?:from|in|on)\s+official)\b|(?:உறுதி\s*செய்யப்படவில்லை|உறுதிப்படுத்தப்படவில்லை|நிறுவப்படவில்லை|(?:தகவல்|தரவு|சான்று)(?:கள்)?\s*(?:இல்லை|கிடைக்கவில்லை)|ஆதாரம்\s*இல்லை)/i;

const CLAUSE_SPLIT_RE =
  /(?:;|,\s+|\s*\b(?:but|however|although|though|yet|nevertheless|still|while)\b\s*|\s*(?:ஆனால்|இருந்தாலும்|எனினும்|ஆயினும்)\s*)/i;

const PLACEMENT_FACT_FAMILY_RE =
  /\b(?:(?:excellent|good|great|better|strong|high|top|best|impressive|100%|9\d%)\s+placements?|high\s+placement\s+rate|top\s+recruiters|(?:good|high|attractive|median|average|highest)\s+(?:salary|package|ctc)|strong\s+industry\s+exposure|\d+(?:\.\d+)?%\s*(?:placement|placed)|\d+\s*(?:students\s+)?placed|\d+(?:\.\d+)?\s*lpa|(?:average|highest|median)\s+package\s*(?:is|of|:)|placement\s+(?:nalla|sirandhadhu|percentage|rate|record)|reported\s+\d+(?:\.\d+)?%\s+placement)\b|(?:placement\s*(?:நல்லா|சிறப்பு|அதிகம்)|நல்ல\s*placement|வேலைவாய்ப்பு\s*(?:\d+|சதவீதம்|நல்ல|சிறந்த|அதிகம்))/i;

const SUBJECTIVE_PLACEMENT_RE =
  /\b(?:(?:excellent|good|great|better|strong|top|best|impressive|guaranteed)\s+placements?|top\s+placement\s+college|placement\s+(?:nalla|sirandhadhu))\b|(?:placement\s*(?:நல்லா|சிறப்பு|அதிகம்)|நல்ல\s*placement|சிறந்த\s*வேலைவாய்ப்பு)/i;

const FEE_FACT_FAMILY_RE =
  /\b(?:cheap|cheaper|cheapest|affordable|costly|expensive|low[- ]cost|high[- ]cost|budget[- ]friendly|(?:affordable|low|lower|cheap|reasonable|nominal|high|higher|expensive|moderate)\s+(?:tuition\s+|hostel\s+|college\s+)?(?:fees?|structures?)|fees?\s+(?:(?:is|are)\s+)?(?:low|high|affordable|cheap|less|more|kammi|adhigam)|(?:tuition|hostel|annual|semester|yearly)\s+fee\s*(?:is|of|:)|(?:tuition|special|hostel)\s+fee)\b|(?:₹|rs\.?)\s*[\d,]+|(?:fees?\s*(?:குறைவு|அதிகம்|கம்மி)|கட்டணம்(?:\s*(?:குறைவு|அதிகம்|கம்மி))?)/i;

const BOUNDED_GENERAL_FEE_RE =
  /\b(?:generally|typically|usually)\b.*?\b(?:tuition\s+structures?|fees?)\b|பொதுவாக.*கட்டண/i;

const INSTITUTIONAL_STATUS_SUBFAMILIES: readonly { factType: PracticalFactType; pattern: RegExp }[] = [
  {
    factType: "AUTONOMY",
    pattern:
      /\b(?:autonomous(?:\s+(?:college|institution|status))?|thannaa?tchi(?:\s+(?:college|institution|status))?)\b|தன்னாட்சி(?:\s*(?:கல்லூரி|நிறுவனம்|அந்தஸ்து))?/i,
  },
  {
    factType: "AFFILIATION",
    pattern:
      /\b(?:affiliated\s+(?:to|with)|university\s+affiliated|affiliated\s+college|university\s+affiliation)\b|பல்கலைக்கழகத்துடன்\s*இணைக்கப்பட்டுள்ளது|பல்கலைக்கழக\s*இணைப்பு|இணைக்கப்பட்டுள்ளது|இணைப்பு\s*பெற்ற\s*கல்லூரி/i,
  },
  {
    factType: "AICTE",
    pattern: /\baicte(?:\s+(?:approved|approval))?\b|(?:AICTE|ஏஐசிடிஇ)\s*அங்கீகாரம்(?:\s*பெற்றது)?/i,
  },
  { factType: "NBA", pattern: /\bnba\b/i },
  { factType: "NAAC", pattern: /\bnaac\b/i },
  { factType: "NIRF", pattern: /\bnirf\b/i },
  {
    factType: "MINORITY_STATUS",
    pattern:
      /\bminority\s+(?:institution|college|status)\b|\bminority\s+(?:கல்லூரி|நிறுவனம்)|சிறுபான்மை(?:யினர்)?(?:\s*(?:கல்லூரி|நிறுவனம்|அந்தஸ்து))?/i,
  },
];

const ALWAYS_UNGROUNDED_STATUS_RE =
  /\b(?:deemed\s+university|ranked\s+(?:#?\d+|highly)|top\s+\d+\s+college|\d+\s+vacant\s+seats?|seats?\s+vacant|(?:bus|transport|lab|campus)\s+facilities?|smart\s+classrooms?|hostel\s+(?:rooms?|mess|available|facilities))\b/i;

const INSTITUTION_TYPE_GOVT_RE =
  /\b(?:government|govt)\s+(?:college|institution|university\s+college)\b|(?:அரசு\s*(?:கல்லூரி|நிறுவனம்|பொறியியல்\s*கல்லூரி|தொழில்நுட்பக்\s*கல்லூரி))/i;
const INSTITUTION_TYPE_UNIV_RE =
  /\b(?:university\s+(?:college|department|institution))\b|(?:பல்கலைக்கழக\s*(?:கல்லூரி|துறை|நிறுவனம்))/i;
const INSTITUTION_TYPE_CONSTITUENT_RE = /\bconstituent\s+college\b/i;
const INSTITUTION_TYPE_AIDED_RE =
  /\b(?:government[- ]aided|aided)\s+(?:college|institution)\b|(?:அரசு\s*உதவி\s*பெறும்)/i;
const INSTITUTION_TYPE_PRIVATE_RE =
  /\b(?:private|self[- ]financing)\s+(?:college|institution)\b|(?:தனியார்\s*(?:கல்லூரி|நிறுவனம்)|சுயநிதி\s*(?:கல்லூரி|நிறுவனம்))/i;

const MISLABELED_CUTOFF_RE =
  /\b(?:official|closing|predicted|expected|guaranteed|final)\s+(?:closing\s+)?(?:cutoff|cut-off)\b|அதிகாரப்பூர்வ(?:மான)?\s+(?:இறுதி\s+)?கட்-?ஆஃப்/i;
const NEGATED_MISLABEL_RE =
  /\bnot\s+(?:an?\s+)?(?:official|closing|predicted|expected|guaranteed|final)\s+(?:closing\s+)?(?:cutoff|cut-off)\b|(?:official|closing|predicted|expected|guaranteed|final)\s+(?:closing\s+)?(?:cutoff|cut-off)\s*[\)\]]\s*(?:மதிப்பெண்கள்?\s*)?(?:அல்ல|கிடையாது)|அதிகாரப்பூர்வ(?:மான)?\s+(?:இறுதி\s+)?கட்-?ஆஃப்(?:\s*[\(\[][^\)\]]+[\)\]])?(?:\s+மதிப்பெண்கள்?)?\s*(?:அல்ல|கிடையாது)/i;

const KNOWN_BRANCH_NAMES: readonly { code: string; pattern: RegExp }[] = [
  { code: "CS", pattern: /\bcomputer\s+science\b/i },
  { code: "EC", pattern: /\belectronics\s+and\s+communication\b/i },
  { code: "EE", pattern: /\belectrical\s+and\s+electronics\b/i },
  { code: "ME", pattern: /\bmechanical\s+engineering\b/i },
  { code: "CE", pattern: /\bcivil\s+engineering\b/i },
  { code: "IT", pattern: /\binformation\s+technology\b/i },
  { code: "BM", pattern: /\bbiomedical\b/i },
  { code: "AE", pattern: /\baerospace\b/i },
  { code: "CH", pattern: /\bchemical\s+engineering\b/i },
];

const CANONICAL_DECIMALS_OR_TOTALS = new Set([7.5, 200]);

function getGovernedYearStrings(): Set<string> {
  return new Set(HISTORICAL_OBSERVATIONS.getAvailableYears().map((y) => String(y)));
}

function getAllGovernedDistricts(): string[] {
  return [...new Set(Object.values(COHORT_300_METADATA).map((m) => m.district.trim()).filter(Boolean))];
}

/**
 * Provider-independent post-generation validator checking:
 * 1) Non-empty & length <= MAX_RESPONSE_LENGTH
 * 2) Policy / prediction / ranking prohibition
 * 3) Entity fidelity: any cited college code must belong to supplied selected_offerings
 * 4) Numeric fidelity: any cited mark/decimal/3-digit score must match supplied observed_marks or canonical constants
 */
export function validateLlmReply(
  rawText: string,
  payload?: LlmContextPayload,
  groundedEvidenceSnippets: readonly string[] = []
): string {
  const cleaned = rawText.replace(/\s+/g, " ").trim();
  if (!cleaned) {
    throw new UnsafeModelOutputError("Empty model reply", "OTHER_VALIDATOR_ERROR");
  }
  if (UNSAFE_OUTPUT_PATTERNS.some((re) => re.test(cleaned))) {
    throw new UnsafeModelOutputError(
      "Generated text contained prohibited prediction/ranking wording",
      "PREDICTION_LANGUAGE"
    );
  }
  const approvedPracticalFacts: readonly GovernedPracticalFact[] = (payload?.practical_facts ?? []).filter(
    (f) => f.review_state === "APPROVED" && f.truth_state !== "UNAVAILABLE"
  );
  const verifiedPracticalFacts = approvedPracticalFacts.filter((f) => f.truth_state === "VERIFIED");
  const extractFactNumbers = (facts: readonly GovernedPracticalFact[]): number[] => {
    const nums: number[] = [];
    for (const f of facts) {
      if (f.source_year !== null && Number.isFinite(f.source_year)) nums.push(f.source_year);
      if (typeof f.value === "number" && Number.isFinite(f.value)) {
        nums.push(f.value);
      } else if (typeof f.value === "string") {
        const ms = f.value.replace(/,/g, "").match(/\d+(?:\.\d+)?/g) ?? [];
        for (const m of ms) {
          const n = Number(m);
          if (Number.isFinite(n)) nums.push(n);
        }
      }
    }
    return nums;
  };
  const allowedPracticalNumbers = extractFactNumbers(verifiedPracticalFacts);
  const allowedPracticalYears = new Set(
    verifiedPracticalFacts
      .map((f) => f.source_year)
      .filter((y): y is number => y !== null && Number.isFinite(y))
      .map((y) => String(y))
  );

  const groundedLower = groundedEvidenceSnippets.map((s) => s.toLowerCase());
  const sentences = cleaned.split(/(?<!\d)[.!?]+(?!\d)/).map((s) => s.trim()).filter(Boolean);
  for (const sentence of sentences) {
    const clauses = sentence.split(CLAUSE_SPLIT_RE).map((c) => c.trim()).filter(Boolean);
    for (const clause of clauses) {
      if (DISCLAIMER_OR_NEGATION_RE.test(clause)) continue;
      if (groundedLower.some((g) => g.includes(clause.toLowerCase()))) continue;

      if (PLACEMENT_FACT_FAMILY_RE.test(clause)) {
        if (SUBJECTIVE_PLACEMENT_RE.test(clause)) {
          throw new UnsafeModelOutputError("Generated text contained subjective placement claim", "PLACEMENT_FACT");
        }
        const verifiedPlacement = verifiedPracticalFacts.filter(
          (f) =>
            f.fact_type === "PLACEMENT_PERCENTAGE" ||
            f.fact_type === "NUMBER_PLACED" ||
            f.fact_type === "MEDIAN_OR_AVERAGE_PACKAGE" ||
            f.fact_type === "TOP_RECRUITERS"
        );
        if (verifiedPlacement.length === 0) {
          throw new UnsafeModelOutputError("Generated text contained unintroduced placement claim", "PLACEMENT_FACT");
        }
        const clauseForNums = clause.replace(/\(\d{1,4}\)/g, " ").replace(/,/g, "");
        const clauseNums = (clauseForNums.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
        const ungroundedPlacementNum = clauseNums.some(
          (cn) => !allowedPracticalNumbers.some((pn) => Math.abs(pn - cn) < 0.01) && !allowedPracticalYears.has(String(cn))
        );
        if (ungroundedPlacementNum) {
          throw new UnsafeModelOutputError("Generated text contained ungrounded placement statistic", "PLACEMENT_FACT");
        }
      }

      if (FEE_FACT_FAMILY_RE.test(clause)) {
        const verifiedFees = verifiedPracticalFacts.filter(
          (f) =>
            f.fact_type === "TUITION_FEE" ||
            f.fact_type === "SPECIAL_FEE" ||
            f.fact_type === "HOSTEL_FEE" ||
            f.fact_type === "SCHOLARSHIP"
        );
        const hasInstitutionType =
          (payload?.selected_offerings ?? []).some((o) => Boolean(o.institution_type)) ||
          approvedPracticalFacts.some((f) => f.truth_state === "BOUNDED_GENERAL");
        const isBoundedGeneral =
          hasInstitutionType &&
          BOUNDED_GENERAL_FEE_RE.test(clause) &&
          !/[₹]|rs\.?\s*\d|\b\d{3,}\b/i.test(clause);

        if (verifiedFees.length > 0) {
          const clauseForNums = clause.replace(/\(\d{1,4}\)/g, " ").replace(/,/g, "");
          const clauseNums = (clauseForNums.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
          const ungroundedFeeNum = clauseNums.some(
            (cn) => !allowedPracticalNumbers.some((fn) => Math.abs(fn - cn) < 0.01) && !allowedPracticalYears.has(String(cn))
          );
          if (ungroundedFeeNum) {
            throw new UnsafeModelOutputError("Generated text contained ungrounded fee amount", "FEE_FACT");
          }
        } else if (!isBoundedGeneral) {
          throw new UnsafeModelOutputError("Generated text contained unintroduced fee claim", "FEE_FACT");
        }
      }

      if (ALWAYS_UNGROUNDED_STATUS_RE.test(clause)) {
        throw new UnsafeModelOutputError(
          "Generated text contained unintroduced institutional-status claim",
          "INSTITUTIONAL_STATUS"
        );
      }

      for (const sub of INSTITUTIONAL_STATUS_SUBFAMILIES) {
        if (!sub.pattern.test(clause)) continue;
        const verifiedSub = verifiedPracticalFacts.filter((f) => f.fact_type === sub.factType);
        if (verifiedSub.length === 0) {
          throw new UnsafeModelOutputError(
            `Generated text contained unintroduced ${sub.factType} claim`,
            "INSTITUTIONAL_STATUS"
          );
        }
        const valsLower = verifiedSub.map((f) => String(f.value).toLowerCase());
        if (sub.factType === "AUTONOMY" && valsLower.every((v) => v === "false" || v.includes("non_autonomous") || v.includes("not autonomous"))) {
          throw new UnsafeModelOutputError("Contradictory autonomy claim against grounded record", "INSTITUTIONAL_STATUS");
        }
        if (sub.factType === "MINORITY_STATUS" && valsLower.every((v) => v === "false" || v.includes("non_minority") || v.includes("not minority"))) {
          throw new UnsafeModelOutputError("Contradictory minority-status claim against grounded record", "INSTITUTIONAL_STATUS");
        }
        if (sub.factType === "AICTE" && valsLower.every((v) => v === "false" || v.includes("not_approved"))) {
          throw new UnsafeModelOutputError("Contradictory AICTE claim against grounded record", "INSTITUTIONAL_STATUS");
        }
        if (sub.factType === "AFFILIATION") {
          const affMatch = clause.match(/\baffiliated\s+(?:to|with)\s+([A-Za-z][A-Za-z\s]{2,40})/i);
          if (affMatch) {
            const targetUniv = affMatch[1].trim().toLowerCase();
            if (!valsLower.some((v) => v.includes(targetUniv) || targetUniv.includes(v))) {
              throw new UnsafeModelOutputError("Contradictory affiliation claim against grounded record", "INSTITUTIONAL_STATUS");
            }
          }
        }
      }

      // Governed institution-type fidelity (GOVERNMENT, UNIVERSITY, CONSTITUENT, AIDED, SFC)
      let typeCheckClause = clause;
      for (const off of payload?.selected_offerings ?? []) {
        const normName = off.college_name.replace(/\s+/g, " ").trim();
        typeCheckClause = typeCheckClause.split(normName).join(" ");
      }
      const claimsGovt = INSTITUTION_TYPE_GOVT_RE.test(typeCheckClause);
      const claimsUniv = INSTITUTION_TYPE_UNIV_RE.test(typeCheckClause);
      const claimsConstituent = INSTITUTION_TYPE_CONSTITUENT_RE.test(typeCheckClause);
      const claimsAided = INSTITUTION_TYPE_AIDED_RE.test(typeCheckClause);
      const claimsPrivate = INSTITUTION_TYPE_PRIVATE_RE.test(typeCheckClause);

      if (claimsGovt || claimsUniv || claimsConstituent || claimsAided || claimsPrivate) {
        const offerings = payload?.selected_offerings ?? [];
        const matched = offerings.filter((off) => {
          const norm = String(parseInt(off.college_code, 10));
          const shortName = off.college_name.split(",")[0].split("(")[0].trim().toLowerCase();
          return (
            new RegExp(`\\(${norm}\\)`).test(clause) ||
            (shortName.length >= 6 && clause.toLowerCase().includes(shortName))
          );
        });
        const targetOfferings = matched.length > 0 ? matched : offerings;
        const groundedTypes = targetOfferings
          .map((o) => o.institution_type?.toUpperCase())
          .filter((t): t is string => Boolean(t));

        if (groundedTypes.length === 0) {
          throw new UnsafeModelOutputError(
            "Generated text contained institution-type claim without governed institutionType grounding",
            "INSTITUTIONAL_STATUS"
          );
        }

        const isCompatible = (t: string): boolean => {
          if (claimsPrivate) return t === "SFC";
          if (claimsAided) return t === "AIDED";
          if (claimsConstituent) return t === "CONSTITUENT" || t === "GOVERNMENT";
          if (claimsUniv) return t === "UNIVERSITY" || t === "GOVERNMENT";
          if (claimsGovt) return t === "GOVERNMENT" || t === "UNIVERSITY" || t === "CONSTITUENT";
          return false;
        };

        if (!groundedTypes.some(isCompatible)) {
          throw new UnsafeModelOutputError(
            `Contradictory institution-type claim for grounded type(s): ${groundedTypes.join(",")}`,
            "INSTITUTIONAL_STATUS"
          );
        }
      }
    }
  }
  if (MISLABELED_CUTOFF_RE.test(cleaned) && !NEGATED_MISLABEL_RE.test(cleaned)) {
    throw new UnsafeModelOutputError(
      "Generated text relabeled historical minimum mark as official/closing/predicted cutoff",
      "EVIDENCE_FIDELITY"
    );
  }

  if (payload) {
    const governedYears = getGovernedYearStrings();
    const allowedCodes = new Set<string>();
    const allowedNormalizedCodes = new Set<string>();
    const allowedBranchCodes = new Set<string>();
    const allowedYears = new Set<string>();
    const allowedRounds = new Set<string>();
    const allowedCommunities = new Set<string>();
    const allowedQuotas = new Set<string>();
    const allowedMarks: number[] = [];

    for (const off of payload.selected_offerings) {
      const normalized = String(parseInt(off.college_code, 10));
      allowedCodes.add(off.college_code);
      allowedCodes.add(normalized);
      allowedCodes.add(normalized.padStart(4, "0"));
      allowedNormalizedCodes.add(normalized);
      allowedBranchCodes.add(off.branch_code.toUpperCase());
      allowedRounds.add(off.round);
      allowedCommunities.add(off.community.toUpperCase());
      allowedQuotas.add(off.quota);

      for (const [yr, mark] of Object.entries(off.observed_marks)) {
        allowedYears.add(yr);
        if (mark !== null && Number.isFinite(mark)) {
          allowedMarks.push(mark);
        }
      }
    }

    // Check 1 (College Codes & Names):
    // a) Any standalone 4-digit number that is not a grounded year
    const fourDigitMatches = cleaned.match(/\b\d{4}\b/g) ?? [];
    for (const token of fourDigitMatches) {
      if (governedYears.has(token)) {
        if (payload.selected_offerings.length > 0 && !allowedYears.has(token) && !allowedPracticalYears.has(token)) {
          throw new UnsafeModelOutputError(`Evidence mismatch: ungrounded year ${token}`, "EVIDENCE_FIDELITY");
        }
        continue;
      }
      if (allowedPracticalYears.has(token)) continue;
      if (allowedPracticalNumbers.some((pn) => Math.abs(pn - Number(token)) < 0.005)) continue;
      if (!allowedCodes.has(token)) {
        throw new UnsafeModelOutputError(`Entity mismatch: ungrounded 4-digit code ${token}`, "ENTITY_FIDELITY");
      }
    }

    // b) Explicit parenthesized or "college/code <1-4 digits>" citations (catches short codes like 1, 4, 2006)
    const explicitCodeRegex = /(?:college\s*(?:code)?\s*#?\s*|code\s*#?\s*|\()(\d{1,4})\b/gi;
    let codeMatch: RegExpExecArray | null;
    while ((codeMatch = explicitCodeRegex.exec(cleaned)) !== null) {
      const num = codeMatch[1];
      if (governedYears.has(num) || num === "200") continue;
      const normalized = String(parseInt(num, 10));
      if (!allowedCodes.has(num) && !allowedCodes.has(normalized)) {
        throw new UnsafeModelOutputError(`Entity mismatch: ungrounded college code ${num}`, "ENTITY_FIDELITY");
      }
    }

    // c) College name/alias cross-contamination & code+name tuple check
    if (payload.selected_offerings.length > 0) {
      const qLower = cleaned.toLowerCase();
      const allowedAliasesUpper = new Set<string>();
      for (const off of payload.selected_offerings) {
        const norm = String(parseInt(off.college_code, 10));
        const meta = COHORT_300_METADATA[norm] ?? COHORT_300_METADATA[off.college_code];
        if (meta) {
          for (const a of meta.aliases) allowedAliasesUpper.add(a.toUpperCase());
        }
        // If code is cited as (1) or (2006), verify at least one significant token from college_name/aliases matches
        const hasCodeCitation = new RegExp(`\\(${norm}\\)`).test(cleaned) || new RegExp(`\\(${off.college_code}\\)`).test(cleaned);
        if (hasCodeCitation) {
          const nameTokens = off.college_name
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, " ")
            .split(/\s+/)
            .filter((w) => w.length >= 4 && w !== "college" && w !== "engineering" && w !== "institute" && w !== "technology");
          const aliasTokens = (meta?.aliases ?? []).map((a) => a.toLowerCase()).filter((a) => a.length >= 3);
          const allExpected = [...nameTokens, ...aliasTokens];
          const matchesOwnName = allExpected.some((t) => {
            const esc = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            return new RegExp(`\\b${esc}\\b`, "i").test(qLower);
          });
          if (allExpected.length > 0 && !matchesOwnName) {
            throw new UnsafeModelOutputError(
              `Entity mismatch: college code ${off.college_code} paired with wrong name`,
              "ENTITY_FIDELITY"
            );
          }
        }
      }

      for (const meta of Object.values(COHORT_300_METADATA)) {
        if (allowedNormalizedCodes.has(String(parseInt(meta.code, 10)))) continue;
        for (const alias of meta.aliases) {
          if (alias.length < 3) continue;
          const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          if (new RegExp(`\\b${escaped}\\b`, "i").test(qLower)) {
            throw new UnsafeModelOutputError(`Entity mismatch: ungrounded college name/alias ${alias}`, "ENTITY_FIDELITY");
          }
        }
      }

      // d) Branch-pairing fidelity (reject ungrounded branch codes or branch names not paired with selected college)
      const GOVERNED_INSTITUTION_TYPE_TOKENS = new Set([
        "GOVERNMENT",
        "UNIVERSITY",
        "AIDED",
        "CONSTITUENT",
        "SFC",
      ]);
      const branchCodeParenMatches = cleaned.match(/\(([A-Z]{2,4})\)/g) ?? [];
      for (const token of branchCodeParenMatches) {
        const bCode = token.slice(1, -1).toUpperCase();
        if (bCode === "OC" || bCode === "BC" || bCode === "SC" || bCode === "ST" || bCode === "TNEA") continue;
        if (GOVERNED_INSTITUTION_TYPE_TOKENS.has(bCode)) continue;
        if (allowedAliasesUpper.has(bCode)) continue;
        if (!allowedBranchCodes.has(bCode)) {
          throw new UnsafeModelOutputError(`Entity mismatch: unpaired or fake branch code ${bCode}`, "ENTITY_FIDELITY");
        }
      }
      for (const kb of KNOWN_BRANCH_NAMES) {
        if (kb.pattern.test(cleaned) && !allowedBranchCodes.has(kb.code)) {
          throw new UnsafeModelOutputError(`Entity mismatch: unpaired branch name ${kb.code}`, "ENTITY_FIDELITY");
        }
      }

      // e) Evidence tuple fidelity: round, community, quota
      if (!allowedRounds.has("ALL")) {
        const roundMatches = [...cleaned.matchAll(/(?:round|சுற்று)\s*([1-3])/gi)];
        for (const rm of roundMatches) {
          const citedRound = `ROUND_${rm[1]}`;
          if (!allowedRounds.has(citedRound)) {
            throw new UnsafeModelOutputError(`Evidence mismatch: ungrounded round ${citedRound}`, "EVIDENCE_FIDELITY");
          }
        }
      }

      const commMatches = cleaned.match(/\b(OC|BC|BCM|MBC|SC|SCA|ST)\b/g) ?? [];
      for (const cm of commMatches) {
        if (!allowedCommunities.has(cm.toUpperCase())) {
          throw new UnsafeModelOutputError(`Evidence mismatch: ungrounded community ${cm}`, "EVIDENCE_FIDELITY");
        }
      }

      if (/(?:7\.5%|அரசுப்\s*பள்ளி)/i.test(cleaned) && !allowedQuotas.has("GOVT_SCHOOL_7_5")) {
        throw new UnsafeModelOutputError("Evidence mismatch: ungrounded 7.5% quota reference", "QUOTA_FIDELITY");
      }
      if (/(?:general\s+academic|பொதுக்\s*கல்விப்\s*பிரிவு)/i.test(cleaned) && !allowedQuotas.has("GENERAL_ACADEMIC")) {
        throw new UnsafeModelOutputError("Evidence mismatch: ungrounded General Academic quota reference", "QUOTA_FIDELITY");
      }

      // f) College -> District fidelity (only when district is present in grounded offerings)
      const offeringsWithDistrict = payload.selected_offerings.filter((o) => Boolean(o.district?.trim()));
      if (offeringsWithDistrict.length > 0) {
        const expandDistrictAliases = (d: string): string[] => {
          const low = d.trim().toLowerCase();
          if (low === "tiruvallur" || low === "thiruvallur") return ["tiruvallur", "thiruvallur"];
          if (low === "tiruchirappalli" || low === "trichy") return ["tiruchirappalli", "trichy"];
          if (low === "kanchipuram" || low === "kancheepuram") return ["kanchipuram", "kancheepuram"];
          if (low === "thoothukudi" || low === "tuticorin") return ["thoothukudi", "tuticorin"];
          return [low];
        };

        const allowedDistricts = new Set(
          offeringsWithDistrict.flatMap((o) => expandDistrictAliases(o.district))
        );
        const governedDistricts = getAllGovernedDistricts();

        // Replace exact verbatim college_name strings with their canonical code marker so postal
        // addresses inside official college_name (e.g. "... Thiruvallur District, Chennai-600123")
        // do not false-positive while preserving college-to-district segment matching.
        let textForDistrictCheck = cleaned;
        for (const off of offeringsWithDistrict) {
          const norm = String(parseInt(off.college_code, 10));
          const normName = off.college_name.replace(/\s+/g, " ").trim();
          const cleanName = normName.replace(/\.+$/, "");
          textForDistrictCheck = textForDistrictCheck
            .split(normName)
            .join(` (${norm}) `)
            .split(cleanName)
            .join(` (${norm}) `);
        }

        for (const dist of governedDistricts) {
          const esc = dist.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          if (
            new RegExp(`\\b${esc}\\b`, "i").test(textForDistrictCheck) &&
            !allowedDistricts.has(dist.toLowerCase())
          ) {
            throw new UnsafeModelOutputError(`Entity mismatch: ungrounded district ${dist}`, "DISTRICT_FIDELITY");
          }
        }

        const inventedDistrictMatches = [...textForDistrictCheck.matchAll(/\b([a-z]{3,20})\s+district\b/gi)];
        for (const dm of inventedDistrictMatches) {
          const candidate = dm[1].toLowerCase();
          if (candidate === "same" || candidate === "this" || candidate === "your" || candidate === "home") continue;
          if (!allowedDistricts.has(candidate)) {
            throw new UnsafeModelOutputError(`Entity mismatch: invented district ${dm[1]}`, "DISTRICT_FIDELITY");
          }
        }

        const segments = textForDistrictCheck
          .split(/(?<!\d)[.!?]+(?!\d)|\s*\|\s*|(?=\b\d+\.\s)/)
          .map((s) => s.trim())
          .filter(Boolean);
        for (const seg of segments) {
          const segLower = seg.toLowerCase();
          const mentionedOfferings = offeringsWithDistrict.filter((off) => {
            const norm = String(parseInt(off.college_code, 10));
            const meta = COHORT_300_METADATA[norm] ?? COHORT_300_METADATA[off.college_code];
            const aliases = (meta?.aliases ?? []).filter((a) => a.length >= 3);
            const shortName = off.college_name.split(",")[0].split("(")[0].trim().toLowerCase();
            return (
              new RegExp(`\\(${norm}\\)`).test(seg) ||
              (shortName.length >= 6 && segLower.includes(shortName)) ||
              aliases.some((a) => new RegExp(`\\b${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(segLower))
            );
          });

          if (mentionedOfferings.length > 0) {
            const segAllowedDistricts = new Set(
              mentionedOfferings.flatMap((o) => expandDistrictAliases(o.district))
            );
            for (const dist of governedDistricts) {
              const esc = dist.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
              if (
                new RegExp(`\\b${esc}\\b`, "i").test(seg) &&
                !segAllowedDistricts.has(dist.toLowerCase())
              ) {
                throw new UnsafeModelOutputError(
                  `Entity mismatch: wrong district ${dist} for college ${mentionedOfferings.map((o) => o.college_code).join(",")}`,
                  "DISTRICT_FIDELITY"
                );
              }
            }
          }
        }
      }
    }

    // Check 2 (Cutoff / Mark Numbers):
    // Any decimal mark (e.g. 186.50, 198.5) or 3-digit score (100-200) must match supplied marks or canonical constants
    const numericMatches = cleaned.match(/\b\d{2,3}\.\d{1,2}\b|\b(?:1\d{2}|200)\b/g) ?? [];
    for (const numStr of numericMatches) {
      const val = Number(numStr);
      if (!Number.isFinite(val)) continue;
      if (CANONICAL_DECIMALS_OR_TOTALS.has(val)) continue;
      const matchesSupplied =
        allowedMarks.some((m) => Math.abs(m - val) < 0.005) ||
        allowedPracticalNumbers.some((pn) => Math.abs(pn - val) < 0.005);
      if (!matchesSupplied) {
        throw new UnsafeModelOutputError(`Numeric fidelity mismatch: ungrounded mark ${numStr}`, "NUMERICAL_FIDELITY");
      }
    }
  }

  if (cleaned.length <= MAX_RESPONSE_LENGTH) return cleaned;
  const slice = cleaned.slice(0, MAX_RESPONSE_LENGTH - 1);
  const lastPeriod = Math.max(slice.lastIndexOf("."), slice.lastIndexOf("!"), slice.lastIndexOf("?"));
  if (lastPeriod >= Math.floor(MAX_RESPONSE_LENGTH * 0.6)) {
    return slice.slice(0, lastPeriod + 1);
  }
  return slice + "…";
}
