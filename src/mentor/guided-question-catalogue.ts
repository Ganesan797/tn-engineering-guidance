import type { SupportedLanguage } from "../m5/bilingual-copy.ts";

export type QuestionCategoryId =
  | "beginner_awareness"
  | "branch_selection"
  | "career_opportunities"
  | "college_discovery"
  | "college_comparison"
  | "fees_scholarships"
  | "eligibility_reservation"
  | "counselling_decisions";

export type RequiredContextInput = "district" | "programme" | "colleges";
export type QuestionPathway = "tnea" | "tn_awareness" | "both";
export type QuestionReviewStatus = "active" | "review" | "archived";

export interface GuidedQuestionItem {
  readonly id: string;
  readonly ta: string;
  readonly en: string;
  readonly category: QuestionCategoryId;
  readonly intent: string;
  readonly requiredInputs: readonly RequiredContextInput[];
  readonly optionalInputs?: readonly ("programme" | "district")[];
  readonly relatedIds: readonly string[];
  readonly pathway: QuestionPathway;
  readonly status: QuestionReviewStatus;
  readonly isStarter?: boolean;
  readonly starterOrder?: 1 | 2 | 3 | 4;
  readonly templateTa?: string;
  readonly templateEn?: string;
}

export interface QuestionCategoryMeta {
  readonly id: QuestionCategoryId;
  readonly ta: string;
  readonly en: string;
}

/**
 * Eight approved guided question categories covering the complete student journey.
 * Contains ZERO fixed answers, ZERO personal/sensitive values, and ZERO frozen benchmark items.
 */
export const QUESTION_CATEGORIES: readonly QuestionCategoryMeta[] = [
  { id: "beginner_awareness", ta: "தொடக்க அறிமுகம்", en: "Beginner awareness" },
  { id: "branch_selection", ta: "பிரிவுத் தேர்வு மற்றும் ஆர்வம்", en: "Branch selection & interests" },
  { id: "career_opportunities", ta: "வேலை வாய்ப்புகள்", en: "Career opportunities" },
  { id: "college_discovery", ta: "கல்லூரித் தேடல்", en: "College discovery" },
  { id: "college_comparison", ta: "கல்லூரி ஒப்பீடு", en: "College comparison" },
  { id: "fees_scholarships", ta: "கட்டணம் மற்றும் உதவித்தொகை", en: "Fees & scholarships" },
  { id: "eligibility_reservation", ta: "தகுதி மற்றும் இடஒதுக்கீடு", en: "Eligibility & reservation" },
  { id: "counselling_decisions", ta: "கலந்தாய்வு மற்றும் முடிவுகள்", en: "Counselling & decisions" },
];

