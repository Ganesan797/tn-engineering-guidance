import type { SupportedLanguage } from "../m5/bilingual-copy.ts";

export type OfficialKnowledgeId =
  | "K01"
  | "K02"
  | "K03"
  | "K04"
  | "K05"
  | "K06"
  | "K07"
  | "K08"
  | "K09"
  | "K10"
  | "K11"
  | "K12";

export interface OfficialTneaKnowledgeUnit {
  readonly knowledgeId: OfficialKnowledgeId;
  readonly topic: string;
  readonly intent: string;
  readonly ta: string;
  readonly en: string;
  readonly supportedClaims: readonly string[];
  readonly sourceId: string;
  readonly sourceUrl: string;
  readonly issuingAuthority: string;
  readonly applicableYear: string;
  readonly clauseReference: string;
  readonly eligibilityConditions: readonly string[];
  readonly exceptionsAndLimitations: readonly string[];
  readonly verificationStatus: "VERIFIED_FOR_2026" | "VERIFIED_WITH_ANNUAL_CHECK" | "VERIFIED_GENERAL_GUIDANCE";
  readonly reviewStatus: "REVIEWED_FOR_M11_T02";
  readonly queryAliases: readonly string[];
}

export const OFFICIAL_TNEA_KNOWLEDGE: readonly OfficialTneaKnowledgeUnit[] = Object.freeze([
  {
    knowledgeId: "K01",
    topic: "Nativity and certificate requirements",
    intent: "ELIGIBILITY_NATIVITY_AND_CERTIFICATES",
    ta:
      "TNEA 2026 தகவல் கையேட்டின்படி, 8-ஆம் வகுப்பு முதல் 12-ஆம் வகுப்பு வரை தமிழ்நாட்டில் படித்த மாணவர்களுக்குத் தனி இருப்பிடச் சான்றிதழ் (Nativity Certificate) தேவையில்லை; அவர்களின் பள்ளிப் பயில் மற்றும் மாற்றுச் சான்றிதழ்களே போதுமானவை. தமிழ்நாட்டைப் பூர்வீகமாகக் கொண்டு 8–12 வகுப்புகளில் ஏதேனும் ஒன்றை வெளிமாநிலம் அல்லது வெளிநாட்டில் படித்த மாணவர்கள் மட்டும் டிஜிட்டல் கையொப்பமிட்ட e-Nativity சான்றிதழைச் சமர்ப்பிக்க வேண்டும். இருப்பிடச் சான்று விதி மட்டும் OC/BC ஒதுக்கீட்டுத் தகுதியைத் தீர்மானிக்காது; அதற்கான நடப்பு நிபந்தனைகளை அதிகாரப்பூர்வ TNEA கையேட்டில் சரிபார்க்கவும். மத்திய அரசு/பொதுத்துறை ஊழியர்களின் பிள்ளைகள் மற்றும் பிற சிறப்பு விதிவிலக்குகளுக்கும் அதிகாரப்பூர்வ TNEA கையேட்டை (tneaonline.org) சரிபார்க்கவும்.",
    en:
      "Per the TNEA 2026 Information Brochure, candidates who studied Classes 8 to 12 in Tamil Nadu do not need a separate Nativity Certificate; their school study records and Transfer Certificate suffice. Tamil Nadu natives who studied any of Classes 8–12 outside Tamil Nadu must submit a digitally signed e-Nativity Certificate. The nativity rule alone does not determine OC/BC reservation eligibility; verify the current reservation conditions in the official TNEA Information Brochure. For Central Government/PSU employee children and other special nativity exceptions, verify the exact clauses in the official brochure on tneaonline.org.",
    supportedClaims: [
      "Candidates who studied Classes 8–12 in Tamil Nadu do not need a separate Nativity Certificate.",
      "TN natives who studied any of Classes 8–12 outside Tamil Nadu must submit a digitally signed e-Nativity Certificate.",
      "Special nativity exceptions (such as Central Govt/PSU employee wards) are governed by the official TNEA Information Brochure.",
    ],
    sourceId: "SRC-01",
    sourceUrl: "https://www.tneaonline.org/",
    issuingAuthority: "Directorate of Technical Education (DoTE), Tamil Nadu",
    applicableYear: "2026-27 (verify for future cycles)",
    clauseReference: "TNEA 2026 Information Brochure — Nativity & Certificate Requirements",
    eligibilityConditions: [
      "Classes 8–12 in Tamil Nadu (no separate Nativity Certificate needed)",
      "TN native with any of Classes 8–12 outside TN (e-Nativity Certificate required)",
    ],
    exceptionsAndLimitations: [
      "Do not confuse Classes 8–12 Nativity rule with Classes 6–12 7.5% Government School reservation rule.",
      "Future-cycle certificate rules and formats must be re-verified on tneaonline.org.",
    ],
    verificationStatus: "VERIFIED_FOR_2026",
    reviewStatus: "REVIEWED_FOR_M11_T02",
    queryAliases: ["nativity", "nativity certificate", "இருப்பிடச் சான்றிதழ்", "8 to 12", "outside tamil nadu"],
  },
  {
    knowledgeId: "K02",
    topic: "Educational background, normalization and improvement marks",
    intent: "ELIGIBILITY_BOARD_NORMALIZATION_IMPROVEMENT",
    ta:
      "TNEA சேர்க்கைக்கு தமிழ்நாடு மாநிலப் பாடத்திட்டம் (State Board), CBSE மற்றும் அங்கீகரிக்கப்பட்ட பிற வாரிய மாணவர்கள் விண்ணப்பிக்கலாம். கல்வி கட்-ஆஃப் (200-க்கு) = கணிதம் + (இயற்பியல் ÷ 2) + (வேதியியல் ÷ 2). பிற வாரிய மாணவர்களுக்கு அந்தந்த வாரியத்தின் அதிகபட்ச மதிப்பெண்களுடன் ஒப்பிட்டு அதிகாரப்பூர்வ Normalization முறை பயன்படுத்தப்படும் (நடப்பு ஆண்டு வாரிய உச்ச மதிப்பெண்கள் அதிகாரப்பூர்வமாக அறிவிக்கப்படும்). 2005-க்குப் பிறகான அரசாணைப்படி, தேர்ச்சி பெற்ற பாடங்களில் எழுதும் Improvement தேர்வு மதிப்பெண்கள் TNEA கட்-ஆஃப் கணக்கீட்டிற்கு எடுத்துக்கொள்ளப்படாது; முதல் முயற்சி மதிப்பெண்களே கணக்கில் கொள்ளப்படும் (தகுதி மற்றும் நடப்பு விதிகளை tneaonline.org கையேட்டில் உறுதிப்படுத்தவும்).",
    en:
      "Both Tamil Nadu State Board, CBSE, and other recognized board candidates can apply to TNEA. Academic cutoff out of 200 = Maths + (Physics / 2) + (Chemistry / 2). For other boards such as CBSE, TNEA applies official subject-wise normalization against the highest marks in the respective board (current-year board maxima are published officially during admission). Under post-2005 TN rules, improvement exam marks for already-passed subjects are not counted toward TNEA cutoff; original first-attempt marks apply. Always verify current-cycle eligibility clauses in the official TNEA Information Brochure on tneaonline.org.",
    supportedClaims: [
      "Academic cutoff out of 200 is Maths + Physics/2 + Chemistry/2.",
      "Other recognized boards (including CBSE) undergo official subject-wise normalization per TNEA Information Brochure.",
      "Post-2005 improvement marks for already-passed subjects are not counted for TNEA cutoff; original marks apply.",
    ],
    sourceId: "SRC-01",
    sourceUrl: "https://www.tneaonline.org/",
    issuingAuthority: "Directorate of Technical Education (DoTE), Tamil Nadu",
    applicableYear: "2026-27 (verify for future cycles)",
    clauseReference: "TNEA 2026 Information Brochure — Qualifying Examination, Normalization & Improvement Marks",
    eligibilityConditions: [
      "Pass in HSC Academic (Maths, Physics, Chemistry) or equivalent recognized board exam",
      "Deterministic eligibility engine remains authoritative for pass/fail and minimum percentage checks",
    ],
    exceptionsAndLimitations: [
      "Never fabricate current-year CBSE/other-board highest marks used for normalization.",
      "Compartment/re-appear pass rules differ from improvement of an already-passed subject; verify in official brochure.",
    ],
    verificationStatus: "VERIFIED_FOR_2026",
    reviewStatus: "REVIEWED_FOR_M11_T02",
    queryAliases: ["cbse", "normalization", "improvement exam", "improvement marks", "state board"],
  },
  {
    knowledgeId: "K03",
    topic: "Government-school 7.5% preferential reservation",
    intent: "RESERVATION_SEVEN_POINT_FIVE",
    ta:
      "தமிழ்நாடு சட்டம் 14/2021-ன் படி, தமிழ்நாடு அரசுப் பள்ளிகளில் 6 முதல் 12-ஆம் வகுப்பு வரை தொடர்ந்து பயின்ற மாணவர்கள் 7.5% முன்னுரிமை ஒதுக்கீட்டிற்குத் தகுதியுடையவர்கள் (அரசு, மாநகராட்சி, நகராட்சி, ஆதிதிராவிடர்/பழங்குடியினர் நல, கள்ளர் சீரமைப்பு, வனத்துறை மற்றும் அரசுத் துறைப் பள்ளிகள்). அரசு உதவி பெறும் (Govt-Aided) மற்றும் தனியார் பள்ளிகள் 7.5% அரசுப் பள்ளி ஒதுக்கீட்டின் கீழ் வராது. விண்ணப்பத்தில் 7.5% தேர்வு செய்வது மட்டுமே தகுதியை உறுதிப்படுத்தாது — 6 முதல் 12-ஆம் வகுப்பு வரையிலான அரசுப் பள்ளிப் பயில் விவரங்களின் TNEA அதிகாரப்பூர்வ சரிபார்ப்பே தகுதியைத் தீர்மானிக்கும். துல்லியமான ஆவணச் சரிபார்ப்பு நடைமுறை, சான்றிதழ் வடிவம் மற்றும் விதிவிலக்குகள் இங்கு தனித்தனியே உறுதிப்படுத்தப்படவில்லை; நடப்பு ஆண்டு அதிகாரப்பூர்வ TNEA தகவல் கையேடு மற்றும் அறிவுறுத்தல்களை tneaonline.org-ல் சரிபார்க்கவும்.",
    en:
      "Under Tamil Nadu Act No. 14 of 2021, candidates who studied continuously from Class 6 to Class 12 in eligible Tamil Nadu Government schools (Government, Corporation, Municipal, Adi Dravidar & Tribal Welfare, Kallar Reclamation, Forest Department, and Government-department-managed schools) qualify for 7.5% horizontal preferential reservation. Government-aided and private schools are not eligible under the 7.5% Government School quota. Selecting 7.5% on the form does not by itself establish eligibility — official TNEA verification of Class 6–12 Government-school study details governs eligibility. Specific certificate formats, signing authorities, and verification procedures are not independently verified here; check the current official TNEA Information Brochure and instructions on tneaonline.org.",
    supportedClaims: [
      "Continuous Class 6–12 study in eligible TN Government schools is required under TN Act 14/2021.",
      "Government-aided and private schools do not qualify for the 7.5% Government School reservation.",
      "Selecting the quota does not confirm eligibility; official TNEA verification of Class 6–12 Government-school study details governs eligibility per official instructions on tneaonline.org.",
    ],
    sourceId: "SRC-04",
    sourceUrl: "https://www.tneaonline.org/",
    issuingAuthority: "Government of Tamil Nadu (Act No. 14 of 2021) & DoTE",
    applicableYear: "2026-27 (verify annual applicability)",
    clauseReference: "TN Act No. 14 of 2021 & TNEA 2026 Information Brochure Section 7.1 — 7.5% Preferential Reservation",
    eligibilityConditions: [
      "Continuous Class 6–12 study in eligible TN Government schools",
      "Official TNEA verification of Class 6–12 Government-school study details per current official instructions",
    ],
    exceptionsAndLimitations: [
      "Do not infer eligibility from a student's self-declared school history alone; deterministic eligibility engine remains authoritative.",
      "Exact documentation formats, signing authorities, and verification workflows require verification against current official TNEA instructions on tneaonline.org.",
      "Eligibility verification does not guarantee a specific college or branch allotment.",
    ],
    verificationStatus: "VERIFIED_WITH_ANNUAL_CHECK",
    reviewStatus: "REVIEWED_FOR_M11_T02",
    queryAliases: ["7.5%", "7.5 quota", "govt school quota", "aided school 7.5", "act 14/2021"],
  },
  {
    knowledgeId: "K04",
    topic: "TNEA counselling procedures and upward movement",
    intent: "COUNSELLING_PROCEDURES_AND_UPWARD",
    ta:
      "TNEA கலந்தாய்வு நடைமுறை: (1) விருப்பப் பதிவு (Choice Filling): உங்கள் உண்மையான முன்னுரிமைப்படி விருப்பம் #1 முதல் கீழ்நோக்கி வரிசைப்படுத்தவும்; #1 முதல் வரிசையாகவே இடம் பரிசீலிக்கப்படும். (2) தற்காலிக ஒதுக்கீடு (Tentative Allotment) வெளியானதும் குறிப்பிட்ட காலக்கெடுவிற்குள் 'Accept & Join' (அந்தக் கல்லூரியில் சேர), 'Accept & Upward' (தற்போதைய இடத்தைத் தக்கவைத்து மேல் விருப்பம் #1 நோக்கி நகர), அல்லது அதிகாரப்பூர்வ விதிகளின் கீழ் 'Decline & Upward / Next Round' விருப்பத்தைத் தேர்வு செய்ய வேண்டும். (3) முக்கியம்: 'Accept & Upward'-ல் மேலே உள்ள சிறந்த விருப்பம் கிடைத்தால் உங்கள் பழைய தற்காலிக இடம் தானாகவே ரத்தாகிவிடும்; பழைய இடத்திற்குத் திரும்ப முடியாது. (4) காலக்கெடுவைத் தவறவிட்டால் (Missed Deadline) அந்த ஒதுக்கீட்டை இழக்கும் அபாயம் உள்ளது — உடனடியாக tneaonline.org, அருகிலுள்ள TFC அல்லது tneacare@gmail.com-ஐத் தொடர்புகொள்ளவும். (5) முதன்மை சுற்றுகளுக்குப் பிறகு காலியிடங்களுக்கு DoTE அறிவிப்பின்படி Supplementary கலந்தாய்வு நடைபெறும்; நடப்பு ஆண்டு தேதிகளை tneaonline.org-ல் மட்டுமே சரிபார்க்கவும்.",
    en:
      "TNEA counselling flow: (1) Choice Filling: List choices strictly from Choice #1 downward in your genuine preference order; allotment checks top-down from #1. (2) Tentative Allotment: Within the portal deadline, choose 'Accept & Join' (confirm and join that college), 'Accept & Upward' (hold current seat while seeking a higher choice toward #1), or 'Decline & Upward / Next Round' as permitted by current rules. (3) Crucial rule: If 'Accept & Upward' upgrades you to a higher preference, your previous tentative seat is automatically cancelled and cannot be reclaimed; if no higher seat opens, you retain the current seat. (4) Missed deadline: Missing confirmation forfeits the tentative seat and may affect further round eligibility — check tneaonline.org and contact your nearest TFC or tneacare@gmail.com immediately. (5) Subsequent rounds and supplementary counselling (when notified by DoTE for remaining vacancies) follow official schedules published only on tneaonline.org.",
    supportedClaims: [
      "Choices are evaluated strictly top-down from Choice #1.",
      "Under Accept & Upward, receiving an upgraded higher preference automatically cancels the previous tentative seat.",
      "Missing the confirmation deadline risks forfeiting the tentative allotment; escalate to TFC / tneacare@gmail.com.",
      "Round schedules and supplementary counselling terms are governed strictly by current-year notifications on tneaonline.org.",
    ],
    sourceId: "SRC-02",
    sourceUrl: "https://www.tneaonline.org/",
    issuingAuthority: "Directorate of Technical Education (DoTE), Tamil Nadu",
    applicableYear: "2026-27 (verify current-cycle schedule)",
    clauseReference: "TNEA 2026 Information Brochure & Counselling Instructions — Allotment Confirmation & Upward Movement",
    eligibilityConditions: ["Applies to ranked TNEA candidates participating in online counselling rounds"],
    exceptionsAndLimitations: [
      "Never fabricate current-year round dates, confirmation window hours, or supplementary cutoffs.",
    ],
    verificationStatus: "VERIFIED_FOR_2026",
    reviewStatus: "REVIEWED_FOR_M11_T02",
    queryAliases: ["upward movement", "accept and upward", "decline and upward", "missed deadline", "supplementary counselling"],
  },
  {
    knowledgeId: "K05",
    topic: "Regular, Aided and Self-Supporting (SS) programmes",
    intent: "PROGRAMME_TYPE_REGULAR_AIDED_SS",
    ta:
      "தமிழ்நாடு பொறியியல் கல்லூரிகளில் மூன்று முக்கியப் பிரிவு வகைகள் உள்ளன: (1) அரசு / பல்கலைக்கழக Regular பிரிவுகள்: அரசின் நேரடி நிதியுதவியுடன் இயங்குவதால் கல்விக் கட்டணம் பொதுவாகக் குறைவு. (2) அரசு உதவி பெறும் (Government-Aided) பிரிவுகள்: அரசு மானியம் பெறும் பிரிவுகள் (எ.கா. PSG Tech, CIT Coimbatore, TCE). (3) சுயநிதி / Self-Supporting (SS) பிரிவுகள்: பல்கலைக்கழக வளாகங்கள் (CEG, MIT, ACTech) மற்றும் அரசு உதவி பெறும் கல்லூரிகளிலும் அரசு மானியம் இன்றி தனி TNEA குறியீட்டுடன் (எ.கா. CS vs CM (SS), EC vs EM (SS)) நடத்தப்படும் பிரிவுகள் — இவற்றில் கல்விக் கட்டணம் Regular/Aided பிரிவுகளை விடப் பொதுவாக அதிகமாக இருக்கும். முக்கியம்: ஒரே கல்லூரியில் Regular மற்றும் (SS) பிரிவுகளுக்குக் கட்டணம், சலுகை வரம்புகள், பாடத்திட்டம்/ஆய்வக ஏற்பாடு மற்றும் வேலைவாய்ப்பு நடைமுறைகள் ஒரே மாதிரி இருக்கும் என்று ஊகிக்க வேண்டாம் — அதிகாரப்பூர்வ TNEA குறியீடு, DOTE/கல்லூரி கட்டண அட்டவணை மற்றும் கல்லூரி இணையதளத்தில் நேரடியாகச் சரிபார்க்கவும்.",
    en:
      "TNEA engineering programmes fall into three funding structures: (1) Government / University Regular streams: state-funded with lower tuition fees; (2) Government-Aided streams: state grant-in-aid programmes (e.g., at PSG Tech, CIT Coimbatore, TCE); (3) Self-Supporting (SS) streams: unaided programmes offered even inside University campuses (CEG, MIT, ACTech) and Aided colleges under separate TNEA branch codes (e.g., CS vs CM (SS), EC vs EM (SS)), which typically carry higher tuition fees than Regular/Aided seats. Important: Do not assume identical fees, scholarship/waiver caps, curriculum/lab arrangements, or placement policies between Regular and (SS) variants — verify the exact TNEA code, current DOTE/college fee circular, and official college website before choosing.",
    supportedClaims: [
      "University and Aided campuses can offer both Regular/Aided and Self-Supporting (SS) seats under separate TNEA programme codes (e.g., CS vs CM).",
      "Self-Supporting (SS) programmes are unaided and typically have higher tuition than Regular/Aided streams.",
      "Do not assume identical fees, curriculum, facilities, placements, or scholarship caps between variants; verify with the institution and DOTE.",
    ],
    sourceId: "SRC-01",
    sourceUrl: "https://www.tneaonline.org/",
    issuingAuthority: "Directorate of Technical Education (DoTE), Tamil Nadu",
    applicableYear: "2026-27 (verify current fee circulars)",
    clauseReference: "TNEA 2026 Information Brochure & Governed 2026 Seat Matrix (58 SS offerings / 24 dual-variant pairs)",
    eligibilityConditions: ["Applies across all TNEA General and 7.5% seat-matrix choices"],
    exceptionsAndLimitations: [
      "Exact rupee differences between Regular and (SS) fees are institution- and year-specific (UNKNOWN unless checked in official circular).",
    ],
    verificationStatus: "VERIFIED_FOR_2026",
    reviewStatus: "REVIEWED_FOR_M11_T02",
    queryAliases: ["self supporting", "self-supporting", "ss vs regular", "regular vs ss", "aided vs ss", "cm vs cs"],
  },
  {
    knowledgeId: "K06",
    topic: "Government-school 7.5% financial assistance (G.O. 221)",
    intent: "FINANCIAL_ASSISTANCE_SEVEN_POINT_FIVE",
    ta:
      "தமிழ்நாடு சட்டம் 14/2021, அரசாணை G.O. (Ms.) No. 221 (உயர்கல்வி (J2) துறை, 15.11.2021) மற்றும் TNEA 2026 தகவல் கையேடு பிரிவு 7.1-ன் கீழ், சரிபார்க்கப்பட்டு ஒற்றைச் சாளரக் கலந்தாய்வு மூலம் 7.5% அரசுப் பள்ளி ஒதுக்கீட்டில் சேர்க்கை பெறும் தகுதியுள்ள மாணவர்களுக்குப் பொருந்தும் கல்விக் கட்டணம் (Tuition Fee), விடுதிக் கட்டணம் (Hostel Fee) மற்றும் மேம்பாட்டுக் கட்டணம் (Development Fee) ஆகியவற்றைத் தமிழ்நாடு அரசு செலுத்தும். முக்கியம்: விடுதிக் கட்டணம் (Hostel Fee) வேறு, உணவுச் செலவு (Mess Expenses) வேறு — உணவுச் செலவு, கலந்தாய்வுக் கட்டணம், போக்குவரத்து, புத்தகங்கள் அல்லது பிற கல்லூரிச் செலவுகள் அரசாணையில் உள்ளடக்கப்பட்டுள்ளனவா என்பதைத் தனி அதிகாரப்பூர்வ ஆதாரமின்றி இலவசம் எனக் கருத வேண்டாம்; சேரும் கல்லூரியிலும் tneaonline.org (2026–27 கையேடு பிரிவு 7.1)-லும் உறுதிப்படுத்தவும்.",
    en:
      "Under Tamil Nadu Act No. 14 of 2021, G.O. (Ms.) No. 221 (Higher Education (J2) Department, dated 15.11.2021), and TNEA 2026 Information Brochure Section 7.1, for a student who is verified, allotted, and admitted under the 7.5% Government School reservation through single-window counselling, the Government of Tamil Nadu pays the applicable tuition fee, hostel fee, and development fee. Important: distinguish hostel fees from mess expenses — do not assume mess charges, counselling fees, transport, books, or other institutional charges are automatically covered without separate official confirmation; verify current-cycle terms in the TNEA 2026 Information Brochure (Section 7.1, tneaonline.org) and with the allotted college.",
    supportedClaims: [
      "Under G.O. (Ms.) No. 221 (15.11.2021) and TNEA 2026 Information Brochure Section 7.1, the Government pays applicable tuition, hostel, and development fees for verified students allotted and admitted under 7.5% single-window counselling.",
      "Hostel fees are distinct from mess expenses; mess charges, counselling fees, transport, and unlisted costs are not assumed covered without separate authoritative confirmation.",
    ],
    sourceId: "SRC-04",
    sourceUrl: "https://www.tneaonline.org/",
    issuingAuthority: "Higher Education (J2) Department, Government of Tamil Nadu & DoTE",
    applicableYear: "2026-27 (verify annual G.O. & brochure updates)",
    clauseReference: "G.O. (Ms.) No. 221 (Higher Education (J2) Dept., 15.11.2021) & TNEA 2026 Information Brochure Section 7.1",
    eligibilityConditions: [
      "Verified 7.5% Government School quota eligibility (Classes 6–12)",
      "Allotted and admitted through TNEA single-window counselling under the 7.5% quota",
    ],
    exceptionsAndLimitations: [
      "TNEA 2026 Brochure Section 7.1 explicitly specifies tuition, hostel, and development fees; mess expenses and counselling fees are not inferred as covered without separate authoritative proof.",
      "Exact institutional reimbursement norms and Self-Supporting (SS) applicability must be verified against current official circulars.",
    ],
    verificationStatus: "VERIFIED_WITH_ANNUAL_CHECK",
    reviewStatus: "REVIEWED_FOR_M11_T02",
    queryAliases: ["7.5 hostel", "7.5 development fee", "7.5 fee free", "go 221", "g.o. 221"],
  },
  {
    knowledgeId: "K07",
    topic: "First Graduate tuition fee concession",
    intent: "SCHOLARSHIP_FIRST_GRADUATE",
    ta:
      "முதல் பட்டதாரி (First Graduate — G.O. Ms. No. 85, TNEA 2026 கையேடு பக். 11–12) சலுகை பெற, குடும்பத்தில் இதற்கு முன் யாரும் பட்டப்படிப்பு முடிக்கவில்லை என்பதற்கான டிஜிட்டல் கையொப்பமிட்ட e-Certificate (Headquarters Deputy Tahsildar வழங்கியது) மற்றும் கூட்டு உறுதிமொழி (Joint Declaration) சமர்ப்பிக்க வேண்டும் (சகோதரர்/சகோதரி ஏற்கனவே இச்சலுகையைப் பெற்றிருந்தால் பொருந்தாது). இது அரசு, அரசு உதவி பெறும் மற்றும் சுயநிதி கல்லூரிகளில் கல்விக் கட்டணத்திற்கு (Tuition Fee) மட்டுமே பொருந்தும் — விடுதி, உணவு, போக்குவரத்து மற்றும் பிற கட்டணங்கள் தனி. பிற திட்டங்களுடன் சேர்த்துப் பெறுவதற்கான விதிகளை tneaonline.org மற்றும் கல்லூரி உதவித்தொகைப் பிரிவில் சரிபார்க்கவும்.",
    en:
      "Under the First Graduate Tuition Fee Concession (G.O. Ms. No. 85, TNEA 2026 Brochure pp. 11–12), candidates must submit an official First Graduate Certificate (digitally signed e-Certificate from the HQ Deputy Tahsildar) plus a Joint Declaration confirming no prior graduate in the family (ineligible if a sibling already availed it). It applies to tuition fee concession only across Government, Aided, and Self-Financing colleges — hostel, mess, transport, and other charges remain separate. Verify exact terms and non-duplication rules with other schemes on tneaonline.org and the college scholarship office.",
    supportedClaims: [
      "Requires HQ Deputy Tahsildar digitally signed e-Certificate and Joint Declaration under G.O. Ms. No. 85.",
      "Not eligible if a sibling already availed the First Graduate concession.",
      "Covers tuition fee concession only, not total education cost (hostel/mess/transport separate).",
    ],
    sourceId: "SRC-01",
    sourceUrl: "https://www.tneaonline.org/",
    issuingAuthority: "Government of Tamil Nadu (G.O. Ms. No. 85) & DoTE",
    applicableYear: "2026-27 (verify for future cycles)",
    clauseReference: "TNEA 2026 Information Brochure pp. 11–12 — First Graduate Tuition Fee Concession",
    eligibilityConditions: [
      "No prior graduate in the family; sibling has not previously availed the concession",
      "Digitally signed e-Certificate + Joint Declaration uploaded and verified",
    ],
    exceptionsAndLimitations: [
      "Tuition-only concession; does not cover hostel, mess, transport, or exam fees.",
    ],
    verificationStatus: "VERIFIED_FOR_2026",
    reviewStatus: "REVIEWED_FOR_M11_T02",
    queryAliases: ["first graduate", "முதல் பட்டதாரி", "go 85"],
  },
  {
    knowledgeId: "K08",
    topic: "Pudhumai Penn scheme (Girls)",
    intent: "SCHOLARSHIP_PUDHUMAI_PENN",
    ta:
      "புதுமைப் பெண் திட்டம் (மூவலூர் ராமாமிர்தம் அம்மையார் உயர்கல்வி உறுதித் திட்டம்): தமிழ்நாடு அரசுப் பள்ளிகளில் (மற்றும் அரசின் நடப்பு அறிவிப்பின் கீழ் வரும் தமிழ் வழி அரசு உதவி பெறும் பள்ளிகளில்) 6 முதல் 12-ஆம் வகுப்பு வரை படித்து, அங்கீகரிக்கப்பட்ட உயர்கல்வி (B.E./B.Tech இன்ஜினியரிங் உட்பட) பயிலும் மாணவிகளுக்கு (Girls) மாதம் ₹1,000 நேரடி வங்கிக் கணக்கில் (DBT) வழங்கப்படுகிறது. விண்ணப்ப நடைமுறை மற்றும் அதிகாரப்பூர்வ விண்ணப்பத் தளம் இங்கு உறுதிப்படுத்தப்படவில்லை — நடப்பு ஆண்டு விண்ணப்ப நடைமுறை மற்றும் தனிப்பட்ட தகுதியைத் தமிழ்நாடு சமூக நலன் மற்றும் மகளிர் உரிமைத் துறை இணையதளம் (https://www.tnsocialwelfare.tn.gov.in/) மற்றும் அதிகாரப்பூர்வ அறிவிப்புகள் மூலம் சரிபார்க்கவும்; தனிப்பட்ட தகுதியை இந்தத் தளம் உறுதிப்படுத்தாது.",
    en:
      "Pudhumai Penn (Moovalur Ramamirtham Ammaiyar Higher Education Assurance Scheme) provides Rs. 1,000 per month via Direct Benefit Transfer (DBT) to eligible girl students enrolled in recognized undergraduate/professional degrees (including B.E./B.Tech) who studied Classes 6–12 in Tamil Nadu Government schools (and Tamil-medium Government-aided schools as notified under current TN Government orders). The exact application procedure and application portal are not independently verified here and require official verification — refer to the Social Welfare & Women Empowerment Department, Government of Tamil Nadu (https://www.tnsocialwelfare.tn.gov.in/) and official notifications for current application steps; this pilot cannot confirm individual eligibility.",
    supportedClaims: [
      "Provides Rs. 1,000/month DBT to eligible girl students in recognized UG/professional courses including B.E./B.Tech.",
      "Requires Class 6–12 TN Government school study (and notified Tamil-medium Govt-aided school criteria per current TN Government orders).",
      "Official public department reference is the Social Welfare & Women Empowerment Department (https://www.tnsocialwelfare.tn.gov.in/); exact application workflow and portal require official verification.",
    ],
    sourceId: "SRC-05",
    sourceUrl: "https://www.tnsocialwelfare.tn.gov.in/",
    issuingAuthority: "Social Welfare & Women Empowerment Department, Government of Tamil Nadu",
    applicableYear: "2026-27 (verify current official notification)",
    clauseReference: "Social Welfare & Women Empowerment Dept. — Pudhumai Penn Higher Education Assurance Scheme Guidelines",
    eligibilityConditions: [
      "Girl students enrolled in recognized regular UG/diploma/professional courses (including B.E./B.Tech)",
      "Class 6–12 TN Government school (or officially notified Tamil-medium Govt-aided school)",
    ],
    exceptionsAndLimitations: [
      "Exact application procedure and portal destination are UNKNOWN / not independently verified here and require official verification via https://www.tnsocialwelfare.tn.gov.in/.",
      "Distance/open university courses are generally excluded; individual eligibility cannot be confirmed by this pilot.",
    ],
    verificationStatus: "VERIFIED_WITH_ANNUAL_CHECK",
    reviewStatus: "REVIEWED_FOR_M11_T02",
    queryAliases: ["pudhumai penn", "புதுமைப் பெண்", "moovalur"],
  },
  {
    knowledgeId: "K09",
    topic: "Tamil Pudhalvan scheme (Boys)",
    intent: "SCHOLARSHIP_TAMIL_PUDHALVAN",
    ta:
      "தமிழ்ப் புதல்வன் திட்டம்: தமிழ்நாடு அரசுப் பள்ளிகள் (மற்றும் அரசின் நடப்பு அறிவிப்பின் கீழ் வரும் தமிழ் வழி அரசு உதவி பெறும் பள்ளிகள்) ஆகியவற்றில் 6 முதல் 12-ஆம் வகுப்பு வரை படித்து, அங்கீகரிக்கப்பட்ட உயர்கல்வி (B.E./B.Tech இன்ஜினியரிங் உட்பட) பயிலும் மாணவர்களுக்கு (Boys) மாதம் ₹1,000 நேரடி வங்கிக் கணக்கில் (DBT) வழங்கப்படுகிறது (புதுமைப் பெண் மாணவிகளுக்கானது; தமிழ்ப் புதல்வன் மாணவர்களுக்கானது). துல்லியமான விண்ணப்ப நடைமுறை, அதிகாரப்பூர்வ விண்ணப்பத் தளம் மற்றும் அரசு உதவி பெறும் பள்ளி தமிழ் வழிச் சான்று சரிபார்ப்பு விவரங்கள் இங்கு முதன்மை அரசாணையின் மூலம் தனித்தனியே உறுதிப்படுத்தப்படவில்லை — நடப்பு ஆண்டு விண்ணப்ப வழிமுறைகளையும் தனிப்பட்ட தகுதியையும் தமிழ்நாடு அரசு இணையதளம் (https://www.tn.gov.in/), அதிகாரப்பூர்வ அறிவிப்புகள் மற்றும் சேரும் கல்லூரியின் அதிகாரப்பூர்வ உதவித்தொகை அறிவிப்புகளின் மூலம் சரிபார்க்கவும்; தனிப்பட்ட தகுதியை இந்தத் தளம் உறுதிப்படுத்தாது.",
    en:
      "Tamil Pudhalvan provides Rs. 1,000 per month via Direct Benefit Transfer (DBT) to eligible boy students enrolled in recognized undergraduate/professional degrees (including B.E./B.Tech) who studied Classes 6–12 in Tamil Nadu Government schools (and Tamil-medium Government-aided schools as notified under current TN Government orders). This is distinct from Pudhumai Penn, which is for girl students. The exact step-by-step application workflow, portal procedure, and aided-school medium verification rules are not independently verified against primary Government Order text here — verify current application instructions and individual eligibility through official Government of Tamil Nadu notifications (https://www.tn.gov.in/) and your allotted college's official scholarship instructions; this pilot cannot confirm individual eligibility.",
    supportedClaims: [
      "Provides Rs. 1,000/month DBT to eligible boy students in recognized UG/professional courses including B.E./B.Tech.",
      "Requires Class 6–12 TN Government school study (and notified Tamil-medium Govt-aided school criteria per current TN Government orders).",
      "Distinct from Pudhumai Penn (girls vs. boys); exact application workflow and portal steps require verification against current official TN Government notifications.",
    ],
    sourceId: "SRC-05",
    sourceUrl: "https://www.tn.gov.in/",
    issuingAuthority: "Social Welfare / Higher Education Department, Government of Tamil Nadu",
    applicableYear: "2026-27 (verify current official notification)",
    clauseReference: "Government of Tamil Nadu — Tamil Pudhalvan Scheme Guidelines (verify current G.O. notification)",
    eligibilityConditions: [
      "Boy students enrolled in recognized regular UG/diploma/ITI/professional courses (including B.E./B.Tech)",
      "Class 6–12 TN Government school (or officially notified Tamil-medium Govt-aided school)",
    ],
    exceptionsAndLimitations: [
      "Exact application procedure, portal workflow, and aided-school medium verification requirements are UNKNOWN / not independently verified against primary G.O. text here and require official verification via https://www.tn.gov.in/.",
      "Distance/open university courses are generally excluded; individual eligibility cannot be confirmed by this pilot.",
    ],
    verificationStatus: "VERIFIED_WITH_ANNUAL_CHECK",
    reviewStatus: "REVIEWED_FOR_M11_T02",
    queryAliases: ["tamil pudhalvan", "தமிழ்ப் புதல்வன்", "தமிழ் புதல்வன்"],
  },
  {
    knowledgeId: "K10",
    topic: "Post-Matric scholarships and scheme compatibility",
    intent: "SCHOLARSHIP_POST_MATRIC_AND_COMPATIBILITY",
    ta:
      "தமிழ்நாட்டில் ஒவ்வொரு உதவித்தொகைத் திட்டத்திற்கும் தனித்தனி வருமானம், சமூகப் பிரிவு மற்றும் விண்ணப்ப விதிகள் உள்ளன (ஒரு திட்டத்தின் விண்ணப்ப நடைமுறை மற்ற திட்டத்திற்கும் பொருந்தும் எனக் கருதக் கூடாது): (1) SC/SCA/ST & மதம் மாறிய கிறிஸ்தவ மாணவர்களுக்கான Post Matric Scholarship (PMSS): குடும்ப ஆண்டு வருமானம் ₹2,50,000-க்குக் கீழ் உள்ள தகுதியுடைய மாணவர்களுக்குப் பொருந்தும் (TNEA 2026 கையேடு பக். 12). (2) BC/MBC/DNC Post-Matric உதவித்தொகைகள் அந்தந்த நலத்துறையின் தனி வருமான வரம்பு மற்றும் அரசாணைகளுக்கு உட்பட்டவை. (3) AICTE TFW: சுயநிதி மற்றும் உதவி பெறும் (SS) பிரிவுகளில் (அதிகபட்சம் 5% இடங்கள்) குடும்ப வருமானம் ₹8 லட்சத்திற்குக் கீழ் உள்ளவர்களுக்குக் கல்விக் கட்டணத்திற்கு மட்டும் பொருந்தும். (4) விண்ணப்ப நடைமுறை மற்றும் திட்டப் பொருத்தம் (Compatibility): ஒவ்வொரு திட்டத்திற்கான துல்லியமான விண்ணப்பத் தளமும் செயல்முறையும் இங்கு தனித்தனியே உறுதிப்படுத்தப்படவில்லை; First Graduate போன்ற கல்விக் கட்டணச் சலுகையும் Post-Matric உதவித்தொகையும் ஒரே கட்டணத்திற்கு இரட்டைச் சலுகையாகப் பெற முடியுமா என்பது சமூகப் பிரிவு மற்றும் நடப்பு அரசாணையைப் பொறுத்தது — அந்தந்த தமிழ்நாடு நலத்துறை அறிவிப்புகள், சேரும் கல்லூரியின் அதிகாரப்பூர்வ உதவித்தொகை வழிமுறைகள் மற்றும் tneaonline.org-ல் உறுதிப்படுத்தவும்.",
    en:
      "Each scholarship scheme in Tamil Nadu has separate community, income, application, and non-duplication rules (do not assume one scheme's application procedure applies to another): (1) SC/SCA/ST & converted Christian Post-Matric Scholarship (PMSS) applies for parental income < Rs. 2,50,000 (TNEA 2026 Brochure p. 12); (2) BC/MBC/DNC Post-Matric scholarships follow separate welfare-department income limits and G.O. norms; (3) AICTE TFW covers tuition only (up to 5% intake in SFC/SS Aided courses) for parental income < Rs. 8.0 lakhs; (4) Application procedure & compatibility: Exact step-by-step application workflows and portal procedures for each scheme are not independently verified here. Whether First Graduate tuition concession and a Post-Matric scholarship can be availed together without duplicating tuition reimbursement depends on community and current G.O. non-duplication rules — verify directly in the applicable TN welfare-department notifications, your allotted college's official scholarship instructions, and tneaonline.org.",
    supportedClaims: [
      "PMSS (SC/SCA/ST & converted Christian) has a < Rs. 2,50,000 parental income threshold per TNEA 2026 Brochure p. 12.",
      "BC/MBC/DNC Post-Matric scholarships have separate department-specific income, application, and eligibility rules.",
      "AICTE TFW covers tuition only for income < Rs. 8.0 lakhs in SFC/SS Aided courses (up to 5% intake).",
      "Simultaneous compatibility with First Graduate and exact scheme application workflows are governed by official non-duplication rules and require official verification.",
    ],
    sourceId: "SRC-01",
    sourceUrl: "https://www.tneaonline.org/",
    issuingAuthority: "DoTE / TN Welfare Departments / AICTE",
    applicableYear: "2026-27 (verify current income ceilings)",
    clauseReference: "TNEA 2026 Information Brochure pp. 11–12 — PMSS, BC/MBC Scholarships & AICTE TFW",
    eligibilityConditions: [
      "Community certificate, income certificate, and official scheme-specific verification",
    ],
    exceptionsAndLimitations: [
      "Never guarantee double tuition reimbursement across First Graduate and Post-Matric schemes.",
      "Exact application workflows, portals, and deadlines differ by community/welfare department and are not independently verified here; verify via official TN welfare-department notifications and tneaonline.org.",
    ],
    verificationStatus: "VERIFIED_WITH_ANNUAL_CHECK",
    reviewStatus: "REVIEWED_FOR_M11_T02",
    queryAliases: ["post matric", "pmss", "aicte tfw", "first graduate and post matric", "scholarship compatibility"],
  },
  {
    knowledgeId: "K11",
    topic: "Total education affordability and pre-joining fee checklist",
    intent: "AFFORDABILITY_TOTAL_COST_CHECKLIST",
    ta:
      "குறிப்பிட்ட கல்லூரியின் துல்லியமான கட்டணத் தொகை TNEA ஒதுக்கீட்டுத் தரவில் இல்லை (அது கல்லூரி வாரியாக மாறும்). சேருவதற்கு முன் பெற்றோருடன் சேர்ந்து கல்லூரி அலுவலகத்தில் எழுத்துப்பூர்வமாகக் கேட்க வேண்டிய மொத்த 4-ஆண்டு செலவுப் பட்டியல்: (1) கல்விக் கட்டணம் (Tuition — Regular / Aided / SS / Accredited vs Non-Accredited), (2) விடுதி மற்றும் உணவுக் கட்டணம் (Hostel, Mess & Caution Deposit), (3) கல்லூரிப் பேருந்து அல்லது தினசரிப் பயணச் செலவு (Transport/Commute), (4) தேர்வு, ஆய்வகம், புத்தகம், சீருடை மற்றும் பிற கல்வி சார்ந்த கட்டணங்கள், (5) 7.5% / முதல் பட்டதாரி / உதவித்தொகை எப்போது, எவ்வளவு கழிக்கப்படும் மற்றும் கட்டணத் திரும்பப் பெறுதல் (Refund) விதி. உதவித்தொகை அதிகாரப்பூர்வமாக உறுதியாகும் வரை அதை கிடைத்த வரவாகக் கணக்கிட வேண்டாம்.",
    en:
      "Exact college-specific fee amounts are not stored in TNEA allotment data (they remain institution-specific and unknown here). Before joining, ask the college office for a written 4-year breakdown covering: (1) Tuition fee (Regular vs. Aided vs. SS, and NBA-accredited vs. non-accredited slabs), (2) Hostel, mess, and refundable caution deposits, (3) College bus or daily commute transport costs, (4) Exam, lab, book, development, and other institutional charges, and (5) When and how verified concessions (7.5%, First Graduate, Post-Matric) are adjusted plus the official refund policy. Do not count any scholarship as confirmed funds until officially approved.",
    supportedClaims: [
      "Exact college-specific charges are UNKNOWN in TNEA allotment records and must be verified directly with the college.",
      "Total 4-year budgeting must separate tuition, hostel/mess, transport, books/lab/exam charges, and verified financial assistance.",
    ],
    sourceId: "SRC-01",
    sourceUrl: "https://www.tneaonline.org/",
    issuingAuthority: "DoTE Tamil Nadu / Institutional Disclosures",
    applicableYear: "2026-27 (general verification guidance)",
    clauseReference: "TNEA 2026 Information Brochure — Fee Structure & Institutional Disclosure Guidance",
    eligibilityConditions: ["Applies to all families comparing Government, Aided, and Self-Financing colleges"],
    exceptionsAndLimitations: [
      "Never fabricate estimated rupee totals for any college.",
    ],
    verificationStatus: "VERIFIED_GENERAL_GUIDANCE",
    reviewStatus: "REVIEWED_FOR_M11_T02",
    queryAliases: ["hidden charges", "extra charges", "total cost", "affordability checklist", "besides tuition"],
  },
  {
    knowledgeId: "K12",
    topic: "Post-allotment reporting and joining responsibilities",
    intent: "POST_ALLOTMENT_RESPONSIBILITIES",
    ta:
      "தற்காலிக/இறுதி ஒதுக்கீட்டு ஆணை (Provisional Allotment Order) பதிவிறக்கம் செய்த பிறகு செய்ய வேண்டியவை: (1) 'Accept & Join' என்றால், ஆணையில் அச்சிடப்பட்டுள்ள கடைசி தேதிக்குள் (பொதுவாக நடப்பு கையேட்டில் அறிவிக்கப்படும் நாட்களுக்குள்) அசல் சான்றிதழ்கள் மற்றும் உரிய கட்டணத்துடன் (7.5% / FG / PMSS விலக்கு பொருந்தினால் அதன் சான்றுடன்) ஒதுக்கப்பட்ட கல்லூரியில் நேரில் சேர வேண்டும். (2) 'Accept & Upward' என்றால், கல்லூரிக்குப் பதிலாக அருகிலுள்ள TFC (TNEA Facilitation Centre) மையத்தில் அசல் சான்றிதழ்களையும் உரிய கட்டண/விலக்கு ஆதாரத்தையும் சமர்ப்பித்து இடத்தைத் தக்கவைக்க வேண்டும். (3) எடுத்துச் செல்ல வேண்டியவை: ஒதுக்கீட்டு ஆணை, 10 & 12-ஆம் வகுப்பு மதிப்பெண் பட்டியல்கள், TC, சாதி/இருப்பிட/7.5%/முதல் பட்டதாரி சான்றிதழ்கள் (பொருந்தினால்) மற்றும் பாஸ்போர்ட் புகைப்படங்கள். இறுதித் தேதிகளுக்கு உங்கள் ஒதுக்கீட்டு ஆணையையும் tneaonline.org-ஐயும் மட்டுமே பின்பற்றவும்.",
    en:
      "Immediate responsibilities after downloading your Provisional Allotment Order: (1) For 'Accept & Join', report physically to the allotted college before the deadline printed on your allotment order with original certificates and applicable fees (or verified 7.5% / First Graduate / PMSS exemption proof). (2) For 'Accept & Upward', report to your nearest TFC (TNEA Facilitation Centre) with original certificates and applicable fee/exemption proof to hold the seat while awaiting upward allotment. (3) Carry your allotment order, Class 10 & 12 mark sheets, TC, applicable Community/Nativity/7.5%/First Graduate certificates, and passport photos. Always follow the exact cycle-specific dates printed on your allotment order and tneaonline.org.",
    supportedClaims: [
      "Accept & Join requires reporting to the allotted college with originals and applicable fees/exemption proof before the printed deadline.",
      "Accept & Upward requires reporting to the nearest TFC with originals and applicable fees/exemption proof.",
      "Exact deadlines are admission-cycle-specific and governed by the official allotment order and tneaonline.org.",
    ],
    sourceId: "SRC-01",
    sourceUrl: "https://www.tneaonline.org/",
    issuingAuthority: "Directorate of Technical Education (DoTE), Tamil Nadu",
    applicableYear: "2026-27 (verify printed allotment order dates)",
    clauseReference: "TNEA 2026 Information Brochure p. 14 — Post-Allotment Reporting & Joining",
    eligibilityConditions: ["Applies to candidates receiving a provisional allotment order in any TNEA round"],
    exceptionsAndLimitations: [
      "General workflow only; exact reporting days and fee deadlines vary by admission cycle and must be read from the official order.",
    ],
    verificationStatus: "VERIFIED_FOR_2026",
    reviewStatus: "REVIEWED_FOR_M11_T02",
    queryAliases: ["after downloading provisional allotment", "joining responsibilities", "report to college", "post allotment"],
  },
]);

