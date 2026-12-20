import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import { toNormalizedMentorText } from "./tamil-language-aliases.ts";
import { getCounsellingGuidance } from "../m5/counselling-guidance.ts";

export type CanonicalFaqId =
  | "UPWARD_MOVEMENT"
  | "SEVEN_POINT_FIVE_SCOPE"
  | "CSE_IT_AIDS_DIFFERENCE"
  | "FIRST_GRADUATE"
  | "AICTE_TFW_AND_PMSS"
  | "TFC_ONLINE_VERIFICATION"
  | "TFC_FEE_REPORTING"
  | "REQUIRED_DOCUMENTS"
  | "ROUND_TRANSITION"
  | "AUTONOMOUS_VS_AFFILIATED"
  | "INSTITUTION_TYPES";

export interface CanonicalFaqMatch {
  readonly id: CanonicalFaqId;
  readonly answer: string;
}

interface FaqRule {
  readonly id: CanonicalFaqId;
  readonly patterns: readonly RegExp[];
  readonly getAnswer: (lang: SupportedLanguage) => string;
}

const FAQ_RULES: readonly FaqRule[] = [
  {
    id: "UPWARD_MOVEMENT",
    patterns: [
      /\bupward\s+movement\b/i,
      /(மேல்நோக்கிய\s*நகர்வு|அப்வேர்ட்)/i,
      /\baccept\s*(?:and|&)?\s*upward\b/i,
    ],
    getAnswer: (lang) => {
      const sec = getCounsellingGuidance(lang).sections.find(
        (s) => s.title.includes("Upward") || s.title.includes("மேல்நோக்கிய")
      );
      if (lang === "ta") {
        const base =
          sec && sec.content.length > 0
            ? sec.content[0]
            : "Upward Movement என்பது நீங்கள் முதலில் பெற்ற இடத்தைத் தக்கவைத்துக்கொண்டு, விருப்பப் பட்டியலில் அதற்கு மேலே (#1 நோக்கி) உள்ள விருப்பங்கள் காலியானால் மேம்படுத்த முயலும் முறையாகும்.";
        return `${base} அதனால் உங்கள் உண்மையான விருப்ப வரிசைப்படி சிறந்த தேர்வுகளை மேலே வைப்பது முக்கியம்; கீழே உள்ள விருப்பங்களுக்கு Upward Movement செல்லாது. (அதிகாரப்பூர்வ விவரம்: tneaonline.org)`;
      }
      const base =
        sec && sec.content.length > 0
          ? sec.content[0]
          : "Upward Movement lets you accept your provisionally allotted seat while staying eligible for higher-ranked choices (closer to #1) in your list if vacancies arise.";
      return `${base} Because upward movement only moves toward Choice #1, always order choices by your genuine priority. (Official source: tneaonline.org)`;
    },
  },
  {
    id: "SEVEN_POINT_FIVE_SCOPE",
    patterns: [
      /(?:7\.5%|7\.5)\s*(?:திட்ட|ஒதுக்கீ|சலுகை|கட்டண|விடுதி|benefits?|scope|waiver|fee|hostel|reservation|quota)/i,
      /(?:சலுகைகள்|benefits?)\s*.*(?:7\.5|அரசுப் பள்ளி)/i,
      /(?:7\.5%|7\.5\s*percent)/i,
      /(அரசுப் பள்ளி ஒதுக்கீடு)/i,
    ],
    getAnswer: (lang) => {
      const sec = getCounsellingGuidance(lang).sections.find((s) => s.title.includes("7.5%"));
      if (sec && sec.content.length >= 2) {
        const feeNote =
          sec.content.length >= 3
            ? sec.content[2]
            : lang === "ta"
            ? "அரசாணை (G.O. Ms. No. 221)-ன் கீழ் உள்ள கட்டணச் சலுகைகள், தலைமை ஆசிரியர் மற்றும் CEO மேலொப்பமிட்ட சான்றிதழின் TNEA அதிகாரப்பூர்வ சரிபார்ப்பிற்குப் பிறகே பொருந்தும் (tneaonline.org)."
            : "Fee provisions under G.O. (Ms.) No. 221 apply subject to official TNEA verification of the Headmaster & CEO-countersigned bonafide certificate (tneaonline.org).";
        return `${sec.content[0]} ${sec.content[1]} ${feeNote}`;
      }
      return lang === "ta"
        ? "தமிழ்நாடு சட்டம் 14/2021 மற்றும் அரசாணை (G.O. Ms. No. 221)-ன் படி, தமிழ்நாடு அரசுப் பள்ளிகளில் 6 முதல் 12-ஆம் வகுப்பு வரை படித்த மாணவர்களுக்கு 7.5% முன்னுரிமை ஒதுக்கீட்டுடன் கல்விக் கட்டணம் (Tuition), விடுதி (Hostel) மற்றும் வளர்ச்சிக் கட்டணங்கள் அரசால் ஏற்கப்படுகின்றன; இது தலைமை ஆசிரியர் மற்றும் CEO மேலொப்பமிட்ட சான்றிதழின் TNEA அதிகாரப்பூர்வ சரிபார்ப்பிற்கு உட்பட்டது."
        : "Under Tamil Nadu Act No. 14 of 2021 and G.O. (Ms.) No. 221, students who studied Classes 6–12 in TN Government schools qualify for 7.5% horizontal reservation with tuition, hostel, and development fees covered by the Government, subject to official TNEA verification of the Headmaster & CEO-countersigned bonafide certificate.";
    },
  },
  {
    id: "CSE_IT_AIDS_DIFFERENCE",
    patterns: [
      /(?:cse|cs)\b.*(?:\bit\b|ai&?ds|aids|ai\s*and\s*ds)|(?:\bit\b).*(?:cse|cs|ai&?ds|aids)|(?:ai&?ds|aids).*(?:cse|cs|\bit\b)/i,
    ],
    getAnswer: (lang) =>
      lang === "ta"
        ? "CSE, IT மற்றும் AI&DS ஆகிய மூன்றுமே மென்பொருள் மற்றும் கணினித் துறை சார்ந்த பாடப்பிரிவுகள்: (1) CSE (Computer Science & Engineering): அடிப்படை கணினி அறிவியல், Algorithms, Operating Systems, Databases மற்றும் Software Engineering; (2) IT (Information Technology): மென்பொருள் உருவாக்கம், Networking, Web & Enterprise Systems; (3) AI&DS (Artificial Intelligence & Data Science): Data Science, Statistics, Machine Learning மற்றும் AI மாதிரிகள். CSBS போன்ற பிற கணினிப் பிரிவுகளுக்கு அந்தக் கல்லூரியின் பாடத்திட்டத்தையும் உங்கள் ஆர்வத்தையும் ஒப்பிட்டுத் தேர்வு செய்யுங்கள்."
        : "CSE, IT, and AI&DS all belong to the computing stream: (1) CSE focuses on core computer science, algorithms, operating systems, databases, and software engineering; (2) IT emphasizes software applications, enterprise systems, networking, and web technologies; (3) AI&DS centers on data science, statistics, machine learning, and AI pipelines. For specializations like CSBS, compare the official college syllabus and choose based on your interest.",
  },
  {
    id: "FIRST_GRADUATE",
    patterns: [
      /\bfirst\s+graduate\b/i,
      /(முதல்\s*பட்டதாரி)/i,
    ],
    getAnswer: (lang) =>
      lang === "ta"
        ? "முதல் பட்டதாரி (First Graduate — G.O. 85) சலுகை பெற, குடும்பத்தில் இதற்கு முன் யாரும் பட்டப்படிப்பு முடிக்கவில்லை என்பதற்கான டிஜிட்டல் கையொப்பமிட்ட e-Certificate (Headquarters Deputy Tahsildar வழங்கியது) மற்றும் கூட்டு உறுதிமொழி சமர்ப்பிக்க வேண்டும் (சகோதரர்/சகோதரி ஏற்கனவே பெற்றிருந்தால் பொருந்தாது). இது அரசு/உதவி பெறும்/சுயநிதி கல்லூரிகளில் கல்விக் கட்டணத்திற்கு மட்டுமே பொருந்தும் — விடுதி மற்றும் போக்குவரத்துக் கட்டணங்கள் தனி. விதிகளை tneaonline.org (2026 Brochure பக். 11–12)-ல் சரிபார்க்கவும்."
        : "Under the First Graduate Tuition Fee Concession (G.O. Ms. No. 85, TNEA 2026 Brochure p. 11), you must submit an official First Graduate Certificate (digitally signed e-Certificate from the HQ Deputy Tahsildar) plus a joint declaration confirming no prior graduate in the family (not eligible if a sibling already availed it). It covers tuition fee concession only across Govt/Aided/Self-Financing colleges — hostel and transport fees remain separate. Verify exact terms on tneaonline.org.",
  },
  {
    id: "AICTE_TFW_AND_PMSS",
    patterns: [
      /\b(?:aicte\s*tfw|tuition\s+fee\s+waiver|pmss|post\s*matric\s*scholarship)\b/i,
      /(போஸ்ட்\s*மெட்ரிக்|pmss|tfw\s*திட்டம்)/i,
    ],
    getAnswer: (lang) =>
      lang === "ta"
        ? "TNEA 2026 தகவல் கையேடு (பக். 11–12): (1) AICTE TFW திட்டம் சுயநிதி மற்றும் உதவி பெறும் கல்லூரிகளின் (SS) பிரிவுகளில் (அதிகபட்சம் 5% இடங்கள்) குடும்ப ஆண்டு வருமானம் ₹8 லட்சத்திற்குக் கீழ் உள்ள மாணவர்களுக்குக் கல்விக் கட்டணத்திற்கு மட்டும் பொருந்தும் (விடுதி/பிற கட்டணங்கள் தனி; சேர்ந்த பிறகு கல்லூரி/துறை மாற்ற அனுமதி இல்லை). (2) Post Matric Scholarship (PMSS) தகுதியுடைய SC/SCA/ST மற்றும் மதம் மாறிய கிறிஸ்தவ மாணவர்களுக்கு குடும்ப வருமானம் ₹2,50,000-க்குக் கீழ் உள்ளபோது பொருந்தும். அதிகாரப்பூர்வ விதிகளை tneaonline.org-ல் சரிபார்க்கவும்."
        : "Per the TNEA 2026 Brochure (pp. 11–12): (1) AICTE Tuition Fee Waiver (TFW) applies in Self-Financing colleges and (SS) Aided courses (up to 5% intake) for parental income < Rs. 8.0 lakhs and covers tuition fee only (other fees payable; no college/course change allowed). (2) Post Matric Scholarship (PMSS) supports eligible SC/SCA/ST and converted Christian students with parental income < Rs. 2,50,000. Verify exact eligibility on tneaonline.org.",
  },
  {
    id: "TFC_ONLINE_VERIFICATION",
    patterns: [
      /(?:tfc|facilitation\s*cent(?:re|er)|டிஎஃப்சி).*(?:online|ஆன்லைன்|நேரில|நேர்ல|போகணுமா|visit|in[- ]?person)/i,
      /(?:online|ஆன்லைன்|நேரில|நேர்ல).*(?:tfc|facilitation\s*cent(?:re|er)|டிஎஃப்சி)/i,
    ],
    getAnswer: (lang) =>
      lang === "ta"
        ? "TNEA விண்ணப்பப் பதிவு, சான்றிதழ் பதிவேற்றம், தரவரிசைப் பட்டியல் மற்றும் விருப்பப் பதிவு (Choice Filling & Locking) அனைத்தும் tneaonline.org வழியாக ஆன்லைனிலேயே நடைபெறும். நேரில் TFC (TNEA Facilitation Centre) மையத்திற்குச் செல்ல வேண்டியது குறிப்பிட்ட ஆவணச் சரிபார்ப்பு/உதவி தேவைப்படும்போது அல்லது 'Accept & Upward' இடத்தைத் தக்கவைக்க அசல் சான்றிதழ்களுடன் அறிக்கை செய்ய அறிவிக்கப்படும்போது மட்டுமே. உங்கள் TNEA போர்ட்டல் அறிவிப்பையும் அருகிலுள்ள TFC விவரங்களையும் tneaonline.org-ல் சரிபார்க்கவும்."
        : "TNEA registration, certificate upload, rank lists, choice filling, and choice locking all happen online through tneaonline.org. You need to visit a TFC (TNEA Facilitation Centre) in person only when specifically scheduled for verification/support or when reporting with original certificates for 'Accept & Upward'. Always check your portal login and nearest TFC notices on tneaonline.org.",
  },
  {
    id: "TFC_FEE_REPORTING",
    patterns: [
      /\b(?:tfc|accept\s*(?:and|&)?\s*upward|accept\s*(?:and|&)?\s*join)\b.*(?:fee|fees|pay|payment|exempt)/i,
      /\b(?:fee|fees|pay|payment|exempt)\b.*\b(?:tfc|accept\s*(?:and|&)?\s*upward|accept\s*(?:and|&)?\s*join)\b/i,
      /(?:tfc|டிஎஃப்சி).*(?:கட்டணம்|பணம்|செலுத்த)|(?:கட்டணம்|பணம்|செலுத்த).*(?:tfc|டிஎஃப்சி)/i,
    ],
    getAnswer: (lang) =>
      lang === "ta"
        ? "TNEA 2026 தகவல் கையேடு (பக். 14): 'Accept & Join' தேர்வு செய்தவர்கள் 5 நாட்களுக்குள் கல்லூரியில் சேர்ந்து கட்டணம் செலுத்த வேண்டும்; 'Accept & Upward' தேர்வு செய்தவர்கள் அருகிலுள்ள TFC-ல் உரிய கட்டணத்தைச் செலுத்தி அசல் சான்றிதழ்களைச் சமர்ப்பித்து இடத்தைத் தக்கவைக்க வேண்டும். 7.5% அரசுப் பள்ளி ஒதுக்கீடு மற்றும் முதல் பட்டதாரி / PMSS சான்றிதழ் பதிவேற்றியவர்களுக்கு உரிய கட்டண விலக்கு உண்டு (tneaonline.org)."
        : "Per the TNEA 2026 Brochure (p. 14): 'Accept & Join' candidates report to the college within 5 days with applicable fees; 'Accept & Upward' candidates pay applicable tuition fees and submit original certificates at the nearest TFC to hold the seat. Candidates allotted under the 7.5% quota or who uploaded valid First Graduate / PMSS certificates are exempted from paying applicable fees at reporting (tneaonline.org).",
  },
  {
    id: "REQUIRED_DOCUMENTS",
    patterns: [
      /\b(?:required\s+documents?|documents?\s+(?:needed|required|checklist)|certificate\s+verification|original\s+certificates?|tfc\s*(?:centres?|centers?))\b/i,
      /(தேவையான\s*(?:ஆவணங்கள்|சான்றிதழ்கள்)|ஆவணச்\s*சரிபார்ப்பு|சான்றிதழ்கள்\s*என்ன|அசல்\s*சான்றிதழ்)/i,
    ],
    getAnswer: (lang) =>
      lang === "ta"
        ? "TNEA கலந்தாய்வு மற்றும் ஆவணச் சரிபார்ப்புக்குப் பொதுவாகத் தேவைப்படும் ஆவணங்கள்: (1) 10-ஆம் வகுப்பு மற்றும் 12-ஆம் வகுப்பு மதிப்பெண் பட்டியல்கள், (2) மாற்றுச் சான்றிதழ் (TC), (3) சாதிச் சான்றிதழ் (பொருந்தினால்), (4) இருப்பிடச் சான்றிதழ் (Nativity — பொருந்தினால்), (5) 7.5% அரசுப் பள்ளி சான்றிதழ் / முதல் பட்டதாரி சான்றிதழ் (பொருந்தினால்), (6) TNEA விண்ணப்பம் மற்றும் ஒதுக்கீட்டு ஆணை. Accept & Upward அல்லது நேரில் சரிபார்ப்பு தேவைப்படும்போது, தமிழக அரசு அமைத்துள்ள TFC (TNEA Facilitation Centre) மையங்களில் அசல் சான்றிதழ்களைச் சமர்ப்பித்துச் சரிபார்க்கலாம்; அருகிலுள்ள TFC மையத்தையும் இறுதிப் பட்டியலையும் tneaonline.org-ல் சரிபார்க்கவும்."
        : "Common documents required for TNEA counselling and verification include: (1) Class 10 & Class 12 mark sheets, (2) Transfer Certificate (TC), (3) Community Certificate (if applicable), (4) Nativity Certificate (if applicable), (5) 7.5% Govt School bonafide / First Graduate Certificate (if applicable), and (6) TNEA application & allotment order. When in-person verification or Accept & Upward reporting is required, original certificates are verified at designated TFC (TNEA Facilitation Centre) centres; check your nearest TFC and official checklist on tneaonline.org.",
  },
  {
    id: "ROUND_TRANSITION",
    patterns: [
      /(?:round\s*1|ரவுண்ட்\s*1|முதல்\s*சுற்று).*(?:round\s*2|ரவுண்ட்\s*2|இரண்டாம்\s*சுற்று|அடுத்த\s*சுற்று)/i,
      /(?:round\s*2|ரவுண்ட்\s*2|இரண்டாம்\s*சுற்று).*(?:மாற|shift|move|change|switch|participate|join)/i,
    ],
    getAnswer: (lang) =>
      lang === "ta"
        ? "Round 1-ல் தற்காலிக இடம் ஒதுக்கப்பட்டால், அதே சுற்றில் 'Accept & Join' (கல்லூரியில் சேர), 'Accept & Upward' (அந்த சுற்றின் மேல் விருப்பத்திற்கு நகர), அல்லது அதிகாரப்பூர்வ விதிகளின் கீழ் 'Decline & Move to Next Round' போன்ற உரிய விருப்பத்தைத் தேர்வு செய்ய வேண்டும் — ஒரு சுற்றில் இடத்தை உறுதி செய்து சேர்ந்த பிறகு அடுத்த சுற்றிற்குச் செல்ல முடியாது. நடப்பு ஆண்டு Round 1 → Round 2 விதிகள் மற்றும் காலக்கெடுவை tneaonline.org தகவல் கையேட்டில் உறுதிப்படுத்தவும்."
        : "When provisionally allotted a seat in Round 1, you must choose an official confirmation option within the portal deadline (such as 'Accept & Join', 'Accept & Upward' within that round, or 'Decline & Move to Next Round' as permitted under current rules) — once you accept and join a seat, you cannot move to Round 2. Verify exact Round 1 to Round 2 eligibility rules and deadlines in the current brochure on tneaonline.org.",
  },
  {
    id: "AUTONOMOUS_VS_AFFILIATED",
    patterns: [
      /(?:autonomous|தன்னாட்சி).*(?:affiliated|anna\s*university|இணைப்பு|syllabus|exam|பாடத்திட்ட|தேர்வு)/i,
      /(?:affiliated|anna\s*university\s*affiliated|இணைப்பு).*(?:autonomous|தன்னாட்சி)/i,
    ],
    getAnswer: (lang) =>
      lang === "ta"
        ? "தன்னாட்சி (Autonomous) கல்லூரிகளுக்கும் அண்ணா பல்கலைக்கழக இணைப்புப் பெற்ற (Affiliated) கல்லூரிகளுக்கும் பட்டம் (Degree) அண்ணா பல்கலைக்கழகத்தால் வழங்கப்பட்டாலும் முக்கிய வேறுபாடுகள் உள்ளன: (1) பாடத்திட்டம் (Syllabus): இணைப்புக் கல்லூரிகள் அண்ணா பல்கலைக்கழகத்தின் பொதுவான பாடத்திட்டத்தைப் பின்பற்றும்; தன்னாட்சி கல்லூரிகள் தொழில்துறை தேவைக்கேற்ப பாடத்திட்டத்தை மாற்றியமைக்கும் உரிமை கொண்டவை; (2) தேர்வு (Exams): இணைப்புக் கல்லூரிகளில் பல்கலைக்கழகப் பொது செமஸ்டர் தேர்வுகள் நடைபெறும்; தன்னாட்சி கல்லூரிகள் கல்லூரி அளவில் வினாத்தாள் மற்றும் மதிப்பீட்டு முறைகளை நடத்தும். குறிப்பிட்ட கல்லூரியின் நடப்பு பாடத்திட்டத்தை அதன் அதிகாரப்பூர்வ இணையதளத்தில் சரிபார்க்கவும்."
        : "Both Autonomous and Affiliated colleges award Anna University degrees, but differ in curriculum and assessment: (1) Syllabus: Affiliated colleges follow Anna University's uniform syllabus, whereas Autonomous colleges frame and update their own syllabus within university/UGC norms; (2) Exams: Affiliated colleges take centralized Anna University semester exams, whereas Autonomous colleges set internal question papers and conduct exams locally. Check each college's official syllabus document before deciding.",
  },
  {
    id: "INSTITUTION_TYPES",
    patterns: [
      /(?:govt\.?\s*aided|aided|self[\s-]*financing|sfc|university\s*campus|autonomous\s*private)\b.*(?:difference|diff|வேறுபாடு|வித்தியாசம்)/i,
      /(?:உதவி\s*பெறும்|சுயநிதி|அரசு.*(?:உதவி|சுயநிதி|பல்கலை|தன்னாட்சி)).*(?:வேறுபாடு|வித்தியாசம்|difference|\bvs\b|versus)/i,
    ],
    getAnswer: (lang) =>
      lang === "ta"
        ? "TNEA-வில் கல்லூரி வகைகள்: (1) அரசு / பல்கலைக்கழக வளாகக் கல்லூரிகள் (Government / Anna Univ & Constituent): அரசால் அல்லது பல்கலைக்கழகத்தால் நேரடியாக நடத்தப்படுபவை; (2) அரசு உதவி பெறும் கல்லூரிகள் (Govt Aided): அரசு நிதியுதவியுடன் Aided பிரிவுகளையும், சில கல்லூரிகளில் Self-Financing (SS) பிரிவுகளையும் கொண்டவை; (3) சுயநிதி கல்லூரிகள் (Self-Financing / Autonomous Private): தனியார் அறக்கட்டளைகளால் நடத்தப்படுபவை — இதில் தன்னாட்சி (Autonomous) என்பது பாடத்திட்ட/தேர்வு சுயாட்சியைக் குறிக்கும், கல்லூரி வகையை அல்ல. ஒவ்வொரு கல்லூரி மற்றும் பிரிவின் சரியான கட்டணத்தை DOTE / tneaonline.org மற்றும் கல்லூரி இணையதளத்தில் சரிபார்க்கவும்."
        : "TNEA institution categories: (1) Government & University/Constituent campuses are directly run by the State Government or Anna/Annamalai University; (2) Government-Aided colleges receive state aid for Aided programmes and may also run Self-Financing (SS) streams; (3) Self-Financing (Private) colleges are trust-managed — 'Autonomous' is an academic/exam status granted to eligible colleges, not a separate TNEA ownership type. Verify exact fees per stream on DOTE / tneaonline.org and each college's official site.",
  },
];

