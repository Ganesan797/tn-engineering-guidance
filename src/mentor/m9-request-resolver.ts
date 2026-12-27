import type { M9EffectiveRequest, M9RequestOperations, M9SearchState, StudentPreferenceContext } from "./types.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import { updateM9Preferences } from "./m9-preferences.ts";
import { detectRequestedBranchCodes } from "./context-resolver.ts";
import { detectM9EducationalBranchCodes, detectM9NamedCollegeCodes, detectM9Stage3Handoff, hasAmbiguousM9CollegeMention, hasNegatedM9SearchFilter, hasUnresolvedNamedInstitutionReference } from "./m9-handoff.ts";
import { classifyM10GuidanceScope } from "./m10-guidance-scope.ts";
import { toNormalizedMentorText } from "./tamil-language-aliases.ts";
import type { M9PendingSlot, M9PendingTask } from "./types.ts";

function operation(value: string | undefined, previous: string | undefined, clear: boolean): M9RequestOperations["branch"] {
  if (clear) return "CLEAR";
  if (!value) return previous ? "KEEP" : "UNSPECIFIED";
  return previous && previous !== value ? "REPLACE" : "SET";
}

function explicitSearchPhrase(question: string): boolean {
  return /\b(?:browse|search|find|list|show(?:\s+me)?|directory|cut[\s-]?off|marks|rank|allotment|round|compare|filter|colleges?\s+(?:in|near|around|for|offering|with))\b|கல்லூரிகளை|கல்லூரி(?:கள்|களை)?\s*(?:காட்டு|தேடு|பார்|பட்டிய|வேணும்|வேண்டும்)|தேடு|ஒப்பீடு|கட்\s*ஆஃப்|கட்-?ஆஃப்|தரவரிசை|ஒதுக்கீட்(?:டு|டை|டில்)?|ஒதுக்கீடு|பார்க்கலாமா|பார்க்கணும்/i.test(question);
}

function explicitDirectoryActionPhrase(question: string): boolean {
  return /\b(?:browse|search|find|list|show(?:\s+me)?|open\s+(?:the\s+)?directory|filter\s+(?:by|colleges?)|which\s+colleges?|what\s+colleges?|colleges?\s+(?:in|near|around)\s+[a-z])\b|colleges?\s*(?:சொல்லு|சொல்லுங்க|காட்டு|பார்க்க)|கல்லூரிகளைக்?\s*(?:காட்டு|தேடு|பட்டியலிடு|பார்)|கல்லூரிகள்\s*(?:என்ன|காட்டு|தேடு|பார்க்கலாமா|பார்க்க)|எந்த(?:க்|\s+)\s*கல்லூரிகள்/i.test(question);
}

function educationalQuestion(question: string): boolean {
  return /\b(?:careers?|job|jobs|study|learn|branch|field|difference|skills?|higher study|interest|interested|prefer|design|machines?|electronics|engineering(?!\s+colleges?\b)|what\s+is|what\s+does\b.*\bmean\b|meaning|explain|tell\s+me\s+about|why|how\s+(?:do|does|is|are|to|can|hard|should)|should\s+i|what\s+should\s+i\s+ask|will\s+i|do\s+i\s+need|is\s+it|are\s+they|confuse|near\s+home|city\s+hub|affiliated|autonomous|worried|scared|afraid|anxious|epdi|eppadi|yen|ethukku|puriyala|pathi\s+simple|simple\s+ah\s+sollu)\b|வேலை|படிக்க|படிப்ப|கற்க|கற்றல்|கற்பார|பிரிவின்|துறை|வித்தியாசம்|ஆர்வம்|பிடிக்கும்|விருப்பம்|பொறியியல் என்றால்|என்ன அர்த்தம்|விளக்கு|பற்றி\s*சொல்லு|ஏன்|எப்படி|யோசிக்கணும்|முக்கியம்|முக்கியமா|கட்டாயமா|சமாளிக்க|தங்கிப்?\s*படிக்க|புரியல|எதைக்?\s*கேட்கணும்|உதாரணம்|எடுத்துக்காட்டு|தெரிந்துகொள்வது|சரிபார்ப்பது|முடிவு\s*எடுப்பது|பயமாக|கவலை/i.test(question);
}

