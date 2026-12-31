import { getApprovedCollegeFields } from "../m4/approved-college-fields.ts";
import { lookupEvidenceRecord } from "./evidence-registry.ts";
import { APPROVED_BRANCH_COPY, isReleasedBranchCopy } from "../m4/branch-copy.ts";
import { formatBranchCareerSummary, getBranchCareerProfile } from "../m4/branch-career-enrichment.ts";
import { COHORT_300_METADATA } from "../m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS, HistoricalRepository } from "../m5/historical-data.ts";
import { getGovernedInstitutionalProfile, getSourceGapNotes } from "../m5/institutional-profiles-wave1.ts";
import { isClaimActiveForDisplay, isClaimExpired } from "../m5/institutional-validation.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import type { AllotmentRound, CommunityCategory, QuotaStream } from "../m5/types.ts";
import { MAX_REQUESTED_PROGRAMMES, type ComparisonContextScope } from "./adaptive-orchestration.ts";
import {
  describeProgrammeVariant,
  extractExplicitVariantProgrammeCodes,
  extractRequestedRounds,
  extractRequestedYears,
  findOfferingsForDiscipline,
  formatGovernedHistoricalReply,
  formatProgrammeVariantTag,
  formatRoundTag,
  normalizeBaseProgrammeName,
  resolveProgrammeVariantForCollege,
  retrieveGovernedHistoricalRecords,
} from "./governed-admission-retrieval.ts";
import {
  buildM9CollegeClarification,
  detectM9EducationalBranchCodes,
  detectM9ExplicitCollegeCodes,
  detectM9ExplicitProgrammeCodes,
  detectM9NamedCollegeCodes,
  detectM9Stage3Handoff,
  formatM9BranchLabel,
  hasAmbiguousM9CollegeMention,
} from "./m9-handoff.ts";
import { getOfficialKnowledgeText } from "./official-tnea-knowledge.ts";
import { toNormalizedMentorText } from "./tamil-language-aliases.ts";
import type {
  MentorComparisonContext,
  MentorComparisonOptionState,
  MentorEvidenceStatus,
  MentorSiteAction,
  MentorStructuredPresentation,
} from "./types.ts";

export type ComparisonCapabilityKind =
  | "C01_SAME_BRANCH"
  | "C02_DIFFERENT_BRANCHES"
  | "C03_CROSS_COLLEGE_BRANCH"
  | "C04_REGULAR_AIDED_SS"
  | "C05_HISTORICAL";

export interface CollegeBranchComparisonResult {
  readonly handled: boolean;
  readonly kind?: ComparisonCapabilityKind;
  readonly reply: string;
  readonly presentation?: MentorStructuredPresentation;
  readonly clarificationRequired?: boolean;
  readonly updatedContext?: MentorComparisonContext | null;
  readonly actions?: readonly MentorSiteAction[];
  readonly evidenceCategories?: readonly ("VERIFIED" | "GENERAL_GUIDANCE" | "UNKNOWN")[];
}

/** Return true when an active comparison is being modified but its target scope is not explicit. */
export function requiresAdaptiveComparisonScope(
  question: string,
  priorContext?: MentorComparisonContext,
): boolean {
  if (!priorContext || priorContext.options.length < 2) return false;
  const q = toNormalizedMentorText(question);
  const priorBranches = new Set(priorContext.options.flatMap((option) => option.branchCode ? [option.branchCode.toUpperCase()] : []));
  const requestedBranches = detectExtraBranchCodes(q);
  const newBranches = requestedBranches.filter((code) => !priorBranches.has(code));
  const priorColleges = new Set(priorContext.options.flatMap((option) => option.collegeCode ? [option.collegeCode] : []));
  const requestedColleges = detectM9ExplicitCollegeCodes(q);
  const changesEntity = requestedBranches.length > 0 || requestedColleges.some((code) => !priorColleges.has(code));
  if (!changesEntity) return false;
  const selectsOption = /\b(?:first|1st|option\s*a|second|2nd|option\s*b|latter|former)\b|முதல்\s*(?:விருப்பம்|கல்லூரி)|இரண்டாம்\s*(?:விருப்பம்|கல்லூரி)/i.test(q) ||
    requestedColleges.some((code) => priorColleges.has(code));
  const explicitlyTargetsAll = /\b(?:both|all|each|every)\b.{0,48}\b(?:options?|colleges?|branches?|choices?)\b|\b(?:options?|colleges?|branches?|choices?)\b.{0,48}\b(?:both|all|each|every)\b|\b(?:same|apply)\b.{0,24}\b(?:both|each|all)\b|\bsame\s+two\s+(?:options?|colleges?|branches?|choices?)\b|இரண்டிலும்|அதே\s*இரண்டு\s*(?:கல்லூரி|விருப்பம்)|இரண்டு\s*(?:கல்லூரி|விருப்பம்).{0,32}(?:இரண்டிலும்|மாற்று|ஒரே)|rendu\s+(?:college|option)s?\s*(?:kum|க்கும்)|both\s+of\s+them/i.test(q);
  return newBranches.length > 0 && !selectsOption && !explicitlyTargetsAll;
}

const RELEASED_BRANCH_MAP = new Map(
  APPROVED_BRANCH_COPY.filter(isReleasedBranchCopy).map((entry) => [entry.id.toUpperCase(), entry])
);

const COMPARISON_INTENT_RE =
  /\b(?:compare|comparison|versus|vs\.?|difference|differ|diff|better|best|rank|ranking|which\s+(?:one|is|should)|pick\s+between|choose\s+between|between|instead\s+of|swap|replace|suit(?:s|ed)?|right\s+for|badhila|maathi|mathi|edhu\s+(?:best|better|nalladhu))\b|ஒப்பி[டடு]|ஒப்பீடு|வித்தியாசம்|வேறுபாடு|இரண்டையும்|இரண்டில்|இரண்டும்\s*ஒரே|எது\s*(?:சிறந்தது|நல்லது|பொருத்தம்|எதற்கு\s*பொருந்த)|பொருந்தும|பதிலாக|மாற்றி|பதில்|எடுக்கலாமா|தேர்ந்தெடுக்கலாம?/i;

export function hasComparisonIntent(question: string): boolean {
  const norm = toNormalizedMentorText(question);
  return COMPARISON_INTENT_RE.test(norm) || /\bkum\b.*\bkum\b/i.test(norm);
}

const NON_ENGINEERING_DEGREE_RE =
  /\b(?:b\.?\s*sc\.?|m\.?\s*sc\.?|b\.?\s*com\.?|b\.?\s*b\.?\s*a\.?|b\.?\s*c\.?\s*a\.?|b\.?\s*a\.?\s+(?:english|economics|history|tamil)|b\.?\s*pharm\.?|m\.?\s*b\.?\s*b\.?\s*s\.?|b\.?\s*d\.?\s*s\.?|ll\.?\s*b\.?|allied\s+health|polytechnic|diploma)\b|பி\.?\s*எஸ்சி|பி\.?\s*காம்|பி\.?\s*சி\.?\s*ஏ|பிபிஏ|டிப்ளமோ|பாலிடெக்னிக்|அலைட்\s*ஹெல்த்/i;

const ENGINEERING_DEGREE_RE =
  /\b(?:b\.?\s*e\.?|b\.?\s*tech\.?|engineering|cse|ece|eee|mech(?:anical)?|civil|ai\s*&?\s*ds)\b|பொறியியல்|இன்ஜினியரிங்|பி\.?\s*இ|பி\.?\s*டெக்/i;

function isCrossDegreeLevelComparison(text: string): boolean {
  return NON_ENGINEERING_DEGREE_RE.test(text) && ENGINEERING_DEGREE_RE.test(text);
}

function findReleasedBranchProfile(code: string, repository: HistoricalRepository = HISTORICAL_OBSERVATIONS) {
  const upper = code.toUpperCase();
  const direct = RELEASED_BRANCH_MAP.get(upper);
  if (direct) return direct;
  const off = repository.getAllGovernedOfferings().find((o) => o.programmeCode.toUpperCase() === upper);
  if (!off) return undefined;
  const targetBase = normalizeBaseProgrammeName(off.programmeName);
  const equiv = repository
    .getAllGovernedOfferings()
    .find(
      (o) =>
        normalizeBaseProgrammeName(o.programmeName) === targetBase &&
        RELEASED_BRANCH_MAP.has(o.programmeCode.toUpperCase())
    );
  return equiv ? RELEASED_BRANCH_MAP.get(equiv.programmeCode.toUpperCase()) : undefined;
}

function buildCrossDegreeComparisonReply(q: string, lang: SupportedLanguage): string {
  const ta = lang === "ta";
  const isBscCs = /\bb\.?\s*sc\.?\s*(?:cs|computer)/i.test(q) || /பி\.?\s*எஸ்சி.*(?:கணினி|cs)/i.test(q);
  const isDiploma = /\b(?:diploma|polytechnic)\b|டிப்ளமோ|பாலிடெக்னிக்/i.test(q);
  if (isDiploma) {
    return ta
      ? "1. ஒப்பிடப்படும் பட்ட நிலைகள்: பாலிடெக்னிக் டிப்ளமோ (Diploma) vs B.E. / B.Tech. பொறியியல் பட்டம் (இவை வெவ்வேறு கல்வி நிலைகள் — ஒரே TNEA படிப்பு அல்ல).\n\n2. முக்கிய வேறுபாடுகள்:\n• கால அளவு: டிப்ளமோ பொதுவாக 3 ஆண்டுகள் (10-ஆம் வகுப்பிற்குப் பிறகு) அல்லது 2 ஆண்டுகள் (12-ஆம் வகுப்பிற்குப் பிறகு — Lateral); B.E./B.Tech. 4 ஆண்டுகள் (12-ஆம் வகுப்பிற்குப் பிறகு TNEA வழியாக).\n• கற்றல் முறை: டிப்ளமோ அதிகம் நடைமுறை மற்றும் தொழில்நுட்பப் பயிற்சி சார்ந்தது; B.E./B.Tech. கணிதம், அறிவியல் கோட்பாடு, வடிவமைப்பு மற்றும் ஆராய்ச்சி ஆழம் கொண்டது.\n• அடுத்த வழி: டிப்ளமோ முடித்த பிறகு நேரடியாக 2-ஆம் ஆண்டு B.E./B.Tech. (Lateral Entry — தமிழ்நாடு DoTE, tndte.gov.in) அல்லது தொழில்நுட்பப் பணிகளுக்குச் செல்லலாம்.\n\n3. சேர்க்கை நடைமுறை: B.E./B.Tech. முதல் ஆண்டு மட்டும் TNEA (tneaonline.org) வழியாக நடைபெறும்; டிப்ளமோ/Lateral Entry சேர்க்கை விவரங்களை tndte.gov.in-ல் சரிபார்க்கவும்."
      : "1. Degree levels compared: Polytechnic Diploma vs. B.E./B.Tech. Engineering (these are distinct qualification levels, NOT two TNEA B.E. branches).\n\n2. Key differences:\n• Duration: Diploma is typically 3 years after Class 10 (or shorter after Class 12); B.E./B.Tech. is 4 years after Class 12.\n• Focus: Diploma leans heavily toward hands-on technical operations; B.E./B.Tech. adds deeper maths, theory, systems design, and research foundations.\n• Progression: Diploma holders can later enter Year 2 of B.E./B.Tech. via Lateral Entry (separate DoTE process on tndte.gov.in) or pursue technician/industry roles.\n\n3. Admission channels: Only Year 1 B.E./B.Tech. uses TNEA (tneaonline.org); verify Diploma and Lateral Entry rules separately on tndte.gov.in.";
  }
  const leftLabel = isBscCs ? "B.Sc. Computer Science" : (ta ? "பொறியியல் அல்லாத இளங்கலைப் பட்டம் (எ.கா. B.Sc. / B.Com. / Allied Health)" : "Non-engineering undergraduate degree (e.g., B.Sc. / B.Com. / Allied Health)");
  const rightLabel = isBscCs ? "B.E. / B.Tech. CSE" : "B.E. / B.Tech. Engineering";
  return ta
    ? `1. ஒப்பிடப்படும் பட்ட நிலைகள்: ${leftLabel} vs ${rightLabel}\nமுக்கியம்: இவை முற்றிலும் வெவ்வேறு பட்ட நிலைகள் — ஒரே TNEA பொறியியல் பிரிவுகள் அல்ல.\n\n2. முக்கிய வேறுபாடுகள்:\n• கால அளவு: ${leftLabel} பொதுவாக 3 ஆண்டுகள் (பல்கலைக்கழக விதிகளைப் பொறுத்தது); ${rightLabel} 4 ஆண்டுகள்.\n• கற்றல் நோக்கம்: B.Sc. CS கணினி அறிவியல் கோட்பாடு, நிரலாக்கம் மற்றும் மென்பொருள் அடிப்படைகளில் கவனம் செலுத்தும் (குறைவான பொறியியல்/இயற்பியல் பொதுப் பாடங்கள்); B.E. CSE கணிதம், பொறியியல் அடிப்படைகள், வன்பொருள்–மென்பொருள் அமைப்புகள் மற்றும் வடிவமைப்பு ஆழத்துடன் கூடிய 4-ஆண்டு தொழில்முறைப் பட்டம்.\n• கட்டணம் & சேர்க்கை: B.E./B.Tech. சேர்க்கை TNEA (tneaonline.org) வழியாக நடைபெறும். B.Sc. சேர்க்கை TNEA வரம்பிற்கு வெளியே உள்ளது — அந்தந்த பல்கலைக்கழகம்/கல்லூரியின் தனி விண்ணப்ப நடைமுறை மற்றும் கட்டணத்தைச் சரிபார்க்கவும்.\n• மேற்படிப்பு & பணி: B.Sc. முடித்தவர்கள் M.Sc. / MCA அல்லது மென்பொருள் பணிகளுக்குச் செல்லலாம்; B.E. முடித்தவர்கள் M.E./M.Tech. (GATE), M.S., MBA அல்லது பொறியியல்/மென்பொருள் பணிகளை ஆராயலாம்.\n\n3. அடுத்த நடைமுறைப் படிகள்: இரு பட்டங்களின் அதிகாரப்பூர்வப் பாடத்திட்டம், 3 vs 4 ஆண்டு மொத்தச் செலவு மற்றும் உங்கள் நீண்டகால இலக்கைப் பெற்றோருடன் ஒப்பிட்டுத் தேர்வு செய்யுங்கள்.`
    : `1. Degree levels compared: ${leftLabel} vs. ${rightLabel}\nImportant: These are two different degree levels — NOT two B.E. branches inside TNEA.\n\n2. Key differences:\n• Duration: ${leftLabel} is typically 3 years (verify per university norms); ${rightLabel} is 4 years.\n• Learning focus: B.Sc. Computer Science concentrates on computing fundamentals, programming, and software concepts with lighter general engineering coursework; B.E. CSE adds broader engineering/maths foundations, hardware–software systems depth, and 4-year professional engineering accreditation structures.\n• Admission & fees: Year 1 B.E./B.Tech. runs through TNEA (tneaonline.org). B.Sc. admissions and fees are outside TNEA scope — check each university or arts-and-science college portal directly.\n• Career & higher study: B.Sc. graduates commonly explore software roles, MCA, or M.Sc.; B.E. graduates can explore engineering/software roles, M.E./M.Tech. (GATE), M.S., or MBA.\n\n3. Practical next steps: Compare actual syllabi, total 3-year vs. 4-year out-of-pocket costs, and your own comfort with engineering theory before deciding. (Neither option guarantees a job or salary.)`;
}

