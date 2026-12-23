// Generated from data/student_qa_knowledge_v1.json (single source of truth; pure TS module for strict builds).
import type { StudentQaKnowledgeCollection } from "./student-qa-knowledge.ts";

export const STUDENT_QA_KNOWLEDGE_DATA: StudentQaKnowledgeCollection = {
  "schemaVersion": "student_qa_knowledge.v1",
  "reviewNote": "Extracted and corrected from the 100-turn synthetic pre-student evaluation transcripts. All factual rules cross-checked against TNEA 2026 Brochure / governed metadata; unsupported college-specific claims excluded. Pending owner acceptance and volunteer Tamil equivalence review.",
  "topics": [
    {
      "id": "S01",
      "order": 1,
      "icon": "🌱",
      "en": { "title": "Understanding engineering", "summary": "What engineering is, what students study, the role of maths, and how to begin." },
      "ta": { "title": "பொறியியல் புரிதல்", "summary": "பொறியியல் என்றால் என்ன, என்ன படிப்பார்கள், கணிதத்தின் பங்கு, எப்படித் தொடங்குவது." }
    },
    {
      "id": "S02",
      "order": 2,
      "icon": "🧭",
      "en": { "title": "Choosing engineering", "summary": "Comparing engineering with B.Sc. and deciding without pressure when interests are still forming." },
      "ta": { "title": "பொறியியலைத் தேர்ந்தெடுத்தல்", "summary": "B.Sc. மற்றும் பொறியியல் வேறுபாடு; ஆர்வம் தெளிவில்லாதபோது முடிவு எடுக்கும் வழிகள்." }
    },
    {
      "id": "S03",
      "order": 3,
      "icon": "💻",
      "en": { "title": "Computer Science and coding", "summary": "CSE, IT, and AI & DS explained for beginners—even with zero coding experience." },
      "ta": { "title": "கணினி அறிவியல் & கோடிங்", "summary": "கோடிங் தெரியாதவர்களுக்கான CSE, IT, AI & DS விளக்கமும் தொடக்கப் பயிற்சியும்." }
    },
    {
      "id": "S04",
      "order": 4,
      "icon": "⚙️",
      "en": { "title": "Core engineering branches", "summary": "Mechanical, Production, and how to check college-specific labs and syllabus honestly." },
      "ta": { "title": "மையப் பொறியியல் துறைகள்", "summary": "Mechanical, Production பிரிவுகளும் கல்லூரி ஆய்வகங்களைச் சரிபார்க்கும் வழிகளும்." }
    },
    {
      "id": "S05",
      "order": 5,
      "icon": "🤖",
      "en": { "title": "AI and future employment", "summary": "Realistic perspective on AI, non-CSE pathways, and transferable 4-year skills." },
      "ta": { "title": "AI & எதிர்கால வேலைகள்", "summary": "AI காலத்தில் பொறியியல் வேலைகள், பிற துறைகளில் AI கற்றல், நீடித்த திறன்கள்." }
    },
    {
      "id": "S06",
      "order": 6,
      "icon": "📊",
      "en": { "title": "Cutoff and admission", "summary": "Handling low-cutoff worries, reading past allotment marks honestly, and backup plans." },
      "ta": { "title": "கட்-ஆஃப் & சேர்க்கை", "summary": "குறைந்த கட்-ஆஃப் கவலை, முந்தைய ஒதுக்கீட்டுத் தரவைப் படிக்கும் முறை, மாற்றுத் திட்டங்கள்." }
    },
    {
      "id": "S07",
      "order": 7,
      "icon": "💰",
      "en": { "title": "Fees and financial support", "summary": "Budgeting total cost, college types, First Graduate concession, and education loans." },
      "ta": { "title": "கட்டணம் & நிதி உதவி", "summary": "மொத்த செலவுத் திட்டம், கல்லூரி வகைகள், முதல் பட்டதாரி சலுகை, கல்விக் கடன்." }
    },
    {
      "id": "S08",
      "order": 8,
      "icon": "🏛️",
      "en": { "title": "College selection and comparison", "summary": "Checking placement reports, comparing colleges neutrally, and campus-visit questions." },
      "ta": { "title": "கல்லூரித் தேர்வு & ஒப்பீடு", "summary": "வேலைவாய்ப்பு அறிக்கைச் சரிபார்ப்பு, நடுநிலை ஒப்பீடு, நேரில் கேட்க வேண்டிய கேள்விகள்." }
    },
    {
      "id": "S09",
      "order": 9,
      "icon": "🤝",
      "en": { "title": "Family pressure and personal interests", "summary": "Navigating peer CSE trends, talking calmly with parents, and exploring electronics." },
      "ta": { "title": "குடும்ப அழுத்தம் & தனிப்பட்ட ஆர்வம்", "summary": "நண்பர்களின் CSE தேர்வு, பெற்றோரிடம் பேசும் வழி, ECE/EEE/EIE புரிதல்." }
    },
    {
      "id": "S10",
      "order": 10,
      "icon": "📋",
      "en": { "title": "TNEA counselling", "summary": "Step-by-step counselling flow, choice filling, upward movement, and document checklist." },
      "ta": { "title": "TNEA கலந்தாய்வு", "summary": "கலந்தாய்வு படிகள், விருப்பப் பதிவு, மேல்நோக்கிய நகர்வு, ஆவணப் பட்டியல்." }
    }
  ],
  "entries": [
    {
      "id": "SQA-01-01",
      "topic": "S01",
      "intent": "UNDERSTANDING",
      "tags": ["basics", "beginner", "engineering"],
      "branchCodes": [],
      "relatedIds": ["SQA-01-02", "SQA-01-03", "SQA-02-02"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What is engineering?",
        "answer": "Engineering uses science, mathematics, and practical problem-solving to design, build, and improve everyday things and systems—such as clean-water pumps, bridges, mobile phones, electrical grids, and software apps. You do not need to memorize technical jargon to start understanding it."
      },
      "ta": {
        "question": "பொறியியல் (Engineering) என்றால் என்ன?",
        "answer": "அறிவியல் மற்றும் கணிதக் கோட்பாடுகளைப் பயன்படுத்தி, நம்மைச் சுற்றியுள்ள நடைமுறைச் சிக்கல்களுக்குத் தீர்வு காணும் துறையே பொறியியல் ஆகும். பாலங்கள், குடிநீர் மோட்டார்கள், கைபேசிகள், மின்சார அமைப்புகள் மற்றும் செயலிகள் ஆகியவற்றை வடிவமைப்பதும் மேம்படுத்துவதும் இதில் அடங்கும்."
      }
    },
    {
      "id": "SQA-01-02",
      "topic": "S01",
      "intent": "UNDERSTANDING",
      "tags": ["basics", "study", "subjects"],
      "branchCodes": [],
      "relatedIds": ["SQA-01-03", "SQA-01-04", "SQA-04-01"],
      "sources": ["Anna University R2025 Curriculum (general foundation pattern)"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What do students study in engineering overall?",
        "answer": "In general, engineering begins with common foundations—mathematics, physics, basic computing, and engineering drawing/workshop skills—and then moves into your chosen branch such as software, electronics, machines, buildings, or chemical processes. Exact subjects and semester order vary by college and university syllabus."
      },
      "ta": {
        "question": "பொறியியலில் பொதுவாக என்னென்ன படிப்பார்கள்?",
        "answer": "பொதுவாகக் கணிதம், இயற்பியல், அடிப்படைக் கணினி அறிவு மற்றும் வரைபடம்/செய்முறை போன்ற பொது அடிப்படைகளில் தொடங்கி, பின்னர் நீங்கள் தேர்வு செய்யும் துறையைப் பொறுத்து மென்பொருள், மின்னணுவியல், இயந்திரங்கள், கட்டுமானம் அல்லது வேதி செயல்முறைகளைப் படிப்பார்கள். சரியான பாட வரிசை கல்லூரி மற்றும் பாடத்திட்டத்தைப் பொறுத்து மாறும்."
      }
    },
    {
      "id": "SQA-01-03",
      "topic": "S01",
      "intent": "UNDERSTANDING",
      "tags": ["maths", "basics", "subjects"],
      "branchCodes": [],
      "relatedIds": ["SQA-01-04", "SQA-03-02"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "Do all engineering branches involve mathematics?",
        "answer": "Yes, every engineering branch uses mathematics as a foundation—for example, calculus and algebra in mechanics and circuits, or logic and statistics in computing and data fields. The type and depth of maths vary by branch, and colleges teach it step-by-step from Class 12 basics."
      },
      "ta": {
        "question": "எல்லா பொறியியல் படிப்பிலும் கணக்கு இருக்குமா?",
        "answer": "ஆம், எல்லாப் பொறியியல் பிரிவுகளிலும் கணிதம் அடிப்படையாக இருக்கும். இயந்திரவியல் மற்றும் மின்னணுவியலில் கணிதக் கோட்பாடுகளும், கணினி மற்றும் தரவுத் துறைகளில் தர்க்கம் (logic) மற்றும் புள்ளியியலும் பயன்படும். கணிதத்தின் ஆழம் துறைக்குத் துறை மாறும்; 12-ஆம் வகுப்பு அடிப்படையிலிருந்தே படிப்படியாகக் கற்கலாம்."
      }
    },
    {
      "id": "SQA-01-04",
      "topic": "S01",
      "intent": "DECISION_SUPPORT",
      "tags": ["interests", "branch-choice", "beginner"],
      "branchCodes": [],
      "relatedIds": ["SQA-01-05", "SQA-02-03", "SQA-04-01"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "How do I find out which engineering branch suits me?",
        "answer": "Start with everyday curiosity rather than labels: if you enjoy logic and apps, explore CSE/IT/AI & DS; if circuits, signals, or home appliances interest you, check ECE/EEE/EIE; if machines and vehicles excite you, look at Mechanical/Production/Automobile; if buildings and water systems interest you, read about Civil. Compare actual syllabus subjects before deciding."
      },
      "ta": {
        "question": "எனக்கு எந்தப் பிரிவு பொருத்தமாக இருக்கும் என்று எப்படித் தெரிந்துகொள்வது?",
        "answer": "பெயர்களை மட்டும் பார்க்காமல் உங்களை ஈர்க்கும் அன்றாட விஷயங்களிலிருந்து தொடங்குங்கள். செயலிகள் மற்றும் தர்க்கம் பிடித்தால் CSE/IT/AI & DS; மின்சுற்றுகள் மற்றும் கைபேசி/மின்சாதனங்கள் பிடித்தால் ECE/EEE/EIE; இயந்திரங்கள் மற்றும் வாகனங்கள் பிடித்தால் Mechanical/Production/Automobile; கட்டிடங்கள் மற்றும் பாலங்கள் பிடித்தால் Civil பற்றிப் படித்துப் பாருங்கள்."
      }
    },
    {
      "id": "SQA-01-05",
      "topic": "S01",
      "intent": "PREPARATION",
      "tags": ["beginner", "first-step", "no-marks"],
      "branchCodes": [],
      "relatedIds": ["SQA-02-03", "SQA-03-05", "SQA-10-01"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "Where should a first-time student start before checking marks or colleges?",
        "answer": "Follow three calm steps: (1) understand two or three engineering branches in simple words, (2) check your family's budget, travel distance, and comfort with hostel or day-scholar study, and (3) learn how TNEA counselling works. You do not need marks or a college shortlist on day one."
      },
      "ta": {
        "question": "மதிப்பெண் அல்லது கல்லூரி பார்க்கும் முன் முதலில் எங்கிருந்து தொடங்க வேண்டும்?",
        "answer": "மூன்று எளிய படிகளில் தொடங்குங்கள்: (1) இரண்டு அல்லது மூன்று பொறியியல் துறைகளில் என்ன படிப்பார்கள் என்பதைப் புரிந்துகொள்ளுங்கள், (2) குடும்பத்தின் செலவுத் திட்டம் மற்றும் பயண தூரம்/விடுதி சாத்தியத்தை யோசியுங்கள், (3) TNEA கலந்தாய்வு எப்படி நடக்கும் என்று தெரிந்துகொள்ளுங்கள். முதல் நாளே கல்லூரியைத் தேர்ந்தெடுக்கத் தேவையில்லை."
      }
    },
    {
      "id": "SQA-02-01",
      "topic": "S02",
      "intent": "DECISION_SUPPORT",
      "tags": ["why-engineering", "decision"],
      "branchCodes": [],
      "relatedIds": ["SQA-02-02", "SQA-02-03", "SQA-02-04"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "Why should I consider studying engineering—and is it right for everyone?",
        "answer": "Engineering is a practical path if you enjoy applying science and maths to design, build, test, and fix real-world systems. It is not the only good degree and does not guarantee a job by itself; students who prefer pure theory, commerce, medicine, or creative arts can build strong careers in those paths too."
      },
      "ta": {
        "question": "நான் ஏன் பொறியியல் படிக்க வேண்டும்? இது எல்லோருக்கும் சரியா?",
        "answer": "அறிவியல் மற்றும் கணிதத்தை நிஜ உலகப் பிரச்சினைகளுக்குப் பயன்படுத்தி புதிய கருவிகள் அல்லது தீர்வுகளை உருவாக்குவதில் ஆர்வம் இருந்தால் பொறியியல் ஒரு நல்ல வழி. ஆனால் இதுவே ஒரே உயர்ந்த படிப்பு அல்ல; தூய அறிவியல், வணிகவியல், மருத்துவம் அல்லது கலைத் துறைகளிலும் சிறந்த வாய்ப்புகள் உள்ளன."
      }
    },
    {
      "id": "SQA-02-02",
      "topic": "S02",
      "intent": "COMPARISON",
      "tags": ["bsc", "engineering", "comparison"],
      "branchCodes": [],
      "relatedIds": ["SQA-02-01", "SQA-02-05"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What is the difference between a B.Sc. degree and an engineering degree?",
        "answer": "A B.Sc. (typically 3 years) focuses deeply on core scientific theory, concepts, and research foundations. Engineering (typically 4 years) applies those scientific principles to build working products, software, machines, or infrastructure through labs and projects. Both pathways can lead to rewarding careers or higher studies."
      },
      "ta": {
        "question": "B.Sc. படிப்புக்கும் பொறியியல் படிப்புக்கும் என்ன வித்தியாசம்?",
        "answer": "B.Sc. (பொதுவாக 3 ஆண்டுகள்) அறிவியல் கோட்பாடுகள் மற்றும் ஆராய்ச்சி அடிப்படைகளை ஆழமாகப் படிப்பதாகும். பொறியியல் (பொதுவாக 4 ஆண்டுகள்) அந்த அறிவியல் கோட்பாடுகளைப் பயன்படுத்தி ஆய்வகங்கள் மற்றும் திட்டப்பணிகள் வழியாக மென்பொருள், இயந்திரம் அல்லது கட்டுமானத் தீர்வுகளை உருவாக்குவதாகும். இரண்டிலுமே வேலை மற்றும் மேற்படிப்பு வாய்ப்புகள் உள்ளன."
      }
    },
    {
      "id": "SQA-02-03",
      "topic": "S02",
      "intent": "REASSURANCE",
      "tags": ["undecided", "interests", "beginner"],
      "branchCodes": [],
      "relatedIds": ["SQA-01-04", "SQA-02-05", "SQA-09-01"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What if I honestly don't know what I am interested in yet?",
        "answer": "That is completely normal after Class 12. Instead of forcing a sudden passion, rule out what you strongly dislike and spend 30 minutes reading plain-language examples of three different fields (for example: software, electronics, and machines). You can also talk to seniors or write down school chapters you enjoyed solving."
      },
      "ta": {
        "question": "எனக்கு எதில் ஆர்வம் இருக்கிறது என்றே தெரியவில்லை; என்ன செய்வது?",
        "answer": "12-ஆம் வகுப்பு முடித்தவுடன் ஆர்வம் தெளிவாக இல்லாமல் இருப்பது இயல்பானதுதான். உடனே பெரிய முடிவைக் கட்டாயப்படுத்தாமல், உங்களுக்குப் பிடிக்காதவற்றை முதலில் தனியாக எழுதுங்கள். பிறகு மென்பொருள், மின்னணுவியல், இயந்திரங்கள் போன்ற மூன்று துறைகளின் எளிய உதாரணங்களைப் படித்து, எந்தப் பாடப் பகுதி உங்களுக்குச் சோர்வின்றிப் பிடித்திருக்கிறது என்று கவனியுங்கள்."
      }
    },
    {
      "id": "SQA-02-04",
      "topic": "S02",
      "intent": "DECISION_SUPPORT",
      "tags": ["family", "pressure", "choice"],
      "branchCodes": [],
      "relatedIds": ["SQA-09-03", "SQA-02-05"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "Everyone at home wants me to join engineering. How should I respond?",
        "answer": "Families usually suggest engineering out of concern for stability. Thank them, then ask for one calm conversation where you compare 2–3 concrete options side by side—what you will study, total 4-year vs 3-year cost, commute/hostel impact, and realistic career directions—rather than arguing only from feelings."
      },
      "ta": {
        "question": "வீட்டில் எல்லோரும் இன்ஜினியரிங் படிக்கச் சொல்கிறார்கள்; எப்படி அணுகுவது?",
        "answer": "குடும்பத்தினர் உங்கள் எதிர்காலப் பாதுகாப்பிற்காகவே அப்படிச் சொல்வார்கள். வாக்குவாதம் செய்யாமல், 2–3 படிப்புகளின் பாடங்கள், 3 அல்லது 4 ஆண்டு மொத்த செலவு, பயண/விடுதி நிலை மற்றும் தொழில் வழிகள் ஆகியவற்றைத் தாளில் எழுதி அமைதியாக அவர்களுடன் ஒப்பிட்டுப் பேசுங்கள்."
      }
    },
    {
      "id": "SQA-02-05",
      "topic": "S02",
      "intent": "DECISION_SUPPORT",
      "tags": ["decision", "framework"],
      "branchCodes": [],
      "relatedIds": ["SQA-08-03", "SQA-09-03"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "How can I make my own confident decision on the right course?",
        "answer": "Check four practical questions for each option: (1) Can I stay curious about these subjects for four years? (2) Does the total cost including hostel/travel fit our family budget? (3) Have I verified the college's official syllabus and programme listing? (4) Am I choosing this for myself—not just to follow friends or ads?"
      },
      "ta": {
        "question": "எனக்கு எது சரியான படிப்பு என்று எப்படி முடிவு எடுப்பது?",
        "answer": "ஒவ்வொரு விருப்பத்திற்கும் நான்கு கேள்விகளைச் சரிபாருங்கள்: (1) இந்தப் பாடங்களை நான்கு ஆண்டுகள் ஆர்வத்துடன் படிக்க முடியுமா? (2) விடுதி/பயணம் சேர்த்து மொத்த செலவு குடும்பத் திட்டத்திற்குப் பொருந்துமா? (3) அந்தக் கல்லூரியின் அதிகாரப்பூர்வப் பாடத்திட்டத்தைச் சரிபார்த்தேனா? (4) நண்பர்கள் அல்லது விளம்பரத்திற்காக இல்லாமல் எனக்காகத் தேர்வு செய்கிறேனா?"
      }
    },
    {
      "id": "SQA-03-01",
      "topic": "S03",
      "intent": "UNDERSTANDING",
      "tags": ["cse", "computing", "basics"],
      "branchCodes": ["CS"],
      "relatedIds": ["SQA-03-02", "SQA-03-03", "SQA-03-04"],
      "sources": ["Anna University R2025 Revised 1 Curriculum (non-autonomous affiliated colleges)"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What is Computer Science and Engineering (CSE)?",
        "answer": "CSE teaches how to break real problems into logical steps and build software systems to solve them—like a hospital appointment app or a bus-tracking tool. Typical subjects include programming, data structures, algorithms, databases, operating systems, and computer networks. Check your target college's exact syllabus because autonomous and university campuses differ."
      },
      "ta": {
        "question": "CSE (Computer Science and Engineering) என்றால் என்ன?",
        "answer": "மருத்துவமனை முன்பதிவுச் செயலி அல்லது பேருந்து கண்காணிப்புச் செயலி போல, ஒரு சிக்கலைச் சிறு படிகளாகப் பிரித்து மென்பொருள் மூலம் தீர்க்கக் கற்றுக்கொடுக்கும் துறையே CSE. நிரலாக்கம், தரவுக் கட்டமைப்புகள், வழிமுறைகள் (Algorithms), தரவுத்தளங்கள், இயக்க முறைமைகள் மற்றும் நெட்வொர்க்குகள் முக்கியப் பாடங்கள். தன்னாட்சி மற்றும் பல்கலைக்கழகக் கல்லூரிகளின் பாடத்திட்டம் மாறுபடலாம்."
      }
    },
    {
      "id": "SQA-03-02",
      "topic": "S03",
      "intent": "REASSURANCE",
      "tags": ["cse", "coding", "beginner", "no-coding"],
      "branchCodes": ["CS", "IT"],
      "relatedIds": ["SQA-03-05", "SQA-03-03"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "I don't know coding at all. Can I still study CSE or IT?",
        "answer": "Yes. You do not need prior coding experience to join CSE or IT—colleges start programming fundamentals from scratch. Coding improves with regular small practice, not natural talent. What matters most is patience when solving step-by-step errors and willingness to practice consistently."
      },
      "ta": {
        "question": "எனக்கு coding தெரியாது; என்னால் CSE அல்லது IT படிக்க முடியுமா?",
        "answer": "ஆம், படிக்க முடியும். CSE அல்லது IT சேர முன்பே coding தெரிந்திருக்க வேண்டிய அவசியமில்லை; அடிப்படைகளிலிருந்தே வகுப்புகளில் தொடங்குவார்கள். பிழைகளைப் பொறுமையாகச் சரிசெய்து தொடர்ந்து பயிற்சி செய்யும் மனநிலையே மிக முக்கியம்."
      }
    },
    {
      "id": "SQA-03-03",
      "topic": "S03",
      "intent": "COMPARISON",
      "tags": ["cse", "it", "aids", "comparison"],
      "branchCodes": ["CS", "IT", "AD"],
      "relatedIds": ["SQA-03-04", "SQA-08-03"],
      "sources": ["Anna University R2025 Revised 1 Curriculum (BE CSE, B.Tech IT, B.Tech AI & DS)"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What is the difference between CSE and IT?",
        "answer": "Both belong to computing and share core programming and database subjects. CSE generally emphasizes core computer science theory, algorithms, operating systems, and software systems. IT generally emphasizes applying software, web technologies, enterprise applications, and networking. Compare the official semester syllabus at each college because overlap is often high."
      },
      "ta": {
        "question": "CSEக்கும் ITக்கும் என்ன வித்தியாசம்?",
        "answer": "இரண்டுமே கணினி மற்றும் மென்பொருள் துறை சார்ந்தவை; பல அடிப்படைப் பாடங்கள் பொதுவானவை. CSE அடிப்படை கணினி அறிவியல், வழிமுறைகள் (Algorithms), இயக்க முறைமைகள் மற்றும் மென்பொருள் அமைப்புகளில் அதிகக் கவனம் செலுத்தும்; IT வலைத் தொழில்நுட்பம், நிறுவன மென்பொருள் மற்றும் நெட்வொர்க்கிங் பயன்பாடுகளில் அதிகக் கவனம் செலுத்தும். சேரும் கல்லூரியின் பாடத்திட்டத்தை ஒப்பிட்டுப் பாருங்கள்."
      }
    },
    {
      "id": "SQA-03-04",
      "topic": "S03",
      "intent": "COMPARISON",
      "tags": ["aids", "cse", "it", "comparison"],
      "branchCodes": ["AD", "CS", "IT"],
      "relatedIds": ["SQA-03-03", "SQA-05-02"],
      "sources": ["Anna University R2025 Revised 1 Curriculum (B.Tech AI & DS)"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "How is AI and Data Science different from CSE and IT?",
        "answer": "While CSE and IT cover broad software development, systems, and networks, AI & Data Science leans more heavily on statistics, probability, data analysis, and machine-learning models—for example, analyzing past hospital-appointment records to spot busy seasons rather than only building the booking app. Check whether you enjoy maths and data patterns before picking a narrower specialisation."
      },
      "ta": {
        "question": "AI and Data Science படிப்பு CSE மற்றும் IT-இலிருந்து எப்படி வேறுபடுகிறது?",
        "answer": "CSE மற்றும் IT பரந்த மென்பொருள் உருவாக்கம், தரவுத்தளங்கள் மற்றும் நெட்வொர்க்குகளைக் கற்பிக்கும்; AI & Data Science அதில் புள்ளியியல் (Statistics), நிகழ்தகவு, தரவுப் பகுப்பாய்வு மற்றும் இயந்திரக் கற்றல் (Machine Learning) பாடங்களைக் கூடுதலாக இணைக்கும். எடுத்துக்காட்டாக, மருத்துவமனை செயலியை உருவாக்குவது CSE என்றால், அந்தத் தரவுகளை ஆராய்ந்து போக்குகளைக் கண்டறிவது AI & DS சார்ந்தது."
      }
    },
    {
      "id": "SQA-03-05",
      "topic": "S03",
      "intent": "PREPARATION",
      "tags": ["beginner", "no-laptop", "activity", "pre-college"],
      "branchCodes": ["CS", "IT", "AD"],
      "relatedIds": ["SQA-03-02", "SQA-05-05"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What can I practice before joining college—even without a laptop?",
        "answer": "You can build real computing habits on paper: pick one everyday routine (like calculating a monthly grocery bill or standing in a ration-shop queue) and write exact step-by-step instructions (a flowchart) including 'if-then' cases and error checks. Also maintain a small Tamil-to-English technical word notebook so classroom terminology feels familiar."
      },
      "ta": {
        "question": "மடிக்கணினி (laptop) இல்லாமலும் கல்லூரிக்கு முன் என்ன பயிற்சி செய்யலாம்?",
        "answer": "காகிதமும் பேனாவும் இருந்தால் போதும்: ஒரு மளிகைப் பட்டியல் கணக்கு அல்லது மருத்துவமனை வரிசை எப்படிச் செயல்படுகிறது என்பதைச் சிறு படிகளாக (Flowchart) எழுதிப் பழகுங்கள்; 'அப்படியானால் / இல்லாவிட்டால்' என்ற நிபந்தனைகளைச் சேர்த்துப் பாருங்கள். அதோடு தமிழ்–ஆங்கிலத் தொழில்நுட்ப வார்த்தைகளை எழுதி வைக்கும் சிறிய குறிப்பேட்டையும் தொடங்கலாம்."
      }
    },
    {
      "id": "SQA-04-01",
      "topic": "S04",
      "intent": "UNDERSTANDING",
      "tags": ["machines", "core", "branches"],
      "branchCodes": ["ME", "AU"],
      "relatedIds": ["SQA-04-02", "SQA-04-03"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "I like machines and how things work. Which branches can I explore?",
        "answer": "Start by exploring Mechanical Engineering (forces, motion, heat, and machine design), Production Engineering (manufacturing systems and factory quality), Automobile Engineering (vehicles and powertrains), and Mechatronics (combining mechanical systems with electronics and control). Compare their core subjects rather than choosing only by name."
      },
      "ta": {
        "question": "எனக்கு இயந்திரங்கள் மீது ஆர்வம்; எந்தப் பிரிவுகளைப் பற்றித் தெரிந்துகொள்ளலாம்?",
        "answer": "இயந்திரவியல் (Mechanical — விசை, இயக்கம், வெப்பம், வடிவமைப்பு), உற்பத்திப் பொறியியல் (Production — தொழிற்சாலை உற்பத்தி, தரம்), வாகனப் பொறியியல் (Automobile — வாகன அமைப்புகள்) மற்றும் மெகாட்ரானிக்ஸ் (Mechatronics — இயந்திரம் + மின்னணுவியல் + கட்டுப்பாடு) ஆகிய பிரிவுகளை முதலில் ஒப்பிட்டுப் பாருங்கள்."
      }
    },
    {
      "id": "SQA-04-02",
      "topic": "S04",
      "intent": "UNDERSTANDING",
      "tags": ["mechanical", "core"],
      "branchCodes": ["ME"],
      "relatedIds": ["SQA-04-03", "SQA-05-03"],
      "sources": ["Anna University R2025 Curriculum (Mechanical Engineering overview)"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What do students learn in Mechanical Engineering?",
        "answer": "Mechanical Engineering explains how forces, motion, materials, and heat make machines work—like how pressing a bicycle pedal turns the wheel. Typical subjects include engineering mechanics, thermodynamics, heat transfer, manufacturing processes, and machine design. Exact labs and project options vary by college."
      },
      "ta": {
        "question": "Mechanical Engineering-ல் என்ன படிப்பார்கள்?",
        "answer": "ஒரு மிதிவண்டியின் மிதியை அழுத்தும்போது சக்கரம் எப்படிச் சுழல்கிறது என்பது போல, விசை, இயக்கம், பொருட்கள் மற்றும் வெப்பம் ஆகியவை இயந்திரங்களில் எப்படிச் செயல்படுகின்றன என்பதை Mechanical Engineering கற்பிக்கிறது. இயந்திரவியல், வெப்பப் பரிமாற்றம், உற்பத்தி முறைகள் மற்றும் இயந்திர வடிவமைப்பு முக்கியப் பாடங்கள். ஆய்வக வசதிகள் கல்லூரிக்குக் கல்லூரி மாறுபடும்."
      }
    },
    {
      "id": "SQA-04-03",
      "topic": "S04",
      "intent": "COMPARISON",
      "tags": ["mechanical", "production", "comparison"],
      "branchCodes": ["ME"],
      "relatedIds": ["SQA-04-04", "SQA-04-02"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "How is Production Engineering different from Mechanical Engineering?",
        "answer": "Mechanical Engineering focuses more broadly on designing and analyzing machines, forces, materials, and thermal systems. Production Engineering zooms in on manufacturing those parts efficiently at scale—covering machining processes, factory layout, automation, quality control, and operations management."
      },
      "ta": {
        "question": "Production Engineering-க்கும் Mechanical Engineering-க்கும் என்ன வித்தியாசம்?",
        "answer": "Mechanical Engineering இயந்திரங்களின் வடிவமைப்பு, விசை, இயக்கம் மற்றும் வெப்பப் பரிமாற்றம் போன்ற பரந்த கோட்பாடுகளில் கவனம் செலுத்தும். Production Engineering அந்தப் பாகங்களைத் தொழிற்சாலையில் குறைந்த செலவில், தரத்துடன், வேகமாக உற்பத்தி செய்வது, தரக் கட்டுப்பாடு மற்றும் தொழிற்சாலை மேலாண்மை ஆகியவற்றில் ஆழமாகக் கவனம் செலுத்தும்."
      }
    },
    {
      "id": "SQA-04-04",
      "topic": "S04",
      "intent": "COLLEGE_VERIFICATION",
      "tags": ["gct", "production", "verification"],
      "branchCodes": [],
      "relatedIds": ["SQA-04-05", "SQA-08-01"],
      "sources": ["Governed TNEA Directory Metadata (College Code 2005)"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "How should I evaluate Production Engineering at a specific college like GCT Coimbatore (2005)?",
        "answer": "First confirm the programme is officially listed (the governed directory lists Production Engineering at Government College of Technology, Coimbatore — code 2005, Government institution). Then separately check that college's official syllabus, workshop equipment, internship scope, and branch-level placement report rather than assuming details from another college."
      },
      "ta": {
        "question": "GCT கோயம்புத்தூர் (2005) போன்ற குறிப்பிட்ட கல்லூரியில் Production Engineering எப்படிச் சரிபார்ப்பது?",
        "answer": "முதலில் அந்தப் பாடப்பிரிவு அதிகாரப்பூர்வப் பட்டியலில் உள்ளதா என்று பாருங்கள் (ஆளுகை செய்யப்பட்ட பட்டியலில் Government College of Technology, Coimbatore — 2005, அரசுக் கல்லூரியில் Production Engineering உள்ளது). பிறகு பாடத்திட்டம், பணிமனை/ஆய்வகக் கருவிகள், இன்டர்ன்ஷிப் மற்றும் துறை வாரியான வேலைவாய்ப்பு அறிக்கையை அந்தக் கல்லூரியின் அதிகாரப்பூர்வத் தளத்தில் தனியாகச் சரிபாருங்கள்."
      }
    },
    {
      "id": "SQA-04-05",
      "topic": "S04",
      "intent": "COLLEGE_VERIFICATION",
      "tags": ["labs", "facilities", "verification"],
      "branchCodes": [],
      "relatedIds": ["SQA-08-04", "SQA-08-01"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "How can I verify a college's laboratories and workshop facilities honestly?",
        "answer": "Check the department page on the college's official website and mandatory disclosure/prospectus for lab lists. Even better, visit the campus if possible and ask current students whether machines and computers are working, how often students get hands-on time (not only teacher demos), and whether safety gear is provided."
      },
      "ta": {
        "question": "ஒரு கல்லூரியின் ஆய்வகங்கள் மற்றும் வசதிகளை எப்படி நேர்மையாகச் சரிபார்ப்பது?",
        "answer": "கல்லூரியின் அதிகாரப்பூர்வ இணையதளத் துறைப் பக்கத்தையும் சேர்க்கைக் கையேட்டையும் பாருங்கள். முடிந்தால் நேரில் சென்று தற்போதைய மாணவர்களிடம், கருவிகள் வேலை செய்கின்றனவா, ஆசிரியர் செய்து காட்டுவது மட்டுமா அல்லது மாணவர்களுக்கு நேரடிப் பயிற்சி கிடைக்கிறதா, பாதுகாப்பு வசதிகள் உள்ளதா என்று கேளுங்கள்."
      }
    },
    {
      "id": "SQA-05-01",
      "topic": "S05",
      "intent": "UNDERSTANDING",
      "tags": ["ai", "jobs", "future"],
      "branchCodes": [],
      "relatedIds": ["SQA-05-02", "SQA-05-04"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "Will engineers still have jobs after AI?",
        "answer": "AI changes how routine tasks are done, but engineers are still needed to define real problems, verify AI outputs, design safe physical and digital systems, and make ethical decisions. No degree guarantees a job—staying adaptable and building solid fundamentals matters across every branch."
      },
      "ta": {
        "question": "AI வந்தால் இன்ஜினியர்களுக்கு வேலை இருக்குமா?",
        "answer": "AI சில வழக்கமான பணிகளை மாற்றினாலும், உண்மையான சிக்கல்களைப் புரிந்துகொள்ளவும், AI தரும் பதில்களைச் சரிபார்க்கவும், பாதுகாப்பான இயந்திர/மென்பொருள் அமைப்புகளை வடிவமைக்கவும் பொறியாளர்கள் தேவைப்படுவார்கள். எந்தப் பட்டமும் தானாக வேலை உறுதி தராது; அடிப்படை அறிவும் மாறும் திறனும் தொடர்ந்து முக்கியம்."
      }
    },
    {
      "id": "SQA-05-02",
      "topic": "S05",
      "intent": "REASSURANCE",
      "tags": ["ai", "cse", "myth"],
      "branchCodes": ["CS"],
      "relatedIds": ["SQA-05-03", "SQA-09-02"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "Is choosing only CSE the only safe option in the AI era?",
        "answer": "No single branch is automatically safe. Core fields like Mechanical, Electrical, Electronics, and Civil connect directly to physical infrastructure, energy, hardware, and manufacturing that software alone cannot replace. Pick a field whose subjects you will genuinely learn well, then add modern digital tools alongside it."
      },
      "ta": {
        "question": "AI காலத்தில் CSE எடுத்தால் மட்டும்தான் பாதுகாப்பான எதிர்காலமா?",
        "answer": "இல்லை; எந்த ஒரு துறையும் தானாகப் பாதுகாப்பானது அல்ல. Mechanical, Electrical, Electronics, Civil போன்ற துறைகள் மென்பொருளால் மட்டும் மாற்ற முடியாத இயந்திரங்கள், மின்சக்தி, வன்பொருள் மற்றும் கட்டுமானத் தேவைகளுடன் இணைந்துள்ளன. நீங்கள் ஆர்வத்துடன் கற்கக்கூடிய துறையைத் தேர்ந்தெடுத்து, நவீன டிஜிட்டல் திறன்களையும் இணைத்துக்கொள்ளுங்கள்."
      }
    },
    {
      "id": "SQA-05-03",
      "topic": "S05",
      "intent": "UNDERSTANDING",
      "tags": ["mechanical", "ai", "cross-discipline"],
      "branchCodes": ["ME", "AD"],
      "relatedIds": ["SQA-05-04", "SQA-05-05"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "Can I learn AI even if I study Mechanical or another core branch?",
        "answer": "Yes. You can study Mechanical fundamentals while learning basic programming, data analysis, and AI concepts through electives, online courses, or projects—for example, using sensor data to predict when a factory motor needs maintenance before it breaks down."
      },
      "ta": {
        "question": "Mechanical அல்லது வேறு மையத் துறை படித்தாலும் AI கற்றுக்கொள்ள முடியுமா?",
        "answer": "நிச்சயமாக முடியும். Mechanical அடிப்படைப் பாடங்களுடன் சேர்த்து, விருப்பப் பாடங்கள், இணையக் கல்வி அல்லது திட்டப்பணிகள் வழியாக நிரலாக்கம் மற்றும் தரவுப் பகுப்பாய்வு கற்றுக்கொள்ளலாம். எடுத்துக்காட்டாக, தொழிற்சாலை மோட்டார் பழுதாகும் முன் உணரித் (sensor) தரவை வைத்துக் கண்டறியும் முறையை உருவாக்கலாம்."
      }
    },
    {
      "id": "SQA-05-04",
      "topic": "S05",
      "intent": "UNDERSTANDING",
      "tags": ["skills", "four-years", "transferable"],
      "branchCodes": [],
      "relatedIds": ["SQA-05-05", "SQA-03-05"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "Which skills stay useful four years later regardless of technology trends?",
        "answer": "Focus on five transferable foundations: (1) strong maths/science fundamentals, (2) structured problem-solving, (3) hands-on building and testing through real projects, (4) clear written and spoken communication, and (5) learning how to learn new tools independently."
      },
      "ta": {
        "question": "நான்கு ஆண்டுகள் கழித்தும் பயனுள்ளதாக இருக்கும் நிலையான திறமைகள் எவை?",
        "answer": "ஐந்து அடிப்படைத் திறன்களில் கவனம் செலுத்துங்கள்: (1) வலுவான கணித/அறிவியல் அடிப்படை, (2) சிக்கல்களைப் பகுத்துத் தீர்க்கும் திறன், (3) செய்முறை மற்றும் திட்டப்பணி அனுபவம், (4) தெளிவாகப் பேசும்/எழுதும் திறன், (5) புதிய கருவிகளைத் தாமாகக் கற்றுக்கொள்ளும் பழக்கம்."
      }
    },
    {
      "id": "SQA-05-05",
      "topic": "S05",
      "intent": "PREPARATION",
      "tags": ["english", "tamil-medium", "preparation", "skills"],
      "branchCodes": [],
      "relatedIds": ["SQA-03-05", "SQA-05-04"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "How can Tamil-medium students build English and study confidence before college?",
        "answer": "Keep a small pocket notebook linking 5 Tamil technical terms a day to their English equivalents and simple meanings. Practice reading short explanations aloud and asking one small clarifying question in class without hesitation. Clarity of thought matters more than fluent accents."
      },
      "ta": {
        "question": "தமிழ் வழி மாணவர்கள் கல்லூரிக்கு முன் ஆங்கிலத் தயக்கத்தை எப்படி குறைக்கலாம்?",
        "answer": "தினமும் 5 அறிவியல்/தொழில்நுட்ப வார்த்தைகளை தமிழ் மற்றும் ஆங்கிலப் பொருளுடன் ஒரு சிறிய குறிப்பேட்டில் எழுதிப் பழகுங்கள். சிறிய விளக்கங்களைச் சத்தமாகப் படிப்பதும், வகுப்பில் தயங்காமல் ஒரு சின்ன கேள்வி கேட்பதும் நம்பிக்கையை வளர்க்கும். உச்சரிப்பை விடக் கருத்தைப் புரிந்துகொள்வதே முக்கியம்."
      }
    },
    {
      "id": "SQA-06-01",
      "topic": "S06",
      "intent": "REASSURANCE",
      "tags": ["low-cutoff", "worry", "reassurance"],
      "branchCodes": [],
      "relatedIds": ["SQA-06-02", "SQA-06-04", "SQA-06-05"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "My cutoff is low and I am worried. What should I do first?",
        "answer": "Take a breath—a lower cutoff changes which colleges may appear in historical lists, not your long-term potential. Focus on controllable steps: check the private historical comparison table using your cutoff and community, keep a broad list of realistic options including related branches, and compare total cost, travel, and lab access carefully."
      },
      "ta": {
        "question": "என் கட்-ஆஃப் குறைவாக இருக்கிறது; பயமாக உள்ளது. முதலில் என்ன செய்வது?",
        "answer": "பதற்றப்பட வேண்டாம் — குறைந்த கட்-ஆஃப் என்பது முந்தைய ஒதுக்கீட்டுப் பட்டியலில் எந்தக் கல்லூரிகள் வரும் என்பதை மட்டுமே மாற்றும்; உங்கள் எதிர்காலத் திறமையைத் தீர்மானிக்காது. தனிப்பட்ட ஒப்பீட்டுப் படிவத்தில் உங்கள் கட்-ஆஃப் மற்றும் சமூகப் பிரிவை வைத்து முந்தைய தரவைப் பார்த்து, அருகிலுள்ள மாவட்டங்கள் மற்றும் தொடர்புடைய துறைகளைச் சேர்த்துப் பல விருப்பங்களைத் தயாரியுங்கள்."
      }
    },
    {
      "id": "SQA-06-02",
      "topic": "S06",
      "intent": "UNDERSTANDING",
      "tags": ["cutoff", "guarantee", "admission"],
      "branchCodes": [],
      "relatedIds": ["SQA-06-03", "SQA-06-04"],
      "sources": ["TNEA Counselling Rules — tneaonline.org"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "If my cutoff is above last year's mark, is my seat guaranteed?",
        "answer": "No. Past allotment marks are only historical observations from a previous year's competition and seat availability. Actual seats depend on this year's rank list, community reservation, vacancies, and choice order. Always include multiple backup preferences in your TNEA list."
      },
      "ta": {
        "question": "என் கட்-ஆஃப் போன வருட மதிப்பெண்ணை விட அதிகமாக இருந்தால் சீட் உறுதியா?",
        "answer": "இல்லை. முந்தைய ஆண்டு ஒதுக்கீட்டு மதிப்பெண்கள் அந்த ஆண்டின் போட்டி மற்றும் காலியிடங்களைப் பொறுத்த வரலாற்றுப் பதிவுகள் மட்டுமே; இந்த ஆண்டிற்கான உத்தரவாதம் அல்ல. எனவே எப்போதும் உங்கள் விருப்பப் பட்டியலில் பல மாற்றுக் கல்லூரிகளைச் சேர்த்து வையுங்கள்."
      }
    },
    {
      "id": "SQA-06-03",
      "topic": "S06",
      "intent": "UNDERSTANDING",
      "tags": ["rank", "community-rank", "cutoff"],
      "branchCodes": [],
      "relatedIds": ["SQA-06-04", "SQA-06-02"],
      "sources": ["TNEA Information Brochure §6(a)(ii)"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What is the difference between cutoff (/200), general rank, and community rank?",
        "answer": "Cutoff (/200) = Maths + (Physics ÷ 2) + (Chemistry ÷ 2). General rank orders all eligible applicants by cutoff (with statutory tie-breakers). Community rank orders applicants only within your reservation category. Never compare a community rank directly against a general rank or cutoff mark."
      },
      "ta": {
        "question": "கட்-ஆஃப் (/200), பொதுத் தரவரிசை (General Rank), சமூகத் தரவரிசை (Community Rank) — இவற்றுக்குள் என்ன வேறுபாடு?",
        "answer": "கட்-ஆஃப் (/200) = கணிதம் + (இயற்பியல் ÷ 2) + (வேதியியல் ÷ 2). பொதுத் தரவரிசை அனைத்து மாணவர்களையும் வரிசைப்படுத்துவது; சமூகத் தரவரிசை உங்கள் இடஒதுக்கீட்டுப் பிரிவுக்குள் மட்டுமே வரிசைப்படுத்துவது. சமூகத் தரவரிசையையும் பொதுத் தரவரிசையையும் அல்லது கட்-ஆஃப் மதிப்பெண்ணையும் நேரடியாக ஒப்பிடக் கூடாது."
      }
    },
    {
      "id": "SQA-06-04",
      "topic": "S06",
      "intent": "UNDERSTANDING",
      "tags": ["historical", "comparison", "cutoff"],
      "branchCodes": [],
      "relatedIds": ["SQA-06-02", "SQA-08-03"],
      "sources": ["TNEA 2024–2026 Provisional Allotment Lists"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "How do I compare colleges using previous years' cutoff records safely?",
        "answer": "Enter your cutoff and community in the private comparison tool (marks are not sent to AI). Match the exact year, round, quota, and community when reading past allotment minimums, look across more than one year when available, and treat them as a rough reference—not a promise or ranking."
      },
      "ta": {
        "question": "போன வருட கட்-ஆஃப் பதிவுகளை வைத்து கல்லூரிகளை எப்படிச் சரியாக ஒப்பிடுவது?",
        "answer": "தனிப்பட்ட ஒப்பீட்டுப் படிவத்தில் (மதிப்பெண் AI-க்கு அனுப்பப்படாது) உங்கள் கட்-ஆஃப் மற்றும் சமூகப் பிரிவை உள்ளிடவும். ஒரே ஆண்டு, சுற்று, ஒதுக்கீடு மற்றும் சமூகப் பிரிவின் கீழ் உள்ள முந்தைய மதிப்பெண்களை மட்டுமே ஒப்பிடுங்கள்; ஒன்றுக்கும் மேற்பட்ட ஆண்டுகளைப் பார்த்து ஒரு பொதுவான குறிப்பாக மட்டுமே பயன்படுத்துங்கள்."
      }
    },
    {
      "id": "SQA-06-05",
      "topic": "S06",
      "intent": "DECISION_SUPPORT",
      "tags": ["backup", "branch-choice", "low-cutoff"],
      "branchCodes": [],
      "relatedIds": ["SQA-10-04", "SQA-05-04"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What should I do if I don't get my preferred branch?",
        "answer": "Look at closely related branches that share core subjects (for example, IT/AI & DS alongside CSE, or Production/Automobile alongside Mechanical), consider upward movement in later rounds if a preferred choice is higher on your list, and remember that strong project work and self-learning can keep career doors open."
      },
      "ta": {
        "question": "எனக்குப் பிடித்த branch கிடைக்கவில்லை என்றால் என்ன செய்வது?",
        "answer": "ஒரே மாதிரியான அடிப்படைப் பாடங்களைக் கொண்ட தொடர்புடைய துறைகளைப் பாருங்கள் (எ.கா., CSE-க்குப் பதில் IT/AI & DS, Mechanical-க்குப் பதில் Production/Automobile). மேலும் மேல்நோக்கிய நகர்வு (Upward Movement) வாய்ப்பைப் பயன்படுத்தி, தேர்ந்தெடுத்த துறையில் திட்டப்பணி மற்றும் சுயகற்றல் மூலம் திறன்களை வளர்த்துக்கொள்ளலாம்."
      }
    },
    {
      "id": "SQA-07-01",
      "topic": "S07",
      "intent": "FINANCIAL_PLANNING",
      "tags": ["fees", "budget", "hostel"],
      "branchCodes": [],
      "relatedIds": ["SQA-07-04", "SQA-07-02"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "My family cannot afford high college fees. What should we plan first?",
        "answer": "Look at the full annual cost—not tuition alone. Separate (1) tuition and special fees, (2) hostel and mess if you cannot commute, (3) daily bus/train cost and travel time, and (4) books, exams, and lab deposits. Never count a scholarship as available until eligibility and approval are confirmed."
      },
      "ta": {
        "question": "எங்கள் வீட்டில் கல்லூரிக்கு அதிகம் செலவு செய்ய முடியாது; முதலில் என்ன திட்டமிடலாம்?",
        "answer": "கல்விக் கட்டணத்தை மட்டும் பார்க்காமல் ஆண்டு மொத்த செலவை நான்கு பகுதிகளாக எழுதுங்கள்: (1) கல்வி மற்றும் சிறப்புக் கட்டணம், (2) தேவைப்பட்டால் விடுதி மற்றும் உணவு, (3) தினசரி பயணக் கட்டணம் மற்றும் நேரம், (4) புத்தகங்கள், தேர்வு மற்றும் ஆய்வகக் கட்டணங்கள். உதவித்தொகை உறுதியாகும் வரை அதைக் கிடைத்த வரவாகக் கணக்கிட வேண்டாம்."
      }
    },
    {
      "id": "SQA-07-02",
      "topic": "S07",
      "intent": "COMPARISON",
      "tags": ["government", "private", "aided", "university", "college-type"],
      "branchCodes": [],
      "relatedIds": ["SQA-07-01", "SQA-07-03"],
      "sources": ["DOTE / TNEA Institution Classifications"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What is the difference between Government, Aided, University, and Self-Financing (Private) colleges?",
        "answer": "They differ mainly in ownership, funding, and fee structure: Government colleges and University departments/constituent campuses are state-run; Government-Aided colleges receive partial public funding; Self-Financing (private) colleges are trust-managed. Autonomous colleges design their own syllabus and exams, while affiliated colleges follow Anna University's syllabus. Always verify the current official fee schedule for each college and course."
      },
      "ta": {
        "question": "அரசு, அரசு உதவிபெறும், பல்கலைக்கழக மற்றும் சுயநிதி (தனியார்) கல்லூரிகளுக்கு என்ன வித்தியாசம்?",
        "answer": "இவை நிர்வாகம், நிதியுதவி மற்றும் கட்டண அமைப்பில் வேறுபடுகின்றன: அரசு மற்றும் பல்கலைக்கழகக் கல்லூரிகள் மாநில அரசால் நடத்தப்படுபவை; உதவிபெறும் கல்லூரிகள் பகுதியளவு அரசு நிதியுதவி பெறுபவை; சுயநிதி (தனியார்) கல்லூரிகள் அறக்கட்டளைகளால் நடத்தப்படுபவை. தன்னாட்சி (Autonomous) கல்லூரிகள் சொந்தப் பாடத்திட்டம்/தேர்வுகளை வடிவமைக்கும்; இணைப்புக் கல்லூரிகள் அண்ணா பல்கலைக்கழகப் பாடத்திட்டத்தைப் பின்பற்றும். கட்டணத்தை அந்தந்தக் கல்லூரியின் நடப்பு அதிகாரப்பூர்வ அட்டவணையில் சரிபாருங்கள்."
      }
    },
    {
      "id": "SQA-07-03",
      "topic": "S07",
      "intent": "FINANCIAL_PLANNING",
      "tags": ["first-graduate", "concession", "scholarship"],
      "branchCodes": [],
      "relatedIds": ["SQA-07-01", "SQA-10-05"],
      "sources": ["G.O. Ms. No. 85", "TNEA 2026 Information Brochure pp. 11–12"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What is the First Graduate fee concession?",
        "answer": "Under G.O. Ms. No. 85 (TNEA 2026 Brochure pp. 11–12), eligible first-generation graduates must submit a digitally signed First Graduate e-Certificate (from the HQ Deputy Tahsildar) plus a joint declaration confirming no prior graduate in the family (not eligible if a sibling already availed it). It applies to tuition fee concession only—hostel and transport fees remain separate. Verify exact current rules on tneaonline.org."
      },
      "ta": {
        "question": "முதல் பட்டதாரி (First Graduate) கட்டணச் சலுகை என்றால் என்ன?",
        "answer": "G.O. 85 (TNEA 2026 Brochure பக். 11–12) விதிகளின்படி, குடும்பத்தில் இதற்கு முன் யாரும் பட்டப்படிப்பு முடிக்கவில்லை என்பதற்கான டிஜிட்டல் கையொப்பமிட்ட e-Certificate (HQ Deputy Tahsildar) மற்றும் கூட்டு உறுதிமொழி சமர்ப்பிக்க வேண்டும் (சகோதரர்/சகோதரி ஏற்கனவே பெற்றிருந்தால் பொருந்தாது). இது கல்விக் கட்டணத்திற்கு மட்டுமே பொருந்தும்; விடுதி மற்றும் போக்குவரத்துத் தனி. நடப்பு விதிகளை tneaonline.org தளத்தில் சரிபாருங்கள்."
      }
    },
    {
      "id": "SQA-07-04",
      "topic": "S07",
      "intent": "FINANCIAL_PLANNING",
      "tags": ["hostel", "commute", "total-cost"],
      "branchCodes": [],
      "relatedIds": ["SQA-07-01", "SQA-07-05"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "How do I calculate the total annual cost including hostel and food?",
        "answer": "Write four separate rows for one year and multiply by four (noting fees can revise): (1) Official tuition/special fees from the college office, (2) Hostel room + monthly mess average × 10–11 academic months, (3) Bus/train passes and occasional home trips, (4) Books, uniform/tools, exam fees, and emergency buffer."
      },
      "ta": {
        "question": "Hostel, சாப்பாடு எல்லாம் சேர்த்து மொத்த செலவை எப்படி கணக்கிடுவது?",
        "answer": "ஓர் ஆண்டிற்கு நான்கு தனி வரிசைகளில் எழுதி 4-ஆல் பெருக்குங்கள் (கட்டண மாற்றம் இருக்கலாம்): (1) கல்லூரி அலுவலக அதிகாரப்பூர்வ கல்வி/சிறப்புக் கட்டணம், (2) விடுதி + மாதாந்திர உணவு (mess) சராசரி × படிக்கும் மாதங்கள், (3) பேருந்து/ரயில் மற்றும் வீட்டுப் பயணச் செலவு, (4) புத்தகங்கள், தேர்வுக் கட்டணம் மற்றும் அவசரச் செலவு ஒதுக்கீடு."
      }
    },
    {
      "id": "SQA-07-05",
      "topic": "S07",
      "intent": "FINANCIAL_PLANNING",
      "tags": ["loan", "education-loan", "bank"],
      "branchCodes": [],
      "relatedIds": ["SQA-07-01", "SQA-07-04"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What should I check before taking an education loan?",
        "answer": "Compare at least two banks and ask in writing about: (1) interest rate and whether it is fixed or floating, (2) moratorium period (when repayment starts after graduation), (3) whether collateral or a co-applicant is required, (4) processing charges and eligible fee heads, and (5) total amount payable over the full tenure."
      },
      "ta": {
        "question": "கல்விக் கடன் வாங்குவதற்கு முன் என்ன தெரிந்துகொள்ள வேண்டும்?",
        "answer": "குறைந்தது இரண்டு வங்கிகளில் எழுத்துப்பூர்வமாகக் கேட்டு ஒப்பிடுங்கள்: (1) வட்டி விகிதம், (2) படிப்பு முடிந்தபின் எப்போது திருப்பிச் செலுத்தத் தொடங்க வேண்டும் (moratorium period), (3) பிணையம் (collateral) அல்லது இணை விண்ணப்பதாரர் தேவையா, (4) செயலாக்கக் கட்டணங்கள் மற்றும் எந்தச் செலவுகள் கடனில் அடங்கும், (5) மொத்தத் திருப்பிச் செலுத்தும் தொகை."
      }
    },
    {
      "id": "SQA-08-01",
      "topic": "S08",
      "intent": "COLLEGE_VERIFICATION",
      "tags": ["college-choice", "evaluation", "quality"],
      "branchCodes": [],
      "relatedIds": ["SQA-08-02", "SQA-08-03", "SQA-08-04"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "How do I identify whether an engineering college is a good fit for me?",
        "answer": "Look past advertisements and rankings. Check verified basics: whether your exact branch is listed in the current TNEA directory, total cost vs family budget, travel time or hostel condition, working lab equipment, faculty stability, and honest feedback from current students or alumni."
      },
      "ta": {
        "question": "ஒரு கல்லூரி எனக்குப் பொருத்தமானதா என்று எப்படித் தெரிந்துகொள்வது?",
        "answer": "விளம்பரங்களை மட்டுமே நம்பாமல் நடைமுறை விவரங்களைச் சரிபாருங்கள்: நடப்பு TNEA பட்டியலில் அந்தப் பாடப்பிரிவு உள்ளதா, மொத்த செலவு குடும்பத் திட்டத்திற்குப் பொருந்துமா, பயண நேரம்/விடுதி நிலை, ஆய்வகக் கருவிகள் செயல்பாடு மற்றும் தற்போதைய மாணவர்கள்/முன்னாள் மாணவர்களின் அனுபவக் கருத்துக்கள்."
      }
    },
    {
      "id": "SQA-08-02",
      "topic": "S08",
      "intent": "COLLEGE_VERIFICATION",
      "tags": ["placements", "salary", "verification"],
      "branchCodes": [],
      "relatedIds": ["SQA-08-01", "SQA-08-04"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "How should I read a college's placement claims honestly?",
        "answer": "A single 'highest package' can reflect one student's offer—not a typical outcome. Ask the placement office for the same year and exact branch: number eligible, number participating, number placed, median/average salary, and whether internships are included. College-wide totals are not branch results."
      },
      "ta": {
        "question": "ஒரு கல்லூரியின் வேலைவாய்ப்பு (Placement) தகவல்களை எப்படி நேர்மையாகச் சரிபார்ப்பது?",
        "answer": "'Highest package' என்பது ஒருவரின் அதிகபட்ச சம்பளமாக மட்டுமே இருக்கலாம்; அது சராசரி மாணவர் முடிவைக் காட்டாது. வேலைவாய்ப்பு அலுவலகத்திடம் ஒரே ஆண்டு மற்றும் உங்கள் பாடப்பிரிவிற்கு மட்டும்: தகுதியானோர், பங்கேற்றோர், வேலை பெற்றோர் எண்ணிக்கை, நடுத்தர/சராசரி சம்பளம் மற்றும் இன்டர்ன்ஷிப் அறிக்கையைக் கேளுங்கள்."
      }
    },
    {
      "id": "SQA-08-03",
      "topic": "S08",
      "intent": "COMPARISON",
      "tags": ["compare-colleges", "neutral", "gct", "psg"],
      "branchCodes": [],
      "relatedIds": ["SQA-08-01", "SQA-08-04"],
      "sources": ["Governed TNEA Directory Metadata (e.g., codes 2005, 2006)"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "How should I compare two colleges (like GCT Coimbatore and PSG Tech) without relying on rankings?",
        "answer": "Compare both using the exact same checklist: (1) Institution type (e.g., GCT 2005 is Government; PSG Tech 2006 is Government-Aided), (2) whether your target branch is officially listed, (3) syllabus freedom and exam pattern, (4) total 4-year fees + hostel/travel, and (5) campus environment and student support. No single ranking fits every student."
      },
      "ta": {
        "question": "தரவரிசை இல்லாமல் இரண்டு கல்லூரிகளை (எ.கா. GCT கோயம்புத்தூர் vs PSG Tech) எப்படி ஒப்பிடுவது?",
        "answer": "இரண்டு கல்லூரிகளையும் ஒரே கேள்விப் பட்டியலால் ஒப்பிடுங்கள்: (1) கல்லூரி வகை (எ.கா., GCT 2005 — அரசு; PSG Tech 2006 — அரசு உதவிபெறும்), (2) நீங்கள் விரும்பும் பாடப்பிரிவு அதிகாரப்பூர்வப் பட்டியலில் உள்ளதா, (3) பாடத்திட்டம் மற்றும் தேர்வு முறை, (4) 4 ஆண்டு மொத்த செலவு + பயணம்/விடுதி, (5) வளாகச் சூழல் மற்றும் மாணவர் வழிகாட்டல்."
      }
    },
    {
      "id": "SQA-08-04",
      "topic": "S08",
      "intent": "COLLEGE_VERIFICATION",
      "tags": ["campus-visit", "questions"],
      "branchCodes": [],
      "relatedIds": ["SQA-04-05", "SQA-08-02"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What questions should I ask when visiting a college campus?",
        "answer": "Ask four practical questions: (1) Are lab machines and software licences actively used by students every semester? (2) What is the complete annual fee including lab, exam, bus, and hostel charges? (3) How does the department support internships and project mentoring? (4) What bus routes, hostel safety rules, and library hours apply?"
      },
      "ta": {
        "question": "கல்லூரியை நேரில் பார்க்கும்போது என்னென்ன கேள்விகள் கேட்க வேண்டும்?",
        "answer": "நான்கு நடைமுறைக் கேள்விகளைக் கேளுங்கள்: (1) ஆய்வகக் கருவிகளும் மென்பொருட்களும் ஒவ்வொரு பருவத்திலும் மாணவர்களால் நேரடியாகப் பயன்படுத்தப்படுகின்றனவா? (2) கல்வி, ஆய்வகம், தேர்வு, பேருந்து மற்றும் விடுதி சேர்த்து மொத்த ஆண்டுக் கட்டணம் எவ்வளவு? (3) இன்டர்ன்ஷிப் மற்றும் திட்டப்பணிகளுக்குத் துறை எப்படி உதவுகிறது? (4) பேருந்து வழித்தடங்கள், விடுதிப் பாதுகாப்பு மற்றும் நூலக நேரங்கள் என்ன?"
      }
    },
    {
      "id": "SQA-08-05",
      "topic": "S08",
      "intent": "DECISION_SUPPORT",
      "tags": ["college-vs-branch", "tradeoff"],
      "branchCodes": [],
      "relatedIds": ["SQA-06-05", "SQA-02-05"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "Should I prioritize the college name or my preferred branch?",
        "answer": "There is no universal rule. You will spend four years studying your branch subjects every day, while a college shapes your campus environment, commute, and cost. Check whether you could stay motivated in the alternate branch, compare total travel/budget impact, and decide which trade-off fits your goals."
      },
      "ta": {
        "question": "கல்லூரிப் பெயருக்கு முக்கியத்துவம் கொடுக்கலாமா அல்லது பிடித்த பாடப்பிரிவுக்கா?",
        "answer": "அனைவருக்கும் பொருந்தும் ஒரே விதி இல்லை. நான்கு ஆண்டுகளும் தினமும் படிப்பது உங்கள் பாடப்பிரிவுதான்; அதே நேரத்தில் வளாகச் சூழல், பயணம் மற்றும் செலவை கல்லூரி தீர்மானிக்கும். மாற்றுப் பாடப்பிரிவிலும் உங்களுக்கு ஆர்வம் இருக்குமா என்பதையும் மொத்த செலவையும் ஒப்பிட்டு நீங்களே முன்னுரிமை முடிவு செய்யுங்கள்."
      }
    },
    {
      "id": "SQA-09-01",
      "topic": "S09",
      "intent": "REASSURANCE",
      "tags": ["peer-pressure", "friends", "cse"],
      "branchCodes": ["CS", "EC"],
      "relatedIds": ["SQA-09-02", "SQA-09-03"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "All my friends are choosing CSE, but I like another field. What should I do?",
        "answer": "Friendship matters, but you—not your friends—will study those subjects and attend those labs for four years. Explore the field you genuinely enjoy (such as Electronics, Mechanical, or Civil), check its real syllabus and career options, and make a choice that fits your strengths."
      },
      "ta": {
        "question": "என் நண்பர்கள் எல்லோரும் CSE எடுக்கிறார்கள்; ஆனால் எனக்கு வேறு துறை பிடிக்கும். என்ன செய்வது?",
        "answer": "நட்பு முக்கியம்தான்; ஆனால் நான்கு ஆண்டுகளும் அந்தப் பாடங்களைப் படித்து ஆய்வகப் பயிற்சி செய்யப்போவது நீங்கள்தான். உங்களுக்கு உண்மையிலேயே பிடித்த Electronics, Mechanical அல்லது Civil போன்ற துறைகளின் பாடத்திட்டம் மற்றும் தொழில் வழிகளைப் பார்த்து, உங்கள் ஆர்வத்திற்கேற்ற முடிவை எடுங்கள்."
      }
    },
    {
      "id": "SQA-09-02",
      "topic": "S09",
      "intent": "UNDERSTANDING",
      "tags": ["cse", "myth", "jobs"],
      "branchCodes": ["CS", "EC", "EE", "ME"],
      "relatedIds": ["SQA-05-02", "SQA-09-04"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "People say only CSE leads to good jobs. Is that true?",
        "answer": "No. While computing hires many graduates, industries also hire skilled engineers in electronics, embedded systems, electric vehicles, power systems, manufacturing, automation, and construction. Across every branch, strong fundamentals, practical projects, and communication matter more than chasing one crowd-favorite label."
      },
      "ta": {
        "question": "CSE படித்தால்தான் நல்ல வேலை கிடைக்கும் என்று சொல்கிறார்கள்; அது உண்மையா?",
        "answer": "இல்லை. மென்பொருள் துறை அதிக வேலைவாய்ப்பு அளிப்பது உண்மைதான்; ஆனால் மின்னணுவியல், உட்பொதிந்த அமைப்புகள் (embedded systems), மின்சார வாகனங்கள், மின்சக்தி, உற்பத்தி, ஆட்டோமேஷன் மற்றும் கட்டுமானத் துறைகளிலும் திறமையான பொறியாளர்களுக்குத் தேவை உள்ளது. எந்தத் துறையிலும் அடிப்படை அறிவும் செய்முறைத் திறனுமே முக்கியம்."
      }
    },
    {
      "id": "SQA-09-03",
      "topic": "S09",
      "intent": "DECISION_SUPPORT",
      "tags": ["parents", "communication", "interests"],
      "branchCodes": [],
      "relatedIds": ["SQA-02-04", "SQA-09-01"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "How can I explain my branch interest to my parents calmly?",
        "answer": "Connect your interest to everyday objects they know (for example, how mobile signals, motors, or solar inverters work for Electronics). Bring three concrete facts to the table—what subjects you will learn, realistic fee/travel options, and official college directory listings—and listen carefully to their safety or financial concerns."
      },
      "ta": {
        "question": "என் பாடப்பிரிவு ஆர்வத்தைப் பற்றி பெற்றோரிடம் அமைதியாக எப்படிப் பேசுவது?",
        "answer": "பெற்றோருக்குத் தெரிந்த அன்றாடப் பொருட்களுடன் (எ.கா., கைபேசி சிக்னல், மோட்டார், இன்வெர்ட்டர்) உங்கள் ஆர்வத்தை இணைத்து விளக்குங்கள். அந்தப் படிப்பில் என்ன கற்பீர்கள், கட்டணம்/பயண தூரம் என்ன, எந்த அதிகாரப்பூர்வக் கல்லூரிகளில் அது உள்ளது என்ற மூன்று விவரங்களையும் எடுத்துச் சென்று அவர்களின் கவலையையும் பொறுமையாகக் கேளுங்கள்."
      }
    },
    {
      "id": "SQA-09-04",
      "topic": "S09",
      "intent": "COMPARISON",
      "tags": ["ece", "eee", "eie", "electronics", "comparison"],
      "branchCodes": ["EC", "EE", "EI"],
      "relatedIds": ["SQA-09-05", "SQA-08-03"],
      "sources": ["Anna University R2025 Curriculum (ECE, EEE, EIE overview)"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What is the simple difference between ECE, EEE, and EIE?",
        "answer": "ECE focuses on low-power circuits, signals, embedded systems, and communication (like smartphones and wireless networks). EEE focuses on electrical power, motors, machines, and energy systems (like power grids and EVs). EIE focuses on sensors, measurement, and automated industrial control (like factory monitoring). Check exact college syllabi before choosing."
      },
      "ta": {
        "question": "ECE, EEE, EIE — இந்த மூன்றிற்கும் உள்ள எளிய வித்தியாசம் என்ன?",
        "answer": "ECE கைபேசி மற்றும் தகவல் தொடர்பு போன்ற சிறிய மின்சுற்றுகள், சமிக்ஞைகள் (signals) மற்றும் embedded systems-ல் கவனம் செலுத்தும். EEE மின்சக்தி, மோட்டார்கள், மின் இயந்திரங்கள் மற்றும் மின்சார விநியோகத்தில் கவனம் செலுத்தும். EIE உணரிகள் (sensors), அளவீடு மற்றும் தொழிற்சாலைக் கட்டுப்பாட்டு அமைப்புகளில் கவனம் செலுத்தும்."
      }
    },
    {
      "id": "SQA-09-05",
      "topic": "S09",
      "intent": "DECISION_SUPPORT",
      "tags": ["ece", "eee", "eie", "explore"],
      "branchCodes": ["EC", "EE", "EI"],
      "relatedIds": ["SQA-09-04", "SQA-01-04"],
      "sources": [],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "Which of ECE, EEE, or EIE should I explore first?",
        "answer": "Pick the one closest to what makes you curious: start with ECE if phones, chips, and communication attract you; start with EEE if electricity, motors, and solar/energy interest you; start with EIE if sensors, robotics, and automatic factory controls sound exciting. Then compare the other two side by side."
      },
      "ta": {
        "question": "ECE, EEE, EIE — இந்த மூன்றில் எதை முதலில் ஆராயலாம்?",
        "answer": "உங்களுக்கு எது ஆர்வமூட்டுகிறதோ அதிலிருந்து தொடங்குங்கள்: கைபேசி, சிப், தகவல் தொடர்பு பிடித்தால் ECE; மின்சாரம், மோட்டார், சூரிய சக்தி பிடித்தால் EEE; உணரிகள், ரோபாட்டிக்ஸ், தானியங்கிக் கட்டுப்பாடு பிடித்தால் EIE. முதலில் ஒன்றைப் புரிந்துகொண்டு மற்ற இரண்டையும் ஒப்பிடுங்கள்."
      }
    },
    {
      "id": "SQA-10-01",
      "topic": "S10",
      "intent": "COUNSELLING_PROCESS",
      "tags": ["tnea", "counselling", "process"],
      "branchCodes": [],
      "relatedIds": ["SQA-10-02", "SQA-10-05"],
      "sources": ["TNEA Official Portal — tneaonline.org"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "How does TNEA counselling work step by step?",
        "answer": "TNEA is an online single-window process with no separate entrance exam: (1) online registration and certificate upload, (2) document verification, (3) random number and rank list release, (4) round-wise online choice filling and locking, and (5) provisional/final allotment confirmation. Always check exact dates on tneaonline.org."
      },
      "ta": {
        "question": "TNEA கலந்தாய்வு எப்படிப் படிப்படியாக நடக்கும்?",
        "answer": "தனி நுழைவுத் தேர்வு இல்லாத ஆன்லைன் ஒற்றைச் சாளர முறை இது: (1) ஆன்லைன் பதிவு மற்றும் சான்றிதழ் பதிவேற்றம், (2) ஆவணச் சரிபார்ப்பு, (3) ரேண்டம் எண் மற்றும் தரவரிசைப் பட்டியல் வெளியீடு, (4) சுற்று வாரியான விருப்பப் பதிவு (Choice Filling) மற்றும் பூட்டுதல் (Locking), (5) தற்காலிக மற்றும் இறுதி ஒதுக்கீடு. சரியான தேதிகளுக்கு tneaonline.org தளத்தைப் பாருங்கள்."
      }
    },
    {
      "id": "SQA-10-02",
      "topic": "S10",
      "intent": "COUNSELLING_PROCESS",
      "tags": ["choice-filling", "counselling"],
      "branchCodes": [],
      "relatedIds": ["SQA-10-03", "SQA-10-04"],
      "sources": ["TNEA Official Portal — tneaonline.org"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What is choice filling in TNEA?",
        "answer": "Choice filling is listing the college + branch pairs you are genuinely willing to join, strictly in your order of preference (#1 most preferred downward) on tneaonline.org, and locking the list before the deadline. Prepare and double-check every 4-digit college code and branch code with your family beforehand."
      },
      "ta": {
        "question": "TNEA-வில் விருப்பப் பதிவு (Choice Filling) என்றால் என்ன?",
        "answer": "நீங்கள் உண்மையில் சேர விரும்பும் கல்லூரி + பாடப்பிரிவு இணைகளை உங்கள் முன்னுரிமை வரிசையில் (#1 முதல் கீழ்நோக்கி) tneaonline.org தளத்தில் பதிவு செய்து கடைசி நேரத்திற்குள் பூட்டுவதே (Locking) விருப்பப் பதிவு. நான்கு இலக்கக் கல்லூரிக் குறியீடு மற்றும் பாடப்பிரிவு குறியீட்டை முன்கூட்டியே குடும்பத்துடன் சரிபார்த்து வையுங்கள்."
      }
    },
    {
      "id": "SQA-10-03",
      "topic": "S10",
      "intent": "COUNSELLING_PROCESS",
      "tags": ["choice-order", "preference", "cutoff"],
      "branchCodes": [],
      "relatedIds": ["SQA-10-04", "SQA-06-04"],
      "sources": ["TNEA Counselling Allotment Rules — tneaonline.org"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "In what order should I arrange colleges and branches? Does putting a top choice at #1 hurt lower choices?",
        "answer": "Arrange choices strictly by your genuine preference—branch interest, commute/hostel, and total cost—not solely by past cutoff marks. Putting a high-cutoff choice at #1 never hurts lower choices (#2, #3…): TNEA evaluates your list downward from #1 and considers #2 if #1 is full at your rank."
      },
      "ta": {
        "question": "கல்லூரி மற்றும் branch தேர்வுகளை எந்த வரிசையில் வைக்க வேண்டும்? #1-ல் அதிக கட்-ஆஃப் வைத்தால் கீழே உள்ள வாய்ப்பு போகுமா?",
        "answer": "முந்தைய கட்-ஆஃப் வரிசையை மட்டும் பார்க்காமல், உங்கள் உண்மையான விருப்பம், பாடப்பிரிவு, பயணம் மற்றும் மொத்த செலவின் அடிப்படையில் வரிசைப்படுத்துங்கள். #1-ல் அதிக கட்-ஆஃப் கல்லூரியை வைப்பதால் #2, #3 வாய்ப்புகள் ஒருபோதும் போகாது; TNEA #1 முதல் கீழ்நோக்கி வரிசையாகப் பரிசீலிக்கும்."
      }
    },
    {
      "id": "SQA-10-04",
      "topic": "S10",
      "intent": "COUNSELLING_PROCESS",
      "tags": ["upward-movement", "allotment", "counselling"],
      "branchCodes": [],
      "relatedIds": ["SQA-10-03", "SQA-06-05"],
      "sources": ["TNEA Counselling Rules — tneaonline.org"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "What happens if I don't get my first choice? How does Upward Movement work?",
        "answer": "If you receive a lower choice (say #7), you may accept it and opt for 'Upward Movement'—keeping #7 safe while staying eligible for higher choices (#1 to #6) if seats open up. Upward Movement never moves you to choices below #7. If no choice is allotted in a round, check official rules for subsequent/supplementary rounds on tneaonline.org."
      },
      "ta": {
        "question": "முதல் விருப்பம் கிடைக்காவிட்டால் என்ன ஆகும்? மேல்நோக்கிய நகர்வு (Upward Movement) எப்படி வேலை செய்யும்?",
        "answer": "முதல் விருப்பம் அல்லாத மாற்று இடம் (எ.கா., #7) ஒதுக்கப்பட்டால், அந்த இடத்தை ஏற்றுக்கொண்டு 'மேல்நோக்கிய நகர்வு' (Upward Movement) கோரலாம்; அப்போது #1 முதல் #6 வரை காலியிடம் கிடைத்தால் உயரும் வாய்ப்பு உண்டு. #7-க்குக் கீழே உள்ள விருப்பங்களுக்கு நகராது. எந்த இடமும் கிடைக்காவிட்டால் அடுத்த சுற்று/துணைக் கலந்தாய்வு விதிகளை tneaonline.org தளத்தில் சரிபாருங்கள்."
      }
    },
    {
      "id": "SQA-10-05",
      "topic": "S10",
      "intent": "PREPARATION",
      "tags": ["documents", "certificates", "verification"],
      "branchCodes": [],
      "relatedIds": ["SQA-10-01", "SQA-07-03"],
      "sources": ["TNEA 2026 Information Brochure — Certificate Checklist"],
      "reviewStatus": "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE",
      "en": {
        "question": "Which documents should I prepare before TNEA counselling?",
        "answer": "Keep originals and clear scans/copies ready: Class 10 and Class 12 marksheets, Transfer Certificate (TC), Community Certificate (if applicable), Nativity Certificate (where required), First Graduate e-Certificate & joint declaration (if claiming), Class 6–12 TN Government School study records (if claiming 7.5% — verify exact certificate format and verification procedure on tneaonline.org), and recent passport photos. Confirm the exact year's checklist on tneaonline.org."
      },
      "ta": {
        "question": "TNEA கலந்தாய்வுக்கு முன் என்னென்ன ஆவணங்களைத் தயார் செய்ய வேண்டும்?",
        "answer": "அசல் ஆவணங்களையும் நகல்களையும் தயாராக வைத்திருங்கள்: 10 & 12-ஆம் வகுப்பு மதிப்பெண் சான்றிதழ்கள், மாற்றுச் சான்றிதழ் (TC), சமூகச் சான்றிதழ் (பொருந்தினால்), இருப்பிடச் சான்றிதழ் (தேவையெனில்), முதல் பட்டதாரி e-Certificate மற்றும் உறுதிமொழி (பொருந்தினால்), 6–12 தமிழ்நாடு அரசுப் பள்ளிப் பயில் விவர ஆவணங்கள் (7.5% கோரினால் — துல்லியமான சான்றிதழ் வடிவம் மற்றும் சரிபார்ப்பு நடைமுறையை tneaonline.org-ல் உறுதிப்படுத்தவும்), பாஸ்போர்ட் அளவு புகைப்படங்கள். நடப்பு ஆண்டுப் பட்டியலை tneaonline.org தளத்தில் உறுதிப்படுத்துங்கள்."
      }
    }
  ]
};
