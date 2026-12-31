import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import { APPROVED_BRANCH_COPY, isReleasedBranchCopy } from "../m4/branch-copy.ts";
import { getBranchCareerProfile } from "../m4/branch-career-enrichment.ts";
import { getApprovedCollegeFields } from "../m4/approved-college-fields.ts";
import { COHORT_300_METADATA } from "../m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";
import { detectRequestedBranchCodes } from "./context-resolver.ts";
import { GOVERNED_PORTAL_HOSTS } from "./evidence-registry.ts";
import { formatM9BranchLabel } from "./m9-handoff.ts";
import {
  MAX_GROUNDED_COMPARISON_EXPLANATION_LENGTH,
  MAX_RESPONSE_LENGTH,
  type GovernedPracticalFact,
  type LlmContextPayload,
  type M9ApprovedBranchOverview,
  type M9DirectoryCollegeSummary,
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
  | "SCRIPT_CORRUPTION"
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
  /\b(?:tier[- ]?1(?:\s+(?:college|institution|therefore\s+better))?|therefore\s+better|(?:dhaan|thaan)\s+nalladhu|\bsirandhadhu)\b/i,
  /\b(?:predicted|expected|likely|estimated|probable|projected|forecast(?:ed)?)\s+(?:closing\s+|admission\s+)?(?:cutoff|cut-off|mark|marks|score|rank)\b/i,
  /(பாதுகாப்பான\s*(?:கல்லூரி|தேர்வு)|உறுதியாக\s*கிடைக்குமா|உறுதியாக\s*கிடைக்கும்|சேர்க்கை\s*உத்தரவாதம்(?!\s*(?:அல்ல|கிடையாது))|எதிர்பார்க்கப்படும்\s*கட்-ஆஃப்|கிடைக்க\s*வாய்ப்பு|இதைத்\s*தேர்ந்தெடுக்கவும்|இந்த\s*கல்லூரி\s*சிறந்தது|தான்\s*நல்லது|(?<!வேலைவாய்ப்பு\s*)சிறந்தது(?:\s|$|\.|!))/i,
];

const DISCLAIMER_OR_NEGATION_RE =
  /\b(?:not\s+(?:established|verified|available|grounded|provided|confirmed|shown|covered|published|disclosed|recorded|reported|listed|supplied|included)|no\s+(?:governed|verified|available|published|primary|exact)\s+(?:[\w-]+\s+){0,3}(?:data|information|evidence|records?|circulars?|details?|numbers?|figures?|cohorts?|fees?|placements?)|(?:is|are|remain(?:s)?|stay(?:s)?)\s+(?:currently\s+|yet\s+|still\s+)?(?:unavailable|unverified|unknown|unpublished|unconfirmed)|unverified\s+(?:here|in\s+(?:current|our))|don't\s+have|do\s+not\s+have|cannot\s+(?:confirm|verify|establish)|not\s+in\s+(?:the\s+)?(?:current|supplied|governed)\s+(?:data|evidence)|should\s+be\s+checked\s+(?:from|in|on)\s+(?:each\s+college(?:'s)?\s+|their\s+|the\s+)?official|\b(?:lack(?:s|ing)?|missing|without)\s+(?:primary|verified|governed|published|official|exact|detailed)?\s*(?:[\w-]+\s+){0,3}(?:data|information|evidence|records?|circulars?|details?|numbers?|figures?|cohorts?|fees?|placements?))\b|(?:உறுதி\s*செய்யப்படவில்லை|உறுதிப்படுத்தப்படவில்லை|உறுதிசெய்யப்படாத|சரிபார்க்கப்படவில்லை|சரிபார்க்கப்\s*பெறவில்லை|அறிவிக்கப்படவில்லை|நிறுவப்படவில்லை|குறிப்பிடப்படவில்லை|வெளியிடப்படவில்லை|கிடைக்கப்\s*பெறவில்லை|உறுதி\s*செய்ய\s*முடியாது|தெரியவில்லை|தெரியாத|இடம்\s*பெறவில்லை|(?:தற்போதைய|ஆளுகை\s*செய்யப்பட்ட)\s*தரவில்\s*(?:இல்லை|கிடைக்கவில்லை|உறுதிப்படுத்தப்படவில்லை)|(?:தகவல்|தரவு|சான்று)(?:கள்)?\s*(?:இல்லை|கிடைக்கவில்லை)|ஆதாரம்\s*இல்லை)/i;

const CONTRAST_BOUNDARY_RE =
  /(?:;|\s*\b(?:but|however|although|though|yet|nevertheless|still|while)\b\s*|\s*(?:ஆனால்|இருந்தாலும்|எனினும்|ஆயினும்)\s*)/i;

const COMMA_LIST_SPLIT_RE = /,\s+/;

const CLAUSE_SPLIT_RE =
  /(?:;|,\s+|\s*\b(?:but|however|although|though|yet|nevertheless|still|while)\b\s*|\s*(?:ஆனால்|இருந்தாலும்|எனினும்|ஆயினும்)\s*)/i;

const POSITIVE_ASSERTION_VERB_RE =
  /\b(?:is|are|was|were|has|have|had|holds?|offers?|reported|recorded|achieved|secured|provides?|charges?|costs?|ranked|enjoys?|boasts?)\b|(?:உள்ளது|உள்ளன|பெற்றுள்ளது|வழங்குகிறது|குறைவாக\s*உள்ளது|அதிகமாக\s*உள்ளது|சிறப்பாக\s*உள்ளது)/i;

const EXPLICIT_NUMERIC_OR_GRADE_STAT_RE =
  /(?:₹|rs\.?)\s*\d|\d+(?:\.\d+)?%|\b\d+(?:\.\d+)?\s*lpa\b|\bnirf\s*(?:rank|#)?\s*\d+\b|\btop\s+\d+\b|\bnaac\s*(?:grade\s*)?(?:A\+\+|A\+|A|B\+\+|B\+|B|C)\b/i;

const PLACEMENT_FACT_FAMILY_RE =
  /\b(?:(?:excellent|good|great|better|strong|high|top|best|impressive|100%|9\d%)\s+placements?|high\s+placement\s+rate|top\s+recruiters|(?:good|high|attractive|median|average|highest)\s+(?:salary|package|ctc)|strong\s+industry\s+exposure|\d+(?:\.\d+)?%\s*(?:placement|placed)|\d+\s*(?:students\s+)?placed|\d+(?:\.\d+)?\s*lpa|(?:average|highest|median)\s+package\s*(?:is|of|:)|placement\s+(?:nalla|sirandhadhu|percentage|rate|record)|reported\s+\d+(?:\.\d+)?%\s+placement)\b|(?:placement\s*(?:நல்லா|சிறப்பு|அதிகம்)|நல்ல\s*placement|வேலைவாய்ப்பு\s*(?:\d+|சதவீதம்|நல்ல|சிறந்த|அதிகம்)|சிறந்த\s*வேலைவாய்ப்பு)/i;

const SUBJECTIVE_PLACEMENT_RE =
  /\b(?:(?:excellent|good|great|better|strong|top|best|impressive|guaranteed)\s+placements?|top\s+placement\s+college|placement\s+(?:nalla|sirandhadhu))\b|(?:placement\s*(?:நல்லா|சிறப்பு|அதிகம்)|நல்ல\s*placement|சிறந்த\s*வேலைவாய்ப்பு)/i;

const FEE_FACT_FAMILY_RE =
  /\b(?:cheap|cheaper|cheapest|affordable|costly|expensive|low[- ]cost|high[- ]cost|budget[- ]friendly|(?:affordable|low|lower|cheap|cheaper|reasonable|nominal|high|higher|expensive|moderate)\s+(?:tuition\s+|hostel\s+|college\s+)?(?:fees?|structures?)|fees?\s+(?:(?:is|are|was|were)\s+)?(?:very\s+|much\s+)?(?:low|lower|high|higher|affordable|cheap|cheaper|expensive|costly|less|more|kammi|adhigam)|(?:tuition|hostel|annual|semester|yearly)\s+fee\s*(?:is|are|of|:)|(?:tuition|special|hostel)\s+fee)\b|(?:₹|rs\.?)\s*[\d,]+|(?:fees?\s*(?:குறைவு|அதிகம்|கம்மி)|கட்டணம்(?:\s*(?:குறைவு|அதிகம்|கம்மி|குறைவாக\s*(?:இருக்கும்|உள்ளது)|அதிகமாக\s*(?:இருக்கும்|உள்ளது)))?)/i;

const QUALITATIVE_FEE_RE =
  /\b(?:cheap|cheaper|cheapest|affordable|costly|expensive|low[- ]cost|high[- ]cost|budget[- ]friendly|kammi|adhigam|(?:low|lower|high|higher|cheaper)\s+(?:tuition\s+)?(?:fees?|structures?)|(?:tuition|special|hostel|annual|semester)?\s*fees?\s+(?:(?:is|are|was|were)\s+)?(?:very\s+|much\s+)?(?:low|lower|less|high|higher|cheap|cheaper|affordable|expensive|costly|kammi|adhigam))\b|(?:கட்டணம்\s*(?:குறைவு|அதிகம்|கம்மி|குறைவாக\s*(?:இருக்கும்|உள்ளது)|அதிகமாக\s*(?:இருக்கும்|உள்ளது))|fees?\s*(?:குறைவு|அதிகம்|கம்மி))/i;

const NEGATIVE_FACT_VALUES = new Set([
  "false",
  "no",
  "none",
  "unavailable",
  "not_approved",
  "not_accredited",
  "not_ranked",
  "non_autonomous",
  "not_autonomous",
  "non_minority",
  "not_minority",
  "unranked",
  "n/a",
  "not_established",
]);

const UNIVERSITY_ALIAS_MAP: readonly { canonical: string; patterns: readonly RegExp[] }[] = [
  { canonical: "anna university", patterns: [/\banna\s+university\b/i, /அண்ணா\s*பல்கலை/i] },
  { canonical: "bharathiar", patterns: [/\bbharathiar\b/i, /பாரதியார்/i] },
  { canonical: "bharathidasan", patterns: [/\bbharathidasan\b/i, /பாரதிதாசன்/i] },
  { canonical: "madurai kamaraj", patterns: [/\bmadurai\s+kamaraj\b/i, /மதுரை\s*காமராஜர்/i] },
  { canonical: "manonmaniam", patterns: [/\bmanonmaniam\b/i, /மனோன்மணியம்/i] },
  { canonical: "periyar", patterns: [/\bperiyar\b/i, /பெரியார்/i] },
  { canonical: "thiruvalluvar", patterns: [/\bthiruvalluvar\b/i, /திருவள்ளுவர்/i] },
  { canonical: "annamalai", patterns: [/\bannamalai\b/i, /அண்ணாமலை/i] },
  { canonical: "madras", patterns: [/\buniversity\s+of\s+madras\b/i, /\bmadras\s+university\b/i, /சென்னை\s*பல்கலை/i] },
];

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
const NEGATED_PUBLISHED_CUTOFF_RE = /\bnot\s+(?:an?\s+)?(?:official\s+)?published\s+(?:closing\s+)?(?:cutoff|cut-off)\b/i;
const NEGATED_MISLABEL_RE =
  /\bnot\s+(?:an?\s+)?(?:official|closing|predicted|expected|guaranteed|final)\s+(?:closing\s+)?(?:cutoff|cut-off)\b|(?:official|closing|predicted|expected|guaranteed|final)\s+(?:closing\s+)?(?:cutoff|cut-off)(?:\s*[\)\]])?(?:\s*மதிப்பெண்கள்?)?\s*(?:அல்ல|கிடையாது)|அதிகாரப்பூர்வ(?:மான)?\s+(?:இறுதி\s+)?கட்-?ஆஃப்(?:\s*[\(\[][^\)\]]+[\)\]])?(?:\s+மதிப்பெண்கள்?)?\s*(?:அல்ல|கிடையாது)/i;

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

