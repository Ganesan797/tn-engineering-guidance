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
import { getOfficialKnowledgeText } from "./official-tnea-knowledge.ts";
import { toNormalizedMentorText } from "./tamil-language-aliases.ts";
import type { MentorSiteAction } from "./types.ts";

export type PracticalCounsellingIntent =
  | "CHOICE_ORDER_BACKUP_TRAP"
  | "PRE_LOCK_CHECKLIST"
  | "CHOICE_AUDIT_EXPLANATION"
  | "LOW_CUTOFF_AND_ALTERNATIVES"
  | "PARENT_STUDENT_CONFLICT"
  | "POST_ALLOTMENT_AND_MISSED_DEADLINE"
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
  const asksAlternatives =
    /\b(?:alternative\s+pathways?|other\s+(?:than|options?\s+besides)\s+engineering|diploma\s+lateral|lateral\s+entry|b\.?\s*sc\.?\s*(?:cs|computer|it)|polytechnic|without\s+engineering|instead\s+of\s+engineering|not\s+sure\s+about\s+engineering|low\s+cutoff)\b|மாற்றுப்?\s*படிப்பு|வேறு\s*என்ன\s*படிக்கலாம்|டிப்ளமோ|பாலிடெக்னிக்|குறைந்த\s*கட்-?ஆஃப்|கட்-?ஆஃப்\s*ரொம்ப\s*கம்மி/i.test(q);
  if (asksAlternatives) return true;
  // Detect explicit low numeric cutoff (< 140) with anxiety / "what options" phrasing
  const m = q.match(/\b(1[0-3]\d(?:\.\d+)?|[7-9]\d(?:\.\d+)?)\b/);
  if (m && /\b(?:cutoff|cut[- ]?off|mark|marks|score|mbc|bc|bcm|sc|sca|st|oc)\b|கட்-?ஆஃப்|மதிப்பெண்/i.test(q)) {
    const anxiousOrPathway =
      /\b(?:worried|scared|anxious|low|options?|what\s+(?:can|should)\s+i|alternative|other|diploma|anything|possible)\b|கவலை|பயம்|பயமா|குறைவ|கம்மி|வேற\s*என்ன|வாய்ப்பு|என்ன\s*செய்யலாம்/i.test(q);
    if (anxiousOrPathway) return true;
  }
  return false;
}

