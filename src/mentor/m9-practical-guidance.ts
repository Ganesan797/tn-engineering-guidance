import { matchCanonicalFaq } from "./faq-registry.ts";
import { getBranchCareerProfile } from "../m4/branch-career-enrichment.ts";
import { formatM9BranchLabel } from "./m9-handoff.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import type { M9DirectoryCollegeSummary } from "./types.ts";
import { MAX_RESPONSE_LENGTH } from "./types.ts";

export type M9EvidenceCategory = "VERIFIED" | "GENERAL_GUIDANCE" | "UNKNOWN";

export interface M9PracticalGuidanceResult {
  readonly reply: string;
  readonly evidenceCategories: readonly M9EvidenceCategory[];
}

export interface M9PracticalGuidanceInput {
  readonly question: string;
  readonly language: SupportedLanguage;
  readonly colleges: readonly M9DirectoryCollegeSummary[];
  readonly branchOverviews: readonly { readonly code: string; readonly title: string; readonly overview: string }[];
  readonly requestedBranchCodes?: readonly string[];
  readonly hasUnresolvedCollegeReference: boolean;
  readonly asksForOutcomes?: boolean;
}

export function asksForBranchLearningOrCurriculum(question: string): boolean {
  return /\b(?:what\s+(?:(?:do|would|will|can)\s+(?:i|students?|you)\s+(?:learn|study)|(?:i|students?)\s+(?:would|will)\s+(?:learn|study)|is\s+(?:taught|covered))|subjects?|coursework|curriculum|syllabus|modules?|topics?)\b|\benna\s+(?:padipp[ao]m|padippanga|padipanga|padikkanga|kathukuvanga|kathuppom|learn\s+pannuvom)\b|\b(?:subjects?|coursework|curriculum|syllabus)\s+enna\b|என்ன\s*(?:கற்ப|கற்று|கத்து|படிப்ப|படிக்க)|எந்தப்?\s*பாட|என்னென்ன\s*பாட|பாடத்திட்ட|கற்றுக்கொள்/i.test(question);
}

const PRACTICAL_QUESTION = /\b(?:fee|fees|tuition|scholarship|concession|waiver|hostel|mess|transport|bus|cost|placement|placed|salary|package|recruiters?|internships?|labs?|laborator(?:y|ies)|projects?|compare|comparison|difference|versus|\bvs\b|career|jobs?|tell\s+me\s+(?:a\s+few\s+things\s+)?about)\b|கட்டணம்|உதவித்தொகை|சலுகை|விடுதி|உணவு|போக்குவரத்து|வேலைவாய்ப்பு|சம்பளம்|பயிற்சி|இன்டர்ன்|ஆய்வகம்|திட்டப்பணி|ஒப்பிட|வித்தியாசம்|பற்றி/i;
const FEE_QUESTION = /\b(?:fee|fees|tuition|scholarship|concession|waiver|hostel|mess|transport|bus|cost)\b|கட்டணம்|உதவித்தொகை|சலுகை|விடுதி|உணவு|போக்குவரத்து/i;
const OUTCOME_QUESTION = /\b(?:placements?|placed|salary|package|recruiters?|internships?|labs?|laborator(?:y|ies)|projects?|career|jobs?)\b|வேலைவாய்ப்பு|சம்பளம்|பயிற்சி|இன்டர்ன்|ஆய்வகம்|திட்டப்பணி/i;
const STUDY_QUESTION = { test: (q: string) => asksForBranchLearningOrCurriculum(q) };
const PLACEMENT_REPORT_QUESTION = /\b(?:placements?|placed|salary|package|recruiters?|career|jobs?)\b|வேலைவாய்ப்பு|சம்பளம்|தொழில்/i;