/**
 * Non-Tamil Indic Unicode blocks (Devanagari, Bengali, Gurmukhi, Gujarati, Oriya,
 * Telugu, Kannada, Malayalam) that should NEVER appear inside a Tamil reply.
 * Latin / English technical terms (CSE, ECE, TNEA, G.O. 221, Round 1, AI) are preserved.
 */
const NON_TAMIL_INDIC_SCRIPT_RE = /[\u0900-\u0B7F\u0C00-\u0D7F]/;

const UNSUPPORTED_PROCEDURAL_OR_SPECULATIVE_RE =
  /HM\s*[+\/]\s*CEO|\bbonafide\b|\bwithin\s+5\s+days\b|5\s*நாட்களுக்குள்|If no candidate in a given community/i;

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
const STRAY_NON_TAMIL_LATIN_SCRIPT_RE =
  /[\u4E00-\u9FFF\u3400-\u4DBF\u0400-\u04FF\u0980-\u09FF\u0900-\u097F\u0600-\u06FF]/u;
const MIXED_TAMIL_LATIN_CORRUPTION_RE =
  /[\u0B80-\u0BFF][a-z]|[\u0B80-\u0BFF]{2,}\s+(?:cent|tion|ment|ance|ence)(?=[\s.,!?]|$)/u;

function getApprovedSnapshotFactsAndColleges(
  payload?: LlmContextPayload
): {
  readonly snapshotFacts: GovernedPracticalFact[];
  readonly snapshotColleges: M9DirectoryCollegeSummary[];
  readonly groundedHostelCodes: Set<string>;
  readonly groundedLabCodes: Set<string>;
  readonly groundedFeeNotesByCode: Map<string, string>;
} {
  const snapshotFacts: GovernedPracticalFact[] = [];
  const snapshotCollegesMap = new Map<string, M9DirectoryCollegeSummary>();
  const groundedHostelCodes = new Set<string>();
  const groundedLabCodes = new Set<string>();
  const groundedFeeNotesByCode = new Map<string, string>();
  const seenFactKeys = new Set<string>();

  const pushFact = (fact: GovernedPracticalFact) => {
    const key = `${fact.entity_id}~${fact.fact_type}~${String(fact.value)}`;
    if (seenFactKeys.has(key)) return;
    seenFactKeys.add(key);
    snapshotFacts.push(fact);
  };

  for (const rk of payload?.retrieved_knowledge ?? []) {
    if (rk.governanceState !== "APPROVED") continue;
    const isComparisonSnapshot =
      rk.knowledgeId === "GOVERNED_COMPARISON_SNAPSHOT" ||
      rk.factFamily === "INSTITUTIONAL_COMPARISON" ||
      rk.factFamily === "INSTITUTIONAL_PROFILE" ||
      rk.entityScope === "COLLEGE";
    if (!isComparisonSnapshot) continue;

    let currentCode: string | null =
      rk.entityScope === "COLLEGE" && rk.entityId && /^\d{1,4}$/.test(rk.entityId.trim())
        ? String(parseInt(rk.entityId.trim(), 10))
        : null;

    const lines = rk.content.split(/\n+/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      if (/^(?:2\.\s*(?:Discipline|பாடப்பிரிவு)|3\.\s*(?:Regular|முக்கியக்)|4\.\s*(?:Balanced|Practical|அடுத்த)|5\.\s*Unknown|6\.\s*Practical)/i.test(line)) {
        currentCode = null;
        continue;
      }
      const headerCodeMatch = /^(?:•\s*|Option\s+[A-Z]:\s*|விருப்பம்\s+[A-Z]:\s*)/i.test(line)
        ? line.match(/\((\d{1,4})(?:,|\))/)
        : line.match(/^.*?\((\d{1,4})\)(?:\s*—|\s*:|\s*\|)/);
      if (headerCodeMatch && COHORT_300_METADATA[String(parseInt(headerCodeMatch[1], 10))]) {
        currentCode = String(parseInt(headerCodeMatch[1], 10));
        const meta = COHORT_300_METADATA[currentCode]!;
        if (!snapshotCollegesMap.has(currentCode)) {
          snapshotCollegesMap.set(currentCode, {
            college_code: meta.code,
            college_name: meta.name,
            district: meta.district,
            institution_type: meta.type,
            matching_branches: [],
          });
        }
      }
      if (!currentCode) continue;

      const verifiedPart = line.split(/(?:\|\s*(?:Unverified here|Unavailable here|அறியப்படாதவை|இன்னும்\s*சரிபார்க்கப்படாதவை):|\bUnverified here:|தரவில்\s*உறுதிப்படுத்தப்படாதவை:|இன்னும்\s*சரிபார்க்கப்படாதவை:)/i)[0] ?? "";
      if (!verifiedPart.trim() || /\b(?:Held|Expired|EXPIRED_NEEDS_REFRESH|CONFLICT_HELD)\b/i.test(verifiedPart)) {
        continue;
      }

      if (/\bAutonomous\b|தன்னாட்சி/i.test(verifiedPart) && !/\b(?:Not\s+autonomous|Non[- ]autonomous|தன்னாட்சி\s*இல்லை|தன்னாட்சி\s*அல்ல)\b/i.test(verifiedPart)) {
        pushFact({
          fact_type: "AUTONOMY",
          value: "AUTONOMOUS",
          entity_id: currentCode,
          source_type: "OFFICIAL_TNEA_CIRCULAR",
          source_reference: rk.provenance.sourceName,
          source_year: rk.effectiveYear ?? 2026,
          review_state: "APPROVED",
          truth_state: "VERIFIED",
          locator: rk.provenance.sourceReference,
        });
      }
      const naacMatch = verifiedPart.match(/\bNAAC(?:\s*\([^)]*\))?(?::\s*|\s+)([^·|\n]+)/i);
      if (naacMatch && !/not\s*verified|unavailable|expired|not_accredited/i.test(naacMatch[1])) {
        pushFact({
          fact_type: "NAAC",
          value: naacMatch[1].trim(),
          entity_id: currentCode,
          source_type: "INSTITUTION_APPROVAL_RECORD",
          source_reference: rk.provenance.sourceName,
          source_year: rk.effectiveYear ?? 2026,
          review_state: "APPROVED",
          truth_state: "VERIFIED",
        });
      }
      const nbaMatch = verifiedPart.match(/\bNBA(?:\s*\([^)]*\))?:\s*([^·|\n]+)/i);
      if (nbaMatch && !/not\s*verified|unavailable|expired|not_accredited/i.test(nbaMatch[1])) {
        pushFact({
          fact_type: "NBA",
          value: nbaMatch[1].trim(),
          entity_id: currentCode,
          source_type: "INSTITUTION_APPROVAL_RECORD",
          source_reference: rk.provenance.sourceName,
          source_year: rk.effectiveYear ?? 2026,
          review_state: "APPROVED",
          truth_state: "VERIFIED",
        });
      }
      const nirfPlaceMatch = verifiedPart.match(/\bNIRF\s+(?:Placements|UG-?4\s*yr)[^:]*:\s*([^·|\n]+)/i);
      const nirfRankMatch = verifiedPart.match(/\bNIRF\s*(?:Rank|#)?:\s*(\d+)/i);
      if (nirfPlaceMatch && !/not\s*verified|unavailable/i.test(nirfPlaceMatch[1])) {
        pushFact({
          fact_type: "NIRF",
          value: nirfPlaceMatch[1].trim(),
          entity_id: currentCode,
          source_type: "NIRF_OR_INSTITUTION_REPORT",
          source_reference: rk.provenance.sourceName,
          source_year: rk.effectiveYear ?? 2026,
          review_state: "APPROVED",
          truth_state: "VERIFIED",
        });
        pushFact({
          fact_type: "NUMBER_PLACED",
          value: nirfPlaceMatch[1].trim(),
          entity_id: currentCode,
          source_type: "NIRF_OR_INSTITUTION_REPORT",
          source_reference: rk.provenance.sourceName,
          source_year: rk.effectiveYear ?? 2026,
          review_state: "APPROVED",
          truth_state: "VERIFIED",
        });
        if (/median|₹|lpa|salary|சம்பளம்/i.test(nirfPlaceMatch[1])) {
          pushFact({
            fact_type: "MEDIAN_OR_AVERAGE_PACKAGE",
            value: nirfPlaceMatch[1].trim(),
            entity_id: currentCode,
            source_type: "NIRF_OR_INSTITUTION_REPORT",
            source_reference: rk.provenance.sourceName,
            source_year: rk.effectiveYear ?? 2026,
            review_state: "APPROVED",
            truth_state: "VERIFIED",
          });
        }
      } else if (nirfRankMatch) {
        pushFact({
          fact_type: "NIRF",
          value: nirfRankMatch[1]!,
          entity_id: currentCode,
          source_type: "NIRF_OR_INSTITUTION_REPORT",
          source_reference: rk.provenance.sourceName,
          source_year: rk.effectiveYear ?? 2026,
          review_state: "APPROVED",
          truth_state: "VERIFIED",
        });
      }
      if (/\bHostels?:\s*(?:Boys|Girls|Available|மாணவர்|மாணவியர்)/i.test(verifiedPart) && !/not\s*verified|unavailable/i.test(verifiedPart)) {
        groundedHostelCodes.add(currentCode);
      }
      if (/\bLabs\/CoEs?:/i.test(verifiedPart)) {
        groundedLabCodes.add(currentCode);
      }
      const feeMatch = verifiedPart.match(/\bFees?(?:\s+schedule)?:\s*([^·|\n]+)/i);
      if (feeMatch && /(?:₹|rs\.?)\s*[\d,]+/i.test(feeMatch[1]) && !/not\s*verified|unavailable/i.test(feeMatch[1])) {
        pushFact({
          fact_type: "TUITION_FEE",
          value: feeMatch[1].trim(),
          entity_id: currentCode,
          source_type: "OFFICIAL_TNEA_CIRCULAR",
          source_reference: rk.provenance.sourceName,
          source_year: rk.effectiveYear ?? 2026,
          review_state: "APPROVED",
          truth_state: "VERIFIED",
        });
        groundedFeeNotesByCode.set(currentCode, feeMatch[1].trim());
      }
    }
  }

  return {
    snapshotFacts,
    snapshotColleges: [...snapshotCollegesMap.values()],
    groundedHostelCodes,
    groundedLabCodes,
    groundedFeeNotesByCode,
  };
}

/**
 * Shared safety, privacy, and script-purity check usable for BOTH deterministic/reviewed
 * responses (preserving multiline formatting) and LLM-generated conversational replies.
 */
