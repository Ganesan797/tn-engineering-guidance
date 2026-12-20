/**
 * Shared deterministic Tamil-English language normalization for Mentor parsing.
 *
 * VOICE-04A Contract:
 * - Produces an additive normalized view for entity, filter, and intent parsing.
 * - NEVER mutates or overwrites the student's original question for display or history.
 * - NEVER modifies numerical values, marks, cutoffs, ranks, or 4-digit college codes.
 * - Separates unambiguous Tier-1 aliases from context-dependent Tier-2 aliases.
 * - Preserves ambiguity for shared acronyms like CIT (1399 vs 2007).
 * - Excludes confusable phonetic mishears (e.g. ஜேசிடி, பிஎஸ்சி டெக், Chemist).
 */

export type LanguageAliasTier = "UNAMBIGUOUS" | "CONTEXT_DEPENDENT";

export interface AppliedLanguageAlias {
  readonly source: string;
  readonly canonical: string;
  readonly tier: LanguageAliasTier;
}

export interface NormalizedMentorLanguageResult {
  readonly original: string;
  readonly normalized: string;
  readonly appliedAliases: readonly AppliedLanguageAlias[];
}

interface AliasRule {
  readonly pattern: RegExp;
  readonly replacement: string;
  readonly canonical: string;
  readonly tier: LanguageAliasTier;
  readonly guard?: (text: string) => boolean;
}

const ENGINEERING_CONTEXT_RE =
  /\b(?:tnea|dote|cse|ece|eee|it|me|ce|ad|csbs|branch|branches|college|colleges|engineering|coding|programming|software|cutoff|cut-off|syllabus|hostel|placement|counselling|quota|round|rank|gct|ceg|mit|psg|cit|ifet|anna\s+university)\b|பொறியியல்|இன்ஜினியரிங்|கல்லூரி|காலேஜ்|காலேஜஸ்|துறை|படிப்பு|பாடப்பிரிவு|பிரான்ச்|பிரான்ச்சஸ்|கோடிங்|சாஃப்ட்வேர்|சாப்ட்வேர்|கட்[\s-]*ஆஃப்|கட்[\s-]*ஆப்|கலந்தாய்வு|விடுதி|ஹாஸ்டல்|சிலபஸ்|ஒதுக்கீடு|தரவரிசை|வித்தியாசம்|டிஃபரென்ஸ்|டிஃப்ரென்ஸ்|1408|2005|2006|2007|1399/i;

const COMMUNITY_CONTEXT_RE =
  /\b(?:community|category|quota|cutoff|cut-off|rank|round|college|colleges|branch|branches|tnea|allotment|seat)\b|கம்யூனிட்டி|கேடகரி|கேட்டகரி|பிரிவு|ஒதுக்கீடு|கட்[\s-]*ஆஃப்|கட்[\s-]*ஆப்|தரவரிசை|சுற்று|ரவுண்ட்|ரவுண்டு|கல்லூரி|காலேஜ்|காலேஜஸ்|படிப்பு|சீட்|\b1\d{2}(?:\.\d{1,2})?\b/i;

const PC_HARDWARE_CONTEXT_RE =
  /\b(?:pc|laptop|desktop|computer\s+buy|gaming|ram|processor|ssd|windows)\b|லேப்டாப்|மடிக்கணினி|கம்ப்யூட்டர்\s*வாங்க|டெஸ்க்டாப்/i;

const CSC_NON_ENGINEERING_RE =
  /\b(?:e-?sevai|esevai|csc\s+cent(?:er|re)|aadhaar|ration|pan\s+card|birth\s+certificate)\b|இ-?சேவை|சேவை\s*மையம்|ஆதார்|ரேஷன்/i;

const COLLOQUIAL_EASY_TAMIL_RE =
  /ஈசியா|ஈஸியா|ஈசியாக|ஈஸியாக|ஈசியான|ஈஸியான/;

/**
 * Tier-1 unambiguous aliases: safe in Tamil/English engineering guidance without
 * risking false collisions with unrelated everyday Tamil words.
 * Order matters: multi-word phrases (e.g. "கவர்மெண்ட் ஸ்கூல்") precede single words.
 */
