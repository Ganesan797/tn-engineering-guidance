import {
  detectRequestedBranchCodes,
  isBranchStudyQuery,
  isCodingReadinessQuery,
} from "./context-resolver.ts";
import {
  detectM9NamedCollegeCodes,
  detectM9Stage3Handoff,
  formatM9BranchLabel,
  hasNegatedM9SearchFilter,
} from "./m9-handoff.ts";
import { MockMentorProvider } from "./mock-provider.ts";
import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";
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

function m9PathwayNote(branchCode: string, ta: boolean): string {
  const topics: Record<string, { en: string; ta: string }> = {
    EC: { en: "communications, electronics and embedded-system study", ta: "தகவல் தொடர்பு, மின்னணுவியல், embedded-system மேற்படிப்பு" },
    EE: { en: "power systems, electrical machines and control", ta: "மின்சக்தி அமைப்புகள், மின் இயந்திரங்கள், கட்டுப்பாடு" },
    IC: { en: "sensors, measurement and control systems", ta: "உணரிகள், அளவீடு, கட்டுப்பாட்டு அமைப்புகள்" },
    ME: { en: "mechanical design, mechanics and thermal subjects", ta: "இயந்திர வடிவமைப்பு, இயந்திரவியல், வெப்பவியல்" },
  };
  const topicsForBranch = topics[branchCode];
  if (!topicsForBranch) return ta
    ? "மேற்படிப்பு அல்லது பணித்துறைகளை ஆராயும்போது, பாடத்திட்டத்தில் உள்ள பாடங்களுடன் அவற்றை இணைத்துப் பாருங்கள்; வேலை அல்லது சேர்க்கை முடிவை இது உறுதி செய்யாது."
    : "When exploring further study or work areas, connect them to the listed subjects; this does not guarantee a job or admission outcome.";
  return ta
    ? `இந்தப் பாடங்களிலிருந்து ${topicsForBranch.ta} போன்ற திசைகளை மேலும் ஆராயலாம். இவை ஆராய வேண்டிய வழிகள் மட்டுமே; வேலை, தகுதி அல்லது சேர்க்கை முடிவை உறுதி செய்யாது.`
    : `These subjects can point toward areas such as ${topicsForBranch.en} to investigate further. These are exploration directions, not guarantees of a job, qualification or admission outcome.`;
}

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
  /** Use a short answer-first projection when reviewed content is the selected authority. */
  readonly concise?: boolean;
}): string {
  const { question, language, context, llmPayload, untrustedContinuity, concise = false } = input;
  const ta = language === "ta";
  const namedBranches = detectRequestedBranchCodes(question);
  const handoffBranch = detectM9Stage3Handoff(question).branch;
  const requestedBranches = namedBranches.length > 0 || handoffBranch
    ? [...new Set([...(handoffBranch ? [handoffBranch] : []), ...namedBranches])]
    : (llmPayload.student_preferences?.branchInterest ?? "").split(",").filter((code) => /^[A-Z]{2}$/.test(code));

  // Resolve exact institution/programme identity before giving general branch
  // guidance. The directory proves only that a programme is listed, not local
  // facilities, fees, internships or outcomes.
  const namedCollegeCodes = detectM9NamedCollegeCodes(question);
  const namedCollegeMatches = (llmPayload.directory_matches ?? [])
    .filter((entry) => namedCollegeCodes.includes(entry.college_code));
  if (llmPayload.student_preferences && namedCollegeCodes.length > 0 && requestedBranches.length > 0) {
    const exactDirectoryBranches = [...new Set(namedCollegeMatches.flatMap((entry) => entry.matching_branches))];
    const branchCode = exactDirectoryBranches.length === 1
      ? exactDirectoryBranches[0]
      : requestedBranches.find((code) => namedCollegeMatches.some((entry) => entry.matching_branches.includes(code))) ?? requestedBranches[0];
    const branchOverview = llmPayload.branch_overviews?.find((entry) => entry.code === branchCode);
    const exactPairs = namedCollegeMatches.filter((entry) => entry.matching_branches.includes(branchCode));
    const programmeName = exactPairs[0]
      ? HISTORICAL_OBSERVATIONS.getGovernedOffering(exactPairs[0].college_code, branchCode)?.programmeName
      : undefined;
    const branchLabel = programmeName ?? BRANCH_STUDY_SUMMARIES[branchCode]?.label ?? formatM9BranchLabel(branchCode, language);
    const collegeList = exactPairs.map((entry) => `${entry.college_name} (${entry.college_code})`).join(", ");
    const generalOverview = BRANCH_STUDY_SUMMARIES[branchCode]?.[ta ? "ta" : "en"]
      ?? branchOverview?.overview.split(/\n\n/).slice(0, 1).join(" ")
      ?? "";
    if (exactPairs.length === 0) {
      return ta
        ? `இந்தக் கல்லூரி–${branchLabel} இணைப்பை ஆளுகை செய்யப்பட்ட படிப்புப் பட்டியலில் உறுதிப்படுத்த முடியவில்லை. பொதுவாக, ${generalOverview} சரியான பாடப்பிரிவை கல்லூரியிடம் சரிபார்க்கவும்.`
        : `I can’t verify this exact college–${branchLabel} pairing in the governed programme directory. In general, ${generalOverview} Please confirm the programme name and code with the college.`;
    }
    if (branchOverview && !/\b(?:labs?|laborator(?:y|ies)|fees?|placements?|internships?|equipment|facilities|செய்முறை|ஆய்வகம்|கட்டணம்|வேலைவாய்ப்பு)\b/i.test(question)) {
      return ta
        ? `${collegeList} ஆளுகை செய்யப்பட்ட பட்டியலில் ${branchLabel} படிப்பை வழங்குகிறது. பொதுவான பாடப்பிரிவு வழிகாட்டல் (இந்தக் கல்லூரியின் சரிபார்க்கப்பட்ட பாடத்திட்டம் அல்ல): ${generalOverview} அந்தக் கல்லூரியின் தற்போதைய பாடத்திட்டம் மற்றும் திட்டப்பணிகளை நேரடியாகச் சரிபார்க்கவும்.`
        : `${collegeList} lists ${branchLabel} in the governed programme directory. General branch guidance (not a verified syllabus for this college): ${generalOverview} Please check this college’s current syllabus and project subjects directly.`;
    }
    if (!branchOverview) {
      return ta
        ? `${collegeList} ஆளுகை செய்யப்பட்ட பட்டியலில் ${branchLabel} உள்ளது. இந்தப் பாடப்பிரிவுக்கான சரிபார்க்கப்பட்ட பாடத்திட்ட விளக்கம் இங்கு இல்லை; கல்லூரியின் அதிகாரப்பூர்வப் பாடத்திட்டத்தையும் பாடப்பெயர்களையும் சரிபார்க்கவும்.`
        : `${collegeList} lists ${branchLabel} in the governed directory. I don’t have reviewed curriculum details for this programme here; please check the college’s official syllabus and subject list.`;
    }
    return ta
      ? `${collegeList} பட்டியலில் ${branchLabel} உள்ளது. அந்தக் கல்லூரியின் தற்போதைய ஆய்வகங்கள், கட்டணம் அல்லது பயிற்சி விவரங்களுக்கு இங்கு சரிபார்க்கப்பட்ட ஆதாரம் இல்லை; கல்லூரியின் அதிகாரப்பூர்வத் தகவலைக் கேட்டு உறுதிப்படுத்துங்கள்.`
      : `${collegeList} lists ${branchLabel} in the governed directory. I don’t have verified college-specific lab, fee or internship details here; please check the college’s official information.`;
  }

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
    if (llmPayload.student_preferences) {
      const grounded = (llmPayload.branch_overviews ?? [])
        .filter((overview) => requestedBranches.includes(overview.code))
        .slice(0, 3);
      if (grounded.length >= 2) {
        const descriptions = grounded.map((overview) => {
          const paragraphs = overview.overview.split("\n\n").filter((paragraph) => paragraph.trim());
          return concise
            ? `${BRANCH_STUDY_SUMMARIES[overview.code]?.label ?? overview.code}: ${paragraphs.slice(0, 1).join(" ")}`
            : `${overview.title}\n${overview.overview.split("\n\n").slice(0, 2).join("\n")}`;
        }).join("\n\n");
        return ta
          ? `${descriptions}\n\nஇந்தப் பாடங்களில் எது உங்களுக்கு அதிக ஆர்வமாக இருக்கிறது? அதை மேலும் ஆராயலாம்.`
          : `${descriptions}\n\nWhich of these subjects would you like to explore further?`;
      }
    }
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
        ? `${branchLabel} படிப்பில் coding எவ்வளவு இருக்கும் என்பதை இந்தப் பொதுவான விளக்கம் மட்டும் உறுதிப்படுத்தாது. நீங்கள் பார்க்கும் கல்லூரியின் தற்போதைய செமஸ்டர் பாடப்பட்டியலில் programming, கட்டுப்பாட்டு மென்பொருள் மற்றும் செய்முறைப் பாடங்களைப் பாருங்கள். தொடக்கப் பயிற்சி பற்றி கல்லூரியிடம் கேளுங்கள்.`
        : `This general ${branchLabel} overview cannot establish how much coding your exact programme includes. Check the college's current semester syllabus for programming, control software and practical subjects, and ask how beginners are supported.`;
    }
    return ta
      ? `${branchLabel} படிப்பில் சேர முன்பே coding தெரிந்திருக்க வேண்டிய அவசியமில்லை; அடிப்படைகளிலிருந்து மெதுவாகக் கற்றுக்கொள்ளலாம். உங்கள் ஆர்வத்தையும் கற்றுக்கொள்ளும் விருப்பத்தையும் பொறுத்து இந்தப் பிரிவு பொருந்துமா என்பதை நீங்களே முடிவு செய்யலாம்.`
      : `You do not need prior coding experience to start ${branchLabel}; programming fundamentals can be learned step-by-step from the basics. Whether this branch suits you depends on your interest and willingness to practice, and the final choice is yours.`;
  }

  // 4. Branch-study scope question (S1 / S9-T3 / S10a)
  if (isBranchStudyQuery(question) || (llmPayload.student_preferences?.branchInterest && /\b(?:career|jobs?|higher\s*study|future\s*study|skills?|practical|what\s+next|ask\s+(?:the\s+)?college|ask\s+students?)\b|வேலை|மேற்படிப்பு|திறன்|செய்முறை|அடுத்து|கல்லூரியில்\s*என்ன\s*கேட்க/i.test(question))) {
    const branchCode = requestedBranches[0] ?? context.selected_evidence[0]?.programmeCode;
    if (!branchCode) {
      return ta
        ? "எந்தப் பாடப்பிரிவைப் பற்றி அறிய விரும்புகிறீர்கள்? கல்லூரிப் பட்டியலில் உள்ள சரியான படிப்புப் பெயர் அல்லது குறியீட்டைத் தெரிவிக்கலாம்."
        : "Which branch would you like to explore? You can name a programme from the governed college listing.";
    }
    if (llmPayload.student_preferences) {
      const overview = llmPayload.branch_overviews?.find((item) => item.code === branchCode);
      if (overview) {
        const exactMatches = llmPayload.directory_matches ?? [];
        const collegeNote = exactMatches.length > 0
          ? ta
            ? `\n\n${exactMatches.map((item) => `${item.college_name} (${item.college_code})`).join(", ")} பொருந்தும் ஆளுகை செய்யப்பட்ட பட்டியல் பதிவுகள். அந்தக் கல்லூரியின் சரியான ${overview.title} பாடத்திட்டம், ஆய்வகம் மற்றும் திட்டப் பாடங்களைத் தனியாகப் பார்த்து நீங்களே ஒப்பிடுங்கள்.`
            : `\n\n${exactMatches.map((item) => `${item.college_name} (${item.college_code})`).join(", ")} are matching governed directory entries. Compare that college’s exact ${overview.title} syllabus, labs and project subjects for yourself.`
          : "";
        const paragraphs = overview.overview.split("\n\n");
        const asksVerification = /ask\s+(?:the\s+)?college|ask\s+students?|கல்லூரியில்\s*என்ன\s*கேட்க/i.test(question);
        if (asksVerification) return ta
          ? `குறிப்பிட்ட கல்லூரியில் ${overview.title} பாடத்திட்டம், ஆய்வகம்/திட்டப் பயிற்சி, பயணச் செலவு பற்றி நேரடியாகக் கேளுங்கள். தற்போதைய மாணவரிடம் செய்முறை அனுபவத்தைப் பற்றியும் ஆசிரியரிடம் அடுத்த மேற்படிப்பு வழிகளைப் பற்றியும் கேட்கலாம். சரிபார்க்கப்படாத கல்லூரி விவரங்கள் இங்கே தெரியவில்லை.`
          : `Ask the college for the exact ${overview.title} syllabus, lab and project access, and travel costs. Ask current students about practical work and a teacher about further study routes. College-specific details without evidence remain unknown here.`;
        const answerParagraphs = concise
          ? paragraphs.slice(0, 2)
          : paragraphs.slice(0, 3);
        return `${answerParagraphs.join("\n\n")}\n\n${m9PathwayNote(branchCode, ta)}${collegeNote}`;
      }
    }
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
    const fallbackName = BRANCH_STUDY_SUMMARIES[branchCode]?.label ?? formatM9BranchLabel(branchCode, language);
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
    const branchCode = requestedBranches[0] ?? context.selected_evidence[0]?.programmeCode;
    if (!branchCode) {
      return ta
        ? "கணிதத்தில் சிரமம் இருப்பது மட்டும் ஒரு பாடப்பிரிவைத் தேர்வு செய்ய முடிவு செய்யாது. எந்தப் பாடப்பிரிவைப் பற்றி கவலைப்படுகிறீர்கள்?"
        : "Difficulty with Maths alone does not decide whether a branch fits. Which branch are you concerned about?";
    }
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
  // Exclude context-only mentions (e.g., parents' work transfer / nativity / outside-TN study / fees).
  if (
    /parents|பெற்றோர/i.test(question) &&
    !/\b(?:nativity|outside\s+tamil\s+nadu|another\s+state|work(?:ing)?\s+in\s+another|transfer|studied\s+classes|can\s+i\s+apply|income|salary|occupation|job\s+transfer)\b|இருப்பிட|வெளிமாநில|பணிமாறுதல்|வருமானம்/i.test(question)
  ) {
    const active = context.selected_evidence[0];
    const topicLabel = active ? `${active.programmeName} (${active.programmeCode})` : (ta ? "இந்தப் பாடப்பிரிவு" : "this branch");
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

  // 8. Fee, concession, TFC payment, hostel, and transport use cases (U1-U6)
  const isFeeQuery =
    /\b(fees?|tuition|hostel|mess|bus|transport|tfc|concession|waiver|scholarship|pmss|tfw|first\s*graduate|upward)\b|கட்டணம்|விடுதி|ஹாஸ்டல்|பஸ்|போக்குவரத்து|சலுகை|உதவித்தொகை|முதல்\s*பட்டதாரி/i.test(
      question
    );
  if (isFeeQuery) {
    const active = context.selected_evidence[0];
    const activeContextTa = active
      ? `தற்போது தேர்ந்தெடுத்துள்ள ${active.collegeName} (${active.collegeCode})`
      : "குறிப்பிட்ட கல்லூரி";
    const activeContextEn = active
      ? `your selected college ${active.collegeName} (${active.collegeCode})`
      : "a specific college";

    // U4: TFC / Accept & Join / Accept & Upward fee payment & exemptions (Brochure p. 14)
    if (/\b(tfc|accept\s*(?:and|&)?\s*upward|accept\s*(?:and|&)?\s*join|reporting)\b|டிஎஃப்சி|ஏற்று/i.test(question)) {
      return ta
        ? "TNEA 2026 தகவல் கையேடு (பக். 14) விதிப்படி: (1) 'Accept & Join' தேர்வு செய்தால் ஒதுக்கீட்டு ஆணையில் அச்சிடப்பட்டுள்ள கடைசி தேதிக்குள் கல்லூரியில் சேர்க்கைக் கட்டணம் செலுத்திச் சேர வேண்டும்; (2) 'Accept & Upward' தேர்வு செய்தால் அருகிலுள்ள TFC-ல் உரிய கட்டணத்தைச் செலுத்தி அசல் சான்றிதழ்களைச் சமர்ப்பித்து இடத்தைத் தக்கவைக்க வேண்டும்; (3) 7.5% அரசுப் பள்ளி ஒதுக்கீடு மற்றும் முதல் பட்டதாரி / PMSS சான்றிதழ்களைப் பதிவேற்றிய தகுதியுள்ள மாணவர்களுக்கு உரிய கட்டண விலக்கு உண்டு. விவரங்களை tneaonline.org-ல் சரிபார்க்கவும்."
        : "Per the TNEA 2026 Information Brochure (p. 14): (1) 'Accept & Join' candidates report to the allotted college before the deadline printed on the allotment order with applicable fees; (2) 'Accept & Upward' candidates report to the nearest TFC, pay applicable tuition fees, and submit original certificates to hold the seat; (3) 7.5% Govt School quota students and candidates who uploaded valid First Graduate / PMSS certificates are exempted from paying applicable fees at reporting. Verify details on tneaonline.org.";
    }

    // U2: Fee waivers & scholarships (7.5%, First Graduate, AICTE TFW, PMSS)
    if (/\b(7\.5|waiver|concession|scholarship|pmss|tfw|first\s*graduate)\b|சலுகை|உதவித்தொகை|முதல்\s*பட்டதாரி/i.test(question)) {
      return ta
        ? "TNEA 2026 அதிகாரப்பூர்வக் கட்டணச் சலுகைகள் (Brochure pp. 11–12): (1) 7.5% அரசுப் பள்ளி ஒதுக்கீடு (G.O. 221): 6–12 அரசுப் பள்ளி மாணவர்களுக்கு கல்விக் கட்டணம், விடுதி மற்றும் மேம்பாட்டுக் கட்டணம் அரசால் ஏற்கப்படும் (6–12 அரசுப் பள்ளிப் பயில் விவரங்களின் TNEA அதிகாரப்பூர்வ சரிபார்ப்பே தகுதியைத் தீர்மானிக்கும்; உணவுச் செலவு தனி; இது தானாக சீட் உறுதி செய்யாது); (2) முதல் பட்டதாரி (G.O. 85): அரசு/உதவி பெறும்/சுயநிதி கல்லூரிகளில் கல்விக் கட்டணச் சலுகை மட்டும் (விடுதி தனி); (3) AICTE TFW: சுயநிதி / (SS) பிரிவுகளில் குடும்ப வருமானம் ₹8 லட்சத்திற்குக் கீழ் உள்ளவர்களுக்கு 5% இடங்கள் வரை கல்விக் கட்டணம் மட்டும் விலக்கு; (4) PMSS: தகுதியுடைய SC/SCA/ST மாணவர்களுக்கு வருமானம் ₹2.5 லட்சத்திற்குக் கீழ். இறுதித் தகுதியை tneaonline.org-ல் சரிபார்க்கவும்."
        : "Official TNEA 2026 fee support (Brochure pp. 11–12): (1) 7.5% Govt School quota (G.O. 221) covers tuition, hostel, and development fees for Classes 6–12 TN Govt school students subject to official TNEA verification of Class 6–12 Government-school study details (verify applicable documentation procedures on tneaonline.org; mess expenses are distinct; eligibility does not guarantee a seat); (2) First Graduate (G.O. 85) covers tuition concession only (hostel/bus remain separate); (3) AICTE TFW covers tuition only for up to 5% intake in Self-Financing / (SS) Aided courses with parental income < Rs. 8.0 lakhs; (4) PMSS supports eligible SC/SCA/ST students with income < Rs. 2,50,000. Verify exact terms on tneaonline.org.";
    }

    // U5: Hostel, Mess & Transport / Bus
    if (/\b(hostel|mess|bus|transport)\b|விடுதி|ஹாஸ்டல்|பஸ்|போக்குவரத்து/i.test(question)) {
      return ta
        ? `${activeContextTa}-க்கான சரியான விடுதி (Hostel), உணவு மற்றும் பேருந்துக் கட்டணத் தொகைகள் TNEA ஒதுக்கீட்டுத் தரவில் இல்லை; எனவே தொகையை ஊகிக்க முடியாது. முக்கியக் குறிப்பு: முதல் பட்டதாரி மற்றும் AICTE TFW சலுகைகள் கல்விக் கட்டணத்திற்கு மட்டுமே பொருந்தும் — விடுதி மற்றும் பேருந்துக் கட்டணங்களைத் தனியாகத் திட்டமிட வேண்டும் (7.5% அரசுப் பள்ளி ஒதுக்கீட்டில் மட்டும் தகுதியுள்ளவர்களுக்கு விடுதிக் கட்டணம் ஏற்கப்படும்). விருப்ப வரிசையை இறுதி செய்யும் முன் கல்லூரியின் அதிகாரப்பூர்வ அறிவிப்பில் சரிபார்க்கவும்.`
        : `Exact hostel, mess, and transport fees for ${activeContextEn} are not included in TNEA allotment records, so no rupee figure can be stated. Note that First Graduate and AICTE TFW cover tuition only — hostel and bus expenses must be budgeted separately (only the 7.5% Govt School quota covers hostel fees for eligible allotted students). Verify exact charges in the college’s official disclosure before locking choices.`;
    }

    // U1 / U3 / U6: General fee details & cost-bucket checklist
    return ta
      ? `${activeContextTa}-க்கான சரியான ரூபாய் கட்டண விவரம் TNEA ஒதுக்கீட்டுத் தரவில் இல்லை; கல்லூரி வகையை மட்டும் வைத்து கட்டணத்தை ஊகிக்க முடியாது. திட்டமிடும் முன் 4 செலவுகளைத் தனித்தனியாகச் சரிபார்க்கவும்: (1) கல்விக் கட்டணம் (அரசு / உதவி பெறும் / சுயநிதி / (SS) / 5-ஆண்டு Sandwich பயிற்சிக் கட்டணம்), (2) விடுதி & உணவுக் கட்டணம், (3) பேருந்து/போக்குவரத்து, (4) ஆய்வகம், தேர்வு மற்றும் காப்புத் தொகை. தகுதியுடையவர்களுக்கு 7.5% (G.O. 221), முதல் பட்டதாரி (G.O. 85), AICTE TFW (< ₹8 லட்சம்), PMSS (< ₹2.5 லட்சம்) சலுகைகள் உள்ளன. துல்லியத் தொகையை dte.tn.gov.in/fee-fixation-committee, tneaonline.org மற்றும் கல்லூரியின் அதிகாரப்பூர்வ இணையதளத்தில் சரிபார்க்கவும்.`
      : `Verified college-specific rupee fees for ${activeContextEn} are not stored in TNEA allotment records, and fees should not be inferred from institution category alone. Before locking choices, check 4 separate costs: (1) Tuition (varies by Government, Aided, Self-Financing, (SS), and 5-year Sandwich training charges), (2) Hostel & Mess, (3) Transport/Bus, and (4) Lab, exam, and caution deposits. Eligible students may check 7.5% Govt School (G.O. 221), First Graduate (G.O. 85), AICTE TFW (< Rs. 8.0L), and PMSS (< Rs. 2.5L) rules in the TNEA 2026 Brochure, and verify exact amounts via dte.tn.gov.in/fee-fixation-committee, tneaonline.org, and the college’s official notice.`;
  }

  // 9. Placement / salary / package question (never dump unrelated cutoff data)
  if (/\b(placement|placements|salary|package|recruiters|job)\b|வேலைவாய்ப்பு|பிளேஸ்மென்ட்|சம்பளம்/i.test(question)) {
    const active = context.selected_evidence[0];
    const targetTa = active ? `${active.collegeName} (${active.collegeCode})` : "குறிப்பிட்ட கல்லூரி";
    const targetEn = active ? `${active.collegeName} (${active.collegeCode})` : "a specific college";
    return ta
      ? `${targetTa}-க்கான சரிபார்க்கப்பட்ட வேலைவாய்ப்பு சதவீதம் (Placement %) அல்லது சம்பளத் தொகுப்பு விவரங்கள் TNEA ஒதுக்கீட்டுத் தரவில் இல்லை; எனவே எந்த எண்ணிக்கையையும் ஊகிக்க முடியாது. கல்லூரியின் அதிகாரப்பூர்வ வேலைவாய்ப்பு அறிக்கை / NIRF தரவு, உங்கள் துறைக்கான நிறுவனங்கள் (Core vs. IT), ஆய்வக வசதிகள் மற்றும் பயிற்சி (Internship) வாய்ப்புகளை நேரடியாகச் சரிபார்க்கவும்.`
      : `Verified placement percentages and salary packages for ${targetEn} are not included in TNEA allotment records, so no figures can be stated. Check the college’s official placement disclosure / NIRF report, core vs. software recruiters for your branch, lab facilities, and internship support directly.`;
  }

  // 10. M9 personalized preference exploration fallback (never dump unrelated shortlist prompt)
  if (llmPayload.student_preferences && context.selected_evidence.length === 0) {
    const prefs = llmPayload.student_preferences;
    const taLabels: Record<string, string> = {
      mathematics: "கணிதம்",
      physics: "இயற்பியல்",
      computing: "கணினி / நிரலாக்கம்",
      design: "வடிவமைப்பு",
      machines: "இயந்திரங்கள்",
      electronics: "மின்னணுவியல்",
      chemistry: "வேதியியல்",
      biology: "உயிரியல்",
      "building and repair": "உருவாக்கம் / பழுதுபார்ப்பு",
      "practical / field work": "செய்முறை / களப் பணி",
      "healthcare / helping people": "மருத்துவம் / சேவைத் துறை",
      "commerce / finance / law": "வணிகம் / நிதி / சட்டம்",
      "problem solving": "சிக்கல் தீர்வு",
      "hands-on learning": "செய்முறைக் கற்றல்",
      "laboratory work": "ஆய்வகப் பணி",
      reading: "வாசிப்பு",
      "beginner in coding": "நிரலாக்க ஆரம்பநிலை",
      "uncertain interests": "ஆர்வம் தெளிவுபடுத்தல்",
      Chennai: "சென்னை",
      Coimbatore: "கோவை",
      Madurai: "மதுரை",
      Tiruchirappalli: "திருச்சி",
      Salem: "சேலம்",
      Erode: "ஈரோடு",
      Vellore: "வேலூர்",
      "commute from home": "வீட்டிலிருந்து பயணம்",
      "budget to check": "கட்டண வரம்பு",
      "family responsibilities": "குடும்பப் பொறுப்பு",
      "government colleges": "அரசுக் கல்லூரிகள்",
    };
    const localizeVal = (raw: string | undefined): string =>
      (raw ?? "")
        .split(",")
        .map((part) => {
          const clean = part.trim();
          return ta ? taLabels[clean] ?? clean : clean;
        })
        .filter(Boolean)
        .join(", ");
    const summaryParts = [
      prefs.interests ? (ta ? `ஆர்வம்: ${localizeVal(prefs.interests)}` : `interests: ${prefs.interests}`) : "",
      prefs.strengths ? (ta ? `பலம்: ${localizeVal(prefs.strengths)}` : `learning style: ${prefs.strengths}`) : "",
      prefs.location ? (ta ? `இடம்: ${localizeVal(prefs.location)}` : `location: ${prefs.location}`) : "",
      prefs.constraints ? (ta ? `தேவை: ${localizeVal(prefs.constraints)}` : `constraints: ${prefs.constraints}`) : "",
    ].filter(Boolean);
    const prefNote = summaryParts.length > 0 ? ` (${summaryParts.join("; ")})` : "";
    const dirMatches = llmPayload.directory_matches ?? [];
    const explicitlyNegatesInstitutionType = hasNegatedM9SearchFilter(question).institutionType;
    if (!explicitlyNegatesInstitutionType && (/govt\.?\s*college|government\s*college|அரசு(?:ப்|க்)?\s*(?:பொறியியல்\s*)?கல்லூரி/i.test(question) || (prefs.constraints ?? "").includes("government colleges"))) {
      const sampleText =
        dirMatches.length > 0
          ? dirMatches
              .slice(0, 3)
              .map((d) => `${d.college_name} (${d.college_code})`)
              .join(", ")
          : "";
      return ta
        ? sampleText
          ? `உங்கள் விருப்பங்கள்${prefNote} குறிக்கப்பட்டுள்ளன. அரசு மற்றும் பல்கலைக்கழகப் பொறியியல் கல்லூரிகளில் பட்டியலில் உள்ள சில எடுத்துக்காட்டுகள்: ${sampleText}. கீழே உள்ள பொத்தான் வழியாக முழுப் பட்டியலையும் ஒப்பீட்டையும் பார்க்கலாம்.`
          : `உங்கள் விருப்பங்கள்${prefNote} குறிக்கப்பட்டுள்ளன. அரசுப் பொறியியல் கல்லூரிகளைப் பார்க்க, கீழே உள்ள 'கல்லூரிகளைப் பார்' பொத்தான் அல்லது கல்லூரிகள் பக்கத்தில் அரசு வகை வடிகட்டியைப் பயன்படுத்தலாம். அடுத்து எந்தப் பிரிவு அல்லது மாவட்டத்தைப் பார்க்க விரும்புகிறீர்கள்?`
        : sampleText
          ? `Your preferences${prefNote} are noted. Matching public/government colleges in the verified directory include: ${sampleText}. Use the filter button below to inspect branches and historical observations.`
          : `Your preferences${prefNote} are noted. Use the Government filter button below or on the Colleges directory to review branches and historical observations. Which branch or district would you like to check next?`;
    }
    if (dirMatches.length > 0) {
      const sampleText = dirMatches
        .slice(0, 3)
        .map((d) => `${d.college_name} (${d.college_code})`)
        .join(", ");
      return ta
        ? `உங்கள் விருப்பங்கள்${prefNote} குறிக்கப்பட்டுள்ளன. ஆளுகை செய்யப்பட்ட பட்டியலில் பொருந்தும் கல்லூரிகள்: ${sampleText}. கீழே உள்ள பொத்தானைத் தட்டி விவரங்களைப் பார்க்கலாம்.`
        : `Your preferences${prefNote} are noted. Matching colleges in the verified directory include: ${sampleText}. Use the button below to browse details.`;
    }
    if (/^\s*(why|ஏன்)\s*[?？]?\s*$/i.test(question)) {
      return ta
        ? `உங்கள் விருப்பங்கள் மற்றும் கற்றல் முறை${prefNote} அடிப்படையில் பொறியியல் பிரிவுகளின் பாடத்திட்டத்தையும் செய்முறைப் பயிற்சிகளையும் முதலில் ஒப்பிட்டுப் பார்ப்பது உதவியாக இருக்கும். குறிப்பிட்ட எந்தப் பாடப்பிரிவைப் பற்றித் தெரிந்துகொள்ள விரும்புகிறீர்கள்?`
        : `Comparing core coursework and practical lab focus alongside your noted preferences${prefNote} helps clarify which engineering branches fit you best before checking colleges. Which branch would you like to explore first?`;
    }
    const overviews = llmPayload.branch_overviews ?? [];
    if (overviews.length > 0 && requestedBranches.length > 0) {
      return overviews[0].overview;
    }
    const turnCount = untrustedContinuity?.active_turn_count ?? 0;
    if (turnCount % 2 === 1) {
      return ta
        ? `உங்கள் விருப்பங்கள்${prefNote} கவனத்தில் உள்ளன. இப்போது கட்டணம், பயணத் தூரம் மற்றும் உங்கள் கட்-ஆஃப் மதிப்பெண்ணிற்கான முந்தைய ஆண்டு ஒதுக்கீட்டுத் தரவை ஒப்பீட்டுப் பக்கத்தில் சரிபார்க்கலாம். எந்தக் கல்லூரி வகையைப் பார்க்க விரும்புகிறீர்கள்?`
        : `Noted${prefNote}. As a next check, you can review commute distance, fee concessions, and historical allotment observations in the comparison tool. Would you like to filter by district or college type next?`;
    }
    return ta
      ? `உங்கள் விருப்பங்கள்${prefNote} குறிக்கப்பட்டுள்ளன. பொறியியல் பிரிவுகளின் அடிப்படைப் பாடங்களையும், அதிகாரப்பூர்வ TNEA கல்லூரிப் பட்டியலையும் (tneaonline.org) உங்கள் முன்னுரிமைகளுடன் ஒப்பிட்டுப் பார்க்கலாம். அடுத்து எந்தப் பிரிவு அல்லது ஊரைப் பற்றிப் பார்க்க விரும்புகிறீர்கள்?`
      : `Your current preferences${prefNote} are noted. You can explore engineering branch overviews and check participating colleges on tneaonline.org alongside your location and commute priorities. Which branch or topic would you like to check next?`;
  }

  return new MockMentorProvider().explain(context, "");
}
