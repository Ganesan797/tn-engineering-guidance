import type { M9EffectiveRequest, M9RequestOperations, M9SearchState, StudentPreferenceContext } from "./types.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import { updateM9Preferences } from "./m9-preferences.ts";
import { detectRequestedBranchCodes } from "./context-resolver.ts";

const DISTRICTS = ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem", "Erode", "Vellore", "Tirunelveli"] as const;
const BRANCHES: readonly [string, RegExp][] = [
  ["CS", /\b(?:cse|cs|computer science)\b|கணினி அறிவியல்/i], ["EC", /\b(?:ece|ec|electronics and communication)\b|மின்னணு/i],
  ["EE", /\b(?:eee|ee|electrical and electronics)\b|மின் மற்றும் மின்னணு/i], ["IC", /\binstrumentation(?: and control)?\b|கருவியியல்/i],
  ["ME", /\b(?:mech|me|mechanical(?: engineering)?)\b|இயந்திரப் பொறியியல்/i], ["CE", /\b(?:civil|ce)\b|கட்டுமானப் பொறியியல்/i],
  ["IT", /\b(?:it|information technology)\b|தகவல் தொழில்நுட்பம்/i], ["AD", /\b(?:aids|ai &? ds)\b|செயற்கை நுண்ணறிவு/i],
];
const TYPES: readonly [string, RegExp][] = [
  ["GOVERNMENT", /\b(?:government|govt)\b|அரசு(?:ப்|க்)?\s*(?:பொறியியல்\s*)?கல்லூரி/i],
  ["AIDED", /\b(?:government[- ]aided|aided)\b|அரசு உதவி/i], ["UNIVERSITY", /\b(?:university|constituent)\b|பல்கலைக்கழக/i],
  ["SFC", /\b(?:self[- ]financing|private|sfc)\b|சுயநிதி|தனியார்/i],
];
const districtPattern = (district: string): RegExp => new RegExp(`\\b${district}\\b|${district === "Coimbatore" ? "கோவை|கோயம்புத்தூர்" : district === "Chennai" ? "சென்னை|மெட்ராஸ்" : district === "Madurai" ? "மதுரை" : district === "Tiruchirappalli" ? "திருச்சி" : district}`, "i");
const negated = (q: string, word: string) => {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const negative = new RegExp(`(?:\\b(?:not|no|don't|didn't|without)\\b.{0,32}${escaped}|${escaped}.{0,24}\\b(?:not|no)\\b|(?:வேண்டாம்|இல்லாமல்).{0,24}${escaped})`, "i");
  return q.split(/[;,.!?]|\b(?:but|however|instead)\b|ஆனால்/i).some((clause) => negative.test(clause));
};

function operation(value: string | undefined, previous: string | undefined, _correction: boolean, broaden: boolean): "SET" | "REPLACE" | "CLEAR" | "KEEP" | "UNSPECIFIED" {
  if (broaden) return "CLEAR";
  if (!value) return previous ? "KEEP" : "UNSPECIFIED";
  return previous && previous !== value ? "REPLACE" : "SET";
}

