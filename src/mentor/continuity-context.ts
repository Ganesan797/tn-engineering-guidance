import type {
  BoundedExplanationContext,
  ConversationTurnRecord,
  UntrustedConversationContext,
  ContinuityTurnCue,
} from "./types.ts";

const KNOWN_BRANCH_HINTS: readonly { readonly code: string; readonly re: RegExp }[] = [
  { code: "CS", re: /\b(?:cse|cs)\b|computer\s+science|கணினி\s*அறிவியல்/i },
  { code: "IT", re: /\bit\b|information\s+technology|தகவல்\s*தொழில்நுட்பம்/i },
  { code: "EC", re: /\b(?:ece|ec)\b|electronics\s+and\s+communication|மின்னணு\s*மற்றும்\s*தொடர்பியல்/i },
  { code: "EE", re: /\b(?:eee|ee)\b|electrical\s+and\s+electronics|மின்சார\s*மற்றும்\s*மின்னணு/i },
  { code: "IC", re: /\b(?:eie|ei|ic|ice)\b|instrumentation|கருவியியல்/i },
  { code: "ME", re: /\b(?:mech|me)\b|mechanical|இயந்திரவியல்|இயந்திரப்/i },
  { code: "MT", re: /\b(?:mt|mc|mechatronics)\b|மெக்காட்ரானிக்ஸ்/i },
  { code: "CE", re: /\bcivil\b|கட்டுமானம்|குடிசார்/i },
  { code: "AD", re: /\b(?:ai\s*&?\s*ds|aids)\b|artificial\s+intelligence/i },
  { code: "AL", re: /\b(?:ai\s*&?\s*ml|aiml)\b|machine\s+learning/i },
  { code: "BM", re: /\bbiomedical\b|உயிர்\s*மருத்துவ/i },
  { code: "BT", re: /\bbiotech(?:nology)?\b|உயிர்\s*தொழில்நுட்ப/i },
  { code: "CH", re: /\bchemical\b|வேதி\s*பொறியியல்/i },
  { code: "AE", re: /\baeronautical|aerospace\b|வானூர்தி/i },
  { code: "AG", re: /\bagricultural|agri\b|வேளாண்/i },
  { code: "AU", re: /\bautomobile\b|தானியங்கி/i },
  { code: "CB", re: /\b(?:csbs|business\s+systems)\b/i },
  { code: "CY", re: /\bcyber\s*security\b/i },
  { code: "FT", re: /\bfood\s+tech(?:nology)?\b/i },
];

function classifyIntentCue(studentText: string): ContinuityTurnCue["intent_cue"] {
  const q = studentText.trim();
  if (
    /\b(simpler|simple|easier|easy\s+words|example|daily\s+life|puriyala|simple\s+ah)\b|சுருக்கமாக|எளிமையாக|எளிமையா|புரியல|எடுத்துக்காட்டு|உதாரணம்/i.test(q) &&
    !/என்ன\s*படிப்பேன்|என்ன\s*படிப்போம்/i.test(q)
  ) {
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

export function classifyTopicLabel(studentText: string): string | undefined {
  const q = studentText.trim();
  if (/\bb\.?\s*sc\b|பி\.?எஸ்சி/i.test(q)) return "Engineering vs B.Sc. comparison";
  if (/\b(?:ai|artificial\s+intelligence)\b|செயற்கை\s*நுண்ணறிவு/i.test(q)) {
    if (/\b(?:mech|mechanical)\b|மெக்கானிக்கல்|இயந்திர/i.test(q)) return "Mechanical Engineering and AI learning";
    return "AI impact on engineering jobs";
  }
  if (/\bchoice\s*filling\b|விருப்பப்?\s*பதிவு/i.test(q)) return "TNEA choice filling";
  if (/\bupward\s*movement\b|மேல்நோக்கிய\s*நகர்வு/i.test(q)) return "TNEA upward movement";
  if (/\b(?:documents?|certificates?)\b|ஆவணங்கள்|சான்றிதழ்கள்/i.test(q)) return "TNEA counselling documents";
  if (/\b(?:counselling|counseling)\b|கலந்தாய்வு/i.test(q)) return "TNEA counselling process";
  if (/\b(?:first\s+graduate)\b|முதல்\s*பட்டதாரி/i.test(q)) return "First Graduate fee concession";
  if (/\b(?:education\s+loan|bank\s+loan|loans?)\b|கல்விக்\s*கடன்/i.test(q)) return "Education loan planning";
  if (/\b(?:hostel|mess|food|budget|total\s+cost|fees?)\b|விடுதி|உணவு|செலவு|கட்டணம்/i.test(q)) return "College fees and budgeting";
  if (/\b(?:visit|campus)\b|நேரில்\s*பார்க்க/i.test(q)) return "College visit questions";
  if (/\b(?:friends?|peers?|parents?|family)\b|நண்பர்கள்|பெற்றோர்|வீட்டில்/i.test(q)) return "Family or peer pressure and branch interest";
  if (/\b(?:ece|eee|eie|electronics)\b|மின்னணுவியல்|எலக்ட்ரானிக்ஸ்/i.test(q)) return "Electronics branches (ECE, EEE, EIE)";
  if (/\b(?:production\s+engineering)\b|ப்ரொடக்‌ஷன்/i.test(q)) return "Production vs Mechanical Engineering";
  if (/\b(?:mechanical|machines?)\b|இயந்திரங்கள்|மெக்கானிக்கல்/i.test(q)) return "Mechanical Engineering basics";
  if (/\b(?:cse|it|ai\s*&?\s*ds|coding)\b|கணினி\s*அறிவியல்|கோடிங்/i.test(q)) return "CSE, IT, and coding basics";
  if (/\b(?:what\s+is\s+engineering|engineering\s+means?)\b|இன்ஜினியரிங்\s*என்றால்\s*என்ன|பொறியியல்\s*என்றால்\s*என்ன/i.test(q)) return "Engineering basics (general, no branch chosen yet)";
  if (/\b(?:low\s+cutoff|worried)\b|பயம்|பயமாக|கவலை/i.test(q)) return "Low cutoff concerns and next steps";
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
    const topicLabel = turn.topicLabel ?? classifyTopicLabel(turn.text);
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
      ...(topicLabel ? { topic_label: topicLabel } : {}),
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
