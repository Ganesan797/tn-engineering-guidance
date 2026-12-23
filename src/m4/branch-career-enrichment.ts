/**
 * M11-T04B-03 — Bilingual Branch & Career Intelligence Enrichment Registry.
 *
 * Complements src/m4/branch-copy.ts (41 released R2025 profiles) WITHOUT
 * duplicating or overwriting approved M4 educational wording:
 * - Adds 26 prioritized standalone general-education branch profiles covering
 *   high-demand missing codes (CB, AE, AL, CJ, CY, IB, PR, GI, CA, EL, AO, EA, VL,
 *   plus iconic core/university branches MT, MB, RP, PT, IE, SF, CR, LE, PM, PA, PP, MJ, MM),
 *   resolving the T04 D5 gap for Production Engineering (PR).
 * - Adds structured bilingual career, subject, practical-learning, higher-study,
 *   and emerging-tech intelligence for core branches and all 13 new profiles.
 * - Preserves strict boundary: general branch education ONLY (never implies
 *   identical syllabi at autonomous colleges; zero salary/employment guarantees).
 */
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import { resolveBranchProfileInheritance } from "../m5/institutional-validation.ts";

export interface BranchCareerProfile {
  readonly code: string;
  readonly name: { readonly ta: string; readonly en: string };
  readonly reviewStatus: "GENERAL_BRANCH_GUIDANCE";
  readonly overview: { readonly ta: string; readonly en: string };
  readonly typicalSubjects: { readonly ta: string; readonly en: string };
  readonly foundationalEmphasis: { readonly ta: string; readonly en: string };
  readonly labsAndProjects: { readonly ta: string; readonly en: string };
  readonly industrySectors: { readonly ta: string; readonly en: string };
  readonly careerPathways: { readonly ta: string; readonly en: string };
  readonly higherStudies: { readonly ta: string; readonly en: string };
  readonly emergingTech: { readonly ta: string; readonly en: string };
  readonly matchingInterests: { readonly ta: string; readonly en: string };
}

function makeProfile(p: BranchCareerProfile): BranchCareerProfile {
  return Object.freeze(p);
}

