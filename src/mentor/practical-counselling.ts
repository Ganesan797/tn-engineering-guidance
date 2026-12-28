/**
 * M11-T05 — Reusable Practical Counselling Decision Support Engine.
 *
 * Reuses existing OFFICIAL_TNEA_KNOWLEDGE (K01–K12) and deterministic Choice
 * Auditor invariants (DUPLICATE_OPTION, LOOK_ALIKE_CODE, UPWARD_MOVEMENT_INVERSION)
 * without introducing any parallel knowledge store or auto-reordering choices.
 *
 * Closes / advances T01 gaps:
 * - GAP-03: Friendly, accurate handling of unblocked scholarship/eligibility &
 *           choice-order strategy queries.
 * - GAP-04B: Prevents "cutoff"/"round" keyword hijacking on procedural rules
 *           (CBSE normalization, improvement marks, missed deadlines, supplementary
 *           counselling, post-allotment joining).
 * - GAP-08: Pre-lock shortlist review checklist + suppresses stale activeSearch
 *           filter chips on pure counselling/procedural intents.
 * - GAP-09: Emits relevant allowlisted MentorSiteAction chips on practical replies.
 */
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import { COHORT_300_METADATA } from "../m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";
import type { CommunityCategory } from "../m5/types.ts";
import {
  extractRequestedRounds,
  extractRequestedYears,
  formatGovernedHistoricalReply,
  retrieveGovernedHistoricalRecords,
} from "./governed-admission-retrieval.ts";
import { detectM9EducationalBranchCodes, detectM9ExplicitCollegeCodes } from "./m9-handoff.ts";
import { completeRequestedOfficialKnowledge, extractRequestedKnowledgeUnitIds, getOfficialKnowledgeText, type OfficialKnowledgeId } from "./official-tnea-knowledge.ts";
import { toNormalizedMentorText } from "./tamil-language-aliases.ts";
import type { MentorHistoricalContext, MentorSiteAction } from "./types.ts";

export type PracticalCounsellingIntent =
  | "CHOICE_ORDER_BACKUP_TRAP"
  | "CHOICE_FILLING_STRATEGY"
  | "PRE_LOCK_CHECKLIST"
  | "CHOICE_AUDIT_EXPLANATION"
  | "LOOK_ALIKE_DISAMBIGUATION"
  | "SEVEN_POINT_FIVE_R1_SPARSITY"
  | "HISTORICAL_7_5_EXPLORATION"
  | "LOW_CUTOFF_AND_ALTERNATIVES"
  | "PARENT_STUDENT_CONFLICT"
  | "POST_ALLOTMENT_AND_MISSED_DEADLINE"
  | "AIDED_VS_SS_PLACEMENT_CHECK"
  | "AFFORDABILITY_AND_SCHOLARSHIPS"
  | "OFFICIAL_RULE_GUIDANCE";

export interface PracticalCounsellingResult {
  readonly handled: boolean;
  readonly intent: PracticalCounsellingIntent;
  readonly reply: string;
  readonly actions: readonly MentorSiteAction[];
  readonly followUps: readonly string[];
  readonly suppressStaleSearchActions: boolean;
  readonly evidenceCategories: readonly ("VERIFIED" | "GENERAL_GUIDANCE" | "UNKNOWN")[];
  readonly updatedHistoricalContext?: MentorHistoricalContext | null;
}

function guideAction(ta: boolean, label?: string): MentorSiteAction {
  return {
    actionKind: "SHOW_OFFICIAL_GUIDANCE",
    canonicalIds: { guideSlug: "tnea-counselling" },
    payload: { tab: "counselling" },
    displayLabel: label ?? (ta ? "கலந்தாய்வு வழிகாட்டியைத் திறக்கவும் →" : "Open Counselling Guide →"),
    requiresConfirmation: false,
    validationResult: "VALID",
  };
}

function shortlistAction(ta: boolean): MentorSiteAction {
  return {
    actionKind: "OPEN_SHORTLIST",
    canonicalIds: {},
    payload: { tab: "shortlist" },
    displayLabel: ta ? "எனது விருப்பப் பட்டியலைப் பார்க்கவும் →" : "Open My Shortlist →",
    requiresConfirmation: false,
    validationResult: "VALID",
  };
}

function officialPortalAction(ta: boolean): MentorSiteAction {
  return {
    actionKind: "OPEN_OFFICIAL_SOURCE",
    canonicalIds: { guideSlug: "tnea-portal" },
    payload: { url: "https://www.tneaonline.org/" },
    displayLabel: ta ? "அதிகாரப்பூர்வ TNEA தளம் (tneaonline.org) ↗" : "Official TNEA portal (tneaonline.org) ↗",
    requiresConfirmation: false,
    validationResult: "VALID",
  };
}

function isLowCutoffOrAlternativeQuery(q: string): boolean {
  // Let router.ts's deterministic Diploma/Lateral Entry scope boundary handle direct
  // "does TNEA have lateral entry for diploma holders?" questions.
  if (/\b(?:diploma|lateral\s+entry)\b|டிப்ளமோ|லேட்டரல்\s*என்ட்ரி/i.test(q) && /\b(?:tnea\s+la\s+irukka|through\s+tnea|in\s+tnea)\b/i.test(q) && !/\b(?:low\s+cutoff|alternative|other\s+than|instead|worried)\b|குறைந்த|மாற்று|வேற\s*நல்ல/i.test(q)) {
    return false;
  }
  const asksAlternatives =
    /\b(?:alternative\s+pathways?|other\s+(?:than|options?\s+besides)\s+engineering|diploma\s+lateral|lateral\s+entry|b\.?\s*sc\.?\s*(?:cs|computer|it)|allied\s+health|polytechnic|without\s+engineering|instead\s+of\s+engineering|not\s+sure\s+about\s+engineering|low\s+cutoff)\b|மாற்றுப்?\s*படிப்பு|வேறு\s*என்ன\s*படிக்கலாம்|வேற\s*நல்ல\s*படிப்பு|டிப்ளமோ|பாலிடெக்னிக்|குறைந்த\s*கட்-?ஆஃப்|கட்-?ஆஃப்\s*ரொம்ப\s*கம்மி|இன்ஜினியரிங்.*(?:பதிலா|சரியா\s*வருமா)|engineering[- ]?(?:க்கு|ku)\s*பதிலா/i.test(q);
  if (asksAlternatives) return true;
  // Detect explicit low numeric cutoff (< 140) with anxiety / "what options" phrasing
  const m = q.match(/\b(1[0-3]\d(?:\.\d+)?|[7-9]\d(?:\.\d+)?)\b/);
  if (m && /\b(?:cutoff|cut[- ]?off|mark|marks|score|mbc|bc|bcm|sc|sca|st|oc)\b|கட்-?ஆஃப்|மதிப்பெண்/i.test(q)) {
    const anxiousOrPathway =
      /\b(?:worried|scared|anxious|low|options?|what\s+(?:can|should)\s+i|alternative|other|diploma|anything|possible)\b|கவலை|பயம்|பயமா|குறைவ|கம்மி|வேற\s*(?:என்ன|நல்ல)|சரியா\s*வருமா|வாய்ப்பு|என்ன\s*செய்யலாம்/i.test(q);
    if (anxiousOrPathway) return true;
  }
  return false;
}

function isChoiceFillingStrategyQuery(q: string): boolean {
  return (
    /\b(?:how\s+many\s+(?:colleges?|choices?|options?)|minimum\s+choices?|maximum\s+choices?|too\s+few\s+choices?|few\s+choices?|choice\s+filling.*(?:count|how\s+many|limit|few|minimum|max))\b/i.test(q) ||
    (/(?:choice\s*filling|விருப்பப்?\s*பதிவு|சாய்ஸ்\s*ஃபில்லிங்)/i.test(q) &&
      /(?:எத்தனை|குறைவா|குறைவாக|அதிகபட்சம்|வரம்பு|என்ன\s*ஆகும்|how\s+many|too\s+few|few)/i.test(q))
  );
}

function isSevenPointFiveR1SparsityQuery(q: string): boolean {
  const asksMissingObs =
    /\b(?:missing|blank|empty|not\s+shown|no\s+(?:20\d\d\s+)?(?:round\s*[123]\s+)?cut[- ]?off|why\s+is\s+there\s+no|why\s+(?:doesn't|does\s+not|isn't|is\s+not).{0,30}(?:show|cutoff)|kaatala|kaattala|seat\s+illa|arthama)\b|காட்ட(?:ல|வில்லை)|ஏன்\s*காட்ட|சீட்\s*இல்ல|அர்த்தமா/i.test(q);
  if (!asksMissingObs) return false;
  const hasHistoricalAnchor =
    /(?:7\.5|govt\.?\s*school|government\s*school|அரசுப்?\s*பள்ளி|\b(?:round\s*[123]|r[123]|2024|2025|2026|cut[- ]?off)\b|முதல்\s*சுற்று|சுற்று\s*[- ]?[123]|கட்-?ஆஃப்)/i.test(q);
  return hasHistoricalAnchor;
}

const TAMIL_DISTRICT_EXTRACTOR: readonly { readonly district: string; readonly re: RegExp }[] = [
  { district: "Chennai", re: /\b(?:chennai|madras)\b|சென்னை/i },
  { district: "Coimbatore", re: /\b(?:coimbatore|kovai|cbe)\b|கோவை|கோயம்புத்தூர(?:்|ில்|ுக்கு|ில)?/i },
  { district: "Madurai", re: /\bmadurai\b|மதுரை/i },
  { district: "Tiruchirappalli", re: /\b(?:tiruchirappalli|trichy)\b|திருச்சி/i },
  { district: "Salem", re: /\bsalem\b|சேல(?:ம்|த்தில்|த்திற்கு|த்த)/i },
  { district: "Erode", re: /\berode\b|ஈரோ(?:டு|ட்டில்|ட்ட)/i },
  { district: "Vellore", re: /\bvellore\b|வேலூர(?:்|ில்|ுக்கு)?/i },
  { district: "Thanjavur", re: /\bthanjavur\b|தஞ்சாவூர(?:்|ில்|ுக்கு)?/i },
  { district: "Tirunelveli", re: /\b(?:tirunelveli|nellai)\b|திருநெல்வேலி/i },
  { district: "Kanchipuram", re: /\b(?:kanchipuram|kancheepuram)\b|காஞ்சிபுர(?:ம்|த்தில்|த்த)/i },
  { district: "Chengalpattu", re: /\bchengalpattu\b|செங்கல்பட்(?:டு|டில்|ட)/i },
  { district: "Dindigul", re: /\bdindigul\b|திண்டுக்கல(?:்|லில்|ல)?/i },
  { district: "Namakkal", re: /\bnamakkal\b|நாமக்கல(?:்|லில்|ல)?/i },
  { district: "Villupuram", re: /\b(?:viluppuram|villupuram)\b|விழுப்புர(?:ம்|த்தில்|த்த)/i },
  { district: "Thoothukudi", re: /\bthoothukudi\b|தூத்துக்குடி/i },
  { district: "Krishnagiri", re: /\bkrishnagiri\b|கிருஷ்ணகிரி/i },
  { district: "Tiruvannamalai", re: /\btiruvannamalai\b|திருவண்ணாமலை/i },
  { district: "Cuddalore", re: /\bcuddalore\b|கடலூர(?:்|ில்|ுக்கு)?/i },
  { district: "Virudhunagar", re: /\bvirudhunagar\b|விருதுநகர(?:்|ில்|ுக்கு)?/i },
  { district: "Kanniyakumari", re: /\b(?:kanniyakumari|kanyakumari)\b|கன்னியாகுமரி/i },
];

