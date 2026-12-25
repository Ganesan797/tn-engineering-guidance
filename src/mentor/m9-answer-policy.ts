import type { M9Intent } from "./types.ts";

export type M9AnswerPolicy =
  | "GOVERNED_DETERMINISTIC"
  | "REVIEWED_EDUCATIONAL"
  | "CLARIFICATION"
  | "LLM_GROUNDED_EXPLANATION"
  | "UNKNOWN_VERIFICATION_REQUIRED";

export interface M9AnswerPolicyInput {
  readonly intent: M9Intent;
  readonly question: string;
  readonly hasReviewedBranchContent: boolean;
  readonly hasGovernedDirectoryMatch: boolean;
  readonly hasNamedCollege: boolean;
  readonly hasExplicitDirectoryRequest: boolean;
  readonly hasExplicitReviewedBranchQuestion: boolean;
  readonly hasGovernedDirectoryAction: boolean;
  readonly requestedBranchCodes?: readonly string[];
  readonly reviewedBranchCodes?: readonly string[];
  readonly namedCollegeCount?: number;
  readonly hasExactGovernedProgrammeMatch?: boolean;
  readonly hasUnresolvedInstitutionReference?: boolean;
  readonly hasAmbiguousInstitutionReference?: boolean;
  readonly hasRetainedReviewedBranchContext?: boolean;
}

const COLLEGE_FACT_REQUEST = /\b(?:lab(?:orator(?:y|ies))?|facilit(?:y|ies)|equipment|fee(?:s)?|placement(?:s)?|internship(?:s)?|salary|hostel|accreditation|autonomous status|syllabus|curriculum|subjects?|course\s+content|what\s+(?:do|will)\s+(?:i|students?)\s+study|scholarships?|concessions?|waivers?|projects?|career|jobs?)\b|ஆய்வகம்|கட்டணம்|வேலைவாய்ப்பு|பயிற்சி|விடுதி|பாடத்திட்டம்|பாடங்கள்|உதவித்தொகை|சலுகை|திட்டப்பணி|தொழில்/i;
const PERSONALIZED_REASONING = /\b(?:based on my|for me|my interests?|my strengths?|my concern|help me (?:choose|decide)|which (?:branch|field) (?:suits?|fits?) me|which suits me|weigh|trade[- ]?off|compare for my|given my|what should i explore|which branch should i consider)\b|எனக்கு ஏற்ற|எனக்கு எது (?:பொருந்தும்|சரியாக இருக்கும்)|என் ஆர்வ|என் பலம்|என் கவலை|எதைத் தேர்வு|எனக்கு எது பொருத்தம்|\b(?:enakku|ennaku)\b.{0,60}\b(?:pudikkum|interests?|suit|choose|branch)\b/i;
const EDUCATIONAL_QUESTION = /\b(?:what (?:is|do|will|can)|learn|study|subject|coursework|application|used in|difference|differ|compare|vs|career|job path|higher stud|practical|skill|explore)\b|என்ன|படிப்ப|பாடம்|வேறுபாடு|ஒப்பிடு|பயன்பாடு|தொழில்|மேற்படிப்பு|திறன்|செய்முறை/i;
const OPEN_EXPLORATION = /\b(?:i (?:do not|don't) know what to ask|i (?:do not|don't) know where to begin|where (?:do|should) i start|not sure where to begin)\b|என்ன கேட்கணும்.*தெரியல|எங்கிருந்து தொடங்க|எனக்கு எது பிடிக்கும்.*தெரிய/i;
const EXPLICIT_OFFERING_LOOKUP = /\b(?:does|do)\b.{0,60}\b(?:offer|list|have)\b|\b(?:list|show|which|what)\s+(?:the\s+)?(?:programmes?|programs?|courses?|branches?)\b|(?:பாடம்|படிப்பு|பாடப்பிரிவு).{0,32}(?:உள்ளதா|இருக்கிறதா|கிடைக்கிறதா)|(?:உள்ளதா|இருக்கிறதா|கிடைக்கிறதா).{0,32}(?:பாடம்|படிப்பு|பாடப்பிரிவு)|\b(?:irukka|irukkaa|ullatha)\b/i;
const COLLEGE_COMPARISON = /\b(?:compare|comparison|difference|versus|vs\.?|which is better)\b|ஒப்பிட|வித்தியாச/i;
const GENERAL_BRANCH_LEARNING = /\b(?:what\s+(?:(?:do|would|will)\s+(?:i|students?)\s+(?:learn|study)|(?:i|students?)\s+(?:would|will)\s+(?:learn|study)|is\s+(?:taught|covered))|subjects?|coursework|curriculum|syllabus)\b|\benna\s+(?:padippanga|padipanga|padikkanga|kathukuvanga)\b|என்ன\s*(?:கற்ப|படிப்ப)|எந்தப்?\s*பாடங்கள்|பாடத்திட்ட/i;
// Reviewed branch profiles introduce subjects but do not establish complete
// employment or postgraduate pathways. Keep these follow-ups in the grounded
// explanation path instead of replaying the introductory profile.
const CAREER_DEPTH = /\bbachelor.?s\b|பட்டம்\s*முடிச்ச|பட்டம்\s*முடித்த/i;
const SPECIFIC_REASONING_OR_FOLLOWUP =
  /\b(?:will\s+i\s+(?:still\s+)?need|do\s+i\s+(?:still\s+)?need|is\s+it\s+only|is\s+it\s+hard|are\s+they|why\s+(?:do|does|is|are|people)|what\s+should\s+i\s+ask|should\s+i\s+ask|people\s+confuse|explain\s+what\b.*\bin\s+the\s+directory|more\s+simply|simpler|daily\s+life|real[- ]life|example|what\s+about\s+(?:jobs|careers|coding|maths)|epdi\s+pesanum|pathippa|coding\s+irukkum|simple\s+ah)\b|புரியல|இன்னும்\s*எளிமையா|எடுத்துக்காட்டு|உதாரணம்|எதைக்?\s*கேட்கணும்|மட்டும்\s*தானா|கஷ்டமா|பேசணும்|சமாளிக்க/i;