function isNonLocationWordAfterPrep(word: string): boolean {
  return /^(?:Tamil|India|Indian|English|General|College|Colleges|Engineering|Round|Class|Government|Govt|Aided|University|Anna|Maths|Mathematics|Physics|Chemistry|Coding|Software|Hardware|Science|Semester|First|Second|Third|Fourth|Year|Total|School|Hostel|Campus|Branch|Branches|Course|Courses|Programme|Programmes|Degree|India|Placement|Placements|Fee|Fees|CS|CSE|IT|EC|ECE|EE|EEE|ME|CE|AD|AIDS|AI|DS|IC|EI|EIE|CH|AE|MT|MC|BT|AG|FT|CB|AL|AM|CY|IB|AU|PT|TX|BM|BME|OC|BC|BCM|MBC|SC|SCA|ST)$/i.test(word);
}

function hasUnknownCapitalizedLocation(question: string, hasDetectedCollege: boolean): boolean {
  if (hasDetectedCollege) return false;
  // Intentionally case-sensitive (no /i flag on the captured place name!) so ordinary lowercase words
  // like "in machines" or "in software" never trigger an unknown-district clarification.
  const prepRegex = /\b(?:in|near|around|district\s+of|from)\s+([A-Z][\p{L}-]{2,})\b/gu;
  for (const match of question.matchAll(prepRegex)) {
    const candidate = match[1];
    if (!isNonLocationWordAfterPrep(candidate)) return true;
  }
  return false;
}