/**
 * Shared guard determining whether a query is a concrete structured comparison
 * candidate involving canonical governed entities (colleges, codes, institution
 * types, dual variants, or explicit branches) rather than an abstract M10
 * trade-off question or cross-degree comparison.
 */
export function isStructuredComparisonCandidate(
  question: string,
  repository: HistoricalRepository = HISTORICAL_OBSERVATIONS
): boolean {
  const norm = toNormalizedMentorText(question);
  if (!hasComparisonIntent(norm)) return false;
  if (isCrossDegreeLevelComparison(norm)) return false;
  const collegeCodes = detectM9ExplicitCollegeCodes(norm);
  const branchCount = new Set([
    ...detectExtraBranchCodes(norm, collegeCodes, repository),
    ...detectM9ExplicitProgrammeCodes(norm),
  ]).size;
  const hasSystemPair =
    /\b(?:govt\.?|government)\b.*\b(?:private|self[- ]?financing|sfc)\b|அரசு.*(?:தனியார்|சுயநிதி)/i.test(norm);
  if (hasSystemPair) return true;
  if (collegeCodes.length >= 2 && (branchCount >= 1 || HISTORICAL_INTENT_RE.test(norm) || SS_VARIANT_RE.test(norm))) {
    return true;
  }
  if (collegeCodes.length >= 1 && (SS_VARIANT_RE.test(norm) || branchCount >= 2)) {
    return true;
  }
  return false;
}

const HISTORICAL_INTENT_RE =
  /\b(?:cut[- ]?off|historical|allotment|round\s*[123]|all\s+rounds?|every\s+round|r[123]|2024|2025|2026|2027|7\.5%?)\b|கட்-?ஆஃப்|வரலாற்று|ஒதுக்கீட்|சுற்று|எல்லா\s*சுற்று/i;

const COMPARISON_DIMENSION_UPDATE_RE =
  /(?:7\.5\s*%?|government[- ]school\s+quota|govt\.?\s*school\s+quota|general\s+academic|open\s+competition|\b(?:all\s+rounds?|every\s+round|all\s+years?|quota|oc|bc|bcm|mbc|sc|sca|st)\b|அரசுப்?\s*பள்ளி\s*ஒதுக்கீடு|பொதுக்?\s*கல்வி|எல்லா\s*சுற்று)/i;

const SS_VARIANT_RE = /(?:self[\s-]*supporting|\(ss\)|\bCM\b|\bEM\b|\bIM\b|செல்ஃப்\s*சப்போர்ட்டிங்)/i;

const STUDENT_PREFERENCE_RE =
  /\b(?:interest|interested|like|enjoy|passion|maths?|physics|coding|budget|afford|fee|fees|cost|commute|bus|travel|hostel|near|home|career|higher\s*stud|gate|m\.?tech|hands[- ]?on|practical)\b|ஆர்வம்|பிடிக்கும்|செலவு|கட்டண|பயணம்|வீடு|வேலை|மேற்படிப்பு/i;

const NON_COMPARISON_TOPIC_RESET_RE =
  /\b(?:nativity|first\s+graduate|pudhumai\s+penn|tamil\s+pudhalvan|upward\s+movement|tfc|required\s+documents?|improvement\s+exam|normalization)\b|இருப்பிடச்\s*சான்றிதழ்|முதல்\s*பட்டதாரி|புதுமைப்\s*பெண்|தமிழ்\s*புதல்வன்|மேல்நோக்கிய\s*நகர்வு/i;

function formatInstitutionType(type: string, lang: SupportedLanguage): string {
  const upper = type.toUpperCase();
  if (lang === "ta") {
    const map: Record<string, string> = {
      GOVERNMENT: "அரசுப் பொறியியல் கல்லூரி (Government)",
      UNIVERSITY: "பல்கலைக்கழக வளாகம் (University Campus)",
      CONSTITUENT: "பல்கலைக்கழக உறுப்புக் கல்லூரி (Constituent)",
      AIDED: "அரசு உதவி பெறும் கல்லூரி (Government-Aided)",
      SFC: "சுயநிதி கல்லூரி (Self-Financing / Private)",
    };
    return map[upper] ?? upper;
  }
  const map: Record<string, string> = {
    GOVERNMENT: "Government",
    UNIVERSITY: "University Campus",
    CONSTITUENT: "University Constituent",
    AIDED: "Government-Aided",
    SFC: "Self-Financing (Private)",
  };
  return map[upper] ?? upper;
}

function detectInstitutionTypeMention(text: string): MentorComparisonOptionState["institutionType"] | undefined {
  if (/\b(?:govt\.?\s*)?aided\b|அரசு\s*உதவி/i.test(text)) return "AIDED";
  if (/\b(?:private|self[- ]?financing|sfc)\b|தனியார்|சுயநிதி/i.test(text)) return "SFC";
  if (/\b(?:university\s+campus|constituent)\b|பல்கலைக்கழக/i.test(text)) return "UNIVERSITY";
  if (/\b(?:govt\.?|government)\s*(?:college|engineering)?\b|அரசுப்?\s*கல்லூரி/i.test(text)) return "GOVERNMENT";
  return undefined;
}

const COMMON_ENGLISH_2LETTER_WORDS = new Set([
  "AM", "AN", "AS", "AT", "BE", "BY", "DO", "GO", "HE", "IF", "IN", "IS", "IT",
  "ME", "MY", "NO", "OF", "ON", "OR", "SO", "TO", "UP", "US", "WE", "VS", "OR",
]);

function detectExtraBranchCodes(
  text: string,
  collegeCodes: readonly string[] = [],
  repository: HistoricalRepository = HISTORICAL_OBSERVATIONS
): string[] {
  const cleanedText = toNormalizedMentorText(text)
    .replace(/\b(?:maths?|physics|chem(?:istry)?|bio(?:logy)?|commerce)\s*[-–/&]\s*CS\b|\bCS\s+(?:group|stream)\b/gi, " ")
    .replace(/\bIT\s+(?:software|job|jobs|sector|industry|company|companies|field|career|firm|service|roles?)\b|IT-?\s*la\s+job/gi, " ");
  const found = new Set(detectM9EducationalBranchCodes(cleanedText));
  const norm = cleanedText;
  if (/\bproduction(?:\s+engineering)?\b|ப்ரொடக்ஷன்|உற்பத்திப்?\s*பொறியியல்/i.test(norm)) found.add("PR");
  if (/\b(?:biotech|biotechnology)\b|பயோடெக்|உயிரித்\s*தொழில்நுட்ப/i.test(norm)) found.add("BT");
  if (/\bbiomedical\b|பயோமெடிக்கல்|உயிர்மருத்துவ/i.test(norm)) found.add("BM");
  if (/\bautomobile\b|ஆட்டோமொபைல்|வாகனப்?\s*பொறியியல்/i.test(norm)) found.add("AU");

  // Data-driven lookup: recognize any exact uppercase 2-letter TNEA programme code
  // governed for the referenced college(s) without maintaining a hardcoded branch list.
  if (collegeCodes.length > 0) {
    const collegeSet = new Set(collegeCodes);
    const offeredCodes = new Set<string>();
    for (const off of repository.getAllGovernedOfferings()) {
      if (collegeSet.has(off.collegeCode)) offeredCodes.add(off.programmeCode.toUpperCase());
    }
    const tokenRe = /(?:^|[^\p{L}\p{N}])([A-Z]{2})(?=$|[^\p{L}\p{N}]|[\u0B80-\u0BFF])/gu;
    let m: RegExpExecArray | null;
    while ((m = tokenRe.exec(norm)) !== null) {
      const code = m[1]!;
      if (offeredCodes.has(code) && !COMMON_ENGLISH_2LETTER_WORDS.has(code)) {
        found.add(code);
      } else if (offeredCodes.has(code) && (code === "IT" || code === "ME" || code === "AM") && m[0].includes(code)) {
        // Uppercase exact TNEA codes ("IT", "ME", "AM") match; lowercase English words never match [A-Z]{2}.
        found.add(code);
      }
    }
  }
  return [...found];
}

function extractBranchSummary(
  code: string,
  lang: SupportedLanguage,
  collegeCode?: string,
  repository: HistoricalRepository = HISTORICAL_OBSERVATIONS
): string {
  const upper = code.toUpperCase();
  const profile = findReleasedBranchProfile(upper, repository);
  if (profile) {
    const raw = lang === "ta" ? profile.copy.ta : profile.copy.en;
    const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
    const body = lines.slice(1, 3).join(" ").trim() || lines[0] || "";
    if (body.length <= 240) return body;
    const cut = body.slice(0, 237);
    const sentenceEnd = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "), cut.lastIndexOf("。"));
    return sentenceEnd >= 90 ? cut.slice(0, sentenceEnd + (cut[sentenceEnd] === "。" ? 1 : 1)).trim() : `${cut.trim()}...`;
  }
  const careerProfile = getBranchCareerProfile(upper, collegeCode);
  if (careerProfile) {
    const summary = formatBranchCareerSummary(careerProfile, lang);
    return summary.length > 360 ? `${summary.slice(0, 357).trim()}...` : summary;
  }
  return lang === "ta"
    ? `${formatM9BranchLabel(code, "ta")} — இந்தப் பாடப்பிரிவிற்கான சரிபார்க்கப்பட்ட கல்வி விளக்கக் குறிப்பு இன்னும் வெளியிடப்படவில்லை; அதிகாரப்பூர்வ அண்ணா பல்கலைக்கழகம் / கல்லூரி பாடத்திட்டத்தைச் சரிபார்க்கவும்.`
    : `${formatM9BranchLabel(code, "en")} — an approved educational profile for this branch is not yet available; verify detailed subjects and labs in the official Anna University / institution syllabus.`;
}

export interface InstitutionalEvidenceAssessment {
  readonly summaryLine: string | null;
  readonly state: "COMPLETE" | "PARTIAL" | "MISSING" | "CONFLICTED" | "EXPIRED";
  readonly missingItems: readonly string[];
  readonly expiredItems: readonly string[];
  readonly conflictedItems: readonly string[];
}

