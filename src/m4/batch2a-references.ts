/**
 * General educational learning references for Batch 2A core branches (CB, AL, VL, CA, CY, GI).
 * All codes remain HELD in src/m4/branch-copy.ts; these entries are clearly labelled
 * as general field references backed by Anna University R2025 curriculum documents
 * and do not claim college-specific syllabi, fees, placements, or admission guarantees.
 */

export interface Batch2AGeneralReference {
  readonly code: "CB" | "AL" | "VL" | "CA" | "CY" | "GI";
  readonly evidence: {
    readonly url: string;
    readonly locator: string;
    readonly scope: string;
  };
  readonly scopeCaveat: {
    readonly ta: string;
    readonly en: string;
  };
  readonly copy: {
    readonly ta: string;
    readonly en: string;
  };
}

const r2025Rev1AffiliatedScope =
  "Anna University Regulations 2025 (Revised 1, 2026); non-autonomous affiliated institutions only.";
const r2025AffiliatedScope =
  "Anna University Regulations 2025; non-autonomous affiliated institutions only.";

export const BATCH_2A_GENERAL_REFERENCES: Readonly<Record<string, Batch2AGeneralReference>> = Object.freeze({
  CB: {
    code: "CB",
    evidence: {
      url: "https://cac.annauniv.edu/aidetails/afug_2025_fu%20-%20revision/CSIE/B.E.%20CSBS%20.pdf",
      locator: "PDF pp1–5",
      scope: r2025Rev1AffiliatedScope,
    },
    scopeCaveat: {
      ta: "இது பொதுவான CSBS துறை அறிமுகம்; தன்னாட்சி அல்லது தனிக் கல்லூரிகளின் பாடத்திட்டம், கட்டணம், வேலைவாய்ப்பு ஆகியவற்றை உறுதிப்படுத்தாது.",
      en: "This is a general CSBS field overview; it does not establish any college’s exact syllabus, fees, eligibility rules, or placement outcomes.",
    },
    copy: {
      ta:
        "ஒரு நிறுவனத்தின் சரக்கு, பில்லிங் மற்றும் வாடிக்கையாளர் தேவைகளைக் கண்காணிக்க உதவும் மென்பொருளை உருவாக்குவதாக நினைத்துப் பாருங்கள். கணினித் தொழில்நுட்பத்தையும் வணிக–நிதிப் புரிதலையும் இணைத்துச் சிந்திக்க CSBS உதவுகிறது.\n" +
        "மேற்கோள் காட்டிய R2025 Revised 1 பாடத்திட்டத்தில் நேரியல் இயற்கணிதம், கணினி அமைப்பு (Computer Organization), நிதி மற்றும் செலவுக் கணக்கியல், தரவுத்தள மேலாண்மை (DBMS), Full Stack Web Development, இயக்க முறைமைகள், தரவுக் காட்சிப்படுத்தல் மற்றும் சந்தைப்படுத்தல் ஆராய்ச்சி போன்ற பாடங்கள் உள்ளன.\n" +
        "மென்பொருள் உருவாக்கத்துடன் தரவுப் பகுப்பாய்வு, வணிகத் தீர்வுகள் மற்றும் குழு திட்டங்களில் ஆர்வமுள்ள மாணவர்களுக்கு இது பொருத்தமாக இருக்கலாம்; கல்லூரியின் ஆய்வக வசதிகளைத் தனியாகச் சரிபார்க்கவும்.\n" +
        "எதிர்காலத்தில் மென்பொருள் மேம்பாடு, வணிகப் பகுப்பாய்வு (Business Analytics), தயாரிப்பு மேலாண்மை அல்லது மேற்படிப்பு (M.E./M.Tech./MBA) போன்ற திசைகளை ஆராய உதவும்; ஆனால் எந்த வேலையையும் இது உறுதிப்படுத்தாது.",
      en:
        "Imagine building software for a company to track inventory, billing, and customer demand. Computer Science and Business Systems (CSBS) combines core computing skills with business and financial thinking to solve practical problems.\n" +
        "The cited R2025 Revised 1 curriculum lists linear algebra, computer organization, financial and cost accounting, database management systems, full stack web development, operating systems, data visualization, and marketing research.\n" +
        "This field suits students interested in both programming and how organizations use data and software for decisions; check each college’s lab and project facilities separately.\n" +
        "Possible directions after graduation include software engineering, business or data analysis, IT consulting, or higher studies (M.E./M.Tech./MBA), with zero job or salary guarantees.",
    },
  },
  AL: {
    code: "AL",
    evidence: {
      url: "https://cac.annauniv.edu/aidetails/afug_2025_fu%20-%20revision/CSIE/B.E.%20CSE%20(AI%20&%20ML).pdf",
      locator: "PDF pp1–5",
      scope: `${r2025Rev1AffiliatedScope} (Cited PDF title: B.E. CSE (AI and ML))`,
    },
    scopeCaveat: {
      ta: "மேற்கோள் ஆவணம் இணைப்புக் கல்லூரிகளுக்கான B.E. CSE (AI and ML) பாடத்திட்டமாகும்; தனி AL பிரிவின் பாடத்திட்டம் கல்லூரிக்குக் கல்லூரி மாறுபடலாம்.",
      en: "The cited R2025 PDF is titled B.E. CSE (AI and ML) for affiliated colleges; standalone AL curricula at specific or autonomous institutions may differ.",
    },
    copy: {
      ta:
        "ஒரு கைபேசி தமிழ் பேச்சைப் புரிந்துகொள்வது அல்லது தேவையற்ற செய்திகளைப் பிரித்தறிவது எப்படி என்று யோசியுங்கள். தரவுகளிலிருந்து முறைகளைக் கற்றுக் கொண்டு முடிவுகளுக்கு உதவும் மென்பொருளை AI & ML அறிமுகப்படுத்துகிறது.\n" +
        "மேற்கோள் காட்டிய R2025 Revised 1 பாடத்திட்டத்தில் நேரியல் இயற்கணிதம், நிகழ்தகவு மற்றும் புள்ளியியல், வழிமுறைகள் (Algorithms), தொகுப்பி வடிவமைப்பு, DBMS, Python for Data Science மற்றும் Large Language Models போன்ற பாடங்கள் உள்ளன.\n" +
        "கணிதம், தர்க்கச் சிந்தனை, நிரலாக்கம் மற்றும் தரவுச் சோதனைகளில் ஆர்வமுள்ளவர்களுக்கு இது உதவும்; கல்லூரியின் கணினி ஆய்வக வசதிகளைத் தனியாகச் சரிபார்க்கவும்.\n" +
        "மென்பொருள் உருவாக்கம், இயந்திரக் கற்றல் பொறியியல், தரவு அறிவியல் அல்லது ஆராய்ச்சி/மேற்படிப்பு போன்ற துறைகளை ஆராயலாம்; எந்த வேலைவாய்ப்பும் உத்தரவாதமில்லை.",
      en:
        "Think about how a phone recognizes Tamil speech or flags spam messages. Artificial Intelligence and Machine Learning (AI & ML) studies how software learns patterns from data to support predictions and automation.\n" +
        "The cited R2025 Revised 1 curriculum lists linear algebra, probability and statistics, algorithms, compiler design, database management systems, Python for data science, and large language models.\n" +
        "It suits students curious about mathematics, programming, logic, and testing how training data affects model outputs; check each college’s computing labs separately.\n" +
        "Possible directions include software development, machine learning engineering, data engineering, or postgraduate research, with no placement guarantees.",
    },
  },
  VL: {
    code: "VL",
    evidence: {
      url: "https://cac.annauniv.edu/aidetails/afug_2025_fu/ECE/B.E.%20EE%20(VLSI%20Design%20and%20Tech).pdf",
      locator: "PDF pp1–5",
      scope: `${r2025AffiliatedScope} (Cited PDF title: B.E. Electronics Engineering (VLSI Design and Technology))`,
    },
    scopeCaveat: {
      ta: "மேற்கோள் ஆவணம் B.E. Electronics Engineering (VLSI Design and Technology) பாடத்திட்டமாகும்; குறிப்பிட்ட கல்லூரியின் ECE (VLSI) பாடத்திட்டத்தைத் தனியாகச் சரிபார்க்கவும்.",
      en: "The cited R2025 PDF is titled B.E. Electronics Engineering (VLSI Design and Technology); verify the exact ECE (VLSI) curriculum and lab tools at any chosen college.",
    },
    copy: {
      ta:
        "ஒவ்வொரு கைபேசி அல்லது மடிக்கணினிக்குள்ளும் கோடிக்கணக்கான மின்னணு சுவிட்சுகள் கொண்ட சிறிய சிலிக்கான் சிப் உள்ளது. அந்த சிப்களை வடிவமைத்து, சரிபார்த்துச் சோதிப்பதை VLSI Design அறிமுகப்படுத்துகிறது.\n" +
        "மேற்கோள் காட்டிய R2025 பாடத்திட்டத்தில் Electron Devices, Circuits and Network Analysis, Graph Theory for VLSI Engineers, Digital VLSI Design, Linear Integrated Circuits மற்றும் RTL Design and Verification போன்ற பாடங்கள் உள்ளன.\n" +
        "மின்னணு சுற்றுகள், டிஜிட்டல் தர்க்கம் மற்றும் வன்பொருள் நிரலாக்கத்தில் (HDL) ஆர்வமுள்ள மாணவர்களுக்கு இது பொருத்தமாக இருக்கும்; கல்லூரியின் EDA மென்பொருள் மற்றும் ஆய்வக வசதிகளைத் தனியாகச் சரிபார்க்கவும்.\n" +
        "சிப் வடிவமைப்பு, RTL சரிபார்ப்பு, உட்பொதிக்கப்பட்ட அமைப்புகள் (Embedded Systems) அல்லது மேற்படிப்பு (M.E./M.Tech.) போன்ற திசைகளை ஆராயலாம்; வேலைவாய்ப்பு உத்தரவாதம் இல்லை.",
      en:
        "Inside every phone or laptop is a tiny silicon chip containing millions of electronic switches. VLSI Design and Technology focuses on how integrated circuits and microchips are designed, simulated, and verified.\n" +
        "The cited R2025 curriculum lists electron devices, circuits and network analysis, graph theory for VLSI engineers, digital VLSI design, linear integrated circuits, and RTL design and verification.\n" +
        "This field suits students interested in digital logic, electronics, physics, and hardware description coding; verify each college’s EDA tools and hardware labs separately.\n" +
        "Possible directions include IC/RTL design, verification engineering, embedded hardware, or M.E./M.Tech. studies, without placement promises.",
    },
  },
  CA: {
    code: "CA",
    evidence: {
      url: "https://cac.annauniv.edu/aidetails/afug_2025_fu%20-%20revision/CSIE/B.E.%20CSE%20(Artificial%20Intelligence).pdf",
      locator: "PDF pp1–3",
      scope: r2025Rev1AffiliatedScope,
    },
    scopeCaveat: {
      ta: "மேற்கோள் காட்டிய R2025 Revised 1 ஆவணம் அடிப்படைப் பாடங்களையும் திட்ட நோக்கங்களையும் காட்டுகிறது; மேல் வகுப்பு விருப்பப் பாடங்களும் கல்லூரி வசதிகளும் மாறுபடலாம்.",
      en: "The cited R2025 Revised 1 PDF covers foundational semester structure and outcomes for affiliated colleges; upper-semester electives and campus facilities vary by college.",
    },
    copy: {
      ta:
        "உரையை மொழிபெயர்க்கும் செயலி அல்லது இலையின் படத்திலிருந்து பயிர் நோயைக் கண்டறிய உதவும் செயலியை நினைத்துப் பாருங்கள். கணினி அறிவியலின் அடிப்படைகளுடன் செயற்கை நுண்ணறிவுப் (AI) பயன்பாடுகளை CSE (AI) இணைக்கிறது.\n" +
        "மேற்கோள் காட்டிய R2025 Revised 1 ஆவணத்தில் Applied Calculus, Linear Algebra, Digital Principles and Computer Organization, Basic Electrical and Electronics Engineering ஆகிய அடிப்படைப் பாடங்களும் நிகழ்நேர மென்பொருள் மற்றும் AI சார்ந்த கற்றல் நோக்கங்களும் உள்ளன.\n" +
        "நிரலாக்கம், கணிதம் மற்றும் அறிவார்ந்த மென்பொருள் செயலிகளை உருவாக்குவதில் ஆர்வமுள்ள மாணவர்களுக்கு இது பொருத்தமாக இருக்கும்; கல்லூரியின் AI ஆய்வக வசதிகளைத் தனியாகச் சரிபார்க்கவும்.\n" +
        "மென்பொருள் மேம்பாடு, AI பயன்பாட்டுப் பொறியியல், தரவுப் பகுப்பாய்வு அல்லது மேற்படிப்பு போன்ற துறைகளை ஆராய உதவும்; எந்த வேலையையும் உறுதிப்படுத்தாது.",
      en:
        "Think of an app that translates text or helps detect crop disease from a leaf photo. CSE (Artificial Intelligence) builds core computer science foundations alongside intelligent software problem-solving.\n" +
        "The cited R2025 Revised 1 document lists foundational subjects including applied calculus, linear algebra, digital principles and computer organization, and basic electrical and electronics engineering, along with software and AI engineering outcomes.\n" +
        "It suits students interested in coding, mathematics, and building practical software applications; check each college’s upper-semester AI courses and labs separately.\n" +
        "Possible directions include software engineering, applied AI development, data systems, or higher studies, with no job guarantees.",
    },
  },
  CY: {
    code: "CY",
    evidence: {
      url: "https://cac.annauniv.edu/aidetails/afug_2025_fu/CSIE/B.E.CSE%20(Cyber%20Sec).pdf",
      locator: "PDF pp1–5",
      scope: `${r2025AffiliatedScope} (Cited PDF title: B.E. CSE (Cyber Security))`,
    },
    scopeCaveat: {
      ta: "மேற்கோள் ஆவணம் இணைப்புக் கல்லூரிகளுக்கான B.E. CSE (Cyber Security) பாடத்திட்டமாகும்; தனி CY பிரிவின் பாடத்திட்டத்தைக் கல்லூரியில் சரிபார்க்கவும்.",
      en: "The cited R2025 PDF is titled B.E. CSE (Cyber Security) for affiliated colleges; standalone CY syllabi at specific colleges may differ.",
    },
    copy: {
      ta:
        "வங்கிச் செயலிகள், மருத்துவமனைத் தரவுகள் அல்லது அரசு இணையதளங்கள் தாக்குதல்களிலிருந்து எப்படிப் பாதுகாக்கப்படுகின்றன என்று யோசியுங்கள். நெட்வொர்க், மென்பொருள் மற்றும் தரவுப் பாதுகாப்பை Cyber Security அறிமுகப்படுத்துகிறது.\n" +
        "மேற்கோள் காட்டிய R2025 பாடத்திட்டத்தில் Algorithms, Compiler Design, Database Management Systems, Python for Data Science, Cyber Threat Intelligence, Quantum Cryptography மற்றும் Cyber Security Laboratory ஆகியவை உள்ளன.\n" +
        "கணினி நெட்வொர்க்குகள், பாதுகாப்புப் பிழைகளைக் கண்டறிதல் மற்றும் தர்க்கச் சிந்தனையில் ஆர்வமுள்ளவர்களுக்கு இது பொருந்தும்; கல்லூரியின் பாதுகாப்பு ஆய்வக வசதிகளைத் தனியாகச் சரிபார்க்கவும்.\n" +
        "பாதுகாப்புப் பகுப்பாய்வு, நெட்வொர்க் பாதுகாப்பு, பாதுகாப்பான மென்பொருள் மேம்பாடு அல்லது மேற்படிப்பு போன்ற திசைகளை ஆராயலாம்; வேலைவாய்ப்பு உத்தரவாதம் இல்லை.",
      en:
        "Think about how online banking, hospital records, or public portals stay protected from unauthorized access. Cyber Security studies how networks, software systems, and data are defended against vulnerabilities and attacks.\n" +
        "The cited R2025 curriculum lists algorithms, compiler design, database management systems, Python for data science, cyber threat intelligence, quantum cryptography, and cyber security laboratories.\n" +
        "It suits students interested in how operating systems and networks work, spotting weaknesses, and defensive coding; check each college’s security lab setup separately.\n" +
        "Possible directions include security analysis, network defense, secure software engineering, or postgraduate study, without placement promises.",
    },
  },
  GI: {
    code: "GI",
    evidence: {
      url: "https://cac.annauniv.edu/aidetails/afug_2025_fu/Civil/B.E.%20Geoinformatics.pdf",
      locator: "PDF pp1–5",
      scope: r2025AffiliatedScope,
    },
    scopeCaveat: {
      ta: "இது இணைப்புக் கல்லூரிகளுக்கான R2025 Geoinformatics பாடத்திட்டத்தைச் சார்ந்தது; தன்னாட்சி அல்லது பல்கலைக்கழக வளாகங்களின் பாடத்திட்டம் மாறுபடலாம்.",
      en: "This overview is based on the R2025 affiliated-college Geoinformatics curriculum; autonomous or university-campus syllabi and field equipment vary by college.",
    },
    copy: {
      ta:
        "செயற்கைக்கோள் வரைபடங்கள் வெள்ளப் பகுதிகள், காடுகள், விவசாய நிலங்கள் அல்லது நகரச் சாலைகளை எப்படிக் கண்காணிக்கின்றன என்று யோசியுங்கள். நில அளவீடு, செயற்கைக்கோள் உணர்தல் (Remote Sensing) மற்றும் GIS வரைபடத் தொழில்நுட்பத்தை Geoinformatics இணைக்கிறது.\n" +
        "மேற்கோள் காட்டிய R2025 பாடத்திட்டத்தில் Cartography and GIS, Electronic Surveying, Digital Image Processing, Geodesy, Hyperspectral and Thermal Remote Sensing மற்றும் Geospatial Analysis with Python Programming ஆகியவை உள்ளன.\n" +
        "புவியியல் வரைபடங்கள், கள அளவீடு, படப் பகுப்பாய்வு மற்றும் Python நிரலாக்கத்தில் ஆர்வமுள்ள மாணவர்களுக்கு இது பொருத்தமாக இருக்கும்; கல்லூரியின் GIS மற்றும் Surveying ஆய்வகங்களைத் தனியாகச் சரிபார்க்கவும்.\n" +
        "GIS வரைபடப் பகுப்பாய்வு, நகர மற்றும் நீர் வளத் திட்டமிடல், செயற்கைக்கோள் தரவுப் பயன்பாடு அல்லது மேற்படிப்பு போன்ற துறைகளை ஆராயலாம்; வேலைவாய்ப்பு உத்தரவாதம் இல்லை.",
      en:
        "Think about how satellite maps track flood zones, forests, farmland, or city roads. Geoinformatics combines land surveying, satellite remote sensing, and GIS mapping software to analyze location and Earth data.\n" +
        "The cited R2025 curriculum lists cartography and GIS, electronic surveying, digital image processing, geodesy, hyperspectral and thermal remote sensing, and geospatial analysis with Python programming.\n" +
        "This branch suits students interested in maps, environmental or urban data, fieldwork, and spatial programming; verify each college’s surveying instruments and GIS labs separately.\n" +
        "Possible directions include GIS engineering, spatial data analysis, urban or water-resource mapping, or higher studies, with no placement guarantees.",
    },
  },
});

export function getBatch2AGeneralReference(
  branchCode: string,
  useApprovedDir: boolean,
): Batch2AGeneralReference | null {
  if (!useApprovedDir) return null;
  return BATCH_2A_GENERAL_REFERENCES[branchCode] ?? null;
}