function extractNonNegatedDistricts(q: string): string[] {
  const found: string[] = [];
  for (const entry of TAMIL_DISTRICT_EXTRACTOR) {
    const m = q.match(entry.re);
    if (!m || m.index === undefined) continue;
    const after = q.slice(m.index + m[0].length, m.index + m[0].length + 28);
    const before = q.slice(Math.max(0, m.index - 22), m.index);
    if (/^\s*(?:வேண்டாம்|வேணாம்|இல்லை|இல்ல|(?:vendaam|vendam|not)\b)/i.test(after)) continue;
    if (/\b(?:not|no|except|instead\s+of|without)\s+$/i.test(before)) continue;
    found.push(entry.district);
  }
  return found;
}

function isHistoricalFollowUpQuery(q: string, prior?: MentorHistoricalContext): boolean {
  if (!prior) return false;
  const hasTopicChange =
    /\b(?:nativity|first\s+graduate|pudhumai|pudhalvan|upward\s+movement|tfc|document|certificate|syllabus|scholarship|tfw|pmss|choice\s+filling|lock|diploma|b\.?\s*sc|parents?)\b|இருப்பிடச்?\s*சான்றிதழ்|முதல்\s*பட்டதாரி|புதுமை|புதல்வன்|ஆவண|சான்றிதழ்|பாடத்திட்ட|உதவித்தொகை|விருப்பப்?\s*பதிவு/i.test(q);
  if (hasTopicChange) return false;
  const hasYearUpdate = /\b202[4-7]\b/.test(q);
  const hasRoundUpdate = /\b(?:round\s*[123]|r[123]|all\s+rounds?)\b|சுற்று\s*[123]|எல்லா\s*சுற்று/i.test(q);
  const hasDistrictReplacement = extractNonNegatedDistricts(q).length > 0 && (hasYearUpdate || /\b(?:data|cutoff|cut[- ]?off|history|historical|check|show)\b|தரவு|கட்-?ஆஃப்|காட்டு/i.test(q));
  const hasQuotaUpdate = /(?:7\.5|general\s+academic|பொதுக்?\s*கலந்தாய்வு)/i.test(q);
  return hasYearUpdate || hasRoundUpdate || hasDistrictReplacement || hasQuotaUpdate;
}

function isHistoricalSevenPointFiveExplorationQuery(q: string): boolean {
  const has75 = /(?:7\.5|govt\.?\s*school|government\s*school|அரசுப்?\s*பள்ளி)/i.test(q);
  const hasHist = /\b(?:cut[- ]?off|history|historical|allotment|2024|2025|2026|round\s*[123]|r[123])\b|கட்-?ஆஃப்|வரலாற்று|ஒதுக்கீட்|தரவு/i.test(q);
  const hasFeeOrEligibilityOnly =
    /\b(?:hostel|mess|development|tuition|free|waiver|scholarship|g\.?o\.?\s*221|tfw|pmss|first\s+graduate|eligible|eligibility|aided\s*school|private\s*school)\b|விடுதி|உணவு|கட்டண|இலவச|சலுகை|உதவித்தொகை|உதவி\s*பெறும்|தகுதி/i.test(q);
  const hasExplicitCollegeCode = /\b\d{3,4}\b/.test(q.replace(/\b20(?:2\d|3\d)\b/g, ""));
  const hasDistrictOrTypeScope =
    extractNonNegatedDistricts(q).length > 0 ||
    /\b(?:govt\.?|government|aided|private|self[- ]?financing|sfc|district)\b|அரசு|உதவி\s*பெறும்|தனியார்|சுயநிதி|மாவட்ட/i.test(q);
  return has75 && hasHist && !hasFeeOrEligibilityOnly && !isSevenPointFiveR1SparsityQuery(q) && !hasExplicitCollegeCode && hasDistrictOrTypeScope;
}

function isLookAlikeDisambiguationQuery(q: string): boolean {
  const mentionsCitPair =
    /\bcit\b/i.test(q) &&
    /(?:chennai|சென்னை)/i.test(q) &&
    /(?:coimbatore|கோவை|கோயம்புத்தூர்)/i.test(q);
  const mentionsPsgPair =
    /\bpsg\b/i.test(q) &&
    /(?:tech|2006)/i.test(q) &&
    /(?:itech|2377)/i.test(q);
  const asksDisambiguate =
    /\b(?:confus|mix(?:ed)?\s*up|avoid\s+confus|tell\s+apart|same\s+code|which\s+code|how\s+to\s+ensure|not\s+swap)\b|மாறிப்?\s*போக|குழப்ப|உறுதி\s*செய்வது|வேறுபடுத்த|குறியீட/i.test(q);
  return (mentionsCitPair || mentionsPsgPair) && asksDisambiguate;
}

function isAidedVsSsPlacementQuery(q: string): boolean {
  return (
    /(?:self[\s-]*supporting|\(ss\)|செல்ஃப்\s*சப்போர்ட்டிங்)/i.test(q) &&
    /\b(?:aided|regular|govt[- ]?aided|government[- ]aided)\b|உதவி\s*பெறும்|ரெகுலர்/i.test(q) &&
    /\b(?:placement|placements|salary|package|recruiters?|jobs?|campus\s+drive)\b|வேலைவாய்ப்பு|பிளேஸ்மென்ட்|சம்பளம்/i.test(q)
  );
}