const TIER_1_RULES: readonly AliasRule[] = [
  // School-history phrases MUST run before generic "கவர்மெண்ட்" so 7.5% school exclusion stays intact
  {
    pattern: /(?:கவர்மெண்ட்|கவர்ன்மெண்ட்|கவர்மென்ட்|கவர்ன்மென்ட்)\s+ஸ்கூல்/g,
    replacement: "government school",
    canonical: "government school",
    tier: "UNAMBIGUOUS",
  },
  // Unambiguous admission & counselling terms
  {
    pattern: /கம்யூனிட்டி\s*(?:ரங்க்|ரேங்க்)/g,
    replacement: "community rank",
    canonical: "community rank",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /அப்வாட்\s*மொமெண்ட்|அப்வர்ட்\s*மூவ்மெண்ட்|அப்வர்ட்\s*மூவ்மென்ட்/g,
    replacement: "upward movement",
    canonical: "upward movement",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /அண்ணா\s*(?:யூனிவர்சிட்டி|யுனிவர்சிட்டி)/g,
    replacement: "Anna University",
    canonical: "Anna University",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /கட்[\s-]+ஆஃப்|கட்\s+ஆப்|\bcut\s+off\b/gi,
    replacement: "cutoff",
    canonical: "cutoff",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /அட்டானமஸ்|அட்டோனமஸ்/g,
    replacement: "autonomous",
    canonical: "autonomous",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /அஃபிலியேட்டட்|அபிலியேட்டட்/g,
    replacement: "affiliated",
    canonical: "affiliated",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /கவர்மெண்ட்|கவர்ன்மெண்ட்|கவர்மென்ட்|கவர்ன்மென்ட்/g,
    replacement: "government",
    canonical: "government",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /ஹாஸ்டல்/g,
    replacement: "hostel",
    canonical: "hostel",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /சிலபஸ்/g,
    replacement: "syllabus",
    canonical: "syllabus",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /கோடிங்/g,
    replacement: "coding",
    canonical: "coding",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /கம்யூனிட்டி/g,
    replacement: "community",
    canonical: "community",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /கேடகரி|கேட்டகரி/g,
    replacement: "category",
    canonical: "category",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /(?<![\u0B80-\u0BFF])(?:கோடு|கோட்)(?![\u0B80-\u0BFF])/g,
    replacement: "code",
    canonical: "code",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /டிஸ்ட்ரிக்ட்(?:ல|ல்|கு|க்கு)?/g,
    replacement: "district",
    canonical: "district",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /பிரான்ச்சஸ்|பிரான்சஸ்/g,
    replacement: "branches",
    canonical: "branches",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /காலேஜஸ்|காலேஜ்ஸ்/g,
    replacement: "colleges",
    canonical: "colleges",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /காலேஜ(?:்|ுக்கு|்க்கும்|்ல|ில்)?/g,
    replacement: "college",
    canonical: "college",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /ரவுண்ட்(?:ல|ல்|கு|க்கு)?|ரவுண்டு(?:ல|ல்|கு|க்கு)?/g,
    replacement: "round",
    canonical: "round",
    tier: "UNAMBIGUOUS",
  },
  // Unambiguous canonical programme names & Tamil phonetic branch acronyms
  {
    pattern: /கம்ப்யூட்டர்\s*சயின்ஸ்/g,
    replacement: "Computer Science",
    canonical: "CS",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /சி\s*எஸ்\s*ஈ|சிஎஸ்இ|சிஎஸ்ஈ/g,
    replacement: "CSE",
    canonical: "CS",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /இசிஇஆர்/g,
    replacement: "ECE or",
    canonical: "EC",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /இசிஇ|ஈசிஇ/g,
    replacement: "ECE",
    canonical: "EC",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /ட்ரிபிள்\s*(?:இ|ஈ)|இஇஇ/g,
    replacement: "EEE",
    canonical: "EE",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /மெக்கட்ரானிக்ஸ்|மெக்காட்ரானிக்ஸ்/g,
    replacement: "Mechatronics",
    canonical: "MZ",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /மெக்கானிக்கல்|மெக்கானிகல்/g,
    replacement: "Mechanical",
    canonical: "ME",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /சி\s*எஸ்\s*பி\s*எஸ்|சிஎஸ்பிஎஸ்/g,
    replacement: "CSBS",
    canonical: "CB",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /பயோ\s*டெக்னாலஜி/g,
    replacement: "Biotechnology",
    canonical: "BT",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /பயோ\s*மெடிக்கல்/g,
    replacement: "Biomedical",
    canonical: "BM",
    tier: "UNAMBIGUOUS",
  },
  // Unambiguous community codes (strict Tamil word boundaries so பிஎஸ்சி never matches எஸ்சி)
  {
    pattern: /(?<![\u0B80-\u0BFF])(?:எம்\s*பி\s*சி|எம்பிசி)(?![\u0B80-\u0BFF])|(?<![\u0B80-\u0BFF])எம்பிசி(?=க்கு|கான)/g,
    replacement: "MBC",
    canonical: "MBC",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /(?<![\u0B80-\u0BFF])(?:பி\s*சி\s*எம்|பிசிஎம்)(?![\u0B80-\u0BFF])/g,
    replacement: "BCM",
    canonical: "BCM",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /(?<![\u0B80-\u0BFF])(?:எஸ்\s*சி\s*ஏ|எஸ்சிஏ)(?![\u0B80-\u0BFF])/g,
    replacement: "SCA",
    canonical: "SCA",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /(?<![\u0B80-\u0BFF])(?:எஸ்\s*சி|எஸ்சி)(?![\u0B80-\u0BFF])/g,
    replacement: "SC",
    canonical: "SC",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /(?<![\u0B80-\u0BFF])(?:எஸ்\s*டி|எஸ்டி)(?![\u0B80-\u0BFF])/g,
    replacement: "ST",
    canonical: "ST",
    tier: "UNAMBIGUOUS",
  },
  // Unambiguous canonical college acronyms (verified unique in COHORT_300_METADATA)
  {
    pattern: /ஜிசிடி|ஜீசிடி|ஜீ\s*சி\s*டீ/g,
    replacement: "GCT",
    canonical: "2005",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /சிஇஜி|சி\s*இ\s*ஜி/g,
    replacement: "CEG",
    canonical: "1",
    tier: "UNAMBIGUOUS",
  },
  {
    pattern: /எம்ஐடி|எம்\s*ஐ\s*டி/g,
    replacement: "MIT",
    canonical: "4",
    tier: "UNAMBIGUOUS",
  },
];