const GENERAL_ADVICE_WITH_NAMED_COLLEGE =
  /\b(?:what\s+should\s+i\s+ask|my\s+(?:cousin|friend|brother|sister)|people\s+confuse|explain\s+what\b.*\bin\s+the\s+directory)\b|எதைக்?\s*கேட்கணும்/i;

/** Select one answer authority before any provider invocation. */
export function selectM9AnswerPolicy(input: M9AnswerPolicyInput): M9AnswerPolicy {
  const q = input.question.trim();
  const personalized = PERSONALIZED_REASONING.test(q);
  const specificReasoning = SPECIFIC_REASONING_OR_FOLLOWUP.test(q);
  const generalAdviceWithCollege = GENERAL_ADVICE_WITH_NAMED_COLLEGE.test(q);
  const meaningfulPersonalizedQuestion = personalized && q.length >= 12 &&
    !input.hasAmbiguousInstitutionReference && !input.hasUnresolvedInstitutionReference;
  if ((input.intent === "CLARIFICATION" && !meaningfulPersonalizedQuestion) || q.length < 4 || OPEN_EXPLORATION.test(q)) return "CLARIFICATION";
  if (input.intent === "HISTORICAL_COMPARISON" || input.intent === "CANONICAL_RULE") {
    return "GOVERNED_DETERMINISTIC";
  }
  // A named-college syllabus/curriculum request remains an institution-specific
  // evidence question. The response builder may still add a clearly labeled
  // reviewed branch summary, but that general content must not change the
  // authority label for the unverified college syllabus.
  if (input.hasNamedCollege && COLLEGE_FACT_REQUEST.test(q)) return "UNKNOWN_VERIFICATION_REQUIRED";
  // General branch learning can be answered from reviewed content when the
  // exact governed college-programme pair is established and no unavailable
  // institution-specific attribute is being requested.
  if (input.hasNamedCollege && input.hasExactGovernedProgrammeMatch && GENERAL_BRANCH_LEARNING.test(q) &&
      !/\b(?:syllabus|curriculum)\b|பாடத்திட்ட/i.test(q)) {
    return "REVIEWED_EDUCATIONAL";
  }
  if (input.hasNamedCollege && generalAdviceWithCollege && !input.hasAmbiguousInstitutionReference && !input.hasUnresolvedInstitutionReference) {
    return "LLM_GROUNDED_EXPLANATION";
  }
  if (input.hasUnresolvedInstitutionReference) return "UNKNOWN_VERIFICATION_REQUIRED";
  if (input.hasAmbiguousInstitutionReference && input.intent === "COLLEGE_EVIDENCE") return "CLARIFICATION";
  if ((input.namedCollegeCount ?? (input.hasNamedCollege ? 1 : 0)) > 1 && COLLEGE_COMPARISON.test(q)) {
    return "UNKNOWN_VERIFICATION_REQUIRED";
  }
  if (input.hasNamedCollege && input.requestedBranchCodes?.length && !input.hasExactGovernedProgrammeMatch) {
    return "UNKNOWN_VERIFICATION_REQUIRED";
  }
  const requestedCodes = input.requestedBranchCodes ?? [];
  const reviewedCodes = new Set(input.reviewedBranchCodes ?? []);
  const allRequestedBranchesReviewed = requestedCodes.length > 0
    ? requestedCodes.every((code) => reviewedCodes.has(code))
    : input.hasReviewedBranchContent;
  if (input.hasExplicitReviewedBranchQuestion && requestedCodes.length > 0 && !allRequestedBranchesReviewed) {
    return "UNKNOWN_VERIFICATION_REQUIRED";
  }
  if (input.hasNamedCollege && input.hasExactGovernedProgrammeMatch && EXPLICIT_OFFERING_LOOKUP.test(q)) {
    return "GOVERNED_DETERMINISTIC";
  }
  if (CAREER_DEPTH.test(q) && input.hasReviewedBranchContent) return "LLM_GROUNDED_EXPLANATION";
  if (allRequestedBranchesReviewed && personalized) return "LLM_GROUNDED_EXPLANATION";
  if (meaningfulPersonalizedQuestion) return "LLM_GROUNDED_EXPLANATION";
  if (specificReasoning && !input.hasAmbiguousInstitutionReference && !input.hasUnresolvedInstitutionReference) {
    return "LLM_GROUNDED_EXPLANATION";
  }
  const isLongTermTransferableSkillsQuestion = /\b(?:after\s+(?:four|4)\s+years|four[- ]year|transferable\s+skills?|long[- ]?term\s+skills?|future[- ]proof)\b|நாலு\s*வருட|நான்கு\s*ஆண்டு|நான்கு\s*வருட/i.test(q);
  // Prevent the static reviewed-branch overview card from hijacking follow-up questions about
  // pre-college preparation, peer/parental pressure, AI/job safety, cross-branch differences,
  // or choosing which branches to explore next.
  const isNonOverviewFollowUp =
    /\b(?:before\s+joining|start\s+learning|prepare|preparation|friends?|peers?|parents?|family|ai\b|artificial\s+intelligence|different\s+from|jobs?|future|safe|worth|better|good\s+choice|next\s+branch|explore\s+next|which\s+branch|what\s+should\s+i)\b|சேர்வதற்கு\s*முன்|முன்பே\s*கற்று|நண்பர்கள்|பெற்றோர்|வீட்டில்|செயற்கை\s*நுண்ணறிவு|வேறுபடுகிறது|நல்லதா|வேலை\s*இருக்குமா|வேலைவாய்ப்பு|நான்கு\s*வருட|எந்தப்?\s*படிப்புகளை|எந்தப்?\s*பிரிவுகளை|எதைத்?\s*தேர்ந்தெடு|அடுத்து\s*எந்த/i.test(q);
  const isExplicitSingleBranchOverviewAsk =
    requestedCodes.length === 1 &&
    !isNonOverviewFollowUp &&
    !input.hasNamedCollege &&
    /\b(?:what\s+is|what\s+(?:do|will)\b.{0,40}\b(?:study|learn)|career\s+paths?|tell\s+me\s+about|subjects?|syllabus|overview|no\s+coding|don't\s+know\s+coding|beginner)\b|என்றால்\s*என்ன|என்ன\s*படிப்ப|கற்றல்\s*என்ன|பற்றி\s*சொல்லு|பாடங்கள்|பாடத்திட்டம்|coding\s*தெரியாது|நிரலாக்கம்\s*தெரியாது/i.test(q);
  const isExplicitMultiBranchCompare =
    requestedCodes.length >= 2 &&
    !isNonOverviewFollowUp &&
    !input.hasNamedCollege &&
    /\b(?:vs\.?|versus|compare|difference|differ)\b|வித்தியாச|வேறுபாடு|ஒப்பிடு/i.test(q);
  const isRetainedHigherStudyAsk =
    requestedCodes.length === 0 &&
    Boolean(input.hasRetainedReviewedBranchContext) &&
    /\bhigher[- ]?stud(?:y|ies)\s+preparation\b|\badhula\b.{0,20}\bcareer\s+paths?\b|அதில்\s*வேலை\s*வாய்ப்புகள்/i.test(q);
  if (allRequestedBranchesReviewed && input.hasReviewedBranchContent &&
      (isExplicitSingleBranchOverviewAsk || isExplicitMultiBranchCompare || isRetainedHigherStudyAsk) &&
      !input.hasExplicitDirectoryRequest && !personalized && !isLongTermTransferableSkillsQuestion) {
    return "REVIEWED_EDUCATIONAL";
  }
  if (input.hasNamedCollege && input.hasGovernedDirectoryMatch && !personalized && !generalAdviceWithCollege) {
    return "REVIEWED_EDUCATIONAL";
  }
  if (input.intent === "DIRECTORY_SEARCH") {
    return input.hasGovernedDirectoryAction ? "GOVERNED_DETERMINISTIC" : "CLARIFICATION";
  }
  return "LLM_GROUNDED_EXPLANATION";
}