export function resolveM9EffectiveRequest(input: {
  question: string; language: SupportedLanguage; priorInterests?: StudentPreferenceContext;
  priorSearch?: M9SearchState; explicitPreferences?: StudentPreferenceContext; reset?: boolean;
}): M9EffectiveRequest {
  const q = input.question.trim();
  const priorSearch = input.reset ? {} : input.priorSearch ?? {};
  const priorInterests = input.reset ? {} : input.priorInterests ?? {};
  const correction = /\b(?:actually|instead|rather|correction|change|switch)\b|பதிலாக|மாற்று|வேண்டாம்/i.test(q);
  const replacementParts = q.split(/\b(?:instead of|rather than)\b|பதிலாக/i);
  const currentQuery = replacementParts.length > 1
    ? /பதிலாக/i.test(q) ? replacementParts.at(-1) ?? q : replacementParts[0]
    : q;
  const clearType = /\b(?:any|all)\s+(?:college\s+)?types?\b|எல்லா வகை(?:யான)? கல்லூரி|எந்த வகை கல்லூரி/i.test(q) || negated(q, "government") || negated(q, "govt") || negated(q, "அரசு");
  const explicitLocation = input.explicitPreferences?.location?.trim();
  const mentionedDistricts = DISTRICTS.filter((d) => !negated(currentQuery, d) && districtPattern(d).test(currentQuery));
  const explicitDistricts = explicitLocation
    ? DISTRICTS.filter((d) => explicitLocation.toLowerCase().split(/\s*,\s*/).includes(d.toLowerCase()))
    : [];
  const requestedDistricts = mentionedDistricts.length > 0 ? mentionedDistricts : explicitDistricts;
  const district = requestedDistricts[0];
  const previousDistricts = priorSearch.districts ?? (priorSearch.district ? [priorSearch.district] : []);
  const branchHit = BRANCHES.find(([code, pattern]) => !negated(currentQuery, code) && pattern.test(currentQuery));
  const typeHit = TYPES.find(([name, pattern]) => pattern.test(currentQuery) && !negated(q, name === "GOVERNMENT" ? "government" : name));
  const educationalQuestion = /\b(?:careers?|job|study|learn|branch|field|difference|skills?|higher study|interest|what is engineering)\b|வேலை|படிக்க|கற்க|பிரிவின்|துறை|வித்தியாசம்|ஆர்வம்|பொறியியல் என்றால்/i.test(q);
  const explicitSearchContext = /\b(?:college|colleges|browse|search|find|list|directory|cutoff|cut-off|marks|rank|allotment|round|compare)\b|கல்லூரி|தேடு|ஒப்பீடு|கட்-?ஆஃப்|தரவரிசை/i.test(q);
  const searchBranchHit = educationalQuestion && !explicitSearchContext ? undefined : branchHit;
  const clearDistrict = /\b(?:anywhere|any district|no district preference)\b|எந்த மாவட்டமாக இருந்தாலும்/i.test(q);
  const clearBranch = /\b(?:any branch|all branches|no branch preference)\b|எந்தப் பிரிவாக இருந்தாலும்/i.test(q);
  const explicit: M9SearchState = {
    ...(requestedDistricts.length > 1 ? { districts: requestedDistricts } : district ? { district } : {}),
    ...(searchBranchHit ? { branch: searchBranchHit[0] } : {}), ...(typeHit ? { institutionType: typeHit[0] } : {}),
  };
  const operations: M9RequestOperations = {
    district: clearDistrict
      ? "CLEAR"
      : requestedDistricts.length === 0
        ? previousDistricts.length > 0 ? "KEEP" : "UNSPECIFIED"
        : previousDistricts.join("|") === requestedDistricts.join("|")
          ? "KEEP"
          : previousDistricts.length > 0 ? "REPLACE" : "SET",
    branch: operation(searchBranchHit?.[0], priorSearch.branch, correction, clearBranch),
    institutionType: operation(typeHit?.[0], priorSearch.institutionType, correction, clearType),
  };
  const activeSearch: M9SearchState = {
    ...(operations.district === "KEEP" ? (priorSearch.districts?.length ? { districts: priorSearch.districts } : priorSearch.district ? { district: priorSearch.district } : {})
      : requestedDistricts.length > 1 ? { districts: requestedDistricts } : district ? { district } : {}),
    ...(operations.branch === "KEEP" ? { branch: priorSearch.branch } : searchBranchHit ? { branch: searchBranchHit[0] } : {}),
    ...(operations.institutionType === "KEEP" ? { institutionType: priorSearch.institutionType } : typeHit ? { institutionType: typeHit[0] } : {}),
  };
  const updated = updateM9Preferences(priorInterests, q, input.explicitPreferences);
  const positiveTopic = currentQuery;
  const discardedHasBranch = replacementParts.length > 1 && detectRequestedBranchCodes(replacementParts.slice(1).join(" ")).length > 0;
  const branchTopic = detectRequestedBranchCodes(positiveTopic).slice(0, 3).join(",");
  const educationalInterests: StudentPreferenceContext = {
    ...(updated.interests ? { interests: updated.interests } : {}),
    ...(updated.strengths ? { strengths: updated.strengths } : {}),
    ...(updated.concerns ? { concerns: updated.concerns } : {}),
    ...(branchTopic ? { branchInterest: branchTopic } : !discardedHasBranch && priorInterests.branchInterest ? { branchInterest: priorInterests.branchInterest } : {}),
  };
  const educational = educationalQuestion;
  const compare = /\b(?:cutoff|cut-off|marks?|rank|round|allotment|historical|compare)\b|கட்-?ஆஃப்|மதிப்பெண்|தரவரிசை|சுற்று|ஒதுக்கீடு|வரலாற்று/i.test(q) || /\b(?:OC|BCM?|MBC|SCA?|ST)\b/i.test(q);
  const collegeEvidence = /\b(?:at|in)\s+[A-Z0-9][\w.' -]{1,48}\b.*\b(?:college|programme|branch|course|lab|syllabus|fee|placement|opportunity)\b/i.test(q) || /\b(?:college|programme)\b.*\b(?:syllabus|lab|fee|placement|opportunity)\b/i.test(q);
  const filterMention = requestedDistricts.length > 0 || searchBranchHit || typeHit || clearType || clearDistrict || clearBranch;
  const ambiguous = correction && !filterMention && !clearType && !clearDistrict && !clearBranch && Boolean(priorSearch.district || priorSearch.districts?.length || priorSearch.branch || priorSearch.institutionType);
  const intent = ambiguous ? "CLARIFICATION" : compare ? "HISTORICAL_COMPARISON" : collegeEvidence ? "COLLEGE_EVIDENCE" : educational ? "EDUCATIONAL_EXPLORATION" : filterMention ? "DIRECTORY_SEARCH" : "EDUCATIONAL_EXPLORATION";
  const clarification = ambiguous ? input.language === "ta" ? "எந்தத் தேடல் வடிப்பை மாற்ற விரும்புகிறீர்கள்—மாவட்டம், படிப்பு, அல்லது கல்லூரி வகையா?" : "Which search filter would you like to change: district, branch, or college type?" : null;
  return { intent, educationalInterests, activeSearch, operations, clarification, explicitCurrentFilters: explicit };
}
