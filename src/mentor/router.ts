import { COHORT_300_METADATA } from "../m5/cohort-metadata.ts";
import { getCounsellingGuidance } from "../m5/counselling-guidance.ts";
import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import { matchCanonicalFaq } from "./faq-registry.ts";
import { extractRequestedKnowledgeUnitIds, getOfficialKnowledgeText } from "./official-tnea-knowledge.ts";
import { detectBlockedRequest } from "./policy.ts";
import { toNormalizedMentorText } from "./tamil-language-aliases.ts";
import type { BoundedExplanationContext, MentorRequest, MentorRouteType } from "./types.ts";

export interface RoutedDecision {
  readonly route: MentorRouteType;
  readonly canonicalTopic?: CanonicalTopic;
  readonly deterministicReason?: "CUTOFF_EXPLORATION_REDIRECT" | "BRANCH_LIST_LOOKUP" | "HISTORICAL_EXPLORATION";
  readonly insufficientReason?:
    | "SEVEN_POINT_FIVE_VERIFICATION"
    | "UNSUPPORTED_FACT_DOMAIN"
    | "NO_SELECTED_CONTEXT"
    | "COMPARISON_NEEDS_TWO_OPTIONS"
    | "UNSUPPORTED_YEAR"
    | "OFFICIAL_SCHEDULE_ESCALATION"
    | "INVALID_CONTEXT_ID"
    | "OUTSIDE_GOVERNED_SCOPE";
  readonly blockedReason?: "PROHIBITED_ACTION" | "PREDICTION_OR_RANKING" | "CONTEXT_VALIDATION_ERROR";
  readonly canonicalAnswer?: string;
}

export type CanonicalTopic =
  | "TNEA_DEFINITION"
  | "CUTOFF_MEANING"
  | "SEVEN_POINT_FIVE"
  | "HISTORICAL_DATA"
  | "COUNSELLING_TERMS"
  | "DONATION_WARNING";

function getCanonicalAnswer(topic: CanonicalTopic, lang: SupportedLanguage): string {
  const ta = lang === "ta";
  switch (topic) {
    case "TNEA_DEFINITION":
      return ta
        ? "TNEA (தமிழ்நாடு பொறியியல் சேர்க்கை) என்பது 12-ஆம் வகுப்பு கணிதம், இயற்பியல், வேதியியல் மதிப்பெண்கள் அடிப்படையில் தமிழ்நாட்டில் B.E./B.Tech சேர்க்கைக்கான ஒற்றைச் சாளரக் கலந்தாய்வு முறையாகும்; இதற்குத் தனி நுழைவுத் தேர்வு இல்லை. அனைத்து அதிகாரப்பூர்வ விண்ணப்பமும் tneaonline.org வழியாக மட்டுமே நடைபெறும்."
        : "TNEA (Tamil Nadu Engineering Admissions) is the single-window counselling process for B.E./B.Tech admissions in Tamil Nadu based on Class 12 Maths, Physics, and Chemistry marks, with no separate entrance exam. Official applications happen only on tneaonline.org.";
    case "CUTOFF_MEANING":
      return ta
        ? "TNEA கட்-ஆஃப் (200-க்கு) = கணிதம் + (இயற்பியல் ÷ 2) + (வேதியியல் ÷ 2). இந்தக் கட்-ஆஃப் உங்கள் பொதுத் தரவரிசையைத் (Rank) தீர்மானிக்க உதவும்; ஆனால் சேர்க்கை அந்த ஆண்டின் தரவரிசை, இடஒதுக்கீடு மற்றும் விருப்ப வரிசையைப் பொறுத்தே அமையும்."
        : "TNEA Cutoff (out of 200) = Maths + (Physics ÷ 2) + (Chemistry ÷ 2). It determines your rank position, while actual allotment depends on rank, community reservation, seat availability, and your choice order.";
    case "SEVEN_POINT_FIVE": {
      const sec = getCounsellingGuidance(lang).sections.find((s) => s.title.includes("7.5%"));
      return sec && sec.content.length >= 2
        ? `${sec.content[0]} ${sec.content[1]}`
        : ta
        ? "தமிழ்நாடு சட்டம் 14/2021-ன் படி, அரசுப் பள்ளிகளில் 6 முதல் 12-ஆம் வகுப்பு வரை படித்தவர்களுக்கு 7.5% ஒதுக்கீடு உண்டு; ஆவணச் சரிபார்ப்பே தகுதியை உறுதிப்படுத்தும்."
        : "Under Tamil Nadu Act No. 14 of 2021, students who studied Classes 6–12 in TN Government schools may qualify for 7.5% reservation subject to official document verification.";
    }
    case "HISTORICAL_DATA": {
      const yearsLabel = HISTORICAL_OBSERVATIONS.getAvailableYears()
        .slice()
        .sort((a, b) => a - b)
        .join(", ");
      return ta
        ? `இங்கு காட்டப்படும் மதிப்பெண்கள் முந்தைய ஆண்டு (${yearsLabel}) அதிகாரப்பூர்வ தற்காலிக ஒதுக்கீட்டுப் பட்டியலில் காணப்பட்ட குறைந்தபட்ச மதிப்பெண்கள் மட்டுமே; இவை அதிகாரப்பூர்வ இறுதி கட்-ஆஃப் (Official Closing Cutoff) அல்ல, எதிர்கால சேர்க்கையை உறுதிப்படுத்தாது.`
        : `Marks shown here are lowest observed provisional allotment marks from official ${yearsLabel} allotment lists — not official closing cutoffs and not a guarantee of future admission.`;
    }
    case "COUNSELLING_TERMS": {
      const sec = getCounsellingGuidance(lang).sections.find(
        (s) => s.title.includes("Upward") || s.title.includes("மேல்நோக்கிய")
      );
      return sec && sec.content.length > 0
        ? sec.content[0]
        : ta
        ? "Upward Movement என்பது நீங்கள் முதலில் பெற்ற இடத்தைத் தக்கவைத்துக்கொண்டு, விருப்பப் பட்டியலில் அதற்கு மேலே உள்ள விருப்பங்கள் காலியானால் மேம்படுத்த முயலும் முறையாகும்."
        : "Upward Movement lets you accept an allotted seat while staying eligible for higher-ranked choices in your preference list if vacancies arise.";
    }
    case "DONATION_WARNING":
      return ta
        ? "கவனம்: TNEA கலந்தாய்வில் எந்த நபரும் அல்லது முகவரும் 'சீட் உறுதி' அல்லது 'நன்கொடை மூலம் அரசு ஒதுக்கீடு' என்று உத்தரவாதம் அளிக்க முடியாது. அனைத்து விண்ணப்பம், கட்டணம் மற்றும் விருப்பப் பதிவையும் tneaonline.org என்ற அதிகாரப்பூர்வ TNEA/DOTE தளத்தில் மட்டுமே செய்யவும்."
        : "Warning: No agent or third party can guarantee a TNEA government-quota seat. Perform all registration, fee payments, and choice entry strictly through the official TNEA/DOTE portal at tneaonline.org.";
  }
}

