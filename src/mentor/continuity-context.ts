import type {
  BoundedExplanationContext,
  ConversationTurnRecord,
  UntrustedConversationContext,
  ContinuityTurnCue,
} from "./types.ts";

const KNOWN_BRANCH_HINTS: readonly { readonly code: string; readonly re: RegExp }[] = [
  { code: "CS", re: /\b(?:cse|cs)\b|computer\s+science/i },
  { code: "IT", re: /\bit\b|information\s+technology/i },
  { code: "EC", re: /\b(?:ece|ec)\b|electronics\s+and\s+communication/i },
  { code: "EE", re: /\b(?:eee|ee)\b|electrical\s+and\s+electronics/i },
  { code: "ME", re: /\b(?:mech|me)\b|mechanical/i },
  { code: "CE", re: /\bcivil\b/i },
  { code: "AD", re: /\b(?:ai\s*&?\s*ds|aids)\b|artificial\s+intelligence/i },
  { code: "BM", re: /\bbiomedical\b/i },
];

function classifyIntentCue(studentText: string): ContinuityTurnCue["intent_cue"] {
  const q = studentText.trim();
  if (/\b(simpler|simple|easier|easy\s+words|சுருக்கமாக|எளிமையாக)\b/i.test(q)) {
    return "SIMPLER_EXPLANATION";
  }
  if (/\b(parent|mother|father|mom|dad|அம்மா|அப்பா|பெற்றோர்)\b/i.test(q)) {
    return "PARENT_EXPLANATION";
  }
  if (/\b(tamil|english|தமிழ்|தமிழில்)\b/i.test(q) && q.length <= 40) {
    return "LANGUAGE_SWITCH";
  }
  if (/^(why\??|ஏன்\??|எப்படி\??|how\??)$/i.test(q)) {
    return "FOLLOWUP_WHY";
  }
  if (/\b(placement|salary|package|hostel|fee|fees)\b|பிளேஸ்மென்ட்|ஹாஸ்டல்|விடுதி|கட்டணம்/i.test(q)) {
    return "UNSUPPORTED_CLAIM_FOLLOWUP";
  }
  if (/\b(cutoff|marks?|score|198|180|maths|physics|chemistry)\b|கட்-?ஆஃப்|மதிப்பெண்/i.test(q)) {
    return "CONFLICTING_CUTOFF_FOLLOWUP";
  }
  if (/\b(software|coding|programming|it\s+job)\b|கோடிங்|நிரலாக்கம்/i.test(q)) {
    return "CAREER_SOFTWARE_FOLLOWUP";
  }
  if (/\bcompare\b|ஒப்பிடு|vs\b/i.test(q)) {
    return "COMPARISON";
  }
  if (/\b(na\s+enna|what\s+is|branch)\b|என்றால்\s*என்ன|என்ன\s*படிப்பேன்|என்ன\s*படிப்போம்/i.test(q)) {
    return "BRANCH_EXPLANATION";
  }
  if (/\b(result|shown|காட்டப்படுகிறது|kaatuthu|explain\s+this)\b/i.test(q)) {
    return "RESULT_EXPLANATION";
  }
  return "GENERAL_FOLLOWUP";
}

function detectStyleRequested(studentText: string): ContinuityTurnCue["style_requested"] | undefined {
  if (/\b(parent|mother|father|mom|dad|அம்மா|அப்பா|பெற்றோர்)\b/i.test(studentText)) {
    return "parent_friendly";
  }
  if (/\b(simpler|simple|easier|எளிமையாக)\b/i.test(studentText)) {
    return "simpler";
  }
  if (/\b(tamil|தமிழ்|தமிழில்)\b/i.test(studentText)) {
    return "tamil";
  }
  if (/\benglish\b/i.test(studentText)) {
    return "english";
  }
  return undefined;
}

/**
 * Transforms raw temporaryConversation.recentTurns into a non-authoritative,
 * privacy-filtered continuity summary.
 *
 * Strictly EXCLUDES raw student/mentor text, marks, cutoffs, subject scores,
 * community, quota, school names, emails, phones, IDs, and unsupported claims.
 */
export function buildUntrustedConversationContext(
  recentTurns: readonly ConversationTurnRecord[],
  governedContext: BoundedExplanationContext
): UntrustedConversationContext | undefined {
  if (!recentTurns || recentTurns.length === 0) {
    return undefined;
  }

  const canonicalIds = governedContext.selected_evidence.map(
    (ev) => `${ev.collegeCode}~${ev.programmeCode}`
  );

  const cues: ContinuityTurnCue[] = [];
  let turnNum = 0;

  for (let i = 0; i < recentTurns.length; i++) {
    const turn = recentTurns[i];
    if (turn.role !== "student") continue;
    turnNum += 1;

    const intentCue = classifyIntentCue(turn.text);
    const styleRequested = detectStyleRequested(turn.text);
    const mentionedBranches = KNOWN_BRANCH_HINTS
      .filter((b) => b.re.test(turn.text))
      .map((b) => b.code);

    const nextTurn = recentTurns[i + 1];
    const priorMentorTopic =
      nextTurn && nextTurn.role === "mentor"
        ? nextTurn.status === "BLOCKED"
          ? "safety_redirect"
          : nextTurn.status === "OFFICIAL_ESCALATION"
            ? "official_escalation"
            : "governed_explanation"
        : undefined;

    cues.push({
      turn: turnNum,
      intent_cue: intentCue,
      ...(styleRequested ? { style_requested: styleRequested } : {}),
      ...(canonicalIds.length > 0 ? { referenced_canonical_ids: canonicalIds } : {}),
      ...(mentionedBranches.length > 0 ? { mentioned_branch_codes: mentionedBranches } : {}),
      ...(priorMentorTopic ? { prior_mentor_topic: priorMentorTopic } : {}),
    });
  }

  const boundedCues = cues.slice(-2);
  if (boundedCues.length === 0) {
    return undefined;
  }

  return {
    authoritative: false,
    continuity_only: true,
    active_turn_count: boundedCues.length,
    prior_cues: boundedCues,
  };
}
