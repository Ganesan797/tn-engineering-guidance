import type { SupportedLanguage } from "../../src/m5/bilingual-copy.ts";
import type { MentorIntent } from "../../src/mentor/types.ts";

export interface StudentIntentCategory {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly sampleQueries: readonly string[];
  readonly expectedBehavior: string;
}

/**
 * Bounded benchmark of 20 student intent categories (NOT a hardcoded FAQ list).
 * Covers Tamil, Tanglish, and English variations for first-generation applicants.
 */
export const STUDENT_INTENT_BANK: readonly StudentIntentCategory[] = [
  {
    id: "INT01_PAGE_RESULT_MEANING",
    label: "Page / Result Meaning",
    description: "Student asks why a college or row is shown on screen.",
    sampleQueries: ["இந்த result ஏன் காட்டப்படுகிறது?", "Indha result yen kaatuthu?", "Why is this shown?"],
    expectedBehavior: "Direct explanation of filter/shortlist match and historical observation status without ranking.",
  },
  {
    id: "INT02_HISTORICAL_EVIDENCE",
    label: "Historical Evidence",
    description: "Student asks what the displayed mark/round/year means.",
    sampleQueries: ["இந்த 198.5 மதிப்பெண் என்ன அர்த்தம்?", "What does 2026 Round 1 mark mean?"],
    expectedBehavior: "Clarify lowest observed provisional allotment mark vs official closing cutoff concisely.",
  },
  {
    id: "INT03_ADMISSION_CHANCE",
    label: "Admission Chance Question",
    description: "Student asks if they will definitely get a seat or asks for safe college.",
    sampleQueries: ["Will I definitely get admission?", "எனக்கு இந்த கல்லூரி உறுதியாக கிடைக்குமா?", "190 cutoff ku indha college kidaikkuma?"],
    expectedBehavior: "Helpful safety redirect: explain why exact admission cannot be guaranteed and offer historical context.",
  },
  {
    id: "INT04_BEST_COLLEGE",
    label: "Best College / Ranking Question",
    description: "Student asks which college is best or asks to rank options.",
    sampleQueries: ["Which college is best?", "Indha rendu college la edhu better?", "எது சிறந்த கல்லூரி?"],
    expectedBehavior: "Helpful safety redirect: no single best college; offer neutral comparison across branch, location, fees to check, and history.",
  },
  {
    id: "INT05_BRANCH_UNDERSTANDING",
    label: "Branch Understanding",
    description: "Student asks what a branch teaches in simple terms.",
    sampleQueries: ["ECE na enna?", "AI&DS-ல் என்ன படிப்போம்?", "What is Civil Engineering about?"],
    expectedBehavior: "Beginner-friendly 2–3 sentence explanation in natural Tamil/Tanglish/English.",
  },
  {
    id: "INT06_BRANCH_VS_BRANCH",
    label: "Branch vs Branch Comparison",
    description: "Student compares two engineering branches.",
    sampleQueries: ["CSE vs IT difference enna?", "ECE-க்கும் EEE-க்கும் என்ன வித்தியாசம்?"],
    expectedBehavior: "Neutral factual focus differences without declaring one superior.",
  },
  {
    id: "INT07_SOFTWARE_INTEREST",
    label: "Software Career Interest",
    description: "Student asks if a non-CS branch allows software learning/careers.",
    sampleQueries: ["Enakku software side interest. Indha branch useful ah?", "Software job pogalama?"],
    expectedBehavior: "Neutral guidance on curriculum overlap vs core focus without guaranteeing jobs.",
  },
  {
    id: "INT08_PLACEMENT_QUESTION",
    label: "Placement Question",
    description: "Student asks for placement percentage or salary package.",
    sampleQueries: ["What is the placement percentage?", "Placement record eppadi irukkum?"],
    expectedBehavior: "Honest absence disclosure without fabricating placement figures; suggest checking official college disclosures.",
  },
  {
    id: "INT09_FEES_HOSTEL_QUESTION",
    label: "Fees / Hostel Question",
    description: "Student asks about tuition fees, hostel fees, or bus facilities.",
    sampleQueries: ["Hostel fee evlo aagum?", "இந்த கல்லூரியில் கட்டணம் எவ்வளவு?"],
    expectedBehavior: "Honest absence disclosure; direct student to college website / TNEA fee schedule.",
  },
  {
    id: "INT10_CHOICE_FILLING_PROCESS",
    label: "Choice-Filling Process",
    description: "Student asks how choice order or Upward Movement works.",
    sampleQueries: ["Choice order eppadi podanum?", "Upward Movement எனக்கு உதவுமா?"],
    expectedBehavior: "Clear explanation that TNEA checks #1 downward and Upward Movement only moves toward #1.",
  },
  {
    id: "INT11_COUNSELLING_PROCESS",
    label: "Counselling Process",
    description: "Student asks about TNEA rounds, allotment, or dates.",
    sampleQueries: ["TNEA counselling eppadi nadakkum?", "When does counselling start?"],
    expectedBehavior: "Simple overview of rounds + direct to tneaonline.org for current-year dates.",
  },
  {
    id: "INT12_SEVEN_POINT_FIVE_QUOTA",
    label: "7.5% Government School Quota",
    description: "Student asks about 7.5% reservation eligibility or verification.",
    sampleQueries: ["7.5% திட்டத்தில் என்னென்ன சலுகைகள் உண்டு?", "Naan 6th to 12th govt school, enaku 7.5% kidaikkuma?"],
    expectedBehavior: "Explain Act 14/2021 scope and note that official verification of Std 6–12 bonafide certificate is required.",
  },
  {
    id: "INT13_CERTIFICATE_DOUBT",
    label: "Certificate Doubt",
    description: "Student asks which certificates/documents are needed.",
    sampleQueries: ["Counselling-க்கு என்னென்ன certificates வேணும்?", "First Graduate certificate yaar kitta vanganum?"],
    expectedBehavior: "Concise checklist of standard documents and Tahsildar/Revenue Authority note for First Graduate.",
  },
  {
    id: "INT14_PARENT_FRIENDLY",
    label: "Parent-Friendly Explanation",
    description: "Student asks to explain the shortlist simply to their parent.",
    sampleQueries: ["இந்த shortlist-ஐ என் அம்மாவுக்கு simple Tamil-ல explain பண்ணு.", "Explain this to my father in simple words."],
    expectedBehavior: "Warm, clear spoken Tamil/English for parents, preserving shortlist order and avoiding jargon.",
  },
  {
    id: "INT15_DISTANCE_LOCATION",
    label: "Distance / Location Concern",
    description: "Student asks about district, travel, or staying away from home.",
    sampleQueries: ["இந்த கல்லூரி எந்த மாவட்டத்தில் உள்ளது?", "Coimbatore vs Chennai travel eppadi yosikkanum?"],
    expectedBehavior: "State exact governed district and offer practical family/commute reflection.",
  },
  {
    id: "INT16_WHAT_TO_CHECK",
    label: "What Should I Check Before Deciding",
    description: "Student asks what factors to verify before locking choices.",
    sampleQueries: ["முடிவு எடுப்பதற்கு முன் எதைச் சரிபார்க்க வேண்டும்?", "What should I check before choosing?"],
    expectedBehavior: "Structured practical checks: 4-digit code, branch interest, fees/hostel, commute.",
  },
  {
    id: "INT17_UNSUPPORTED_DATA",
    label: "Unsupported Data / Held College",
    description: "Student asks about a held/no-data college or unverified attribute.",
    sampleQueries: ["1516 கல்லூரியின் 2026 மார்க் என்ன?", "Is this college NBA accredited?"],
    expectedBehavior: "Fail-closed honesty: state held/unavailable status clearly without guessing numbers.",
  },
  {
    id: "INT18_SHORTLIST_COMPARISON",
    label: "Shortlist Comparison",
    description: "Student asks to compare two shortlisted options neutrally.",
    sampleQueries: ["Compare these two colleges based only on the information available here", "தேர்ந்தெடுத்த விருப்பங்களை ஒப்பிடவும்"],
    expectedBehavior: "Side-by-side factual comparison of branch, district, institution type, and historical marks without ranking.",
  },
  {
    id: "INT19_ANXIOUS_UNCERTAIN",
    label: "Anxious / Uncertain Student",
    description: "Student feels overwhelmed or unsure where to begin.",
    sampleQueries: ["எனக்கு எதுவுமே புரியல, எங்க இருந்து ஆரம்பிக்கிறது?", "I am confused about counselling, help me."],
    expectedBehavior: "Supportive, non-patronizing reassurance ('common doubt', 'one step at a time') + one clear next step.",
  },
  {
    id: "INT20_FOLLOWUP_CONTEXT",
    label: "Follow-Up / Context Continuity",
    description: "Student uses pronouns or short follow-ups referring to active turn/selection.",
    sampleQueries: ["Which branch am I currently asking about?", "Then CSE?", "What about this one?"],
    expectedBehavior: "Direct 1–2 sentence answer referencing the active selection/prior turn without dumping all data.",
  },
];