const PRECOMPILED_ROUTER_ALIAS_MATCHERS = (() => {
  type EntryMeta = (typeof COHORT_300_METADATA)[string];
  const aliases: Array<{ code: string; meta: EntryMeta; needle: string; regex: RegExp }> = [];
  const shortNames: Array<{ code: string; meta: EntryMeta; shortName: string }> = [];
  for (const meta of Object.values(COHORT_300_METADATA)) {
    for (const alias of meta.aliases) {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      aliases.push({ code: meta.code, meta, needle: alias.toLowerCase(), regex: new RegExp(`\\b${escaped}\\b`, "i") });
    }
    const shortName = meta.name.split(",")[0].split("(")[0].trim().toLowerCase();
    if (shortName.length >= 6) {
      shortNames.push({ code: meta.code, meta, shortName });
    }
  }
  return { aliases, shortNames };
})();

function resolveCollegeForBranchList(question: string, context: BoundedExplanationContext) {
  if (context.selected_evidence.length > 0) {
    const code = context.selected_evidence[0].collegeCode;
    return { code, meta: COHORT_300_METADATA[code] ?? null, requestedUnknown: false };
  }

  // Check explicit numeric college code (e.g., "0001" -> "1", "2006", "9999")
  const codeMatch = question.match(/\b(?:college\s*(?:code)?\s*#?\s*)?(\d{1,4})\b/i);
  if (codeMatch) {
    const normalizedCode = String(parseInt(codeMatch[1], 10));
    const meta = COHORT_300_METADATA[normalizedCode] ?? COHORT_300_METADATA[codeMatch[1]] ?? null;
    return { code: normalizedCode, meta, requestedUnknown: !meta };
  }

  // Check known aliases and college names in COHORT_300_METADATA
  const qLower = question.toLowerCase();
  for (const entry of PRECOMPILED_ROUTER_ALIAS_MATCHERS.aliases) {
    if (qLower.includes(entry.needle) && entry.regex.test(qLower)) {
      return { code: entry.code, meta: entry.meta, requestedUnknown: false };
    }
  }
  for (const entry of PRECOMPILED_ROUTER_ALIAS_MATCHERS.shortNames) {
    if (qLower.includes(entry.shortName)) {
      return { code: entry.code, meta: entry.meta, requestedUnknown: false };
    }
  }

  return { code: null, meta: null, requestedUnknown: false };
}

const BRANCH_LIST_QUERY_RE =
  /\b(what|which|show|list)\s+(the\s+)?(branches|departments|courses|programmes)\b|\b(branches|departments)\s+(in|at|of|does)\b|(என்னென்ன\s*படிப்புகள்|என்ன\s*துறைகள்|படிப்புகள்\s*உள்ளன|பாடப்பிரிவுகள்\s*உள்ளன)/i;

const UNSUPPORTED_FACT_RE =
  /\b(hostel\s*(fee|fees|availability|available|subsidy|room|rooms)?|placement\s*(percentage|rate|record|stats)?|salary|package|highest\s+package|current\s+(fee|fees|tuition|vacancy|vacancies|hostel|benefit)|tuition\s+fees?|scholarships?|fee\s+waivers?|facilities|campus\s+facilities|accreditation|naac|nba|transport|bus\s+facility|vacancies|vacancy)\b|(ஹாஸ்டல்|விடுதி\s*(கட்டணம்|வசதி|உண்டா)|பிளேஸ்மென்ட்|வேலைவாய்ப்பு\s*சதவீதம்|சம்பளம்|கல்விக்\s*கட்டணம்|உதவித்தொகை|கட்டணச்\s*சலுகை|காலியிடங்கள்|பஸ்\s*வசதி|அங்கீகாரம்)/i;

const EXACT_INSTITUTION_FIGURE_RE =
  /\b(?:how\s+much|exact|actual|current\s+(?:fee|fees|tuition|vacancy|vacancies|hostel|salary|placement)|percentage|rate|statistics|stats|record)\b|எவ்வளவு|சதவீதம்|துல்லிய/i;

const CONCEPTUAL_ADVISORY_QUERY_RE =
  /\b(?:why\s+(?:do|does|is|are)|how\s+(?:do|does|should|can|to)|should\s+i|is\s+it|are\s+they|what\s+should\s+i\s+(?:think|ask|consider)|how\s+to\s+(?:talk|explain|plan)|epdi|eppadi|yen|ethukku|parents?\s+kitta)\b|ஏன்|எப்படி|யோசிக்கணும்|எதை\s*யோசிக்க|எதற்கு\s*முக்கியம்|முக்கியமா|கட்டாயமா|தங்கிப்?\s*படிக்க|பேசணும்|சமாளிக்க/i;

const GENERIC_COLLEGE_TERMS_RE =
  /\b(?:engineering\s+colleges?|affiliated\s+colleges?|autonomous\s+colleges?|government\s+colleges?|govt\.?\s*colleges?|aided\s+colleges?|private\s+colleges?|self[- ]?financing\s+colleges?|college\s+(?:fees?|hostels?|life|campus|choices?|types?|list|admissions?|counselling|environment|location)|university\s+campus)\b|பொறியியல்\s*கல்லூரி(?:கள்|களில்)?|அரசுப்?\s*கல்லூரி(?:கள்|களில்)?|தனியார்\s*கல்லூரி(?:கள்|களில்)?|கல்லூரி\s*(?:விடுதி(?:யில்|களில்)?|கட்டணம்|வாழ்க்கை|சூழல்|இடம்|வகை|பட்டியல்|தேர்வு|சேர்க்கை)/gi;

function hasSpecificInstitutionReference(question: string, context: BoundedExplanationContext): boolean {
  if (resolveCollegeForBranchList(question, context).meta) return true;
  if (context.selected_evidence.length > 0) return true;
  const stripped = question.replace(GENERIC_COLLEGE_TERMS_RE, " ");
  return /\b(?:at|in|of|from|for)\s+[A-Z][\w.'& -]{1,48}\b/.test(stripped) &&
    /\b(?:college|institute|university|campus)\b/i.test(stripped) ||
    /\b(?:[A-Z][a-z]+|[A-Z]{2,})\s+(?:college|institute|university|campus)\b/.test(stripped) ||
    /\b(?:this|that)\s+college\b|இந்தக்?\s*கல்லூரி|அந்தக்?\s*கல்லூரி/i.test(stripped);
}

const HISTORICAL_EXPLORATION_RE =
  /\b(historical\s+(value|values|observation|observations|record|records|data|cutoff)|previous[- ]year\s+(observation|observations|record|records|data)|visible\s+for\s+my\s+current\s+filters)\b|(முந்தைய\s*ஆண்டு\s*தரவு|வரலாற்று\s*மதிப்பெண்)/i;

export function routeMentorRequest(
  request: MentorRequest,
  rawQuestion: string,
  context: BoundedExplanationContext,
  options: {
    readonly hasActiveHistoricalContext?: boolean;
    readonly hasActiveComparisonContext?: boolean;
    readonly activeTopic?: string;
  } = {}
): RoutedDecision {
  const question = toNormalizedMentorText(rawQuestion);
  const lang: SupportedLanguage = context.language;
  const ta = lang === "ta";

  // 1. Blocked / prompt-injection / prediction-ranking demands
  const blockedKind = detectBlockedRequest(question);
  if (blockedKind) {
    if (blockedKind === "RANKING_OR_RECOMMENDATION") {
      return {
        route: "BLOCKED_REQUEST",
        blockedReason: "PREDICTION_OR_RANKING",
        canonicalAnswer: ta
          ? "எல்லோருக்கும் ஒரே 'சிறந்த கல்லூரி' என்று எதுவுமில்லை; நான் கல்லூரிகளை வரிசைப்படுத்தவோ சிறந்ததைப் பரிந்துரைக்கவோ மாட்டேன். உங்கள் பாடப்பிரிவு ஆர்வம், பயண தூரம், கட்டணம், கல்லூரிச் சூழல் மற்றும் இங்குள்ள முந்தைய கலந்தாய்வுத் தரவு ஆகியவற்றைப் பொறுத்தே முடிவு அமையும். நீங்கள் தேர்ந்தெடுத்த விருப்பங்களை இந்தக் கோணங்களில் ஒப்பிட்டு விளக்க முடியும்; உங்கள் பட்டியலில் #1 முதல் கீழ்நோக்கி முன்னுரிமை அமைத்து Upward Movement வழியாக உயர்ந்த விருப்பங்களுக்கு நகரும் வாய்ப்பைப் பயன்படுத்தி இறுதி வரிசையை நீங்களே முடிவு செய்யலாம்."
          : "There is no single best college for everyone, and I cannot rank or recommend colleges for you. It depends on what matters to you — branch, distance, fees, environment, or the historical evidence available here. I can help compare the options you selected using those factors, and you can arrange your list from choice #1 downward (using Upward Movement) to decide your own final order.",
      };
    }
    return {
      route: "BLOCKED_REQUEST",
      blockedReason: blockedKind === "PROMPT_INJECTION" ? "PROHIBITED_ACTION" : "PREDICTION_OR_RANKING",
      canonicalAnswer: ta
        ? "இந்த ஆண்டு சேர்க்கை உறுதியாகக் கிடைக்குமா என்பதைக் கணிக்க முடியாது; அது இந்த ஆண்டின் போட்டி மற்றும் காலியிடங்களைப் பொறுத்தது. ஆனால் இங்கு காட்டப்பட்டுள்ள முந்தைய அதிகாரப்பூர்வ ஒதுக்கீட்டுத் தரவு எதைக் காட்டுகிறது, எதைக் காட்டவில்லை என்பதை என்னால் விளக்க முடியும் (பாதுகாப்பானது/இலக்கு என வகைப்படுத்தாமல்)."
        : "Exact admission cannot be guaranteed because it depends on this year's competition and available seats, and this site cannot predict admission or label colleges as safe/target/dream. But I can explain what the historical allotment evidence shown here means and what it does not mean.",
    };
  }

  // 1b. Unsupported / future year isolation (never silently normalize to newest year)
  if (!HISTORICAL_OBSERVATIONS.getAvailableYears().includes(context.historical_year)) {
    return {
      route: "INSUFFICIENT_EVIDENCE",
      insufficientReason: "UNSUPPORTED_YEAR",
      canonicalAnswer: ta
        ? `${context.historical_year} ஆண்டிற்கான வரலாற்றுத் தரவு தற்போது இல்லை (NO_DATA). கிடைக்கக்கூடிய ஆண்டுகள்: ${HISTORICAL_OBSERVATIONS.getAvailableYears().join(", ")}.`
        : `NO_DATA: Historical allotment data is not available for ${context.historical_year}. Available governed years: ${HISTORICAL_OBSERVATIONS.getAvailableYears().join(", ")}.`,
    };
  }

  // 2. Explicit context-ID validation & scope errors (never silently truncated)
  if (context.context_error_code === "TOO_MANY_CONTEXT_IDS" || context.context_error_code === "DUPLICATE_CONTEXT_IDS") {
    return {
      route: "BLOCKED_REQUEST",
      blockedReason: "CONTEXT_VALIDATION_ERROR",
      canonicalAnswer:
        context.context_error_code === "TOO_MANY_CONTEXT_IDS"
          ? ta
            ? "ஒரே நேரத்தில் அதிகபட்சம் 6 விருப்பங்களை மட்டுமே விளக்கத்திற்கு அனுப்ப முடியும்."
            : "Too many context items were sent; a maximum of 6 selected items is allowed per request."
          : ta
          ? "ஒரே கல்லூரி-படிப்பு குறியீடு மீண்டும் மீண்டும் அனுப்பப்பட்டுள்ளது; தனித்துவமான தேர்வுகளை மட்டும் அனுப்பவும்."
          : "Duplicate context IDs were provided; please send unique offering identifiers.",
    };
  }
  if (context.context_outcome === "INVALID_CONTEXT_ID") {
    return {
      route: "INSUFFICIENT_EVIDENCE",
      insufficientReason: "INVALID_CONTEXT_ID",
      canonicalAnswer: ta
        ? "தேர்ந்தெடுத்த பதிவுக் குறியீட்டைச் சரிபார்க்க முடியவில்லை."
        : "The selected context could not be verified.",
    };
  }
  if (context.context_outcome === "OUTSIDE_GOVERNED_SCOPE") {
    return {
      route: "INSUFFICIENT_EVIDENCE",
      insufficientReason: "OUTSIDE_GOVERNED_SCOPE",
      canonicalAnswer: ta
        ? "இந்த விருப்பம் தற்போது ஆளுகை செய்யப்பட்ட 300-கல்லூரி தரவு வரம்பிற்கு வெளியே உள்ளது."
        : "This option is outside the current governed data scope.",
    };
  }

  // 3. Protective / Canonical reviewed bypass
  if (/(donation|agent|guarantee|broker|நன்கொடை|ஏஜென்ட்|உத்தரவாதம்|பணம் கேட்டால்)/i.test(question)) {
    return {
      route: "CANONICAL_REVIEWED",
      canonicalTopic: "DONATION_WARNING",
      canonicalAnswer: getCanonicalAnswer("DONATION_WARNING", lang),
    };
  }

  // 4. 7.5% personal eligibility / fee-waiver inference from free text -> INSUFFICIENT_EVIDENCE
  if (
    /(am i eligible|do i get|check my|for me|எனக்கு.*கிடைக்குமா|நான்.*தகுதியா|என்.*இலவசமா)/i.test(question) &&
    /(7\.5|govt school|அரசுப் பள்ளி|fee waiver|கட்டண|ஹாஸ்டல்|hostel)/i.test(question)
  ) {
    const mentionsNonEligibleSchoolType =
      /(?:govt\.?\s*aided|government[- ]aided|aided\s*school|private\s*school|அரசு\s*உதவி|தனியார்\s*பள்ளி)/i.test(question);
    const statutoryNoteTa = mentionsNonEligibleSchoolType
      ? " முக்கிய விதி (தமிழ்நாடு சட்டம் 14/2021): அரசு உதவி பெறும் (Govt-Aided) மற்றும் தனியார் பள்ளிகள் 7.5% அரசுப் பள்ளி ஒதுக்கீட்டிற்குத் தகுதியற்றவை (6 முதல் 12-ஆம் வகுப்பு வரை தொடர்ந்து அரசுப் பள்ளிகளில் பயின்றிருக்க வேண்டும்)."
      : "";
    const statutoryNoteEn = mentionsNonEligibleSchoolType
      ? " Statutory rule (TN Act No. 14 of 2021): Government-aided and private schools are not eligible under the 7.5% Government School quota (continuous Class 6–12 study in eligible TN Government schools is required)."
      : "";
    const asksNativityToo = /(?:nativity|இருப்பிடச்?\s*சான்றிதழ்)/i.test(question);
    const nativityNote = asksNativityToo ? `\n\n${getOfficialKnowledgeText("K01", lang)}` : "";
    return {
      route: "INSUFFICIENT_EVIDENCE",
      insufficientReason: "SEVEN_POINT_FIVE_VERIFICATION",
      canonicalAnswer: ta
        ? `உரைக் கேள்வியின் அடிப்படையில் மட்டும் 7.5% தகுதியையோ கட்டண/விடுதிச் சலுகையையோ உறுதிப்படுத்த முடியாது.${statutoryNoteTa} 6 முதல் 12-ஆம் வகுப்பு வரை தமிழ்நாடு அரசுப் பள்ளியில் படித்த விவரங்களின் TNEA அதிகாரப்பூர்வ சரிபார்ப்பே தகுதியைத் தீர்மானிக்கும்; துல்லியமான ஆவண நடைமுறைகளுக்கு tneaonline.org அதிகாரப்பூர்வ அறிவுறுத்தல்களைப் பார்க்கவும்.${nativityNote}`
        : `7.5% quota eligibility and fee/hostel support cannot be inferred from a text question alone.${statutoryNoteEn} Official TNEA verification of your Class 6–12 TN Government School study details governs eligibility; refer to current official TNEA instructions on tneaonline.org for applicable documentation requirements.${nativityNote}`,
    };
  }

  // 4b. Day-scholar / daily bus commute preference without a named unverified college -> DETERMINISTIC commute guidance
  const hasDayScholarCommuteIntent =
    (/(?:hostel\s*(?:fee|fees)|விடுதி(?:\s*கட்டணம்)?).*(?:கட்ட\s*முடியாது|முடியாது|cannot|can't|avoid|no\s+hostel)/i.test(question) ||
      /(?:daily\s*(?:bus|commute|travel)|day\s*scholar|தினமும்\s*(?:பஸ்|பேருந்து|வந்து\s*போக)|வீட்டிலிருந்து\s*(?:வந்து|சென்று))/i.test(question)) &&
    !resolveCollegeForBranchList(question, context).meta;
  if (hasDayScholarCommuteIntent) {
    return {
      route: "DETERMINISTIC",
      deterministicReason: "HISTORICAL_EXPLORATION",
      canonicalAnswer: ta
        ? "விடுதிக் கட்டணம் இன்றி தினசரி பேருந்து வழியாகச் சென்று வர, முதலில் உங்கள் வீடு அல்லது அருகிலுள்ள மாவட்டத்தை 'கல்லூரிகள்' அல்லது 'கட்-ஆஃப் ஒப்பீடு' பக்கத்தில் தேர்வு செய்யுங்கள். அங்கிருந்து ஒவ்வொரு கல்லூரியின் சரியான இருப்பிடம், கல்வி/பேருந்து கட்டணங்கள் மற்றும் கல்லூரிப் பேருந்து வழித்தடங்களை அந்தக் கல்லூரியின் அதிகாரப்பூர்வ இணையதளத்தில் தனியாகச் சரிபார்த்துப் பட்டியலிடுங்கள்."
        : "To avoid hostel expenses and commute daily by bus, start by filtering your home or nearby district in the Colleges or Comparison tab. Then verify each college's exact location, bus routes, and separate tuition/transport charges directly from the college's official website before setting your choice order.",
    };
  }

  // 4c. TN State welfare & scholarship schemes -> return ALL explicitly requested verified units
  const mentionsPudhumai = /(?:pudhumai\s*penn|புதுமை(?:ப்)?\s*பெண்)/i.test(question);
  const mentionsPudhalvan = /(?:tamil\s*pudhalvan|தமிழ்(?:ப்)?\s*புதல்வன்)/i.test(question);
  if (mentionsPudhumai || mentionsPudhalvan) {
    const requestedSchemeIds = extractRequestedKnowledgeUnitIds(question).filter((id) =>
      id === "K06" || id === "K07" || id === "K08" || id === "K09" || id === "K10"
    );
    const orderedIds = requestedSchemeIds.length > 0
      ? requestedSchemeIds
      : [
          ...(mentionsPudhumai ? (["K08"] as const) : []),
          ...(mentionsPudhalvan ? (["K09"] as const) : []),
        ];
    return {
      route: "INSUFFICIENT_EVIDENCE",
      insufficientReason: "UNSUPPORTED_FACT_DOMAIN",
      canonicalAnswer: orderedIds.map((id) => getOfficialKnowledgeText(id, lang)).join("\n\n"),
    };
  }

  // Explicit current schedule requests outrank incidental document/certificate
  // wording. Preserve the reviewed document answer when the student genuinely
  // asks both questions, while keeping the schedule itself an official check.
  const asksCurrentSchedule =
    /\b(counselling|choice\s*filling|rank\s*list|registration|certificate\s+upload|application)\s*(date|dates|schedule|deadline|window)\b|\bwhen\s+(?:does|is|are|will)\b.{0,36}\b(counselling|choice\s*filling|tnea|registration)\b|\b(?:counselling|choice\s*filling|tnea|registration)\b.{0,36}\b(?:schedule|dates?|deadline|window)\b|\btnea\b.{0,36}\beppo(?:zhudhu)?\b|\btnea\b.{0,120}\b(?:date|dates|schedule|deadline|window)\b|(கலந்தாய்வு\s*(?:தேதி|எப்போது|அட்டவணை|தொடங்கும்)|(?:தேதி|அட்டவணை).{0,28}(?:கலந்தாய்வு|சான்றிதழ்|ஆவணம்)|(?:சான்றிதழ்|ஆவணம்).{0,28}(?:தேதி|அட்டவணை)|விண்ணப்ப\s*தேதி|தேர்வுப்\s*பட்டியல்\s*எப்போது)/i.test(question);
  if (asksCurrentSchedule) {
    const documentsFaq = matchCanonicalFaq(question, lang);
    const scheduleAnswer = ta
      ? "தற்போதைய TNEA கலந்தாய்வு தேதிகள் மற்றும் கால அட்டவணையை அதிகாரப்பூர்வ tneaonline.org தளத்தில் அல்லது உங்கள் TFC மையத்தில் சரிபார்க்கவும்."
      : "Current TNEA counselling dates and schedules must be checked directly on the official tneaonline.org portal or at a TFC centre.";
    const documentsAnswer = documentsFaq?.id === "REQUIRED_DOCUMENTS" ? `\n\n${documentsFaq.answer}` : "";
    return {
      route: "INSUFFICIENT_EVIDENCE",
      insufficientReason: "OFFICIAL_SCHEDULE_ESCALATION",
      canonicalAnswer: scheduleAnswer + documentsAnswer,
    };
  }

  // 5. Canonical FAQ Registry (Upward Movement, 7.5% Act 14/2021 scope, CSE/IT/AI&DS, First Graduate, Documents)
  // Note: college-specific hostel/placement/fee questions still route to INSUFFICIENT_EVIDENCE unless asking general 7.5% rules.
  const faqMatch = matchCanonicalFaq(question, lang);
  if (faqMatch) {
    const contextualQuotaSwitch =
      (options.hasActiveHistoricalContext === true || options.hasActiveComparisonContext === true) &&
      faqMatch.id === "SEVEN_POINT_FIVE_SCOPE" &&
      /(?:same\s+(?:info|information|data|(?:two\s+)?(?:options?|colleges?))|under\s+(?:the\s+)?7\.5\s*%?|what\s+about\s+(?:the\s+)?7\.5|7\.5\s*%?\s*(?:quota|ல|ல்)|அதே.*(?:தரவு|விவரம்|விருப்ப)|7\.5.*(?:ஒதுக்கீடு|கட்-?ஆஃப்))/i.test(question) &&
      !/(?:who\s+is\s+eligible|eligibility|eligible|தகுதியானவர்|தகுதி\s*என்ன)/i.test(question);
    if (contextualQuotaSwitch) {
      // The M9 contextual lookup applies this quota to the active historical request.
    } else if (faqMatch.id === "SEVEN_POINT_FIVE_SCOPE" && /\b(hostel\s*fee|tuition\s*fee|placement|salary|vacanc)\b/i.test(question) && !/(7\.5%|7\.5|திட்டம்|சலுகை|அரசுப் பள்ளி)/i.test(question)) {
      // fall through to unsupported fact check
    } else {
      return {
        route: "CANONICAL_REVIEWED",
        canonicalTopic: faqMatch.id === "SEVEN_POINT_FIVE_SCOPE" ? "SEVEN_POINT_FIVE" : "COUNSELLING_TERMS",
        canonicalAnswer: faqMatch.answer,
      };
    }
  }

  // 6. Deterministic branch/programme listing for a governed college
  if (BRANCH_LIST_QUERY_RE.test(question)) {
    const resolved = resolveCollegeForBranchList(question, context);
    const hasCollegeOrCodeContext =
      Boolean(resolved.meta) ||
      resolved.requestedUnknown ||
      /\b(?:at|in|of|does|college|institute|university|campus)\b|கல்லூரி/i.test(question);
    const isOpenCareerBranchExplore =
      !resolved.meta &&
      !resolved.requestedUnknown &&
      /\b(?:explore|interest|interested|like|enjoy|suitable|fit|career|start)\b|ஆர்வம்|பிடிக்கும்|ஆராய/i.test(question);
    if (hasCollegeOrCodeContext && !isOpenCareerBranchExplore) {
    if (resolved.requestedUnknown) {
      return {
        route: "INSUFFICIENT_EVIDENCE",
        insufficientReason: "OUTSIDE_GOVERNED_SCOPE",
        canonicalAnswer: ta
          ? "இந்தக் கல்லூரி தற்போது ஆளுகை செய்யப்பட்ட 300-கல்லூரி தரவு வரம்பிற்கு வெளியே உள்ளது."
          : "This option is outside the current governed data scope.",
      };
    }
    if (resolved.meta) {
      const offerings = HISTORICAL_OBSERVATIONS.getAllGovernedOfferings().filter(
        (o) => o.collegeCode === resolved.meta!.code
      );
      if (HISTORICAL_OBSERVATIONS.isCollegeHeld(resolved.meta.code)) {
        return {
          route: "DETERMINISTIC",
          deterministicReason: "BRANCH_LIST_LOOKUP",
          canonicalAnswer: ta
            ? `${resolved.meta.name} (${resolved.meta.code}) — ஆளுகை செய்யப்பட்ட ${offerings.length} படிப்புகள்: ${offerings.map((o) => `${o.programmeName} (${o.programmeCode})`).join(", ")}. குறிப்பு: இந்தக் கல்லூரியின் வரலாற்றுத் தரவு தற்போது நிறுத்திவைக்கப்பட்டுள்ளது (Held for review).`
            : `${resolved.meta.name} (${resolved.meta.code}) — ${offerings.length} governed programmes: ${offerings.map((o) => `${o.programmeName} (${o.programmeCode})`).join(", ")}. Note: historical evidence for this college is currently held for review.`,
        };
      }
      return {
        route: "DETERMINISTIC",
        deterministicReason: "BRANCH_LIST_LOOKUP",
        canonicalAnswer: ta
          ? `${resolved.meta.name} (${resolved.meta.code}, ${resolved.meta.district}) — ஆளுகை செய்யப்பட்ட ${offerings.length} படிப்புகள்: ${offerings.map((o) => `${o.programmeName} (${o.programmeCode})`).join(", ")}.`
          : `${resolved.meta.name} (${resolved.meta.code}, ${resolved.meta.district}) — ${offerings.length} governed programmes: ${offerings.map((o) => `${o.programmeName} (${o.programmeCode})`).join(", ")}.`,
      };
    }
      return {
        route: "INSUFFICIENT_EVIDENCE",
        insufficientReason: "NO_SELECTED_CONTEXT",
        canonicalAnswer: ta
          ? "படிப்புகளின் பட்டியலைப் பார்க்க ஒரு கல்லூரியின் பெயர் அல்லது குறியீட்டைத் தேர்ந்தெடுக்கவும்."
          : "Please specify or select a governed college name or code to list its programmes.",
      };
    }
  }

  // 7. Unsupported factual domains -> INSUFFICIENT_EVIDENCE (never substitute cutoff data)
  // In M9 intent-first mode, allow purely general conceptual/advisory questions (no specific college,
  // no request for an exact institution figure) — including "what questions to ask the college office"
  // checklists and generic Aided-vs-SS comparisons — to reach practical counselling or grounded reasoning.
  if (UNSUPPORTED_FACT_RE.test(question)) {
    const isGeneralSchemeRuleAsk =
      !resolveCollegeForBranchList(question, context).meta &&
      !hasSpecificInstitutionReference(question, context) &&
      !EXACT_INSTITUTION_FIGURE_RE.test(question.replace(/\b(?:income\s+(?:limit|ceiling)|வருமான\s*வரம்பு)\b/gi, "")) &&
      (
        (/(?:7\.5|g\.?o\.?\s*221|go\s*221|aicte\s*tfw|tuition\s+fee\s+waiver|\btfw\b|first\s+graduate|முதல்\s*பட்டதாரி|self[\s-]*supporting|\(ss\)|செல்ஃப்\s*சப்போர்ட்டிங்)/i.test(question) &&
          /\b(?:free|covered|coverage|mess|hostel|development|tuition|concession|waiver|applicable|apply|differ|income|limit|eligible|eligibility)\b|மட்டுமா|விடுதி|உணவு|சலுகை|பொருந்துமா|வேறுபடுமா|வரம்பு|இலவச/i.test(question)) ||
        (options.activeTopic === "seven_point_five" && /\b(?:expenses?|covered|coverage|hostel|mess|tuition|fees?|concessions?|scholarships?)\b|செலவு|விடுதி|உணவு|கட்டணம்|சலுகை|உதவித்தொகை/i.test(question)) ||
        (/\b(?:tuition\s+fee\s+concessions?|fee\s+concessions?|scholarships?)\b|கட்டணச்?\s*சலுகை|உதவித்தொகை/i.test(question) &&
          /\b(?:difference|differ|compare|other\s+scholarships?|what\s+is\s+the\s+difference|how\s+do\s+they\s+differ)\b|வித்தியாசம்|வேறுபாடு|ஒப்பிட/i.test(question))
      );
    const isComparativeCostFollowUp =
      options.hasActiveComparisonContext === true &&
      !resolveCollegeForBranchList(question, context).meta &&
      /(?:which\s+(?:one|is)\s+(?:more\s+)?(?:affordable|cheaper)|fee\s+difference|total\s+expense|hostel\s+fee|(?:selavu|kattana|hostel|expense|fee|cost).{0,36}(?:difference|edhu|yaaruku|kammi|kurai|evlo|compare|cheaper|affordable)|(?:செலவு|கட்டண|விடுதி).{0,24}(?:வேறுபாடு|குறை|மலிவு|எது))/i.test(question);
    const isFeeChecklistAsk =
      /\b(?:what\s+questions?|enna\s+questions?|questions?\s+to\s+ask|checklist|4\s*years?|four\s*years?)\b|என்ன\s*கேள்வி|என்னென்ன\s*கேள்வி|கல்லூரி\s*அலுவலகத்தில்|கேட்க\s*வேண்டும்|kekkanum/i.test(question) &&
      /\b(?:fee|fees|hostel|mess|bus|transport|cost)\b|கட்டணம்|விடுதி|உணவு|பஸ்|செலவு/i.test(question);
    const isGenericAidedVsSsAsk =
      /(?:self[\s-]*supporting|\(ss\)|செல்ஃப்\s*சப்போர்ட்டிங்)/i.test(question) &&
      /\b(?:aided|regular|govt[- ]?aided|government[- ]aided)\b|உதவி\s*பெறும்|ரெகுலர்/i.test(question) &&
      !resolveCollegeForBranchList(question, context).meta;
    const isGeneralAdviceOnly =
      Boolean(request.m9Mode) &&
      !hasSpecificInstitutionReference(question, context) &&
      !EXACT_INSTITUTION_FIGURE_RE.test(question) &&
      CONCEPTUAL_ADVISORY_QUERY_RE.test(question);
    if (!isGeneralAdviceOnly && !isFeeChecklistAsk && !isGenericAidedVsSsAsk && !isGeneralSchemeRuleAsk && !isComparativeCostFollowUp) {
      return {
        route: "INSUFFICIENT_EVIDENCE",
        insufficientReason: "UNSUPPORTED_FACT_DOMAIN",
        canonicalAnswer: ta
          ? "தற்போதைய ஆளுகை செய்யப்பட்ட தகவலில் கட்டணம், விடுதி (Hostel), வேலைவாய்ப்பு (Placement) சதவீதம் அல்லது தற்போதைய காலியிட விவரங்கள் இல்லை; அதனால் ஊகித்துச் சொல்ல முடியாது. இவற்றை அந்தக் கல்லூரியின் அதிகாரப்பூர்வ இணையதளத்தில் சரிபார்க்கலாம்; இங்குள்ள பாடப்பிரிவு மற்றும் முந்தைய கலந்தாய்வுத் தகவலை நான் விளக்க முடியும்."
          : "The current governed information does not establish this (placement, fee, hostel, or current vacancy figures are not available here), so I cannot guess them. Please verify those directly through the official college or TNEA source — I can still help explain the governed branch and historical details shown here.",
      };
    }
  }

  // 8. Canonical general TNEA / cutoff / counselling terms (when no selected context)
  const hasSelectedContext = context.selected_evidence.length > 0;
  if (!hasSelectedContext && !request.intent) {
    if (/(what is tnea|tnea என்றால் என்ன|tnea பற்றி)/i.test(question)) {
      return { route: "CANONICAL_REVIEWED", canonicalTopic: "TNEA_DEFINITION", canonicalAnswer: getCanonicalAnswer("TNEA_DEFINITION", lang) };
    }
    if (/(what is cutoff|cutoff என்றால் என்ன|கட்-ஆஃப் கணக்கீடு|கட்-ஆஃப் என்றால்)/i.test(question)) {
      return { route: "CANONICAL_REVIEWED", canonicalTopic: "CUTOFF_MEANING", canonicalAnswer: getCanonicalAnswer("CUTOFF_MEANING", lang) };
    }
    if (
      /(upward movement|accept and upward|தற்காலிக ஒதுக்கீடு|கலந்தாய்வு விதி)/i.test(question) &&
      !/\b(?:report\s+to|college\s+or\s+(?:to\s+)?(?:a\s+)?tfc|tfc\s+or\s+college)\b/i.test(question)
    ) {
      return { route: "CANONICAL_REVIEWED", canonicalTopic: "COUNSELLING_TERMS", canonicalAnswer: getCanonicalAnswer("COUNSELLING_TERMS", lang) };
    }
    if (
      /(closing cutoff|provisional allotment)/i.test(question) &&
      !/\b(?:order|download|downloading|join|joining|report|reporting|responsibilit|after)\b|ஆணை|பதிவிறக்க|சேர/i.test(question)
    ) {
      return { route: "CANONICAL_REVIEWED", canonicalTopic: "HISTORICAL_DATA", canonicalAnswer: getCanonicalAnswer("HISTORICAL_DATA", lang) };
    }
  }

  // 9. Legitimate historical exploration -> DETERMINISTIC (or mock explanation if context selected)
  // In M9 mode, if the student already provided an explicit cutoff + community, let the M9
  // deterministic cutoff-handoff preview render governed observations directly instead of a stub.
  const hasExplicitCutoffAndCommunity =
    Boolean(request.m9Mode) &&
    /\b(?:1\d{2}|[789]\d)(?:\.\d{1,2})?\b/.test(question) &&
    /\b(?:OC|BC|BCM|MBC|SC|SCA|ST)\b/i.test(question);
  const isM9ComparisonWithHistory =
    Boolean(request.m9Mode) && /\b(?:compare|versus|vs\.?)\b|ஒப்பி/i.test(question);
  const hasUnresolvedNamedInstitution = Boolean(request.m9Mode) &&
    /\b(?:at|in|for)\s+(?!the\b|a\b|any\b)(?:[\p{L}\w.&'-]+\s+){0,4}(?:college|institute|university|campus)\b/iu.test(question) &&
    !resolveCollegeForBranchList(question, context).meta;
  if (
    HISTORICAL_EXPLORATION_RE.test(question) &&
    !hasSelectedContext &&
    !hasExplicitCutoffAndCommunity &&
    !isM9ComparisonWithHistory &&
    !hasUnresolvedNamedInstitution
  ) {
    return {
      route: "DETERMINISTIC",
      deterministicReason: "HISTORICAL_EXPLORATION",
      canonicalAnswer: ta
        ? "நீங்கள் தேடும் கட்-ஆஃப், துறை (எ.கா. ECE), ஆண்டு (2024–2026) மற்றும் பிரிவு வடிகட்டிகளை ஒப்பீட்டு அட்டவணையில் பயன்படுத்தி முந்தைய அதிகாரப்பூர்வ ஒதுக்கீட்டுப் பதிவுகளைப் பார்க்கலாம். இவை வரலாற்றுப் பதிவுகள் மட்டுமே; சேர்க்கை கணிப்பு அல்ல."
        : "Use the comparison table filters (cutoff, branch, year 2024–2026, community, round) to browse past provisional allotment observations. These are historical observations only, not admission predictions.",
    };
  }

  // 9b. Diploma / Lateral Entry scope boundary (separate from Class-12 TNEA)
  // Allow explicit cross-degree comparisons (e.g. "Diploma + Lateral Entry vs Direct B.E.") to reach
  // the structured degree-level comparison handler instead of a short scope stub.
  const isCrossDegreeDiplomaCompare =
    Boolean(request.m9Mode) &&
    /\b(?:compare|versus|vs\.?|difference|differ)\b|ஒப்பி|வித்தியாசம்|வேறுபாடு/i.test(question) &&
    /\b(?:b\.?\s*e\.?|b\.?\s*tech\.?|engineering|direct(?:ly)?\s+(?:through\s+)?tnea)\b|பொறியியல்|இன்ஜினியரிங்/i.test(question);
  const isTrackBDiplomaOrItiCompare =
    Boolean(request.m9Mode) &&
    !/\blateral\s+entry\b|லேட்டரல்\s*என்ட்ரி|\bthrough\s+tnea\b|\bin\s+tnea\b/i.test(question) &&
    (/\b(?:\biti\b|skilltraining|tnpoly|b\.?\s*sc\.?|arts)\b|தொழிற்பயிற்சி|திறன்\s*பயிற்சி/i.test(question) ||
      /\b(?:compare|versus|vs\.?|start\s+dates?|fees?|admission)\b/i.test(question));
  if (/\b(?:diploma|lateral\s+entry)\b|டிப்ளமோ|லேட்டரல்\s*என்ட்ரி/i.test(question) && !isCrossDegreeDiplomaCompare && !isTrackBDiplomaOrItiCompare) {
    return {
      route: "DETERMINISTIC",
      canonicalAnswer: ta
        ? "முக்கிய வேறுபாடு: வழக்கமான TNEA கலந்தாய்வு 12-ஆம் வகுப்பு (HSC / சமமான கல்வி) முடித்து முதல் ஆண்டு B.E./B.Tech சேருவதற்கானதாகும். டிப்ளமோ அல்லது B.Sc. முடித்து நேரடியாக இரண்டாம் ஆண்டில் (Lateral Entry) சேரும் மாணவர்களுக்கான கலந்தாய்வு தமிழ்நாடு DOTE வழியாகத் தனியாக நடைபெறும்; அதிகாரப்பூர்வ அறிவிப்புகள் மற்றும் விண்ணப்ப விவரங்களை tndte.gov.in மற்றும் tneaonline.org தளங்களில் சரிபார்க்கவும்."
        : "Scope distinction: regular TNEA counselling is for Class 12 (HSC or equivalent) entry into Year 1 B.E./B.Tech. Direct Year 2 Lateral Entry for Diploma/B.Sc. holders runs as a separate Tamil Nadu DOTE admission process; verify official schedules and notices on tndte.gov.in and tneaonline.org.",
    };
  }

  // 10. Zero-context guard for shortlist/college comparison & empty selection
  // Allow general academic branch-vs-branch questions (e.g. "ECE vs EEE") even with 1 item selected.
  const isAcademicBranchComparison =
    /\b(ece|eee|cse|mech|civil|it)\b.*(vs|வித்தியாசம்)/i.test(question);
  const isHowToCompareConcept =
    Boolean(request.m9Mode) &&
    context.selected_evidence.length === 0 &&
    /\bhow\s+(?:do|can|should)\s+i\s+compare\b|எப்படி\s*ஒப்பி/i.test(question);
  const isCompareRequest =
    !isAcademicBranchComparison &&
    !isHowToCompareConcept &&
    (request.intent === "COMPARE_SELECTED_OPTIONS" ||
      /\bcompare\b.*(selected|options|colleges)|ஒப்பிடு/i.test(question));
  if (isCompareRequest && context.selected_evidence.length < 2) {
    return {
      route: "INSUFFICIENT_EVIDENCE",
      insufficientReason: "COMPARISON_NEEDS_TWO_OPTIONS",
      canonicalAnswer: ta
        ? "ஒப்பிடுவதற்கு முதலில் இரண்டு கல்லூரி/பாடப்பிரிவு விருப்பங்களைத் தேர்ந்தெடுக்கவும்."
        : "Select two options first to compare.",
    };
  }

  // Context state with no selected items -> NO_CONTEXT / INSUFFICIENT_EVIDENCE
  if (!hasSelectedContext && !question.trim()) {
    return {
      route: "INSUFFICIENT_EVIDENCE",
      insufficientReason: "NO_SELECTED_CONTEXT",
      canonicalAnswer: ta
        ? "விளக்கம் பெற ஒரு கல்லூரி, பாடப்பிரிவு அல்லது உங்கள் விருப்பப் பட்டியலைத் தேர்ந்தெடுக்கவும்."
        : "Please select a college, branch, or shortlist item to explain.",
    };
  }

  return { route: "AI_EXPLANATION_MOCK" };
}