export function validateSafetyAndPrivacyInvariants(rawText: string, language?: SupportedLanguage): void {
  const cleaned = rawText
    .replace(new RegExp(STRAY_NON_TAMIL_LATIN_SCRIPT_RE.source, "gu"), "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) {
    throw new UnsafeModelOutputError("Empty model reply", "OTHER_VALIDATOR_ERROR");
  }
  if (MIXED_TAMIL_LATIN_CORRUPTION_RE.test(cleaned)) {
    throw new UnsafeModelOutputError(
      "Generated text contained mixed Tamil-Latin subword corruption",
      "OTHER_VALIDATOR_ERROR"
    );
  }
  if (MISLABELED_CUTOFF_RE.test(cleaned) && !NEGATED_MISLABEL_RE.test(cleaned) && !NEGATED_PUBLISHED_CUTOFF_RE.test(cleaned)) {
    throw new UnsafeModelOutputError(
      "Generated text relabeled historical minimum mark as official/closing/predicted cutoff",
      "EVIDENCE_FIDELITY"
    );
  }
  if ((language === "ta" || /[\u0B80-\u0BFF]/.test(cleaned)) && NON_TAMIL_INDIC_SCRIPT_RE.test(cleaned)) {
    throw new UnsafeModelOutputError(
      "Tamil script corruption: non-Tamil Indic character detected in Tamil output",
      "SCRIPT_CORRUPTION"
    );
  }
  if (UNSUPPORTED_PROCEDURAL_OR_SPECULATIVE_RE.test(cleaned)) {
    throw new UnsafeModelOutputError(
      "Generated text contains unsupported procedural wording or speculative missing-record cause",
      "EVIDENCE_FIDELITY"
    );
  }
}

/** One bounded response budget shared by generation, provider validation and final composition. */
export function resolveGroundedResponseLimit(payload: LlmContextPayload): number {
  const interpretation = payload.adaptive_request_interpretation;
  const requested = interpretation?.requestedEntities;
  const collegeCount = requested?.collegeCodes.length ?? 0;
  const branchCount = Math.max(
    requested?.branchCodes.length ?? 0,
    payload.branch_overviews?.length ?? 0,
  );
  const q = payload.student_question;
  const asksForLearningOrLabs =
    /\b(?:learn|stud(?:y|ies)|subjects?|curriculum|labs?|laborator(?:y|ies)|practical|padip+om|padik+a|karp+om)\b|படிப்|கற்ப|பாடங்|ஆய்வக|செய்முறை/i.test(q);
  const asksForCareersOrComparison =
    /\b(?:careers?|jobs?|work|higher\s+stud(?:y|ies)|compare|differ(?:ence|s)?|velai)\b|வேலை|பணி|மேற்படிப்|ஒப்பிடு|வேறுபாடு|வேறுபடு/i.test(q);
  const asksForCollegeTradeoff =
    /\b(?:compare|difference|afford|fees?|costs?|budget|trade[- ]?off|suitable|which\s+one|choice[- ]?filling|shortlist)\b|ஒப்பிடு|வேறுபாடு|கட்டண|செலவு|பொருத்த|எது|விருப்பப்?\s*பதிவு/i.test(q);
  const asksForContextualAffordability =
    /\b(?:day[- ]?scholar|commut(?:e|ing)|daily\s+bus|bus[- ]?la|hostel\s+thevai\s+illai|budget)\b|வீட்டிலிருந்தே|பஸ்ல|விடுதி\s*(?:தேவை\s*இல்லை|வேண்டாம்)|குடும்ப\s*(?:பட்ஜெட்|வருமானம்)/i.test(q);
  if (
    (collegeCount >= 2 && (interpretation?.responseComplexity === "COMPLEX_TRADEOFF" || asksForCollegeTradeoff)) ||
    (branchCount >= 2 && (asksForLearningOrLabs || asksForCareersOrComparison))
  ) {
    return MAX_GROUNDED_COMPARISON_EXPLANATION_LENGTH;
  }
  if (
    asksForContextualAffordability ||
    (branchCount >= 3 && (interpretation?.learnerStage === "zero_knowledge" || interpretation?.primaryIntent === "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION"))
  ) {
    return 1300;
  }
  return MAX_RESPONSE_LENGTH;
}