function compareQuestion(question: string): boolean {
  const sanitizedForCompare = question.replace(
    /(?:எந்த|ஒன்றும்)?\s*மதிப்பெண்(?:ணும்)?\s*(?:இல்லாமல்|இல்லாம|இல்லை|தெரியாது)|\b(?:without|no|don't\s+have)\s+(?:any\s+)?marks?\b/gi,
    " "
  );
  const isRoundTransitionOnly =
    /(?:round\s*1|ரவுண்ட்\s*1|முதல்\s*சுற்று).*(?:round\s*2|ரவுண்ட்\s*2|இரண்டாம்\s*சுற்று)|(?:round\s*2|ரவுண்ட்\s*2|இரண்டாம்\s*சுற்று).*(?:மாற|shift|move|change|switch)/i.test(sanitizedForCompare) &&
    !/\b(?:cut[\s-]?off|marks?|rank|OC|BCM?|MBC|SCA?|ST)\b|கட்\s*ஆஃப்|கட்-?ஆஃப்|மதிப்பெண்|தரவரிசை/i.test(sanitizedForCompare);
  if (isRoundTransitionOnly) return false;
  // Emotional worries ("my cutoff is low, I am worried") or conceptual how-to-compare questions
  // without any numeric cutoff, community, or round are educational guidance, not historical search.
  const hasNumericOrCategory =
    /\b\d{2,3}(?:\.\d{1,2})?\b|\b(?:OC|BCM?|MBC|SCA?|ST)\b|\bround\s*[1-3]\b|சுற்று\s*[1-3]/i.test(sanitizedForCompare);
  if (
    !hasNumericOrCategory &&
    /\b(?:worried|scared|afraid|anxious|low|nervous|how\s+(?:do|can|should)\s+i\s+(?:compare|use|read|check))\b|பயம்|பயமாக|கவலை|குறைவாக|எப்படி\s*ஒப்பி/i.test(sanitizedForCompare)
  ) {
    return false;
  }
  return /\b(?:cut[\s-]?off|marks?|rank|round|allotment|historical|past\s+admission|previous[- ]year)\b|கட்\s*ஆஃப்|கட்-?ஆஃப்|மதிப்பெண்|தரவரிசை|சுற்று|ஒதுக்கீட்(?:டு|டை|டில்)?|ஒதுக்கீடு|வரலாற்று/i.test(sanitizedForCompare) ||
    (/\b(?:compare|comparison)\b/i.test(sanitizedForCompare) && /\b(?:cutoff|cut-off|marks?|rank|round|allotment|historical|previous[- ]year)\b/i.test(sanitizedForCompare)) ||
    (/(?:\b\d{2,3}(?:\.\d{1,2})?\b[\s\S]*\b(?:OC|BCM?|MBC|SCA?|ST)\b|\b(?:OC|BCM?|MBC|SCA?|ST)\b[\s\S]*\b\d{2,3}(?:\.\d{1,2})?\b)/i.test(sanitizedForCompare)) ||
    (/\b(?:OC|BCM?|MBC|SCA?|ST)\b/i.test(sanitizedForCompare) && /\b(?:cutoff|cut-off|marks?|rank|round|allotment|colleges?)\b|கட்-?ஆஃப்|மதிப்பெண்|கல்லூரி/i.test(sanitizedForCompare));
}

function collegeEvidenceQuestion(question: string, hasDetectedProgramme: boolean): boolean {
  const namedCollege = detectM9NamedCollegeCodes(question).length > 0;
  return (namedCollege && (hasDetectedProgramme || detectRequestedBranchCodes(question).length > 0 || /\b(?:course|programme|program|branch|lab(?:s|orator(?:y|ies))?|syllabus|fee|placement|opportunity|good\s+choice)\b/i.test(question) || /கல்லூரி|பாடம்|பாடப்பிரிவு|பாடத்திட்டம்|உள்ளதா|இருக்கிறதா|கிடைக்கிறதா/i.test(question))) ||
    /\b(?:at|in)\s+[A-Z0-9][\w.' -]{1,48}\b.*\b(?:college|programme|branch|course|lab|syllabus|fee|placement|opportunity)\b/i.test(question) ||
    /\b(?:college|programme)\b.*\b(?:syllabus|lab|fee|placement|opportunity)\b/i.test(question);
}

export function resolveM9EffectiveRequest(input: {
  question: string; language: SupportedLanguage; priorInterests?: StudentPreferenceContext;
  priorSearch?: M9SearchState; priorPendingTask?: M9PendingTask; explicitPreferences?: StudentPreferenceContext; reset?: boolean; now?: number;
}): M9EffectiveRequest {
  const q = toNormalizedMentorText(input.question).trim();
  const now = input.now ?? Date.now();
  const priorPending = !input.reset && input.priorPendingTask && input.priorPendingTask.expiresAt > now
    ? input.priorPendingTask
    : undefined;
  const conceptualScope = classifyM10GuidanceScope(q, priorPending?.missingSlots.includes("metricType"));
  const priorSearch = input.reset ? {} : input.priorSearch ?? {};
  const priorInterests = input.reset ? {} : input.priorInterests ?? {};
  const replacementParts = q.split(/\b(?:instead of|rather than)\b|பதிலாக/i);
  const currentQuery = replacementParts.length > 1
    ? /பதிலாக/i.test(q) ? replacementParts.at(-1) ?? q : replacementParts[0]
    : q;
  // Use the same governed college, district and programme vocabulary as the handoff.
  // No prior preferences are passed here: interests must not become search filters.
  const detected = detectM9Stage3Handoff(currentQuery);
  const negated = hasNegatedM9SearchFilter(currentQuery);
  const isEducationalPhrase = educationalQuestion(q);
  const isExplicitDirectoryAction = explicitDirectoryActionPhrase(q);
  const educational = Boolean(conceptualScope) || isEducationalPhrase || detectM9EducationalBranchCodes(currentQuery).length > 0;
  const compare = !conceptualScope && compareQuestion(q);
  const isExplicitOfferingOrAttributeQuery =
    /\b(?:offer|list|have|available|fees?|tuition|hostel|placement|salary|package|labs?|laborator(?:y|ies)|facilities|syllabus|curriculum|subjects?|good\s+choice)\b|உள்ளதா|இருக்கிறதா|கிடைக்கிறதா|கட்டணம்|விடுதி|வேலைவாய்ப்பு|ஆய்வகம்|பாடத்திட்டம்/i.test(q);
  const isNamedCollegeGeneralAdvice =
    /\b(?:what\s+should\s+i\s+ask|how\s+(?:can|do|should)\s+i\s+(?:find\s+out|check|verify)|my\s+(?:cousin|friend|brother|sister)|people\s+confuse|explain\s+what\b.*\bin\s+the\s+directory)\b|எதைக்?\s*கேட்கணும்|எப்படி\s*(?:தெரிந்துகொள்வது|சரிபார்ப்பது)/i.test(q);
  const collegeEvidence = !conceptualScope && collegeEvidenceQuestion(q, Boolean(detected.branch)) &&
    !isNamedCollegeGeneralAdvice &&
    (!isEducationalPhrase || Boolean(detected.branch) || isExplicitOfferingOrAttributeQuery);
  const namedColleges = detectM9NamedCollegeCodes(q);
  // An unresolved specific institution is not permission to broaden to its
  // district. Detection is based on the request's entity slot, not casing or
  // an institution-name suffix.
  const unresolvedNamedInstitution = (collegeEvidence || compare || isExplicitDirectoryAction || explicitSearchPhrase(q)) &&
    hasUnresolvedNamedInstitutionReference(q, namedColleges);
  const ambiguousCollegeReference = compare && hasAmbiguousM9CollegeMention(q);
  const hasPriorSearch = Boolean(priorSearch.district || priorSearch.districts?.length || priorSearch.branch || priorSearch.institutionType);
  const isShortFollowUpFilter = hasPriorSearch && !isEducationalPhrase && q.trim().length <= 40 &&
    (detected.districts.length > 0 || Boolean(detected.branch) || Boolean(detected.type));
  const isGeneralVerificationHowTo =
    /\bhow\s+(?:can|do|should)\s+i\s+(?:find\s+out|check|verify|know|compare)\b|எப்படி\s*(?:தெரிந்துகொள்வது|சரிபார்ப்பது|ஒப்பி)/i.test(q) &&
    detectM9NamedCollegeCodes(q).length === 0;
  const searchQualified = !conceptualScope && !isGeneralVerificationHowTo && (isExplicitDirectoryAction || explicitSearchPhrase(q) || collegeEvidence || compare || isShortFollowUpFilter ||
    (detected.districts.length > 0 && Boolean(detected.branch) && !isEducationalPhrase) ||
    Boolean(input.explicitPreferences?.location?.trim()));
  const type = detected.type;
  // The shared extractor already excludes negated occurrences and returns only a positive replacement.
  const positiveType = type ?? undefined;
  const positiveBranch = detected.branch ?? undefined;
  const explicitLocation = input.explicitPreferences?.location?.trim();
  const explicitDistricts = explicitLocation ? detectM9Stage3Handoff(explicitLocation).districts : [];
  const requestedDistricts = detected.districts.length
    ? detected.districts
    : explicitDistricts;
  const anyType = /\b(?:any|all|clear|remove|reset|drop|forget|without)\s+(?:types?\s+of\s+)?(?:college\s+)?(?:types?|colleges?)\b|(?:எல்லா|அனைத்து)\s*(?:type|வகை(?:யான)?)\s*(?:colleges?|கல்லூரி)|எந்த\s*வகை\s*கல்லூரி/i.test(q);
  const anyDistrict = /\b(?:anywhere|any\s+district|all\s+districts|no\s+district\s+preference|(?:clear|remove|reset|drop|forget|without)\s+(?:the\s+)?(?:district|location|place))\b|எந்த\s*மாவட்டமாக\s*இருந்தாலும்|மாவட்டம்\s*(?:நீக்கு|வேண்டாம்|வேணாம்|தவிர)/i.test(q);
  const anyBranch = /\b(?:any\s+branch|all\s+branches|no\s+branch\s+preference|(?:clear|remove|reset|drop|forget|without)\s+(?:the\s+)?(?:branch|course|department))\b|எந்தப்?\s*பிரிவாக\s*இருந்தாலும்|பிரிவு\s*(?:நீக்கு|வேண்டாம்|வேணாம்|தவிர)/i.test(q);
  // Only bind entity tokens into persistent search filters when the student actually asked for search/directory/cutoff/college-evidence,
  // or sent a pure non-educational filter/negation utterance (e.g. "Coimbatore", "Chennai instead", "I didn't mention government college").
  const useSearchTerms = !conceptualScope && (
    anyDistrict || anyBranch || anyType ||
    isExplicitDirectoryAction || compare || collegeEvidence || isShortFollowUpFilter ||
    (searchQualified && !isEducationalPhrase) ||
    !educational
  );
  const negatedFull = hasNegatedM9SearchFilter(q);
  const clearType = useSearchTerms && (anyType || ((negated.institutionType || negatedFull.institutionType) && !positiveType));
  const clearDistrict = useSearchTerms && (anyDistrict || (negated.district && requestedDistricts.length === 0));
  const clearBranch = useSearchTerms && (anyBranch || (negated.branch && !positiveBranch));
  const searchDistricts = useSearchTerms ? requestedDistricts : [];
  const searchBranch = useSearchTerms ? positiveBranch : undefined;
  const searchType = useSearchTerms ? positiveType : undefined;
  const district = searchDistricts[0];
  const priorDistricts = priorSearch.districts ?? (priorSearch.district ? [priorSearch.district] : []);
  const districtOperation: M9RequestOperations["district"] = clearDistrict
    ? "CLEAR"
    : searchDistricts.length === 0
      ? priorDistricts.length ? "KEEP" : "UNSPECIFIED"
      : priorDistricts.join("|") === searchDistricts.join("|") ? "KEEP" : priorDistricts.length ? "REPLACE" : "SET";
  const operations: M9RequestOperations = {
    district: districtOperation,
    branch: operation(searchBranch, priorSearch.branch, clearBranch),
    institutionType: operation(searchType, priorSearch.institutionType, clearType),
  };
  const explicitSwitchBackToTnea =
    (/\b(?:tnea|7\.5\s*%?|engineering|counselling|counseling|cutoff|cut-off|allotment|choice\s+order|shortlist)\b|பொறியியல்|கலந்தாய்வு|கட்-?ஆஃப்|ஒதுக்கீடு/i.test(q) &&
      !/\b(?:without\s+(?:engineering|tnea)|engineering\s+illama|non[- ]engineering)\b|பொறியியல்\s*(?:இல்லாமல்|வேண்டாம்)/i.test(q)) ||
    detectM9NamedCollegeCodes(q).length > 0 ||
    detectM9EducationalBranchCodes(q).length > 0;
  const activeSearch: M9SearchState = {
    ...(priorSearch.activeTrack && !(priorSearch.activeTrack === "tn_awareness" && explicitSwitchBackToTnea)
      ? { activeTrack: priorSearch.activeTrack }
      : {}),
    ...(priorSearch.subjectEligibilityContext ? { subjectEligibilityContext: priorSearch.subjectEligibilityContext } : {}),
    ...(operations.district === "KEEP"
      ? priorSearch.districts?.length ? { districts: priorSearch.districts } : priorSearch.district ? { district: priorSearch.district } : {}
      : searchDistricts.length > 1 ? { districts: searchDistricts } : district && operations.district !== "CLEAR" ? { district } : {}),
    ...(operations.branch === "KEEP" ? { branch: priorSearch.branch } : searchBranch ? { branch: searchBranch } : {}),
    ...(operations.institutionType === "KEEP" ? { institutionType: priorSearch.institutionType } : searchType ? { institutionType: searchType } : {}),
  };

  const updated = updateM9Preferences(priorInterests, q, input.explicitPreferences);
  const branchTopic = (educational || collegeEvidence)
    ? detectM9EducationalBranchCodes(currentQuery).slice(0, 3).join(",")
    : "";
  const discardedHasBranch = replacementParts.length > 1 && detectM9EducationalBranchCodes(replacementParts.slice(1).join(" ")).length > 0;
  const explicitCorrectionClearedBranch =
    /\b(?:actually|instead\s+of|rather\s+than|i\s+meant|sorry\s*,)\b|பதிலாக|இல்லை\s*,/i.test(q) &&
    /\b(?:engineering|technology|branch|course|field)\b|பொறியியல்|படிப்பு|துறை/i.test(q);
  const educationalInterests: StudentPreferenceContext = {
    ...(updated.interests ? { interests: updated.interests } : {}),
    ...(updated.strengths ? { strengths: updated.strengths } : {}),
    ...(updated.concerns ? { concerns: updated.concerns } : {}),
    ...(branchTopic
      ? { branchInterest: branchTopic }
      : !discardedHasBranch && !explicitCorrectionClearedBranch && priorInterests.branchInterest
        ? { branchInterest: priorInterests.branchInterest }
        : {}),
  };
  const clearOperation = clearType || clearDistrict || clearBranch;
  const filterMention = searchDistricts.length > 0 || searchBranch || searchType || clearOperation;
  const correction = /\b(?:actually|instead|rather|correction|change|switch|not|don't|didn't|without|avoid|vendaam|vendam|venam)\b|பதிலாக|மாற்று|வேண்டாம்|சொல்லவே\s*இல்ல(?:ை)?|கேட்கவில்லை|கேக்கல/i.test(q);
  const unknownLocation = useSearchTerms && !detected.districts.length && !anyDistrict &&
    hasUnknownCapitalizedLocation(q, namedColleges.length > 0);
  const ambiguous = ambiguousCollegeReference || unresolvedNamedInstitution || unknownLocation || (correction && !filterMention && !isEducationalPhrase && !branchTopic && Boolean(priorSearch.district || priorSearch.districts?.length || priorSearch.branch || priorSearch.institutionType));
  const clarification = ambiguous
    ? input.language === "ta"
      ? ambiguousCollegeReference ? "இந்தக் கல்லூரிச் சுருக்கப்பெயர் ஒன்றுக்கு மேற்பட்ட ஆளுகை செய்யப்பட்ட கல்லூரிகளுடன் பொருந்துகிறது. சரியான கல்லூரிப் பெயர் அல்லது நான்கு இலக்கக் குறியீட்டைத் தெரிவிக்கவும்; பிறகு பாதுகாப்பான ஒப்பீட்டைத் தொடரலாம்." : unknownLocation ? "இந்த இடம் அங்கீகரிக்கப்பட்ட மாவட்டப் பட்டியலில் தெளிவாக இல்லை. எந்த மாவட்டம் அல்லது அருகிலுள்ள நகரத்தைத் தேட வேண்டும்?" : "மாவட்டம், படிப்பு, அல்லது கல்லூரி வகை—இதில் எதை மாற்ற விரும்புகிறீர்கள்?"
      : ambiguousCollegeReference ? "That college abbreviation matches multiple governed institutions. Which exact college name or four-digit code do you mean? Then I can continue the historical comparison." : unresolvedNamedInstitution ? "I couldn’t resolve that institution to an exact governed TNEA college record. Please share its full official name or four-digit TNEA code; I won’t substitute other colleges from the same district. You can verify the official listing on tneaonline.org." : unknownLocation ? "I couldn’t match that place to a governed district. Which district or nearby city should I search?" : "Which filter would you like to change: district, branch, or college type?"
    : null;
  const currentIntent = conceptualScope === "RANK_METRIC" ? "CANONICAL_RULE"
    : conceptualScope ? "EDUCATIONAL_EXPLORATION"
    : ambiguous ? "CLARIFICATION"
    : compare ? "HISTORICAL_COMPARISON"
    : collegeEvidence ? "COLLEGE_EVIDENCE"
    : isExplicitDirectoryAction || (filterMention && !isEducationalPhrase && useSearchTerms) ? "DIRECTORY_SEARCH"
    : educational ? "EDUCATIONAL_EXPLORATION"
    : filterMention && useSearchTerms ? "DIRECTORY_SEARCH"
    : "EDUCATIONAL_EXPLORATION";
  const pureClarification = Boolean(priorPending && !educational && !collegeEvidence && !compare && !explicitSearchPhrase(q) &&
    (requestedDistricts.length > 0 || positiveBranch || positiveType || clearOperation) && q.length <= 80);
  const resolvedCollege = namedColleges.length === 1 || requestedDistricts.length === 1;
  const resumedPendingTask = pureClarification && Boolean(priorPending?.missingSlots.some(slot =>
    (slot === "college" && resolvedCollege) || (slot === "district" && requestedDistricts.length > 0) || (slot === "branch" && positiveBranch) || (slot === "institutionType" && positiveType)));
  const intent = resumedPendingTask && priorPending
    ? priorPending.intent
    : currentIntent;
  let pendingTask: M9PendingTask | null = null;
  if (conceptualScope === "RANK_METRIC") {
    // Only a non-sensitive missing metric label survives a follow-up. Numeric
    // ranks, marks and category values are never copied into session state.
    pendingTask = { intent: "CANONICAL_RULE", activeSearch: {}, missingSlots: ["metricType"], expiresAt: now + 30 * 60 * 1000 };
  } else if (ambiguous && currentIntent === "CLARIFICATION") {
    const pendingIntent = compare ? "HISTORICAL_COMPARISON" : collegeEvidence ? "COLLEGE_EVIDENCE" : "DIRECTORY_SEARCH";
    const missingSlots: M9PendingSlot[] = [];
    if (unknownLocation) missingSlots.push("district");
    if (unresolvedNamedInstitution) missingSlots.push("college");
    if (ambiguousCollegeReference) missingSlots.push("college");
    if (pendingIntent === "HISTORICAL_COMPARISON") missingSlots.push("cutoff", "community");
    if (namedColleges.length > 0 && !positiveBranch) missingSlots.push("programme");
    pendingTask = { intent: pendingIntent, activeSearch, missingSlots, expiresAt: now + 30 * 60 * 1000 };
  } else if (resumedPendingTask && priorPending) {
    const remaining = priorPending.missingSlots.filter((slot) =>
      !((slot === "college" && resolvedCollege) || (slot === "district" && requestedDistricts.length > 0) || (slot === "branch" && positiveBranch) || (slot === "institutionType" && positiveType))
    );
    pendingTask = remaining.length > 0
      ? { ...priorPending, activeSearch, missingSlots: remaining, expiresAt: now + 30 * 60 * 1000 }
      : null;
  }
  const explicitCurrentFilters: M9SearchState = {
    ...(searchDistricts.length > 1 ? { districts: searchDistricts } : district && searchDistricts.length ? { district } : {}),
    ...(searchBranch ? { branch: searchBranch } : {}),
    ...(searchType ? { institutionType: searchType } : {}),
  };
  return { intent, educationalInterests, activeSearch, operations, clarification, explicitCurrentFilters, pendingTask, resumedPendingTask };
}