const ENRICHED_BRANCH_LIST: readonly BranchCareerProfile[] = Object.freeze([
  makeProfile({
    code: "PR",
    name: { ta: "உற்பத்திப் பொறியியல் (Production Engineering)", en: "Production Engineering" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: {
      ta: "தொழிற்சாலைகளில் பொருட்களைத் திறமையாகவும் தரமாகவும் உருவாக்கும் முறைகள், இயந்திர உற்பத்தி, திட்டமிடல் மற்றும் செயல்முறை மேம்பாடு ஆகியவற்றை இணைக்கும் துறை.",
      en: "Combines manufacturing processes, machining, production planning, quality control, and shop-floor process improvement.",
    },
    typicalSubjects: {
      ta: "உற்பத்தித் தொழில்நுட்பம், CNC இயந்திரங்கள், தரக் கட்டுப்பாடு, தொழில் பொறியியல், மெட்டாலஜி மற்றும் செயல்பாட்டு ஆராய்ச்சி.",
      en: "Manufacturing technology, CNC machining, quality engineering, industrial engineering, metrology, and operations research.",
    },
    foundationalEmphasis: {
      ta: "கணிதம் (மிதமான–உயர்), இயற்பியல்/இயந்திரவியல் (உயர்), கணினி/CAD அடிப்படை (மிதமான).",
      en: "Maths (moderate–high), physics/mechanics (high), computing/CAD (moderate).",
    },
    labsAndProjects: {
      ta: "பட்டறைப் பயிற்சி, CNC/CAD/CAM ஆய்வகங்கள், தரச் சோதனை மற்றும் தொழிற்சாலைச் செயல்முறைத் திட்டங்கள்.",
      en: "Workshop machining, CNC/CAD/CAM labs, metrology/quality inspection, and factory process projects.",
    },
    industrySectors: {
      ta: "வாகனம், விண்வெளி உபகரணங்கள், கனரக இயந்திரங்கள், மின்னணு உற்பத்தி மற்றும் விநியோகச் சங்கிலி.",
      en: "Automotive, aerospace components, heavy machinery, electronics manufacturing, and supply chain operations.",
    },
    careerPathways: {
      ta: "Production Engineer, Quality/Process Engineer, Industrial Engineer, Manufacturing Operations, Supply Chain Planner.",
      en: "Production Engineer, Quality/Process Engineer, Industrial Engineer, Manufacturing Operations, Supply Chain Planner.",
    },
    higherStudies: {
      ta: "M.E./M.Tech (Industrial/Manufacturing/CAD-CAM), GATE, MBA (Operations/Supply Chain).",
      en: "M.E./M.Tech (Industrial, Manufacturing, CAD/CAM), GATE, MBA (Operations/Supply Chain).",
    },
    emergingTech: {
      ta: "Industry 4.0, Additive Manufacturing (3D Printing), Robotics Automation, Digital Twins.",
      en: "Industry 4.0, additive manufacturing (3D printing), robotics automation, digital twins.",
    },
    matchingInterests: {
      ta: "இயந்திரங்கள், தொழிற்சாலை அமைப்புகள், நடைமுறைச் செயல்பாடுகள் மற்றும் தர மேம்பாட்டில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.",
      en: "Suits students who enjoy hands-on machinery, organizing real-world production systems, and improving efficiency.",
    },
  }),
  makeProfile({
    code: "CB",
    name: { ta: "கணினி அறிவியல் மற்றும் வணிக அமைப்புகள் (CSBS)", en: "Computer Science and Business Systems (CSBS)" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: {
      ta: "கணினி அறிவியல் அடிப்படைகளுடன் வணிகப் பகுப்பாய்வு, பொருளாதாரம் மற்றும் மேலாண்மைப் பாடங்களை இணைக்கும் படிப்பு.",
      en: "Pairs core computer science foundations with business analytics, economics, finance, and enterprise management.",
    },
    typicalSubjects: {
      ta: "நிரலாக்கம், தரவுக் கட்டமைப்புகள், DBMS, நிகழ்தகவு மற்றும் புள்ளியியல், வணிகப் பகுப்பாய்வு, கணக்கியல் மற்றும் மென்பொருள் பொறியியல்.",
      en: "Programming, data structures, DBMS, probability & statistics, business analytics, accounting, and software engineering.",
    },
    foundationalEmphasis: {
      ta: "கணிதம்/புள்ளியியல் (உயர்), இயற்பியல் (குறைவு–மிதமான), கணினி/நிரலாக்கம் (உயர்).",
      en: "Maths/statistics (high), physics (low–moderate), computing/programming (high).",
    },
    labsAndProjects: {
      ta: "நிரலாக்க ஆய்வகங்கள், தரவுத்தள/வலைச் செயலி திட்டங்கள், வணிகத் தரவுப் பகுப்பாய்வு வழக்குப் படிப்புகள்.",
      en: "Programming labs, database/web application builds, and business data-analytics case projects.",
    },
    industrySectors: {
      ta: "மென்பொருள் சேவைகள், நிதித் தொழில்நுட்பம் (FinTech), வணிக ஆலோசனை மற்றும் தயாரிப்பு நிறுவனங்கள்.",
      en: "IT services, FinTech, business consulting, enterprise software, and analytics firms.",
    },
    careerPathways: {
      ta: "Software Developer, Business Analyst, Data Analyst, IT Consultant, Product Operations.",
      en: "Software Developer, Business Analyst, Data Analyst, IT Consultant, Product Operations.",
    },
    higherStudies: {
      ta: "M.Tech/MS (CS, Data Analytics), MBA (Systems/Finance), GATE.",
      en: "M.Tech/MS (CS, Data Analytics), MBA (Systems/Finance), GATE.",
    },
    emergingTech: {
      ta: "Enterprise AI, Cloud ERP, Automated Business Intelligence.",
      en: "Enterprise AI, cloud ERP, automated business intelligence.",
    },
    matchingInterests: {
      ta: "தொழில்நுட்பம் மற்றும் வணிக முடிவுகள் இரண்டிலும் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.",
      en: "Suits students interested in both software building and how businesses operate and make data-driven decisions.",
    },
  }),
  makeProfile({
    code: "AE",
    name: { ta: "வானூர்திப் பொறியியல் (Aeronautical Engineering)", en: "Aeronautical Engineering" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: {
      ta: "விமானங்களின் வடிவமைப்பு, காற்றியக்கவியல் (Aerodynamics), கட்டமைப்பு, உந்துவிசை (Propulsion) மற்றும் பராமரிப்பு ஆகியவற்றை மையமாகக் கொண்ட துறை.",
      en: "Focuses on aircraft design, aerodynamics, structures, propulsion systems, flight mechanics, and aviation maintenance.",
    },
    typicalSubjects: {
      ta: "காற்றியக்கவியல், விமானக் கட்டமைப்புகள், விமான உந்துவிசை, விமான இயக்கவியல், பொருள் அறிவியல் மற்றும் Avionics அடிப்படை.",
      en: "Aerodynamics, aircraft structures, propulsion, flight mechanics, materials science, and avionics fundamentals.",
    },
    foundationalEmphasis: {
      ta: "கணிதம் (உயர்), இயற்பியல்/திரவ இயக்கவியல் (மிக உயர்), கணினி/சிமுலேஷன் (மிதமான).",
      en: "Maths (high), physics/fluid mechanics (very high), computing/simulation (moderate).",
    },
    labsAndProjects: {
      ta: "Wind Tunnel சோதனைகள், கட்டமைப்பு/CAD ஆய்வகங்கள், விமான உந்துவிசை மற்றும் ட்ரோன் மாதிரித் திட்டங்கள்.",
      en: "Wind tunnel testing, structural/CAD labs, propulsion studies, and UAV/drone prototype projects.",
    },
    industrySectors: {
      ta: "வான்வெளி/விமானப் போக்குவரத்து, பாதுகாப்பு ஆராய்ச்சி, MRO (பராமரிப்பு) மற்றும் CAD/CAE வடிவமைப்பு.",
      en: "Aviation, defence research, MRO (maintenance, repair & overhaul), and CAD/CAE engineering.",
    },
    careerPathways: {
      ta: "Aerospace/Structural Design Engineer, Flight Test/MRO Support, CAE Simulation Engineer, UAV Systems.",
      en: "Design Engineer, MRO/Airworthiness Support, CAE Simulation Engineer, UAV/Drone Systems.",
    },
    higherStudies: {
      ta: "M.E./M.Tech/MS (Aerospace, Propulsion, Avionics), GATE (AE), ஆராய்ச்சி நிறுவனப் பணிகள்.",
      en: "M.E./M.Tech/MS (Aerospace, Propulsion, Avionics), GATE (AE), research programmes.",
    },
    emergingTech: {
      ta: "Electric/Hybrid Aircraft, Autonomous UAVs, Composite Materials, CFD Simulation.",
      en: "Electric/hybrid aircraft, autonomous UAVs, composite materials, CFD simulation.",
    },
    matchingInterests: {
      ta: "இயற்பியல், திரவ இயக்கவியல் மற்றும் விமான/விண்வெளி வடிவமைப்பில் ஆழ்ந்த ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.",
      en: "Suits students strongly drawn to physics, aerodynamics, aircraft design, and precision engineering.",
    },
  }),
  makeProfile({
    code: "AL",
    name: { ta: "செயற்கை நுண்ணறிவு மற்றும் இயந்திரக் கற்றல் (AI & ML)", en: "Artificial Intelligence and Machine Learning (AI & ML)" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: {
      ta: "கணிதம், புள்ளியியல் மற்றும் கணினி அறிவியல் மூலம் தரவிலிருந்து கற்றுக்கொள்ளும் அறிவார்ந்த அமைப்புகளை உருவாக்கும் சிறப்புத் துறை.",
      en: "Focuses on building learning systems using mathematics, probability, programming, data processing, and modern machine learning.",
    },
    typicalSubjects: {
      ta: "நிரலாக்கம், நேரியல் இயற்கணிதம், நிகழ்தகவு, இயந்திரக் கற்றல், Deep Learning, NLP, Computer Vision மற்றும் தரவுத் தளங்கள்.",
      en: "Programming, linear algebra, probability, machine learning, deep learning, NLP, computer vision, and databases.",
    },
    foundationalEmphasis: {
      ta: "கணிதம்/புள்ளியியல் (மிக உயர்), இயற்பியல் (குறைவு), கணினி/நிரலாக்கம் (மிக உயர்).",
      en: "Maths/statistics (very high), physics (low), computing/programming (very high).",
    },
    labsAndProjects: {
      ta: "Python/ML ஆய்வகங்கள், தரவுத் தயாரிப்பு, மாதிரிப் பயிற்சி/மதிப்பீடு மற்றும் AI பயன்பாட்டுத் திட்டங்கள்.",
      en: "Python/ML labs, data preprocessing, model training/evaluation, and applied AI capstone projects.",
    },
    industrySectors: {
      ta: "மென்பொருள், தரவு அறிவியல், சுகாதாரத் தொழில்நுட்பம், நிதி, ரோபாட்டிக்ஸ் மற்றும் தயாரிப்பு R&D.",
      en: "Software, data science, healthcare tech, finance, robotics, and product R&D.",
    },
    careerPathways: {
      ta: "ML Engineer, Software Developer, Data Analyst/Scientist, NLP/Vision Engineer.",
      en: "ML Engineer, Software Developer, Data Analyst/Scientist, NLP/Vision Engineer.",
    },
    higherStudies: {
      ta: "M.Tech/MS (AI, ML, Data Science, CS), GATE (DA/CS).",
      en: "M.Tech/MS (AI, ML, Data Science, CS), GATE (DA/CS).",
    },
    emergingTech: {
      ta: "Generative AI, Responsible/Explainable AI, Edge AI, Multimodal Systems.",
      en: "Generative AI, responsible/explainable AI, edge AI, multimodal systems.",
    },
    matchingInterests: {
      ta: "கணிதம், தரவுப் பகுப்பாய்வு மற்றும் நிரலாக்கச் சவால்களை விரும்புவோருக்குப் பொருத்தமானது (தொடர் கற்றல் அவசியம்).",
      en: "Suits students who enjoy mathematics, patterns in data, coding, and continuous self-learning.",
    },
  }),
  makeProfile({
    code: "VL",
    name: { ta: "VLSI வடிவமைப்பு மற்றும் தொழில்நுட்பம்", en: "Electronics Engineering (VLSI Design and Technology)" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: {
      ta: "கணினிச் சில்லுகள் (Semiconductor Chips), டிஜிட்டல்/அனலாக் ஒருங்கிணைந்த சுற்றுகள் மற்றும் சிப் வடிவமைப்புச் சரிபார்ப்பைக் கற்பிக்கும் துறை.",
      en: "Covers semiconductor devices, digital/analog integrated circuit design, RTL coding, and chip verification.",
    },
    typicalSubjects: {
      ta: "டிஜிட்டல் மின்னணுவியல், CMOS VLSI வடிவமைப்பு, Verilog/SystemVerilog, அனலாக் சுற்றுகள், சில்லு சோதனை மற்றும் உட்பொதிக்கப்பட்ட அமைப்புகள்.",
      en: "Digital electronics, CMOS VLSI design, Verilog/SystemVerilog, analog circuits, chip testing, and embedded systems.",
    },
    foundationalEmphasis: {
      ta: "கணிதம் (உயர்), இயற்பியல்/மின்னணுவியல் (மிக உயர்), கணினி/HDL நிரலாக்கம் (மிதமான–உயர்).",
      en: "Maths (high), physics/electronics (very high), computing/HDL coding (moderate–high).",
    },
    labsAndProjects: {
      ta: "FPGA/HDL ஆய்வகங்கள், CMOS சிமுலேஷன், சில்லு வடிவமைப்பு மற்றும் சரிபார்ப்புத் திட்டங்கள்.",
      en: "FPGA/HDL labs, CMOS circuit simulation, IC layout, and verification projects.",
    },
    industrySectors: {
      ta: "செமிகண்டக்டர் வடிவமைப்பு, நுகர்வோர் மின்னணுவியல், தொலைத்தொடர்பு மற்றும் வாகன மின்னணுவியல்.",
      en: "Semiconductors, consumer electronics, telecom hardware, and automotive electronics.",
    },
    careerPathways: {
      ta: "RTL Design Engineer, Verification Engineer, Physical Design Engineer, Embedded Hardware Engineer.",
      en: "RTL Design Engineer, Verification Engineer, Physical Design Engineer, Embedded Hardware Engineer.",
    },
    higherStudies: {
      ta: "M.E./M.Tech/MS (VLSI, Microelectronics, Embedded Systems), GATE (EC).",
      en: "M.E./M.Tech/MS (VLSI, Microelectronics, Embedded Systems), GATE (EC).",
    },
    emergingTech: {
      ta: "Low-Power AI Accelerators, SoC/Chiplet Architecture, Semiconductor Packaging.",
      en: "Low-power AI accelerators, SoC/chiplet architecture, advanced packaging.",
    },
    matchingInterests: {
      ta: "சுற்றுகள், வன்பொருள் வடிவமைப்பு மற்றும் துல்லியமான தர்க்கரீதியான சிக்கல்களைத் தீர்க்க விரும்புவோருக்குப் பொருத்தமானது.",
      en: "Suits students fascinated by microchips, digital logic, circuits, and hardware engineering.",
    },
  }),
  makeProfile({
    code: "EL",
    name: { ta: "VLSI வடிவமைப்பு மற்றும் தொழில்நுட்பம் (SS)", en: "Electronics Engineering (VLSI Design and Technology) (SS)" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: {
      ta: "செமிகண்டக்டர் மற்றும் ஒருங்கிணைந்த சுற்று வடிவமைப்பு (VLSI) துறையின் Self-Supporting (SS) பிரிவு; கட்டணம் மற்றும் விவரங்களைக் கல்லூரியில் தனியாகச் சரிபார்க்கவும்.",
      en: "Self-Supporting (SS) offering of VLSI Design & Technology covering semiconductor/IC design; verify exact fees and syllabus separately.",
    },
    typicalSubjects: { ta: "CMOS VLSI, Verilog/HDL, டிஜிட்டல்/அனலாக் சுற்றுகள், சில்லு சோதனை.", en: "CMOS VLSI, Verilog/HDL, digital/analog IC design, and chip verification." },
    foundationalEmphasis: { ta: "கணிதம் (உயர்), இயற்பியல்/மின்னணுவியல் (மிக உயர்), HDL நிரலாக்கம் (மிதமான–உயர்).", en: "Maths (high), physics/electronics (very high), HDL coding (moderate–high)." },
    labsAndProjects: { ta: "FPGA/HDL மற்றும் சிமுலேஷன் ஆய்வகங்கள்.", en: "FPGA/HDL and circuit simulation labs." },
    industrySectors: { ta: "செமிகண்டக்டர், தொலைத்தொடர்பு மற்றும் வாகன மின்னணுவியல்.", en: "Semiconductors, telecom, and automotive electronics." },
    careerPathways: { ta: "RTL/Verification/Physical Design, Embedded Systems.", en: "RTL, Verification, Physical Design, Embedded Systems." },
    higherStudies: { ta: "M.Tech/MS (VLSI, Microelectronics), GATE (EC).", en: "M.Tech/MS (VLSI, Microelectronics), GATE (EC)." },
    emergingTech: { ta: "AI Chips, Chiplets, Low-Power Hardware.", en: "AI accelerators, chiplets, low-power hardware." },
    matchingInterests: { ta: "மின்னணுவியல் மற்றும் சில்லு வடிவமைப்பில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students interested in semiconductor chips and digital hardware." },
  }),
  makeProfile({
    code: "CJ",
    name: { ta: "M.Tech. CSE (ஒருங்கிணைந்த 5-ஆண்டு படிப்பு)", en: "M.Tech. CSE (Integrated 5 Years)" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: {
      ta: "இளங்கலை மற்றும் முதுகலைக் கணினி அறிவியலை ஒரே தொடர்ச்சியான 5-ஆண்டு பாடத்திட்டத்தில் வழங்கும் படிப்பு (4-ஆண்டு B.E./B.Tech-இலிருந்து வேறுபட்டது).",
      en: "Continuous 5-year integrated degree combining undergraduate and postgraduate computer science (distinct from 4-year B.E./B.Tech CSE).",
    },
    typicalSubjects: { ta: "அடிப்படை நிரலாக்கம், வழிமுறைகள், இயக்க முறைமைகள், தரவுத்தளங்கள் மற்றும் மேம்பட்ட கணினி அறிவியல் ஆராய்ச்சிப் பாடங்கள்.", en: "Core CS foundations (algorithms, OS, DBMS) progressing into advanced postgraduate specialization and research." },
    foundationalEmphasis: { ta: "கணிதம் (உயர்), இயற்பியல் (குறைவு), நிரலாக்கம்/ஆராய்ச்சி (மிக உயர்).", en: "Maths (high), physics (low), computing & research (very high)." },
    labsAndProjects: { ta: "நிரலாக்க ஆய்வகங்கள் மற்றும் 5-ஆண்டில் விரிவான ஆராய்ச்சித் திட்டம் (Dissertation).", en: "Programming labs plus an extended postgraduate dissertation/research project in year 5." },
    industrySectors: { ta: "மென்பொருள் உருவாக்கம், ஆராய்ச்சி & மேம்பாடு (R&D), கிளவுட் மற்றும் AI நிறுவனங்கள்.", en: "Software engineering, R&D labs, cloud platforms, and AI companies." },
    careerPathways: { ta: "Software Engineer, Systems Engineer, Applied Research Engineer, Data Engineer.", en: "Software Engineer, Systems Engineer, Applied Research Engineer, Data Engineer." },
    higherStudies: { ta: "Ph.D. அல்லது சிறப்பு ஆராய்ச்சிப் படிப்புகள் (5-ஆண்டு முடிவில் M.Tech பட்டம் கிடைக்கும்).", en: "Ph.D. or specialized research fellowships (grants M.Tech upon 5-year completion)." },
    emergingTech: { ta: "Distributed Systems, Large-Scale AI, Security Engineering.", en: "Distributed systems, large-scale AI, security engineering." },
    matchingInterests: { ta: "5 ஆண்டுகள் தொடர்ந்து கணினி அறிவியலில் ஆழமான கற்றலுக்கும் ஆராய்ச்சிக்கும் தயாராக இருப்போருக்குப் பொருத்தமானது.", en: "Suits students committed to a 5-year path with deeper CS theory and research depth." },
  }),
  makeProfile({
    code: "CY",
    name: { ta: "சைபர் பாதுகாப்பு (Cyber Security)", en: "Cyber Security" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "கணினி அமைப்புகள், நெட்வொர்க்குகள் மற்றும் தரவை சைபர் தாக்குதல்களிலிருந்து பாதுகாப்பதற்கான கொள்கைகள் மற்றும் தொழில்நுட்பங்களைக் கற்பிக்கும் துறை.", en: "Focuses on protecting networks, software, devices, and data from cyber threats and vulnerabilities." },
    typicalSubjects: { ta: "நெட்வொர்க்குகள், குறியாக்கவியல் (Cryptography), இயக்க முறைமைப் பாதுகாப்பு, நெறிமுறை ஹேக்கிங் அடிப்படை, கிளவுட் பாதுகாப்பு.", en: "Networking, cryptography, OS security, secure coding, ethical hacking concepts, and cloud security." },
    foundationalEmphasis: { ta: "கணிதம்/தர்க்கம் (உயர்), இயற்பியல் (குறைவு), கணினி/நெட்வொர்க் (மிக உயர்).", en: "Maths/logic (high), physics (low), computing/networking (very high)." },
    labsAndProjects: { ta: "நெட்வொர்க் பாதுகாப்பு, பாதிப்புப் பகுப்பாய்வு (Vulnerability Testing) மற்றும் பாதுகாப்பான செயலி வடிவமைப்பு.", en: "Network security labs, vulnerability assessment exercises, and secure app projects." },
    industrySectors: { ta: "வங்கி/நிதி, IT சேவைகள், கிளவுட், தொலைத்தொடர்பு மற்றும் அரசுப் பாதுகாப்புப் பிரிவுகள்.", en: "Banking/finance, IT services, cloud providers, telecom, and public-sector security." },
    careerPathways: { ta: "SOC Analyst, Security Engineer, Application Security, Network Administrator.", en: "SOC Analyst, Security Engineer, Application Security, Network Administrator." },
    higherStudies: { ta: "M.Tech/MS (Cyber Security, Information Security), GATE (CS).", en: "M.Tech/MS (Cyber Security, Information Security), GATE (CS)." },
    emergingTech: { ta: "Zero-Trust Architecture, AI-Assisted Threat Detection, Cloud-Native Security.", en: "Zero-trust architecture, AI-assisted threat detection, cloud-native security." },
    matchingInterests: { ta: "கணினி நெட்வொர்க்குகள், தர்க்கச் சிக்கல்கள் மற்றும் அமைப்புகளைப் பாதுகாப்பதில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits detail-oriented learners curious about networks, systems internals, and digital defense." },
  }),
  makeProfile({
    code: "IB",
    name: { ta: "தொழிலக உயிரித் தொழில்நுட்பம் (Industrial Biotechnology)", en: "Industrial Biotechnology" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "உயிரியல் செயல்முறைகள் மற்றும் பொறியியல் கொள்கைகளைப் பயன்படுத்தி மருந்துகள், உணவு, என்சைம்கள் மற்றும் உயிரிப் பொருட்களைத் தொழிலக அளவில் உருவாக்கும் துறை.", en: "Applies biology and bioprocess engineering to produce pharmaceuticals, enzymes, bio-materials, and sustainable products at industrial scale." },
    typicalSubjects: { ta: "நுண்ணுயிரியல், உயிர்வேதியியல், Bioprocess Engineering, நொதித்தல் தொழில்நுட்பம் (Fermentation), மரபியல் பொறியியல்.", en: "Microbiology, biochemistry, bioprocess engineering, fermentation technology, and molecular biology." },
    foundationalEmphasis: { ta: "கணிதம் (மிதமான), இயற்பியல்/வேதியியல்/உயிரியல் (உயர்), கணினி/தரவு (குறைவு–மிதமான).", en: "Maths (moderate), chemistry/biology (high), computing/data (low–moderate)." },
    labsAndProjects: { ta: "Bioreactor, நுண்ணுயிரி ஆய்வகங்கள், தயாரிப்புச் சுத்திகரிப்பு (Downstream Processing).", en: "Bioreactor operation, microbiology labs, and downstream purification projects." },
    industrySectors: { ta: "மருந்துத் துறை (Pharma), உயிரி-உற்பத்தி, உணவுத் தொழில்நுட்பம், சுற்றுச்சூழல் பொறியியல்.", en: "Pharmaceuticals, biomanufacturing, food tech, and environmental engineering." },
    careerPathways: { ta: "Bioprocess Engineer, Quality Control/Assurance, R&D Associate, Clinical Data Roles.", en: "Bioprocess Engineer, QC/QA Engineer, R&D Associate, Life-Science Operations." },
    higherStudies: { ta: "M.Tech/MS (Biotechnology, Bioprocess, Bioinformatics), GATE (BT).", en: "M.Tech/MS (Biotechnology, Bioprocess, Bioinformatics), GATE (BT)." },
    emergingTech: { ta: "Bioinformatics, Synthetic Biology, Sustainable Bioprocessing.", en: "Bioinformatics, synthetic biology, sustainable bioprocessing." },
    matchingInterests: { ta: "உயிரியல், வேதியியல் மற்றும் ஆய்வகப் பரிசோதனைகளில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students who love biology, chemistry, and lab-based product engineering." },
  }),
  makeProfile({
    code: "GI",
    name: { ta: "புவித் தகவலியல் (Geo Informatics)", en: "Geo Informatics" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "செயற்கைக்கோள் படங்கள், GIS வரைபடங்கள், GPS/GNSS மற்றும் இடஞ்சார்ந்த தரவுகளைப் பயன்படுத்தி நிலம், நகரத் திட்டமிடல் மற்றும் சுற்றுச்சூழலைப் பகுப்பாய்வு செய்யும் துறை.", en: "Uses satellite remote sensing, GIS mapping, GNSS, and spatial data analytics for urban planning, water, agriculture, and disaster management." },
    typicalSubjects: { ta: "நில அளவீடு, Remote Sensing, GIS, Cartography, இடஞ்சார்ந்த தரவுத்தளங்கள் மற்றும் படச் செயலாக்கம்.", en: "Surveying, remote sensing, GIS, cartography, spatial databases, and image processing." },
    foundationalEmphasis: { ta: "கணிதம் (மிதமான–உயர்), இயற்பியல்/புவியியல் (மிதமான), கணினி/தரவு (மிதமான–உயர்).", en: "Maths (moderate–high), physics/earth science (moderate), computing/data (moderate–high)." },
    labsAndProjects: { ta: "GIS மென்பொருள் ஆய்வகங்கள், செயற்கைக்கோள் படப் பகுப்பாய்வு, கள அளவீடு.", en: "GIS software labs, satellite imagery analysis, and field surveying projects." },
    industrySectors: { ta: "நகரத் திட்டமிடல், சுற்றுச்சூழல் ஆலோசனை, அரசுப் புவியியல் முகமைகள், வேளாண்மைத் தொழில்நுட்பம்.", en: "Urban planning, environmental consulting, mapping/geospatial firms, and agri-tech." },
    careerPathways: { ta: "GIS Analyst, Remote Sensing Specialist, Geospatial Developer, Urban Data Planner.", en: "GIS Analyst, Remote Sensing Specialist, Geospatial Developer, Urban Data Planner." },
    higherStudies: { ta: "M.Tech/MS (Geomatics, Remote Sensing, Urban Planning), GATE.", en: "M.Tech/MS (Geomatics, Remote Sensing, Urban Planning), GATE." },
    emergingTech: { ta: "Drone Mapping/LiDAR, GeoAI, Climate Monitoring Systems.", en: "Drone mapping/LiDAR, GeoAI, climate monitoring systems." },
    matchingInterests: { ta: "வரைபடங்கள், சுற்றுச்சூழல், செயற்கைக்கோள் தொழில்நுட்பம் மற்றும் தரவுப் பகுப்பாய்வில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students fascinated by maps, satellite tech, environment, and spatial data." },
  }),
  makeProfile({
    code: "CA",
    name: { ta: "CSE (செயற்கை நுண்ணறிவு)", en: "Computer Science and Engineering (Artificial Intelligence)" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "கணினி அறிவியல் அடிப்படைப் பாடங்களுடன் செயற்கை நுண்ணறிவுச் சிறப்புப் பாடங்களை இணைக்கும் படிப்பு.", en: "Combines core computer science engineering with dedicated specialization in artificial intelligence." },
    typicalSubjects: { ta: "நிரலாக்கம், வழிமுறைகள், DBMS, OS, இயந்திரக் கற்றல், AI அமைப்புகள் மற்றும் தரவுப் பகுப்பாய்வு.", en: "Programming, algorithms, DBMS, OS, machine learning, AI systems, and data analytics." },
    foundationalEmphasis: { ta: "கணிதம் (உயர்), இயற்பியல் (குறைவு), நிரலாக்கம் (மிக உயர்).", en: "Maths (high), physics (low), programming (very high)." },
    labsAndProjects: { ta: "மென்பொருள் உருவாக்கம் மற்றும் AI மாதிரிப் பயிற்சி ஆய்வகங்கள்.", en: "Software engineering and applied AI modeling labs." },
    industrySectors: { ta: "மென்பொருள், AI தயாரிப்பு நிறுவனங்கள், நிதி/சுகாதாரத் தொழில்நுட்பம்.", en: "Software, AI product firms, FinTech, and health-tech." },
    careerPathways: { ta: "Software Developer, AI/ML Engineer, Data Engineer.", en: "Software Developer, AI/ML Engineer, Data Engineer." },
    higherStudies: { ta: "M.Tech/MS (CS, AI, Data Science), GATE (CS/DA).", en: "M.Tech/MS (CS, AI, Data Science), GATE (CS/DA)." },
    emergingTech: { ta: "Applied GenAI, Autonomous Agents, Edge Inference.", en: "Applied GenAI, autonomous agents, edge inference." },
    matchingInterests: { ta: "நிரலாக்கமும் AI பயன்பாடுகளும் இணைந்த சிக்கல்களைத் தீர்க்க விரும்புவோருக்குப் பொருத்தமானது.", en: "Suits learners interested in both software fundamentals and applied AI." },
  }),
  makeProfile({
    code: "AO",
    name: { ta: "விண்வெளிப் பொறியியல் (Aerospace Engineering)", en: "Aerospace Engineering" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "வான்வெளி (Aeronautics) மற்றும் விண்வெளி (Astronautics — செயற்கைக்கோள்/ராக்கெட்) அமைப்புகளை உள்ளடக்கிய பொறியியல் துறை.", en: "Covers both aeronautical (aircraft) and astronautical (spacecraft, launch vehicles, satellites) engineering." },
    typicalSubjects: { ta: "காற்றியக்கவியல், சுற்றுப்பாதை இயக்கவியல் (Orbital Mechanics), உந்துவிசை, விண்வெளிக் கட்டமைப்புகள் மற்றும் கட்டுப்பாட்டு அமைப்புகள்.", en: "Aerodynamics, orbital mechanics, propulsion, spacecraft structures, and flight control systems." },
    foundationalEmphasis: { ta: "கணிதம் (மிக உயர்), இயற்பியல் (மிக உயர்), சிமுலேஷன்/கணினி (மிதமான).", en: "Maths (very high), physics (very high), simulation/computing (moderate)." },
    labsAndProjects: { ta: "காற்றியக்க/கட்டமைப்பு ஆய்வகங்கள், செயற்கைக்கோள்/ராக்கெட் மாதிரி மற்றும் கட்டுப்பாட்டுத் திட்டங்கள்.", en: "Aero/structures labs, small-satellite/rocketry concepts, and control simulation projects." },
    industrySectors: { ta: "விண்வெளி/செயற்கைக்கோள், பாதுகாப்பு, விமானப் போக்குவரத்து மற்றும் துல்லிய இயந்திரவியல்.", en: "Space systems, defence, aviation, and precision mechanical engineering." },
    careerPathways: { ta: "Propulsion/Structures Engineer, Simulation Analyst, Satellite Systems Support.", en: "Propulsion/Structures Engineer, Simulation Analyst, Satellite Systems Engineer." },
    higherStudies: { ta: "M.Tech/MS (Aerospace, Space Tech), GATE (AE).", en: "M.Tech/MS (Aerospace, Space Tech), GATE (AE)." },
    emergingTech: { ta: "Small Satellites (CubeSats), Reusable Launch Systems, Space Robotics.", en: "Small satellites (CubeSats), reusable launch concepts, space robotics." },
    matchingInterests: { ta: "விண்வெளி, ராக்கெட், விமான அறிவியல் மற்றும் கடுமையான இயற்பியல் கணிதத்தில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students passionate about flight, space science, and deep physics/math modeling." },
  }),
  makeProfile({
    code: "EA",
    name: { ta: "ECE (மேம்பட்ட தகவல் தொடர்பு தொழில்நுட்பம்)", en: "ECE (Advanced Communication Technology)" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "அடிப்படை மின்னணுவியலுடன் நவீன கம்பியில்லாத் தொடர்பு (5G/6G), ஒளியிழை மற்றும் RF அமைப்புகளை வலியுறுத்தும் சிறப்புத் துறை.", en: "Builds on core electronics with deeper emphasis on modern wireless (5G/6G), optical, satellite, and RF communication systems." },
    typicalSubjects: { ta: "மின்னணுச் சுற்றுகள், சமிக்ஞை செயலாக்கம், RF/மைக்ரோவேவ், ஆன்டெனாக்கள், ஒளியிழை மற்றும் கம்பியில்லா நெட்வொர்க்குகள்.", en: "Electronic circuits, signal processing, RF/microwave, antennas, optical fiber, and wireless networks." },
    foundationalEmphasis: { ta: "கணிதம் (உயர்), இயற்பியல்/சமிக்ஞைகள் (உயர்), கணினி/உட்பொதிக்கப்பட்ட அமைப்புகள் (மிதமான).", en: "Maths (high), physics/signals (high), computing/embedded systems (moderate)." },
    labsAndProjects: { ta: "தகவல் தொடர்பு, RF/ஆன்டெனா மற்றும் சிமுலேஷன் ஆய்வகங்கள்.", en: "Communication, RF/antenna, and network simulation labs." },
    industrySectors: { ta: "தொலைத்தொடர்பு, நெட்வொர்க்கிங் வன்பொருள், பாதுகாப்புத் தொடர்பு மற்றும் IoT.", en: "Telecom, networking hardware, defence communications, and IoT systems." },
    careerPathways: { ta: "RF/Telecom Engineer, Network Engineer, Embedded Communications Developer.", en: "RF/Telecom Engineer, Network Engineer, Embedded Communications Developer." },
    higherStudies: { ta: "M.E./M.Tech/MS (Communication Systems, RF, Signal Processing), GATE (EC).", en: "M.E./M.Tech/MS (Communication Systems, RF, Signal Processing), GATE (EC)." },
    emergingTech: { ta: "5G/6G Networks, Satellite Broadband, Software-Defined Radio.", en: "5G/6G networks, satellite broadband, software-defined radio." },
    matchingInterests: { ta: "கம்பியில்லாத் தொடர்பு, சிக்னல்கள் மற்றும் நெட்வொர்க் வன்பொருளில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students interested in wireless connectivity, signals, and telecom hardware." },
  }),
  makeProfile({
    code: "MT",
    name: { ta: "உலோகவியல் பொறியியல் (Metallurgical Engineering)", en: "Metallurgical Engineering" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "உலோகங்களைப் பிரித்தெடுத்தல், கலப்பு உலோகங்கள் (Alloys), வெப்பச் சிகிச்சை, அரிப்புத் தடுப்பு மற்றும் பொருட்களின் வலிமை/நுண்கட்டமைப்பைக் கற்கும் துறை.", en: "Studies metal extraction, alloys, heat treatment, corrosion protection, casting, welding, and material microstructure." },
    typicalSubjects: { ta: "பொருள் அறிவியல், உலோகவியல் வெப்ப இயக்கவியல், வார்ப்பு மற்றும் வெல்டிங், சோதனை முறைகள் மற்றும் அரிப்புப் பொறியியல்.", en: "Physical metallurgy, thermodynamics, foundry & welding, materials characterization, and corrosion engineering." },
    foundationalEmphasis: { ta: "வேதியியல் (உயர்), இயற்பியல் (உயர்), கணிதம் (மிதமான).", en: "Chemistry (high), physics (high), maths (moderate)." },
    labsAndProjects: { ta: "நுண்ணோக்கி/உலோக ஆய்வு, வெப்பச் சிகிச்சை மற்றும் வலிமை சோதனை ஆய்வகங்கள்.", en: "Metallography, heat-treatment, destructive/non-destructive testing (NDT) labs." },
    industrySectors: { ta: "எஃகு/உலோகத் தொழிற்சாலை, வாகனம், விண்வெளி, கப்பல் மற்றும் பாதுகாப்பு.", en: "Steel/metalworks, automotive, aerospace, shipbuilding, defence, and heavy engineering." },
    careerPathways: { ta: "Metallurgist, Quality/NDT Engineer, Welding/Heat-Treatment Engineer, Materials Analyst.", en: "Metallurgical Engineer, Quality/NDT Engineer, Welding Engineer, Materials Analyst." },
    higherStudies: { ta: "M.E./M.Tech/MS (Materials Science, Metallurgy), GATE (MT).", en: "M.E./M.Tech/MS (Materials Science, Metallurgy), GATE (MT)." },
    emergingTech: { ta: "Lightweight EV Alloys, Additive Manufacturing Powders, Smart Composites.", en: "Lightweight EV alloys, metal additive manufacturing powders, advanced composites." },
    matchingInterests: { ta: "பொருட்களின் வலிமை, வேதியியல்/இயற்பியல் ஆய்வு மற்றும் கனரக உற்பத்தியில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students curious about metals, materials science, and manufacturing durability." },
  }),
  makeProfile({
    code: "MB",
    name: { ta: "இயந்திரவியல் (வாகனப் பொறியியல் சிறப்பு)", en: "Mechanical Engineering (Automobile)" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "இயந்திரவியல் அடிப்படைகளுடன் வாகன எஞ்சின்கள், மின்சார வாகனங்கள் (EV), டிரைவ்டிரெய்ன் மற்றும் பாதுகாப்பு அமைப்புகளில் கவனம் செலுத்தும் துறை.", en: "Pairs core mechanical engineering with vehicle dynamics, engines, EV powertrains, chassis design, and automotive safety." },
    typicalSubjects: { ta: "இயந்திரவியல், வெப்ப இயக்கவியல், வாகன இயக்கவியல், மின்சார/கலப்பின வாகனங்கள் மற்றும் CAD/CAE.", en: "Mechanics, thermodynamics, vehicle dynamics, EV/hybrid powertrains, chassis systems, and CAD/CAE." },
    foundationalEmphasis: { ta: "இயற்பியல்/இயந்திரவியல் (உயர்), கணிதம் (மிதமான–உயர்), கணினி/CAD (மிதமான).", en: "Physics/mechanics (high), maths (moderate–high), CAD/simulation (moderate)." },
    labsAndProjects: { ta: "வாகனப் பணிமனை, எஞ்சின்/EV சோதனை மற்றும் CAD மாதிரித் திட்டங்கள்.", en: "Automotive workshop, engine/EV diagnostic labs, and chassis/CAD design projects." },
    industrySectors: { ta: "வாகன உற்பத்தி (OEM), EV ஸ்டார்ட்அப்கள், உதிரிபாகத் தொழில் மற்றும் போக்குவரத்து.", en: "Automotive OEMs, EV companies, Tier-1 component suppliers, and mobility testing." },
    careerPathways: { ta: "Automotive Design Engineer, EV Powertrain Engineer, Testing/R&D Engineer, Service Operations.", en: "Design Engineer, EV Powertrain Engineer, Testing/Validation Engineer, Manufacturing Engineer." },
    higherStudies: { ta: "M.E./M.Tech (Automotive, Thermal, EV Systems), GATE (ME).", en: "M.E./M.Tech (Automotive, Thermal, EV Systems), GATE (ME)." },
    emergingTech: { ta: "Battery Thermal Management, ADAS Sensors, Lightweight Chassis, Connected Vehicles.", en: "Battery thermal management, ADAS sensors, lightweight chassis, connected vehicles." },
    matchingInterests: { ta: "வாகனங்கள், இயந்திர அமைப்புகள் மற்றும் EV தொழில்நுட்பத்தில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students passionate about vehicles, mechanical systems, and EV mobility." },
  }),
  makeProfile({
    code: "RP",
    name: { ta: "ரப்பர் மற்றும் பிளாஸ்டிக் தொழில்நுட்பம்", en: "Rubber and Plastic Technology" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "பாலிமர் அறிவியல், ரப்பர்/டயர் உற்பத்தி, பிளாஸ்டிக் வார்ப்பு (Moulding) மற்றும் கூட்டுப்பொருள் (Composites) தயாரிப்பைக் கற்கும் சிறப்புத் துறை.", en: "Focuses on polymer science, rubber/tyre compounding, plastic processing/moulding, recycling, and composite materials." },
    typicalSubjects: { ta: "பாலிமர் வேதியியல், ரப்பர் கலவை, ஊசி/ஊது வார்ப்பு (Injection/Blow Moulding), அச்சு வடிவமைப்பு மற்றும் சோதனை.", en: "Polymer chemistry, rubber compounding, injection/blow moulding, mould design, and material testing." },
    foundationalEmphasis: { ta: "வேதியியல் (உயர்), இயற்பியல்/பொருட்கள் (மிதமான–உயர்), கணிதம் (மிதமான).", en: "Chemistry (high), physics/materials (moderate–high), maths (moderate)." },
    labsAndProjects: { ta: "பாலிமர் செயலாக்கம், ரப்பர் சோதனை மற்றும் அச்சு CAD ஆய்வகங்கள்.", en: "Polymer processing, rubber compounding/testing, and mould design CAD labs." },
    industrySectors: { ta: "டயர், வாகன உதிரிபாகங்கள், மருத்துவப் பாலிமர்கள், பேக்கேஜிங் மற்றும் மறுசுழற்சி.", en: "Tyre & automotive seals, medical polymers, packaging, and sustainable recycling." },
    careerPathways: { ta: "Polymer Process Engineer, Compounding Specialist, Mould Design Engineer, Quality Engineer.", en: "Polymer Process Engineer, Compounding Engineer, Mould Designer, Quality Assurance Engineer." },
    higherStudies: { ta: "M.Tech/MS (Polymer Science, Materials Engineering), GATE (XE/CH).", en: "M.Tech/MS (Polymer Science, Materials Engineering), GATE (XE/CH)." },
    emergingTech: { ta: "Bio-degradable Polymers, Circular Plastics Recycling, Aerospace Composites.", en: "Biodegradable polymers, closed-loop recycling, aerospace composites." },
    matchingInterests: { ta: "வேதியியல், பொருள் செயலாக்கம் மற்றும் தொழில்துறை உற்பத்தியில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students interested in applied chemistry, industrial materials, and manufacturing." },
  }),
  makeProfile({
    code: "PT",
    name: { ta: "அச்சு மற்றும் பேக்கேஜிங் தொழில்நுட்பம்", en: "Printing and Packaging Technology" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "நவீன அச்சு முறைகள், உணவு/மருந்துப் பாதுகாப்புப் பேக்கேஜிங் வடிவமைப்பு, வண்ண அறிவியல் மற்றும் விநியோகத் தரம் ஆகியவற்றைக் கற்கும் துறை.", en: "Covers modern printing technologies, protective/sustainable packaging design for food & pharma, color management, and converting." },
    typicalSubjects: { ta: "அச்சுச் செயல்முறைகள், பேக்கேஜிங் பொருட்கள், வண்ண அறிவியல், CAD வடிவமைப்பு மற்றும் தரச் சோதனை.", en: "Print processes, packaging materials, color science, structural CAD, and shelf-life/quality testing." },
    foundationalEmphasis: { ta: "வேதியியல்/பொருட்கள் (மிதமான–உயர்), இயற்பியல்/கலை வடிவமைப்பு (மிதமான), கணிதம் (மிதமான).", en: "Chemistry/materials (moderate–high), physics/design (moderate), maths (moderate)." },
    labsAndProjects: { ta: "அச்சு இயந்திரம், பேக்கேஜிங் சோதனை மற்றும் டிஜிட்டல் வடிவமைப்பு ஆய்வகங்கள்.", en: "Print press, packaging drop/barrier testing, and graphic/structural CAD labs." },
    industrySectors: { ta: "FMCG, உணவு மற்றும் மருந்து பேக்கேஜிங், மின்-வணிகம் மற்றும் வெளியீட்டுத் தொழில்.", en: "FMCG, food & pharma packaging, e-commerce logistics, and commercial printing." },
    careerPathways: { ta: "Packaging Engineer, Print Production Manager, Color/Quality Specialist, Sustainability Analyst.", en: "Packaging Engineer, Print Production Engineer, Quality Specialist, Sustainable Packaging Analyst." },
    higherStudies: { ta: "M.Tech/M.Des (Packaging, Industrial Design), MBA (Operations/Supply Chain).", en: "M.Tech/M.Des (Packaging, Industrial Design), MBA (Operations)." },
    emergingTech: { ta: "Smart/RFID Packaging, Eco-friendly Barrier Films, 3D Printed Electronics.", en: "Smart/RFID packaging, eco-barrier films, printed electronics." },
    matchingInterests: { ta: "வடிவமைப்பு, பொருள் அறிவியல் மற்றும் நுகர்வோர்/மருந்துத் துறைகளில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students who enjoy applied design, materials, and consumer/pharma product engineering." },
  }),
  makeProfile({
    code: "IE",
    name: { ta: "தொழில்துறை பொறியியல் (Industrial Engineering)", en: "Industrial Engineering" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "மக்கள், பொருட்கள், நேரம், தரவு மற்றும் இயந்திரங்களை இணைத்து தொழிற்சாலை மற்றும் சேவை அமைப்புகளின் திறனை மேம்படுத்தும் துறை.", en: "Optimizes complex systems involving people, processes, materials, time, and data across manufacturing and service sectors." },
    typicalSubjects: { ta: "செயல்பாட்டு ஆராய்ச்சி (OR), விநியோகச் சங்கிலி, பணிச்சூழலியல், தரக் கட்டுப்பாடு, புள்ளியியல் மற்றும் தரவுப் பகுப்பாய்வு.", en: "Operations research, supply chain management, ergonomics, quality control, statistics, and simulation." },
    foundationalEmphasis: { ta: "கணிதம்/புள்ளியியல் (உயர்), பகுப்பாய்வு/கணினி (மிதமான–உயர்), இயற்பியல் (மிதமான).", en: "Maths/statistics (high), analytics/computing (moderate–high), physics (moderate)." },
    labsAndProjects: { ta: "உற்பத்தித் திட்டமிடல், சிமுலேஷன், பணிச்சூழலியல் மற்றும் தர மேம்பாட்டுத் திட்டங்கள்.", en: "Work-study, discrete-event simulation, ergonomics, and lean process optimization projects." },
    industrySectors: { ta: "உற்பத்தி, லாஜிஸ்டிக்ஸ், விநியோகச் சங்கிலி, ஆலோசனை (Consulting), மருத்துவமனை மற்றும் வங்கி.", en: "Manufacturing, logistics, supply chain, consulting, healthcare operations, and banking." },
    careerPathways: { ta: "Industrial Engineer, Supply Chain Analyst, Operations Manager, Lean/Quality Consultant.", en: "Industrial Engineer, Supply Chain Analyst, Operations/Lean Consultant, Process Analyst." },
    higherStudies: { ta: "M.Tech/MS (IE/OR, Analytics), GATE (PI/XE), MBA (Operations).", en: "M.Tech/MS (IE/OR, Data Analytics), GATE (PI), MBA (Operations)." },
    emergingTech: { ta: "Supply Chain Digital Twins, AI Demand Forecasting, Smart Warehouse Robotics.", en: "Digital twins, AI demand forecasting, smart warehouse automation." },
    matchingInterests: { ta: "புள்ளியியல், திட்டமிடல், மேலாண்மை மற்றும் அமைப்புகளை மேம்படுத்துவதில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students who love problem-solving, analytics, planning, and blending engineering with management." },
  }),
  makeProfile({
    code: "SF",
    name: { ta: "பாதுகாப்பு மற்றும் தீயணைப்புப் பொறியியல்", en: "Safety and Fire Engineering" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "தொழிற்சாலை பாதுகாப்பு, தீத் தடுப்பு அமைப்புகள், இடர் மதிப்பீடு (Risk Assessment) மற்றும் சுற்றுச்சூழல்/தொழிலாளர் நலப் பாதுகாப்பைக் கற்கும் துறை.", en: "Addresses industrial safety, fire protection systems, hazard/risk assessment, statutory compliance, and disaster prevention." },
    typicalSubjects: { ta: "தீயணைப்புப் பொறியியல், வேதிப் பாதுகாப்பு, இடர் பகுப்பாய்வு, HSE சட்டங்கள் மற்றும் மின்சார/கட்டுமானப் பாதுகாப்பு.", en: "Fire dynamics, chemical/process safety, hazard analysis (HAZOP), HSE law, and construction safety." },
    foundationalEmphasis: { ta: "வேதியியல் (மிதமான–உயர்), இயற்பியல் (மிதமான–உயர்), கணிதம் (மிதமான).", en: "Chemistry (moderate–high), physics (moderate–high), maths (moderate)." },
    labsAndProjects: { ta: "தீத் தடுப்பு உபகரணச் சோதனை, பாதுகாப்புத் தணிக்கை மற்றும் இடர் மாதிரித் திட்டங்கள்.", en: "Fire protection labs, workplace safety audits, and emergency-response modeling." },
    industrySectors: { ta: "எண்ணெய் & எரிவாயு, இரசாயன ஆலைகள், கட்டுமானம், மின் உற்பத்தி, விமான நிலையங்கள் மற்றும் காப்பீடு.", en: "Oil & gas, chemicals, infrastructure/construction, power plants, airports, and insurance." },
    careerPathways: { ta: "HSE/EHS Engineer, Fire Protection Engineer, Risk & Compliance Officer, Safety Auditor.", en: "HSE/EHS Engineer, Fire Protection Engineer, Process Safety Analyst, Safety Auditor." },
    higherStudies: { ta: "M.Tech (Industrial Safety, Environmental Engg), NEBOSH/professional safety certifications.", en: "M.Tech (Industrial Safety, Environmental Engg), international HSE certifications." },
    emergingTech: { ta: "IoT Gas/Smoke Detection, Drone Hazard Inspection, Predictive Safety Analytics.", en: "IoT hazard sensing, drone inspection, predictive safety analytics." },
    matchingInterests: { ta: "பாதுகாப்பு, விதிமுறைகள், ஆலை நிர்வாகம் மற்றும் உயிர்/சுற்றுச்சூழல் பாதுகாப்பில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students motivated by workplace safety, risk prevention, and industrial engineering operations." },
  }),
  makeProfile({
    code: "CR",
    name: { ta: "மண்பாண்ட மற்றும் பீங்கான் தொழில்நுட்பம் (Ceramic Tech)", en: "Ceramic Technology" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "பீங்கான், கண்ணாடி, வெப்பத் தடுப்புப் பொருட்கள் (Refractories) மற்றும் மின்னணு/மருத்துவச் சிறப்பு பீங்கான்களைக் கற்கும் துறை.", en: "Covers industrial ceramics, glass, refractories, bioceramics, and high-temperature electronic/energy ceramic materials." },
    typicalSubjects: { ta: "சூளைத் தொழில்நுட்பம், பீங்கான் வேதியியல், கண்ணாடி மற்றும் வெப்பத் தடுப்புப் பொருட்கள், மின்னணு பீங்கான்கள்.", en: "Kiln/furnace tech, ceramic chemistry, glass & refractories, electro-ceramics, and material testing." },
    foundationalEmphasis: { ta: "வேதியியல் (உயர்), இயற்பியல் (மிதமான–உயர்), கணிதம் (மிதமான).", en: "Chemistry (high), physics (moderate–high), maths (moderate)." },
    labsAndProjects: { ta: "வெப்பச் செயலாக்கம், பீங்கான் தயாரிப்பு மற்றும் XRD/வலிமை சோதனை ஆய்வகங்கள்.", en: "High-temperature sintering, ceramic fabrication, and physical/thermal characterization labs." },
    industrySectors: { ta: "ஓடுகள்/கண்ணாடி, எஃகு/சிமெண்ட் (Refractories), குறைக்கடத்தி/மின்னணு மற்றும் மருத்துவ உள்வைப்புகள்.", en: "Tiles & glass, steel/cement refractories, electronics/semiconductors, and biomedical implants." },
    careerPathways: { ta: "Process Engineer, Refractory/Glass Specialist, Materials R&D Engineer, Quality Engineer.", en: "Ceramic Process Engineer, Refractories Specialist, Materials R&D Engineer, Quality Analyst." },
    higherStudies: { ta: "M.Tech/MS (Materials Science, Ceramic Engg), GATE (XE/MT).", en: "M.Tech/MS (Materials Science, Ceramic Engg), GATE (XE/MT)." },
    emergingTech: { ta: "Solid-State Battery Electrolytes, Aerospace Thermal Shields, Bioceramics.", en: "Solid-state battery ceramics, thermal shields, biocompatible implants." },
    matchingInterests: { ta: "வேதியியல், பொருள் அறிவியல் மற்றும் உயர் வெப்பநிலை தொழில்துறையில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students curious about inorganic chemistry, advanced materials, and energy hardware." },
  }),
  makeProfile({
    code: "LE",
    name: { ta: "தோல் தொழில்நுட்பம் (Leather Technology)", en: "Leather Technology" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "சுற்றுச்சூழல் பாதுகாப்புடன் கூடிய தோல் பதனிடுதல், காலணி/ஆடை வடிவமைப்பு, வேதியியல் செயல்முறை மற்றும் கழிவுநீர் மேலாண்மையைக் கற்கும் துறை.", en: "Combines eco-conscious tanning chemistry, footwear/goods design, testing, and effluent-treatment engineering." },
    typicalSubjects: { ta: "தோல் வேதியியல், பதனிடும் செயல்முறைகள், காலணி வடிவமைப்பு, சுற்றுச்சூழல் மேலாண்மை மற்றும் தரக் கட்டுப்பாடு.", en: "Leather chemistry, tanning processes, footwear/goods engineering, effluent control, and quality testing." },
    foundationalEmphasis: { ta: "வேதியியல் (உயர்), உயிரியல்/சுற்றுச்சூழல் (மிதமான), கணிதம் (மிதமான).", en: "Chemistry (high), environmental/bio-science (moderate), maths (moderate)." },
    labsAndProjects: { ta: "பதனிடும் ஆய்வகம், வேதியியல் பகுப்பாய்வு மற்றும் வடிவமைப்புத் திட்டங்கள்.", en: "Tanning pilot labs, chemical/physical testing, and footwear CAD design." },
    industrySectors: { ta: "தமிழ்நாடு தோல்/காலணி ஏற்றுமதி மையங்கள், ஃபேஷன் பொருட்கள் மற்றும் சுற்றுச்சூழல் தொழில்நுட்பம்.", en: "TN leather/footwear export hubs, luxury goods, chemical suppliers, and eco-tanning R&D." },
    careerPathways: { ta: "Process Technologist, Footwear Design/Production Engineer, Quality/Compliance Manager, ETP Specialist.", en: "Process Technologist, Production/Design Engineer, Compliance/Quality Lead, ETP Specialist." },
    higherStudies: { ta: "M.Tech (Leather/Chemical/Environmental Tech), MBA (Export/Supply Chain).", en: "M.Tech (Leather/Environmental Tech), MBA (International Business/Operations)." },
    emergingTech: { ta: "Waterless/Chrome-Free Tanning, Bio-based Alternatives, Circular Wastewater Systems.", en: "Chrome-free tanning, bio-based materials, zero-liquid-discharge wastewater systems." },
    matchingInterests: { ta: "வேதியியல், சுற்றுச்சூழல் மேலாண்மை மற்றும் உற்பத்தி/ஏற்றுமதித் துறையில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students interested in applied chemistry, sustainable manufacturing, and design." },
  }),
  makeProfile({
    code: "PM",
    name: { ta: "மருந்துத் தொழில்நுட்பம் (Pharmaceutical Tech)", en: "Pharmaceutical Technology" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "மருந்து தயாரிப்பு செயல்முறை, உயிரி-மருந்து பொறியியல், தரக் கட்டுப்பாடு மற்றும் ஒழுங்குமுறை விதிமுறைகளைக் கற்கும் துறை.", en: "Bridges chemical/bio-engineering with drug formulation, bioprocessing, pharmaceutical QA/QC, and regulatory manufacturing." },
    typicalSubjects: { ta: "மருந்து வேதியியல், மருந்து உருவாக்கம், உயிரிச் செயல்முறை, தரக் கட்டுப்பாடு (QA/QC) மற்றும் GMP விதிகள்.", en: "Medicinal chemistry, drug formulation, bioprocessing, QA/QC analysis, and GMP regulatory compliance." },
    foundationalEmphasis: { ta: "வேதியியல் (உயர்), உயிரியல் (மிதமான–உயர்), கணிதம் (மிதமான).", en: "Chemistry (high), biology (moderate–high), maths (moderate)." },
    labsAndProjects: { ta: "மருந்து பகுப்பாய்வு, உருவாக்க (Formulation) மற்றும் உயிரிச் செயல்முறை ஆய்வகங்கள்.", en: "Analytical chemistry, formulation, microbiology, and process-scale-up labs." },
    industrySectors: { ta: "மருந்து உற்பத்தி, தடுப்பூசி/உயிரி-மருந்து, மருத்துவ ஆராய்ச்சி (CRO) மற்றும் உணவு/அழகுசாதனத் துறை.", en: "Pharmaceutical manufacturing, vaccines/biologics, CRO/clinical research, and regulatory QA." },
    careerPathways: { ta: "Formulation/Process Engineer, QA/QC Analyst, Regulatory Affairs Associate, Production Lead.", en: "Process/Formulation Engineer, QA/QC Analyst, Regulatory Affairs Associate, Bioprocess Engineer." },
    higherStudies: { ta: "M.Tech/M.Pharm/MS (Biopharma, Chemical Engg), GATE (BT/CH/XL).", en: "M.Tech/MS (Biopharma, Chemical Engg), GATE (BT/CH/XL)." },
    emergingTech: { ta: "mRNA/Biologics Scale-Up, Continuous Pharma Manufacturing, AI Drug Discovery Support.", en: "Biologics scale-up, continuous manufacturing, computational formulation." },
    matchingInterests: { ta: "மருந்து அறிவியல், வேதியியல் மற்றும் சுகாதாரத் தொழில்நுட்பத்தில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students interested in chemistry, healthcare manufacturing, and quality sciences." },
  }),
  makeProfile({
    code: "PA",
    name: { ta: "பிளாஸ்டிக் தொழில்நுட்பம் (Plastic Technology)", en: "Plastic Technology" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "பிளாஸ்டிக் பாலிமர்கள், அச்சு வடிவமைப்பு, ஊசி வார்ப்பு, பொருள் சோதனை மற்றும் சுற்றுச்சூழல் மறுசுழற்சியைக் கற்கும் துறை.", en: "Specializes in plastic materials, tool & mould design, extrusion/injection processing, quality testing, and polymer recycling." },
    typicalSubjects: { ta: "பாலிமர் செயலாக்கம், அச்சு CAD/CAM, பொருள் பண்புகள், பிளாஸ்டிக் சோதனை மற்றும் மறுசுழற்சி.", en: "Polymer processing, mould CAD/CAM, material properties, testing standards, and recycling." },
    foundationalEmphasis: { ta: "வேதியியல் (மிதமான–உயர்), இயற்பியல்/CAD (மிதமான–உயர்), கணிதம் (மிதமான).", en: "Chemistry (moderate–high), physics/CAD (moderate–high), maths (moderate)." },
    labsAndProjects: { ta: "ஊசி வார்ப்பு இயந்திரம், CAD அச்சு வடிவமைப்பு மற்றும் பாலிமர் சோதனை ஆய்வகங்கள்.", en: "Injection moulding, CAD/CAM tooling, and plastic characterization labs." },
    industrySectors: { ta: "வாகனம், மின்னணு உறைகள், மருத்துவச் சாதனங்கள், பேக்கேஜிங் மற்றும் குழாய் உற்பத்தி.", en: "Automotive components, electronics housings, medical plastics, packaging, and recycling." },
    careerPathways: { ta: "Plastic Process Engineer, Mould Design Engineer, Tooling/Quality Engineer, R&D Specialist.", en: "Process Engineer, Tool & Mould Designer, Quality Assurance Engineer, Recycling Specialist." },
    higherStudies: { ta: "M.Tech (Polymer/Plastics Engg, CAD/CAM), GATE (XE/CH).", en: "M.Tech (Polymer/Plastics Engg, CAD/CAM), GATE (XE/CH)." },
    emergingTech: { ta: "Bio-plastics, Chemical Recycling, Lightweight EV Polymer Parts.", en: "Bio-plastics, chemical recycling, lightweight EV polymer composites." },
    matchingInterests: { ta: "அச்சு வடிவமைப்பு, செயல்முறை பொறியியல் மற்றும் பொருள் தயாரிப்பில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students interested in precision tooling, processing, and industrial materials." },
  }),
  makeProfile({
    code: "PP",
    name: { ta: "பெட்ரோலியப் பொறியியல் மற்றும் தொழில்நுட்பம்", en: "Petroleum Engineering and Technology" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "எண்ணெய்/எரிவாயு ஆய்வு, துளையிடுதல், சுத்திகரிப்பு (Refining) மற்றும் ஆற்றல் செயல்முறைகளைக் கற்கும் வேதி-ஆற்றல் சார்ந்த துறை.", en: "Covers upstream exploration/drilling, reservoir basics, downstream refining, petrochemicals, and energy transition processes." },
    typicalSubjects: { ta: "வேதி வெப்ப இயக்கவியல், திரவ இயக்கவியல், சுத்திகரிப்புச் செயல்முறை, நீர்த்தேக்கப் பொறியியல் மற்றும் பாதுகாப்பு.", en: "Thermodynamics, fluid mechanics, refining & petrochemicals, reservoir engineering, and HSE safety." },
    foundationalEmphasis: { ta: "வேதியியல் (உயர்), இயற்பியல்/திரவவியல் (உயர்), கணிதம் (மிதமான–உயர்).", en: "Chemistry (high), physics/fluids (high), maths (moderate–high)." },
    labsAndProjects: { ta: "எரிபொருள் சோதனை, செயல்முறை சிமுலேஷன் மற்றும் பாதுகாப்புத் தணிக்கை ஆய்வகங்கள்.", en: "Fuel characterization, process simulation, and safety engineering labs." },
    industrySectors: { ta: "எண்ணெய் சுத்திகரிப்பு, பெட்ரோகெமிக்கல், LNG/எரிவாயு, ஹைட்ரஜன் மற்றும் ஆற்றல் ஆலோசனை.", en: "Refineries, petrochemicals, gas/LNG infrastructure, green hydrogen, and energy consulting." },
    careerPathways: { ta: "Process/Refining Engineer, Drilling/Field Support, Petrochemical Engineer, Safety Engineer.", en: "Process/Refining Engineer, Field/Operations Engineer, Petrochemical Analyst, HSE Engineer." },
    higherStudies: { ta: "M.Tech/MS (Petroleum/Chemical/Energy Engg), GATE (CH/PE).", en: "M.Tech/MS (Petroleum, Chemical, Energy Transition), GATE (CH/PE)." },
    emergingTech: { ta: "Carbon Capture (CCUS), Green Hydrogen, Energy Transition Refining.", en: "Carbon capture (CCUS), green hydrogen, biofuels & transition refining." },
    matchingInterests: { ta: "வேதியியல், ஆற்றல் துறை மற்றும் பெரிய ஆலைச் செயல்முறைகளில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students interested in energy systems, chemical processing, and large-scale industrial plants." },
  }),
  makeProfile({
    code: "MJ",
    name: { ta: "இயந்திரவியல் மற்றும் ஸ்மார்ட் உற்பத்தி", en: "Mechanical and Smart Manufacturing" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "பாரம்பரிய இயந்திரவியலுடன் Industry 4.0, IoT சென்சார்கள், ரோபாட்டிக்ஸ் மற்றும் தானியங்கித் தொழிற்சாலைத் தொழில்நுட்பத்தை இணைக்கும் துறை.", en: "Combines core mechanical engineering with Industry 4.0 automation, industrial IoT, robotics, and smart factory analytics." },
    typicalSubjects: { ta: "இயந்திர வடிவமைப்பு, CNC/CAD/CAM, மெக்காட்ரானிக்ஸ், தொழில்துறை IoT, ரோபாட்டிக்ஸ் மற்றும் தரக் கட்டுப்பாடு.", en: "Mechanical design, CNC/CAD/CAM, mechatronics, industrial IoT, robotics, and smart quality systems." },
    foundationalEmphasis: { ta: "இயற்பியல்/இயந்திரவியல் (உயர்), கணிதம் (மிதமான–உயர்), கணினி/IoT (மிதமான).", en: "Physics/mechanics (high), maths (moderate–high), computing/IoT (moderate)." },
    labsAndProjects: { ta: "CNC/ரோபாட்டிக்ஸ், சென்சார் தானியக்கம் மற்றும் CAD/CAM ஆய்வகங்கள்.", en: "CNC/robotics, PLC/automation, IoT sensor, and CAD/CAM integration labs." },
    industrySectors: { ta: "வாகன, மின்னணு உற்பத்தி, ரோபாட்டிக்ஸ், விண்வெளி மற்றும் தொழில்துறை தானியக்கம்.", en: "Automotive, electronics assembly, robotics, aerospace, and factory automation." },
    careerPathways: { ta: "Automation Engineer, Smart Manufacturing Engineer, Robotics Integrator, CAD/CAM Engineer.", en: "Smart Manufacturing Engineer, Automation/Robotics Engineer, CAD/CAM Engineer." },
    higherStudies: { ta: "M.Tech (Manufacturing, Robotics, Mechatronics), GATE (ME/PI).", en: "M.Tech (Smart Manufacturing, Robotics, Mechatronics), GATE (ME/PI)." },
    emergingTech: { ta: "Digital Twins, Predictive Maintenance, Collaborative Robots (Cobots).", en: "Digital twins, predictive maintenance, collaborative robots (cobots)." },
    matchingInterests: { ta: "இயந்திரங்களுடன் நவீன ஆட்டோமேஷன் மற்றும் IoT தொழில்நுட்பத்தைக் கற்க விரும்புவோருக்குப் பொருத்தமானது.", en: "Suits students who want mechanical engineering paired with modern factory automation and IoT." },
  }),
  makeProfile({
    code: "MM",
    name: { ta: "இயந்திரவியல் (உற்பத்திப் பொறியியல் சிறப்பு)", en: "Mechanical Engineering (Manufacturing)" },
    reviewStatus: "GENERAL_BRANCH_GUIDANCE",
    overview: { ta: "இயந்திரவியல் அடிப்படைகளுடன் பொருள் உற்பத்தி, வார்ப்பு, CNC இயந்திரவியல் மற்றும் கருவி வடிவமைப்பில் சிறப்புக் கவனம் செலுத்தும் துறை.", en: "Emphasizes precision machining, casting, forming, tooling, CNC manufacturing, and production systems on a mechanical base." },
    typicalSubjects: { ta: "உற்பத்தித் தொழில்நுட்பம், இயந்திர வடிவமைப்பு, மெட்டாலஜி, CNC/CAM மற்றும் தரப் பொறியியல்.", en: "Manufacturing tech, machine design, metrology, CNC/CAM, and quality/lean engineering." },
    foundationalEmphasis: { ta: "இயற்பியல்/இயந்திரவியல் (உயர்), கணிதம் (மிதமான–உயர்), கணினி/CAD (மிதமான).", en: "Physics/mechanics (high), maths (moderate–high), CAD/CAM (moderate)." },
    labsAndProjects: { ta: "பட்டறை, CNC, வார்ப்பு மற்றும் மெட்டாலஜி ஆய்வகங்கள்.", en: "Machining, CNC, foundry/forming, and metrology labs." },
    industrySectors: { ta: "வாகனம், பாதுகாப்பு, கனரக இயந்திரங்கள், மின் உபகரணங்கள் மற்றும் துல்லிய உற்பத்தி.", en: "Automotive, defence, heavy machinery, tooling, and precision component manufacturing." },
    careerPathways: { ta: "Manufacturing Engineer, CNC/CAM Programmer, Quality Engineer, Plant Operations.", en: "Manufacturing Engineer, CNC/Tooling Engineer, Quality Engineer, Operations Lead." },
    higherStudies: { ta: "M.E./M.Tech (Manufacturing, CAD/CAM, Industrial Engg), GATE (ME/PI).", en: "M.E./M.Tech (Manufacturing, CAD/CAM, IE), GATE (ME/PI)." },
    emergingTech: { ta: "Additive Manufacturing, Hybrid Machining, Zero-Defect Smart Inspection.", en: "Additive manufacturing, hybrid machining, vision-based quality inspection." },
    matchingInterests: { ta: "கருவிகள், இயந்திரங்கள் மற்றும் நேரடித் தொழிற்சாலை உற்பத்தியில் ஆர்வம் உள்ளவர்களுக்குப் பொருத்தமானது.", en: "Suits students who prefer practical machinery, precision tooling, and production plants." },
  }),
]);

export const ENRICHED_BRANCH_PROFILES: ReadonlyMap<string, BranchCareerProfile> = new Map(
  ENRICHED_BRANCH_LIST.map((p) => [p.code.toUpperCase(), p])
);

/**
 * Resolves a branch career profile directly or via legitimate funding/medium
 * variant inheritance (e.g., CM -> CS, XM -> ME) — never collapsing distinct
 * specializations silently.
 */
const ENRICHED_SS_TO_BASE: Readonly<Record<string, string>> = Object.freeze({
  CG: "AL", // CSE (AI & ML) (SS) -> AL
  CW: "CB", // CSBS (SS) -> CB
});

export function getBranchCareerProfile(
  programmeCode: string,
  collegeCode?: string
): BranchCareerProfile | null {
  const upper = programmeCode.trim().toUpperCase();
  const direct = ENRICHED_BRANCH_PROFILES.get(upper);
  if (direct) return direct;
  const enrichedBase = ENRICHED_SS_TO_BASE[upper];
  if (enrichedBase) return ENRICHED_BRANCH_PROFILES.get(enrichedBase) ?? null;
  if (collegeCode) {
    const inh = resolveBranchProfileInheritance(collegeCode, upper);
    if (inh?.baseProfileCode && !inh.distinctSpecialization) {
      return ENRICHED_BRANCH_PROFILES.get(inh.baseProfileCode) ?? null;
    }
  }
  return null;
}

export function formatBranchCareerSummary(profile: BranchCareerProfile, language: SupportedLanguage): string {
  const ta = language === "ta";
  if (ta) {
    return `${profile.name.ta}: ${profile.overview.ta} பாடங்கள்: ${profile.typicalSubjects.ta} அடிப்படைத் தேவை: ${profile.foundationalEmphasis.ta} தொழில்துறை: ${profile.industrySectors.ta} பணிவழிகள்: ${profile.careerPathways.ta} மேற்படிப்பு: ${profile.higherStudies.ta} வளரும் தொழில்நுட்பம்: ${profile.emergingTech.ta}`;
  }
  return `${profile.name.en}: ${profile.overview.en} Typical subjects: ${profile.typicalSubjects.en} Emphasis: ${profile.foundationalEmphasis.en} Sectors: ${profile.industrySectors.en} Pathways: ${profile.careerPathways.en} Higher studies: ${profile.higherStudies.en} Emerging tech: ${profile.emergingTech.en}`;
}

export function listEnrichedStandaloneBranchCodes(): readonly string[] {
  return ENRICHED_BRANCH_LIST.map((p) => p.code);
}