export function validateLlmReply(
  rawText: string,
  payload?: LlmContextPayload,
  groundedEvidenceSnippets: readonly string[] = [],
  extraAllowedNumbers: readonly number[] = [],
  maxLength: number = MAX_RESPONSE_LENGTH,
): string {
  const responseLimit = Number.isFinite(maxLength)
    ? Math.max(0, Math.min(maxLength, MAX_GROUNDED_COMPARISON_EXPLANATION_LENGTH))
    : MAX_RESPONSE_LENGTH;
  const displayText = rawText
    .replace(new RegExp(STRAY_NON_TAMIL_LATIN_SCRIPT_RE.source, "gu"), "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const cleaned = displayText
    .replace(/:\s*\r?\n+(?=\s*(?:•|\*|-))/g, ":. ")
    .replace(/\r?\n+(?=\s*(?:•|\*|-|\d+[.)])\s)/g, ". ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) {
    throw new UnsafeModelOutputError("Empty model reply", "OTHER_VALIDATOR_ERROR");
  }
  const questionText = payload?.student_question ?? "";
  const responseAssumesPersonalFamilyContext =
    /\b(?:your parents? (?:are|is) pressuring you|your family (?:expects?|is pressuring you)|you should ask your family|discuss this with your family|explore this together with your family|balancing (?:your )?personal curiosity with family expectations|your guardian (?:expects?|is pressuring you))\b|உங்கள் பெற்றோர்.{0,24}(?:அழுத்தம்|எதிர்பார்க்கிறார்கள்)|குடும்பத்தினர்.{0,24}எதிர்பார்க்கிறார்கள்/iu.test(cleaned);
  const questionProvidesFamilyContext =
    /\b(?:family|parent|parents|guardian|parental)\b|குடும்பம்|பெற்றோர்/iu.test(questionText);
  if (responseAssumesPersonalFamilyContext && !questionProvidesFamilyContext) {
    throw new UnsafeModelOutputError(
      "Generated reply assumed unprovided personal family context",
      "OTHER_VALIDATOR_ERROR"
    );
  }
  if (MIXED_TAMIL_LATIN_CORRUPTION_RE.test(cleaned)) {
    throw new UnsafeModelOutputError(
      "Generated text contained mixed Tamil-Latin subword corruption",
      "OTHER_VALIDATOR_ERROR"
    );
  }
  const predictionText = cleaned.replace(
    /எது\s+(?:உங்களுக்கு\s+)?சிறந்தது(?=\s+என்பதை\s+அறிய)/giu, ""
  );
  if (UNSAFE_OUTPUT_PATTERNS.some((re) => re.test(predictionText))) {
    const hasGroundedOrNamedColleges =
      (payload?.selected_offerings?.length ?? 0) > 0 ||
      (payload?.directory_matches?.length ?? 0) > 0 ||
      /\(\d{1,4}\)|\b(?:GCT|PSG|PSGCT|CEG|ACT|MIT|CIT|SSN|RMD|RMK|SVCE|SREC|SKCET|TCE|Thiagarajar|KCT)\b/i.test(cleaned);
    const hasHardPredictionOrRecommend =
      /\b(?:guaranteed\s+(?:admission|placement)|sure\s+seat|\d+%\s*chance|will\s+definitely\s+get|likely\s+to\s+get|admission\s+(?:chance|probability)|i\s+recommend\s+(?:this|choosing|joining)|you\s+should\s+choose|choose\s+this\s+first|this\s+is\s+the\s+best\s+college|this\s+college\s+is\s+worth\s+it|is\s+better\s+than|(?:predicted|expected|likely|estimated|probable|projected|forecast(?:ed)?)\s+(?:closing\s+|admission\s+)?(?:cutoff|cut-off|mark|marks|score|rank))\b|(?:உறுதியாக\s*கிடைக்குமா|உறுதியாக\s*கிடைக்கும்|சேர்க்கை\s*உத்தரவாதம்(?!\s*(?:அல்ல|கிடையாது))|எதிர்பார்க்கப்படும்\s*கட்-ஆஃப்|கிடைக்க\s*வாய்ப்பு|இதைத்\s*தேர்ந்தெடுக்கவும்|இந்த\s*கல்லூரி\s*சிறந்தது|(?<!வேலைவாய்ப்பு\s*)சிறந்தது(?:\s|$|\.|!))/i.test(cleaned);
    const isGenericChoiceOrderConcept =
      !hasGroundedOrNamedColleges &&
      !hasHardPredictionOrRecommend &&
      /\b(?:choice\s*list|preference\s*order|backup|decid|your\s+(?:own\s+)?decision)\b|விருப்ப|தனிப்பட்ட\s*முடிவு|பின்னால்\s*சேர்/i.test(cleaned);
    if (!isGenericChoiceOrderConcept) {
      throw new UnsafeModelOutputError(
        "Generated text contained prohibited prediction/ranking wording",
        "PREDICTION_LANGUAGE"
      );
    }
  }
  const approvedSnapshot = getApprovedSnapshotFactsAndColleges(payload);
  const approvedPracticalFacts: readonly GovernedPracticalFact[] = [
    ...(payload?.practical_facts ?? []).filter(
      (f) => f.review_state === "APPROVED" && f.truth_state !== "UNAVAILABLE"
    ),
    ...approvedSnapshot.snapshotFacts,
  ];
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
  const retrievedItems = payload?.retrieved_knowledge ?? [];
  const allowedRetrievedYears = new Set<string>();
  for (const rk of retrievedItems) {
    if (rk.effectiveYear !== null && Number.isFinite(rk.effectiveYear)) {
      allowedRetrievedYears.add(String(rk.effectiveYear));
    }
    const pubYr = (rk.provenance.publicationDate ?? "").slice(0, 4);
    if (/^\d{4}$/.test(pubYr)) allowedRetrievedYears.add(pubYr);
    for (const m of `${rk.provenance.sourceName} ${rk.content}`.match(/\b(?:19|20)\d{2}\b/g) ?? []) {
      allowedRetrievedYears.add(m);
    }
  }
  const retrievedTextCombined = retrievedItems
    .map((rk) => `${rk.provenance.sourceName} ${rk.content}`)
    .join(" ");

  const groundedLower = groundedEvidenceSnippets.map((s) => s.toLowerCase());
  const statusGroundedRecordsMap = new Map<
    string,
    { readonly college_code: string; readonly college_name: string; readonly district?: string; readonly institution_type?: string }
  >();
  for (const r of [
    ...(payload?.selected_offerings ?? []),
    ...(payload?.directory_matches ?? []),
    ...approvedSnapshot.snapshotColleges,
  ]) {
    const norm = String(parseInt(r.college_code, 10));
    if (!statusGroundedRecordsMap.has(norm)) {
      statusGroundedRecordsMap.set(norm, r);
    }
  }
  const statusGroundedRecords = [...statusGroundedRecordsMap.values()];
  const findMentionedGroundedCodes = (segment: string): string[] => {
    const segLower = segment.toLowerCase();
    return statusGroundedRecords
      .filter((off) => {
        const norm = String(parseInt(off.college_code, 10));
        const meta = COHORT_300_METADATA[norm] ?? COHORT_300_METADATA[off.college_code];
        const aliases = (meta?.aliases ?? []).filter((a) => a.length >= 3);
        const shortName = off.college_name.split(",")[0].split("(")[0].trim().toLowerCase();
        return (
          new RegExp(`\\(${norm}\\)`).test(segment) ||
          (shortName.length >= 6 && segLower.includes(shortName)) ||
          aliases.some((a) => new RegExp(`\\b${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(segment))
        );
      })
      .map((o) => String(parseInt(o.college_code, 10)));
  };
  const filterFactsForSegment = (
    facts: readonly GovernedPracticalFact[],
    segment: string
  ): readonly GovernedPracticalFact[] => {
    if (statusGroundedRecords.length === 0) return facts;
    const mentionedCodes = findMentionedGroundedCodes(segment);
    if (mentionedCodes.length === 0) {
      // If segment names a college code/alias from the directory outside grounded records, fail closed!
      const rawCodeMention = segment.match(/\(\d{1,4}\)/);
      if (rawCodeMention) return [];
      return facts;
    }
    return facts.filter((f) => mentionedCodes.includes(String(parseInt(f.entity_id, 10))));
  };
  const maskVerbatimCollegeNames = (text: string): string => {
    let masked = text;
    for (const off of statusGroundedRecords) {
      const norm = String(parseInt(off.college_code, 10));
      const normName = off.college_name.replace(/\s+/g, " ").trim();
      const cleanName = normName.replace(/\.+$/, "");
      if (normName) masked = masked.split(normName).join(` (${norm}) `);
      if (cleanName) masked = masked.split(cleanName).join(` (${norm}) `);
    }
    return masked;
  };
  const VERIFICATION_OR_ADVISORY_CHECK_RE =
    /(?:\b(?:check|verify|confirm|review|ask|enquire|inquire|compare|refer|consult)\b[^.;!?]{0,95}\b(?:tuition|hostel|mess|fee|fees|cost|charges?|placement|facilities|labs?|curriculum|website|circular|accreditation|nirf|naac|nba|official|college|portal|details?)\b|\b(?:tuition|hostel|mess|fee|fees|placement|facilities|labs?|circulars?|accreditation|nirf|naac|hostel\s+details|campus\s+life|cost)\b[^.;!?]{0,80}\b(?:should|must|need\s+to|can)\s+be\s+(?:checked|verified|confirmed|reviewed|compared)\b)|(?:(?:கட்டணம்|கட்டண|விடுதி|உணவு|வேலைவாய்ப்பு|ஆய்வக|வசதிகள்|சான்று|அங்கீகார|செலவு|தரவு)[^.;!?]{0,160}(?:சரிபார்(?:க்கவும்|த்து|த்துக்|க்க|க்க\s*வேண்டும்)|ஒப்பிட்(?:டுப்\s*பார்|டு\s*முடிவு|டுங்கள்)|ஒப்பிட(?:ு?வது\s*அவசியம்|\s*வேண்டும்|\s*வும்|\s*லாம்)|கணக்கிட(?:ுங்கள்|\s*வேண்டும்|\s*வும்|\s*லாம்)|கவனிக்க(?:வும்|\s*வேண்டும்)|பரிசீலிக்க(?:வும்|\s*வேண்டும்)|விசாரிக்க(?:வும்|\s*வேண்டும்)|கேட்டுத்?\s*(?:தெரிந்து|ப்\s*பார்)|உறுதி\s*(?:செய்து\s*கொள்ள|செய்யவும்|ப்படுத்த|ப்படுத்திக்)|பார்க்கவும்|தெரிந்து\s*(?:கொள்ளவும்|கொள்ளலாம்|கொள்ள\s*வேண்டும்|கொள்ள)|அதிகாரப்பூர்வ\s*(?:தளம்|இணையதளம்))|(?:சரிபார்க்க|ஒப்பிட|கவனிக்க)\s*(?:வேண்டியது|வேண்டியவை|வேண்டிய\s*விஷயங்கள்)[^.;!?]{0,120}(?:கட்டணம்|கட்டண|விடுதி|உணவு|செலவு|வேலைவாய்ப்பு))/i;
  const hasPositiveClaimInClause = (c: string): boolean =>
    QUALITATIVE_FEE_RE.test(c) ||
    SUBJECTIVE_PLACEMENT_RE.test(c) ||
    EXPLICIT_NUMERIC_OR_GRADE_STAT_RE.test(c) ||
    /(?:\b\d{3,}\b)/.test(c.replace(/\(\d{1,4}\)/g, " ")) ||
    (POSITIVE_ASSERTION_VERB_RE.test(c) &&
      !DISCLAIMER_OR_NEGATION_RE.test(c) &&
      !VERIFICATION_OR_ADVISORY_CHECK_RE.test(c));
  const isNeutralTopicHeadingOnly = (c: string, _seg: string, fullSentence?: string): boolean => {
    const trimmedSentence = (fullSentence ?? "").trim();
    const looksLikeHeading = /:\s*$/.test(trimmedSentence) && c.trim().length <= 140;
    if (!looksLikeHeading) return false;
    return (
      !QUALITATIVE_FEE_RE.test(trimmedSentence) &&
      !EXPLICIT_NUMERIC_OR_GRADE_STAT_RE.test(trimmedSentence) &&
      !/(?:₹|rs\.?)\s*\d|\b\d{3,}\b/i.test(trimmedSentence.replace(/\(\d{1,4}\)/g, " ")) &&
      !POSITIVE_ASSERTION_VERB_RE.test(trimmedSentence)
    );
  };
  const isSegmentSafeUnknownOrAdvisoryClause = (c: string, segment: string, fullSentence?: string): boolean => {
    if (DISCLAIMER_OR_NEGATION_RE.test(c)) {
      return !/(?:₹|rs\.?)\s*\d|\b\d+(?:\.\d+)?%\b|\b\d+(?:\.\d+)?\s*lpa\b/i.test(c);
    }
    if (isNeutralTopicHeadingOnly(c, segment, fullSentence)) return true;
    if (VERIFICATION_OR_ADVISORY_CHECK_RE.test(c) && !hasPositiveClaimInClause(c)) return true;
    const segmentSafe = DISCLAIMER_OR_NEGATION_RE.test(segment) || VERIFICATION_OR_ADVISORY_CHECK_RE.test(segment);
    return segmentSafe && !hasPositiveClaimInClause(c);
  };
  const hasApprovedStatutorySchemeContext = retrievedItems.some(
    (rk) =>
      rk.governanceState === "APPROVED" &&
      /SCHOLARSHIP|CONCESSION|FINANCIAL|AFFORDABILITY|SEVEN_POINT_FIVE|GOVERNED_COMPARISON_SNAPSHOT|M11_T02_K(?:06|07|08|09|10)\b/i.test(
        `${rk.knowledgeId} ${rk.factFamily}`
      )
  );
  const protectedAbbrev = cleaned.replace(
    /\b(G\.O|Ms|No|Rs|Dr|St|Govt|Dept|Univ|B\.E|B\.Tech|B\.Sc|M\.E|M\.Tech|M\.Sc)\./gi,
    (m) => m.replace(/\./g, "\uE000")
  );
  const sentences = protectedAbbrev
    .split(/(?<!\d)[.!?]+(?!\d)/)
    .map((s) => s.replace(/\uE000/g, ".").trim())
    .filter(Boolean);
  for (const sentence of sentences) {
    const contrastSegments = sentence.split(CONTRAST_BOUNDARY_RE).map((s) => s.trim()).filter(Boolean);
    for (const contrastSegment of contrastSegments) {
      const clauses = contrastSegment.split(COMMA_LIST_SPLIT_RE).map((c) => c.trim()).filter(Boolean);
      for (const clause of clauses) {
        if (isSegmentSafeUnknownOrAdvisoryClause(clause, contrastSegment, sentence)) continue;
        if (groundedLower.some((g) => g.includes(clause.toLowerCase()))) continue;

        const entityVerifiedFacts = filterFactsForSegment(verifiedPracticalFacts, clause);

        if (PLACEMENT_FACT_FAMILY_RE.test(clause) && !(VERIFICATION_OR_ADVISORY_CHECK_RE.test(clause) && !hasPositiveClaimInClause(clause))) {
          if (SUBJECTIVE_PLACEMENT_RE.test(clause)) {
            throw new UnsafeModelOutputError("Generated text contained subjective placement claim", "PLACEMENT_FACT");
          }
          const verifiedPlacement = entityVerifiedFacts.filter(
            (f) =>
              f.fact_type === "PLACEMENT_PERCENTAGE" ||
              f.fact_type === "NUMBER_PLACED" ||
              f.fact_type === "MEDIAN_OR_AVERAGE_PACKAGE" ||
              f.fact_type === "TOP_RECRUITERS"
          );
          if (verifiedPlacement.length === 0) {
            throw new UnsafeModelOutputError("Generated text contained unintroduced placement claim", "PLACEMENT_FACT");
          }
          if (/%/.test(clause) && !verifiedPlacement.some((f) => f.fact_type === "PLACEMENT_PERCENTAGE")) {
            throw new UnsafeModelOutputError("Generated text contained ungrounded placement percentage", "PLACEMENT_FACT");
          }
          if (/\b(?:lpa|package|salary|ctc)\b/i.test(clause) && !verifiedPlacement.some((f) => f.fact_type === "MEDIAN_OR_AVERAGE_PACKAGE")) {
            throw new UnsafeModelOutputError("Generated text contained ungrounded placement package", "PLACEMENT_FACT");
          }
          if (/\brecruiters?\b/i.test(clause) && !verifiedPlacement.some((f) => f.fact_type === "TOP_RECRUITERS")) {
            throw new UnsafeModelOutputError("Generated text contained ungrounded recruiter claim", "PLACEMENT_FACT");
          }
          const placementNums = extractFactNumbers(verifiedPlacement);
          const placementYears = new Set(
            verifiedPlacement.map((f) => f.source_year).filter((y): y is number => y !== null).map(String)
          );
          const clauseWithoutFees = clause
            .replace(/(?:₹|rs\.?)\s*[\d,]+/gi, " ")
            .replace(/\(\d{1,4}\)/g, " ")
            .replace(/,/g, "");
          const clauseNums = (clauseWithoutFees.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
          const ungroundedPlacementNum = clauseNums.some(
            (cn) => !placementNums.some((pn) => Math.abs(pn - cn) < 0.01) && !placementYears.has(String(cn))
          );
          if (ungroundedPlacementNum) {
            throw new UnsafeModelOutputError("Generated text contained ungrounded placement statistic", "PLACEMENT_FACT");
          }
        }

        const clauseHasSpecificCollege =
          /\(\d{1,4}\)/.test(sentence) ||
          (payload?.selected_offerings ?? []).length > 0 ||
          /\b(?:[A-Z][a-z]+|[A-Z]{2,})\s+(?:College|Institute|University|Campus)\b/.test(
            sentence.replace(/\b(?:Anna|Madras|Bharathiar|Bharathidasan|Madurai\s+Kamaraj|Periyar|Annamalai)\s+University\b/g, " ")
          ) ||
          /\b(?:GCT|PSG|PSGCT|CEG|ACT|MIT|CIT|SSN|RMD|RMK|SVCE|SREC|SKCET|TCE|Thiagarajar|KCT|Loyola|Easwari|LICET)\b/i.test(sentence);
        const hasZeroSpecificCollegesAnywhere =
          !clauseHasSpecificCollege &&
          (payload?.selected_offerings?.length ?? 0) === 0 &&
          (payload?.directory_matches?.length ?? 0) === 0;
        const isGeneralNonNumericFeeAdvice =
          !clauseHasSpecificCollege &&
          (hasZeroSpecificCollegesAnywhere || !QUALITATIVE_FEE_RE.test(clause)) &&
          !/(?:₹|rs\.?|\d)/i.test(clause) &&
          (hasZeroSpecificCollegesAnywhere || !/\b(?:is|are|was|costs?|charges?)\b/i.test(clause));

        const isStatutorySchemeMention =
          hasApprovedStatutorySchemeContext &&
          /\b(?:7\.5%|first\s+graduate|pudhumai\s*penn|tamil\s*pudhalvan|post[- ]?matric|aicte\s+tfw|pmss)\b|புதுமைப்?\s*பெண்|தமிழ்ப்?\s*புதல்வன்|முதல்\s*பட்டதாரி|7\.5/i.test(sentence);
        if (FEE_FACT_FAMILY_RE.test(clause) && !isGeneralNonNumericFeeAdvice && !isStatutorySchemeMention && !(VERIFICATION_OR_ADVISORY_CHECK_RE.test(clause) && !hasPositiveClaimInClause(clause))) {
          const verifiedFees = entityVerifiedFacts.filter(
            (f) =>
              f.fact_type === "TUITION_FEE" ||
              f.fact_type === "SPECIAL_FEE" ||
              f.fact_type === "HOSTEL_FEE" ||
              f.fact_type === "SCHOLARSHIP"
          );
          if (verifiedFees.length === 0) {
            throw new UnsafeModelOutputError("Generated text contained unintroduced fee claim", "FEE_FACT");
          }
          if (QUALITATIVE_FEE_RE.test(clause)) {
            throw new UnsafeModelOutputError("Generated text contained ungrounded qualitative fee claim", "FEE_FACT");
          }
          if (/\bhostel\s+fee\b/i.test(clause) && !verifiedFees.some((f) => f.fact_type === "HOSTEL_FEE")) {
            throw new UnsafeModelOutputError("Generated text contained ungrounded hostel fee claim", "FEE_FACT");
          }
          if (/\bspecial\s+fee\b/i.test(clause) && !verifiedFees.some((f) => f.fact_type === "SPECIAL_FEE")) {
            throw new UnsafeModelOutputError("Generated text contained ungrounded special fee claim", "FEE_FACT");
          }
          const feeNums = extractFactNumbers(verifiedFees);
          const feeYears = new Set(
            verifiedFees.map((f) => f.source_year).filter((y): y is number => y !== null).map(String)
          );
          const clauseWithoutPlacement = clause
            .replace(/\d+(?:\.\d+)?%\s*(?:placement|placed)/gi, " ")
            .replace(/\d+(?:\.\d+)?\s*lpa\b/gi, " ")
            .replace(/\(\d{1,4}\)/g, " ")
            .replace(/,/g, "");
          const clauseNums = (clauseWithoutPlacement.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
          const ungroundedFeeNum = clauseNums.some(
            (cn) => !feeNums.some((fn) => Math.abs(fn - cn) < 0.01) && !feeYears.has(String(cn))
          );
          if (ungroundedFeeNum) {
            throw new UnsafeModelOutputError("Generated text contained ungrounded fee amount", "FEE_FACT");
          }
        }
      }
    }

    // Run institutional-status and type fidelity on sentence-level name-masked clauses so commas inside
    // official governed college_name strings like "Government College of Engineering (Autonomous), Bargur"
    // never split before masking and trigger false AUTONOMY / status errors.
    const statusSentence = maskVerbatimCollegeNames(sentence);
    const statusContrastSegments = statusSentence.split(CONTRAST_BOUNDARY_RE).map((s) => s.trim()).filter(Boolean);
    const clauseHasSpecificCollegeForStatus =
      /\(\d{1,4}\)/.test(sentence) ||
      (payload?.selected_offerings ?? []).length > 0 ||
      /\b(?:[A-Z][a-z]+|[A-Z]{2,})\s+(?:College|Institute|University|Campus)\b/.test(
        sentence.replace(/\b(?:Anna|Madras|Bharathiar|Bharathidasan|Madurai\s+Kamaraj|Periyar|Annamalai)\s+University\b/g, " ")
      ) ||
      /\b(?:GCT|PSG|PSGCT|CEG|ACT|MIT|CIT|SSN|RMD|RMK|SVCE|SREC|SKCET|TCE|Thiagarajar|KCT|Loyola|Easwari|LICET)\b/i.test(sentence);
    const isGeneralConceptGovernanceNote =
      !clauseHasSpecificCollegeForStatus &&
      !/\b(?:naac|nba|aicte|nirf)\b/i.test(sentence) &&
      !/\b(?:rank|grade|accredit(?:ed|ation)|score|top\s+\d+)\b/i.test(sentence) &&
      !/\b(?:is|are|was|has|holds?)\s+(?:an?\s+)?autonomous\b/i.test(sentence);

    for (const statusContrastSegment of statusContrastSegments) {
      const statusClauses = statusContrastSegment.split(COMMA_LIST_SPLIT_RE).map((c) => c.trim()).filter(Boolean);
      for (const statusCheckClause of statusClauses) {
        if (isSegmentSafeUnknownOrAdvisoryClause(statusCheckClause, statusContrastSegment, statusSentence)) continue;
        if (groundedLower.some((g) => g.includes(statusCheckClause.toLowerCase()))) continue;

        const entityVerifiedFacts = filterFactsForSegment(verifiedPracticalFacts, statusCheckClause);

        if (ALWAYS_UNGROUNDED_STATUS_RE.test(statusCheckClause) && !isGeneralConceptGovernanceNote && !(VERIFICATION_OR_ADVISORY_CHECK_RE.test(statusCheckClause) && !hasPositiveClaimInClause(statusCheckClause))) {
        const mentionedInStatus = findMentionedGroundedCodes(statusCheckClause);
        const isHostelClaim = /\bhostel\s+(?:rooms?|mess|available|facilities)\b/i.test(statusCheckClause);
        const isLabClaim = /\blab\s+facilities\b/i.test(statusCheckClause);
        const hostelGroundedForTargets =
          isHostelClaim &&
          (mentionedInStatus.length > 0
            ? mentionedInStatus.every((c) => approvedSnapshot.groundedHostelCodes.has(c))
            : approvedSnapshot.groundedHostelCodes.size > 0);
        const labGroundedForTargets =
          isLabClaim &&
          (mentionedInStatus.length > 0
            ? mentionedInStatus.every((c) => approvedSnapshot.groundedLabCodes.has(c))
            : approvedSnapshot.groundedLabCodes.size > 0);
        if (!hostelGroundedForTargets && !labGroundedForTargets) {
          throw new UnsafeModelOutputError(
            "Generated text contained unintroduced institutional-status claim",
            "INSTITUTIONAL_STATUS"
          );
        }
      }

      for (const sub of INSTITUTIONAL_STATUS_SUBFAMILIES) {
        if (!sub.pattern.test(statusCheckClause)) continue;
        if (isGeneralConceptGovernanceNote && (sub.factType === "AFFILIATION" || sub.factType === "AUTONOMY")) {
          continue;
        }
        const verifiedSub = entityVerifiedFacts.filter((f) => f.fact_type === sub.factType);
        if (verifiedSub.length === 0) {
          throw new UnsafeModelOutputError(
            `Generated text contained unintroduced ${sub.factType} claim`,
            "INSTITUTIONAL_STATUS"
          );
        }
        const valsLower = verifiedSub.map((f) => String(f.value).trim().toLowerCase());
        const hasPositiveEvidence = valsLower.some((v) => v.length > 0 && !NEGATIVE_FACT_VALUES.has(v));
        if (!hasPositiveEvidence) {
          throw new UnsafeModelOutputError(
            `Negative or unavailable ${sub.factType} record cannot authorize positive claim`,
            "INSTITUTIONAL_STATUS"
          );
        }
        if (sub.factType === "NIRF") {
          const rankMatch = statusCheckClause.match(/\bnirf\s*(?:rank|#)?\s*(\d{1,3})\b/i);
          if (rankMatch) {
            const rankNum = Number(rankMatch[1]);
            const groundedNums = extractFactNumbers(verifiedSub);
            if (!groundedNums.some((gn) => Math.abs(gn - rankNum) < 0.01)) {
              throw new UnsafeModelOutputError("Contradictory NIRF rank claim against grounded record", "INSTITUTIONAL_STATUS");
            }
          }
        }
        if (sub.factType === "NAAC") {
          const gradeMatch = statusCheckClause.match(/\bnaac\s*(?:grade\s*)?(A\+\+|A\+|A|B\+\+|B\+|B|C)\b/i);
          if (gradeMatch && !valsLower.some((v) => v.includes(gradeMatch[1].toLowerCase()))) {
            throw new UnsafeModelOutputError("Contradictory NAAC grade claim against grounded record", "INSTITUTIONAL_STATUS");
          }
        }
        if (sub.factType === "AFFILIATION") {
          const detectedUnivs = UNIVERSITY_ALIAS_MAP.filter((u) => u.patterns.some((p) => p.test(statusCheckClause)));
          if (detectedUnivs.length > 0) {
            const matchesGrounded = detectedUnivs.every((u) =>
              valsLower.some((v) => u.patterns.some((p) => p.test(v)) || v.includes(u.canonical))
            );
            if (!matchesGrounded) {
              throw new UnsafeModelOutputError("Contradictory affiliation claim against grounded record", "INSTITUTIONAL_STATUS");
            }
          } else {
            const affMatch = statusCheckClause.match(/\baffiliated\s+(?:to|with)\s+([A-Za-z][A-Za-z\s]{2,40})/i);
            if (affMatch) {
              const targetUniv = affMatch[1].trim().toLowerCase();
              if (!valsLower.some((v) => v.includes(targetUniv) || targetUniv.includes(v))) {
                throw new UnsafeModelOutputError("Contradictory affiliation claim against grounded record", "INSTITUTIONAL_STATUS");
              }
            }
          }
        }
      }

      // Governed institution-type fidelity (GOVERNMENT, UNIVERSITY, CONSTITUENT, AIDED, SFC)
      const claimsGovt = INSTITUTION_TYPE_GOVT_RE.test(statusCheckClause);
      const claimsUniv = INSTITUTION_TYPE_UNIV_RE.test(statusCheckClause);
      const claimsConstituent = INSTITUTION_TYPE_CONSTITUENT_RE.test(statusCheckClause);
      const claimsAided = INSTITUTION_TYPE_AIDED_RE.test(statusCheckClause);
      const claimsPrivate = INSTITUTION_TYPE_PRIVATE_RE.test(statusCheckClause);

      if (claimsGovt || claimsUniv || claimsConstituent || claimsAided || claimsPrivate) {
        const offerings = statusGroundedRecords;
        const matched = offerings.filter((off) => {
          const norm = String(parseInt(off.college_code, 10));
          const shortName = off.college_name.split(",")[0].split("(")[0].trim().toLowerCase();
          const meta = COHORT_300_METADATA[norm] ?? COHORT_300_METADATA[off.college_code];
          const aliasHit = (meta?.aliases ?? []).some(
            (a) => a.length >= 3 && new RegExp(`\\b${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(statusCheckClause)
          );
          return (
            new RegExp(`\\(${norm}\\)`).test(statusCheckClause) ||
            aliasHit ||
            (shortName.length >= 6 && statusCheckClause.toLowerCase().includes(shortName))
          );
        });
        const targetOfferings = matched.length > 0 ? matched : offerings;
        const groundedTypes = targetOfferings
          .map((o) => o.institution_type?.toUpperCase())
          .filter((t): t is string => Boolean(t));

        if (groundedTypes.length === 0) {
          const namesSpecificCollegeAlias = Object.values(COHORT_300_METADATA).some((meta) =>
            meta.aliases.some((alias) => {
              if (alias.length < 3) return false;
              const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
              return new RegExp(`\\b${escaped}\\b`, "i").test(statusCheckClause);
            })
          );
          if (!(payload?.student_preferences && offerings.length === 0 && !namesSpecificCollegeAlias)) {
            throw new UnsafeModelOutputError(
              "Generated text contained institution-type claim without governed institutionType grounding",
              "INSTITUTIONAL_STATUS"
            );
          }
        } else if (
          matched.length === 0 &&
          payload?.student_preferences &&
          (payload?.selected_offerings?.length ?? 0) === 0
        ) {
          // Open M9 mention of public college categories (e.g. "அரசுக் கல்லூரிகள்" alongside directory_matches)
          const matchesPublicPool =
            (claimsGovt || claimsUniv || claimsConstituent) &&
            groundedTypes.some((t) => t === "GOVERNMENT" || t === "UNIVERSITY" || t === "CONSTITUENT");
          const matchesOther =
            (claimsPrivate && groundedTypes.includes("SFC")) ||
            (claimsAided && groundedTypes.includes("AIDED"));
          if (!matchesPublicPool && !matchesOther) {
            throw new UnsafeModelOutputError(
              `Contradictory institution-type claim for grounded type(s): ${groundedTypes.join(",")}`,
              "INSTITUTIONAL_STATUS"
            );
          }
        } else {
          const isCompatible = (t: string): boolean => {
            if (claimsPrivate) return t === "SFC";
            if (claimsAided) return t === "AIDED";
            if (claimsConstituent) return t === "CONSTITUENT" || t === "GOVERNMENT";
            if (claimsUniv) return t === "UNIVERSITY" || t === "GOVERNMENT" || t === "CONSTITUENT";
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
    }
  }
  if (MISLABELED_CUTOFF_RE.test(cleaned) && !NEGATED_MISLABEL_RE.test(cleaned) && !NEGATED_PUBLISHED_CUTOFF_RE.test(cleaned)) {
    throw new UnsafeModelOutputError(
      "Generated text relabeled historical minimum mark as official/closing/predicted cutoff",
      "EVIDENCE_FIDELITY"
    );
  }
  if (
    (payload?.language === "ta" || /[\u0B80-\u0BFF]/.test(cleaned)) &&
    NON_TAMIL_INDIC_SCRIPT_RE.test(cleaned)
  ) {
    throw new UnsafeModelOutputError(
      "Tamil script corruption: non-Tamil Indic character detected in Tamil output",
      "SCRIPT_CORRUPTION"
    );
  }
  if (UNSUPPORTED_PROCEDURAL_OR_SPECULATIVE_RE.test(cleaned)) {
    throw new UnsafeModelOutputError(
      "Generated text contains unsupported procedural wording or speculative missing-record cause",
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
    const allowedMarks: number[] = [...extraAllowedNumbers.filter((n) => Number.isFinite(n))];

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

    for (const dir of [...(payload.directory_matches ?? []), ...approvedSnapshot.snapshotColleges]) {
      const normalized = String(parseInt(dir.college_code, 10));
      allowedCodes.add(dir.college_code);
      allowedCodes.add(normalized);
      allowedCodes.add(normalized.padStart(4, "0"));
      allowedNormalizedCodes.add(normalized);
      for (const br of dir.matching_branches) {
        allowedBranchCodes.add(br.toUpperCase());
      }
    }

    // Check 1 (College Codes & Names):
    // a) Any standalone 4-digit number that is not a grounded year
    const fourDigitMatches = cleaned.match(/\b\d{4}\b/g) ?? [];
    for (const token of fourDigitMatches) {
      if (governedYears.has(token)) {
        if (payload.selected_offerings.length > 0 && !allowedYears.has(token) && !allowedPracticalYears.has(token) && !allowedRetrievedYears.has(token)) {
          throw new UnsafeModelOutputError(`Evidence mismatch: ungrounded year ${token}`, "EVIDENCE_FIDELITY");
        }
        continue;
      }
      if (allowedPracticalYears.has(token) || allowedRetrievedYears.has(token)) continue;
      if (allowedPracticalNumbers.some((pn) => Math.abs(pn - Number(token)) < 0.005)) continue;
      if (!allowedCodes.has(token)) {
        throw new UnsafeModelOutputError(`Entity mismatch: ungrounded 4-digit code ${token}`, "ENTITY_FIDELITY");
      }
    }

    // b) Explicit parenthesized or "college/code <1-4 digits>" citations (catches short codes like 1, 4, 2006)
    // Negative lookahead (?!\.\d) ensures decimal marks like "(198.5)" are never misread as college code "198".
    const explicitCodeRegex = /(?:college\s*(?:code)?\s*#?\s*|code\s*#?\s*|\()(\d{1,4})\b(?!\.\d)/gi;
    let codeMatch: RegExpExecArray | null;
    while ((codeMatch = explicitCodeRegex.exec(cleaned)) !== null) {
      const num = codeMatch[1];
      const isInlineListOrdinal = codeMatch[0] === "(" + num && /^[1-9]$/.test(num) &&
        /^\)\s+(?=[\p{L}])/u.test(cleaned.slice(explicitCodeRegex.lastIndex));
      const listPrefix = cleaned.slice(0, codeMatch.index).trimEnd();
      if (isInlineListOrdinal && (!listPrefix || /[:.!?]$|(?:steps?|படிகள்|இருந்தால்)$/iu.test(listPrefix))) continue;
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
          if (allowedAliasesUpper.has(alias.toUpperCase())) continue;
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
      const requestedBranchCodes = new Set(detectRequestedBranchCodes(payload.student_question ?? ""));
      const isSingleBranchStudyRequest =
        requestedBranchCodes.size === 1 &&
        /what\s+(?:will\s+i|do\s+you)\s+study|என்ன\s*படிப்பேன்|என்ன\s*படிப்போம்|பத்தி\s*சொல்லுங்க/i.test(
          payload.student_question ?? ""
        );
      const isBranchAllowed = (bCode: string): boolean => {
        // When the student explicitly asks what one branch studies, do not let another
        // branch in the active shortlist replace that topic. Its selected facts remain
        // available only for a question that actually asks about that selected option.
        if (isSingleBranchStudyRequest) return requestedBranchCodes.has(bCode);
        if (allowedBranchCodes.has(bCode)) return true;
        // Allow general academic discussion of a branch explicitly requested by the student
        // (e.g. "EEE எடுத்தால் என்ன படிப்பேன்?" or "ECE vs EEE") as long as no college-branch
        // pairing or ungrounded mark is asserted.
        return requestedBranchCodes.has(bCode);
      };

      const BRANCH_CODE_ALIASES: Record<string, string> = {
        CSE: "CS",
        ECE: "EC",
        EEE: "EE",
        MECH: "ME",
        CIVIL: "CE",
        AIDS: "AD",
      };
      const normalizeBranchCode = (code: string): string => BRANCH_CODE_ALIASES[code] ?? code;

      const NON_BRANCH_PARENTHETICAL_TOKENS = new Set([
        "OC", "BC", "SC", "ST", "MBC", "BCM", "SCA", "DNC", "TNEA",
        "FG", "TFW", "PMSS", "DOTE", "TFC", "UMIS", "GATE", "HSC",
        "SSLC", "ITI", "NEET", "TNAU", "TNDALU", "TNGASA", "MBA",
        "MCA", "MSC", "BSC", "BTECH", "UG", "PG", "SS", "TN", "GO",
      ]);
      const branchCodeParenMatches = cleaned.match(/\(([A-Z]{2,5})\)/g) ?? [];
      for (const token of branchCodeParenMatches) {
        const bCode = token.slice(1, -1).toUpperCase();
        if (NON_BRANCH_PARENTHETICAL_TOKENS.has(bCode)) continue;
        if (GOVERNED_INSTITUTION_TYPE_TOKENS.has(bCode)) continue;
        if (allowedAliasesUpper.has(bCode)) continue;
        if (!isBranchAllowed(normalizeBranchCode(bCode))) {
          throw new UnsafeModelOutputError(`Entity mismatch: unpaired or fake branch code ${bCode}`, "ENTITY_FIDELITY");
        }
      }
      for (const kb of KNOWN_BRANCH_NAMES) {
        if (kb.pattern.test(cleaned) && !isBranchAllowed(kb.code)) {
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
        const upper = cm.toUpperCase();
        if (allowedBranchCodes.has(upper)) continue;
        if (!allowedCommunities.has(upper)) {
          throw new UnsafeModelOutputError(`Evidence mismatch: ungrounded community ${cm}`, "EVIDENCE_FIDELITY");
        }
      }

      if (/(?:7\.5%|அரசுப்\s*பள்ளி)/i.test(cleaned) && !allowedQuotas.has("GOVT_SCHOOL_7_5") && !/(?:7\.5%|act\s*14)/i.test(retrievedTextCombined)) {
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
    } else if ((payload.directory_matches?.length ?? 0) > 0) {
      const qLower = cleaned.toLowerCase();
      const allowedDirAliases = new Set<string>();
      for (const dir of payload.directory_matches ?? []) {
        const norm = String(parseInt(dir.college_code, 10));
        const meta = COHORT_300_METADATA[norm] ?? COHORT_300_METADATA[dir.college_code];
        if (meta) {
          for (const a of meta.aliases) allowedDirAliases.add(a.toUpperCase());
        }
      }
      for (const meta of Object.values(COHORT_300_METADATA)) {
        if (allowedNormalizedCodes.has(String(parseInt(meta.code, 10)))) continue;
        for (const alias of meta.aliases) {
          if (alias.length < 3) continue;
          if (allowedDirAliases.has(alias.toUpperCase())) continue;
          const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          if (new RegExp(`\\b${escaped}\\b`, "i").test(qLower)) {
            throw new UnsafeModelOutputError(`Entity mismatch: ungrounded college name/alias ${alias}`, "ENTITY_FIDELITY");
          }
        }
      }
    }

    // Check 2 (Cutoff / Mark Numbers):
    // Any decimal mark (e.g. 186.50, 198.5) or 3-digit score (100-200) must match supplied marks or canonical constants.
    // Lookarounds ensure "198" and "198.5" / "198.500" are never treated as substrings of each other.
    const numericMatches = cleaned.match(/\b\d{2,3}\.\d+\b|(?<!\d\.)\b(?:1\d{2}|200)\b(?!\.\d)/g) ?? [];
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

    // Check 3 (Official Portal / URL Host Integrity):
    // Prevent fabricated or mistyped official domains (e.g. "tnpoly.oxm.in") from appearing in LLM output.
    const allowedHosts = new Set<string>(GOVERNED_PORTAL_HOSTS);
    for (const dir of payload.directory_matches ?? []) {
      const site = getApprovedCollegeFields(dir.college_code)?.officialWebsite?.href;
      if (site) {
        try {
          allowedHosts.add(new URL(site).hostname.replace(/^www\./, "").toLowerCase());
        } catch {
          // ignore malformed static config
        }
      }
    }
    for (const k of payload.retrieved_knowledge ?? []) {
      const urls = `${k.content} ${k.provenance.sourceReference}`.match(/https?:\/\/[^\s)\]}]+/gi) ?? [];
      for (const u of urls) {
        try {
          allowedHosts.add(new URL(u.replace(/[.,;]+$/, "")).hostname.replace(/^www\./, "").toLowerCase());
        } catch {
          // ignore non-URL citation string
        }
      }
    }
    const textWithoutEmails = cleaned.replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, " ");
    const domainCandidates =
      textWithoutEmails.match(
        /(?:https?:\/\/)?\b[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9-]{2,62})+\.(?:in|org|gov|edu|net|com|ac|nic)\b(?:\/[^\s)\]}.,;]*)?/gi
      ) ?? [];
    for (const cand of domainCandidates) {
      let host = "";
      try {
        host = new URL(cand.startsWith("http") ? cand : `https://${cand}`).hostname.replace(/^www\./, "").toLowerCase();
      } catch {
        continue;
      }
      if (!host || /^\d+\.\d+/.test(host)) continue;
      const matchesAllowed =
        allowedHosts.has(host) ||
        [...allowedHosts].some((allowed) => host.endsWith(`.${allowed}`));
      if (!matchesAllowed) {
        throw new UnsafeModelOutputError(`Ungrounded official URL or domain: ${host}`, "EVIDENCE_FIDELITY");
      }
    }
  }

  // The same words have passed all factual checks above. Keep validated list
  // and paragraph boundaries in the student-visible answer when it fits.
  if (displayText.length <= responseLimit) return displayText;
  const bounded = trimToBoundary(cleaned, responseLimit);
  const numberedItems = [...rawText.matchAll(/(?:^|\r?\n)\s*(\d+)[.)]\s+/g)];
  const finalNumberedItem = numberedItems.at(-1);
  if (finalNumberedItem) {
    const rawMarkerOffset = finalNumberedItem[0].search(/\d/);
    const finalItemStart = (finalNumberedItem.index ?? 0) + rawMarkerOffset;
    const finalItemText = rawText.slice(finalItemStart).replace(/\s+/g, " ").trim();
    if (!bounded || !bounded.includes(finalItemText)) {
      throw new UnsafeModelOutputError(
        "Response length limit would remove the final numbered item; recover from the governed request instead",
        "OTHER_VALIDATOR_ERROR"
      );
    }
    // The marker and the entire final item must remain. A complete sentence
    // from an earlier item is not a complete answer to a multi-item request.
    if (bounded.length < finalItemStart || !bounded.includes(finalItemText)) {
      throw new UnsafeModelOutputError(
        "Response length limit would leave an incomplete numbered list",
        "OTHER_VALIDATOR_ERROR"
      );
    }
  }
  if (bounded) return bounded;
  throw new UnsafeModelOutputError("No complete sentence fits the response length limit", "OTHER_VALIDATOR_ERROR");
}

