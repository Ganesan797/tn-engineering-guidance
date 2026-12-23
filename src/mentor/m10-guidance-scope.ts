import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import { detectM9NamedCollegeCodes, formatM9BranchLabel } from "./m9-handoff.ts";
import { toNormalizedMentorText } from "./tamil-language-aliases.ts";

export type M10GuidanceScope =
  | "RANK_METRIC"
  | "HISTORICAL_MEANING"
  | "CHOICE_ORDER"
  | "EVIDENCE_PROVENANCE"
  | "PLACEMENT_REPORT"
  | "COST_PLANNING"
  | "PROJECT_EXPLORATION"
  | "COLLEGE_BRANCH_TRADEOFF"
  | "SYLLABUS_COMPARISON";

const RANK = /\b(?:overall|general|community|category)?\s*rank\b|தரவரிசை|ரேங்க்/i;
const HISTORICAL = /\b(?:historical|previous[- ]year|past\s+allotment|last\s+year)\b|முந்தைய|வரலாற்று/i;
const MEANING = /\b(?:mean|meaning|represent|indicate|what\s+is|explain|what\s+does\b.{0,24}\bshow)\b|எதைக்\s*காட்டு|என்ன\s*அர்த்த|என்னவென்று/i;
const VERIFICATION = /\b(?:verify|check|confirm|source|proof)\b|சரிபார்|உறுதி|எதை\s*verify/i;
const EXACT_FACT = /\b(?:exact|current|actual|how\s+much|what\s+is\s+the)\b|எவ்வளவு|சரியான\s*தொகை/i;

/** Scope comes from the student's present question, never from a model proposal. */
export function classifyM10GuidanceScope(question: string, pendingRankMetric = false): M10GuidanceScope | null {
  const q = toNormalizedMentorText(question).trim();
  if (!q) return null;
  const namedCollege = detectM9NamedCollegeCodes(q).length > 0;
  const unresolvedCollege = !namedCollege && /\b(?:at|in)\s+(?:[\p{L}]+\s+){0,4}(?:college|institute|university)\b/iu.test(q);
  if (RANK.test(q) || (pendingRankMetric && VERIFICATION.test(q))) return "RANK_METRIC";
  if ((/\b(?:arrang|order|sort|preference|choice)\w*\b|வரிசை|அடுக்க|ஒழுங்கு/i.test(q) &&
       /\b(?:cut[- ]?off|historical|previous|past)\b|கட்\s*ஆஃப்|முந்தைய/i.test(q))) return "CHOICE_ORDER";
  if (HISTORICAL.test(q) && (MEANING.test(q) || /\bnumber\b|எண்|மதிப்பெண்/i.test(q))) return "HISTORICAL_MEANING";
  if (/\b(?:verified|general\s+(?:information|guidance)|source|provenance)\b|சரிபார்க்கப்பட்டதா|பொதுவான\s*தகவலா/i.test(q) &&
      /\b(?:information|guidance|branch|college|course|programme|ece|verified|general)\b|தகவல்|பாடம்|கல்லூரி/i.test(q)) return "EVIDENCE_PROVENANCE";
  // These are questions about how to reason, not requests for a named institution's result.
  const isInstitutionSystemComparison = /\b(?:autonomous|affiliated|govt\.?\s*aided|self[- ]?financing|university\s+campus)\b|தன்னாட்சி|இணைப்பு/i.test(q);
  if (/\b(?:college|branch|course)\b|கல்லூரி|பாடப்பிரிவு/i.test(q) &&
      !isInstitutionSystemComparison &&
      /\b(?:versus|vs|trade[- ]?off|how\s+(?:should|do)\s+i\s+(?:think|choose)|what\s+matters|edukkuradha|edukuradha|average\s+college|preferred\s+branch|pidicha)\b|எப்படி\s*யோசிக்க|எதை\s*ஒப்பிட|முக்கியமா|எடுக்குறதா|சராசரி\s*கல்லூரி/i.test(q)) return "COLLEGE_BRANCH_TRADEOFF";
  if ((/\b(?:syllabus|curriculum)\b|பாடத்திட்ட/i.test(q)) &&
      (/\b(?:compare|comparison|besides|apart\s+from|other\s+than|what\s+(?:else|to)\s+(?:check|compare))\b|ஒப்பிட|பெயரைத்\s*தவிர|தவிர\s*என்ன/i.test(q)) &&
      !unresolvedCollege && !namedCollege) return "SYLLABUS_COMPARISON";
  if (/\b(?:highest\s+package|placement\s+(?:report|office|percentage|rate|advertis)|placed\s+students|\d+(?:\.\d+)?%\s+placed|salary\s+metric)\b|வேலைவாய்ப்பு\s*(?:அறிக்கை|சதவீதம்)|பிளேஸ்மென்ட்/i.test(q) &&
      !unresolvedCollege && !(namedCollege && EXACT_FACT.test(q))) return "PLACEMENT_REPORT";
  if (/\b(?:budget|afford\w*|commut\w*|daily\s+travel|fees?\s+alone|total\s+cost|cost\s+plan)\b|செலவுத்?\s*திட்டம்|செலவு|பயணம்/i.test(q) &&
      !unresolvedCollege && !(namedCollege && EXACT_FACT.test(q))) return "COST_PLANNING";
  if (/\b(?:projects?|extra\s+skills?|practical\s+work)\b|திட்டப்பணி|கூடுதல்\s*திறன்/i.test(q) &&
      /\b(?:what|which|how|learn|explore|college)\b|என்ன|எப்படி|பார்க்க/i.test(q)) return "PROJECT_EXPLORATION";
  return null;
}