function typeLabel(value: string, language: SupportedLanguage): string {
  if (language !== "ta") return value;
  const labels: Record<string, string> = {
    GOVERNMENT: "அரசு",
    UNIVERSITY: "பல்கலைக்கழக",
    CONSTITUENT: "பல்கலைக்கழக இணைப்பு",
    AIDED: "அரசு உதவிபெறும்",
    SFC: "சுயநிதி",
  };
  return labels[value] ?? "வகை உறுதிப்படுத்தப்படவில்லை";
}

function directoryDisplayName(name: string): string {
  // Do not repeat an ungoverned autonomy claim that appears parenthetically in
  // some legacy directory display names; the canonical code still identifies it.
  return name.replace(/\s*\(autonomous\)/ig, "").replace(/\s{2,}/g, " ").trim();
}

function extractCleanSentence(text: string, maxLen = 140): string {
  const first = text.split(/[.!?\n]/)[0]?.trim() ?? "";
  if (!first) return "";
  if (first.length <= maxLen) return `${first}.`;
  return "";
}

/**
 * Builds concise evidence-aware practical guidance from already-governed directory
 * matches and canonical reviewed rules. It never supplies institution-specific
 * fees, facilities, placement outcomes, or recruiter claims from general advice.
 */
export function buildM9PracticalGuidance(input: M9PracticalGuidanceInput): M9PracticalGuidanceResult | null {
  const q = input.question.trim();
  // Historical evidence has its own deterministic route and must not be
  // reframed as a practical-fee or college-comparison answer.
  if (/\b(?:cut[- ]?off|historical|allotment|counselling\s+round|round\s+[123]|marks?)\b|கட்-?ஆஃப்|வரலாற்று|ஒதுக்கீட்டுத்?\s*தரவு/i.test(q)) return null;
  if (!PRACTICAL_QUESTION.test(q) || (!input.colleges.length && !input.hasUnresolvedCollegeReference)) return null;

  const ta = input.language === "ta";
  const isFee = FEE_QUESTION.test(q);
  const isOutcome = input.asksForOutcomes ?? OUTCOME_QUESTION.test(q);
  // Two exact governed institutions in the request mean the student asked for
  // a comparison even when request minimization removed the original verb.
  const isCompare = input.colleges.length > 1;
  const categories: M9EvidenceCategory[] = [];
  if (input.colleges.length > 0) categories.push("VERIFIED");
  categories.push("GENERAL_GUIDANCE");
  if (isFee || isOutcome || input.hasUnresolvedCollegeReference || isCompare) categories.push("UNKNOWN");

  const branchLabels = new Map(input.branchOverviews.map((branch) => [branch.code, formatM9BranchLabel(branch.code, input.language)]));
  const verified = input.colleges.length > 0
    ? ta
      ? `ஆளுகைப்பட்டியல்: ${input.colleges.map((college) => `${directoryDisplayName(college.college_name)} (${college.college_code}), ${college.district} — ${typeLabel(college.institution_type, "ta")}${college.matching_branches.length ? `; ${college.matching_branches.map((code) => branchLabels.get(code) ?? code).join(", ")}` : ""}`).join("; ")}. தரவரிசை அல்ல.`
      : `Governed directory: ${input.colleges.map((college) => `${directoryDisplayName(college.college_name)} (${college.college_code}), ${college.district} — ${college.institution_type}${college.matching_branches.length ? `; ${college.matching_branches.map((code) => branchLabels.get(code) ?? code).join(", ")}` : ""}`).join("; ")}. Not a ranking.`
    : ta
      ? "இந்தக் கல்லூரிக்கான சரியான ஆளுகை செய்யப்பட்ட பதிவை இப்போது உறுதிப்படுத்த முடியவில்லை. பெயர் அல்லது TNEA கல்லூரிக் குறியீட்டை உறுதிசெய்து அதிகாரப்பூர்வப் பட்டியலைப் பார்க்கவும்."
      : "I can’t confirm an exact governed record for this college yet. Please confirm its name or TNEA college code against the official directory.";

  const feeGuide = ta
    ? "கட்டணத்தை வகையை வைத்து ஊகிக்க வேண்டாம். அரசு, பல்கலைக்கழகம், உதவிபெறும், சுயநிதி படிப்புகளின் கட்டணம் மாறலாம். கல்வி, விடுதி/உணவு, போக்குவரத்து, தேர்வு/ஆய்வகம்/வைப்புத் தொகைகளைத் தனியாகச் சரிபார்க்கவும். நடப்பு DOTE/TNEA அறிவிப்பு, அதிகாரப்பூர்வ கட்டண அட்டவணை, சலுகைத் தகுதியைப் பார்க்கவும்."
    : "Don’t infer fees from college type; Government, University, Aided and Self-Financing schedules can differ. Check tuition, hostel/food, transport and exam/lab/deposit separately. Verify the current DOTE/TNEA fee notice, official fee schedule and concession eligibility.";

  const overview = input.branchOverviews.length === 1 ? input.branchOverviews[0] : null;
  const overviewSentence = overview ? extractCleanSentence(overview.overview, 165).replace(/\.$/, "") : undefined;
  const overviewLines = overview?.overview.split(/\n+/).map((line) => line.trim()).filter(Boolean) ?? [];
  const reviewedCurriculumLine = overviewLines
    .find((line) => /\bcurriculum\s+(?:lists|includes)\b|Typical subjects:|மேற்கோள்.*பாடத்திட்டத்தில்|பாடத்திட்டத்தில்.*(?:உள்ளன|உள்ளது)|பாடங்கள்:/i.test(line));
  const reviewedActivityLine = overviewLines.find((line, idx) => idx >= 2 && line !== reviewedCurriculumLine &&
    /\b(?:explore|consider|ask|try|inspect|labs?)\b|ஆராயலாம்|யோசிக்கலாம்|கேளுங்கள்|ஆய்வகம்|செய்முறை/i.test(line));
  const reviewedCompareLine = overviewLines.find((line, idx) => idx >= 3 && line !== reviewedCurriculumLine && line !== reviewedActivityLine &&
    /\bcompare\b|ஒப்பி/i.test(line));
  const careerProfile = overview ? getBranchCareerProfile(overview.code, input.colleges[0]?.college_code) : null;
  const intro = overview
    ? ta
      ? `பொது ${formatM9BranchLabel(overview.code, "ta")} வழிகாட்டல் (கல்லூரி வேலைவாய்ப்பு முடிவு அல்ல): ${overviewSentence}.`
      : `General ${formatM9BranchLabel(overview.code, "en")} guidance (not college outcomes): ${overviewSentence}.`
    : ta
      ? "தொழில் வாய்ப்புகள் பாடப்பிரிவைப் பொறுத்தவை."
      : "Career options vary by programme; they are not college placement outcomes.";
  const careerGuide = ta
    ? `${intro} திட்டப்பணி/இன்டர்ன்ஷிப்பைக் கேளுங்கள். அதிகாரப்பூர்வ வேலைவாய்ப்பு அறிக்கையில் ஒரே ஆண்டு/பாடப்பிரிவின் தகுதியானோர், வேலை பெற்றோர், சராசரி/நடுத்தர சம்பளத்தைப் பாருங்கள்; கல்லூரி மற்றும் பாடப்பிரிவு எண்ணிக்கைகள் ஒன்றல்ல.`
    : `${intro} In the official college placement report compare same-year, same-branch eligible/placed counts and median/average pay; college-wide and branch figures are not interchangeable. Ask about projects/internships.`;
  const cleanCompareSnippet = reviewedCompareLine
    ? extractCleanSentence(
        reviewedCompareLine
          .replace(/,\s*(?:then\s+open|பிறகு\s+(?:விரும்பும்|நீங்கள்\s+விரும்பும்|கல்லூரியின்)).*$/i, "")
          .trim(),
        145
      )
    : "";
  const cleanActivitySnippet = reviewedActivityLine
    ? extractCleanSentence(reviewedActivityLine, 125)
    : careerProfile
      ? (ta ? `பயிற்சி/ஆய்வகம்: ${careerProfile.labsAndProjects.ta}` : `Labs/projects: ${careerProfile.labsAndProjects.en}`)
      : "";
  const extraStudyAngles = [
    cleanActivitySnippet,
    careerProfile
      ? (ta ? `பணி/மேற்படிப்பு: ${careerProfile.careerPathways.ta} · ${careerProfile.higherStudies.ta}` : `Pathways/higher study: ${careerProfile.careerPathways.en} · ${careerProfile.higherStudies.en}`)
      : cleanCompareSnippet,
  ].filter(Boolean).join(" ");
  const multiBranchSummaries = input.branchOverviews.length >= 2 && (STUDY_QUESTION.test(q) || PLACEMENT_REPORT_QUESTION.test(q))
    ? input.branchOverviews.slice(0, 3).map((ov) => {
        const label = formatM9BranchLabel(ov.code, input.language);
        const ovLines = ov.overview.split(/\n+/).map((l) => l.trim()).filter(Boolean);
        const currLine = ovLines.find((line) => /\bcurriculum\s+(?:lists|includes)\b|Typical subjects:|மேற்கோள்.*பாடத்திட்டத்தில்|பாடத்திட்டத்தில்.*(?:உள்ளன|உள்ளது)|பாடங்கள்:/i.test(line));
        const firstSent = extractCleanSentence(ov.overview, 150);
        return `• ${label}: ${currLine ?? firstSent}`;
      }).join("\n")
    : null;
  const studyGuidance = STUDY_QUESTION.test(q) && overview && reviewedCurriculumLine
    ? ta
      ? `பொதுப் பாடப்பிரிவு கற்றல் (இந்தக் கல்லூரியின் சரிபார்க்கப்பட்ட பாடத்திட்டம் அல்ல): ${reviewedCurriculumLine}${extraStudyAngles ? ` ${extraStudyAngles}` : ""}\nசரியான செமஸ்டர் பாடங்கள் மற்றும் ஆய்வக அணுகலைக் கல்லூரியின் நடப்பு அதிகாரப்பூர்வப் பாடத்திட்டத்தில் சரிபார்க்கவும்.`
      : `General branch learning (reviewed curriculum summary, not verified as this college’s syllabus): ${reviewedCurriculumLine}${extraStudyAngles ? ` ${extraStudyAngles}` : ""}\nCheck the college’s current official syllabus for exact semester subjects and lab access.`
    : multiBranchSummaries
      ? ta
        ? `பொதுப் பாடப்பிரிவு கற்றல் (பொது வழிகாட்டல்; கல்லூரி பாடத்திட்டம் அல்ல):\n${multiBranchSummaries}`
        : `General branch learning (reviewed summaries, not college-specific syllabi):\n${multiBranchSummaries}`
      : null;

  let replyParts = [verified];
  if (studyGuidance) replyParts.push(studyGuidance);
  const canonicalConcession = isFee ? matchCanonicalFaq(q, input.language) : null;
  if (isFee) {
    replyParts.push(ta
      ? "இந்தப் படிப்பின் தற்போதைய கல்லூரி-குறிப்பிட்ட கட்டணம் இங்கு சரிபார்க்கப்படவில்லை."
      : "Current college-specific fee amounts are not verified here.");
    replyParts.push(feeGuide);
    if (canonicalConcession && /SCHOLARSHIP|CONCESSION|7\.5|FIRST_GRADUATE|PMSS|TFW/i.test(canonicalConcession.id)) {
      replyParts.push(canonicalConcession.answer);
      if (!categories.includes("VERIFIED")) categories.unshift("VERIFIED");
    } else if (/\b(?:scholarship|concession|waiver)\b|உதவித்தொகை|சலுகை/i.test(q)) {
      replyParts.push(ta
        ? "இந்தக் கல்லூரியில் எந்தச் சலுகை வழங்கப்படுகிறது என்பதை இங்கு உறுதிப்படுத்திய ஆதாரம் இல்லை. TNEA கையேட்டில் உள்ள திட்ட விதியையும் கல்லூரியின் அதிகாரப்பூர்வ உதவித் திட்ட அறிவிப்பையும் சரிபார்க்கவும்."
        : "I don’t have approved evidence of which concessions this college administers. Check the TNEA brochure rule and the college’s official financial-aid notice." );
    }
  }
  if (isOutcome) {
    replyParts.push(ta
      ? "இந்தக் கல்லூரியின் ஆய்வகம், வேலைவாய்ப்பு, சம்பளம், இன்டர்ன்ஷிப் விவரங்கள் சரிபார்க்கப்படவில்லை."
      : "College-specific lab, placement, salary and internship details are not verified here.");
    if (PLACEMENT_REPORT_QUESTION.test(q)) {
      replyParts.push(careerGuide);
    } else {
      replyParts.push(ta
        ? "ஆய்வக அணுகல் மற்றும் இன்டர்ன்ஷிப் வாய்ப்புகளைத் துறை அலுவலகத்திலும் நடப்பு அதிகாரப்பூர்வ அறிவிப்பிலும் சரிபார்க்கவும்."
        : "Verify lab access and internship opportunities with the department and its current official notices.");
    }
  }
  if (isCompare) {
    const requestedCode = input.requestedBranchCodes?.length === 1 ? input.requestedBranchCodes[0] : undefined;
    if (requestedCode && input.colleges.length > 1) {
      const listed = input.colleges.filter((college) => college.matching_branches.includes(requestedCode));
      const notListed = input.colleges.filter((college) => !college.matching_branches.includes(requestedCode));
      if (listed.length || notListed.length) {
        const branchName = branchLabels.get(requestedCode) ?? requestedCode;
        const listedNames = listed.map((college) => `${directoryDisplayName(college.college_name)} (${college.college_code})`).join(", ");
        const missingNames = notListed.map((college) => `${directoryDisplayName(college.college_name)} (${college.college_code})`).join(", ");
        replyParts.push(ta
          ? `ஆளுகைப்பட்ட படிப்புப் பட்டியலில் ${branchName}${listedNames ? ` ${listedNames}-இல் உள்ளது` : " எந்தக் கல்லூரியிலும் இல்லை"}${missingNames ? `; ${missingNames}-இல் இந்தப் படிப்பு பட்டியலிடப்படவில்லை` : ""}. நடப்பு சேர்க்கை ஆண்டின் அதிகாரப்பூர்வப் பட்டியலை மீண்டும் சரிபார்க்கவும்.`
          : `The governed programme directory lists ${branchName}${listedNames ? ` at ${listedNames}` : " at neither college"}${missingNames ? `; it does not list this programme at ${missingNames}` : ""}. Recheck the current official admission-year directory.`);
      }
    }
    replyParts.push(ta
      ? "இவை தரம் அல்லது உங்களுக்கான பொருத்தத்தைத் தீர்மானிக்காது. பாடத்திட்டம், மொத்தச் செலவு, பயணம், நடைமுறை அனுபவத்தை இரண்டிலும் ஒரே கேள்விகளால் ஒப்பிடுங்கள்."
      : "Directory facts do not establish quality or personal suitability. Compare syllabus, total cost, travel and practical access equally at both colleges.");
  }
  if (isOutcome && !isFee && !overview) {
    replyParts.push(ta
      ? "எந்தப் பாடப்பிரிவு என்பதைச் சொன்னால், அதன் பொதுவான படிப்பு/தொழில் வழிகளையும் சரிபார்க்க வேண்டிய கல்லூரி விவரங்களையும் பிரித்துக் கூறலாம்."
      : "If you name the branch, I can separate its general study and career directions from the college-specific details that need checking.");
  }
  // Single governed college "tell me about <college>" overview: give actual governed directory facts + honest unknowns.
  if (input.colleges.length === 1 && !isFee && !isOutcome && !isCompare) {
    replyParts.push(ta
      ? "இங்கு உறுதிப்படுத்தப்பட்டவை மேலே உள்ள பெயர், குறியீடு, மாவட்டம், கல்லூரி வகை மற்றும் பட்டியலிடப்பட்ட பாடப்பிரிவுகள் மட்டுமே. பாடத்திட்டம், ஆய்வகங்கள், விடுதி, கட்டணம் மற்றும் வேலைவாய்ப்பு விவரங்கள் இங்கு சரிபார்க்கப்படவில்லை — அவற்றை கல்லூரியின் அதிகாரப்பூர்வ இணையதளம் மற்றும் TNEA கையேட்டில் சரிபார்க்கவும்."
      : "Verified here: only the college name, code, district, institution type, and listed programmes shown above. Detailed syllabus, labs, hostel, fees, and placement records are not verified here — check the college's official website and TNEA brochure separately.");
    if (!categories.includes("UNKNOWN")) categories.push("UNKNOWN");
  }
  const reply = replyParts.filter(Boolean).join("\n\n");
  const boundedReply = reply.length <= MAX_RESPONSE_LENGTH
    ? reply
    : [
        verified,
        ...(isFee && canonicalConcession && /SCHOLARSHIP|CONCESSION|7\.5|FIRST_GRADUATE|PMSS|TFW/i.test(canonicalConcession.id)
          ? [canonicalConcession.answer, ta
              ? "இந்த விதி இக்கல்லூரியில் வழங்கப்படுவதை உறுதிப்படுத்தாது; நடப்பு அறிவிப்பில் தகுதியைச் சரிபார்க்கவும்."
              : "This rule does not verify availability at this college; check current eligibility in the official notice."]
          : isFee ? [ta
              ? "கட்டணம் இங்கு சரிபார்க்கப்படவில்லை. கல்வி, விடுதி/உணவு, போக்குவரத்து மற்றும் பிற செலவுகளை நடப்பு DOTE/TNEA, கல்லூரி அதிகாரப்பூர்வ அட்டவணையில் சரிபார்க்கவும்."
              : "College-specific fees are unverified. Check tuition, hostel/food, transport and other charges in current official DOTE/TNEA and college schedules."] : []),
        ...(studyGuidance
          ? [(studyGuidance.length <= 420 ? studyGuidance : (ta
              ? `பொதுப் பாடப்பிரிவு கற்றல் (இந்தக் கல்லூரியின் சரிபார்க்கப்பட்ட பாடத்திட்டம் அல்ல): ${reviewedCurriculumLine} நடப்பு அதிகாரப்பூர்வப் பாடத்திட்டத்தில் சரிபார்க்கவும்.`
              : `General branch learning (not verified as this college’s syllabus): ${reviewedCurriculumLine} Check the college’s current official syllabus.`))]
          : []),
        ...(isOutcome ? [ta
          ? "கல்லூரி ஆய்வகம்/வேலைவாய்ப்பு/இன்டர்ன்ஷிப் விவரங்கள் சரிபார்க்கப்படவில்லை. அதிகாரப்பூர்வ அறிக்கையில் ஒரே ஆண்டு/பாடப்பிரிவின் தகுதியானோர், வேலை பெற்றோர், சராசரி/நடுத்தர சம்பளத்தை ஒப்பிடுங்கள்; கல்லூரி முழு எண்ணிக்கை பாடப்பிரிவு முடிவல்ல."
          : "College-specific labs, internships and outcomes are unverified. Compare the official report by year and branch: eligible/placed counts and median/average pay. Institution totals are not branch results."] : []),
        ...(isCompare ? [ta
          ? "பாடத்திட்டம், செலவு, பயணம், நடைமுறை அனுபவத்தை இரண்டிலும் ஒப்பிடுங்கள்; இது தரவரிசை அல்ல."
          : "Compare syllabus, total cost, travel and practical access at both; this is not a ranking."] : []),
      ].join("\n\n");
  return { reply: boundedReply, evidenceCategories: [...new Set(categories)] };
}