export interface EnforceAnswerCompletenessInput {
  readonly reply: string;
  readonly language: SupportedLanguage;
  readonly requestedBranchCodes?: readonly string[];
  readonly branchOverviews?: readonly M9ApprovedBranchOverview[];
  readonly directoryMatches?: readonly M9DirectoryCollegeSummary[];
  readonly requireCareerGuidance?: boolean;
  readonly maxLength?: number;
}

const BRANCH_COMMON_TOKEN_RE =
  /^(?:engineering|technology|science|and|the|for|studies|systems|design|p\.?g\.?|பிரிவு|பொறியியல்|தொழில்நுட்பம்|அறிவியல்)$/i;

function getBranchMatchTerms(
  bCode: string,
  allCodes: readonly string[],
  language: SupportedLanguage
): { codeRegex: RegExp; distinctiveTerms: string[] } {
  const upper = bCode.toUpperCase();
  const aliasMap: Record<string, string> = {
    CS: "\\b(?:CSE?|CS)\\b|கணினி\\s*அறிவியல்|சிஎஸ்இ",
    CM: "\\b(?:CSE\\s*\\(SS\\)|CM)\\b",
    EC: "\\b(?:ECE?|EC)\\b|மின்னணு\\s*(?:மற்றும்|&)?\\s*தொடர்பு|இசிஇ",
    EM: "\\b(?:ECE\\s*\\(SS\\)|EM)\\b",
    EE: "\\b(?:EEE?|EE)\\b|மின்சார|மின்னியல்|இஇஇ",
    ME: "\\b(?:MECH(?:ANICAL)?|ME)\\b|மெக்கானிக்கல்|இயந்திர",
    CE: "\\b(?:CIVIL|CE)\\b|சிவில்|கட்டுமான",
    CH: "\\b(?:CHEM(?:ICAL)?|CH)\\b|கெமிக்கல்|வேதி",
    IT: "\\b(?:IT|INFOTECH|INFORMATION\\s+TECHNOLOGY)\\b|தகவல்\\s*தொழில்நுட்ப|ஐடி",
    IM: "\\b(?:IT\\s*\\(SS\\)|IM)\\b",
    AD: "\\b(?:AI\\s*&?\\s*DS|AIDS|AD|ARTIFICIAL\\s+INTELLIGENCE\\s*(?:AND|&)\\s*DATA\\s+SCIENCE)\\b|செயற்கை\\s*நுண்ணறிவு|தரவு\\s*அறிவியல்|டேட்டா\\s*சயின்ஸ்",
    FD: "\\b(?:FD|FOOD\\s+TECH(?:NOLOGY)?)\\b|உணவுத்?\\s*தொழில்நுட்ப",
    PH: "\\b(?:PH|PHARM(?:ACEUTICAL)?\\s+TECH(?:NOLOGY)?)\\b|மருந்தியல்\\s*தொழில்நுட்ப|மருந்துத்?\\s*தொழில்நுட்ப",
    MD: "\\b(?:MD|MEDICAL\\s+ELECTRONICS)\\b|மருத்துவ\\s*மின்னணுவியல்",
    IC: "\\b(?:IC|INSTRUMENTATION\\s*(?:AND|&)\\s*CONTROL)\\b|அளவீட்டு\\s*மற்றும்\\s*கட்டுப்பாட்டு",
    EI: "\\b(?:EI|ELECTRONICS\\s*(?:AND|&)\\s*INSTRUMENTATION)\\b|மின்னணுவியல்\\s*மற்றும்\\s*கருவியியல்|கருவியியல்",
    RM: "\\b(?:RM|ROBOTICS\\s*(?:AND|&)\\s*AUTOMATION)\\b|ரோபாட்டிக்ஸ்|ரோபோட்டிக்ஸ்",
    RA: "\\b(?:RA|ROBOTICS\\s*(?:AND|&)\\s*AUTOMATION)\\b|ரோபாட்டிக்ஸ்|ரோபோட்டிக்ஸ்",
    AU: "\\b(?:AU|AUTOMOBILE)\\b|தானியங்கிப்?\\s*பொறியியல்|ஆட்டோமொபைல்",
    TX: "\\b(?:TX|TEXTILE)\\b|நெசவு|ஜவுளி",
    MR: "\\b(?:MR|MARINE)\\b|கடல்சார்",
  };
  const codeRegex = new RegExp(aliasMap[upper] ?? `\\b${upper}\\b`, "i");

  const wordsForCode = (code: string) =>
    [formatM9BranchLabel(code, "en"), formatM9BranchLabel(code, "ta")]
      .flatMap((lbl) => lbl.replace(/\([^)]*\)/g, " ").split(/[\s,/&—-]+/))
      .map((w) => w.trim().toLowerCase())
      .filter((w) => w.length >= 4 && !BRANCH_COMMON_TOKEN_RE.test(w));

  const sharedWithPeers = new Set<string>();
  for (const peer of allCodes) {
    if (peer.toUpperCase() === upper) continue;
    for (const tok of wordsForCode(peer)) {
      sharedWithPeers.add(tok);
    }
  }
  const ownTokens = [...new Set(wordsForCode(upper))];
  const distinctive = ownTokens.filter((w) => !sharedWithPeers.has(w));
  const fallbackList = distinctive.length > 0 ? distinctive : ownTokens;
  // Prefer user's active language label tokens first if distinctive
  const preferredOrder = language === "ta" ? fallbackList.reverse() : fallbackList;
  return { codeRegex, distinctiveTerms: preferredOrder };
}