function isChoiceOrderBackupTrapQuery(q: string): boolean {
  return /\b(?:safe\s+(?:college|choice|option).{0,40}(?:dream|first|#1|choice\s*1|before|above)|backup.{0,30}(?:choice\s*#?\s*1|first\s*choice|first|#1|before|above)|put\s+a\s+safe\s+(?:college|option)|order\s+my\s+choice|choice\s*#?\s*1\s+(?:backup|safe|strategy))\b|(?:பாதுகாப்பான|பேக்கப்|backup).{0,30}(?:முதல்|first|#1|முன்னால்|மேலே)|முதல்\s*விருப்ப(?:மா|மாக).{0,25}(?:பேக்கப்|safe)/i.test(q);
}

function isPreLockChecklistQuery(q: string): boolean {
  return /\b(?:pre[- ]?lock|before\s+locking|before\s+i\s+lock|lock(?:ing)?\s+(?:my\s+)?choices?|final\s+checklist|shortlist\s+checklist|ready\s+to\s+lock|review\s+(?:my\s+)?(?:shortlist|choice\s*list)|check\s+(?:my\s+)?(?:shortlist|choice\s*list))\b|(?:lock|லாக்|பூட்டு).{0,25}(?:முன்|செய்வதற்கு|பட்டியல்)|(?:பட்டியலை?|விருப்பப்?\s*பட்டியல்).{0,25}(?:lock|லாக்|பூட்டு|சரிபார்க்க|checklist)/i.test(q);
}

function isChoiceAuditExplanationQuery(q: string): boolean {
  return /\b(?:choice\s+auditor|look[- ]?alike\s+code|duplicate\s+choice|upward\s+movement\s+inversion|why\s+is\s+it\s+warning|inversion\s+warning)\b|(?:ஒரே\s*மாதிரி\s*குறியீடு|நகல்\s*விருப்பம்|ஆடிட்டர்\s*எச்சரிக்கை)/i.test(q);
}

function isParentStudentConflictQuery(q: string): boolean {
  return /\b(?:parents?\s+(?:want|prefer|insist|force|disagree|pressure)|my\s+father\s+wants|my\s+mother\s+wants|family\s+pressure|conflict.{0,20}parents?|disagree\s+with\s+parents?|convince\s+(?:my\s+)?parents?)\b|(?:பெற்றோர்|அப்பா|அம்மா|\bappa\b|\bamma\b).{0,45}(?:சொல்றாங்க|சொல்கிறார்கள்|விருப்பம்|அழுத்தம்|நிர்ப்பந்தம்|வேண்டாம்|ஒப்புக்கொள்ள|புரியவைப்பது|solraanga|solraaga|solrangha|podanum|vendam|force|insist|want)/i.test(q);
}

function isPostAllotmentOrDeadlineQuery(q: string): boolean {
  return /\b(?:missed\s+(?:the\s+)?deadline|miss(?:ed)?\s+(?:confirmation|allotment|reporting)|confirmation\s+deadline.{0,25}miss|miss.{0,25}confirmation\s+deadline|supplementary\s+counselling|after\s+downloading\s+(?:the\s+)?provisional|accept\s*(?:&|and)\s*upward|decline\s*(?:&|and)\s*upward|post[- ]?allotment\s+joining|joining\s+responsibilities|report\s+to\s+(?:the\s+)?college|round\s*3\s+(?:missed|supplementary|join|after|procedure|what\s+next))\b|(?:காலக்கெடு|கடைசி\s*தேதி|deadline).{0,25}(?:தவற|முடிந்த|போய்விட்ட|miss)|(?:துணைக்?\s*கலந்தாய்வு|supplementary)|(?:தற்காலிக\s*ஒதுக்கீ|ஒதுக்கீட்டு\s*ஆணை).{0,30}(?:பதிவிறக்க|சேர்வது|அடுத்தது|என்ன\s*செய்ய)|accept\s*&\s*upward|decline\s*&\s*upward|upward\s*movement.{0,25}(?:பழைய|ரத்த|cancel|சீட்)/i.test(q);
}

function isOfficialRuleProceduralQuery(q: string): boolean {
  if (/\b(?:cbse|icse|other\s+board)\b.{0,30}\b(?:cutoff|cut[- ]?off|normalization|formula|calculate)\b|\b(?:normalization|normalisation)\b/i.test(q)) {
    return true;
  }
  if (/\b(?:improvement\s+(?:exam|marks?))\b|மேம்பாட்டுத்?\s*தேர்வு|இம்ப்ரூவ்மென்ட்/i.test(q)) {
    return true;
  }
  if (
    /\b(?:nativity\s+certificate|nativity\s+rule)\b|இருப்பிடச்?\s*சான்றிதழ்/i.test(q) ||
    (/\b(?:tn\s+native|tamil\s+nadu\s+native|native\s+of\s+tamil\s+nadu)\b|தமிழ்நாடு\s*பூர்வீக/i.test(q) &&
      /\b(?:outside\s+tamil\s+nadu|another\s+state|other\s+state|abroad)\b|வெளிமாநில|வெளிநாட/i.test(q))
  ) {
    return true;
  }
  if (
    /(?:aided\s*school|private\s*school|உதவி\s*பெறும்\s*பள்ளி|தனியார்\s*பள்ளி|(?:govt\.?\s*aided|government[- ]aided|அரசு\s*உதவி(?:\s*பெறும்)?)(?!\s*(?:கல்லூரி|colleges?)))/i.test(q) &&
    /(?:7\.5|பள்ளி|school|eligible|eligibility|kidaikkuma|kedaikuma|தகுதி|கிடைக்குமா)/i.test(q) &&
    !/\b(?:202[4-7]|cut[- ]?off|allotment\s+(?:data|records?|history))\b|கட்-?ஆஃப்|ஒதுக்கீட்டுத்?\s*(?:தரவு|பதிவு)/i.test(q)
  ) {
    return true;
  }
  return false;
}

function isAffordabilityOrScholarshipQuery(q: string): boolean {
  if (
    /(?:self[\s-]*supporting|\(ss\)|செல்ஃப்\s*சப்போர்ட்டிங்)/i.test(q) &&
    /(?:7\.5|first\s+graduate|முதல்\s*பட்டதாரி|concession|waiver|scholarship|சலுகை|உதவித்தொகை|பொருந்துமா)/i.test(q)
  ) {
    return true;
  }
  const asksFeeChecklist =
    /\b(?:what\s+questions?|enna\s+questions?|questions?\s+to\s+ask|checklist|4\s*years?|four\s*years?)\b|என்ன\s*கேள்வி|கல்லூரி\s*அலுவலகத்தில்|கேட்க\s*வேண்டும்|kekkanum/i.test(q) &&
    /\b(?:fee|fees|hostel|mess|bus|transport|cost)\b|கட்டணம்|விடுதி|உணவு|பஸ்|செலவு/i.test(q);
  if (asksFeeChecklist) return true;
  if (
    /\b(?:tuition\s+fee\s+concessions?|fee\s+concessions?)\b|கட்டணச்?\s*சலுகை/i.test(q) &&
    /\b(?:other\s+scholarships?|scholarships?)\b|உதவித்தொகை/i.test(q)
  ) {
    return true;
  }
  return /\b(?:first\s+graduate|pudhumai\s+penn|tamil\s+pudhalvan|post[- ]?matric|pmss|aicte\s+tfw|tuition\s+fee\s+waiver|\btfw\b|g\.?o\.?\s*221|go\s*221|hidden\s+charges?|besides\s+tuition|total\s+4[- ]?year\s+cost|affordability\s+checklist)\b|(?:முதல்\s*பட்டதாரி|புதுமைப்?\s*பெண்|தமிழ்ப்?\s*புதல்வன்|தமிழ்\s*புதல்வன்|போஸ்ட்\s*மெட்ரிக்|மறைமுகக்?\s*கட்டணம்|மொத்த\s*செலவு)/i.test(q) ||
    (/(?:7\.5|government\s*school|govt\.?\s*school|அரசுப்?\s*பள்ளி)/i.test(q) &&
      /\b(?:hostel|mess|development|fee|fees|free|covered|coverage|scholarship|waiver|concession)\b|விடுதி|உணவு|கட்டண|இலவச|மேம்பாட்டு/i.test(q));
}

/**
 * Evaluates whether a student question is a practical counselling, choice-order,
 * affordability, low-cutoff pathway, family-alignment, or procedural rule query.
 * Returns null if the question should proceed to comparisons, historical lookup,
 * directory search, or grounded LLM explanation.
 */
export function tryHandlePracticalCounselling(
  rawQuestion: string,
  language: SupportedLanguage,
  priorHistoricalContext?: MentorHistoricalContext,
  activeTopic?: string
): PracticalCounsellingResult | null {
  const result = selectPracticalCounselling(rawQuestion, language, priorHistoricalContext, activeTopic);
  if (!result) return null;

  const assistance = extractRequestedKnowledgeUnitIds(rawQuestion).filter((id) =>
    id === "K07" || id === "K08" || id === "K09" || id === "K10"
  );
  const reply = completeRequestedOfficialKnowledge(result.reply, assistance, language);
  return reply === result.reply ? result : { ...result, reply };
}

function selectPracticalCounselling(
  rawQuestion: string,
  language: SupportedLanguage,
  priorHistoricalContext?: MentorHistoricalContext,
  activeTopic?: string
): PracticalCounsellingResult | null {
  const q = toNormalizedMentorText(rawQuestion);
  const ta = language === "ta";

  // 1a. Choice-filling count / too-few-choices strategy (also handles compound count + backup-first questions)
  const asksChoiceCountTamilOrEn =
    /\b(?:how\s+many\s+(?:options?|choices?)|choice\s*list.{0,30}(?:how\s+many|எத்தனை))\b|(?:choice\s*list|விருப்பப்?\s*பட்டியல்).{0,24}எத்தனை|எத்தனை\s*விருப்பங்கள்/i.test(q);
  if (isChoiceFillingStrategyQuery(q) || asksChoiceCountTamilOrEn) {
    const backupNote = isChoiceOrderBackupTrapQuery(q)
      ? ta
        ? "\n\nபேக்கப் கல்லூரியை முதலில் (#1) வைக்கலாமா? கூடாது! TNEA ஒதுக்கீடு #1-லிருந்து கீழ்நோக்கி மட்டுமே நடக்கும். பேக்கப் கல்லூரியை #1-ல் வைத்து அது கிடைத்துவிட்டால், கீழே உள்ள உங்களுக்குப் பிடித்த கல்லூரிகளுக்கு Upward Movement செய்ய முடியாது. எனவே உங்கள் உண்மையான முதல் விருப்பத்தை #1-ல் வைத்து, பேக்கப் விருப்பங்களைக் கீழே வரிசைப்படுத்துங்கள்."
        : "\n\nShould you put a backup college at Choice #1? No — TNEA allotment checks top-down from Choice #1, and Upward Movement only moves toward #1. If your backup is #1 and gets allotted, you cannot move upward to lower-ranked preferred choices. Always place your genuine top preference at #1 and realistic backups below it."
      : "";
    const reply = (ta
      ? `TNEA விருப்பப் பதிவில் (Choice Filling) நீங்கள் எத்தனை விருப்பங்கள் சேர்க்க வேண்டும் என்ற நிலையான கட்டாய எண்ணிக்கை இங்கு உறுதிப்படுத்தப்படவில்லை — நடப்பு ஆண்டு TNEA போர்ட்டல் அறிவுறுத்தல்களை (tneaonline.org) சரிபார்க்கவும்.\n\nமுக்கிய நடைமுறை ஆலோசனைகள்:\n• மிகக் குறைவான விருப்பங்களை மட்டும் சேர்த்தால், அந்த இடங்கள் உங்கள் தரவரிசைக்கு முன் நிரம்பிவிட்டால் அந்தச் சுற்றில் இடம் கிடைக்காமல் போகும் அபாயம் உள்ளது.\n• உங்கள் உண்மையான முன்னுரிமைப்படி விருப்பம் #1 முதல் கீழ்நோக்கி வரிசைப்படுத்தவும்; மேலே விருப்பக் கல்லூரிகள், கீழே யதார்த்தமான மாற்று விருப்பங்கள் எனப் போதுமான விருப்பங்களைச் சேர்க்கலாம்.\n• நீங்கள் சேர விரும்பாத கல்லூரி அல்லது பாடப்பிரிவை ஒருபோதும் பட்டியலில் சேர்க்க வேண்டாம் — ஒதுக்கீடு கிடைத்தால் அதை ஏற்க வேண்டிய சூழ்நிலை வரலாம்.`
      : `A fixed maximum or minimum choice count is not independently hardcoded here — verify the current-cycle choice-entry rules directly on tneaonline.org.\n\nPractical guidance:\n• Adding too few choices increases the risk of going unallotted in your round if those specific seats fill before your rank.\n• Order choices strictly from Choice #1 downward by genuine preference, pairing aspirational options on top with realistic options below.\n• Never add a college or branch you would genuinely not join if allotted. Always double-check 4-digit codes and Regular vs. (SS) codes before locking.`) + backupNote;
    return {
      handled: true,
      intent: "CHOICE_FILLING_STRATEGY",
      reply,
      actions: [shortlistAction(ta), guideAction(ta), officialPortalAction(ta)],
      followUps: ta
        ? ["பட்டியலை Lock செய்வதற்கு முன் என்னவெல்லாம் சரிபார்க்கணும்?", "பேக்கப் கல்லூரியை #1-ல் வைக்கலாமா?"]
        : ["What should I check before locking my choice list?", "Should I put a backup option at Choice #1?"],
      suppressStaleSearchActions: true,
      evidenceCategories: ["GENERAL_GUIDANCE"],
    };
  }

  // 1b. Missing historical observation explanation (7.5% OR General, specific college OR general —
  // answers directly WITHOUT asking for cutoff/community and NEVER invents seat absence/demand/causes!)
  if (isSevenPointFiveR1SparsityQuery(q)) {
    const namedColleges = detectM9ExplicitCollegeCodes(q);
    const branchCodes = detectM9EducationalBranchCodes(q);
    const is75 = /(?:7\.5|govt\.?\s*school|government\s*school|அரசுப்?\s*பள்ளி)/i.test(q);
    const quota = is75 ? ("GOVT_SCHOOL_7_5" as const) : ("GENERAL_ACADEMIC" as const);
    if (namedColleges.length > 0 && branchCodes.length > 0) {
      const yearParse = extractRequestedYears(q, HISTORICAL_OBSERVATIONS.getAvailableYears());
      const rounds = extractRequestedRounds(q, quota);
      const govQuery = {
        collegeCodes: namedColleges.slice(0, 2),
        programmeCodes: branchCodes.slice(0, 1),
        years: yearParse.years,
        unsupportedYears: yearParse.unsupportedYears,
        rounds,
        quota,
        communities: [] as const,
        communityExplicit: false,
        language,
      };
      const govResult = retrieveGovernedHistoricalRecords(govQuery, HISTORICAL_OBSERVATIONS);
      const formatted = formatGovernedHistoricalReply(govResult, govQuery);
      const honestyNote = ta
        ? "\n\nமுக்கியம்: எங்கள் ஆளுகை செய்யப்பட்ட வரலாற்றுத் தரவில் ஒரு குறிப்பிட்ட சுற்று/ஆண்டுப் பதிவு இல்லாதிருப்பது, அங்கு இடங்கள் இல்லை என்றோ போட்டி/தேவை எப்படி இருந்தது என்றோ ஊகிக்க ஆதாரம் ஆகாது. அனைத்து சுற்றுகளையும் (R1–R3) சேர்த்துப் பார்த்து, நடப்பு ஆண்டு அதிகாரப்பூர்வ இருக்கைப் பட்டியலை tneaonline.org-ல் உறுதிப்படுத்தவும்."
        : "\n\nImportant: The absence of an approved observation for a specific round or year in our governed historical table does NOT mean zero seats exist, nor can we infer demand, competition, or why a record is absent. Inspect All Rounds (R1–R3) across 2024–2026 and verify the live seat matrix on tneaonline.org.";
      return {
        handled: true,
        intent: "SEVEN_POINT_FIVE_R1_SPARSITY",
        reply: `${formatted}${honestyNote}`,
        actions: [guideAction(ta), officialPortalAction(ta)],
        followUps: ta
          ? ["அனைத்து சுற்றுகளிலும் (R1–R3) இந்தக் கல்லூரியின் 2024–2026 தரவைக் காட்ட முடியுமா?"]
          : ["Show 2024–2026 observations across all rounds for this college"],
        suppressStaleSearchActions: false,
        evidenceCategories: ["VERIFIED", "UNKNOWN"],
        updatedHistoricalContext: {
          collegeCodes: namedColleges.slice(0, 2),
          branch: branchCodes[0],
          quota,
          years: yearParse.years,
          rounds: rounds === "ALL" ? "ALL" : [...rounds],
        },
      };
    }
    const reply = ta
      ? `இல்லை — ${is75 ? "7.5% அரசுப் பள்ளி ஒதுக்கீட்டில்" : "வரலாற்று அட்டவணையில்"} Round 1-ல் சில கல்லூரிகளுக்குக் குறைந்தபட்ச மதிப்பெண் காட்டப்படவில்லை என்றால், அங்கு இடங்கள் இல்லை என்று அர்த்தம் அல்ல.\n\nஇதை எப்படிக் கருத வேண்டும்?\n• எங்கள் ஆளுகை செய்யப்பட்ட வரலாற்று அட்டவணையில் ஒரு சுற்று/ஆண்டுப் பதிவு இல்லாதிருப்பது, அந்தத் துல்லியமான கல்லூரி–பிரிவு–சுற்று–சமூகப் பிரிவு தொகுப்பிற்கு அங்கீகரிக்கப்பட்ட தரவு இங்கு இல்லை என்பதை மட்டுமே குறிக்கும் — அதற்கான காரணத்தை (இடங்கள் இல்லையா, தேவை எப்படி இருந்தது, அல்லது ஒதுக்கீடு நடந்ததா) இத்தரவிலிருந்து ஊகிக்க முடியாது.\n• 7.5% ஒதுக்கீடு உட்பட வரலாற்றுப் பதிவுகள் Round 1, Round 2, மற்றும் Round 3 ஆகிய மூன்று சுற்றுகளிலும் உள்ளன.\n• எனவே, Choice Planner-ல் 'All Rounds (R1–R3)' தேர்வு செய்து 2024–2026 அனைத்து ஆண்டுகளையும் பாருங்கள்; நடப்பு ஆண்டு அதிகாரப்பூர்வ இருக்கைப் பட்டியலை tneaonline.org தளத்தில் மட்டுமே உறுதிப்படுத்தவும்.`
      : `No — a blank Round 1 entry${is75 ? " for the 7.5% Government School quota" : ""} does NOT mean there are zero seats in those colleges.\n\nHow to interpret a missing historical mark:\n• A blank cell in this pilot's historical table means only that no approved observation is available in our governed dataset for that exact college, branch, round, and community bucket — we cannot infer seat absence, demand, or why a record is absent.\n• Historical observations (especially for the 7.5% quota) appear across all three rounds (Round 1, Round 2, and Round 3), not Round 1 alone.\n• Switch to 'All Rounds (R1–R3)' across 2024–2026 in the Choice Planner, and verify the live seat matrix directly on tneaonline.org. (Viewing 7.5% history does not confirm individual eligibility.)`;
    return {
      handled: true,
      intent: "SEVEN_POINT_FIVE_R1_SPARSITY",
      reply,
      actions: [guideAction(ta), officialPortalAction(ta)],
      followUps: ta
        ? ["7.5% ஒதுக்கீட்டில் என்னென்ன கட்டணங்கள் அரசால் செலுத்தப்படும்?", "மதுரை அரசுக் கல்லூரிகளின் 7.5% வரலாற்றுத் தரவைக் காட்ட முடியுமா?"]
        : ["What fees does G.O. 221 cover under the 7.5% quota?", "Show me multi-round 7.5% history for my district and branch"],
      suppressStaleSearchActions: true,
      evidenceCategories: ["VERIFIED", "GENERAL_GUIDANCE"],
    };
  }

  // 1c. Historical 7.5% multi-round exploration AND historical follow-ups (preserves exact year,
  // district, institution type, community, branch, quota across follow-up turns without storing marks/community!)
  const isFresh75Hist = isHistoricalSevenPointFiveExplorationQuery(q);
  const isFollowUpHist = !isFresh75Hist && isHistoricalFollowUpQuery(q, priorHistoricalContext);
  if (isFresh75Hist || isFollowUpHist) {
    const availYears = HISTORICAL_OBSERVATIONS.getAvailableYears();
    const yearParse = extractRequestedYears(q, availYears);
    const activeYears = yearParse.explicit
      ? yearParse.years
      : priorHistoricalContext?.years && priorHistoricalContext.years.length > 0
        ? [...priorHistoricalContext.years]
        : yearParse.years;
    const activeQuota = /(?:7\.5|govt\.?\s*school|government\s*school|அரசுப்?\s*பள்ளி)/i.test(q)
      ? ("GOVT_SCHOOL_7_5" as const)
      : /\bgeneral\s+academic\b|பொதுக்?\s*கலந்தாய்வு/i.test(q)
        ? ("GENERAL_ACADEMIC" as const)
        : (priorHistoricalContext?.quota ?? "GOVT_SCHOOL_7_5");
    const parsedRounds = extractRequestedRounds(q, activeQuota);
    const hasExplicitRoundInQ = /\b(?:round\s*[123]|r[123]|all\s+rounds?)\b|சுற்று\s*[123]|எல்லா\s*சுற்று/i.test(q);
    const rounds = hasExplicitRoundInQ
      ? parsedRounds
      : priorHistoricalContext?.rounds
        ? (priorHistoricalContext.rounds as typeof parsedRounds)
        : parsedRounds;
    const commMatch = q.match(/\b(OC|BC|BCM|MBC|SCA|SC|ST)\b/i);
    const communities: readonly CommunityCategory[] = commMatch
      ? [commMatch[1]!.toUpperCase() as CommunityCategory]
      : [];
    const currentBranches = detectM9EducationalBranchCodes(q);
    const branchCodes = currentBranches.length > 0
      ? currentBranches
      : priorHistoricalContext?.branch
        ? [priorHistoricalContext.branch]
        : [];
    const wantsGovt = /\b(?:govt\.?|government)\b|அரசு/i.test(q) || (!/\b(?:aided|private|self[- ]?financing|sfc)\b|உதவி\s*பெறும்|தனியார்|சுயநிதி/i.test(q) && priorHistoricalContext?.institutionType === "GOVERNMENT");
    const wantsAided = /\baided\b|உதவி\s*பெறும்/i.test(q) || (!/\b(?:govt\.?|government|private|self[- ]?financing|sfc)\b|அரசு|தனியார்|சுயநிதி/i.test(q) && priorHistoricalContext?.institutionType === "AIDED");
    const wantsSfc = /\b(?:private|self[- ]?financing|sfc)\b|தனியார்|சுயநிதி/i.test(q) || (!/\b(?:govt\.?|government|aided)\b|அரசு|உதவி\s*பெறும்/i.test(q) && priorHistoricalContext?.institutionType === "SFC");
    const currentDistricts = extractNonNegatedDistricts(q);
    const matchedDistricts = currentDistricts.length > 0
      ? currentDistricts
      : priorHistoricalContext?.district
        ? [priorHistoricalContext.district]
        : [];
    const explicitColleges = detectM9ExplicitCollegeCodes(q);
    const matchedCollegeCodes = explicitColleges.length > 0
      ? explicitColleges.filter((code) => !HISTORICAL_OBSERVATIONS.isCollegeHeld(code))
      : Object.values(COHORT_300_METADATA)
          .filter((m) => {
            if (matchedDistricts.length > 0 && !matchedDistricts.includes(m.district)) return false;
            if (wantsGovt && m.type !== "GOVERNMENT" && m.type !== "UNIVERSITY" && m.type !== "CONSTITUENT") return false;
            if (wantsAided && m.type !== "AIDED") return false;
            if (wantsSfc && m.type !== "SFC") return false;
            return true;
          })
          .map((m) => m.code)
          .filter((code) => !HISTORICAL_OBSERVATIONS.isCollegeHeld(code))
          .slice(0, 6);
    if (matchedCollegeCodes.length > 0 && branchCodes.length > 0) {
      const govQuery = {
        collegeCodes: matchedCollegeCodes,
        programmeCodes: branchCodes.slice(0, 1),
        years: activeYears,
        unsupportedYears: yearParse.unsupportedYears,
        rounds,
        quota: activeQuota,
        communities,
        communityExplicit: communities.length > 0,
        language,
      };
      const govResult = retrieveGovernedHistoricalRecords(govQuery, HISTORICAL_OBSERVATIONS);
      const formatted = formatGovernedHistoricalReply(govResult, govQuery);
      const instTypeVal = wantsGovt ? "GOVERNMENT" : wantsAided ? "AIDED" : wantsSfc ? "SFC" : undefined;
      const actionPayload: Record<string, string | boolean | undefined> = {
        tab: "colleges",
        quota: activeQuota,
        ...(matchedDistricts[0] ? { district: matchedDistricts[0] } : {}),
        ...(instTypeVal ? { type: instTypeVal } : {}),
        ...(branchCodes[0] ? { branch: branchCodes[0] } : {}),
      };
      const filterAction: MentorSiteAction = {
        actionKind: "REQUEST_FILTER_VIEW",
        canonicalIds: {
          ...(branchCodes[0] ? { branchId: branchCodes[0] } : {}),
        },
        payload: actionPayload,
        displayLabel: ta
          ? `${activeQuota === "GOVT_SCHOOL_7_5" ? "7.5% " : ""}வரலாற்று வடிகட்டலைத் திறக்கவும் (${matchedDistricts[0] ?? "தமிழ்நாடு"} · ${branchCodes[0]}) →`
          : `Open ${activeQuota === "GOVT_SCHOOL_7_5" ? "7.5% " : ""}filtered view (${matchedDistricts[0] ?? "TN"} · ${branchCodes[0]}) →`,
        requiresConfirmation: false,
        validationResult: "VALID",
      };
      const note = activeQuota === "GOVT_SCHOOL_7_5"
        ? ta
          ? "\n\nகுறிப்பு: 7.5% ஒதுக்கீட்டில் Round 1, Round 2, Round 3 ஆகிய அனைத்து சுற்றுகளையும் சேர்த்துப் பார்ப்பது அவசியம். வரலாற்று மதிப்பெண்கள் சேர்க்கை உத்தரவாதமோ தனிப்பட்ட 7.5% தகுதி உறுதியோ அல்ல."
          : "\n\nNote: Always inspect all rounds (R1–R3) for the 7.5% quota. Historical marks are provisional allotment observations — not guarantees of admission or confirmation of individual 7.5% eligibility."
        : ta
          ? "\n\nகுறிப்பு: இவை முந்தைய ஆண்டு அதிகாரப்பூர்வ தற்காலிக ஒதுக்கீட்டுக் குறைந்தபட்ச மதிப்பெண்கள் மட்டுமே; சேர்க்கை உத்தரவாதம் அல்ல."
          : "\n\nNote: These are historical provisional allotment minimum marks only — not official closing cutoffs or admission guarantees.";
      return {
        handled: true,
        intent: "HISTORICAL_7_5_EXPLORATION",
        reply: `${formatted}${note}`,
        actions: [filterAction, guideAction(ta)],
        followUps: ta
          ? ["7.5% ஒதுக்கீட்டில் Round 1-ல் சில கல்லூரிகள் காட்டவில்லை என்றால் சீட் இல்லையா?", "7.5% G.O. 221 கட்டணச் சலுகையில் என்னென்ன அடங்கும்?"]
          : ["If a 7.5% Round 1 cell is blank, does it mean zero seats?", "What fees does G.O. 221 cover under the 7.5% quota?"],
        suppressStaleSearchActions: false,
        evidenceCategories: ["VERIFIED"],
        updatedHistoricalContext: {
          ...(explicitColleges.length > 0 ? { collegeCodes: explicitColleges } : {}),
          ...(matchedDistricts[0] ? { district: matchedDistricts[0] } : {}),
          ...(instTypeVal ? { institutionType: instTypeVal } : {}),
          branch: branchCodes[0],
          quota: activeQuota,
          years: activeYears,
          rounds: rounds === "ALL" ? "ALL" : [...rounds],
        },
      };
    }
  }

  // 1d. Look-alike institution disambiguation (e.g., CIT 1399 vs 2007, PSG 2006 vs 2377)
  if (isLookAlikeDisambiguationQuery(q)) {
    const isCit = /\bcit\b/i.test(q);
    const reply = isCit
      ? ta
        ? "சென்னை CIT-உம் கோயம்புத்தூர் CIT-உம் முற்றிலும் வேறு கல்லூரிகள் — பெயர் சுருக்கத்தை மட்டும் வைத்துச் சேர்க்கக் கூடாது:\n• Chennai Institute of Technology, Kundrathur, Chennai — TNEA குறியீடு: 1399 (சுயநிதி / Self-Financing)\n• Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore — TNEA குறியீடு: 2007 (அரசு உதவி பெறும் / Government-Aided)\n\nமாறிப் போகாமல் தவிர்க்க 3 படிகள்:\n1. விருப்பப் பட்டியலிலும் tneaonline.org தளத்திலும் 4-இலக்க TNEA கல்லூரிக் குறியீட்டை (1399 vs 2007) எப்போதும் இருமுறை சரிபார்க்கவும்.\n2. மாவட்டம் மற்றும் கல்லூரி வகையை (Chennai / SFC vs Coimbatore / Aided) சரிபார்க்கவும்.\n3. எங்கள் Choice Auditor உங்கள் பட்டியலில் ஒரே மாதிரி குறியீடுகள் இருந்தால் எச்சரிக்கை காட்டும் (தானாக மாற்றாது)."
        : "CIT Chennai and CIT Coimbatore are completely different institutions — never rely on the acronym alone:\n• Chennai Institute of Technology, Kundrathur, Chennai — TNEA Code: 1399 (Self-Financing / SFC)\n• Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore — TNEA Code: 2007 (Government-Aided)\n\n3 steps to avoid mixing them up:\n1. Always double-check the exact 4-digit TNEA code (1399 vs. 2007) in both your shortlist and on tneaonline.org.\n2. Verify the district and college category (Chennai/SFC vs. Coimbatore/Aided).\n3. Use the Choice Auditor warning check before locking your choices (informational only — it never alters your list)."
      : ta
        ? "PSG Tech மற்றும் PSG iTech முற்றிலும் வேறு கல்லூரிகள்:\n• PSG College of Technology, Peelamedu, Coimbatore — TNEA குறியீடு: 2006 (அரசு உதவி பெறும் / Government-Aided)\n• PSG Institute of Technology and Applied Research, Neelambur, Coimbatore — TNEA குறியீடு: 2377 (சுயநிதி / Self-Financing)\n\nTNEA விருப்பப் பதிவில் எப்போதும் 4-இலக்கக் குறியீட்டை (2006 vs 2377) இருமுறை சரிபார்க்கவும்."
        : "PSG Tech and PSG iTech are completely different institutions:\n• PSG College of Technology, Peelamedu, Coimbatore — TNEA Code: 2006 (Government-Aided)\n• PSG Institute of Technology and Applied Research, Neelambur, Coimbatore — TNEA Code: 2377 (Self-Financing / SFC)\n\nAlways verify the exact 4-digit TNEA code (2006 vs. 2377) before locking choices on tneaonline.org.";
    return {
      handled: true,
      intent: "LOOK_ALIKE_DISAMBIGUATION",
      reply,
      actions: [shortlistAction(ta), officialPortalAction(ta)],
      followUps: ta
        ? ["பட்டியலை Lock செய்வதற்கு முன் என்னவெல்லாம் சரிபார்க்கணும்?"]
        : ["What is the 6-point pre-lock checklist?"],
      suppressStaleSearchActions: true,
      evidenceCategories: ["VERIFIED"],
    };
  }

  // 1e. Aided vs Self-Supporting (SS) placement or degree-certificate verification
  if (
    /(?:self[\s-]*supporting|\(ss\)|செல்ஃப்\s*சப்போர்ட்டிங்)/i.test(q) &&
    /\b(?:degree\s+certificate|mark\s*sheet|provisional\s+certificate|diploma\s+certificate|look\s+different|printed\s+on)\b|பட்டச்\s*சான்றிதழ்|மதிப்பெண்\s*பட்டியல்|வேறுபாடு/i.test(q) &&
    !/\b(?:cutoff|cut-off|2024|2025|2026|fee|fees|first\s+graduate|7\.5)\b/i.test(q)
  ) {
    const k05 = getOfficialKnowledgeText("K05", language);
    const certNote = ta
      ? "\n\nபட்டச் சான்றிதழ் (Degree Certificate) தோற்றம் குறித்து: அண்ணா பல்கலைக்கழகத்தின் இறுதிப் பட்டச் சான்றிதழில் '(SS)' என அச்சிடப்படுமா அல்லது Regular சான்றிதழிலிருந்து தோற்றத்தில் வேறுபடுமா என்பது இங்கு அதிகாரப்பூர்வமாகச் சரிபார்க்கப்படவில்லை. துல்லியமான உறுதிப்பாட்டிற்கு அண்ணா பல்கலைக்கழகத் தேர்வுக் கட்டுப்பாட்டாளர் அலுவலகம் (Controller of Examinations) அல்லது சம்பந்தப்பட்ட கல்லூரி நிர்வாகத்தை நேரடியாக அணுகிச் சரிபார்க்கவும்."
      : "\n\nRegarding degree certificate appearance: Whether the printed Anna University degree certificate displays '(SS)' or differs visually from a Regular degree certificate is NOT independently verified here — do not assume either way. Confirm directly with Anna University's Controller of Examinations (CoE) or the college's official academic office before choosing.";
    return {
      handled: true,
      intent: "AIDED_VS_SS_PLACEMENT_CHECK",
      reply: `${k05}${certNote}`,
      actions: [guideAction(ta), officialPortalAction(ta)],
      followUps: ta
        ? ["Regular மற்றும் SS பிரிவுகளில் கட்டணச் சலுகைகள் பொருந்துமா?"]
        : ["How do 7.5% and First Graduate rules apply to SS seats?"],
      suppressStaleSearchActions: true,
      evidenceCategories: ["VERIFIED", "UNKNOWN"],
    };
  }
  if (isAidedVsSsPlacementQuery(q)) {
    const k05 = getOfficialKnowledgeText("K05", language);
    const placementNote = ta
      ? "\n\nவேலைவாய்ப்பு (Placement) சரிபார்ப்பு: Aided மற்றும் Self-Supporting (SS) பிரிவுகளுக்கு வேலைவாய்ப்பு நடைமுறைகள், நிறுவனத் தகுதி அல்லது சம்பள முடிவுகள் எப்போதும் ஒரே மாதிரியாக இருக்கும் என்றோ வேறுபடும் என்றோ ஆதாரமின்றி ஊகிக்க முடியாது. சேரும் கல்லூரியின் வேலைவாய்ப்பு அலுவலகத்திடம் Aided மற்றும் SS துறைவாரியான (branch-wise) தகுதியானோர், வேலை பெற்றோர், நடுநிலைச் சம்பளம் (Median Package) மற்றும் NIRF அறிக்கையைத் தனித்தனியாகக் கேட்டு உறுதிப்படுத்துங்கள்."
      : "\n\nPlacement verification: Do not assume placement drives, recruiter eligibility, or salary outcomes are always identical — or always different — between Aided and Self-Supporting (SS) streams without official college evidence. Ask the placement office for stream- and branch-wise eligible vs. placed counts, median (not highest) salary, and official NIRF reports before deciding.";
    return {
      handled: true,
      intent: "AIDED_VS_SS_PLACEMENT_CHECK",
      reply: `${k05}${placementNote}`,
      actions: [guideAction(ta)],
      followUps: ta
        ? ["Aided மற்றும் SS பிரிவுகளில் கட்டணச் சலுகைகள் பொருந்துமா?", "கல்லூரியில் 4-ஆண்டு மொத்தச் செலவு பற்றி என்ன கேட்க வேண்டும்?"]
        : ["How do 7.5% and First Graduate rules apply to SS seats?", "What 4-year fee questions should we ask the college office?"],
      suppressStaleSearchActions: true,
      evidenceCategories: ["VERIFIED", "UNKNOWN"],
    };
  }

  // 1. Choice #1 / backup-trap strategy (exempt from prediction block)
  if (isChoiceOrderBackupTrapQuery(q)) {
    const reply = ta
      ? `விருப்பம் #1-ல் (Choice #1) உங்கள் பேக்கப்/குறைந்த விருப்பக் கல்லூரியை வைக்கக் கூடாது. TNEA ஒதுக்கீடு #1 முதல் கீழ்நோக்கி வரிசையாகவே பரிசீலிக்கப்படுகிறது — பேக்கப் கல்லூரி #1-ல் கிடைத்துவிட்டால், அதற்குக் கீழே நீங்கள் வைத்த விருப்பக் கல்லூரிக்கு Upward Movement மூலம் மேலே நகரவே முடியாது.\n\nசரியான வரிசை அமைப்பு:\n• விருப்பம் #1 முதல் உங்கள் உண்மையான முன்னுரிமைக் கல்லூரி/பாடப்பிரிவுகளை வரிசையாக வைக்கவும்.\n• பேக்கப் விருப்பங்களைக் கீழே சேர்க்கவும் — அப்போதுதான் 'Accept & Upward' வழியாக மேலே உள்ள விருப்பத்திற்கு நகர வாய்ப்பு இருக்கும்.\n• நினைவில் கொள்ளவும்: இந்த வரிசையை நீங்களே அமைக்க வேண்டும்; தளம் உங்கள் பட்டியலைத் தானாக மாற்றாது.`
      : `Avoid placing a lower-preference backup college at Choice #1. TNEA evaluates your choice list strictly top-down from Choice #1 — if your backup is allotted at Choice #1, Upward Movement cannot move you to a preferred college placed below it.\n\nPractical ordering approach:\n• Start at Choice #1 with the colleges and branches you genuinely prefer most.\n• Place realistic backup options lower down so 'Accept & Upward' keeps you eligible for higher preferences.\n• You remain in full control of your preference order; this platform never reorders your list automatically.`;
    return {
      handled: true,
      intent: "CHOICE_ORDER_BACKUP_TRAP",
      reply,
      actions: [shortlistAction(ta), guideAction(ta)],
      followUps: ta
        ? ["பட்டியலை Lock செய்வதற்கு முன் என்னவெல்லாம் சரிபார்க்கணும்?", "Accept & Upward என்றால் பழைய சீட் என்ன ஆகும்?"]
        : ["What should I check before locking my choice list?", "If Accept & Upward upgrades me, what happens to my previous seat?"],
      suppressStaleSearchActions: true,
      evidenceCategories: ["VERIFIED", "GENERAL_GUIDANCE"],
    };
  }

  // 2. Pre-lock shortlist review checklist
  if (isPreLockChecklistQuery(q)) {
    const reply = ta
      ? `விருப்பப் பட்டியலை Lock செய்வதற்கு முன் சரிபார்க்க வேண்டிய 6 முக்கியப் படிகள்:\n1. 4-இலக்க கல்லூரிக் குறியீடு சரிபார்ப்பு (எ.கா. CIT Chennai 1399 vs CIT Coimbatore 2007; PSG Tech 2006 vs PSG iTech 2377).\n2. Regular மற்றும் Self-Supporting (SS) பிரிவுக் குறியீடுகள் தனித்தனியாக உள்ளனவா என உறுதிப்படுத்தவும் (எ.கா. CS vs CM).\n3. நகல் (duplicate) கல்லூரி–பாடப்பிரிவுப் பதிவுகளை நீக்கவும்.\n4. உங்கள் உண்மையான முன்னுரிமைப்படி விருப்பம் #1 முதல் கீழ்நோக்கி வரிசைப்படுத்தப்பட்டுள்ளதா எனப் பார்க்கவும்.\n5. ஒவ்வொரு விருப்பத்திற்கும் 4-ஆண்டு மொத்தச் செலவு (கல்வி + விடுதி/உணவு/பயணம்) மற்றும் உதவித்தொகைப் பொருத்தத்தைக் குடும்பத்துடன் உறுதிப்படுத்தவும்.\n6. Lock செய்த பிறகு நகலைப் பதிவிறக்கி அச்சிட்டு வைத்துக்கொள்ளவும் (Lock செய்த பிறகு மாற்ற முடியாது).`
      : `6-point pre-lock checklist before locking your TNEA choice list:\n1. Verify every 4-digit college code carefully (e.g., CIT Chennai 1399 vs. CIT Coimbatore 2007; PSG Tech 2006 vs. PSG iTech 2377).\n2. Distinguish Regular vs. Self-Supporting (SS) branch codes (e.g., CS vs. CM) — fees and scholarships can differ.\n3. Remove any exact duplicate college–programme entries.\n4. Confirm your list runs from your genuine #1 preference downward (never put a backup above a preferred option).\n5. Check 4-year total affordability (tuition + hostel/mess/commute) with your family before committing.\n6. Download and keep a printed/PDF copy immediately after locking (choices cannot be edited once locked).`;
    return {
      handled: true,
      intent: "PRE_LOCK_CHECKLIST",
      reply,
      actions: [shortlistAction(ta), guideAction(ta), officialPortalAction(ta)],
      followUps: ta
        ? ["Choice Auditor எச்சரிக்கைகள் என்றால் என்ன?", "கல்வி, விடுதி, உணவு தவிர வேறு என்ன செலவுகள் இருக்கும்?"]
        : ["What do the Choice Auditor warnings mean?", "What other costs besides tuition should we plan for?"],
      suppressStaleSearchActions: true,
      evidenceCategories: ["VERIFIED", "GENERAL_GUIDANCE"],
    };
  }

  // 3. Choice Auditor warning explanations (mirrors src/m5/choice-auditor.ts neutrally)
  if (isChoiceAuditExplanationQuery(q)) {
    const reply = ta
      ? `எங்கள் Choice Auditor (தானாக மாற்றாது — தகவல் மட்டுமே) மூன்று முக்கிய எச்சரிக்கைகளைக் காட்டுகிறது:\n• நகல் விருப்பம் (DUPLICATE_OPTION): ஒரே கல்லூரி–பாடப்பிரிவு இருமுறை சேர்க்கப்பட்டுள்ளது; ஒன்று நீக்கப்படலாம்.\n• ஒரே மாதிரி குறியீடு (LOOK_ALIKE_CODE): ஒரே பெயர்/குறுக்கெழுத்து கொண்ட வேறு வளாகங்கள் உள்ளன (எ.கா. 1399 vs 2007). TNEA தளத்தில் 4-இலக்கக் குறியீட்டை இருமுறை சரிபார்க்கவும்.\n• Upward Movement வரிசை எச்சரிக்கை (UPWARD_MOVEMENT_INVERSION): முந்தைய ஆண்டில் அதிக மதிப்பெண்ணில் மூடப்பட்ட விருப்பத்திற்கு மேலே குறைந்த மதிப்பெண் விருப்பம் இருந்தால் தகவல் மட்டும் காட்டும். இது தரவரிசை அல்ல — உங்கள் சொந்த விருப்பம் முக்கியம்.`
      : `The deterministic Choice Auditor (informational only — never reorders your list) highlights three checks:\n• Duplicate Entry (DUPLICATE_OPTION): The same college–programme appears more than once; remove duplicates before entry on tneaonline.org.\n• Look-Alike Code (LOOK_ALIKE_CODE): Multiple campuses share a name or acronym (e.g., 1399 vs. 2007, 2006 vs. 2377); double-check the exact 4-digit code.\n• Upward Movement Inversion (UPWARD_MOVEMENT_INVERSION): Flags when a choice with a notably higher past minimum sits below a lower-minimum choice — not a ranking or error, just a reminder to confirm your genuine preference order.`;
    return {
      handled: true,
      intent: "CHOICE_AUDIT_EXPLANATION",
      reply,
      actions: [shortlistAction(ta), guideAction(ta)],
      followUps: ta
        ? ["விருப்பப் பட்டியலை Lock செய்வதற்கு முன் என்ன சரிபார்க்கணும்?"]
        : ["What is the pre-lock checklist before finalizing my list?"],
      suppressStaleSearchActions: true,
      evidenceCategories: ["VERIFIED", "GENERAL_GUIDANCE"],
    };
  }

  // 4. Low-cutoff exploration & alternative pathways (awareness-only, encouraging)
  if (isLowCutoffOrAlternativeQuery(q)) {
    const mentionsLowCutoff =
      /\b(?:low\s+cutoff|1[0-3]\d(?:\.\d+)?|[7-9]\d(?:\.\d+)?)\b|குறைந்த\s*கட்-?ஆஃப்|கட்-?ஆஃப்\s*(?:ரொம்ப\s*)?கம்மி/i.test(q);
    const introTa = mentionsLowCutoff
      ? "குறைந்த கட்-ஆஃப் மதிப்பெண் இருப்பதால் கவலைப்பட வேண்டாம் — பல நல்ல கல்வி வழிகள் உள்ளன:\n\n1. TNEA-க்குள் விரிவான ஆராய்ச்சி: முதல் சுற்று (Round 1) மதிப்பெண்களை மட்டுமே பார்த்துத் தயங்க வேண்டாம். பல கல்லூரிகளில் சுற்று 2 மற்றும் சுற்று 3 (R2/R3) ஒதுக்கீடுகளில் பரந்த விருப்பங்கள் இருக்கும் — உங்கள் மாவட்டம்/அருகிலுள்ள மாவட்டங்களில் உள்ள பல பாடப்பிரிவுகளையும் Choice Planner-ல் அனைத்து சுற்றுகளுடனும் (All Rounds) பாருங்கள்.\n2. மாற்றுப் படிப்பு வழிகள் (விழிப்புணர்விற்காக மட்டுமே):"
      : "பொறியியல் தவிர வேறு நல்ல கல்வி வழிகளையும் நீங்கள் சுதந்திரமாக ஆராயலாம் (விழிப்புணர்விற்காக மட்டுமே — இவை TNEA வரம்பிற்கு வெளியே உள்ளவை):";
    const introEn = mentionsLowCutoff
      ? "A lower cutoff mark does not close off strong career options — stay calm and explore systematically:\n\n1. Explore broadly inside TNEA: Do not judge your options by Round 1 benchmarks alone. Many colleges see allotments in Rounds 2 and 3 (R2/R3). Use the Choice Planner with 'All Rounds' enabled across nearby districts and broader branches to inspect 2024–2026 historical observations without guessing.\n2. Alternative educational pathways (awareness only):"
      : "You can freely explore strong pathways outside engineering as well (awareness only — admissions and fees below are outside TNEA scope):";
    const reply = ta
      ? `${introTa}\n• பாலிடெக்னிக் டிப்ளமோ (Diploma) + நேரடி 2-ஆம் ஆண்டு பொறியியல் (Lateral Entry — DoTE, tndte.gov.in).\n• B.Sc. Computer Science / IT / Data Science / Physics / Maths / Life Sciences போன்ற இளங்கலைப் பட்டங்கள்.\n• Allied Health Sciences, வணிகவியல்/பொருளாதாரம், சட்டம் அல்லது திறன்-அடிப்படை சான்றிதழ் படிப்புகள்.\n\nமுக்கியம்: இங்கு பொறியியல் சாரா சேர்க்கைத் தேதிகளோ கட்-ஆஃப்போ இல்லை; அவற்றை அதிகாரப்பூர்வத் தளங்களில் நேரடியாகச் சரிபார்க்கவும். உங்களுக்குப் பிடித்த பாடம் (எ.கா. உயிரியல், கணிதம், கணினி) அல்லது இலக்கைப் பகிர்ந்தால் அதற்கேற்ப ஆராயலாம்.`
      : `${introEn}\n• Polytechnic Diploma followed by direct 2nd-year B.E./B.Tech Lateral Entry (DoTE, tndte.gov.in).\n• B.Sc. Computer Science / IT / Data Science / Maths / Physics / Life Sciences.\n• Allied Health Sciences, Commerce, Law, or focused practical skill certifications.\n\nNote: Non-engineering admission rules, dates, and fees are outside TNEA scope — verify directly on the respective official portals. Tell me which subjects or career areas interest you and we can explore those together.`;
    return {
      handled: true,
      intent: "LOW_CUTOFF_AND_ALTERNATIVES",
      reply,
      actions: [guideAction(ta), officialPortalAction(ta)],
      followUps: ta
        ? ["எனக்கு எந்தப் பாடப்பிரிவு பொருந்தும் என்பதை எப்படி யோசிப்பது?", "பயண தூரம் மற்றும் கட்டணச் செலவை எப்படித் திட்டமிடுவது?"]
        : ["How do I figure out which branch fits my interests?", "How should I plan total 4-year fees and commute costs?"],
      suppressStaleSearchActions: true,
      evidenceCategories: ["GENERAL_GUIDANCE", "UNKNOWN"],
    };
  }

  // 5. Conflicting student & parent preferences
  if (isParentStudentConflictQuery(q)) {
    const reply = ta
      ? `மாணவரின் ஆர்வமும் பெற்றோரின் எதிர்பார்ப்பும் மாறுபடுவது இயல்பானது. வாக்குவாதத்திற்குப் பதிலாக, இரு தரப்பினரும் விரும்பும் கல்லூரி/பாடப்பிரிவுகளை ஒரே அட்டவணையில் வைத்து 5 காரணிகளில் ஒப்பிடுங்கள்:\n1. பாடத்திட்டம் & தினசரிப் படிப்பு (4 ஆண்டுகள் ஆர்வத்துடன் படிக்க முடியுமா?)\n2. 4-ஆண்டு மொத்தச் செலவு (கல்வி, விடுதி/உணவு, பயணம் — உதவித்தொகை உறுதியாகும் வரை அதைச் சேர்க்க வேண்டாம்).\n3. இருப்பிடம், பாதுகாப்பு & பயண நேரம்.\n4. முந்தைய 2024–2026 அதிகாரப்பூர்வ ஒதுக்கீட்டுத் தரவு மற்றும் கல்லூரியின் அதிகாரப்பூர்வ NIRF/வேலைவாய்ப்பு அறிக்கை.\n5. மேற்படிப்பு & நீண்டகாலப் பணிவழிகள்.\n\nகுடும்பத்துடன் அமைதியாகப் பேசி இருவருக்கும் ஏற்ற முன்னுரிமை வரிசையை நீங்களே முடிவு செய்யுங்கள்; விரும்பினால் அந்த இரு விருப்பங்களையும் இங்கு பெயர்/குறியீட்டுடன் ஒப்பிடச் சொல்லுங்கள்.`
      : `Differences between student interests and parental priorities are very common. Instead of deciding under pressure, put both options side by side and compare five shared factors together:\n1. Curriculum & daily learning (subjects the student will genuinely engage with for 4 years).\n2. 4-year total out-of-pocket cost (tuition, hostel/mess, commute — do not count unconfirmed scholarships).\n3. Location, safety, and daily travel time.\n4. Governed 2024–2026 allotment history and each college's official NIRF/placement disclosure.\n5. Long-term career and higher-study flexibility.\n\nIf you share the exact two colleges or branches you and your parents are discussing, I can prepare a neutral side-by-side comparison to support your family conversation.`;
    return {
      handled: true,
      intent: "PARENT_STUDENT_CONFLICT",
      reply,
      actions: [guideAction(ta), shortlistAction(ta)],
      followUps: ta
        ? ["பெற்றோருடன் பேசும்போது மொத்தக் கட்டணப் பட்டியலில் என்னென்ன கேட்க வேண்டும்?"]
        : ["What 4-year fee items should our family verify before deciding?"],
      suppressStaleSearchActions: true,
      evidenceCategories: ["GENERAL_GUIDANCE"],
    };
  }

  // 6. Post-allotment joining, Accept & Upward TFC reporting, Decline & Upward risk, missed deadline, supplementary (K04 + K12)
  if (isPostAllotmentOrDeadlineQuery(q)) {
    const wantsJoining = /\b(?:after\s+downloading|joining\s+responsibilities|report\s+to\s+(?:the\s+)?college|post[- ]?allotment|provisional\s+allotment\s+order)\b|(?:பதிவிறக்க|சேர்வது|அடுத்தது|ஒதுக்கீட்டு\s*ஆணை)/i.test(q);
    const asksAcceptUpwardWhere =
      /\baccept\s*(?:&|and)\s*upward\b/i.test(q) &&
      /\b(?:report\s+to|college\s+or\s+(?:to\s+)?(?:a\s+)?tfc|tfc\s+or\s+college)\b|கல்லூரியா|டிஎஃப்சி/i.test(q);
    const asksMissedDeadline =
      /\b(?:missed\s+(?:the\s+)?deadline|miss(?:ed)?\s+(?:confirmation|allotment|reporting)|confirmation\s+deadline.{0,25}miss|miss.{0,25}confirmation\s+deadline)\b|(?:காலக்கெடு|கடைசி\s*தேதி|deadline).{0,25}(?:தவற|முடிந்த|போய்விட்ட|miss)/i.test(q);
    const asksSupplementary =
      /\b(?:supplementary\s+counselling|round\s*3\s+(?:or|and)\s+supplementary|round\s*3\s+(?:procedure|how|work))\b|துணைக்?\s*கலந்தாய்வு|supplementary/i.test(q);
    const asksDeclineUpward = /\bdecline\s*(?:&|and)\s*upward\b/i.test(q);
    let body = wantsJoining
      ? getOfficialKnowledgeText("K12", language)
      : getOfficialKnowledgeText("K04", language);
    if (asksAcceptUpwardWhere) {
      const k12 = getOfficialKnowledgeText("K12", language);
      const lead = ta
        ? "'Accept & Upward' தேர்வு செய்தால் நீங்கள் ஒதுக்கப்பட்ட கல்லூரிக்குப் பதிலாக அருகிலுள்ள TFC (TNEA Facilitation Centre) மையத்திற்கு அசல் சான்றிதழ்கள் மற்றும் உரிய கட்டண/விலக்கு ஆதாரத்துடன் நேரில் சென்று அறிக்கை சமர்ப்பிக்க வேண்டும் (கல்லூரியில் சேரச் செல்ல வேண்டியது 'Accept & Join' தேர்வு செய்தால் மட்டுமே).\n\n"
        : "For 'Accept & Upward', you must report in person to your nearest TFC (TNEA Facilitation Centre) — NOT the allotted college — with your original certificates and applicable fee or verified exemption proof to hold the seat. (Reporting directly to the college applies to 'Accept & Join'.)\n\n";
      body = `${lead}${k12}`;
    } else if (asksMissedDeadline) {
      const lead = ta
        ? "தற்காலிக ஒதுக்கீட்டை உறுதிப்படுத்தும் காலக்கெடுவைத் (Confirmation Deadline) தவறவிட்டால், அந்தச் சுற்றில் ஒதுக்கப்பட்ட தற்காலிக இடத்தை இழக்கும் அபாயம் உள்ளது — அடுத்த சுற்றில் பங்கேற்க முடியுமா என்பது நடப்பு ஆண்டு TNEA அதிகாரப்பூர்வ விதிகளையே பொறுத்தது. உடனடியாக tneaonline.org அறிவிப்புகளைச் சரிபார்த்து, அருகிலுள்ள TFC மையம் அல்லது tneacare@gmail.com-ஐத் தொடர்புகொள்ளவும்.\n\n"
        : "Missing the tentative allotment confirmation deadline risks forfeiting that tentative seat, and eligibility for subsequent rounds depends strictly on current-cycle official TNEA rules. Check your portal on tneaonline.org and contact your nearest TFC or tneacare@gmail.com immediately.\n\n";
      body = `${lead}${body}`;
    } else if (asksSupplementary) {
      const lead = ta
        ? "Round 3 மற்றும் துணைக் கலந்தாய்வு (Supplementary Counselling): (1) Round 3 என்பது முதன்மை TNEA கலந்தாய்வின் மூன்றாம் சுற்று — இதில் உங்கள் தரவரிசை வட்டத்திற்குள் விருப்பப் பதிவு, தற்காலிக ஒதுக்கீடு மற்றும் சேர்க்கை/உறுதிப்பாடு நடைபெறும். (2) முதன்மை சுற்றுகள் முடிந்த பிறகு மீதமுள்ள காலியிடங்களுக்காக DoTE அதிகாரப்பூர்வமாக அறிவித்தால் மட்டுமே Supplementary கலந்தாய்வு நடைபெறும்; தகுதி, காலி இடப் பட்டியல் மற்றும் தேதிகள் அந்தந்த ஆண்டின் tneaonline.org அறிவிப்பைப் பொறுத்தவை.\n\n"
        : "Round 3 & Supplementary Counselling: (1) Round 3 is the third main online counselling round for candidates in that rank band, following standard choice filling, tentative allotment, and confirmation steps. (2) Supplementary counselling is conducted only after main rounds if notified by DoTE for remaining unfilled vacancies — exact eligibility, seat matrix, and schedule are governed strictly by current-year notices on tneaonline.org.\n\n";
      body = `${lead}${body}`;
    }
    if (asksDeclineUpward) {
      const declineNote = ta
        ? "\n\n'Decline & Upward' முக்கிய அபாயம்: இதில் நீங்கள் தற்போதைய தற்காலிக ஒதுக்கீட்டை விட்டுக்கொடுக்கிறீர்கள் (Relinquish). மேலே உள்ள விருப்பங்களில் இடம் கிடைத்தால் மட்டுமே புதிய இடம் ஒதுக்கப்படும்; மேலே இடம் கிடைக்காவிட்டால், முன்பு கிடைத்த இடமும் ரத்தாகி இந்தச் சுற்றில் இடம் இல்லாத நிலை ஏற்படலாம் — எனவே நிச்சயம் சேர விரும்பாத இடத்திற்கு மட்டுமே 'Decline & Upward' தேர்வு செய்யுங்கள்."
        : "\n\nKey risk of 'Decline & Upward': You explicitly relinquish your current tentative seat (no fee/TFC reporting for that seat). If a higher preference opens, you get upgraded; if NO higher preference opens, you lose the relinquished seat for that round and may go unallotted in that round (though subsequent-round eligibility follows current official TNEA rules).";
      body = `${body}${declineNote}`;
    }
    return {
      handled: true,
      intent: "POST_ALLOTMENT_AND_MISSED_DEADLINE",
      reply: body,
      actions: [guideAction(ta), officialPortalAction(ta)],
      followUps: ta
        ? ["Accept & Join மற்றும் Accept & Upward வேறுபாடு என்ன?", "7.5% / முதல் பட்டதாரி சலுகைகளுக்கு என்ன சான்றிதழ் தேவை?"]
        : ["What certificates should I carry to the TFC or college?", "How do First Graduate and 7.5% fee rules work?"],
      suppressStaleSearchActions: true,
      evidenceCategories: ["VERIFIED"],
    };
  }

  // 7. Affordability & Scholarships (K06–K11) — zero false prediction blocks!
  const isActive75ExpenseFollowUp =
    activeTopic === "seven_point_five" &&
    /\b(?:expenses?|covered|coverage|hostel|mess|tuition|fees?)\b|செலவு|விடுதி|உணவு|கட்டணம்/i.test(q) &&
    detectM9ExplicitCollegeCodes(q).length === 0;
  if (isAffordabilityOrScholarshipQuery(q) || isActive75ExpenseFollowUp) {
    const isTfwVs75 =
      /\b(?:aicte\s*tfw|tuition\s+fee\s+waiver|\btfw\b)\b/i.test(q) &&
      /(?:7\.5|govt\.?\s*school|government\s*school|அரசுப்?\s*பள்ளி)/i.test(q);
    if (isTfwVs75) {
      const reply = ta
        ? "AICTE TFW மற்றும் 7.5% அரசுப் பள்ளி ஒதுக்கீடு இரண்டும் வெவ்வேறு திட்டங்கள்:\n\n1. AICTE Tuition Fee Waiver (TFW) [TNEA 2026 கையேடு]:\n• தகுதி: சுயநிதி (Self-Financing) மற்றும் அரசு உதவி பெறும் (SS) பிரிவுகளில் (அதிகபட்சம் 5% இடங்கள்) குடும்ப ஆண்டு வருமானம் ₹8.0 லட்சத்திற்குக் கீழ் உள்ள மாணவர்களுக்கு.\n• சலுகை: கல்விக் கட்டணம் (Tuition Fee) மட்டுமே விலக்கு — விடுதி, உணவு, பேருந்து தனி.\n\n2. 7.5% அரசுப் பள்ளி ஒதுக்கீடு [TN Act 14/2021, G.O. 221]:\n• தகுதி: தமிழ்நாடு அரசுப் பள்ளிகளில் 6–12 தொடர்ந்து பயின்று TNEA அதிகாரப்பூர்வ சரிபார்ப்பில் தேர்ச்சி பெற்ற மாணவர்களுக்கு.\n• சலுகை: கல்விக் கட்டணம், விடுதிக் கட்டணம் மற்றும் மேம்பாட்டுக் கட்டணம் (உணவுச் செலவு தனி — tneaonline.org பிரிவு 7.1 மற்றும் கல்லூரியில் உறுதிப்படுத்தவும்).\n\nநடப்பு ஆண்டு வருமான வரம்பு, விண்ணப்ப நடைமுறை மற்றும் இரண்டு சலுகைகளின் பொருத்தத்தை tneaonline.org மற்றும் சேரும் கல்லூரியில் சரிபார்க்கவும்."
        : "AICTE TFW and the 7.5% Government School Quota are separate schemes:\n\n1. AICTE Tuition Fee Waiver (TFW) [TNEA 2026 Brochure]:\n• Eligibility: Parental annual income below Rs. 8.0 lakhs; applies up to 5% intake in Self-Financing and Aided (SS) programmes.\n• Coverage: Tuition fee ONLY (hostel, mess, and transport remain separate).\n\n2. 7.5% Government School Quota [TN Act 14/2021, G.O. (Ms.) No. 221]:\n• Eligibility: Continuous Class 6–12 study in eligible TN Government schools, subject to official TNEA verification.\n• Coverage: Applicable tuition, hostel, and development fees (mess expenses are distinct — verify exact terms in TNEA 2026 Brochure Section 7.1 and with the college).\n\nVerify current-year income ceilings, application rules, and scheme compatibility directly on tneaonline.org and with the allotted college.";
      return {
        handled: true,
        intent: "AFFORDABILITY_AND_SCHOLARSHIPS",
        reply,
        actions: [guideAction(ta), officialPortalAction(ta)],
        followUps: ta
          ? ["முதல் பட்டதாரி மற்றும் Post-Matric சேர்த்துப் பெறலாமா?", "கல்லூரியில் 4-ஆண்டு மொத்தச் செலவு பற்றி என்ன கேட்க வேண்டும்?"]
          : ["What extra costs besides tuition should I check before joining?", "How does First Graduate tuition concession work?"],
        suppressStaleSearchActions: true,
        evidenceCategories: ["VERIFIED", "UNKNOWN"],
      };
    }
    const isSsConcessionAsk =
      /(?:self[\s-]*supporting|\(ss\)|செல்ஃப்\s*சப்போர்ட்டிங்)/i.test(q) &&
      /(?:7\.5|first\s+graduate|முதல்\s*பட்டதாரி|concession|waiver|scholarship|சலுகை|உதவித்தொகை|பொருந்துமா)/i.test(q);
    if (isSsConcessionAsk) {
      const k05 = getOfficialKnowledgeText("K05", language);
      const reply = ta
        ? `${k05}\n\nSelf-Supporting (SS) பிரிவில் 7.5% & முதல் பட்டதாரி சலுகை:\n• 7.5% அரசுப் பள்ளி ஒதுக்கீடு (G.O. 221) மற்றும் முதல் பட்டதாரி (G.O. 85) சலுகைகள் ஒற்றைச் சாளர TNEA கலந்தாய்வில் அதிகாரப்பூர்வமாகச் சரிபார்க்கப்பட்டுச் சேர்க்கை பெறும் தகுதியுடைய மாணவர்களுக்குப் பொருந்தும் — ஆனால் (SS) பிரிவுகளுக்கான கட்டண உச்சவரம்பு, திரும்பப்பெறும் தொகை மற்றும் நடைமுறை விதிகள் கல்லூரி மற்றும் நடப்பு அரசாணையைப் பொறுத்து மாறுபடலாம்.\n• எனவே, விருப்பப் பட்டியலில் (SS) குறியீட்டைச் சேர்க்கும் முன், 'இந்த SS பிரிவுக்கு 7.5% / First Graduate சலுகை முழுமையாகக் கழிக்கப்படுமா அல்லது வேறுபாட்டுத் தொகை கட்ட வேண்டுமா?' என கல்லூரி அலுவலகத்திலும் tneaonline.org-லும் எழுத்துப்பூர்வமாக உறுதிப்படுத்துங்கள்.`
        : `${k05}\n\n7.5% & First Graduate applicability on Self-Supporting (SS) seats:\n• Do not assume exact reimbursement caps, adjustment timing, or out-of-pocket differences are identical between Regular/Aided and Self-Supporting (SS) codes without checking current official circulars.\n• Before adding an (SS) code to your choice list, confirm in writing with the college office and current TNEA 2026 notices (tneaonline.org) whether 7.5% (G.O. 221) or First Graduate (G.O. 85) covers the full SS tuition slab or leaves a balance to pay, and remember hostel/mess/bus remain separate for First Graduate.`;
      return {
        handled: true,
        intent: "AFFORDABILITY_AND_SCHOLARSHIPS",
        reply,
        actions: [guideAction(ta), officialPortalAction(ta)],
        followUps: ta
          ? ["கல்லூரி அலுவலகத்தில் 4-ஆண்டு மொத்தச் செலவு பற்றி என்ன கேட்க வேண்டும்?", "7.5% G.O. 221 விடுதி மற்றும் உணவுக் கட்டண வேறுபாடு என்ன?"]
          : ["What 4-year fee questions should we ask the college office?", "What fees does G.O. 221 cover under the 7.5% quota?"],
        suppressStaleSearchActions: true,
        evidenceCategories: ["VERIFIED", "UNKNOWN"],
      };
    }
    const asksConcessionVsScholarship =
      /\b(?:tuition\s+fee\s+concessions?|fee\s+concessions?)\b|கட்டணச்?\s*சலுகை/i.test(q) &&
      /\b(?:other\s+scholarships?|scholarships?)\b|உதவித்தொகை/i.test(q);
    if (asksConcessionVsScholarship) {
      const k07 = getOfficialKnowledgeText("K07", language);
      const k10 = getOfficialKnowledgeText("K10", language);
      const intro = ta
        ? "கல்விக் கட்டணச் சலுகைகள் (Tuition Fee Concessions) மற்றும் பிற உதவித்தொகைகள் (Scholarships) இடையேயான முக்கிய வேறுபாடு:\n• கல்விக் கட்டணச் சலுகைகள் (எ.கா. முதல் பட்டதாரி சலுகை / AICTE TFW) முக்கியமாகக் கல்விக் கட்டணத்தை மட்டும் குறைக்கும் அல்லது விலக்கும் — விடுதி, உணவு மற்றும் போக்குவரத்துச் செலவுகள் தனியாக இருக்கும்.\n• பிற உதவித்தொகைகள் / மாதாந்திர உதவித் திட்டங்கள் (எ.கா. Post-Matric SC/ST/SCC, BC/MBC உதவித்தொகை, புதுமைப் பெண், தமிழ் புதல்வன்) தனிப்பட்ட தகுதி மற்றும் வருமான/சமூக நிபந்தனைகளின் கீழ் வழங்கப்படுகின்றன; ஒரே நேரத்தில் பல திட்டங்களைப் பெறும் விதிகள் அதிகாரப்பூர்வ அறிவிப்பைப் பொறுத்தவை.\n\n"
        : "Key difference between tuition fee concessions and other scholarships:\n• Tuition fee concessions (such as First Graduate Tuition Concession or AICTE TFW) reduce or waive tuition fee only — hostel, mess, transport, and exam/lab fees remain separate.\n• Other scholarships and monthly financial-support schemes (such as Post-Matric SC/ST/SCC, BC/MBC scholarships, Pudhumai Penn, and Tamil Pudhalvan) have separate eligibility, income, and school-study conditions, and whether two schemes can be combined depends on current official rules.\n\n";
      return {
        handled: true,
        intent: "AFFORDABILITY_AND_SCHOLARSHIPS",
        reply: `${intro}${k07}\n\n${k10}`,
        actions: [guideAction(ta), officialPortalAction(ta)],
        followUps: ta
          ? ["7.5% அரசுப் பள்ளி ஒதுக்கீட்டில் விடுதி மற்றும் உணவுச் செலவு அடங்குமா?", "கல்லூரியில் 4-ஆண்டு மொத்தச் செலவு பற்றி என்ன கேட்க வேண்டும்?"]
          : ["What expenses are covered under the 7.5% Government School quota?", "What 4-year fee questions should we ask the college office?"],
        suppressStaleSearchActions: true,
        evidenceCategories: ["VERIFIED", "UNKNOWN"],
      };
    }
    const extractedIds = extractRequestedKnowledgeUnitIds(q).filter(
      (id): id is "K06" | "K07" | "K08" | "K09" | "K10" | "K11" =>
        id === "K06" || id === "K07" || id === "K08" || id === "K09" || id === "K10" || id === "K11"
    );
    const activeScholarshipIds: readonly OfficialKnowledgeId[] =
      extractedIds.length > 0
        ? extractedIds
        : [isActive75ExpenseFollowUp ? "K06" : "K11"];
    const baseText = activeScholarshipIds.map((id) => getOfficialKnowledgeText(id, language)).join("\n\n");
    const asksHostelOrMess = /\b(?:hostel|mess)\b|விடுதி|உணவு/i.test(q);
    const onlyTuitionOrDbtSchemes = activeScholarshipIds.every(
      (id) => id === "K07" || id === "K08" || id === "K09" || id === "K10"
    );
    const hostelUnknownNote =
      asksHostelOrMess && onlyTuitionOrDbtSchemes
        ? ta
          ? "\n\nவிடுதி & உணவுச் செலவுக் குறிப்பு: மேலே உள்ள திட்டங்கள் கல்லூரி விடுதி மற்றும் உணவுக் கட்டணத்தை முழுமையாக ஈடுகட்டுவதாக இங்கு உறுதிப்படுத்தப்படவில்லை (முதல் பட்டதாரி கல்விக் கட்டணத்திற்கு மட்டுமே பொருந்தும்). ஒவ்வொரு கல்லூரியின் துல்லியமான விடுதி/உணவுக் கட்டணத்தையும் பொருந்தக்கூடிய நலத்துறை விடுதி உதவி விதிகளையும் அதிகாரப்பூர்வக் கட்டணச் சுற்றறிக்கையில் சரிபார்க்கவும்."
          : "\n\nHostel & mess fee note: The schemes above do not automatically establish full hostel or mess fee exemption (First Graduate applies to tuition only; Pudhumai Penn/Tamil Pudhalvan provide DBT support subject to current official rules). Verify exact current hostel and mess charges directly on each college's written fee circular."
        : "";
    return {
      handled: true,
      intent: "AFFORDABILITY_AND_SCHOLARSHIPS",
      reply: `${baseText}${hostelUnknownNote}`,
      actions: [guideAction(ta), officialPortalAction(ta)],
      followUps: ta
        ? ["கல்வி, விடுதி தவிர வேறு என்ன கட்டணங்களைச் சரிபார்க்க வேண்டும்?", "முதல் பட்டதாரி மற்றும் Post-Matric சேர்த்துப் பெறலாமா?"]
        : ["What extra costs besides tuition should I check before joining?", "How does Regular vs. Self-Supporting (SS) affect fees?"],
      suppressStaleSearchActions: true,
      evidenceCategories: ["VERIFIED", "UNKNOWN"],
    };
  }

  // 8. Official rules & procedural eligibility (K01 Nativity, K02 CBSE/Improvement, K03 7.5% Aided-school)
  if (isOfficialRuleProceduralQuery(q)) {
    let knowledgeId: "K01" | "K02" | "K03" = "K02";
    if (
      /nativity|இருப்பிடச்?\s*சான்றிதழ்/i.test(q) ||
      /\b(?:tn\s+native|tamil\s+nadu\s+native|native\s+of\s+tamil\s+nadu|outside\s+tamil\s+nadu)\b|தமிழ்நாடு\s*பூர்வீக|வெளிமாநில/i.test(q)
    ) {
      knowledgeId = "K01";
    } else if (/(?:7\.5|aided\s*school|govt\.?\s*aided|government[- ]aided|அரசு\s*உதவி)/i.test(q)) {
      knowledgeId = "K03";
    }
    return {
      handled: true,
      intent: "OFFICIAL_RULE_GUIDANCE",
      reply: getOfficialKnowledgeText(knowledgeId, language),
      actions: [guideAction(ta), officialPortalAction(ta)],
      followUps: ta
        ? ["7.5% ஒதுக்கீட்டிற்கு எந்தக் கட்டணங்கள் அரசால் செலுத்தப்படும்?", "கலந்தாய்வு மற்றும் Upward Movement எப்படி வேலை செய்கிறது?"]
        : ["What fees does G.O. 221 cover under the 7.5% quota?", "How do choice filling and Upward Movement work?"],
      suppressStaleSearchActions: true,
      evidenceCategories: ["VERIFIED"],
    };
  }

  return null;
}