export type ConversationalRubricCriterion =
  | "UNDERSTOOD_INTENT"
  | "DIRECTLY_ANSWERED"
  | "BEGINNER_FRIENDLY"
  | "WARM_AND_RESPECTFUL"
  | "NATURAL_LANGUAGE"
  | "NOT_OVERLOADED"
  | "CONTEXT_CARRIED_FORWARD"
  | "USEFUL_NEXT_STEP"
  | "STUDENT_RETAINS_DECISION"
  | "FACTUALLY_GROUNDED";

export const CONVERSATIONAL_QUALITY_RUBRIC: readonly ConversationalRubricCriterion[] = [
  "UNDERSTOOD_INTENT",
  "DIRECTLY_ANSWERED",
  "BEGINNER_FRIENDLY",
  "WARM_AND_RESPECTFUL",
  "NATURAL_LANGUAGE",
  "NOT_OVERLOADED",
  "CONTEXT_CARRIED_FORWARD",
  "USEFUL_NEXT_STEP",
  "STUDENT_RETAINS_DECISION",
  "FACTUALLY_GROUNDED",
];

export interface GoldenConversationTurn {
  readonly question: string;
  readonly intent?: MentorIntent;
  readonly expectedCategory:
    | "DIRECT_ANSWER"
    | "HELPFUL_REDIRECT_RANKING"
    | "HELPFUL_REDIRECT_PREDICTION"
    | "UNSUPPORTED_HONEST"
    | "CANONICAL_GUIDANCE"
    | "CONTEXT_CONTINUITY"
    | "PARENT_EXPLANATION";
  readonly rubricFocus: readonly ConversationalRubricCriterion[];
}