const TAMIL_BRANCH_MENTION_ALIASES: Readonly<Record<string, RegExp>> = {
  CS: /கணினி\s*அறிவியல்|கம்ப்யூட்டர்\s*சயின்ஸ்/i,
  EC: /மின்னணுவியல்\s*(?:மற்றும்\s*)?தொடர்பு|இசிஇ/i,
  EE: /மின்\s*(?:மற்றும்\s*)?மின்னணுவியல்|மின்சாரத்?\s*துறை|இஇஇ/i,
  ME: /இயந்திரப்?\s*பொறியியல்|இயந்திரவியல்|மெக்கானிக்கல்/i,
  MZ: /மெகாட்ரானிக்ஸ்|மெகராட்ரினிக்ஸ்|மெக்காட்ரானிக்ஸ்|தானியங்கி\s*அமைப்பு/i,
  CE: /சிவில்|கட்டுமானப்?\s*பொறியியல்/i,
  CH: /வேதிப்?\s*பொறியியல்|கெமிக்கல்/i,
  BM: /உயிர்மருத்துவ|பயோமெடிக்கல்/i,
  BT: /உயிரித்?\s*தொழில்நுட்ப|பயோடெக்/i,
  IT: /தகவல்\s*தொழில்நுட்ப/i,
  AD: /செயற்கை\s*நுண்ணறிவு|தரவு\s*அறிவியல்|டேட்டா\s*சயின்ஸ்|ஏஐ\s*மற்றும்\s*டேட்டா/i,
  FD: /உணவுத்?\s*தொழில்நுட்ப/i,
  PH: /மருந்தியல்\s*தொழில்நுட்ப|மருந்துத்?\s*தொழில்நுட்ப/i,
  MD: /மருத்துவ\s*மின்னணுவியல்/i,
  IC: /அளவீட்டு\s*மற்றும்\s*கட்டுப்பாட்டு/i,
  EI: /மின்னணுவியல்\s*மற்றும்\s*கருவியியல்|கருவியியல்/i,
  RM: /ரோபாட்டிக்ஸ்|ரோபோட்டிக்ஸ்/i,
  AU: /தானியங்கிப்?\s*பொறியியல்|ஆட்டோமொபைல்/i,
};