function formatInrCompact(amount: number): string {
  if (amount >= 100000) {
    const lakhs = amount / 100000;
    return `₹${Number.isInteger(lakhs) ? lakhs : lakhs.toFixed(2).replace(/0$/, "")}L`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function assessInstitutionalEvidence(
  collegeCode: string,
  language: SupportedLanguage,
  asOfIsoDate = "2026-12-23"
): InstitutionalEvidenceAssessment {
  const prof = getGovernedInstitutionalProfile(collegeCode);
  const ta = language === "ta";
  if (!prof) {
    return {
      summaryLine: null,
      state: "MISSING",
      missingItems: [ta ? "அனைத்து நிறுவன விவரங்களும்" : "all institutional evidence dimensions"],
      expiredItems: [],
      conflictedItems: [],
    };
  }

  const parts: string[] = [];
  const missingItems: string[] = [];
  const expiredItems: string[] = [];
  const conflictedItems: string[] = [];

  if (prof.autonomyValidity) {
    if (prof.autonomyValidity.verificationStatus === "CONFLICT_HELD") {
      conflictedItems.push(ta ? "தன்னாட்சி நிலை" : "autonomy status");
    } else if (isClaimActiveForDisplay(prof.autonomyValidity, asOfIsoDate) && prof.autonomyValidity.value?.isAutonomous !== null) {
      parts.push(
        prof.autonomyValidity.value?.isAutonomous
          ? ta ? "தன்னாட்சி (TNEA 2026 அரசுக் கையேடு)" : "Autonomous (govt-verified TNEA 2026)"
          : ta ? "தன்னாட்சி அல்லாதது (TNEA 2026 அரசுக் கையேடு)" : "Non-Autonomous (govt-verified TNEA 2026)"
      );
    }
  }

  if (prof.establishedYear && isClaimActiveForDisplay(prof.establishedYear, asOfIsoDate)) {
    parts.push(ta ? `நிறுவனம்: ${prof.establishedYear.value} (நிறுவனத் தகவல்)` : `Est. ${prof.establishedYear.value} (institution-reported)`);
  }

  const activeAcc = prof.accreditation.filter((c) => isClaimActiveForDisplay(c, asOfIsoDate));
  const expiredAcc = prof.accreditation.filter(
    (c) => c.verificationStatus === "EXPIRED_NEEDS_REFRESH" || isClaimExpired(c, asOfIsoDate)
  );
  const conflictedAcc = prof.accreditation.filter((c) => c.verificationStatus === "CONFLICT_HELD");
  if (conflictedAcc.length > 0) {
    conflictedItems.push(ta ? "அங்கீகார நிலை" : "accreditation status");
  }
  if (expiredAcc.length > 0) {
    const expCodes = expiredAcc.map((c) => c.value?.programmeCode ?? c.value?.body ?? "NBA").join("/");
    expiredItems.push(ta ? `NBA காலாவதி/புதுப்பிப்பு சரிபார்க்கவும் (${expCodes})` : `NBA validity expired/renewal check needed (${expCodes})`);
  }
  const naac = activeAcc.find((c) => c.value?.body === "NAAC");
  if (naac?.value) {
    parts.push(`NAAC ${naac.value.gradeOrStatus}${naac.value.cycleOrTier ? ` (${naac.value.cycleOrTier})` : ""}`);
  }
  const nbaProgs = activeAcc.filter((c) => c.value?.body === "NBA" && c.value.programmeCode).map((c) => c.value!.programmeCode!);
  if (nbaProgs.length > 0) {
    parts.push(`NBA (${ta ? "செயலில்" : "active"}): ${nbaProgs.join("/")}`);
  }

  // Verified NIRF placement cohort (latest active UG 4-yr)
  const activePlacements = prof.placementCohorts
    .filter((c) => isClaimActiveForDisplay(c, asOfIsoDate) && c.value)
    .sort((a, b) => (b.value!.reportingYear > a.value!.reportingYear ? 1 : -1));
  const conflictedPlacements = prof.placementCohorts.filter((c) => c.verificationStatus === "CONFLICT_HELD");
  if (conflictedPlacements.length > 0) {
    conflictedItems.push(ta ? "வேலைவாய்ப்புத் தரவு (முரண்பாடு)" : "placement cohort (conflicting official data)");
  }
  if (activePlacements.length > 0) {
    const latest = activePlacements[0]!.value!;
    const medianStr = latest.medianSalaryInrPerYear !== null ? formatInrCompact(latest.medianSalaryInrPerYear) : (ta ? "இல்லை" : "N/A");
    const isAuCombined = ["1", "2", "3", "4"].includes(collegeCode);
    const scopeNote = isAuCombined
      ? ta ? "AU 4-வளாகக் கூட்டுத் தரவு — தனி வளாகத் தரவு அல்ல" : "AU university-wide combined (CEG/ACT/SAP/MIT) — NOT campus-isolated"
      : ta ? "கல்லூரி-அளவில்" : "institution-wide";
    parts.push(
      ta
        ? `NIRF UG-4yr ${latest.reportingYear} (${scopeNote}, சுய-சமர்ப்பிப்பு): ${latest.placedStudentCount}/${latest.graduatingStudentCount} பணியில், நடுநிலைச் சம்பளம் ${medianStr}/ஆண்டு${latest.higherStudyCount !== null ? `, மேற்படிப்பு ${latest.higherStudyCount}` : ""}`
        : `NIRF UG-4yr ${latest.reportingYear} (${scopeNote}, self-submitted): ${latest.placedStudentCount}/${latest.graduatingStudentCount} placed, median ${medianStr}/yr${latest.higherStudyCount !== null ? `, higher studies ${latest.higherStudyCount}` : ""}`
    );
  } else if (conflictedPlacements.length === 0) {
    missingItems.push(ta ? "NIRF வேலைவாய்ப்பு எண்கள்" : "primary NIRF placement cohorts");
  }

  // Verified annual fees
  const activeFees = prof.feeStructures.filter((c) => isClaimActiveForDisplay(c, asOfIsoDate) && c.value);
  const expiredFees = prof.feeStructures.filter(
    (c) => c.verificationStatus === "EXPIRED_NEEDS_REFRESH" || isClaimExpired(c, asOfIsoDate)
  );
  const conflictedFees = prof.feeStructures.filter((c) => c.verificationStatus === "CONFLICT_HELD");
  if (conflictedFees.length > 0) {
    conflictedItems.push(ta ? "கட்டணத் தரவு (முரண்பாடு)" : "fee circular (conflicting figures)");
  }
  if (expiredFees.length > 0 && activeFees.length === 0) {
    expiredItems.push(
      ta
        ? `பழைய கட்டணச் சுற்றறிக்கை காலாவதியானது (${expiredFees.map((f) => f.value?.academicYear ?? "old").join("/")})`
        : `historical fee circular expired/needs refresh (${expiredFees.map((f) => f.value?.academicYear ?? "old").join("/")})`
    );
  }
  if (activeFees.length > 0) {
    const feeParts = activeFees.map((f) => {
      const v = f.value!;
      const label =
        v.programmeCode === "AE"
          ? "Reg-AE"
          : v.programmeCode === "ALL_UG_HOSTEL"
            ? (ta ? "விடுதி" : "Hostel")
            : v.fundingVariant === "SELF_SUPPORTING"
              ? "SS"
              : "Regular/Govt";
      if (v.tuitionInr === null && v.hostelFeeInr !== null) {
        return `${label} ${formatInrCompact(v.hostelFeeInr)}${v.messExpenseInr ? `+${formatInrCompact(v.messExpenseInr)} mess` : ""}/yr (${v.academicYear})`;
      }
      const tui = v.tuitionInr !== null ? formatInrCompact(v.tuitionInr) : "N/A";
      const addl = v.additionalInstitutionalFeesInr !== null ? `+${formatInrCompact(v.additionalInstitutionalFeesInr)}` : "";
      return `${label} ${tui}${addl}/yr (${v.academicYear})`;
    });
    parts.push(ta ? `கட்டணம்: ${feeParts.join(" | ")}` : `Fees: ${feeParts.join(" | ")}`);
  } else if (conflictedFees.length === 0 && expiredFees.length === 0) {
    missingItems.push(ta ? "கட்டணச் சுற்றறிக்கை" : "verified fee circular");
  }

  // Labs / Centres of Excellence
  const activeLabs = prof.labsAndResearch.filter((c) => isClaimActiveForDisplay(c, asOfIsoDate) && c.value);
  if (activeLabs.length > 0) {
    parts.push(ta ? `ஆய்வு/சிறப்பு மையங்கள்: ${activeLabs[0]!.value!.ta.slice(0, 110)}` : `Labs/CoEs: ${activeLabs[0]!.value!.en.slice(0, 110)}`);
  }

  // Hostel
  if (prof.hostelInfo && isClaimActiveForDisplay(prof.hostelInfo, asOfIsoDate) && prof.hostelInfo.value) {
    const h = prof.hostelInfo.value;
    if (h.boysAvailable && h.girlsAvailable) {
      parts.push(ta ? "விடுதி: மாணவர்/மாணவி (நிறுவனத் தகவல்)" : "Hostels: Boys & Girls (institution-reported)");
    }
  }

  // Connectivity
  if (prof.connectivity && isClaimActiveForDisplay(prof.connectivity, asOfIsoDate) && prof.connectivity.value?.nearestRailwayStation) {
    parts.push(
      ta
        ? `அருகில் ரயில்: ${prof.connectivity.value.nearestRailwayStation}`
        : `Nearest rail: ${prof.connectivity.value.nearestRailwayStation}`
    );
  }

  let state: InstitutionalEvidenceAssessment["state"] = "COMPLETE";
  if (conflictedItems.length > 0) {
    state = "CONFLICTED";
  } else if (expiredItems.length > 0 && missingItems.length > 0) {
    state = "EXPIRED";
  } else if (parts.length === 0) {
    state = "MISSING";
  } else if (expiredItems.length > 0) {
    state = "EXPIRED";
  } else if (missingItems.length > 0) {
    state = "PARTIAL";
  }

  if (parts.length === 0) {
    return { summaryLine: null, state, missingItems, expiredItems, conflictedItems };
  }

  const gapNotes: string[] = [];
  if (missingItems.length > 0) {
    gapNotes.push(ta ? `இன்னும் சரிபார்க்கப்படாதவை: ${missingItems.join(", ")}` : `Unverified here: ${missingItems.join(", ")}`);
  }
  if (expiredItems.length > 0) {
    gapNotes.push(ta ? `புதுப்பிப்புத் தேவை: ${expiredItems.join(", ")}` : `Needs refresh: ${expiredItems.join(", ")}`);
  }
  if (conflictedItems.length > 0) {
    gapNotes.push(ta ? `முரண்பாடு (நிறுத்திவைக்கப்பட்டது): ${conflictedItems.join(", ")}` : `Held (conflict): ${conflictedItems.join(", ")}`);
  }

  return {
    summaryLine: `  ↳ ${ta ? "நிறுவன விவரம்" : "Institutional snapshot"}: ${parts.join(" · ")}${gapNotes.length > 0 ? ` | ${gapNotes.join(" · ")}` : ""}`,
    state,
    missingItems,
    expiredItems,
    conflictedItems,
  };
}

function buildInstitutionalSummaryLine(
  collegeCode: string,
  language: SupportedLanguage,
  asOfIsoDate = "2026-12-23"
): string | null {
  return assessInstitutionalEvidence(collegeCode, language, asOfIsoDate).summaryLine;
}

function clauseHasGovernedEntity(clause: string): boolean {
  return (
    detectM9ExplicitCollegeCodes(clause).length > 0 ||
    detectExtraBranchCodes(clause).length > 0 ||
    Boolean(detectInstitutionTypeMention(clause))
  );
}

function splitComparisonClauses(question: string): string[] {
  const cleaned = toNormalizedMentorText(question);
  const explicitParts = cleaned
    .split(/\b(?:vs\.?|versus|compared\s+to|compare\s+with)\b|மற்றும்|அல்லது/i)
    .map((p) => p.trim())
    .filter((p) => p.length >= 2);
  if (explicitParts.length >= 2) return explicitParts;

  // Generic list / "and" / "or" split: accept when parts resolve distinct governed entities
  const conjParts = cleaned
    .split(/(?:\s*,\s*(?:\b(?:and|or)\b\s*)?|\b(?:and|or)\b)/i)
    .map((p) => p.trim())
    .filter((p) => p.length >= 2);
  if (conjParts.length >= 2) {
    const entityParts = conjParts.filter(clauseHasGovernedEntity);
    if (entityParts.length >= 2) return entityParts;
  }
  return [cleaned];
}

function extractAllCommunities(question: string): CommunityCategory[] {
  const found = new Set<CommunityCategory>();
  const matches = question.matchAll(/\b(OC|BC|BCM|MBC|SC|SCA|ST)\b(?!\.)/gi);
  for (const m of matches) {
    found.add(m[1]!.toUpperCase() as CommunityCategory);
  }
  return [...found];
}

function extractAllQuotas(question: string): QuotaStream[] {
  const quotas: QuotaStream[] = [];
  if (/(?:7\.5%|7\.5\s*percent|govt\.?\s*school\s*quota|அரசுப்\s*பள்ளி\s*ஒதுக்கீடு)/i.test(question)) {
    quotas.push("GOVT_SCHOOL_7_5");
  }
  if (/\b(?:general\s*academic|general\s*quota|பொதுக்?\s*கலந்தாய்வு)\b/i.test(question)) {
    quotas.push("GENERAL_ACADEMIC");
  }
  return quotas.length > 0 ? quotas : ["GENERAL_ACADEMIC"];
}

function buildCollegeActions(collegeCodes: readonly string[], lang: SupportedLanguage): MentorSiteAction[] {
  const ta = lang === "ta";
  const actions: MentorSiteAction[] = [];
  for (const code of collegeCodes.slice(0, 5)) {
    const meta = COHORT_300_METADATA[code];
    if (!meta) continue;
    actions.push({
      actionKind: "OPEN_COLLEGE",
      canonicalIds: { collegeCode: code },
      payload: { collegeCode: code },
      displayLabel: ta
        ? `${meta.name} (${code}) — கல்லூரி விவரங்கள் →`
        : `Open ${meta.name} (${code}) details →`,
      requiresConfirmation: false,
      validationResult: "VALID",
    });
  }
  return actions;
}

/**
 * Pure, deterministic, bilingual college & branch comparison engine for M11-T04 (C01–C07).
 * Reuses COHORT_300_METADATA, APPROVED_BRANCH_COPY, T02 official knowledge (K05),
 * and T03 governed historical retrieval with zero fabricated claims, zero silent defaults,
 * and zero held-data leakage.
 */
function buildComparisonOptionHeading(
  option: MentorComparisonOptionState,
  language: SupportedLanguage,
  college: (typeof COHORT_300_METADATA)[string] | undefined,
  repository: HistoricalRepository = HISTORICAL_OBSERVATIONS
): string {
  const ta = language === "ta";
  if (option.collegeCode) {
    const colPart = college ? `${college.name} (${college.code})` : `College ${option.collegeCode}`;
    if (!option.branchCode) return colPart;
    const off = repository.getGovernedOffering(option.collegeCode, option.branchCode);
    const descriptor = off ? describeProgrammeVariant(off.programmeName, college?.type) : null;
    const variantTag = descriptor ? formatProgrammeVariantTag(descriptor, language) : "";
    return `${colPart} — ${option.branchCode}${variantTag}`;
  }
  if (option.institutionType && option.branchCode) {
    return `${formatInstitutionType(option.institutionType, language)} — ${formatM9BranchLabel(option.branchCode, language)}`;
  }
  if (option.branchCode) {
    return formatM9BranchLabel(option.branchCode, language);
  }
  return ta ? "தெரியவில்லை" : "Unknown";
}

function buildComparisonPresentation(
  options: readonly MentorComparisonOptionState[],
  language: SupportedLanguage,
  additionalTradeOffs: readonly string[] = [],
  historicalSummaries?: readonly { readonly text: string; readonly status: MentorEvidenceStatus }[],
  repository: HistoricalRepository = HISTORICAL_OBSERVATIONS,
): MentorStructuredPresentation {
  const ta = language === "ta";
  const entries = options.map((option) => {
    const college = option.collegeCode ? COHORT_300_METADATA[option.collegeCode] : undefined;
    const site = option.collegeCode ? lookupEvidenceRecord("tnea", option.collegeCode, "official_website") : null;
    return { option, college, site };
  });
  const hasAnyCollege = entries.some(({ option }) => Boolean(option.collegeCode));
  const record = (code: string | undefined, dimension: string) => code ? lookupEvidenceRecord("tnea", code, dimension) : null;
  const values = (dimension: string) => entries.map(({ option }) => {
    const item = record(option.collegeCode, dimension);
    return { text: item?.value ?? (ta ? "இங்கு உறுதிப்படுத்தப்படவில்லை" : "Not verified here"), status: item?.status ?? "unknown" as const };
  });

  if (!hasAnyCollege) {
    // T4.2: Branch-only comparisons must NOT render college-attribute rows filled with Unknown.
    const branchFactors = [
      {
        factor: ta ? "முக்கிய பாடங்கள் & கற்றல்" : "Core subjects & learning",
        values: entries.map(({ option }) => {
          const code = option.branchCode?.toUpperCase() ?? "";
          const career = code ? getBranchCareerProfile(code) : undefined;
          const text = career
            ? (ta ? career.typicalSubjects.ta : career.typicalSubjects.en)
            : (ta ? "அதிகாரப்பூர்வ பாடத்திட்டத்தைப் பார்க்கவும்" : "Review official branch curriculum");
          return { text, status: career ? "verified" as const : "unknown" as const };
        }),
      },
      {
        factor: ta ? "ஆய்வகம், பணி & மேற்படிப்பு" : "Labs, career & higher-study directions",
        values: entries.map(({ option }) => {
          const code = option.branchCode?.toUpperCase() ?? "";
          const career = code ? getBranchCareerProfile(code) : undefined;
          const text = career
            ? (ta
                ? `${career.careerPathways.ta} · மேற்படிப்பு: ${career.higherStudies.ta}`
                : `${career.careerPathways.en} · Higher studies: ${career.higherStudies.en}`)
            : (ta ? "கல்லூரி ஆய்வகங்கள் & துறை வாய்ப்புகளைச் சரிபார்க்கவும்" : "Check department labs and career paths officially");
          return { text, status: career ? "reported" as const : "unknown" as const };
        }),
      },
    ];
    return {
      kind: "comparison_factors",
      track: "tnea",
      title: ta ? "பாடப்பிரிவு ஒப்பீடு" : "Branch comparison",
      summary: ta
        ? "ஒவ்வொரு பிரிவிலும் என்ன கற்பீர்கள், எந்த வகையான பணி/மேற்படிப்பு திசைகள் உள்ளன என்பதை ஒப்பிடுங்கள்."
        : "Compare what you study and the broad career/higher-study directions across these branches.",
      caveat: ta
        ? "இவை பொதுவான பாடப்பிரிவு வழிகாட்டல் மட்டுமே; தன்னாட்சி (Autonomous) கல்லூரிகளின் பாடத்திட்டம் மாறுபடலாம்."
        : "These are general branch overviews, not college-specific syllabi; Autonomous colleges frame their own syllabi.",
      unknowns: [
        ta
          ? "கல்லூரி-குறிப்பிட்ட ஆய்வகங்கள், விருப்பப் பாடங்கள் மற்றும் வேலைவாய்ப்புகளை அந்தந்த கல்லூரித் தளத்தில் சரிபார்க்கவும்."
          : "Verify college-specific labs, electives, and placement reports directly on official college portals.",
      ],
      nextStep: ta
        ? "உங்களுக்குப் பிடித்த பிரிவுக்குரிய கல்லூரிகள் மற்றும் முந்தைய ஒதுக்கீட்டுத் தரவை அடுத்துப் பார்க்கலாம்."
        : "Next, you can explore colleges and historical observations for the branch that matches your interest.",
      options: entries.map(({ option }) => ({
        id: option.branchCode ?? "unknown",
        label: buildComparisonOptionHeading(option, language, undefined, repository),
      })),
      factors: branchFactors,
      tradeOffs: [
        ta ? "பாட ஆர்வம், செய்முறை/ஆய்வக விருப்பம் மற்றும் நீண்டகாலக் குறிக்கோளை நீங்களே எடைபோடுங்கள்." : "Weigh subject interest, hands-on vs. theoretical learning style, and long-term goals yourself.",
        ...additionalTradeOffs,
      ],
      sources: [],
    };
  }

  const autoHistoricalSummaries = historicalSummaries ?? entries.map(({ option }) => {
    if (!option.collegeCode || !option.branchCode) {
      return { text: ta ? "ஆண்டு/சுற்று/பிரிவுடன் தனியாக ஒப்பிடவும்" : "Compare by year, round and category separately", status: "unknown" as const };
    }
    const years = repository.getAvailableYears();
    const latestYear = years[0] ?? 2025;
    const rows = repository.getObservationsForOffering({
      collegeCode: option.collegeCode,
      programmeCode: option.branchCode,
      years: [latestYear],
      quota: "GENERAL_ACADEMIC",
    });
    if (rows.length === 0) {
      return { text: ta ? `${latestYear} பொது ஒதுக்கீட்டுப் பதிவு இல்லை` : `No ${latestYear} General Academic record here`, status: "unknown" as const };
    }
    const r1 = rows.filter((r) => r.round === "ROUND_1");
    const sample = (r1.length > 0 ? r1 : rows).slice(0, 3);
    const summaryText = sample.map((r) => `${r.allottedCategory} ${r.round.replace("ROUND_", "R")}: ${r.derivedMinimumMark.toFixed(2)}`).join(" · ");
    return { text: `${latestYear} (${summaryText})`, status: "verified" as const };
  });

  const instProfileValues = (
    extractor: (code: string) => { text: string; status: MentorEvidenceStatus } | null
  ) =>
    entries.map(({ option }) => {
      if (!option.collegeCode) return { text: ta ? "இங்கு உறுதிப்படுத்தப்படவில்லை" : "Not verified here", status: "unknown" as const };
      return extractor(option.collegeCode) ?? { text: ta ? "இங்கு உறுதிப்படுத்தப்படவில்லை" : "Not verified here", status: "unknown" as const };
    });

  const factors = [
    { factor: ta ? "மாவட்டம்" : "District", values: values("district") },
    { factor: ta ? "கல்லூரி வகை" : "Institution type", values: values("institution_type") },
    { factor: ta ? "பாடப் பட்டியல்" : "Programme listing", values: entries.map(({ option }) => {
      const item = option.collegeCode && option.branchCode ? lookupEvidenceRecord("tnea", `${option.collegeCode}~${option.branchCode}`, "offering_status") : null;
      return { text: item?.value ?? (ta ? "சரிபார்க்கவும்" : "Verify listing"), status: item?.status ?? "unknown" as const };
    }) },
    { factor: ta ? "தன்னாட்சி & அங்கீகாரம்" : "Autonomy & Accreditation", values: instProfileValues((code) => {
      const auto = record(code, "autonomy_status");
      const naac = record(code, "accreditation_naac");
      const nba = record(code, "accreditation_nba");
      const parts = [auto?.value, naac?.value ? `NAAC: ${naac.value}` : null, nba?.value ? `NBA: ${nba.value}` : null].filter(Boolean);
      return parts.length > 0 ? { text: parts.join(" · "), status: auto?.status ?? naac?.status ?? "verified" } : null;
    }) },
    { factor: ta ? "முந்தைய ஒதுக்கீடு" : "Historical context", values: autoHistoricalSummaries },
    { factor: ta ? "கட்டண அட்டவணை" : "Fee schedule", values: values("fee_schedule") },
    { factor: ta ? "NIRF வேலைவாய்ப்பு (நிறுவன மொத்தம்)" : "NIRF Placements (institution-wide)", values: instProfileValues((code) => {
      const prof = getGovernedInstitutionalProfile(code);
      const nirf = prof?.placementCohorts?.find((c) => isClaimActiveForDisplay(c, new Date().toISOString().slice(0, 10)) && c.value)?.value;
      if (!nirf) return null;
      const placed = `${nirf.placedStudentCount}/${nirf.graduatingStudentCount} placed`;
      const med = nirf.medianSalaryInrPerYear != null ? `median ${formatInrCompact(nirf.medianSalaryInrPerYear)}/yr` : null;
      const txt = [placed, med].filter(Boolean).join(", ");
      return txt ? { text: `${txt} (NIRF ${nirf.reportingYear})`.trim(), status: "reported" } : null;
    }) },
    { factor: ta ? "விடுதி" : "Hostel", values: instProfileValues((code) => {
      const prof = getGovernedInstitutionalProfile(code);
      const h = prof?.hostelInfo && isClaimActiveForDisplay(prof.hostelInfo, new Date().toISOString().slice(0, 10)) ? prof.hostelInfo.value : null;
      if (!h) return null;
      const parts = [h.boysAvailable ? (ta ? "மாணவர் விடுதி" : "Boys hostel") : null, h.girlsAvailable ? (ta ? "மாணவியர் விடுதி" : "Girls hostel") : null].filter(Boolean);
      return parts.length > 0 ? { text: parts.join(" & "), status: "reported" } : null;
    }) },
    { factor: ta ? "அதிகாரப்பூர்வ இணையதளம்" : "Official website", values: values("official_website") },
  ];
  return { kind: "comparison_factors", track: "tnea", title: ta ? "கல்லூரி / பிரிவு ஒப்பீடு" : "College / branch comparison",
    summary: ta ? "சரிபார்க்கப்பட்ட வேறுபாடுகளைப் பாருங்கள்; இறுதித் தேர்வு உங்களுடையது." : "Compare verified attributes; the final choice remains yours.",
    caveat: ta ? "கல்லூரி வகையை மட்டும் வைத்து கட்டணம், தரம் அல்லது சேர்க்கை வாய்ப்பை ஊகிக்க முடியாது." : "Institution type does not establish fees, quality or admission chances.",
    unknowns: [ta ? "நடப்பு கட்டணம் மற்றும் விடுதி செலவுகளை அதிகாரப்பூர்வமாகச் சரிபார்க்கவும்." : "Verify current fees and hostel costs officially."],
    nextStep: ta ? "கல்லூரித் தளங்களில் கட்டணமும் பாடத்திட்டமும் சரிபார்க்கவும்." : "Check current fee and curriculum notices on official college sites.",
    options: entries.map(({ option, college, site }, idx) => ({
      id: option.collegeCode
        ? (entries.filter((e) => e.option.collegeCode === option.collegeCode).length > 1 && option.branchCode
            ? `${option.collegeCode}:${option.branchCode}:${idx}`
            : option.collegeCode)
        : option.branchCode ?? "unknown",
      label: buildComparisonOptionHeading(option, language, college, repository),
      badge: college?.type,
      officialUrl: site?.status === "verified" ? site.officialUrl : undefined,
    })),
    factors, tradeOffs: [
      ta ? "பயணம், செலவு, பாட ஆர்வம் ஆகியவற்றை நீங்களே எடைபோடுங்கள்." : "Weigh travel, cost and branch interest yourself.",
      ...additionalTradeOffs,
    ],
    sources: entries.flatMap(({ site }) => site?.status === "verified" && site.officialUrl ? [{ title: site.label, locator: site.sourceLocator, authority: site.authority, cycle: site.cycle, url: site.officialUrl }] : []),
  };
}

export function buildCollegeBranchComparison(input: {
  readonly question: string;
  readonly language: SupportedLanguage;
  readonly priorContext?: MentorComparisonContext;
  readonly repository?: HistoricalRepository;
  /** Entity codes from a validated adaptive interpretation; validated against governed records below. */
  readonly resolvedCollegeCodes?: readonly string[];
  readonly resolvedBranchCodes?: readonly string[];
  readonly comparisonContextScope?: ComparisonContextScope;
  /** Disable source-rich profile snapshots when the caller cannot provide their claim-level validator payload. */
  readonly includeInstitutionalSnapshots?: boolean;
  /** Caller-validated comparison trigger allowing structured comparisons even without literal "compare/vs" keywords. */
  readonly forceComparison?: boolean;
}): CollegeBranchComparisonResult {
  const { question, language, priorContext, repository = HISTORICAL_OBSERVATIONS } = input;
  const ta = language === "ta";
  const q = toNormalizedMentorText(question).trim();
  if (!q) return { handled: false, reply: "" };

  // Topic change away from comparison resets prior comparison context cleanly
  if (NON_COMPARISON_TOPIC_RESET_RE.test(q) && !hasComparisonIntent(q)) {
    return { handled: false, reply: "", updatedContext: null };
  }

  // Degree-level distinction (e.g., B.Sc. Computer Science vs B.E. CSE, Diploma vs B.E.):
  // NEVER collapse a non-engineering degree and a B.E./B.Tech. branch into identical TNEA codes.
  if (hasComparisonIntent(q) && isCrossDegreeLevelComparison(q)) {
    return {
      handled: true,
      kind: "C02_DIFFERENT_BRANCHES",
      reply: buildCrossDegreeComparisonReply(q, language),
      updatedContext: null,
      actions: [],
      evidenceCategories: ["GENERAL_GUIDANCE", "UNKNOWN"],
    };
  }

  // Handle single-option follow-up on an active comparison ("Tell me more about PSG / the first option / second option")
  const asksSingleFollowUp =
    Boolean(priorContext && priorContext.options.length >= 2) &&
    /(?:tell\s+me\s+more|more\s+about|focus\s+on|pathi\s+(?:sollu|sollunga)|what\s+about\s+(?:the\s+)?(?:first|second)|முதல்\s*விருப்பம்|இரண்டாம்\s*விருப்பம்|பற்றி\s*மேலும்)/i.test(q) &&
    !hasComparisonIntent(q);

  if (asksSingleFollowUp && priorContext) {
    const mentionedColleges = detectM9ExplicitCollegeCodes(q);
    const mentionedBranches = detectExtraBranchCodes(q);
    const pickSecond = /\b(?:second|2nd|latter)\b|இரண்டாம்|இரண்டாவது/i.test(q);
    const picked =
      priorContext.options.find(
        (o) =>
          (o.collegeCode && mentionedColleges.includes(o.collegeCode)) ||
          (o.branchCode && mentionedBranches.includes(o.branchCode))
      ) ?? (pickSecond ? priorContext.options[1] : priorContext.options[0]);
    if (picked) {
      const meta = picked.collegeCode ? COHORT_300_METADATA[picked.collegeCode] : undefined;
      const isHeld = picked.collegeCode ? repository.isCollegeHeld(picked.collegeCode) : false;
      const header = meta
        ? `${meta.name} (${meta.code}), ${meta.district} — ${formatInstitutionType(meta.type, language)}`
        : picked.branchCode
          ? formatM9BranchLabel(picked.branchCode, language)
          : "";
      const branchSummary = picked.branchCode ? extractBranchSummary(picked.branchCode, language) : "";
      const websiteUrl = picked.collegeCode ? getApprovedCollegeFields(picked.collegeCode)?.officialWebsite?.href ?? null : null;
      const siteLine = websiteUrl
        ? ta
          ? `அதிகாரப்பூர்வ இணையதளம்: ${websiteUrl}`
          : `Official website: ${websiteUrl}`
        : "";
      const holdLine = isHeld
        ? ta
          ? "குறிப்பு: இந்தக் கல்லூரியின் வரலாற்று ஒதுக்கீட்டுத் தரவு தற்போது நிறுத்திவைக்கப்பட்டுள்ளது (Held for review)."
          : "Note: Historical allotment data for this college is currently held for review."
        : "";
      const unknownLine = ta
        ? "சரிபார்க்கப்படாதவை: கல்லூரி-குறிப்பிட்ட கட்டணம், விடுதி, ஆய்வகத் தரம் மற்றும் வேலைவாய்ப்பு விவரங்கள் இங்கு உறுதிப்படுத்தப்படவில்லை — கல்லூரியின் அதிகாரப்பூர்வ இணையதளத்தில் நேரடியாகச் சரிபார்க்கவும்."
        : "Unverified here: college-specific fees, hostel costs, lab facilities, and placement percentages — verify directly on the college's official website.";
      return {
        handled: true,
        kind: priorContext.kind,
        reply: [header, branchSummary, siteLine, holdLine, unknownLine].filter(Boolean).join("\n\n"),
        updatedContext: priorContext,
        actions: picked.collegeCode ? buildCollegeActions([picked.collegeCode], language) : [],
        evidenceCategories: ["VERIFIED", "GENERAL_GUIDANCE", "UNKNOWN"],
      };
    }
  }

  // Resolve options from current turn or merge with priorContext on follow-up swap.
  // Prevent stale 2-college priorContext from bleeding into a fresh branch-only comparison
  // (e.g. "What should I check to compare ECE and EEE in the same college?").
  const governedCollegeCodes = new Set(Object.keys(COHORT_300_METADATA));
  const governedBranchCodes = new Set(repository.getAllGovernedOfferings().map((offering) => offering.programmeCode.toUpperCase()));
  const validatedColleges = (input.resolvedCollegeCodes ?? [])
    .map((code) => code.toUpperCase()).filter((code) => governedCollegeCodes.has(code));
  const allNamedColleges = [...new Set(input.resolvedCollegeCodes !== undefined
    ? validatedColleges : detectM9ExplicitCollegeCodes(q))];
  const turnExplicitBranches = detectExtraBranchCodes(q, allNamedColleges, repository);
  const turnBranchBaseFamilies = new Set(
    turnExplicitBranches.map((code) => {
      const off = repository.getAllGovernedOfferings().find((o) => o.programmeCode.toUpperCase() === code.toUpperCase());
      return off ? normalizeBaseProgrammeName(off.programmeName) : code.toUpperCase();
    })
  );
  const validatedResolvedBranches = (input.resolvedBranchCodes ?? [])
    .map((code) => code.toUpperCase())
    .filter((code) => {
      if (!governedBranchCodes.has(code)) return false;
      if (turnExplicitBranches.length === 0) return true;
      if (turnExplicitBranches.includes(code)) return true;
      const off = repository.getAllGovernedOfferings().find((o) => o.programmeCode.toUpperCase() === code);
      return Boolean(off && turnBranchBaseFamilies.has(normalizeBaseProgrammeName(off.programmeName)));
    });
  const allBranches = input.resolvedBranchCodes !== undefined
    ? [...new Set(validatedResolvedBranches)].slice(0, MAX_REQUESTED_PROGRAMMES)
    : [...new Set(turnExplicitBranches)].slice(0, MAX_REQUESTED_PROGRAMMES);
  const isExplicitSwapCue =
    /\b(?:instead\s+of|replace|swap|change|switch|badhila|maathi|mathi)\b|பதிலாக|மாற்றி|பதில்|மாற்று/i.test(q);
  const isFreshBranchOnlyCompare =
    allNamedColleges.length === 0 &&
    allBranches.length >= 2 &&
    hasComparisonIntent(q) &&
    !isExplicitSwapCue;

  // Handle follow-up swap/replacement, variant toggle, or admission-dimension update on an active comparison
  const hasExplicitComparisonSelectorOrVerb =
    /\b(?:instead\s+of|replace|swap|change|switch|what\s+about|compare\s+with|badhila|maathi|mathi|show\s+(?:round|r\d|202\d|the\s+same)|same\s+(?:two\s+)?(?:options?|colleges?)|only\s+round|only|just|make|set|first|1st|option\s*a|second|2nd|latter|option\s*b|both)\b|(?:7\.5\s*%?|government[- ]school\s+quota|govt\.?\s*school\s+quota)|பதிலாக|மாற்றி|பதில்|மாற்று|பார்க்க|சுற்றில்|ஆண்டில்|மட்டும்|முதல்|இரண்டாம்|இரண்டாவது|இரண்டிலும்|அரசுப்?\s*பள்ளி\s*ஒதுக்கீடு/i.test(q);
  const isNewDistrictDirectoryList =
    detectM9Stage3Handoff(q).districts.length > 0 &&
    /\b(?:colleges|campuses)\b|கல்லூரிகள்/i.test(q);
  const priorCollegeCodes = new Set(priorContext?.options.flatMap((o) => o.collegeCode ? [o.collegeCode] : []) ?? []);
  const priorBranchCodes = new Set(priorContext?.options.flatMap((o) => o.branchCode ? [o.branchCode] : []) ?? []);
  const hasNewOptionEntity =
    allNamedColleges.some((c) => !priorCollegeCodes.has(c)) ||
    allBranches.some((b) => !priorBranchCodes.has(b));
  const asksVariantToggle = SS_VARIANT_RE.test(q) || /\b(?:regular|aided)\b|ரெகுலர்|உதவி\s*பெறும்/i.test(q);
  const isFollowUpSwap =
    !isFreshBranchOnlyCompare &&
    !isNewDistrictDirectoryList &&
    Boolean(priorContext && priorContext.options.length >= 2) &&
    ((hasExplicitComparisonSelectorOrVerb &&
      (hasNewOptionEntity || asksVariantToggle || allBranches.length > 0 || allNamedColleges.length > 0)) ||
      /(?:which\s+(?:one|is)\s+(?:more\s+)?(?:affordable|cheaper)|which\s+is\s+cheaper|more\s+affordable|fee\s+difference|எது\s*(?:குறைந்த\s*செலவு|மலிவு)|கட்டண\s*வேறுபாடு)/i.test(q) ||
      /(?:(?:hostel|fee|fees|cost|expense|tuition|விடுதி|செலவு|கட்டண).{0,28}(?:difference|between|compare|வேறுபாடு|எது|எவ்வளவு)|(?:difference|வேறுபாடு).{0,28}(?:hostel|fee|fees|cost|expense|tuition|விடுதி|செலவு|கட்டண)|(?:selavu|kattana).{0,24}(?:difference|edhu|evlo|compare))/i.test(q) ||
      ((HISTORICAL_INTENT_RE.test(q) || COMPARISON_DIMENSION_UPDATE_RE.test(q)) &&
        (allNamedColleges.length === 0 || allNamedColleges.some((c) => priorCollegeCodes.has(c)))) ||
      Boolean(input.forceComparison));

  // Ambiguous college check (e.g., bare "CIT" or bare "PSG" without city/code),
  // unless the active comparison context already uniquely identifies one of the candidates.
  const hasAmbiguousMention = hasAmbiguousM9CollegeMention(q);
  const ambiguousResolvedByPrior =
    hasAmbiguousMention &&
    priorCollegeCodes.size > 0 &&
    detectM9NamedCollegeCodes(q).filter((c) => priorCollegeCodes.has(c)).length === 1;
  if (ambiguousResolvedByPrior) {
    const filtered = allNamedColleges.filter((c) => priorCollegeCodes.has(c));
    allNamedColleges.length = 0;
    allNamedColleges.push(...filtered);
  }
  if (hasAmbiguousMention && !ambiguousResolvedByPrior && (hasComparisonIntent(q) || isFollowUpSwap)) {
    const namedCodes = detectM9NamedCollegeCodes(q);
    const clarification = buildM9CollegeClarification(q, namedCodes, language);
    if (clarification) {
      return {
        handled: true,
        clarificationRequired: true,
        reply: clarification,
        updatedContext: priorContext ?? null,
        evidenceCategories: ["VERIFIED"],
      };
    }
  }

  const clauses = splitComparisonClauses(q);
  const entityClauses = clauses.filter(
    (cl) =>
      detectM9ExplicitCollegeCodes(cl).length > 0 ||
      detectExtraBranchCodes(cl, allNamedColleges, repository).length > 0
  );

  // Multi-programme matrix (e.g., "CEG (1) and MIT (4) — compare both IT and CSE"):
  // Trigger ONLY when NOT a clean 1-to-1 paired C03 clause ("GCT Mechanical vs PSG Tech CSE").
  // Preserve ALL requested disciplines and resolve governed Regular + (SS) equivalents
  // (e.g. `IT` -> discovers `IM` = INFORMATION TECHNOLOGY (SS), `CS` -> `CS` + `CM`).
  const isCleanPairedC03 =
    entityClauses.length >= 2 &&
    entityClauses.length <= 5 &&
    entityClauses.every(
      (cl) =>
        detectM9ExplicitCollegeCodes(cl).length === 1 &&
        detectExtraBranchCodes(cl, detectM9ExplicitCollegeCodes(cl), repository).length === 1
    );
  if (hasComparisonIntent(q) && allNamedColleges.length >= 2 && allBranches.length >= 2 && !isCleanPairedC03) {
    const matrixColleges = allNamedColleges.slice(0, 3);
    const matrixBranches = allBranches.slice(0, 4);
    const lines: string[] = [];
    for (const cCode of matrixColleges) {
      const meta = COHORT_300_METADATA[cCode];
      const collegeTitle = meta
        ? `${meta.name} (${meta.code}, ${meta.district} — ${formatInstitutionType(meta.type, language)})`
        : `College ${cCode}`;
      const branchRows: string[] = [];
      for (const bCode of matrixBranches) {
        const resolved = findOfferingsForDiscipline(cCode, bCode, repository);
        if (resolved.offerings.length === 0) {
          branchRows.push(
            ta
              ? `  - ${formatM9BranchLabel(bCode, "ta")}: ஆளுகை செய்யப்பட்ட பட்டியலில் இல்லை`
              : `  - ${formatM9BranchLabel(bCode, "en")}: Not listed in governed offerings`
          );
        } else {
          const items = resolved.offerings.map((off) => {
            const desc = describeProgrammeVariant(off.programmeName, meta?.type);
            return `${off.programmeName} (${off.programmeCode})${formatProgrammeVariantTag(desc, language)}`;
          });
          const regularMissingNote =
            !resolved.hasExactRegular && (bCode === "IT" || bCode === "CS")
              ? ta
                ? ` [குறிப்பு: Regular ${bCode} பட்டியலில் இல்லை; (SS) பிரிவு மட்டுமே உள்ளது]`
                : ` [Note: Regular ${bCode} is not listed; only Self-Supporting variant is governed]`
              : "";
          branchRows.push(`  - ${bCode}: ${items.join(" | ")}${regularMissingNote}`);
        }
      }
      const instLine = input.includeInstitutionalSnapshots === false ? null : buildInstitutionalSummaryLine(cCode, language);
      lines.push(`• ${collegeTitle}\n${branchRows.join("\n")}${instLine ? `\n${instLine}` : ""}`);
    }
    const diffNotes = matrixBranches
      .map((bCode) => `• ${formatM9BranchLabel(bCode, language)}: ${extractBranchSummary(bCode, language)}`)
      .join("\n");
    const reply = ta
      ? `1. பல-பாடப்பிரிவு ஒப்பீடு (${matrixBranches.join(" & ")} @ ${matrixColleges.map((c) => COHORT_300_METADATA[c]?.code ?? c).join(" vs ")}):\n${lines.join("\n\n")}\n\n2. பாடப்பிரிவு வேறுபாடுகள் (பொதுவான கல்வி விளக்கம்):\n${diffNotes}\n\n3. முக்கியக் குறிப்பு (Regular vs SS): ஒரே கல்லூரியில் Regular மற்றும் Self-Supporting (SS) பிரிவுகளுக்குத் தனி TNEA குறியீடுகள் (எ.கா. CS vs CM, IT vs IM) உள்ளன — கட்டணம், சலுகை வரம்பு மற்றும் ஆய்வக/வேலைவாய்ப்பு விதிகளை கல்லூரி அதிகாரப்பூர்வத் தளத்தில் தனித்தனியே சரிபார்க்கவும்.\n\n4. அடுத்த படிகள்: கீழே உள்ள கல்லூரி விவரங்களைத் திறந்து அதிகாரப்பூர்வ பாடத்திட்டத்தையும் 2024–2026 முந்தைய ஒதுக்கீட்டுத் தரவையும் ஒப்பிட்டு உங்கள் சொந்த முன்னுரிமை வரிசையை முடிவு செய்யுங்கள் (இது தரவரிசை அல்ல).`
      : `1. Multi-programme comparison (${matrixBranches.join(" & ")} across ${matrixColleges.map((c) => COHORT_300_METADATA[c]?.code ?? c).join(" vs. ")}):\n${lines.join("\n\n")}\n\n2. Discipline overview (general educational guidance):\n${diffNotes}\n\n3. Regular vs. Self-Supporting (SS) notice: Regular and (SS) variants use separate TNEA codes (e.g., CS vs. CM, IT vs. IM) with separate fee structures — never assume identical fees, waiver caps, or placement policies without checking official circulars.\n\n4. Practical next steps: Open the governed college details below to compare official syllabi and 2024–2026 historical allotment observations before setting your own preference order (this is not a ranking).`;
    const matrixOptions: MentorComparisonOptionState[] = matrixColleges
      .slice(0, 2)
      .map((cCode) => ({ collegeCode: cCode, branchCode: matrixBranches[0] }));
    const basePresentation = buildComparisonPresentation(matrixOptions, language);
    const matrixPresentation: MentorStructuredPresentation | undefined =
      basePresentation?.kind === "comparison_factors"
        ? {
            ...basePresentation,
            title: ta
              ? `பல-பாடப்பிரிவு ஒப்பீடு (${matrixBranches.join(" · ")})`
              : `Multi-programme comparison (${matrixBranches.join(" · ")})`,
            summary: ta
              ? `${matrixColleges.map((c) => COHORT_300_METADATA[c]?.code ?? c).join(" vs ")} கல்லூரிகளில் ${matrixBranches.join(", ")} பிரிவுகளின் சரிபார்க்கப்பட்ட விவரங்கள் மற்றும் சரிபார்க்க வேண்டிய அம்சங்கள் கீழே உள்ளன.`
              : `Verified institutional facts, offering scope, and items to verify for ${matrixBranches.join(", ")} across ${matrixColleges.map((c) => COHORT_300_METADATA[c]?.code ?? c).join(" vs. ")}.`,
            narrative: reply,
          }
        : basePresentation;
    return {
      handled: true,
      kind: "C03_CROSS_COLLEGE_BRANCH",
      reply,
      presentation: matrixPresentation,
      updatedContext: {
        options: matrixOptions,
        kind: "C03_CROSS_COLLEGE_BRANCH",
      },
      actions: buildCollegeActions(matrixColleges, language),
      evidenceCategories: ["VERIFIED", "GENERAL_GUIDANCE", "UNKNOWN"],
    };
  }

  // 3+ college-less branch comparison (e.g. "compare Mechanical, EEE, and Mechatronics"):
  // never silently drop a requested branch or arbitrarily truncate meaningful explanations.
  const multiBranchList = [...new Set([
    ...allBranches,
    ...(/\bmechanical\b|மெக்கானிக்கல்|இயந்திரப்/i.test(q) ? ["ME"] : []),
  ])];
  const explicitTurnNamedColleges = detectM9ExplicitCollegeCodes(q);
  const isPureBranchStudyComparison =
    explicitTurnNamedColleges.length === 0 &&
    multiBranchList.length >= 3 &&
    (!priorContext ||
      /\b(?:study|learn|subjects?|curriculum|syllabus|core\s+learning|career\s+directions?)\b|என்ன\s*(?:படிப்ப|கற்ப)|பாடத்திட்ட/i.test(
        q
      ));
  if ((allNamedColleges.length === 0 || isPureBranchStudyComparison) && multiBranchList.length >= 3 && (!priorContext || isPureBranchStudyComparison)) {
    const shownBranches = multiBranchList;
    const branchLines = shownBranches.map((code) => {
      const entry = RELEASED_BRANCH_MAP.get(code.toUpperCase());
      const label = formatM9BranchLabel(code, language);
      const rawOverview = entry
        ? (ta ? entry.copy.ta : entry.copy.en)
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean)
            .slice(1, 3)
            .join(" ")
            .trim()
        : "";
      const careerProfile = getBranchCareerProfile(code);
      const careerSummary = careerProfile ? formatBranchCareerSummary(careerProfile, language) : "";
      const coreText =
        rawOverview ||
        (ta
          ? "இந்தப் பிரிவின் அதிகாரப்பூர்வ பாடத்திட்டத்தையும் ஆய்வக விவரங்களையும் கல்லூரி இணையதளத்தில் சரிபார்க்கவும்."
          : "Review the official Anna University / autonomous syllabus and lab modules for this branch.");
      return `• ${label}: ${coreText}${careerSummary ? ` ${careerSummary}` : ""}`;
    });
    const reply = ta
      ? `1. ஒப்பிடப்படும் பிரிவுகள் (${shownBranches.map((b) => formatM9BranchLabel(b, language)).join(" · ")}):\n${branchLines.join("\n")}\n\n2. முடிவு செய்ய உதவும் காரணிகள் (பொதுக் கல்வி வழிகாட்டல் — கல்லூரி-குறிப்பிட்ட விவரங்களைத் தனியாகச் சரிபார்க்கவும்):\n• தினசரிப் படிப்பு & ஆர்வம்: ஒவ்வொரு பிரிவின் அடிப்படைப் பாடங்கள், ஆய்வகச் செய்முறைகள் மற்றும் திட்டப்பணிகள் உங்கள் ஆர்வத்துடன் எவ்வளவு பொருந்துகின்றன என்பதை ஒப்பிடுங்கள்.\n• நடைமுறைச் சரிபார்ப்பு: இந்தப் பிரிவுகளை வழங்கும் கல்லூரிகளின் அதிகாரப்பூர்வ பாடத்திட்டம், ஆய்வக வசதிகள், கட்டணம் மற்றும் முந்தைய 2024–2026 ஒதுக்கீட்டுப் பதிவுகளை tneaonline.org மற்றும் கல்லூரி இணையதளங்களில் சரிபார்த்து நீங்களே முடிவு செய்யுங்கள்.`
      : `1. Branches compared (${shownBranches.map((b) => formatM9BranchLabel(b, language)).join(" · ")}):\n${branchLines.join("\n")}\n\n2. Practical factors to compare (general educational guidance — verify college-specific details separately):\n• Daily learning & interest: Compare which core subjects, lab work, and hands-on projects match how you enjoy studying.
• Career directions: Check the published programme outcomes and ask what graduates do in practice. Compare project portfolios and any additional skills or qualifications those roles require.\n• Next verification steps: Check each college's official syllabus, laboratory facilities, total 4-year fees, and governed 2024–2026 historical allotment observations on tneaonline.org before deciding your own preference order.`;
    const branchPresentation = buildComparisonPresentation(
      shownBranches.map((b) => ({ branchCode: b })),
      language
    );
    return {
      handled: true,
      kind: "C02_DIFFERENT_BRANCHES",
      reply,
      presentation: branchPresentation,
      updatedContext: {
        options: shownBranches.map((branchCode) => ({ branchCode })),
        kind: "C02_DIFFERENT_BRANCHES",
      },
      actions: [],
      evidenceCategories: ["GENERAL_GUIDANCE"],
    };
  }

  let options: MentorComparisonOptionState[] = [];
  let inheritedQuota: QuotaStream | undefined;
  let inheritedYears: readonly number[] | undefined;
  let inheritedRounds: readonly AllotmentRound[] | undefined;

  if (isFollowUpSwap && priorContext) {
    const priorOpts = priorContext.options;
    const [optA, optB] = priorOpts;
    inheritedQuota = priorContext.quota;
    inheritedYears = priorContext.years;
    inheritedRounds = priorContext.rounds as readonly AllotmentRound[] | undefined;
    const priorCollegesSet = new Set(priorOpts.flatMap((o) => (o.collegeCode ? [o.collegeCode] : [])));
    const priorBranchesSet = new Set(priorOpts.flatMap((o) => (o.branchCode ? [o.branchCode] : [])));
    const newColleges = allNamedColleges.filter((c) => !priorCollegesSet.has(c));
    const mentionedExistingCollege = allNamedColleges.find((c) => priorCollegesSet.has(c));
    const newBranches = allBranches.filter((b) => !priorBranchesSet.has(b));
    const mentionedExistingBranch = allBranches.find((b) => priorBranchesSet.has(b));
    const asksVariantSwitch =
      SS_VARIANT_RE.test(q) || /\b(?:regular|aided)\b|ரெகுலர்|உதவி\s*பெறும்/i.test(q);
    const asksFirstOption = /\b(?:first|1st|option\s*a)\b|முதல்/i.test(q);
    const asksSecondOption = /\b(?:second|2nd|latter|option\s*b)\b|இரண்டாம்|இரண்டாவது/i.test(q);
    const asksThirdOption = /\b(?:third|3rd|option\s*c)\b|மூன்றாம்|மூன்றாவது/i.test(q);
    const asksFourthOption = /\b(?:fourth|4th|option\s*d)\b|நான்காம்|நான்காவது/i.test(q);
    const asksFifthOption = /\b(?:fifth|5th|option\s*e)\b|ஐந்தாம்|ஐந்தாவது/i.test(q);
    const targetsAllOptions =
      /\b(?:both|all|each|every)\b.{0,48}\b(?:options?|colleges?|branches?|choices?)\b|\b(?:options?|colleges?|branches?|choices?)\b.{0,48}\b(?:both|all|each|every)\b|\b(?:same|apply)\b.{0,24}\b(?:both|each|all)\b|\bsame\s+(?:two|three|four|five|\d+)\s+(?:options?|colleges?|branches?|choices?)\b|இரண்டிலும்|அனைத்திலும்|அதே\s*(?:இரண்டு|மூன்று)?\s*(?:கல்லூரி|விருப்பம்)|இரண்டு\s*(?:கல்லூரி|விருப்பம்).{0,32}(?:இரண்டிலும்|மாற்று|ஒரே)|rendu\s+(?:college|option)s?\s*(?:kum|க்கும்)|both\s+of\s+them/i.test(q);
    const asksDimensionUpdate =
      HISTORICAL_INTENT_RE.test(q) ||
      COMPARISON_DIMENSION_UPDATE_RE.test(q) ||
      /(?:affordable|cheaper|fee|fees|cost|குறைந்த\s*செலவு|மலிவு|கட்டணம்)/i.test(q) ||
      extractRequestedYears(q, repository.getAvailableYears()).explicit ||
      Boolean(input.forceComparison);

    const findExplicitTargetIdx = (): number => {
      const scope = input.comparisonContextScope;
      if (scope === "FIRST_ACTIVE_OPTION" || asksFirstOption) return 0;
      if (scope === "SECOND_ACTIVE_OPTION" || asksSecondOption) return priorOpts.length > 1 ? 1 : -1;
      if (asksThirdOption) return priorOpts.length > 2 ? 2 : -1;
      if (asksFourthOption) return priorOpts.length > 3 ? 3 : -1;
      if (asksFifthOption) return priorOpts.length > 4 ? 4 : -1;
      if (scope === "NAMED_ACTIVE_OPTIONS" || mentionedExistingCollege) {
        const idx = priorOpts.findIndex((o) => o.collegeCode && allNamedColleges.includes(o.collegeCode));
        if (idx >= 0) return idx;
      }
      if (mentionedExistingBranch) {
        const idx = priorOpts.findIndex((o) => o.branchCode === mentionedExistingBranch);
        if (idx >= 0) return idx;
      }
      return -1;
    };

    if (priorOpts.length >= 2 && newColleges.length > 0 && newBranches.length === 0) {
      const tIdx = findExplicitTargetIdx();
      const targetIdx = tIdx >= 0 ? tIdx : 1;
      options = priorOpts.map((o, idx) => (idx === targetIdx ? { ...o, collegeCode: newColleges[0] } : o));
    } else if (priorOpts.length >= 2 && newBranches.length > 0 && newColleges.length === 0) {
      const scope = input.comparisonContextScope;
      const appliesToAll =
        priorOpts.every((o) => !o.branchCode) ||
        scope === "ALL_ACTIVE_OPTIONS" ||
        (scope !== "FIRST_ACTIVE_OPTION" && scope !== "SECOND_ACTIVE_OPTION" && scope !== "NAMED_ACTIVE_OPTIONS" && targetsAllOptions);
      if (appliesToAll) {
        options = priorOpts.map((o) => ({ ...o, branchCode: newBranches[0] }));
      } else {
        const target = findExplicitTargetIdx();
        if (target < 0) {
          return {
            handled: true,
            clarificationRequired: true,
            reply:
              priorOpts.length === 2
                ? language === "ta"
                  ? "புதிய பாடப்பிரிவை முதல் கல்லூரிக்கா, இரண்டாவது கல்லூரிக்கா, அல்லது இரண்டிற்குமா மாற்ற வேண்டும்?"
                  : "Should I apply that programme change to the first college, the second college, or both?"
                : language === "ta"
                  ? "புதிய பாடப்பிரிவை எந்தக் கல்லூரி விருப்பத்திற்கு மாற்ற வேண்டும், அல்லது அனைத்திற்குமா?"
                  : "Should I apply that programme change to a specific option (first, second, etc.) or to all compared options?",
            updatedContext: priorContext,
            evidenceCategories: ["VERIFIED", "UNKNOWN"],
          };
        }
        options = priorOpts.map((o, idx) => (idx === target ? { ...o, branchCode: newBranches[0] } : o));
      }
    } else if (priorOpts.length >= 2 && newColleges.length > 0 && newBranches.length > 0) {
      const tIdx = findExplicitTargetIdx();
      const targetIdx = tIdx >= 0 ? tIdx : 1;
      options = priorOpts.map((o, idx) => (idx === targetIdx ? { ...o, collegeCode: newColleges[0], branchCode: newBranches[0] } : o));
    } else if (priorOpts.length >= 2 && asksVariantSwitch) {
      const toSS = SS_VARIANT_RE.test(q) && !/\b(?:instead\s+of\s+(?:ss|self[\s-]*supporting)|switch\s+to\s+regular|regular\s+instead)\b|(?:ss|செல்ஃப்\s*சப்போர்ட்டிங்)(?:-க்கு|\s+க்கு)?\s*பதிலாக/i.test(q);
      const tIdx = findExplicitTargetIdx();
      const targetIdx = tIdx >= 0 ? tIdx : 0;
      const updated = priorOpts.map((opt, idx) => {
        if (idx !== targetIdx || !opt.collegeCode || !opt.branchCode) return opt;
        const pair = repository
          .getDualVariantOfferings(opt.collegeCode)
          .find(
            (p) =>
              p.regular.programmeCode === opt.branchCode ||
              p.selfSupporting.programmeCode === opt.branchCode
          );
        if (!pair) return opt;
        return {
          ...opt,
          branchCode: toSS ? pair.selfSupporting.programmeCode : pair.regular.programmeCode,
        };
      });
      if (updated.some((u, idx) => u !== priorOpts[idx])) {
        options = updated;
      }
    } else if (priorOpts.length >= 2 && asksDimensionUpdate && optA && optB) {
      options = [...priorOpts];
    }
  }

  if (options.length === 0) {
    // Check C04: Same-college Regular vs Self-Supporting (SS) comparison ONLY for a single discipline
    // (e.g., "CEG CS regular vs CS (SS)", "MIT CS vs CM"). Cross-branch Regular-vs-SS queries
    // (e.g., "CEG Regular CSE vs Self-Supporting ECE") must proceed to paired-clause resolution below.
    if (allNamedColleges.length === 1 && SS_VARIANT_RE.test(q) && (hasComparisonIntent(q) || HISTORICAL_INTENT_RE.test(q))) {
      const collegeCode = allNamedColleges[0]!;
      const distinctBaseDisciplines = new Set(
        allBranches.map((b) =>
          normalizeBaseProgrammeName(repository.getGovernedOffering(collegeCode, b)?.programmeName ?? b)
        )
      );
      if (distinctBaseDisciplines.size <= 1) {
        const variantCheck = extractExplicitVariantProgrammeCodes(q, collegeCode, allBranches[0] ?? null, repository);
        const dualPairs = repository.getDualVariantOfferings(collegeCode);
        const matchedPair = dualPairs.find(
          (p) =>
            variantCheck.codes.includes(p.regular.programmeCode) ||
            variantCheck.codes.includes(p.selfSupporting.programmeCode) ||
            allBranches.includes(p.regular.programmeCode)
        );
        if (matchedPair) {
          options = [
            { collegeCode, branchCode: matchedPair.regular.programmeCode },
            { collegeCode, branchCode: matchedPair.selfSupporting.programmeCode },
          ];
        }
      }
    }
  }

  const allowStructuredForce = Boolean(
    input.forceComparison &&
    (allNamedColleges.length >= 2 ||
      (allNamedColleges.length === 1 && allBranches.length >= 2) ||
      allBranches.length >= 2)
  );
  if (options.length === 0 && (hasComparisonIntent(q) || allowStructuredForce)) {
    // Parse 2..5 comparison clauses (handles multi-college, cross-branch, Regular vs SS, and institution types)
    const activeClauses = entityClauses.length >= 2 ? entityClauses : clauses;
    if (activeClauses.length >= 2) {
      const parsedClauses: MentorComparisonOptionState[] = [];
      const activeClauseTexts: string[] = [];
      for (const clause of activeClauses.slice(0, 5)) {
        const cCodes = detectM9ExplicitCollegeCodes(clause)
          .filter((code) => input.resolvedCollegeCodes === undefined || allNamedColleges.includes(code));
        const bCodes = detectExtraBranchCodes(clause, cCodes.length > 0 ? cCodes : allNamedColleges, repository);
        const iType = cCodes.length === 0 ? detectInstitutionTypeMention(clause) : undefined;
        if (cCodes.length > 0 || bCodes.length > 0 || iType) {
          parsedClauses.push({
            ...(cCodes[0] ? { collegeCode: cCodes[0] } : {}),
            ...(iType ? { institutionType: iType } : {}),
            ...(bCodes[0] ? { branchCode: bCodes[0] } : {}),
          });
          activeClauseTexts.push(clause);
        }
      }
      if (parsedClauses.length >= 2 && !(allNamedColleges.length <= 1 && allBranches.length > parsedClauses.length)) {
        const firstBranch = parsedClauses.find((p) => Boolean(p.branchCode))?.branchCode ?? allBranches[0];
        const firstCollege = parsedClauses.find((p) => Boolean(p.collegeCode))?.collegeCode;
        options = parsedClauses.map((rawOpt, idx) => {
          let opt = rawOpt;
          if (!opt.branchCode && firstBranch && (opt.collegeCode || opt.institutionType)) {
            opt = { ...opt, branchCode: firstBranch };
          } else if (!opt.collegeCode && !opt.institutionType && firstCollege && opt.branchCode) {
            opt = { ...opt, collegeCode: firstCollege };
          }
          return opt.collegeCode && opt.branchCode
            ? {
                ...opt,
                branchCode: resolveProgrammeVariantForCollege(activeClauseTexts[idx] ?? q, opt.collegeCode, opt.branchCode, repository),
              }
            : opt;
        });
      }
    }

    // Fallback: two to five named colleges + optional shared branch (e.g. "Compare CEG, MIT, and GCT for CSE")
    if (options.length < 2 && allNamedColleges.length >= 2) {
      const sharedBranch = allBranches.length === 1 ? allBranches[0] : undefined;
      options = allNamedColleges.slice(0, 5).map((cCode, idx) => ({
        collegeCode: cCode,
        ...(sharedBranch ? { branchCode: sharedBranch } : allBranches[idx] ? { branchCode: allBranches[idx] } : {}),
      }));
    }

    // Fallback: two distinct branches (same college or general, e.g. "Mechanical vs Production", "Biotechnology vs Biomedical")
    if (options.length < 2 && allBranches.length >= 2) {
      const sharedCollege = allNamedColleges.length === 1 ? allNamedColleges[0] : undefined;
      options = allBranches.slice(0, 5).map((bCode) => ({
        ...(sharedCollege ? { collegeCode: sharedCollege } : {}),
        branchCode: bCode,
      }));
    }
  }

  // Must have at least 2 distinct options to treat as a structured T04 comparison
  if (options.length < 2) {
    return { handled: false, reply: "" };
  }

  const [opt1, opt2] = options;
  const distinctColleges = new Set(options.flatMap((o) => (o.collegeCode ? [o.collegeCode] : [])));
  const distinctInstTypes = new Set(options.flatMap((o) => (o.institutionType ? [o.institutionType] : [])));
  const distinctBranches = new Set(options.flatMap((o) => (o.branchCode ? [o.branchCode] : [])));
  const sameCollege = distinctColleges.size === 1 && options.every((o) => Boolean(o.collegeCode));
  const differentColleges = distinctColleges.size > 1 || distinctInstTypes.size > 1;
  const sameBranch = distinctBranches.size === 1 && options.every((o) => Boolean(o.branchCode));
  const differentBranches = distinctBranches.size > 1;
  const isFeeOnlyFollowUp =
    isFollowUpSwap &&
    /(?:which\s+(?:one|is)\s+(?:more\s+)?(?:affordable|cheaper)|more\s+affordable|fee\s+difference|எது\s*(?:குறைந்த\s*செலவு|மலிவு)|கட்டண\s*வேறுபாடு)/i.test(q) &&
    !HISTORICAL_INTENT_RE.test(q) &&
    !COMPARISON_DIMENSION_UPDATE_RE.test(q);
  const isNumericalHistoricalAsk =
    /\b(?:cut[- ]?off|allotment|closing|marks?|rank|round\s*[123]|all\s+rounds?|every\s+round|r[123]|202[4-7]|7\.5\s*%?|quota|oc|bc|bcm|mbc|sc|sca|st)\b|கட்-?ஆஃப்|ஒதுக்கீட்|சுற்று|மதிப்பெண்/i.test(
      q
    );
  const isGeneralInstitutionalComparisonWithoutCutoff =
    !opt1!.branchCode &&
    !opt2!.branchCode &&
    Boolean(opt1!.collegeCode && opt2!.collegeCode) &&
    !isNumericalHistoricalAsk &&
    !COMPARISON_DIMENSION_UPDATE_RE.test(q) &&
    (/\b(?:fees?|hostels?|accreditation|naac|nba|nirf|placements?|campus|facilities|labs?|context)\b|கட்டண|விடுதி|அங்கீகார|வேலைவாய்ப்பு/i.test(
      q
    ) ||
      /\bhistorical\s+(?:context|overview|summary|notes?|trend)\b/i.test(q));
  const isHistorical =
    !isGeneralInstitutionalComparisonWithoutCutoff &&
    (HISTORICAL_INTENT_RE.test(q) ||
      COMPARISON_DIMENSION_UPDATE_RE.test(q) ||
      Boolean(isFollowUpSwap && priorContext?.kind === "C05_HISTORICAL" && !isFeeOnlyFollowUp));
  const isRegularVsSS =
    sameCollege &&
    differentBranches &&
    (SS_VARIANT_RE.test(q) ||
      Boolean(
        opt1!.collegeCode &&
          repository
            .getDualVariantOfferings(opt1!.collegeCode)
            .some(
              (p) =>
                (p.regular.programmeCode === opt1!.branchCode && p.selfSupporting.programmeCode === opt2!.branchCode) ||
                (p.regular.programmeCode === opt2!.branchCode && p.selfSupporting.programmeCode === opt1!.branchCode)
            )
      ));

  const kind: ComparisonCapabilityKind = isRegularVsSS
    ? "C04_REGULAR_AIDED_SS"
    : isHistorical
      ? "C05_HISTORICAL"
      : differentColleges && differentBranches
        ? "C03_CROSS_COLLEGE_BRANCH"
        : differentColleges
          ? "C01_SAME_BRANCH"
          : "C02_DIFFERENT_BRANCHES";

  // Check for college-only historical comparison where NO branch was specified (preserve F02 rule: never default to CS!)
  if (isHistorical && !opt1!.branchCode && !opt2!.branchCode && opt1!.collegeCode && opt2!.collegeCode) {
    const lines = [opt1!.collegeCode, opt2!.collegeCode].map((cCode) => {
      const meta = COHORT_300_METADATA[cCode];
      const offs = repository
        .getAllGovernedOfferings()
        .filter((o) => o.collegeCode === cCode)
        .sort((a, b) => a.programmeCode.localeCompare(b.programmeCode))
        .slice(0, 8)
        .map((o) => `${o.programmeCode} (${o.programmeName})`)
        .join(", ");
      return `• ${meta ? `${meta.name} (${cCode})` : cCode}: ${offs}`;
    });
    return {
      handled: true,
      kind: "C05_HISTORICAL",
      clarificationRequired: true,
      reply: ta
        ? `இரண்டு கல்லூரிகளின் வரலாற்று கட்-ஆஃப்பை ஒப்பிட, எந்தப் பாடப்பிரிவை (எ.கா. CSE, ECE, ME) ஒப்பிட வேண்டும் என்பதைக் குறிப்பிடுங்கள்; ஒரு பிரிவை முழுக் கல்லூரிக்கும் பிரதிநிதியாக எடுக்க முடியாது.\n${lines.join("\n")}`
        : `To compare historical cutoffs between two colleges, please specify which engineering programme you want to compare; no single branch can represent an entire college.\n${lines.join("\n")}`,
      updatedContext: { options, kind: "C05_HISTORICAL" },
      evidenceCategories: ["VERIFIED"],
    };
  }

  // Build the structured 6-part mobile-friendly bilingual comparison
  const sections: string[] = [];
  const optionLabel = (opt: MentorComparisonOptionState): string => {
    const parts: string[] = [];
    if (opt.collegeCode) {
      const meta = COHORT_300_METADATA[opt.collegeCode];
      const off = opt.branchCode ? repository.getGovernedOffering(opt.collegeCode, opt.branchCode) : undefined;
      parts.push(meta ? `${meta.name} (${meta.code}, ${meta.district} — ${formatInstitutionType(meta.type, language)})` : `College ${opt.collegeCode}`);
      if (opt.branchCode) {
        const descriptor = off ? describeProgrammeVariant(off.programmeName, meta?.type) : null;
        parts.push(
          off && descriptor
            ? `${off.programmeName} (${off.programmeCode})${formatProgrammeVariantTag(descriptor, language)}`
            : `${formatM9BranchLabel(opt.branchCode, language)} (${ta ? "பட்டியலில் இல்லை" : "not listed in governed offerings"})`
        );
      }
    } else {
      if (opt.institutionType) parts.push(formatInstitutionType(opt.institutionType, language));
      if (opt.branchCode) parts.push(formatM9BranchLabel(opt.branchCode, language));
    }
    return parts.join(" — ");
  };

  // 1. Identify all compared options (A, B, C, ...)
  const optLabels = options.map((opt) => optionLabel(opt));
  const rankingNeutrality = /\b(?:best|better|rank|ranking|winner|#1|guarantee)\b|சிறந்தது|உறுதி/i.test(q)
    ? ta
      ? " (குறிப்பு: இது நடுநிலையான ஒப்பீடு மட்டுமே — தரவரிசை அல்லது சேர்க்கை உத்தரவாதம் அல்ல.)"
      : " (Note: This is a neutral comparison only — not a college ranking or admission guarantee.)"
    : "";
  const optionBullets = optLabels.map((lbl, idx) => {
    const letter = String.fromCharCode(65 + idx);
    return ta ? `• விருப்பம் ${letter}: ${lbl}` : `• Option ${letter}: ${lbl}`;
  });
  sections.push(
    ta
      ? `1. ஒப்பிடப்படும் விருப்பங்கள் (${optLabels.join(" vs ")}):${rankingNeutrality}\n${optionBullets.join("\n")}`
      : `1. Options compared (${optLabels.join(" vs. ")}):${rankingNeutrality}\n${optionBullets.join("\n")}`
  );

  // 2. Explain important differences (Branch-level, College-level, or Regular vs SS)
  const diffParts: string[] = [];
  if (isRegularVsSS) {
    diffParts.push(getOfficialKnowledgeText("K05", language));
    diffParts.push(
      ta
        ? "பாடத்திட்டம் குறித்த சரிபார்ப்பு: Regular மற்றும் (SS) பிரிவுகள் பெரும்பாலும் ஒரே அடிப்படைத் துறைப் பெயரைக் கொண்டிருந்தாலும், பாடத்திட்ட மாற்றங்கள், வகுப்பு நேரங்கள், ஆய்வக ஏற்பாடுகள் மற்றும் கட்டண வேறுபாடு ஆகியவற்றைக் கல்லூரியின் நடப்பு அதிகாரப்பூர்வ அறிவிப்பில் நேரடியாகச் சரிபார்க்கவும்."
        : "Syllabus & schedule check: Even where Regular and (SS) streams share the same base discipline name, do not assume identical syllabi, lab access, class schedules, or fee structures — verify directly with the college's current official circular."
    );
  }
  const sameBaseDiscipline = Boolean(
    opt1!.branchCode &&
      opt2!.branchCode &&
      (() => {
        const o1 = opt1!.collegeCode
          ? repository.getGovernedOffering(opt1!.collegeCode, opt1!.branchCode!)
          : repository.getAllGovernedOfferings().find((o) => o.programmeCode === opt1!.branchCode);
        const o2 = opt2!.collegeCode
          ? repository.getGovernedOffering(opt2!.collegeCode, opt2!.branchCode!)
          : repository.getAllGovernedOfferings().find((o) => o.programmeCode === opt2!.branchCode);
        return Boolean(o1 && o2 && normalizeBaseProgrammeName(o1.programmeName) === normalizeBaseProgrammeName(o2.programmeName));
      })()
  );
  if (differentBranches && (!isRegularVsSS || !sameBaseDiscipline)) {
    const seenDiffBranches = new Set<string>();
    for (const opt of options) {
      if (!opt.branchCode || seenDiffBranches.has(opt.branchCode)) continue;
      seenDiffBranches.add(opt.branchCode);
      diffParts.push(
        `• ${formatM9BranchLabel(opt.branchCode, language)}: ${extractBranchSummary(opt.branchCode, language, opt.collegeCode, repository)}`
      );
    }
    diffParts.push(
      ta
        ? "பாடத்திட்ட எச்சரிக்கை: மேலே உள்ளவை பொதுவான பாடப்பிரிவு விளக்கங்கள் மட்டுமே; தன்னாட்சி (Autonomous) கல்லூரிகள் அண்ணா பல்கலைக்கழக R2025 பொதுப் பாடத்திட்டத்திலிருந்து மாறுபட்ட தனிப் பாடத்திட்டம் மற்றும் ஆய்வக அமைப்பைப் பின்பற்றலாம்."
        : "Curriculum boundary: These are general branch overviews, not college-specific syllabi; Autonomous institutions frame their own syllabi and lab structure and should not be assumed identical to Anna University's affiliated R2025 syllabus."
    );
  } else if (differentColleges && distinctColleges.size >= 2) {
    const listedInsts = [...distinctColleges]
      .map((code) => COHORT_300_METADATA[code])
      .filter((m): m is NonNullable<typeof m> => Boolean(m))
      .map((m) => `${m.name} (${m.code}, ${m.district}, ${formatInstitutionType(m.type, language)})`);
    if (listedInsts.length >= 2) {
      diffParts.push(
        ta
          ? `இவை தனித்தனி TNEA கல்லூரிகள்: ${listedInsts.join(" மற்றும் ")}. கல்லூரி வகையை மட்டுமே வைத்து கல்வித் தரம் அல்லது கட்டணத்தை ஊகிக்க வேண்டாம்.`
          : `These are distinct TNEA institutions: ${listedInsts.join(", ")}. Do not infer teaching quality or exact fees from institution type alone.`
      );
    }
  } else if (distinctInstTypes.size > 1) {
    const typesText = [...distinctInstTypes].map((t) => formatInstitutionType(t, language)).join(" vs. ");
    diffParts.push(
      ta
        ? `கல்லூரி வகை வேறுபாடு: ${typesText} — நிதி அமைப்பு, கட்டண வரம்பு மற்றும் வளாக வசதிகள் கல்லூரி வாரியாக மாறும்; வகையை மட்டுமே வைத்துத் தரத்தை ஊகிக்கக் கூடாது.`
        : `Institution-type difference: ${typesText} — funding structure, fee schedules, and campus facilities vary by institution; never infer quality from college type alone.`
    );
  }
  if (diffParts.length > 0) {
    sections.push(
      ta ? `2. முக்கிய வேறுபாடுகள்:\n${diffParts.join("\n")}` : `2. Key differences:\n${diffParts.join("\n")}`
    );
  }

  // 3. Verified comparison facts (directory availability, official website, and C05 T03 historical comparison)
  const factLines: string[] = [];
  const uniqueCollegeCodes = [...new Set(options.flatMap((o) => (o.collegeCode ? [o.collegeCode] : [])))];
  for (const opt of options) {
    if (!opt.collegeCode) continue;
    const meta = COHORT_300_METADATA[opt.collegeCode];
    if (!meta) continue;
    const websiteUrl = getApprovedCollegeFields(opt.collegeCode)?.officialWebsite?.href ?? null;
    const sitePart = websiteUrl
      ? ta
        ? `இணையதளம்: ${websiteUrl}`
        : `Official website: ${websiteUrl}`
      : ta
        ? "அதிகாரப்பூர்வ இணையதளம் தரவில் இல்லை"
        : "Official website not listed in governed metadata";
    const availPart = opt.branchCode
      ? repository.getGovernedOffering(opt.collegeCode, opt.branchCode)
        ? ta
          ? `${opt.branchCode} பட்டியலில் உள்ளது`
          : `${opt.branchCode} listed`
        : ta
          ? `${opt.branchCode} ஆளுகைப் பட்டியலில் இல்லை`
          : `${opt.branchCode} NOT listed in governed offerings`
      : "";
    factLines.push(`• ${meta.name} (${meta.code}) — ${meta.district}, ${formatInstitutionType(meta.type, language)}${availPart ? ` | ${availPart}` : ""} | ${sitePart}`);
    const instLine = input.includeInstitutionalSnapshots === false ? null : buildInstitutionalSummaryLine(opt.collegeCode, language);
    if (instLine) factLines.push(instLine);
  }

  // C01 explicit directory-listing summary when two colleges are compared for the same branch
  if (sameBranch && opt1!.branchCode && uniqueCollegeCodes.length >= 2) {
    const bLabel = formatM9BranchLabel(opt1!.branchCode, language);
    const listedCols = uniqueCollegeCodes
      .filter((code) => Boolean(repository.getGovernedOffering(code, opt1!.branchCode!)))
      .map((code) => `${COHORT_300_METADATA[code]?.name ?? code} (${code})`);
    const unlistedCols = uniqueCollegeCodes
      .filter((code) => !repository.getGovernedOffering(code, opt1!.branchCode!))
      .map((code) => `${COHORT_300_METADATA[code]?.name ?? code} (${code})`);
    factLines.push(
      ta
        ? `ஆளுகைப்பட்ட படிப்புப் பட்டியலில் ${bLabel}${listedCols.length ? ` ${listedCols.join(", ")}-இல் உள்ளது` : " எதிலும் இல்லை"}${unlistedCols.length ? `; ${unlistedCols.join(", ")}-இல் பட்டியலிடப்படவில்லை` : ""}.`
        : `The governed programme directory lists ${bLabel}${listedCols.length ? ` at ${listedCols.join(" and ")}` : " at neither college"}${unlistedCols.length ? `; it does not list this programme at ${unlistedCols.join(" and ")}` : ""}.`
    );
  }

  // C05 Historical Admission Comparison (reusing T03 retrieval + incompatible dimension protection)
  let persistedQuota: QuotaStream | undefined = inheritedQuota;
  let persistedYears: readonly number[] | undefined = inheritedYears;
  let persistedRounds: readonly AllotmentRound[] | undefined = inheritedRounds;
  let historicalSummaries: { readonly text: string; readonly status: MentorEvidenceStatus }[] | undefined;
  if (isHistorical && uniqueCollegeCodes.length > 0 && options.some((o) => Boolean(o.branchCode))) {
    const yearParse = extractRequestedYears(q, repository.getAvailableYears());
    const activeYears = yearParse.explicit
      ? yearParse.years
      : inheritedYears && inheritedYears.length > 0
        ? inheritedYears
        : yearParse.years;
    persistedYears = activeYears;
    const hasExplicitQuotaCue =
      /(?:7\.5\s*%?|government[- ]school\s+quota|govt\.?\s*school\s+quota|general\s+academic|open\s+competition|அரசுப்?\s*பள்ளி\s*ஒதுக்கீடு|பொதுக்?\s*கல்வி)/i.test(
        q
      );
    const quotas: readonly QuotaStream[] =
      !hasExplicitQuotaCue && isFollowUpSwap && inheritedQuota
        ? [inheritedQuota]
        : extractAllQuotas(q);
    if (quotas.length === 1) {
      persistedQuota = quotas[0];
    }
    const communities = extractAllCommunities(q);
    const incompatibleDimensions = quotas.length > 1 || communities.length > 1;
    if (incompatibleDimensions) {
      factLines.push(
        ta
          ? "எச்சரிக்கை (பொருந்தாத பரிமாணங்கள்): வெவ்வேறு ஒதுக்கீடுகள் (General vs 7.5%) அல்லது வெவ்வேறு சமூகப் பிரிவுகளை ஒரே கட்-ஆஃப் எண்ணாக இணைக்க முடியாது; ஒவ்வொரு பிரிவும் தனித்தனியே கீழே காட்டப்படுகிறது."
          : "Dimension compatibility notice: Different quotas (General vs. 7.5%) or different community categories cannot be combined into a single cutoff; each compatible bucket is shown separately below."
      );
    }

    const optBuckets: { parts: string[]; hasVerified: boolean; hasHeld: boolean; hasUnavailable: boolean }[] =
      options.map(() => ({ parts: [], hasVerified: false, hasHeld: false, hasUnavailable: false }));
    for (const quota of quotas) {
      const parsedRounds: readonly AllotmentRound[] | "ALL" = extractRequestedRounds(q, quota);
      const rounds: readonly AllotmentRound[] | "ALL" =
        parsedRounds === "ALL" && inheritedRounds && inheritedRounds.length > 0 && !/\ball\s+rounds?\b|எல்லா\s*சுற்று/i.test(q)
          ? inheritedRounds
          : parsedRounds;
      if (rounds !== "ALL") persistedRounds = rounds;
      for (const [optIdx, opt] of options.entries()) {
        if (!opt.collegeCode || !opt.branchCode) continue;
        const govQuery = {
          collegeCodes: [opt.collegeCode],
          programmeCodes: [opt.branchCode],
          years: activeYears,
          unsupportedYears: yearParse.unsupportedYears,
          rounds,
          quota,
          communities,
          communityExplicit: communities.length > 0,
          language,
        };
        const res = retrieveGovernedHistoricalRecords(govQuery, repository);
        factLines.push(formatGovernedHistoricalReply(res, govQuery));
        const bucket = optBuckets[optIdx]!;
        if (res.heldNotices.length > 0) {
          bucket.hasHeld = true;
        } else if (res.records.length > 0) {
          bucket.hasVerified = true;
          const qTag = quota === "GOVT_SCHOOL_7_5" ? "7.5%" : "";
          const grouped = new Map<string, string[]>();
          for (const rec of res.records) {
            const label = `${rec.year} ${formatRoundTag(rec.round)}${qTag ? ` ${qTag}` : ""}`;
            const list = grouped.get(label) ?? [];
            list.push(`${rec.community} ${rec.derivedMinimumMark.toFixed(2)}`);
            grouped.set(label, list);
          }
          for (const [label, vals] of grouped.entries()) {
            const shownVals = vals.slice(0, 4).join(" · ");
            const extra = vals.length > 4 ? ` (+${vals.length - 4})` : "";
            bucket.parts.push(`${label}: ${shownVals}${extra}`);
          }
        } else {
          bucket.hasUnavailable = true;
        }
      }
    }
    if (optBuckets.some((b) => b.hasVerified || b.hasHeld || b.hasUnavailable)) {
      historicalSummaries = optBuckets.map((b, idx) => {
        const opt = options[idx]!;
        if (!opt.collegeCode || !opt.branchCode) {
          return {
            text: ta ? "ஆண்டு/சுற்று/பிரிவுடன் ஒப்பிடவும்" : "Compare by year, round and category separately",
            status: "unknown" as const,
          };
        }
        if (b.hasHeld) {
          return {
            text: ta ? "அதிகாரப்பூர்வ மறுஆய்வுக்காக நிறுத்திவைக்கப்பட்டுள்ளது" : "Held for official review",
            status: "held" as const,
          };
        }
        if (b.hasVerified && b.parts.length > 0) {
          const shown = b.parts.slice(0, 3).join("; ");
          const extra = b.parts.length > 3 ? (ta ? ` (+${b.parts.length - 3} மேலும்)` : ` (+${b.parts.length - 3} more)`) : "";
          return {
            text: `${shown}${extra}`,
            status: "verified" as const,
          };
        }
        return {
          text: ta ? "இந்த வடிகட்டலுக்கு சரிபார்க்கப்பட்ட பதிவு இல்லை" : "No approved observation for this exact filter",
          status: "unknown" as const,
        };
      });
    }
  }

  if (factLines.length > 0) {
    sections.push(
      ta ? `3. சரிபார்க்கப்பட்ட ஒப்பீட்டுத் தகவல்கள்:\n${factLines.join("\n")}` : `3. Verified comparison facts:\n${factLines.join("\n")}`
    );
  }

  // Keep an explicitly requested learning explanation alongside institution
  // facts. This is general branch guidance and does not claim a college-specific
  // syllabus, lab, internship, or outcome.
  const asksLearningDetails =
    /\b(?:what\s+(?:(?:would|will|do)\s+(?:i|students?)\s+(?:learn|study)|(?:i|students?)\s+(?:would|will|do)\s+(?:learn|study)|subjects?|coursework)|learn(?:ing)?\s+differences?|curriculum\s+differences?|explain\s+(?:the\s+)?(?:learning|subjects?))\b|என்ன\s*(?:கற்ப|படிப்ப)|எந்தப்?\s*பாடங்கள்|கற்றல்\s*வேறுபாடு|பாடத்திட்ட\s*வேறுபாடு/i.test(q);
  const learningBranches = [...new Set(options.flatMap((o) => (o.branchCode ? [o.branchCode] : [])))];
  const educationalTradeOffs = asksLearningDetails && learningBranches.length > 0
    ? [
        ...(ta ? ["பொதுப் பாடப்பிரிவு வழிகாட்டல் (கல்லூரி-குறிப்பிட்ட பாடத்திட்டம் அல்ல):"] : ["General branch learning (not a college-specific syllabus):"]),
        ...learningBranches.map((code) => `• ${formatM9BranchLabel(code, language)}: ${extractBranchSummary(code, language)}`),
        ...(ta
          ? ["சரியான செமஸ்டர் பாடங்கள் மற்றும் ஆய்வக அணுகலை ஒவ்வொரு கல்லூரியின் நடப்பு அதிகாரப்பூர்வ பாடத்திட்டத்தில் சரிபார்க்கவும்."]
          : ["Verify exact semester subjects and lab access in each college's current official syllabus."]),
      ].join("\n")
    : null;
  if (educationalTradeOffs) {
    sections.push(ta ? `கூடுதல் பாடப்பிரிவு கற்றல்:\n${educationalTradeOffs}` : `Additional branch learning:\n${educationalTradeOffs}`);
  }

  // 4. Balanced trade-offs & Student-centred considerations (C07)
  const prefNote = STUDENT_PREFERENCE_RE.test(q)
    ? ta
      ? "உங்கள் விருப்பங்கள்/சூழலைப் பொறுத்து: உங்களுக்குப் பிடித்த பாடங்கள், நடைமுறைக் கற்றல் பாணி, குடும்பத்தின் 4-ஆண்டு மொத்தச் செலவு வரம்பு, தினசரிப் பயணம்/விடுதி வசதி மற்றும் நீண்டகால இலக்கு ஆகியவற்றை இரு விருப்பங்களுக்கும் சமமாகப் பொருத்திப் பாருங்கள்."
      : "Relating to your preferences: weigh your preferred subjects, hands-on vs. theoretical learning style, 4-year family affordability, daily commute/hostel comfort, and career/higher-study goals equally across both options."
    : ta
      ? "சமநிலையான பரிசீலனை (இது தரவரிசை அல்ல): இரு விருப்பங்களுக்கும் தனித்தனி பலங்களும் வரம்புகளும் உள்ளன — உங்களுக்குப் பிடித்த பாடப்பிரிவு ஆர்வம், 4-ஆண்டு மொத்தச் செலவு, இருப்பிடம்/பயணம் மற்றும் பாடத்திட்ட ஆழம் ஆகியவற்றை ஒப்பிட்டு உங்கள் சொந்த முன்னுரிமையை முடிவு செய்யுங்கள்."
      : "Balanced trade-offs (not a ranking): each option carries distinct academic and practical trade-offs — compare your genuine subject interest, 4-year total affordability, location/commute, and curriculum depth before setting your own priority.";
  sections.push(ta ? `4. சமநிலையான பரிசீலனைகள்:\n${prefNote}` : `4. Balanced trade-offs:\n${prefNote}`);

  // 5. Evidence-aware missing/conflicting/expired guidance + practical verification steps (C06)
  const assessments = uniqueCollegeCodes.map((code) => ({
    code,
    name: COHORT_300_METADATA[code]?.name ?? code,
    assessment: assessInstitutionalEvidence(code, language),
    gaps: getSourceGapNotes(code),
  }));
  const evidenceGapNotes = assessments
    .filter((a) => a.assessment.state !== "COMPLETE")
    .map((a) => {
      const reasons: string[] = [];
      if (a.assessment.expiredItems.length > 0) reasons.push(...a.assessment.expiredItems);
      if (a.assessment.conflictedItems.length > 0) reasons.push(...a.assessment.conflictedItems);
      if (a.assessment.missingItems.length > 0) reasons.push(...a.assessment.missingItems);
      if (a.gaps.length > 0 && a.assessment.missingItems.length > 0) {
        const gc = a.gaps[0]!.gapCode;
        const gapCodeLabel = gc === "SCANNED_IMAGE_PDF_NEEDS_OCR"
          ? (ta ? "ஸ்கேன் PDF/OCR நிலுவை" : "scanned PDF awaiting OCR")
          : gc === "NO_AMOUNT_IN_PUBLISHED_NOTICE"
            ? (ta ? "அறிவிப்பில் கட்டண எண்கள் இல்லை (போர்டல் உள்நுழைவு)" : "published notice lists deadline only (portal login required)")
            : gc === "INACCESSIBLE_SSL_DH_KEY_TOO_SMALL" || gc === "INACCESSIBLE_SSL"
              ? (ta ? "இணையதள TLS வரம்பு" : "official portal TLS restriction")
              : gc === "NON_ENGINEERING_NIRF_PDF"
                ? (ta ? "பொறியியல் அல்லாத NIRF PDF மட்டுமே உள்ளது" : "only non-Engineering NIRF PDF published")
                : (ta ? "முதன்மை PDF அணுகப்படவில்லை" : "primary PDF not yet accessible");
        reasons.push(gapCodeLabel);
      }
      return `${a.name} (${a.code}) [${a.assessment.state}]: ${reasons.join("; ")}`;
    });

  const epistemicLegend = input.includeInstitutionalSnapshots === false
    ? ta
      ? "ஆதார நிலை: பட்டியலில் உள்ள படிப்புகள் ஆளுகை செய்யப்பட்ட தரவுடன் ஒப்பிடப்பட்டவை; பொதுக் கல்வி விளக்கங்கள் தனியாகக் குறிக்கப்பட்டுள்ளன; கிடைக்காத கல்லூரி விவரங்கள் தெரியாதவையாகவே வைக்கப்பட்டுள்ளன."
      : "Evidence status: programme listings are checked against governed directory data; general educational explanations are labelled separately; unavailable college-specific details remain unknown."
    : ta
      ? "தகவல் நம்பகத்தன்மை அடுக்குகள்: (1) அரசு சரிபார்த்தவை (TNEA 2026 கையேடு), (2) ஒழுங்குமுறை சுய-சமர்ப்பிப்பு (NIRF DCS — கல்லூரி-அளவில் மட்டுமே), (3) நிறுவனத் தகவல் (அதிகாரப்பூர்வ இணையதளம்/சுற்றறிக்கை), (4) பொதுக் கல்வி வழிகாட்டுதல், (5) சரிபார்க்கப்படாதவை / காலாவதியானவை."
      : "Evidence labels: (1) govt-verified (TNEA 2026 booklet), (2) regulatory-submitted (NIRF DCS self-submitted, institution-wide only), (3) institution-reported (official website/circular), (4) general educational knowledge, (5) unavailable / expired / held.";

  const gapSectionBody = input.includeInstitutionalSnapshots === false
    ? ta
      ? `${epistemicLegend}\n• கட்டணம், வேலைவாய்ப்பு, ஆய்வகங்கள், பயிற்சி மற்றும் விடுதி விவரங்களைத் துறை அல்லது கல்லூரியின் தற்போதைய அதிகாரப்பூர்வப் பக்கத்தில் சரிபார்க்கவும். அவற்றை ஒப்பிடும்போது ஆதார ஆண்டு, துறை வரம்பு மற்றும் கணக்கிடப்பட்ட மாணவர் தொகுதி தெளிவாக உள்ளதா எனப் பாருங்கள்.`
      : `${epistemicLegend}\n• Verify fees, placements, laboratories, internships and hostel details on the current official college or department pages. When comparing published outcomes, check the source year, department scope and which student cohort was counted.`
    : ta
    ? `${epistemicLegend}\n${evidenceGapNotes.length > 0 ? `• நிலைக் குறிப்புகள்: ${evidenceGapNotes.join(" | ")}\n` : ""}• ஏன் இது முக்கியம்: நிறுவனத் தரம் என்பது துறைவாரியான பாடத்திட்டம், ஆய்வக அணுகல், 4-ஆண்டு முழுச் செலவு (விடுதி + உணவு + பேருந்து) மற்றும் நடுநிலைச் சம்பளம் (Median — அதிகபட்ச சம்பளம் அல்ல) ஆகியவற்றைப் பொறுத்தது.\n• நடைமுறைச் சரிபார்ப்பு: (அ) 4-ஆண்டு எழுத்துப்பூர்வ கட்டணப் பட்டியல், (ஆ) nbaind.org / naac.gov.in-இல் நடப்பு அங்கீகாரம், (இ) துறைவாரியான வேலைவாய்ப்பு/NIRF அறிக்கை, (ஈ) விடுதி/பயணம் மற்றும் உதவித்தொகைப் பொருத்தம்.\n• அடுத்த கேள்விகள்: "இந்தக் கல்லூரிகளின் கடந்த 3 ஆண்டு கட்-ஆஃப் ஒப்பிடு", "முதல் பட்டதாரி / 7.5% உதவித்தொகை பொருந்துமா?", அல்லது "பாடத்திட்ட வேறுபாடுகள் என்ன?" எனக் கேட்கலாம்.`
    : `${epistemicLegend}\n${evidenceGapNotes.length > 0 ? `• Status notes: ${evidenceGapNotes.join(" | ")}\n` : ""}• Why these factors matter: compare curriculum depth, hands-on lab access, 4-year total out-of-pocket cost (tuition + hostel + mess + transport), and median salary (not headline highest package).\n• Practical verification steps: (a) request a written 4-year fee circular, (b) check live accreditation validity on nbaind.org / naac.gov.in, (c) ask each department for branch-wise placement vs. higher-study counts, (d) confirm hostel/commute and applicable fee-waiver schemes.\n• Helpful follow-ups: ask "Compare 2024–2026 cutoffs for these options", "How does First Graduate or 7.5% quota affect fees?", or "Compare core subjects and higher-study paths".`;

  sections.push(
    ta
      ? `5. இங்கு சரிபார்க்கப்படாதவை மற்றும் ஆதார நிலை:\n${gapSectionBody}`
      : `5. Unknown / unverified here & evidence status:\n${gapSectionBody}`
  );

  // 6. Practical next steps
  sections.push(
    ta
      ? "6. அடுத்த நடைமுறைப் படிகள்: கீழே உள்ள கல்லூரி விவரங்களைத் திறந்து அதிகாரப்பூர்வ இணையதளப் பாடத்திட்டத்தை ஒப்பிடுங்கள்; 2024–2026 முந்தைய ஒதுக்கீட்டுத் தரவை Choice Planner-ல் சரிபார்த்து உங்கள் விருப்பப் பட்டியலை நீங்களே வரிசைப்படுத்துங்கள்."
      : "6. Practical next steps: Open the governed college details below to review official websites and syllabi, inspect 2024–2026 historical observations in the Choice Planner, and set your own preference order."
  );

  return {
    handled: true,
    kind,
    reply: sections.join("\n\n"),
    presentation: buildComparisonPresentation(
      options,
      language,
      educationalTradeOffs ? [educationalTradeOffs] : [],
      historicalSummaries,
      repository,
    ),
    updatedContext: {
      options,
      kind,
      ...(persistedQuota ? { quota: persistedQuota } : {}),
      ...(persistedYears && persistedYears.length > 0 ? { years: persistedYears } : {}),
      ...(persistedRounds && persistedRounds.length > 0 ? { rounds: persistedRounds } : {}),
    },
    actions: buildCollegeActions(uniqueCollegeCodes, language),
    evidenceCategories: ["VERIFIED", "GENERAL_GUIDANCE", "UNKNOWN"],
  };
}