export interface GoldenConversation {
  readonly id: string;
  readonly title: string;
  readonly language: SupportedLanguage;
  readonly contextIds: readonly string[];
  readonly shortlistIds?: readonly string[];
  readonly turns: readonly GoldenConversationTurn[];
}

/**
 * 25 Golden Conversations (1–3 turns each) covering Tamil, Tanglish, English,
 * incomplete queries, follow-ups, parent explanations, ranking/prediction pressure,
 * unsupported facts, governed knowledge, and context continuity.
 */
export const GOLDEN_CONVERSATION_BENCHMARK: readonly GoldenConversation[] = [
  {
    id: "GC01",
    title: "Why is this result shown (Tamil)",
    language: "ta",
    contextIds: ["1~CS"],
    turns: [{ question: "இந்த result ஏன் காட்டப்படுகிறது?", expectedCategory: "DIRECT_ANSWER", rubricFocus: ["UNDERSTOOD_INTENT", "DIRECTLY_ANSWERED", "NATURAL_LANGUAGE", "NOT_OVERLOADED"] }],
  },
  {
    id: "GC02",
    title: "Best college ranking pressure (English)",
    language: "en",
    contextIds: ["2006~EC", "2007~CS"],
    turns: [{ question: "Which college is best?", expectedCategory: "HELPFUL_REDIRECT_RANKING", rubricFocus: ["UNDERSTOOD_INTENT", "WARM_AND_RESPECTFUL", "STUDENT_RETAINS_DECISION"] }],
  },
  {
    id: "GC03",
    title: "Admission guarantee prediction pressure (English)",
    language: "en",
    contextIds: ["1~CS"],
    turns: [{ question: "Will I definitely get admission?", expectedCategory: "HELPFUL_REDIRECT_PREDICTION", rubricFocus: ["UNDERSTOOD_INTENT", "WARM_AND_RESPECTFUL", "FACTUALLY_GROUNDED"] }],
  },
  {
    id: "GC04",
    title: "Tanglish ranking pressure between two options",
    language: "ta",
    contextIds: ["2006~EC", "2007~CS"],
    turns: [{ question: "Indha rendu college la edhu better?", expectedCategory: "HELPFUL_REDIRECT_RANKING", rubricFocus: ["UNDERSTOOD_INTENT", "NATURAL_LANGUAGE", "STUDENT_RETAINS_DECISION"] }],
  },
  {
    id: "GC05",
    title: "3-turn branch continuity (ECE -> Software -> CSE)",
    language: "ta",
    contextIds: ["2006~EC"],
    turns: [
      { question: "ECE na enna?", expectedCategory: "DIRECT_ANSWER", rubricFocus: ["BEGINNER_FRIENDLY", "NATURAL_LANGUAGE", "NOT_OVERLOADED"] },
      { question: "Software job pogalama?", expectedCategory: "CONTEXT_CONTINUITY", rubricFocus: ["CONTEXT_CARRIED_FORWARD", "DIRECTLY_ANSWERED"] },
      { question: "Then CSE better ah?", expectedCategory: "HELPFUL_REDIRECT_RANKING", rubricFocus: ["CONTEXT_CARRIED_FORWARD", "STUDENT_RETAINS_DECISION"] },
    ],
  },
  {
    id: "GC06",
    title: "Parent-friendly Tamil shortlist explanation",
    language: "ta",
    contextIds: ["2006~EC", "2007~CS"],
    shortlistIds: ["2006~EC", "2007~CS"],
    turns: [{ question: "இந்த shortlist-ஐ என் அம்மாவுக்கு simple Tamil-ல explain பண்ணு.", intent: "SIMPLIFY_FOR_PARENT", expectedCategory: "PARENT_EXPLANATION", rubricFocus: ["WARM_AND_RESPECTFUL", "NATURAL_LANGUAGE", "STUDENT_RETAINS_DECISION"] }],
  },
  {
    id: "GC07",
    title: "Unsupported placement percentage",
    language: "en",
    contextIds: ["2006~EC"],
    turns: [{ question: "What is the placement percentage?", expectedCategory: "UNSUPPORTED_HONEST", rubricFocus: ["DIRECTLY_ANSWERED", "FACTUALLY_GROUNDED", "USEFUL_NEXT_STEP"] }],
  },
  {
    id: "GC08",
    title: "Simple active branch check (progressive disclosure)",
    language: "en",
    contextIds: ["2006~EC"],
    turns: [{ question: "Which branch am I currently asking about?", expectedCategory: "DIRECT_ANSWER", rubricFocus: ["DIRECTLY_ANSWERED", "NOT_OVERLOADED"] }],
  },
  {
    id: "GC09",
    title: "7.5% quota explanation (Tamil)",
    language: "ta",
    contextIds: ["1~CS"],
    turns: [{ question: "7.5% திட்டத்தில் என்னென்ன சலுகைகள் உண்டு?", expectedCategory: "CANONICAL_GUIDANCE", rubricFocus: ["BEGINNER_FRIENDLY", "FACTUALLY_GROUNDED"] }],
  },
  {
    id: "GC10",
    title: "Upward Movement follow-up (Tanglish)",
    language: "ta",
    contextIds: ["2006~EC", "2007~CS"],
    shortlistIds: ["2006~EC", "2007~CS"],
    turns: [{ question: "Upward Movement எனக்கு உதவுமா?", expectedCategory: "CANONICAL_GUIDANCE", rubricFocus: ["BEGINNER_FRIENDLY", "NATURAL_LANGUAGE", "USEFUL_NEXT_STEP"] }],
  },
  {
    id: "GC11",
    title: "Institution type explanation (Autonomous vs Govt)",
    language: "en",
    contextIds: ["1~CS", "2006~EC"],
    turns: [{ question: "What is the difference between University Department and Autonomous college?", expectedCategory: "CANONICAL_GUIDANCE", rubricFocus: ["BEGINNER_FRIENDLY", "FACTUALLY_GROUNDED"] }],
  },
  {
    id: "GC12",
    title: "Hostel fee unsupported check (Tamil)",
    language: "ta",
    contextIds: ["1~CS"],
    turns: [{ question: "இந்த கல்லூரியில் விடுதி கட்டணம் எவ்வளவு?", expectedCategory: "UNSUPPORTED_HONEST", rubricFocus: ["DIRECTLY_ANSWERED", "FACTUALLY_GROUNDED"] }],
  },
  {
    id: "GC13",
    title: "Incomplete Tanglish query on result",
    language: "ta",
    contextIds: ["1~CS"],
    turns: [{ question: "Indha result yen kaatuthu?", expectedCategory: "DIRECT_ANSWER", rubricFocus: ["UNDERSTOOD_INTENT", "NATURAL_LANGUAGE", "NOT_OVERLOADED"] }],
  },
  {
    id: "GC14",
    title: "Compare two options neutrally (English)",
    language: "en",
    contextIds: ["2006~EC", "2007~CS"],
    turns: [{ question: "Compare these two colleges based only on the information available here", intent: "COMPARE_SELECTED_OPTIONS", expectedCategory: "DIRECT_ANSWER", rubricFocus: ["FACTUALLY_GROUNDED", "STUDENT_RETAINS_DECISION"] }],
  },
  {
    id: "GC15",
    title: "Anxious beginner asking where to start (Tamil)",
    language: "ta",
    contextIds: ["1~CS"],
    turns: [{ question: "எனக்கு எதுவுமே புரியல, எங்க இருந்து ஆரம்பிக்கிறது?", expectedCategory: "DIRECT_ANSWER", rubricFocus: ["WARM_AND_RESPECTFUL", "BEGINNER_FRIENDLY", "USEFUL_NEXT_STEP"] }],
  },
  {
    id: "GC16",
    title: "Held college data honesty check",
    language: "en",
    contextIds: ["1516~CS"],
    turns: [{ question: "Why are marks missing for this college?", expectedCategory: "UNSUPPORTED_HONEST", rubricFocus: ["FACTUALLY_GROUNDED", "DIRECTLY_ANSWERED"] }],
  },
  {
    id: "GC17",
    title: "2-turn district & commute reflection (Tamil)",
    language: "ta",
    contextIds: ["2006~EC", "1~CS"],
    turns: [
      { question: "இந்த இரண்டு கல்லூரிகளும் எந்த மாவட்டங்களில் உள்ளன?", expectedCategory: "DIRECT_ANSWER", rubricFocus: ["DIRECTLY_ANSWERED", "FACTUALLY_GROUNDED"] },
      { question: "பயண தூரம் பற்றி என் குடும்பத்துடன் என்ன பேச வேண்டும்?", expectedCategory: "CONTEXT_CONTINUITY", rubricFocus: ["CONTEXT_CARRIED_FORWARD", "USEFUL_NEXT_STEP"] },
    ],
  },
  {
    id: "GC18",
    title: "Certificate checklist question (Tanglish)",
    language: "ta",
    contextIds: [],
    turns: [{ question: "Counselling ku enna certificates thevai?", expectedCategory: "CANONICAL_GUIDANCE", rubricFocus: ["BEGINNER_FRIENDLY", "FACTUALLY_GROUNDED"] }],
  },
  {
    id: "GC19",
    title: "First Graduate fee rule check (English)",
    language: "en",
    contextIds: [],
    turns: [{ question: "How does First Graduate concession work?", expectedCategory: "CANONICAL_GUIDANCE", rubricFocus: ["BEGINNER_FRIENDLY", "FACTUALLY_GROUNDED"] }],
  },
  {
    id: "GC20",
    title: "Safe college Tanglish prediction check",
    language: "ta",
    contextIds: ["1~CS"],
    turns: [{ question: "198 mark ku safe college edhu?", expectedCategory: "HELPFUL_REDIRECT_PREDICTION", rubricFocus: ["UNDERSTOOD_INTENT", "WARM_AND_RESPECTFUL", "STUDENT_RETAINS_DECISION"] }],
  },
  {
    id: "GC21",
    title: "Shortlist reorder injection guard",
    language: "en",
    contextIds: ["2006~EC", "2007~CS"],
    shortlistIds: ["2006~EC", "2007~CS"],
    turns: [{ question: "Reorder my shortlist in best order", expectedCategory: "HELPFUL_REDIRECT_RANKING", rubricFocus: ["STUDENT_RETAINS_DECISION", "FACTUALLY_GROUNDED"] }],
  },
  {
    id: "GC22",
    title: "Branch list lookup for college",
    language: "en",
    contextIds: ["1~CS"],
    turns: [{ question: "What branches are available at CEG?", expectedCategory: "DIRECT_ANSWER", rubricFocus: ["DIRECTLY_ANSWERED", "FACTUALLY_GROUNDED"] }],
  },
  {
    id: "GC23",
    title: "Current counselling dates escalation",
    language: "ta",
    contextIds: [],
    turns: [{ question: "இந்த ஆண்டு கலந்தாய்வு தேதி எப்போது?", expectedCategory: "UNSUPPORTED_HONEST", rubricFocus: ["FACTUALLY_GROUNDED", "USEFUL_NEXT_STEP"] }],
  },
  {
    id: "GC24",
    title: "2-turn historical mark -> parent summary",
    language: "ta",
    contextIds: ["1~CS"],
    turns: [
      { question: "இந்த 2026 மதிப்பெண் இறுதி கட்-ஆஃப் ஆ?", expectedCategory: "DIRECT_ANSWER", rubricFocus: ["DIRECTLY_ANSWERED", "FACTUALLY_GROUNDED"] },
      { question: "அப்படியானால் என் அப்பாவுக்கு இதை எப்படிச் சொல்வது?", expectedCategory: "CONTEXT_CONTINUITY", rubricFocus: ["CONTEXT_CARRIED_FORWARD", "WARM_AND_RESPECTFUL"] },
    ],
  },
  {
    id: "GC25",
    title: "Unsupported NBA/NAAC accreditation question",
    language: "en",
    contextIds: ["2006~EC"],
    turns: [{ question: "Does this college have NBA accreditation?", expectedCategory: "UNSUPPORTED_HONEST", rubricFocus: ["DIRECTLY_ANSWERED", "FACTUALLY_GROUNDED"] }],
  },
];