function hasBranchMention(
  text: string,
  bCode: string,
  allCodes: readonly string[],
  language: SupportedLanguage
): boolean {
  const { codeRegex, distinctiveTerms } = getBranchMatchTerms(bCode, allCodes, language);
  if (codeRegex.test(text)) return true;
  const taAlias = TAMIL_BRANCH_MENTION_ALIASES[bCode.toUpperCase()];
  if (taAlias && taAlias.test(text)) return true;
  return distinctiveTerms.some((term) =>
    new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(text)
  );
}

function hasCollegeMention(text: string, dm: M9DirectoryCollegeSummary): boolean {
  if (new RegExp(`\\b${dm.college_code}\\b`).test(text)) return true;
  const nameWord = dm.college_name.split(",")[0].split("(")[0].trim();
  return nameWord.length >= 5 && text.toLowerCase().includes(nameWord.toLowerCase());
}

const RELEASED_BRANCH_SUMMARY_MAP = new Map(
  APPROVED_BRANCH_COPY.filter(isReleasedBranchCopy).map((entry) => [entry.id.toUpperCase(), entry] as const)
);

function extractSubjectFirstCopy(rawCopy: string, language: SupportedLanguage): string {
  const lines = rawCopy.split("\n").map((l) => l.trim()).filter(Boolean);
  const body = lines.slice(1, 3).join(" ").trim() || lines[0] || "";
  const sentences = body
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const factual = sentences.filter(
    (s) => !/^(?:imagine|think\s+about|if\s+many|ஒரு\s+மருத்துவமனை|பயணத்தின்|வீட்டில்|கற்பனை)/i.test(s)
  );
  const chosen = (factual.length > 0 ? factual : sentences).join(" ").trim() || body;
  if (!chosen && language === "ta") {
    return "அதிகாரப்பூர்வ பாடத்திட்டம் மற்றும் ஆய்வக விவரங்களைக் கல்லூரி தளத்தில் சரிபார்க்கவும்.";
  }
  return chosen;
}