export function buildM10GuidanceReply(scope: M10GuidanceScope, language: SupportedLanguage, branchCode?: string, question = ""): string {
  const ta = language === "ta";
  switch (scope) {
    case "RANK_METRIC":
      return ta
        ? "பொதுத் தரவரிசை (Overall/General Rank), சமூகப் பிரிவு தரவரிசை (Community Rank), 200-க்கு கணக்கிடும் TNEA கட்-ஆஃப் மதிப்பெண் — மூன்றும் வேறு அளவுகள். ஒரு எண்ணை ஒப்பிடும் முன் அது எந்த அளவு, ஆண்டு, சமூகப் பிரிவு, ஒதுக்கீட்டு வழி, சுற்று மற்றும் அதிகாரப்பூர்வ ஆதாரம் என்பதைச் சரிபார்க்கவும். வகை தெரியாத தரவரிசையை மதிப்பெண்ணாக மாற்றவோ இரு தரவரிசைகளை நேரடியாக ஒப்பிடவோ முடியாது; அதிகாரப்பூர்வ பட்டியலின் தலைப்பைக் காட்டினால் அதன் பொருளை விளக்கலாம்."
        : "Overall rank, community rank and the TNEA cutoff mark out of 200 are different measures. Before any comparison, check the number's metric, year, category, quota route, round and official source. An unlabelled rank cannot be converted to marks or compared with a different rank type. Check the official list heading first; I can explain what it means.";
    case "HISTORICAL_MEANING":
      return ta
        ? "இங்கு காட்டும் வரலாற்று மதிப்பெண், குறிப்பிட்ட ஆண்டு, சுற்று, ஒதுக்கீட்டு வழி மற்றும் சமூகப் பிரிவில் அதிகாரப்பூர்வ தற்காலிக ஒதுக்கீட்டுப் பட்டியலில் கண்டறியப்பட்ட குறைந்தபட்ச மதிப்பெண். இது அதிகாரப்பூர்வ இறுதி closing cutoff அல்ல; இந்த ஆண்டு இடம் கிடைக்கும் என்ற உறுதியும் அல்ல. அந்த எண்ணின் ஆதாரமும் அளவும் பொருந்துகிறதா என்று விவரப் பக்கத்தில் சரிபார்க்கவும்."
        : "A historical mark shown here is the lowest observed mark in an official provisional allotment list for its exact year, round, quota route and category. It is not an official final closing cutoff or a promise of a seat this year. Check the record's source and metric before using it as context.";
    case "CHOICE_ORDER": {
      const asksChoiceOneRisk =
        /(?:#1|choice\s*1|first\s+choice).*(?:கீழே|lower|chance|lose|போயிடுமா|பாதிக்குமா)|(?:கீழே\s*உள்ள|lower\s+choices?).*(?:chance|வாய்ப்பு|போயிடுமா|hurt)/i.test(question);
      if (asksChoiceOneRisk) {
        return ta
          ? "இல்லை — நீங்கள் விரும்பும் high-cutoff கல்லூரியை #1-ல் வைப்பதால் கீழே உள்ள (#2, #3...) விருப்பங்களின் வாய்ப்பு ஒருபோதும் போகாது. TNEA ஒதுக்கீட்டில் உங்கள் தரவரிசைப்படி #1 முதல் கீழ்நோக்கி வரிசையாக இடமிருக்கிறதா என்று பார்க்கப்படும்; #1 கிடைக்காவிட்டால் #2, #3 என அடுத்த கிடைக்கும் விருப்பத்தை இயல்பாகவே பரிசீலிப்பார்கள். எனவே உண்மையான முன்னுரிமைப்படி #1 முதல் வரிசைப்படுத்துங்கள்."
          : "No — putting a preferred high-cutoff college at #1 never hurts or cancels your chances for lower choices (#2, #3…). TNEA evaluates your preference list strictly from #1 downward: if #1 is full at your rank, #2, #3, and subsequent choices are evaluated normally. Always order choices by your genuine preference.";
      }
      const asksSafeOrBest =
        /\b(?:safe|best)\b|பாதுகாப்பான|சிறந்த/i.test(question);
      if (asksSafeOrBest) {
        return ta
          ? "எந்தக் கல்லூரியையும் 'பாதுகாப்பானது (safe)' என்றோ 'சிறந்த வரிசை (best order)' என்றோ முன்கூட்டி கணிக்க முடியாது; வரலாற்றுத் தரவு சேர்க்கை உத்தரவாதம் அல்ல. நீங்கள் விரும்பும் படிப்பு, கல்லூரி, பயணம் மற்றும் செலவு ஆகியவற்றைப் பார்த்து முன்னுரிமை வரிசையை நீங்களே முடிவு செய்யுங்கள்."
          : "I cannot label options as 'safe' or arrange choices into a single 'best order', because historical observations do not guarantee this year's admission. Set your own preference order based on branch, college, travel, and cost.";
      }
      return ta
        ? "முந்தைய கட்-ஆஃப் எண்களின் வரிசைப்படி உங்கள் விருப்பங்களைத் தானாக அடுக்க வேண்டாம். நீங்கள் உண்மையில் விரும்பும் படிப்பு, கல்லூரி, பயணம் மற்றும் செலவு ஆகியவற்றைப் பார்த்து முன்னுரிமை வரிசையை நீங்களே முடிவு செய்யுங்கள்; வரலாற்றுத் தரவு சேர்க்கை கணிப்பு அல்ல. இறுதியாகச் சமர்ப்பிக்கும் முன் நடப்பு TNEA விருப்பப் பதிவு விதிகளை அதிகாரப்பூர்வ கையேட்டில் சரிபார்க்கவும்."
        : "Do not automatically order choices by past cutoff marks. Set your own preference order after considering branch, college, travel and cost; historical observations do not predict this year's allotment. Verify the current official TNEA choice-entry rules before locking your list.";
    }
    case "EVIDENCE_PROVENANCE":
      return ta
        ? "ஆளுகை செய்யப்பட்ட கல்லூரி–படிப்பு பட்டியல் அந்த இணைப்பு பட்டியலிடப்பட்டிருப்பதை மட்டுமே உறுதிப்படுத்தும். பாடப்பிரிவு விளக்கம் மதிப்பாய்வு செய்யப்பட்ட பொதுக் கல்வித் தகவல்; குறிப்பிட்ட கல்லூரியின் ஆய்வகம், இன்டர்ன்ஷிப் அல்லது வேலைவாய்ப்பு முடிவுக்கான ஆதாரம் அல்ல. அவற்றுக்கு அந்தக் கல்லூரியின் நடப்பு அதிகாரப்பூர்வ ஆவணத்தைத் தனியாகக் கேட்டு சரிபார்க்கவும்."
        : "A governed college–programme listing verifies only that exact listed pair. A branch explanation is reviewed general education, not proof of that college's labs, internships or placements. Check the college's current official documents for those details.";
    case "PLACEMENT_REPORT":
      return ta
        ? "‘Highest package’ என்பது ஒருவரின் அதிகபட்ச எண்ணாக இருக்கலாம்; அது வழக்கமான மாணவர் முடிவைச் சொல்லாது. வேலைவாய்ப்பு அலுவலகத்திடம் ஒரே ஆண்டு மற்றும் குறிப்பிட்ட பாடப்பிரிவில் தகுதியானோர், பங்கேற்றோர், வேலை பெற்றோர், நடுத்தர/சராசரி சம்பளம், இன்டர்ன்ஷிப் விவரம் மற்றும் அறிக்கையின் ஆதாரம் ஆகியவற்றைக் கேளுங்கள். கல்லூரி முழு எண்ணையும் அந்தப் பாடப்பிரிவின் முடிவாகக் கருத வேண்டாம்."
        : "A highest package may describe one offer, not a typical outcome. Ask the placement office for same-year, branch-level eligible, participating and placed counts, median/average pay, internship scope and the published report. College-wide figures are not branch outcomes.";
    case "COST_PLANNING":
      if (/\b(?:higher\s+stud(?:y|ies)|postgraduate|masters?)\b|மேற்படிப்பு/i.test(question)) {
        return ta
          ? "மேற்படிப்பு எல்லா தொழில் வழிகளுக்கும் கட்டாயம் அல்ல; எந்தப் பணிக்கு Bachelor’s பட்டம் போதும், எதற்கு கூடுதல் தகுதி தேவை என்பதை அந்தத் துறையின் நடப்பு சேர்க்கை/வேலை அறிவிப்பில் பாருங்கள். மேற்படிப்பை யோசித்தால் கல்வி, பயணம்/விடுதி, உணவு மற்றும் பிற செலவுகளை தனியாக எழுதுங்கள்; உதவித்தொகை உறுதியாகும் வரை கிடைக்கும் என்று கணக்கிட வேண்டாம்."
          : "Higher study is not required for every pathway. Check current course or job requirements to see which roles accept a bachelor's degree and which need further qualifications. If you consider postgraduate study, budget tuition, travel/hostel, food and other costs separately; do not assume a scholarship before confirmation.";
      }
      return ta
        ? "செலவுத் திட்டத்தில் கல்விக் கட்டணம் மட்டுமல்ல: தினசரி பயணக் கட்டணம்/நேரம், விடுதி மற்றும் உணவு (தேவைப்பட்டால்), தேர்வு/ஆய்வகம் மற்றும் பிற கட்டணங்களையும் தனித்தனியாக எழுதுங்கள். உதவித்தொகை உறுதியாகும் வரை அதை கிடைத்த வரவாகக் கணக்கிட வேண்டாம். நடப்பு அதிகாரப்பூர்வ கட்டண அட்டவணை, போக்குவரத்து வழி மற்றும் சலுகைத் தகுதியை சரிபார்த்து உங்கள் குடும்பத்துடன் ஒப்பிடுங்கள்."
        : "Budget beyond tuition: write down daily travel cost and time, hostel/food if needed, exam/lab charges and other fees separately. Do not count a scholarship as available until eligibility and award are confirmed. Verify current official fee schedules, transport and concession rules before comparing options.";
    case "PROJECT_EXPLORATION": {
      const field = branchCode ? formatM9BranchLabel(branchCode, language) : ta ? "பாடப்பிரிவு" : "the field";
      return ta
        ? `${field} தொடர்பான சிறிய திட்டப்பணி செய்ய, அந்தப் படிப்பின் பாடப்பட்டியலில் உள்ள ஒரு கருத்தைத் தேர்ந்தெடுத்து அதன் பயன்பாட்டை வரைபடம் அல்லது எளிய மாதிரி மூலம் விளக்கிப் பாருங்கள். எந்தச் செய்முறை கருவிகள், வழிகாட்டுதல், பாதுகாப்பு மற்றும் இன்டர்ன்ஷிப் வாய்ப்புகள் உண்மையில் உள்ளன என்பதை கல்லூரியிடமும் தற்போதைய மாணவர்களிடமும் கேளுங்கள்; இங்கு அவை கல்லூரி-குறிப்பாக உறுதிப்படுத்தப்படவில்லை.`
        : `For ${field}, choose one concept from the published syllabus and explain an application with a sketch or simple model. Ask the college and current students which equipment, supervision, safety arrangements and internships actually exist; those college-specific opportunities are not verified here.`;
    }
    case "COLLEGE_BRANCH_TRADEOFF":
      return ta
        ? "ஒரு கல்லூரிப் பெயரையும் வேறொரு படிப்பையும் மட்டும் வைத்து வெற்றி முடிவைச் சொல்ல முடியாது. ஒவ்வொரு விருப்பத்திற்கும் பாடங்களில் உங்களுக்கு ஆர்வமா, பயணம்/மொத்த செலவு சாத்தியமா, அந்தக் கல்லூரியில் சரியான படிப்பு பட்டியலிடப்பட்டுள்ளதா, கற்றல் சூழலை நீங்கள் எப்படி சரிபார்ப்பீர்கள் என்பதைக் கேளுங்கள். இவற்றை ஒப்பிட்டு உங்கள் முன்னுரிமையை நீங்களே அமைக்கவும்; இது தரவரிசை அல்ல."
        : "A college name alone cannot settle a branch trade-off. For each option ask whether its subjects interest you, whether travel and total cost work, whether the exact programme is listed, and how you will verify the learning environment. Compare those factors and set your own preference order; this is not a ranking.";
    case "SYLLABUS_COMPARISON":
      return ta
        ? "பெயரைத் தவிர பாடத்திட்டத்தில் (syllabus) ஒப்பிட வேண்டிய முக்கிய அம்சங்கள்: (1) செமஸ்டர் வாரியான அடிப்படைப் பாடங்கள் (core subjects), (2) விருப்பப் பாடங்கள் (electives), (3) ஆய்வகங்கள் மற்றும் திட்டப்பணி (labs & projects) பங்கு, (4) கணிதம், நிரலாக்கம் அல்லது வன்பொருள் ஆழம். நீங்கள் பார்க்கும் கல்லூரிகளின் அதிகாரப்பூர்வ பாடத்திட்ட ஆவணத்தில் இவற்றை ஒப்பிடுங்கள்."
        : "Besides the branch name, compare four things in the syllabus: (1) core subjects across semesters, (2) electives and specialisations, (3) lab and project coursework weight, and (4) math versus software or hardware depth. Check those directly in each college's official syllabus document.";
  }
}
