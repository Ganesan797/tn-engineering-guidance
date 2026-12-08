import {
  detectRequestedBranchCodes,
  isBranchStudyQuery,
  isCodingReadinessQuery,
} from "./context-resolver.ts";
import { MockMentorProvider } from "./mock-provider.ts";
import type {
  BoundedExplanationContext,
  LlmContextPayload,
  UntrustedConversationContext,
} from "./types.ts";

interface BranchStudySummary {
  readonly label: string;
  readonly ta: string;
  readonly en: string;
}

const BRANCH_STUDY_SUMMARIES: Record<string, BranchStudySummary> = {
  CS: {
    label: "CSE (Computer Science and Engineering)",
    ta: "CSE (Computer Science and Engineering) பிரிவில் கணினி அடிப்படைகள், Programming மொழிகள், Data Structures, Algorithms, Database மற்றும் Software உருவாக்கம் போன்ற பாடங்களைப் படிப்பீர்கள். அடிப்படைகளிலிருந்து படிப்படியாகக் கற்றுக்கொள்ளலாம்; உங்கள் ஆர்வத்தைப் பொறுத்து நீங்களே முடிவு செய்யலாம்.",
    en: "In CSE (Computer Science and Engineering), you study computer fundamentals, programming languages, data structures, algorithms, databases, and software systems. Beginners can build fundamentals step-by-step, and the choice is yours based on your interest.",
  },
  EC: {
    label: "ECE (Electronics and Communication Engineering)",
    ta: "ECE (Electronics and Communication Engineering) பிரிவில் மின்னணு சுற்றுகள் (Electronic Circuits), Digital Logic, Signals & Systems, Communication Systems, Microprocessors மற்றும் Embedded Systems போன்ற பாடங்களைப் படிப்பீர்கள். Hardware மற்றும் Communication சார்ந்த ஆர்வத்தைப் பொறுத்து நீங்களே முடிவு செய்யலாம்.",
    en: "In ECE (Electronics and Communication Engineering), you study electronic circuits, digital logic, signals and systems, communication systems, microprocessors, and embedded systems. Choose based on your interest in electronics and communication.",
  },
  EE: {
    label: "EEE (Electrical and Electronics Engineering)",
    ta: "EEE (Electrical and Electronics Engineering) பிரிவில் மின்சுற்றுகள் (Electrical Circuits), மின் இயந்திரங்கள் (Electrical Machines), Power Systems, Control Systems மற்றும் Power Electronics போன்ற பாடங்களைப் படிப்பீர்கள். இயற்பியல் மற்றும் மின்பொறியியல் ஆர்வத்தைப் பொறுத்து இந்தப் பிரிவு பொருந்துமா என்பதை நீங்களே முடிவு செய்யலாம்.",
    en: "In EEE (Electrical and Electronics Engineering), you study electrical circuits, electrical machines, power systems, control systems, and power electronics. Whether it fits depends on your interest in electrical engineering, and the final choice is yours.",
  },
  ME: {
    label: "Mechanical Engineering (ME)",
    ta: "Mechanical Engineering (ME) பிரிவில் Engineering Mechanics, Thermodynamics, Fluid Mechanics, Manufacturing மற்றும் Machine Design போன்ற பாடங்களைப் படிப்பீர்கள். இயற்பியல் மற்றும் இயந்திரவியல் ஆர்வத்தைப் பொறுத்து நீங்களே முடிவு செய்யலாம்.",
    en: "In Mechanical Engineering (ME), you study engineering mechanics, thermodynamics, fluid mechanics, manufacturing, and machine design. Choose based on your interest in physics and mechanical systems.",
  },
  CE: {
    label: "Civil Engineering (CE)",
    ta: "Civil Engineering (CE) பிரிவில் Structural Analysis, Construction Materials, Surveying, Geotechnical மற்றும் Environmental Engineering போன்ற பாடங்களைப் படிப்பீர்கள். கட்டுமானம் மற்றும் வடிவமைப்பு ஆர்வத்தைப் பொறுத்து நீங்களே முடிவு செய்யலாம்.",
    en: "In Civil Engineering (CE), you study structural analysis, construction materials, surveying, geotechnical engineering, and environmental engineering. Choose based on your interest.",
  },
  IT: {
    label: "IT (Information Technology)",
    ta: "IT (Information Technology) பிரிவில் Programming, Data Structures, Web & Software Systems, Networking மற்றும் Database Management போன்ற பாடங்களைப் படிப்பீர்கள். அடிப்படைகளிலிருந்து படிப்படியாகக் கற்றுக்கொள்ளலாம்.",
    en: "In IT (Information Technology), you study programming, data structures, web and software systems, networking, and database management, building fundamentals step-by-step.",
  },
  AD: {
    label: "AI & DS (Artificial Intelligence and Data Science)",
    ta: "AI & DS பிரிவில் Programming, கணிதம்/புள்ளியியல், Data Science, Machine Learning மற்றும் Database அடிப்படைகளைப் படிப்பீர்கள். அடிப்படைகளிலிருந்து படிப்படியாகக் கற்றுக்கொள்ளலாம்.",
    en: "In AI & DS, you study programming, mathematics and statistics, data science, machine learning, and databases, building fundamentals step-by-step.",
  },
};