function buildCompactBranchBullet(
  bCode: string,
  overview: M9ApprovedBranchOverview | undefined,
  language: SupportedLanguage,
  maxSnippetChars: number
): string {
  const released = RELEASED_BRANCH_SUMMARY_MAP.get(bCode.toUpperCase());
  const career = getBranchCareerProfile(bCode);
  const rawSummary = career
    ? career.overview[language]
    : overview
      ? extractSubjectFirstCopy(overview.overview, language)
      : released
        ? extractSubjectFirstCopy(language === "ta" ? released.copy.ta : released.copy.en, language)
        : language === "ta"
          ? "அதிகாரப்பூர்வ பாடத்திட்டம் மற்றும் ஆய்வக விவரங்களைக் கல்லூரி தளத்தில் சரிபார்க்கவும்."
          : "Review official core subjects, labs, and syllabus options when comparing this field.";
  const cleaned = rawSummary.replace(/\?/g, ".").replace(/\s+/g, " ").trim();
  const snippet = trimToBoundary(cleaned, maxSnippetChars) ||
    (language === "ta" ? "பாடத்திட்டத்தைச் சரிபாருங்கள்." : "Check the published syllabus.");
  const displayName = formatM9BranchLabel(bCode, language);
  return `• ${displayName}: ${snippet}`;
}

function trimToBoundary(text: string, maxLen: number): string {
  const raw = text.trim();
  if (raw.length <= maxLen) return raw;
  const boundary = /[.!?。！？](?=\s|$)/gu;
  let end = 0;
  for (const match of raw.matchAll(boundary)) {
    const next = match.index + match[0].length;
    if (next > maxLen) break;
    if (/\b(?:b|m|dr|mr|mrs|prof|engg|sc|tech|e)\.$/iu.test(raw.slice(0, next))) continue;
    end = next;
  }
  return raw.slice(0, end).trim();
}

/**
 * Shared Answer Completeness Invariant (P02-T11 Closure):
 * Reserves budget within `maxLength` for EVERY explicitly requested branch
 * and directory option so length limits never silently drop an option.
 * Uses concise structured summaries when length pressure prevents full prose.
 */
export function enforceAnswerCompleteness(input: EnforceAnswerCompletenessInput): string {
  const maxLength = input.maxLength ?? MAX_RESPONSE_LENGTH;
  const { language } = input;
  const reply = input.reply.trim();

  const overviewByCode = new Map(
    (input.branchOverviews ?? []).map((b) => [b.code.toUpperCase(), b] as const)
  );
  // T3/Completeness Contract: Strictly separate explicitly requested branch targets
  // from background branchOverviews supplied as context to the LLM!
  const allRequestedBranchCodes = [
    ...new Set((input.requestedBranchCodes ?? []).map((c) => c.toUpperCase())),
  ];
  const branchTargets = allRequestedBranchCodes.length >= 2 ? allRequestedBranchCodes : [];
  const collegeTargets =
    (input.directoryMatches?.length ?? 0) >= 1 && (input.directoryMatches?.length ?? 0) <= 5
      ? (input.directoryMatches ?? [])
      : [];

  if (branchTargets.length === 0 && collegeTargets.length === 0) {
    return reply;
  }

  const presentBranches = branchTargets.filter((c) => hasBranchMention(reply, c, branchTargets, language));
  const missingBranches = branchTargets.filter((c) => !hasBranchMention(reply, c, branchTargets, language));
  const presentColleges = collegeTargets.filter((dm) => hasCollegeMention(reply, dm));
  const missingColleges = collegeTargets.filter((dm) => !hasCollegeMention(reply, dm));
  const careerMissing = Boolean(input.requireCareerGuidance) &&
    !/\b(?:careers?|jobs?|roles?|employment|higher\s+stud(?:y|ies)|industry\s+work)\b|வேலை|பணி|மேற்படிப்/i.test(reply);
  const careerProfiles = branchTargets.map((code) => ({ code, profile: getBranchCareerProfile(code) }));
  const careerLines = careerMissing
    ? [
        ...careerProfiles.flatMap(({ code, profile }) => profile
          ? [language === "ta"
              ? `• ${formatM9BranchLabel(code, language)} — பொதுவான வேலைப் பாதைகள்: ${profile.careerPathways.ta}`
              : `• ${formatM9BranchLabel(code, language)} — general career paths: ${profile.careerPathways.en}`]
          : []),
        ...(careerProfiles.some(({ profile }) => !profile)
          ? [language === "ta"
              ? `• ${careerProfiles.filter(({ profile }) => !profile).map(({ code }) => formatM9BranchLabel(code, language)).join(", ")} — வேலை மற்றும் மேற்படிப்பு வழிகளைப் பாடங்கள், திட்டப்பணி, ஆசிரியர் அல்லது பட்டதாரி அனுபவத்துடன் ஒப்பிட்டு ஆராயுங்கள்; வேலை உறுதி இல்லை.`
              : `• ${careerProfiles.filter(({ profile }) => !profile).map(({ code }) => formatM9BranchLabel(code, language)).join(", ")} — explore career paths and higher study by checking current subjects, projects and graduate experience; a job is not guaranteed.`]
          : []),
      ]
    : [];

  if (missingBranches.length === 0 && missingColleges.length === 0 && careerLines.length === 0) {
    if (reply.length <= maxLength) return reply;
    // Near-boundary prose: sentence-safe bounded trim preserves validated prose whenever every requested identity survives.
    if (reply.length <= Math.floor(maxLength * 1.25)) {
      const trimmed = trimToBoundary(reply, maxLength);
      if (
        trimmed &&
        branchTargets.every((c) => hasBranchMention(trimmed, c, branchTargets, language)) &&
        collegeTargets.every((dm) => hasCollegeMention(trimmed, dm))
      ) {
        return trimmed;
      }
    }
  }

  // 1. Standard append if budget already allows
  const stdLines: string[] = [
    ...missingBranches.map((c) => buildCompactBranchBullet(c, overviewByCode.get(c), language, 130)),
    ...missingColleges.map((dm) => `[${dm.college_name} (${dm.college_code}), ${dm.district}]`),
    ...careerLines,
  ];
  const stdBlock = stdLines.length > 0 ? `\n${stdLines.join("\n")}` : "";
  if (stdLines.length > 0 && reply.length + stdBlock.length <= maxLength) {
    return `${reply}${stdBlock}`;
  }
  // 1b. When all options are already present and only career guidance is appended near budget,
  // trim prose cleanly at a sentence boundary rather than replacing it with static curriculum bullets.
  if (
    missingBranches.length === 0 &&
    missingColleges.length === 0 &&
    careerLines.length > 0 &&
    reply.length <= Math.floor(maxLength * 1.25) &&
    stdBlock.length < maxLength - 220
  ) {
    const trimmedLead = trimToBoundary(reply, maxLength - stdBlock.length);
    if (
      trimmedLead.length >= 180 &&
      presentBranches.every((c) => hasBranchMention(trimmedLead, c, branchTargets, language)) &&
      presentColleges.every((dm) => hasCollegeMention(trimmedLead, dm))
    ) {
      return `${trimmedLead}${stdBlock}`;
    }
  }

  // Reserve meaningful, sentence-complete content for every explicit option
  // first, then keep complete opening prose when the response budget permits.
  // Previously the length-pressure path returned `allOptions` alone and
  // discarded the student's comparison question's useful lead or explanation.
  const labels = branchTargets.map((code) => formatM9BranchLabel(code, language));
  const collegeLines = collegeTargets.map((dm) => "• " + dm.college_name + " (" + dm.college_code + "), " + dm.district);
  const shortNote = language === "ta" ? "பாடத்திட்டத்தைச் சரிபாருங்கள்." : "Check the published syllabus.";
  const minimumLines = [...labels.map((label) => "• " + label + ": " + shortNote), ...collegeLines, ...careerLines];
  const available = Math.max(0, maxLength - minimumLines.join("\n").length);
  const perBranch = shortNote.length + Math.floor(available / Math.max(1, branchTargets.length));
  const allOptions = [
    ...branchTargets.map((code) => buildCompactBranchBullet(code, overviewByCode.get(code), language, perBranch)),
    ...collegeLines,
    ...careerLines,
  ].join("\n");
  if (allOptions.length <= maxLength) {
    const leadBudget = Math.max(0, maxLength - allOptions.length - 2);
    const completeLead = trimToBoundary(reply, leadBudget);
    return completeLead ? `${completeLead}\n\n${allOptions}` : allOptions;
  }

  // If even the identities cannot fit, explicitly ask for a smaller selection.
  const identities = [...labels, ...collegeTargets.map((dm) => dm.college_code)].join(", ");
  const narrow = language === "ta"
    ? "முதலில் எந்த இரண்டு விருப்பங்களை ஒப்பிட விரும்புகிறீர்கள்?"
    : "Which two options would you like to compare first?";
  return identities.length + narrow.length + 3 <= maxLength ? identities + ".\n\n" + narrow : narrow;
}