export function getOfficialKnowledgeUnit(id: OfficialKnowledgeId): OfficialTneaKnowledgeUnit {
  const found = OFFICIAL_TNEA_KNOWLEDGE.find((k) => k.knowledgeId === id);
  if (!found) throw new Error(`Unknown official TNEA knowledge ID: ${id}`);
  return found;
}

export function getOfficialKnowledgeText(id: OfficialKnowledgeId, lang: SupportedLanguage): string {
  const unit = getOfficialKnowledgeUnit(id);
  return lang === "ta" ? unit.ta : unit.en;
}

/**
 * Extracts all explicitly requested governed knowledge units (K01–K12) in a
 * compound student question rather than stopping at a single winner.
 */
export function extractRequestedKnowledgeUnitIds(question: string): OfficialKnowledgeId[] {
  const q = question.toLowerCase();
  const matched: OfficialKnowledgeId[] = [];
  const add = (id: OfficialKnowledgeId) => {
    if (!matched.includes(id)) matched.push(id);
  };

  if (/\bnativity\b|இருப்பிடச்?\s*சான்றிதழ்|\b(?:tn\s+native|outside\s+tamil\s+nadu)\b|வெளிமாநில/i.test(q)) {
    add("K01");
  }
  if (/\b(?:cbse|improvement\s+marks?|reappear|state\s+board\s+normalization)\b|மறுதேர்வு/i.test(q)) {
    add("K02");
  }
  const has75Cue = /(?:7\.5|government\s*school\s*quota|govt\.?\s*school\s*quota|g\.?o\.?\s*221|go\s*221|act\s*14\/2021|அரசுப்?\s*பள்ளி.*ஒதுக்கீடு|7\.5%\s*ஒதுக்கீடு)/i.test(q);
  const has75ExpenseCue = /(?:g\.?o\.?\s*221|go\s*221|அரசாணை|\bfee|\bfees|\bhostel|\bmess|\bexpense|\bcover|\bwavier|\bfree\b|கட்டணம்|விடுதி|உணவு|செலவு|சலுகை)/i.test(q);
  if (has75Cue && has75ExpenseCue) {
    add("K06");
  } else if (has75Cue || /\b(?:aided\s+school)\b|அரசு\s*உதவி\s*பெறும்\s*பள்ளி/i.test(q)) {
    add("K03");
  }
  if (/\b(?:tfc|certificate\s+verification|original\s+documents?|document\s+upload)\b|சான்றிதழ்\s*சரிபார்ப்பு/i.test(q)) {
    add("K04");
  }
  if (/\b(?:upward\s+movement|accept\s+and\s+upward|decline\s+and\s+upward|supplementary\s+counselling|missed\s+deadline)\b|மேல்நோக்கிய\s*நகர்வு/i.test(q)) {
    add("K04");
  }
  if (/\b(?:self[- ]?supporting|regular\s+vs\s+ss|aided\s+vs\s+ss|\(ss\))\b|சுயநிதி.*வழக்கமான/i.test(q)) {
    add("K05");
  }
  if (/\bfirst\s+graduate\b|முதல்\s*பட்டதாரி/i.test(q)) {
    add("K07");
  }
  if (/\bpudhumai\s+penn\b|\bmoovalur\b|புதுமைப்?\s*பெண்/i.test(q)) {
    add("K08");
  }
  if (/\btamil\s+pudhalvan\b|தமிழ்ப்?\s*புதல்வன்|தமிழ்\s*புதல்வன்/i.test(q)) {
    add("K09");
  }
  if (/\b(?:post[- ]?matric|pmss|aicte\s+tfw|tuition\s+fee\s+waiver|\btfw\b|scholarship\s+compatibility)\b|போஸ்ட்\s*மெட்ரிக்/i.test(q)) {
    add("K10");
  }
  if (/\b(?:4[- ]?year\s+(?:cost|fee)|total\s+education\s+affordability|pre[- ]?joining\s+fee\s+checklist)\b|4[- ]?ஆண்டு\s*மொத்த/i.test(q)) {
    add("K11");
  }
  if (/\b(?:choice\s+filling\s+order|choice\s*list\s+mistakes?|backup\s+college)\b/i.test(q)) {
    add("K12");
  }
  return matched;
}


/** Add reviewed answers for named obligations the selected handler did not deliver. */
export function completeRequestedOfficialKnowledge(
  reply: string,
  requested: readonly OfficialKnowledgeId[],
  language: SupportedLanguage
): string {
  const delivered = reply.replace(/\s+/gu, " ");
  const missing = requested.map((id) => getOfficialKnowledgeText(id, language))
    .filter((unit) => !delivered.includes(unit.replace(/\s+/gu, " ")));
  return [reply, ...missing].filter(Boolean).join("\n\n");
}