export const GUIDED_QUESTION_CATALOGUE: readonly GuidedQuestionItem[] = [
  // 1. Beginner awareness (6)
  {
    id: "GQ-BA-01",
    ta: "Engineering என்றால் என்ன?",
    en: "What is Engineering?",
    category: "beginner_awareness",
    intent: "engineering_intro",
    requiredInputs: [],
    relatedIds: ["GQ-BA-02", "GQ-BS-01", "GQ-CO-01"],
    pathway: "tnea",
    status: "active",
    isStarter: true,
    starterOrder: 1,
  },
  {
    id: "GQ-BA-02",
    ta: "TNEA கலந்தாய்வு எப்படி நடைபெறுகிறது?",
    en: "How does TNEA counselling work?",
    category: "beginner_awareness",
    intent: "tnea_overview",
    requiredInputs: [],
    relatedIds: ["GQ-BA-03", "GQ-CD-01", "GQ-CD-02"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-BA-03",
    ta: "கட்-ஆஃப் மதிப்பெண் எப்படி கணக்கிடப்படுகிறது?",
    en: "How is the TNEA cutoff mark calculated?",
    category: "beginner_awareness",
    intent: "cutoff_formula",
    requiredInputs: [],
    relatedIds: ["GQ-BA-04", "GQ-CD-01", "GQ-EL-01"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-BA-04",
    ta: "பொதுத் தரவரிசைக்கும் சமூகத் தரவரிசைக்கும் என்ன வித்தியாசம்?",
    en: "What is the difference between General Rank and Community Rank?",
    category: "beginner_awareness",
    intent: "rank_difference",
    requiredInputs: [],
    relatedIds: ["GQ-BA-03", "GQ-CD-01", "GQ-EL-04"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-BA-05",
    ta: "அரசு, அரசு உதவி பெறும் மற்றும் சுயநிதி கல்லூரிகளுக்கு என்ன வித்தியாசம்?",
    en: "What is the difference between Government, Aided and Private colleges?",
    category: "beginner_awareness",
    intent: "college_types",
    requiredInputs: [],
    relatedIds: ["GQ-FS-02", "GQ-COL-02", "GQ-BA-06"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-BA-06",
    ta: "தன்னாட்சி (Autonomous) மற்றும் இணைப்புக் கல்லூரிக்கு என்ன வித்தியாசம்?",
    en: "What is the difference between Autonomous and Affiliated colleges?",
    category: "beginner_awareness",
    intent: "autonomy_meaning",
    requiredInputs: [],
    relatedIds: ["GQ-BA-05", "GQ-CMP-03", "GQ-BS-02"],
    pathway: "tnea",
    status: "active",
  },

  // 2. Branch selection & interests (6)
  {
    id: "GQ-BS-01",
    ta: "பொருட்களை உருவாக்கப் பிடிக்கும். என்ன படிக்கலாம்?",
    en: "I like building things. What can I study?",
    category: "branch_selection",
    intent: "interest_hands_on",
    requiredInputs: [],
    relatedIds: ["GQ-BS-02", "GQ-BS-03", "GQ-CO-02"],
    pathway: "tnea",
    status: "active",
    isStarter: true,
    starterOrder: 2,
  },
  {
    id: "GQ-BS-02",
    ta: "இந்தப் பிரிவில் என்ன பாடங்கள் இருக்கும்?",
    en: "What subjects will I study in this branch?",
    category: "branch_selection",
    intent: "branch_subjects",
    requiredInputs: [],
    relatedIds: ["GQ-CO-01", "GQ-COL-03", "GQ-BS-04"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-BS-03",
    ta: "கணிப்பொறி கோடிங் பிடிக்காவிட்டால் என்ன பிரிவுகள் உள்ளன?",
    en: "What engineering branches suit students who prefer non-coding work?",
    category: "branch_selection",
    intent: "non_coding_branches",
    requiredInputs: [],
    relatedIds: ["GQ-BS-01", "GQ-CO-02", "GQ-BS-05"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-BS-04",
    ta: "CSE, IT மற்றும் AI & Data Science இடையே என்ன வித்தியாசம்?",
    en: "What is the difference between CSE, IT and AI & Data Science?",
    category: "branch_selection",
    intent: "computing_branch_compare",
    requiredInputs: [],
    relatedIds: ["GQ-CO-03", "GQ-COL-03", "GQ-BS-05"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-BS-05",
    ta: "ECE மற்றும் EEE இடையே என்ன வித்தியாசம்?",
    en: "What is the difference between ECE and EEE?",
    category: "branch_selection",
    intent: "ece_vs_eee",
    requiredInputs: [],
    relatedIds: ["GQ-CO-02", "GQ-COL-03", "GQ-BS-02"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-BS-06",
    ta: "ஆர்வத்திற்கும் குடும்ப எதிர்பார்ப்பிற்கும் இடையே பிரிவை எப்படி தேர்ந்தெடுப்பது?",
    en: "How should I balance my interest and family expectations when choosing a branch?",
    category: "branch_selection",
    intent: "family_vs_interest",
    requiredInputs: [],
    relatedIds: ["GQ-CD-03", "GQ-CO-01", "GQ-BS-02"],
    pathway: "both",
    status: "active",
  },

  // 3. Career opportunities (6)
  {
    id: "GQ-CO-01",
    ta: "இந்தப் பிரிவுக்கு என்ன வேலை வாய்ப்புகள் உள்ளன?",
    en: "What career opportunities are available for this branch?",
    category: "career_opportunities",
    intent: "branch_careers",
    requiredInputs: [],
    relatedIds: ["GQ-BS-02", "GQ-COL-03", "GQ-CO-05"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-CO-02",
    ta: "Mechanical, Civil, EEE போன்ற core பிரிவுகளில் என்ன வேலைகள் கிடைக்கும்?",
    en: "What careers are available in core branches like Mechanical, Civil and EEE?",
    category: "career_opportunities",
    intent: "core_careers",
    requiredInputs: [],
    relatedIds: ["GQ-BS-03", "GQ-CO-05", "GQ-COL-03"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-CO-03",
    ta: "Computer Science மற்றும் IT படித்தால் என்ன துறைகளில் வேலை செய்யலாம்?",
    en: "What industries hire Computer Science and IT graduates?",
    category: "career_opportunities",
    intent: "computing_careers",
    requiredInputs: [],
    relatedIds: ["GQ-BS-04", "GQ-CO-05", "GQ-CO-06"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-CO-04",
    ta: "Biomedical, Biotechnology, Chemical போன்ற பிரிவுகளின் வேலை வாய்ப்புகள் என்ன?",
    en: "What career paths exist for Biomedical, Biotechnology and Chemical Engineering?",
    category: "career_opportunities",
    intent: "allied_eng_careers",
    requiredInputs: [],
    relatedIds: ["GQ-BS-02", "GQ-COL-03", "GQ-CO-05"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-CO-05",
    ta: "Engineering முடித்த பிறகு என்ன உயர்கல்வி வாய்ப்புகள் உள்ளன?",
    en: "What higher-study options are available after Engineering?",
    category: "career_opportunities",
    intent: "higher_studies",
    requiredInputs: [],
    relatedIds: ["GQ-CO-01", "GQ-CO-06", "GQ-BS-02"],
    pathway: "both",
    status: "active",
  },
  {
    id: "GQ-CO-06",
    ta: "கல்லூரியில் படிக்கும் போதே வேலைவாய்ப்புக்குத் தயாராக என்ன செய்ய வேண்டும்?",
    en: "How can students prepare for careers and internships during college?",
    category: "career_opportunities",
    intent: "career_readiness",
    requiredInputs: [],
    relatedIds: ["GQ-CO-01", "GQ-CO-05", "GQ-CMP-03"],
    pathway: "both",
    status: "active",
  },

  // 4. College discovery (6)
  {
    id: "GQ-COL-01",
    ta: "என் மாவட்டத்தில் எந்தக் கல்லூரிகள் உள்ளன?",
    en: "Which colleges are in my district?",
    category: "college_discovery",
    intent: "district_colleges",
    requiredInputs: ["district"],
    optionalInputs: ["programme"],
    relatedIds: ["GQ-COL-02", "GQ-CMP-02", "GQ-COL-04"],
    pathway: "tnea",
    status: "active",
    isStarter: true,
    starterOrder: 3,
    templateTa: "{district} மாவட்டத்தில் {programme} படிப்பு வழங்கும் கல்லூரிகள் என்னென்ன?",
    templateEn: "Which colleges in {district} district offer {programme}?",
  },
  {
    id: "GQ-COL-02",
    ta: "அரசு மற்றும் அரசு உதவி பெறும் கல்லூரிகளை மட்டும் காட்டுங்க.",
    en: "Show government and aided colleges only.",
    category: "college_discovery",
    intent: "filter_govt_aided",
    requiredInputs: [],
    relatedIds: ["GQ-CMP-02", "GQ-COL-04", "GQ-FS-02"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-COL-03",
    ta: "இந்தப் பிரிவை வழங்கும் கல்லூரிகள் எவை?",
    en: "Which colleges offer this programme?",
    category: "college_discovery",
    intent: "programme_colleges",
    requiredInputs: [],
    relatedIds: ["GQ-COL-02", "GQ-BS-02", "GQ-CO-01"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-COL-04",
    ta: "முந்தைய ஆண்டு ஒதுக்கீட்டுப் பதிவுகளைக் காட்டுங்கள்.",
    en: "Show historical admission records.",
    category: "college_discovery",
    intent: "historical_records",
    requiredInputs: [],
    relatedIds: ["GQ-COL-02", "GQ-CMP-02", "GQ-BA-03"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-COL-05",
    ta: "ஒரு குறிப்பிட்ட மாவட்டத்தில் அரசுப் பொறியியல் கல்லூரிகள் என்னென்ன?",
    en: "Which government engineering colleges are in a specific district?",
    category: "college_discovery",
    intent: "district_govt_colleges",
    requiredInputs: ["district"],
    optionalInputs: ["programme"],
    relatedIds: ["GQ-COL-01", "GQ-FS-02", "GQ-CMP-02"],
    pathway: "tnea",
    status: "active",
    templateTa: "{district} மாவட்டத்தில் {programme} வழங்கும் அரசுப் பொறியியல் கல்லூரிகள் என்னென்ன?",
    templateEn: "Which government engineering colleges in {district} district offer {programme}?",
  },
  {
    id: "GQ-COL-06",
    ta: "Food Technology, Leather அல்லது Textile போன்ற சிறப்புப் பிரிவுகளை வழங்கும் கல்லூரிகள் எவை?",
    en: "Which colleges offer specialized branches like Food, Leather or Textile Technology?",
    category: "college_discovery",
    intent: "niche_programme_colleges",
    requiredInputs: [],
    relatedIds: ["GQ-BS-02", "GQ-CO-04", "GQ-COL-04"],
    pathway: "tnea",
    status: "active",
  },

  // 5. College comparison (6)
  {
    id: "GQ-CMP-01",
    ta: "இரண்டு கல்லூரிகளை எப்படி ஒப்பிடுவது?",
    en: "How should I compare two colleges?",
    category: "college_comparison",
    intent: "compare_method",
    requiredInputs: ["colleges"],
    relatedIds: ["GQ-CMP-02", "GQ-CMP-03", "GQ-CD-03"],
    pathway: "tnea",
    status: "active",
    templateTa: "{colleges} ஆகிய கல்லூரிகளை ஒப்பிடுங்கள்.",
    templateEn: "Compare {colleges} using verified facts.",
  },
  {
    id: "GQ-CMP-02",
    ta: "கட்டணம் மற்றும் விடுதி வசதிகளை ஒப்பிட உதவுங்கள்.",
    en: "Compare fees and hostel facilities.",
    category: "college_comparison",
    intent: "compare_fees_hostel",
    requiredInputs: [],
    relatedIds: ["GQ-FS-01", "GQ-FS-03", "GQ-COL-04"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-CMP-03",
    ta: "கல்லூரியில் NAAC, NBA மற்றும் NIRF விவரங்களை எப்படி சரிபார்ப்பது?",
    en: "How do I verify NAAC, NBA and NIRF information for a college?",
    category: "college_comparison",
    intent: "verify_accreditation",
    requiredInputs: [],
    relatedIds: ["GQ-BA-06", "GQ-CMP-01", "GQ-COL-04"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-CMP-04",
    ta: "இந்தக் கல்லூரிகளின் முந்தைய ஒதுக்கீட்டுப் பதிவுகளைக் காட்டுங்கள்.",
    en: "Show historical allotment records for these colleges.",
    category: "college_comparison",
    intent: "compare_history",
    requiredInputs: [],
    relatedIds: ["GQ-CMP-02", "GQ-CD-01", "GQ-COL-02"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-CMP-05",
    ta: "தொலைவு விடுதிக் கல்லூரி மற்றும் அருகிலுள்ள நாள் மாணவர் கல்லூரியில் எதைக் கவனிக்க வேண்டும்?",
    en: "How do I decide between a distant hostel college and a closer day-scholar college?",
    category: "college_comparison",
    intent: "hostel_vs_day_scholar",
    requiredInputs: [],
    relatedIds: ["GQ-FS-03", "GQ-CMP-02", "GQ-CD-03"],
    pathway: "both",
    status: "active",
  },
  {
    id: "GQ-CMP-06",
    ta: "ஒரு கல்லூரியில் ஆய்வகம் மற்றும் செய்முறை வசதிகளை நேரில் எப்படி சரிபார்ப்பது?",
    en: "What lab and practical-learning questions should I check before choosing a college?",
    category: "college_comparison",
    intent: "check_lab_facilities",
    requiredInputs: [],
    relatedIds: ["GQ-BS-02", "GQ-CMP-03", "GQ-CO-06"],
    pathway: "tnea",
    status: "active",
  },

  // 6. Fees & scholarships (6)
  {
    id: "GQ-FS-01",
    ta: "படிப்புச் செலவுக்கு என்ன உதவிகள் கிடைக்கும்?",
    en: "What support is available for study expenses?",
    category: "fees_scholarships",
    intent: "financial_support_overview",
    requiredInputs: [],
    relatedIds: ["GQ-FS-02", "GQ-FS-04", "GQ-FS-05"],
    pathway: "both",
    status: "active",
    isStarter: true,
    starterOrder: 4,
  },
  {
    id: "GQ-FS-02",
    ta: "அரசு, அரசு உதவி பெறும் மற்றும் சுயநிதி கல்லூரி கட்டணங்களில் என்ன வேறுபாடு?",
    en: "How do fees differ between Government, Aided and Private colleges?",
    category: "fees_scholarships",
    intent: "fee_comparison_types",
    requiredInputs: [],
    relatedIds: ["GQ-FS-01", "GQ-FS-03", "GQ-BA-05"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-FS-03",
    ta: "நிதி உதவி மற்றும் சலுகைகளில் விடுதி மற்றும் உணவுச் செலவு அடங்குமா?",
    en: "Does financial assistance cover hostel and mess expenses?",
    category: "fees_scholarships",
    intent: "hostel_mess_coverage",
    requiredInputs: [],
    relatedIds: ["GQ-FS-01", "GQ-FS-04", "GQ-CMP-05"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-FS-04",
    ta: "என்னென்ன உதவித்தொகைகளை நான் ஆராயலாம்?",
    en: "What scholarships can I explore?",
    category: "fees_scholarships",
    intent: "scholarship_options",
    requiredInputs: [],
    relatedIds: ["GQ-FS-05", "GQ-FS-03", "GQ-FS-06"],
    pathway: "both",
    status: "active",
  },
  {
    id: "GQ-FS-05",
    ta: "உதவித்தொகை மற்றும் கட்டணச் சலுகைகளுக்கு என்ன ஆவணங்கள் தேவை?",
    en: "What documents are required for scholarships and fee concessions?",
    category: "fees_scholarships",
    intent: "scholarship_documents",
    requiredInputs: [],
    relatedIds: ["GQ-FS-04", "GQ-CD-02", "GQ-FS-03"],
    pathway: "both",
    status: "active",
  },
  {
    id: "GQ-FS-06",
    ta: "முதல் தலைமுறை பட்டதாரி சலுகையைப் பெறுவதற்கான நடைமுறை என்ன?",
    en: "How does the First Graduate tuition fee concession work?",
    category: "fees_scholarships",
    intent: "first_graduate_concession",
    requiredInputs: [],
    relatedIds: ["GQ-FS-05", "GQ-FS-03", "GQ-FS-04"],
    pathway: "tnea",
    status: "active",
  },

  // 7. Eligibility & reservation (6)
  {
    id: "GQ-EL-01",
    ta: "TNEA மூலம் B.E./B.Tech சேர 12-ஆம் வகுப்பில் என்ன பாடங்கள் தேவை?",
    en: "What Class 12 subjects are required for regular TNEA B.E./B.Tech admission?",
    category: "eligibility_reservation",
    intent: "tnea_subject_eligibility",
    requiredInputs: [],
    relatedIds: ["GQ-EL-02", "GQ-EL-03", "GQ-EL-05"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-EL-02",
    ta: "7.5% அரசுப் பள்ளி முன்னுரிமை ஒதுக்கீடு விதிகள் என்ன?",
    en: "What are the eligibility rules for the 7.5% government school reservation?",
    category: "eligibility_reservation",
    intent: "seven_point_five_rules",
    requiredInputs: [],
    relatedIds: ["GQ-FS-03", "GQ-FS-05", "GQ-EL-04"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-EL-03",
    ta: "டிப்ளமோ முடித்த மாணவர்கள் நேரடி இரண்டாம் ஆண்டு (Lateral Entry) சேர வழி என்ன?",
    en: "How does Diploma Lateral Entry differ from regular first-year TNEA?",
    category: "eligibility_reservation",
    intent: "lateral_entry_scope",
    requiredInputs: [],
    relatedIds: ["GQ-EL-01", "GQ-CD-02", "GQ-BA-02"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-EL-04",
    ta: "சாதிச் சான்றிதழ் மற்றும் இருப்பிடச் சான்றிதழ் (Nativity) எப்போது தேவை?",
    en: "When are community and nativity certificates needed for counselling?",
    category: "eligibility_reservation",
    intent: "certificate_rules",
    requiredInputs: [],
    relatedIds: ["GQ-CD-02", "GQ-FS-05", "GQ-BA-04"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-EL-05",
    ta: "கணிதம் இல்லாமல் Biology படித்தவர்களுக்கு என்ன உயர்கல்வி வழிகள் உள்ளன?",
    en: "What higher-education pathways are available for Biology students without Maths?",
    category: "eligibility_reservation",
    intent: "bio_no_math_pathways",
    requiredInputs: [],
    relatedIds: ["GQ-EL-06", "GQ-FS-04", "GQ-CD-06"],
    pathway: "tn_awareness",
    status: "active",
  },
  {
    id: "GQ-EL-06",
    ta: "Allied Health, Agriculture மற்றும் B.Sc. படிப்புகளை ஒப்பிட்டு அதிகாரப்பூர்வத் தளங்களைக் காட்டுங்கள்.",
    en: "Compare Allied Health, Agriculture and B.Sc. options with official portals.",
    category: "eligibility_reservation",
    intent: "tn_awareness_compare",
    requiredInputs: [],
    relatedIds: ["GQ-EL-05", "GQ-FS-04", "GQ-CD-06"],
    pathway: "tn_awareness",
    status: "active",
  },

  // 8. Counselling & decisions (6)
  {
    id: "GQ-CD-01",
    ta: "TNEA கலந்தாய்வில் choice filling எப்படி வரிசைப்படுத்த வேண்டும்?",
    en: "How should I plan my TNEA choice-filling order?",
    category: "counselling_decisions",
    intent: "choice_filling_guide",
    requiredInputs: [],
    relatedIds: ["GQ-CD-03", "GQ-CD-04", "GQ-CD-02"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-CD-02",
    ta: "சான்றிதழ் சரிபார்ப்புக்கும் TFC மையத்திற்கும் என்ன ஆவணங்கள் எடுத்துச் செல்ல வேண்டும்?",
    en: "What documents are required for TNEA certificate verification and TFC visit?",
    category: "counselling_decisions",
    intent: "tfc_verification_docs",
    requiredInputs: [],
    relatedIds: ["GQ-EL-04", "GQ-FS-05", "GQ-CD-04"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-CD-03",
    ta: "விருப்பமான பிரிவுக்கும் கல்லூரிப் பெயருக்கும் இடையே எப்படி முடிவு எடுப்பது?",
    en: "How should I weigh my preferred branch versus college name during choice filling?",
    category: "counselling_decisions",
    intent: "branch_vs_college",
    requiredInputs: [],
    relatedIds: ["GQ-CD-01", "GQ-BS-06", "GQ-CMP-05"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-CD-04",
    ta: "Accept & Join மற்றும் Accept & Upward இரண்டிற்கும் என்ன வித்தியாசம்?",
    en: "What is the difference between Accept & Join and Accept & Upward?",
    category: "counselling_decisions",
    intent: "upward_movement",
    requiredInputs: [],
    relatedIds: ["GQ-CD-05", "GQ-CD-01", "GQ-CD-02"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-CD-05",
    ta: "ஒதுக்கீட்டு ஆணை வந்த பிறகு கல்லூரியில் சேரும்போது கவனிக்க வேண்டியவை என்ன?",
    en: "What steps should I follow after receiving my provisional allotment order?",
    category: "counselling_decisions",
    intent: "post_allotment_steps",
    requiredInputs: [],
    relatedIds: ["GQ-CD-04", "GQ-CD-02", "GQ-FS-05"],
    pathway: "tnea",
    status: "active",
  },
  {
    id: "GQ-CD-06",
    ta: "அதிகாரப்பூர்வ தமிழ்நாடு சேர்க்கை இணையதளங்களைப் பயன்படுத்தி விண்ணப்பிப்பது எப்படி?",
    en: "How do I plan applications step by step using verified official Tamil Nadu portals?",
    category: "counselling_decisions",
    intent: "official_portal_plan",
    requiredInputs: [],
    relatedIds: ["GQ-EL-05", "GQ-EL-06", "GQ-FS-04"],
    pathway: "tn_awareness",
    status: "active",
  },
];

const BY_ID = new Map(GUIDED_QUESTION_CATALOGUE.map((q) => [q.id, q]));

export function getQuestionById(id: string): GuidedQuestionItem | undefined {
  return BY_ID.get(id);
}

export function getStarterQuestions(): readonly GuidedQuestionItem[] {
  return GUIDED_QUESTION_CATALOGUE
    .filter((q) => q.status === "active" && q.isStarter)
    .sort((a, b) => (a.starterOrder ?? 99) - (b.starterOrder ?? 99))
    .slice(0, 4);
}

export function getCategorizedQuestions(): readonly {
  readonly category: QuestionCategoryMeta;
  readonly questions: readonly GuidedQuestionItem[];
}[] {
  return QUESTION_CATEGORIES.map((category) => ({
    category,
    questions: GUIDED_QUESTION_CATALOGUE.filter((q) => q.status === "active" && q.category === category.id),
  })).filter((g) => g.questions.length > 0);
}

function normalizeText(s: string): string {
  return String(s ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function isRecentlyAsked(candidateText: string, recentTexts: readonly string[]): boolean {
  const normCand = normalizeText(candidateText);
  if (!normCand) return false;
  for (const prev of recentTexts) {
    const normPrev = normalizeText(prev);
    if (!normPrev) continue;
    if (normPrev === normCand) return true;
    // Also suppress near-duplicates when one contains almost the same phrase
    if (normCand.length >= 16 && normPrev.length >= 16 && (normPrev.includes(normCand) || normCand.includes(normPrev))) {
      return true;
    }
  }
  return false;
}

export interface ContextualFollowUpInput {
  readonly language: SupportedLanguage;
  readonly activeTrack: "tnea" | "tn_awareness";
  readonly responseStatus: string;
  readonly presentationKind: string | null;
  readonly toolNames: readonly string[];
  readonly branchCodes: readonly string[];
  readonly collegeCodes: readonly string[];
  readonly hasInstitutionTypeFilter: boolean;
  readonly recentlyAskedTexts?: readonly string[];
  readonly max?: number;
}

/**
 * Selects 2–3 contextual follow-up questions strictly from the curated catalogue,
 * aligned with the student's actual intent, active track, and verified entities —
 * with ZERO extra Gemini API calls and ZERO repetition of recently asked questions.
 */
export function selectContextualFollowUps(input: ContextualFollowUpInput): string[] {
  if (input.responseStatus === "CLARIFICATION_REQUIRED") {
    return [];
  }
  const ta = input.language === "ta";
  const max = Math.max(1, Math.min(3, input.max ?? 3));
  const tools = new Set(input.toolNames);
  const recent = input.recentlyAskedTexts ?? [];

  const branchLabel = input.branchCodes.length === 1 ? input.branchCodes[0] : null;
  const hasMultipleBranches = input.branchCodes.length >= 2;
  const hasSingleBranch = branchLabel !== null;
  const BRANCH_PRONOUN_IDS = new Set(["GQ-BS-02", "GQ-CO-01", "GQ-COL-03"]);

  let candidateIds: string[] = [];

  if (input.activeTrack === "tn_awareness") {
    candidateIds = ["GQ-EL-06", "GQ-FS-04", "GQ-CD-06", "GQ-EL-05", "GQ-FS-05"];
  } else if (input.presentationKind === "comparison_factors" || tools.has("get_college_facts")) {
    candidateIds = ["GQ-CMP-02", "GQ-CMP-04", "GQ-FS-04", "GQ-CMP-03"];
  } else if (input.presentationKind === "historical_table" || tools.has("get_historical_admissions")) {
    if (!input.hasInstitutionTypeFilter) candidateIds.push("GQ-COL-02");
    if (input.collegeCodes.length === 0) candidateIds.push("GQ-CMP-02");
    if (hasSingleBranch) candidateIds.push("GQ-BS-02", "GQ-CO-01");
    else candidateIds.push("GQ-CD-01", "GQ-FS-04");
  } else if (tools.has("list_colleges_by_programme")) {
    if (hasSingleBranch) candidateIds = ["GQ-BS-02", "GQ-CO-01", "GQ-COL-02", "GQ-COL-04"];
    else candidateIds = ["GQ-COL-02", "GQ-COL-04", "GQ-CMP-02", "GQ-FS-04"];
  } else if (tools.has("get_financial_support")) {
    candidateIds = ["GQ-FS-04", "GQ-FS-05", "GQ-FS-03", "GQ-FS-06"];
  } else if (tools.has("get_programme_guidance")) {
    if (hasSingleBranch) candidateIds = ["GQ-BS-02", "GQ-CO-01", "GQ-COL-03", "GQ-CO-05"];
    else if (hasMultipleBranches) candidateIds = ["GQ-CO-05", "GQ-CMP-02", "GQ-CD-01", "GQ-FS-04"];
    else candidateIds = ["GQ-BS-04", "GQ-BS-05", "GQ-CO-02", "GQ-CD-01"];
  } else if (tools.has("get_admission_rules")) {
    candidateIds = ["GQ-CD-01", "GQ-CD-02", "GQ-CD-04", "GQ-FS-04"];
  } else {
    // Broad beginner/overview turns (e.g. "What is Engineering?") — NEVER suggest ambiguous "this branch"
    candidateIds = ["GQ-BA-02", "GQ-BS-03", "GQ-CO-02", "GQ-FS-04", "GQ-CD-01"];
  }

  const out: string[] = [];
  const seen = new Set<string>();

  for (const id of candidateIds) {
    if (out.length >= max) break;
    const item = BY_ID.get(id);
    if (!item || item.status !== "active") continue;
    // Never cross-leak unrelated pathways
    if (item.pathway !== "both" && item.pathway !== input.activeTrack) continue;
    // Never suggest generic starter wording as a post-answer follow-up
    if (item.isStarter) continue;
    // Never emit ambiguous "this branch" / "this programme" unless EXACTLY one branch is active
    if (BRANCH_PRONOUN_IDS.has(id) && !hasSingleBranch) continue;

    let text = ta ? item.ta : item.en;
    // Preserve verified single-programme context cleanly when applicable
    if (branchLabel) {
      if (id === "GQ-BS-02") {
        text = ta
          ? `${branchLabel} பிரிவில் என்ன பாடங்கள் இருக்கும்?`
          : `What subjects will I study in ${branchLabel}?`;
      } else if (id === "GQ-CO-01") {
        text = ta
          ? `${branchLabel} பிரிவுக்கு என்ன வேலை வாய்ப்புகள் உள்ளன?`
          : `What career opportunities are available for ${branchLabel}?`;
      } else if (id === "GQ-COL-03") {
        text = ta
          ? `${branchLabel} பிரிவை வழங்கும் கல்லூரிகள் எவை?`
          : `Which colleges offer ${branchLabel}?`;
      }
    }

    const norm = normalizeText(text);
    // Cross-language semantic duplicate suppression (checks both TA and EN catalogue wording!)
    if (
      seen.has(norm) ||
      isRecentlyAsked(text, recent) ||
      isRecentlyAsked(item.ta, recent) ||
      isRecentlyAsked(item.en, recent)
    ) {
      continue;
    }
    seen.add(norm);
    out.push(text);
  }

  return out;
}
