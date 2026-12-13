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
}

const COLLEGE_FACT_REQUEST = /\b(?:lab(?:orator(?:y|ies))?|facilit(?:y|ies)|equipment|fee(?:s)?|placement(?:s)?|internship(?:s)?|salary|hostel|accreditation|autonomous status)\b|ஆய்வகம்|கட்டணம்|வேலைவாய்ப்பு|பயிற்சி|விடுதி/i;
const PERSONALIZED_REASONING = /\b(?:based on my|for me|my interests?|my strengths?|my concern|help me choose|which suits me|weigh|trade[- ]?off|compare for my|given my)\b|எனக்கு ஏற்ற|என் ஆர்வ|என் பலம்|என் கவலை|எதைத் தேர்வு/i;
const EDUCATIONAL_QUESTION = /\b(?:what (?:is|do|will|can)|learn|study|subject|coursework|application|used in|difference|differ|career|job path|higher stud|practical|skill|explore)\b|என்ன|படிப்ப|பாடம்|வேறுபாடு|பயன்பாடு|தொழில்|மேற்படிப்பு|திறன்|செய்முறை/i;
const OPEN_EXPLORATION = /\b(?:i (?:do not|don't) know what to ask|where (?:do|should) i start|not sure where to begin)\b|என்ன கேட்கணும்.*தெரியல|எங்கிருந்து தொடங்க/i;

/** Select one answer authority before any provider invocation. */
export function selectM9AnswerPolicy(input: M9AnswerPolicyInput): M9AnswerPolicy {
  const q = input.question.trim();
  if (input.intent === "CLARIFICATION" || q.length < 4 || OPEN_EXPLORATION.test(q)) return "CLARIFICATION";
  if (input.intent === "HISTORICAL_COMPARISON" || input.intent === "CANONICAL_RULE") {
    return "GOVERNED_DETERMINISTIC";
  }
  if (input.hasNamedCollege && COLLEGE_FACT_REQUEST.test(q)) return "UNKNOWN_VERIFICATION_REQUIRED";
  const personalized = PERSONALIZED_REASONING.test(q);
  if (input.hasReviewedBranchContent && personalized) return "LLM_GROUNDED_EXPLANATION";
  if (input.hasReviewedBranchContent && input.hasExplicitReviewedBranchQuestion &&
      (EDUCATIONAL_QUESTION.test(q) || input.intent === "DIRECTORY_SEARCH") &&
      !input.hasExplicitDirectoryRequest && !personalized) {
    return "REVIEWED_EDUCATIONAL";
  }
  if (input.hasNamedCollege && input.hasGovernedDirectoryMatch && !personalized) {
    return "REVIEWED_EDUCATIONAL";
  }
  if (input.intent === "DIRECTORY_SEARCH") {
    return input.hasGovernedDirectoryAction ? "GOVERNED_DETERMINISTIC" : "CLARIFICATION";
  }
  return "LLM_GROUNDED_EXPLANATION";
}