function isChoiceOrderBackupTrapQuery(q: string): boolean {
  return /\b(?:safe\s+(?:college|choice|option).{0,40}(?:dream|first|#1|choice\s*1|before|above)|backup.{0,30}(?:choice\s*#?\s*1|first\s*choice|#1|before|above)|put\s+a\s+safe\s+(?:college|option)|order\s+my\s+choice|choice\s*#?\s*1\s+(?:backup|safe|strategy))\b|(?:பாதுகாப்பான|பேக்கப்).{0,30}(?:முதல்|#1|முன்னால்|மேலே)|முதல்\s*விருப்ப(?:மா|மாக).{0,25}(?:பேக்கப்|safe)/i.test(q);
}

function isPreLockChecklistQuery(q: string): boolean {
  return /\b(?:pre[- ]?lock|before\s+locking|before\s+i\s+lock|lock(?:ing)?\s+(?:my\s+)?choices?|final\s+checklist|shortlist\s+checklist|ready\s+to\s+lock|review\s+(?:my\s+)?(?:shortlist|choice\s*list)|check\s+(?:my\s+)?(?:shortlist|choice\s*list))\b|(?:lock|லாக்|பூட்டு).{0,25}(?:முன்|செய்வதற்கு|பட்டியல்)|(?:பட்டியலை?|விருப்பப்?\s*பட்டியல்).{0,25}(?:lock|லாக்|பூட்டு|சரிபார்க்க|checklist)/i.test(q);
}

function isChoiceAuditExplanationQuery(q: string): boolean {
  return /\b(?:choice\s+auditor|look[- ]?alike\s+code|duplicate\s+choice|upward\s+movement\s+inversion|why\s+is\s+it\s+warning|inversion\s+warning)\b|(?:ஒரே\s*மாதிரி\s*குறியீடு|நகல்\s*விருப்பம்|ஆடிட்டர்\s*எச்சரிக்கை)/i.test(q);
}

function isParentStudentConflictQuery(q: string): boolean {
  return /\b(?:parents?\s+(?:want|prefer|insist|force|disagree|pressure)|my\s+father\s+wants|my\s+mother\s+wants|family\s+pressure|conflict.{0,20}parents?|disagree\s+with\s+parents?|convince\s+(?:my\s+)?parents?)\b|(?:பெற்றோர்|அப்பா|அம்மா).{0,35}(?:சொல்றாங்க|சொல்கிறார்கள்|விருப்பம்|அழுத்தம்|நிர்ப்பந்தம்|வேண்டாம்|ஒப்புக்கொள்ள|புரியவைப்பது)/i.test(q);
}

function isPostAllotmentOrDeadlineQuery(q: string): boolean {
  return /\b(?:missed\s+(?:the\s+)?deadline|miss(?:ed)?\s+(?:confirmation|allotment|reporting)|supplementary\s+counselling|after\s+downloading\s+(?:the\s+)?provisional|accept\s*(?:&|and)\s*upward|decline\s*(?:&|and)\s*upward|post[- ]?allotment\s+joining|joining\s+responsibilities|report\s+to\s+(?:the\s+)?college|round\s*3\s+(?:missed|supplementary|join|after|procedure|what\s+next))\b|(?:காலக்கெடு|கடைசி\s*தேதி).{0,25}(?:தவற|முடிந்த|போய்விட்ட)|(?:துணைக்?\s*கலந்தாய்வு|supplementary)|(?:தற்காலிக\s*ஒதுக்கீ|ஒதுக்கீட்டு\s*ஆணை).{0,30}(?:பதிவிறக்க|சேர்வது|அடுத்தது|என்ன\s*செய்ய)|accept\s*&\s*upward|upward\s*movement.{0,25}(?:பழைய|ரத்த|cancel|சீட்)/i.test(q);
}

function isOfficialRuleProceduralQuery(q: string): boolean {
  if (/\b(?:cbse|icse|other\s+board)\b.{0,30}\b(?:cutoff|cut[- ]?off|normalization|formula|calculate)\b|\b(?:normalization|normalisation)\b/i.test(q)) {
    return true;
  }
  if (/\b(?:improvement\s+(?:exam|marks?))\b|மேம்பாட்டுத்?\s*தேர்வு|இம்ப்ரூவ்மென்ட்/i.test(q)) {
    return true;
  }
  if (/\b(?:nativity\s+certificate|nativity\s+rule)\b|இருப்பிடச்?\s*சான்றிதழ்/i.test(q)) {
    return true;
  }
  if (/(?:7\.5|govt\.?\s*aided|government[- ]aided|aided\s*school).{0,35}(?:eligible|eligibility|quota|kidaikkuma|kedaikuma|தகுதி|உண்டா|கிடைக்குமா)/i.test(q)) {
    return true;
  }
  return false;
}

function isAffordabilityOrScholarshipQuery(q: string): boolean {
  return /\b(?:first\s+graduate|pudhumai\s+penn|tamil\s+pudhalvan|post[- ]?matric|pmss|aicte\s+tfw|g\.?o\.?\s*221|go\s*221|hidden\s+charges?|besides\s+tuition|total\s+4[- ]?year\s+cost|affordability\s+checklist)\b|(?:முதல்\s*பட்டதாரி|புதுமைப்?\s*பெண்|தமிழ்ப்?\s*புதல்வன்|தமிழ்\s*புதல்வன்|போஸ்ட்\s*மெட்ரிக்|மறைமுகக்?\s*கட்டணம்|மொத்த\s*செலவு)/i.test(q) ||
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
  language: SupportedLanguage
): PracticalCounsellingResult | null {
  const q = toNormalizedMentorText(rawQuestion);
  const ta = language === "ta";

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
    const reply = ta
      ? `குறைந்த கட்-ஆஃப் மதிப்பெண் இருப்பதால் கவலைப்பட வேண்டாம் — பல நல்ல கல்வி வழிகள் உள்ளன:\n\n1. TNEA-க்குள் விரிவான ஆராய்ச்சி: முதல் சுற்று (Round 1) மதிப்பெண்களை மட்டுமே பார்த்துத் தயங்க வேண்டாம். பல கல்லூரிகளில் சுற்று 2 மற்றும் சுற்று 3 (R2/R3) ஒதுக்கீடுகளில் பரந்த விருப்பங்கள் இருக்கும் — உங்கள் மாவட்டம்/அருகிலுள்ள மாவட்டங்களில் உள்ள பல பாடப்பிரிவுகளையும் Choice Planner-ல் அனைத்து சுற்றுகளுடனும் (All Rounds) பாருங்கள்.\n2. மாற்றுப் படிப்பு வழிகள் (விழிப்புணர்விற்காக மட்டுமே):\n• பாலிடெக்னிக் டிப்ளமோ (Diploma) + நேரடி 2-ஆம் ஆண்டு பொறியியல் (Lateral Entry — DoTE, tndte.gov.in).\n• B.Sc. Computer Science / IT / Data Science / Physics / Maths போன்ற இளங்கலைப் பட்டங்கள்.\n• Allied Health Sciences, வணிகவியல்/பொருளாதாரம், சட்டம் அல்லது திறன்-அடிப்படை சான்றிதழ் படிப்புகள்.\n\nமுக்கியம்: இங்கு பொறியியல் சாரா சேர்க்கைத் தேதிகளோ கட்-ஆஃப்போ இல்லை; அவற்றை அதிகாரப்பூர்வத் தளங்களில் நேரடியாகச் சரிபார்க்கவும். உங்களுக்குப் பிடித்த பாடம் அல்லது இலக்கைப் பகிர்ந்தால் அதற்கேற்ப ஆராயலாம்.`
      : `A lower cutoff mark does not close off strong career options — stay calm and explore systematically:\n\n1. Explore broadly inside TNEA: Do not judge your options by Round 1 benchmarks alone. Many colleges see allotments in Rounds 2 and 3 (R2/R3). Use the Choice Planner with 'All Rounds' enabled across nearby districts and broader branches to inspect 2024–2026 historical observations without guessing.\n2. Alternative educational pathways (awareness only):\n• Polytechnic Diploma followed by direct 2nd-year B.E./B.Tech Lateral Entry (DoTE, tndte.gov.in).\n• B.Sc. Computer Science / IT / Data Science / Maths / Physics.\n• Allied Health Sciences, Commerce, Law, or focused practical skill certifications.\n\nNote: Non-engineering admission rules and dates are outside TNEA scope — verify directly on the respective official portals. Tell me which subjects or career areas interest you and we can explore those together.`;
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

  // 6. Post-allotment joining, Accept & Upward cancellation, missed deadline, supplementary (K04 + K12)
  if (isPostAllotmentOrDeadlineQuery(q)) {
    const wantsJoining = /\b(?:after\s+downloading|joining\s+responsibilities|report\s+to\s+(?:the\s+)?college|post[- ]?allotment)\b|(?:பதிவிறக்க|சேர்வது|அடுத்தது)/i.test(q);
    const body = wantsJoining
      ? getOfficialKnowledgeText("K12", language)
      : getOfficialKnowledgeText("K04", language);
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
  if (isAffordabilityOrScholarshipQuery(q)) {
    let knowledgeId: "K06" | "K07" | "K08" | "K09" | "K10" | "K11" = "K11";
    if (/pudhumai\s+penn|புதுமைப்?\s*பெண்|moovalur/i.test(q)) {
      knowledgeId = "K08";
    } else if (/tamil\s+pudhalvan|தமிழ்ப்?\s*புதல்வன்|தமிழ்\s*புதல்வன்/i.test(q)) {
      knowledgeId = "K09";
    } else if (/post[- ]?matric|pmss|aicte\s+tfw|compatibility|போஸ்ட்\s*மெட்ரிக்/i.test(q)) {
      knowledgeId = "K10";
    } else if (/first\s+graduate|முதல்\s*பட்டதாரி/i.test(q)) {
      knowledgeId = "K07";
    } else if (/(?:7\.5|government\s*school|govt\.?\s*school|g\.?o\.?\s*221|go\s*221|அரசுப்?\s*பள்ளி)/i.test(q)) {
      knowledgeId = "K06";
    }
    return {
      handled: true,
      intent: "AFFORDABILITY_AND_SCHOLARSHIPS",
      reply: getOfficialKnowledgeText(knowledgeId, language),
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
    if (/nativity|இருப்பிடச்?\s*சான்றிதழ்/i.test(q)) {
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