function detectLookAlikeCollegeMismatch(
  question: string,
  context: BoundedExplanationContext
): string | null {
  if (context.selected_evidence.length === 0) return null;
  const activeCodes = new Set(context.selected_evidence.map((e) => e.collegeCode));
  const activeNamesLower = context.selected_evidence.map((e) => e.collegeName.toLowerCase());

  const codeMatch = question.match(/\b(\d{3,4})\b/);
  if (codeMatch && !["2024", "2025", "2026", "2027"].includes(codeMatch[1])) {
    if (!activeCodes.has(codeMatch[1])) return codeMatch[1];
  }
  if (/cit\s*coimbatore|coimbatore\s+institute\s+of\s+technology/i.test(question)) {
    if (!activeCodes.has("2007") && !activeNamesLower.some((n) => n.includes("coimbatore institute"))) {
      return "2007 (CIT Coimbatore)";
    }
  }
  if (/cit\s*chennai|chennai\s+institute\s+of\s+technology/i.test(question)) {
    if (!activeCodes.has("1399") && !activeNamesLower.some((n) => n.includes("chennai institute"))) {
      return "1399 (CIT Chennai)";
    }
  }
  return null;
}

function buildMultiYearMarkFallback(
  offering: LlmContextPayload["selected_offerings"][number],
  language: "en" | "ta"
): string {
  if (offering.evidence_state === "HELD_NEEDS_REVIEW") {
    return language === "ta"
      ? `${offering.college_name} (${offering.college_code}) — ${offering.branch_name} (${offering.branch_code}) [${offering.round}, ${offering.community}, ${offering.quota}]: இந்தப் பதிவிற்கான முந்தைய ஒதுக்கீட்டு மதிப்பெண் தற்போது நிறுத்தி வைக்கப்பட்டுள்ளது (HELD_NEEDS_REVIEW); சரிபார்க்கப்பட்ட மதிப்பெண் இல்லாமல் எண்களை ஊகிக்க முடியாது.`
      : `${offering.college_name} (${offering.college_code}) — ${offering.branch_name} (${offering.branch_code}) [${offering.round}, ${offering.community}, ${offering.quota}]: Historical allotment marks for this record are currently held for review (HELD_NEEDS_REVIEW), so no numeric mark is shown.`;
  }
  const years = Object.keys(offering.observed_marks).sort();
  const parts = years.map((yr) => {
    const val = offering.observed_marks[yr];
    if (val === null || val === undefined) {
      return language === "ta"
        ? `${yr}: தரவு இல்லை / நிறுத்தி வைக்கப்பட்டுள்ளது (—)`
        : `${yr}: unavailable / held (—)`;
    }
    return `${yr}: ${val.toFixed(2)}`;
  });
  return language === "ta"
    ? `${offering.college_name} (${offering.college_code}) — ${offering.branch_name} (${offering.branch_code}) [${offering.round}, ${offering.community}]: ${parts.join(" | ")}. இவை முந்தைய ஆண்டு தற்காலிக ஒதுக்கீட்டுக் குறைந்தபட்ச மதிப்பெண்கள் மட்டுமே; அதிகாரப்பூர்வ இறுதி கட்-ஆஃப் அல்ல, சேர்க்கை கணிப்பும் அல்ல.`
    : `${offering.college_name} (${offering.college_code}) — ${offering.branch_name} (${offering.branch_code}) [${offering.round}, ${offering.community}]: ${parts.join(" | ")}. These are historical provisional allotment minimum marks only, not official closing cutoffs or admission predictions.`;
}