const CONCESSION_IDS = new Set<CanonicalFaqId>([
  "SEVEN_POINT_FIVE_SCOPE",
  "FIRST_GRADUATE",
  "AICTE_TFW_AND_PMSS",
]);

export function matchCanonicalFaq(question: string, lang: SupportedLanguage): CanonicalFaqMatch | null {
  const normalized = toNormalizedMentorText(question).trim();
  if (!normalized) return null;
  const isCodingAnxietyOnly =
    /(?:coding.*(?:தெரியாது|பயம்|சமாளிக்க|manage)|(?:no|zero|don't\s+know|new\s+to)\s+coding|நிரலாக்கம்\s*தெரியாது)/i.test(normalized) &&
    !/\b(?:difference|differ|compare|comparison|scope|same|vs|versus)\b|ஒரே\s*படிப்பா|வித்தியாசம்|வேறுபாடு|அதிக\s*scope/i.test(normalized);
  const matched = FAQ_RULES.filter((rule) => {
    if (
      rule.id === "CSE_IT_AIDS_DIFFERENCE" &&
      (isCodingAnxietyOnly ||
        !/\b(?:difference|differ|compare|comparison|better|scope|same|vs|versus)\b|ஒரே\s*படிப்பா|வித்தியாசம்|வேறுபாடு|அதிக\s*scope|எது\s*(?:சிறந்தது|நல்லது)/i.test(normalized))
    ) {
      return false;
    }
    if (
      rule.id === "UPWARD_MOVEMENT" &&
      !/\bupward\s+movement\b|மேல்நோக்கிய|அப்வேர்ட்/i.test(normalized) &&
      /\b(?:fee|fees|pay|payment|tfc)\b|கட்டணம்|டிஎஃப்சி/i.test(normalized)
    ) {
      return false;
    }
    return rule.patterns.some((re) => re.test(normalized));
  });
  if (matched.length === 0) return null;
  const concessionMatches = matched.filter((r) => CONCESSION_IDS.has(r.id));
  if (concessionMatches.length >= 2) {
    return {
      id: concessionMatches[0].id,
      answer: concessionMatches.map((r) => r.getAnswer(lang)).join("\n\n"),
    };
  }
  return { id: matched[0].id, answer: matched[0].getAnswer(lang) };
}