/**
 * Tier-2 context-dependent aliases: require explicit engineering/admission context
 * and exclude known everyday/non-TNEA meanings. Ambiguous colleges (CIT -> 1399/2007)
 * map only to the shared acronym "CIT" so existing disambiguation stays intact.
 */
const TIER_2_RULES: readonly AliasRule[] = [
  // BC vs PC: only map பிசி / பி சி to BC in community/admission context, never PC/laptop hardware context
  {
    pattern: /(?<![\u0B80-\u0BFF])(?:பி\s*சி|பிசி)(?![\u0B80-\u0BFF])/g,
    replacement: "BC",
    canonical: "BC",
    tier: "CONTEXT_DEPENDENT",
    guard: (text) => COMMUNITY_CONTEXT_RE.test(text) && !PC_HARDWARE_CONTEXT_RE.test(text),
  },
  // CSE vs CSC (e-Sevai / CSC center): map சிஎஸ்சி / சி எஸ் சி only in engineering/coding/college context
  {
    pattern: /(?<![\u0B80-\u0BFF])(?:சி\s*எஸ்\s*சி|சிஎஸ்சி)(?![\u0B80-\u0BFF])/g,
    replacement: "CSE",
    canonical: "CS",
    tier: "CONTEXT_DEPENDENT",
    guard: (text) => ENGINEERING_CONTEXT_RE.test(text) && !CSC_NON_ENGINEERING_RE.test(text),
  },
  // ECE vs colloquial Tamil "ஈசி" ("easy"): only map ஈ சி in engineering/branch context, never ஈசியா/easy
  {
    pattern: /(?<![\u0B80-\u0BFF])ஈ\s+சி(?![\u0B80-\u0BFF])/g,
    replacement: "ECE",
    canonical: "EC",
    tier: "CONTEXT_DEPENDENT",
    guard: (text) => ENGINEERING_CONTEXT_RE.test(text) && !COLLOQUIAL_EASY_TAMIL_RE.test(text),
  },
  // AI & DS ("ஏடி"): only map in explicit engineering/branch/college context
  {
    pattern: /(?<![\u0B80-\u0BFF])ஏடி(?![\u0B80-\u0BFF])/g,
    replacement: "AD",
    canonical: "AD",
    tier: "CONTEXT_DEPENDENT",
    guard: (text) => ENGINEERING_CONTEXT_RE.test(text),
  },
  // CIT ("சிஐடி"): maps strictly to shared acronym "CIT" — NEVER silently picks 1399 or 2007
  {
    pattern: /(?<![\u0B80-\u0BFF])(?:சிஐடி|சி\s*ஐ\s*டி)(?![\u0B80-\u0BFF])/g,
    replacement: "CIT",
    canonical: "CIT_AMBIGUOUS",
    tier: "CONTEXT_DEPENDENT",
    guard: (text) => ENGINEERING_CONTEXT_RE.test(text) || /\b(?:1399|2007|about|tell\s+me)\b|சென்னை|கோயம்புத்தூர்|chennai|coimbatore|பற்றி|பத்தி/i.test(text),
  },
];

/**
 * Normalizes Tamil-script engineering terminology into a deterministic parsing view
 * while keeping the student's original input untouched and preserving all numbers/codes.
 */
export function normalizeMentorLanguageInput(rawQuestion: string): NormalizedMentorLanguageResult {
  const original = rawQuestion ?? "";
  if (!original.trim()) {
    return { original, normalized: original, appliedAliases: [] };
  }

  let current = original;
  const appliedAliases: AppliedLanguageAlias[] = [];

  // Run CSE multi-token rule BEFORE short community codes so "சி எஸ் சி" is never split by "எஸ் சி" -> SC
  const orderedRules: readonly AliasRule[] = [
    ...TIER_2_RULES.filter((r) => r.canonical === "CS"),
    ...TIER_1_RULES,
    ...TIER_2_RULES.filter((r) => r.canonical !== "CS"),
  ];
  for (const rule of orderedRules) {
    if (rule.guard && !rule.guard(current)) continue;
    rule.pattern.lastIndex = 0;
    const matches = current.match(rule.pattern);
    if (!matches || matches.length === 0) continue;
    current = current.replace(rule.pattern, rule.replacement);
    for (const m of matches) {
      appliedAliases.push({
        source: m,
        canonical: rule.canonical,
        tier: rule.tier,
      });
    }
  }

  return {
    original,
    normalized: current,
    appliedAliases,
  };
}

/** Convenience helper returning only the normalized parsing string. */
export function toNormalizedMentorText(rawQuestion: string): string {
  return normalizeMentorLanguageInput(rawQuestion).normalized;
}