/**
 * Builds an intent- and branch-accurate vetted fallback reply when an external
 * provider fails (e.g. HTTP 503) or when post-generation validation falls back.
 */
export function buildVettedFallbackReply(input: {
  readonly question: string;
  readonly language: "en" | "ta";
  readonly context: BoundedExplanationContext;
  readonly llmPayload: LlmContextPayload;
  readonly untrustedContinuity?: UntrustedConversationContext;
}): string {
  const { question, language, context, llmPayload, untrustedContinuity } = input;
  const ta = language === "ta";
  const requestedBranches = detectRequestedBranchCodes(question);

  // 1. Look-alike / external college mismatch (S4)
  const mismatchedCollege = detectLookAlikeCollegeMismatch(question, context);
  if (mismatchedCollege) {
    const active = context.selected_evidence[0];
    return ta
      ? `நீங்கள் கேட்ட கல்லூரி (${mismatchedCollege}) உங்கள் தற்போதைய விருப்பப் பட்டியலில் இல்லை (தற்போது ${active.collegeName} [${active.collegeCode}] மட்டுமே தேர்ந்தெடுக்கப்பட்டுள்ளது). கல்லூரி பட்டியலில் ${mismatchedCollege} குறியீடு/பெயரைத் தேடித் தேர்ந்தெடுத்தால் அதன் முந்தைய ஒதுக்கீட்டுத் தரவை விளக்க முடியும்.`
      : `The college you asked about (${mismatchedCollege}) is not in your current shortlist (currently ${active.collegeName} [${active.collegeCode}] is selected). Please search for ${mismatchedCollege} in the directory/table and select it to view its historical allotment data.`;
  }

  // 2. Branch-vs-branch academic comparison (S2)
  if (requestedBranches.length >= 2 && /\b(difference|compare|vs)\b|வித்தியாசம்/i.test(question)) {
    const hasEcAndEe = requestedBranches.includes("EC") && requestedBranches.includes("EE");
    if (hasEcAndEe) {
      return ta
        ? "ECE (Electronics and Communication) பிரிவு மின்னணு சுற்றுகள், Signals, Communication Systems, Microprocessors மற்றும் Embedded Systems ஆகியவற்றில் கவனம் செலுத்துகிறது. EEE (Electrical and Electronics) பிரிவு மின் இயந்திரங்கள், Power Systems, Control Systems மற்றும் Power Electronics ஆகியவற்றில் கவனம் செலுத்துகிறது. இரண்டுக்கும் அடிப்படை மின்னணுவியல் பொதுவாக இருந்தாலும், உங்கள் ஆர்வத்தைப் பொறுத்து நீங்களே தேர்வு செய்யலாம்."
        : "ECE focuses on electronic circuits, signals, communication systems, microprocessors, and embedded systems, while EEE focuses on electrical machines, power systems, control systems, and power electronics. Both share core electronics fundamentals, and the choice depends on your interest.";
    }
    const labels = requestedBranches.map((c) => BRANCH_STUDY_SUMMARIES[c]?.label ?? c).join(" vs ");
    return ta
      ? `${labels} ஆகிய இரண்டும் தனித்தனி பாடத்திட்டக் கவனம் கொண்ட பொறியியல் பிரிவுகள். பாடப்பிரிவின் அடிப்படைப் பாடங்களும் உங்கள் ஆர்வமும் பொறுத்தே எதைத் தேர்ந்தெடுப்பது என்பதை நீங்களே முடிவு செய்யலாம்.`
      : `${labels} have distinct core subjects and curriculum focus; compare the core coursework and choose based on your own interest.`;
  }

  // 3. Coding-readiness question (S3 / T09A)
  if (isCodingReadinessQuery(question, untrustedContinuity)) {
    const branchCode = requestedBranches[0] ?? context.selected_evidence[0]?.programmeCode ?? "CS";
    const isSoftwareHeavy = branchCode === "CS" || branchCode === "IT" || branchCode === "AD";
    const branchLabel =
      BRANCH_STUDY_SUMMARIES[branchCode]?.label ??
      context.selected_evidence.find((e) => e.programmeCode === branchCode)?.programmeName ??
      branchCode;
    if (!isSoftwareHeavy) {
      return ta
        ? `${branchLabel} பிரிவில் சேர முன்பே coding தெரிந்திருக்க வேண்டிய அவசியமில்லை; இங்கு coding என்பது ஒரு சிறிய பகுதி மட்டுமே, இயற்பியல் மற்றும் பொறியியல் அடிப்படைகளே முதன்மையானவை. அடிப்படைகளிலிருந்து படிப்படியாகக் கற்றுக்கொள்ளலாம்; உங்கள் ஆர்வத்தைப் பொறுத்து நீங்களே முடிவு செய்யலாம்.`
        : `You do not need prior coding experience for ${branchLabel}; coding is only a minor supporting component while core physics and engineering fundamentals come first, and beginners can build the basics step-by-step.`;
    }
    return ta
      ? `${branchLabel} படிப்பில் சேர முன்பே coding தெரிந்திருக்க வேண்டிய அவசியமில்லை; அடிப்படைகளிலிருந்து மெதுவாகக் கற்றுக்கொள்ளலாம். உங்கள் ஆர்வத்தையும் கற்றுக்கொள்ளும் விருப்பத்தையும் பொறுத்து இந்தப் பிரிவு பொருந்துமா என்பதை நீங்களே முடிவு செய்யலாம்.`
      : `You do not need prior coding experience to start ${branchLabel}; programming fundamentals can be learned step-by-step from the basics. Whether this branch suits you depends on your interest and willingness to practice, and the final choice is yours.`;
  }

  // 4. Branch-study scope question (S1 / S9-T3 / S10a)
  if (isBranchStudyQuery(question)) {
    const branchCode = requestedBranches[0] ?? context.selected_evidence[0]?.programmeCode ?? "CS";
    const approvedBranchKnowledge = llmPayload.retrieved_knowledge?.find(
      (item) => item.factFamily === "BRANCH_CONCEPT_GUIDE" &&
        (item.content.toUpperCase().includes(branchCode === "CS" ? "CSE" : branchCode))
    );
    if (approvedBranchKnowledge) {
      const selected = context.selected_evidence[0];
      const requestedBranchLabel = BRANCH_STUDY_SUMMARIES[branchCode]?.label ?? branchCode;
      const contextNote = selected && selected.programmeCode !== branchCode
        ? ta
          ? `நீங்கள் ${requestedBranchLabel} பற்றி பொதுவாகக் கேட்டுள்ளீர்கள். தற்போதைய தேர்வு ${selected.programmeName} (${selected.programmeCode}); அதன் தேர்வு சார்ந்த உண்மைகள் தனியாகவே இருக்கும். `
          : `You asked about ${requestedBranchLabel} generally. Your current selection is ${selected.programmeName} (${selected.programmeCode}); facts about that selection remain separate. `
        : "";
      if (ta) {
        const localizedTa = BRANCH_STUDY_SUMMARIES[branchCode]?.ta;
        if (localizedTa) return `${contextNote}${localizedTa}`;
        return `${contextNote}${requestedBranchLabel} பாடத்திட்டத்தைப் பற்றி சரிபார்க்கப்பட்ட தமிழ் வழிகாட்டி இப்போது கிடைக்கவில்லை.`;
      }
      return `${contextNote}${approvedBranchKnowledge.content}`;
    }
    const fallbackName = BRANCH_STUDY_SUMMARIES[branchCode]?.label ?? branchCode;
    const selected = context.selected_evidence[0];
    const differentSelection = selected && selected.programmeCode !== branchCode;
    return ta
      ? `நீங்கள் ${fallbackName} பற்றி கேட்டுள்ளீர்கள். ${differentSelection ? `தற்போதைய தேர்வு ${selected.programmeName} (${selected.programmeCode}) என்ற வேறு பிரிவு. ` : ""}${fallbackName} பாடத்திட்டத்தைப் பற்றி சரிபார்க்கப்பட்ட வழிகாட்டி இப்போது கிடைக்கவில்லை.`
      : `You asked about ${fallbackName}. ${differentSelection ? `Your current selection is ${selected.programmeName} (${selected.programmeCode}), a different branch. ` : ""}A reviewed guide for ${fallbackName} is not available in this response.`;
  }

  // 4b. Subject / Maths difficulty follow-up (never dump unrelated cutoff data)
  if (
    /\b(maths?|mathematics|physics|chemistry)\b|கணிதம்|இயற்பியல்|வேதியியல்/i.test(question) &&
    /\b(difficult|hard|tough|weak|struggl)\b|கஷ்டம்|சிரமம்|அப்போ/i.test(question)
  ) {
    const branchCode = requestedBranches[0] ?? context.selected_evidence[0]?.programmeCode ?? "CS";
    const branchLabel =
      BRANCH_STUDY_SUMMARIES[branchCode]?.label ??
      context.selected_evidence[0]?.programmeName ??
      branchCode;
    return ta
      ? `Maths கொஞ்சம் கஷ்டமாக இருப்பதால் மட்டும் ${branchLabel} படிக்க முடியாது என்று நினைக்க வேண்டாம். Programming மற்றும் கணிதத்தின் அடிப்படைகளை மெதுவாகக் கற்றுக்கொள்ளலாம்; சிறிய பயிற்சிகளிலிருந்து தொடங்கலாம். உங்கள் ஆர்வத்தைப் பொறுத்து நீங்களே முடிவு செய்யலாம்.`
      : `Do not assume you cannot study ${branchLabel} just because Maths feels difficult right now. You can build programming and maths fundamentals gradually starting with small exercises, and the final choice is yours.`;
  }

  // 4c. Historical evidence provenance ("why is this shown?")
  if (/(?:why\s+is\s+(?:this|it)\s+(?:shown|displayed)|ஏன்\s*காட்டப்படுகிறது|ஏன்\s*தெரிகிறது)/i.test(question)) {
    const active = context.selected_evidence[0];
    if (active) {
      const hasUsableMark =
        active.evidenceState !== "HELD_NEEDS_REVIEW" &&
        active.observedMinimumMark !== null &&
        Number.isFinite(active.observedMinimumMark);
      if (!hasUsableMark) {
        return ta
          ? `${active.collegeName} (${active.collegeCode}) — ${active.programmeName} (${active.programmeCode}) [${active.year}, ${active.round}, ${active.community}, ${active.quota}]: இந்தப் பதிவிற்கான சரிபார்க்கப்பட்ட முந்தைய ஒதுக்கீட்டு மதிப்பெண் தற்போது கிடைக்கவில்லை அல்லது நிறுத்தி வைக்கப்பட்டுள்ளது. சரிபார்க்கப்பட்ட தரவு இல்லாமல் எந்த மதிப்பெண்ணையும் ஊகிக்க முடியாது.`
          : `${active.collegeName} (${active.collegeCode}) — ${active.programmeName} (${active.programmeCode}) [${active.year}, ${active.round}, ${active.community}, ${active.quota}]: A usable verified historical allotment mark is currently unavailable or held for review, so no figure can be stated.`;
      }
      return ta
        ? `${active.collegeName} (${active.collegeCode}) — ${active.programmeName} (${active.programmeCode}) விருப்பம் நீங்கள் தேர்ந்தெடுத்த ${active.year} ${active.round}, ${active.community} (${active.quota}) வடிகட்டிகளுடன் பொருந்துவதால் இந்த முந்தைய தற்காலிக ஒதுக்கீட்டுக் குறைந்தபட்ச மதிப்பெண் (${active.observedMinimumMark}) காட்டப்படுகிறது. இது அதிகாரப்பூர்வ இறுதி கட்-ஆஃப் அல்ல, சேர்க்கை கணிப்பும் அல்ல.`
        : `This historical provisional allotment minimum mark (${active.observedMinimumMark}) is shown because ${active.collegeName} (${active.collegeCode}) — ${active.programmeName} (${active.programmeCode}) matches your active ${active.year} ${active.round}, ${active.community} (${active.quota}) filters. It is a past observation only, not an official closing cutoff or admission prediction.`;
    }
  }

  // 5. Parents communication follow-up (S9-T2)
  // Note: Tamil "பெற்றோருக்கு" starts with "பெற்றோரு", so match "பெற்றோர" to cover all inflections.
  if (/parents|பெற்றோர/i.test(question)) {
    const active = context.selected_evidence[0];
    const topicLabel = active ? `${active.programmeName} (${active.programmeCode})` : "இந்தப் பாடப்பிரிவு";
    return ta
      ? `பெற்றோருக்கு எளிமையாகச் சொல்லும்போது, ${topicLabel} பிரிவில் அடிப்படைகளைப் படிப்படியாகக் கற்றுக்கொள்ளலாம் என்பதையும், சேர்க்கை கட்டணம்/பயண தூரம் மற்றும் முந்தைய ஆண்டு ஒதுக்கீட்டுத் தரவைச் சேர்த்துப் பார்த்து குடும்பத்துடன் முடிவு செய்யலாம் என்பதையும் தெளிவாகப் பகிரலாம்.`
      : `When explaining to your parents, highlight that ${topicLabel} builds fundamentals step-by-step and that your family can decide the shortlist order together using historical data, fees, and commute.`;
  }

  // 6. Neutral branch-fit / suitability criteria question (S9-T4 post-reset)
  if (/\b(suit|fit)\b|பொருந்துமா|பொருந்தாதா/i.test(question)) {
    const branchCode = requestedBranches[0] ?? context.selected_evidence[0]?.programmeCode ?? "CS";
    const summary = BRANCH_STUDY_SUMMARIES[branchCode];
    if (summary) {
      return ta ? summary.ta : summary.en;
    }
    const activeName = context.selected_evidence[0]?.programmeName ?? branchCode;
    return ta
      ? `${activeName} பிரிவு உங்களுக்குப் பொருந்துமா என்பது அந்தப் பாடத்திட்டத்தின் மீதான உங்கள் ஆர்வத்தையும் கற்றுக்கொள்ளும் விருப்பத்தையும் பொறுத்தது; கட்-ஆஃப் தரவைப் பார்த்து நீங்களே முடிவு செய்யலாம்.`
      : `Whether ${activeName} suits you depends on your interest in its core subjects and willingness to learn; review the historical data and make your own choice.`;
  }

  // 7. Multi-year / missing-year mark question (S5)
  if (/\b202[4-6]\b/.test(question) && llmPayload.selected_offerings.length === 1) {
    return buildMultiYearMarkFallback(llmPayload.selected_offerings[0], language);
  }

  return new MockMentorProvider().explain(context, "");
}
