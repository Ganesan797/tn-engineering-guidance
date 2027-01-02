import {
  matchesCollegeDistrictFilter,
  matchesCollegeTypeFilter,
  normalizeCanonicalDistrictKey,
  formatCanonicalDistrictDisplay,
} from "../m5/cohort-metadata.ts";
import { loadApprovedCollegeFields } from "../m4/approved-college-fields.ts";

function resolveM5District(c: CollegeMeta): { readonly district: string | null; readonly held: boolean } {
  const rec = loadApprovedCollegeFields().get(c.code);
  if (c.districtHeld || rec?.districtHeld) return { district: null, held: true };
  const dist = c.district.trim() || rec?.district || "";
  return { district: dist || null, held: false };
}
import { auditChoiceOrder } from "../m5/choice-auditor.ts";
import { resolveMentorConfig } from "../mentor/policy.ts";
import { getCategorizedQuestions, getStarterQuestions } from "../mentor/guided-question-catalogue.ts";
import { isVoiceInputEnabled } from "../mentor/voice-transcribe.ts";
import {
  HISTORICAL_OBSERVATIONS,
  compareOffering,
  getComparisonCopy,
  getCounsellingGuidance,
  formatShortlistPlainText,
  formatShortlistCsv,
  createShortlistItem,
  moveToTop,
  moveToBottom,
  moveToPosition,
  type AllotmentRound,
  type AllotmentRoundOrAll,
  type CommunityCategory,
  type ComparisonResult,
  type GovernedOffering,
  type QuotaStream,
  type ShortlistState,
  type SupportedLanguage,
} from "../m5/index.ts";
import { renderSiteHeader, renderSiteBottomNav, renderIndependenceFooter, SITE_SHELL_CSS, GOOGLE_FONTS_HTML, SHARED_FONT_FAMILY } from "./site-shell.ts";

const esc = (v: string) =>
  v
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

function formatBranchDropdownLabel(name: string): string {
  const KEEP_UPPER = new Set(["SS", "AI", "ML", "VLSI", "AR/VR", "IT", "IOT"]);
  const LOWER_WORDS = new Set(["and", "of", "in", "for", "&"]);
  return name
    .toLowerCase()
    .split(/(\s+|\(|\))/)
    .map((part, idx) => {
      if (!part || /^\s+$/.test(part) || part === "(" || part === ")") return part;
      const upper = part.toUpperCase();
      if (KEEP_UPPER.has(upper)) return upper;
      if (idx > 0 && LOWER_WORDS.has(part)) return part;
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join("");
}

// College cohort metadata for approved institutions
import {
  type CollegeMeta,
  COHORT_55_METADATA,
  COHORT_66_ADDITIONS_METADATA,
  COHORT_65_ADDITIONS_METADATA,
  COHORT_79_ADDITIONS_METADATA,
  COHORT_100_ADDITIONS_METADATA,
  COHORT_121_METADATA,
  COHORT_120_METADATA,
  COHORT_200_METADATA,
  COHORT_300_METADATA,
  COHORT_55_CODES,
  COHORT_66_ADDITIONS_CODES,
  COHORT_65_ADDITIONS_CODES,
  COHORT_79_ADDITIONS_CODES,
  COHORT_100_ADDITIONS_CODES,
  COHORT_121_CODES,
  COHORT_120_CODES,
  COHORT_200_CODES,
  COHORT_300_CODES,
} from "../m5/cohort-metadata.ts";

export {
  type CollegeMeta,
  COHORT_55_METADATA,
  COHORT_66_ADDITIONS_METADATA,
  COHORT_65_ADDITIONS_METADATA,
  COHORT_79_ADDITIONS_METADATA,
  COHORT_100_ADDITIONS_METADATA,
  COHORT_121_METADATA,
  COHORT_120_METADATA,
  COHORT_200_METADATA,
  COHORT_300_METADATA,
  COHORT_55_CODES,
  COHORT_66_ADDITIONS_CODES,
  COHORT_65_ADDITIONS_CODES,
  COHORT_79_ADDITIONS_CODES,
  COHORT_100_ADDITIONS_CODES,
  COHORT_121_CODES,
  COHORT_120_CODES,
  COHORT_200_CODES,
  COHORT_300_CODES,
};

export const SEARCH_ALIASES: Record<string, string> = {
  engg: "engineering",
  eng: "engineering",
  inst: "institute",
  univ: "university",
  dept: "department",
  col: "college",
  cse: "computer science",
  ece: "electronics and communication",
  eee: "electrical and electronics",
  mech: "mechanical",
  civil: "civil",
  aids: "artificial intelligence",
  aiml: "machine learning",
  ai: "artificial intelligence",
  ml: "machine learning",
  ds: "data science",
  it: "information technology",
  biotech: "biotechnology",
  bme: "biomedical",
  aero: "aeronautical",
  auto: "automobile",
  govt: "government",
  cs: "computer science",
  ec: "electronics and communication",
  ee: "electrical and electronics",
  me: "mechanical",
  ce: "civil",
  cyber: "cyber security",
  csbs: "business systems",
  chem: "chemical",
  ch: "chemical",
  prod: "production",
  pr: "production",
  agri: "agricultural",
  ag: "agricultural",
  textile: "textile",
  tx: "textile",
  food: "food technology",
  ft: "food technology",
  robo: "robotics",
  robotics: "robotics",
  aided: "aided",
  trichy: "tiruchirappalli",
  nellai: "tirunelveli",
  tuticorin: "thoothukudi",
  ramnad: "ramanathapuram",
  kanchi: "kancheepuram",
  sathy: "sathyamangalam",
  // Tamil district & location queries
  "சென்னை": "chennai",
  "மதராஸ்": "chennai",
  "கோவை": "coimbatore",
  "கோயம்புத்தூர்": "coimbatore",
  "மதுரை": "madurai",
  "திருச்சி": "tiruchirappalli",
  "திருச்சிராப்பள்ளி": "tiruchirappalli",
  "சேலம்": "salem",
  "நெல்லை": "tirunelveli",
  "திருநெல்வேலி": "tirunelveli",
  "வேலூர்": "vellore",
  "ஈரோடு": "erode",
  "திண்டுக்கல்": "dindigul",
  "தஞ்சாவூர்": "thanjavur",
  "தஞ்சை": "thanjavur",
  "தருமபுரி": "dharmapuri",
  "தர்மபுரி": "dharmapuri",
  "தூத்துக்குடி": "thoothukudi",
  "கன்னியாகுமரி": "kanyakumari",
  "நாகர்கோவில்": "kanyakumari",
  "விழுப்புரம்": "villupuram",
  "திண்டிவனம்": "villupuram",
  "காஞ்சிபுரம்": "kancheepuram",
  "காஞ்சி": "kancheepuram",
  "செங்கல்பட்டு": "chengalpattu",
  "குரோம்பேட்டை": "chengalpattu",
  "திருவள்ளூர்": "tiruvallur",
  "விருதுநகர்": "virudhunagar",
  "சிவகாசி": "virudhunagar",
  "சிவகங்கை": "sivaganga",
  "காரைக்குடி": "sivaganga",
  "புதுக்கோட்டை": "pudukkottai",
  "தேனி": "theni",
  "போடி": "theni",
  "போடிநாயக்கனூர்": "theni",
  "நாமக்கல்": "namakkal",
  "திருச்செங்கோடு": "namakkal",
  "அரியலூர்": "ariyalur",
  "நாகப்பட்டினம்": "nagapattinam",
  "திருக்குவளை": "nagapattinam",
  "ராமநாதபுரம்": "ramanathapuram",
  "கடலூர்": "cuddalore",
  "சிதம்பரம்": "cuddalore",
  "பண்ருட்டி": "cuddalore",
  "திருவண்ணாமலை": "tiruvannamalai",
  "ஆரணி": "tiruvannamalai",
  // Tamil branch & keyword queries
  "கணினி": "computer science",
  "கம்ப்யூட்டர்": "computer science",
  "மெக்கானிக்கல்": "mechanical",
  "சிவில்": "civil",
  "எலக்ட்ரானிக்ஸ்": "electronics",
  "எலக்ட்ரிக்கல்": "electrical",
  "செயற்கை": "artificial",
  "நுண்ணறிவு": "intelligence",
  "தகவல்": "information",
  "தொழில்நுட்பம்": "technology",
  "அரசு": "government",
};

export function matchesOfferingSearch(
  college: CollegeMeta,
  off: GovernedOffering,
  query: string
): boolean {
  if (!query) return true;
  const q = query.trim().toLowerCase();
  if (!q) return true;

  // Direct TNEA choice syntax: "1~CS", "2006~EC", "2005~ME"
  if (q.includes("~")) {
    const [qCol, qProg] = q.split("~").map((s) => s.trim().toLowerCase());
    if (qCol && qProg) {
      return (
        college.code.toLowerCase() === qCol &&
        off.programmeCode.toLowerCase() === qProg
      );
    }
  }

  const aliasStr = (college.aliases ?? []).join(" ");
  const comboStr = `${college.code}~${off.programmeCode}`;
  const recFields = loadApprovedCollegeFields().get(college.code);
  const effectiveDist = college.districtHeld || recFields?.districtHeld ? "" : college.district;
  const directText = `${college.code} ${comboStr} ${college.name} ${aliasStr} ${off.programmeCode} ${off.programmeName} ${effectiveDist}`.toLowerCase();
  if (directText.includes(q)) return true;

  const rawTokens = q.split(/[\s,+/~-]+/).filter(Boolean);
  if (rawTokens.length > 0) {
    const normalizedTokens = rawTokens.map((tok) => SEARCH_ALIASES[tok] || tok);
    const words = directText.split(/[\s~,()·.-]+/).filter(Boolean);

    return normalizedTokens.every((tok) => {
      if (/^\d+$/.test(tok)) {
        return college.code === tok || words.includes(tok);
      }
      return directText.includes(tok);
    });
  }

  return false;
}

export interface M5GuidanceRenderOptions {
  m9OwnerAccess?: boolean;
  studentCutoff?: number | null;
  quota?: QuotaStream;
  community?: CommunityCategory;
  round?: AllotmentRoundOrAll;
  communitySelected?: boolean;
  year?: number;
  searchQuery?: string;
  districtFilter?: string;
  branchFilter?: string;
  typeFilter?: string;
  collegeFilter?: string;
}

export function getCollegeDoteCategory(college: CollegeMeta): {
  key: string;
  nameEn: string;
  nameTa: string;
  badgeClass: string;
} {
  if (college.code === "5") {
    return {
      key: "ANNAMALAI",
      nameEn: "Annamalai University",
      nameTa: "அண்ணாமலைப் பல்கலைக்கழகம்",
      badgeClass: "type-annamalai",
    };
  }
  if (["1", "2", "3", "4"].includes(college.code)) {
    return {
      key: "ANNA_UNIV_DEPT",
      nameEn: "Anna University Department College",
      nameTa: "அண்ணா பல்கலைக்கழகத் துறைக் கல்லூரி",
      badgeClass: "type-univ",
    };
  }
  if (college.type === "GOVERNMENT") {
    return {
      key: "GOVERNMENT",
      nameEn: "Government Engineering College",
      nameTa: "அரசுப் பொறியியல் கல்லூரி",
      badgeClass: "type-gov",
    };
  }
  if (college.type === "AIDED") {
    return {
      key: "AIDED",
      nameEn: "Government Aided Engineering College",
      nameTa: "அரசு உதவிபெறும் பொறியியல் கல்லூரி",
      badgeClass: "type-aided",
    };
  }
  if (college.type === "CONSTITUENT") {
    return {
      key: "CONSTITUENT",
      nameEn: "Anna University Constituent College",
      nameTa: "அண்ணா பல்கலைக்கழக உறுப்புக் கல்லூரி",
      badgeClass: "type-constituent",
    };
  }
  return {
    key: "SFC",
    nameEn: "Self Financing Engineering College",
    nameTa: "சுயநிதிப் பொறியியல் கல்லூரி",
    badgeClass: "type-sfc",
  };
}

function formatCollegeDropdownLabel(c: CollegeMeta): string {
  if (c.code === "1") return "CEG (Anna University, Guindy)";
  if (c.code === "2") return "ACTech (Anna University, Chennai)";
  if (c.code === "3") return "SAP (Anna University, Chennai)";
  if (c.code === "4") return "MIT (Anna University, Chromepet)";
  if (c.code === "5") return "FEAT (Annamalai University, Chidambaram)";
  if (c.code === "5901") return "ACGCET (Govt. Engg. College, Karaikudi)";
  if (c.code === "2005") return "GCT (Government College of Technology, Coimbatore)";
  if (c.code === "2006") return "PSG Tech, Coimbatore (PSG College of Technology)";
  if (c.code === "2007") return "CIT, Coimbatore";
  if (c.code === "5008") return "TCE, Madurai";
  return c.name.replace(/\bGovernment\b/g, "Govt.");
}

function renderCollegeOptions(colleges: CollegeMeta[], selectedCode: string, lang: SupportedLanguage): string {
  const t = (ta: string, en: string) => (lang === "ta" ? ta : en);

  // Exact DOTE categories from Directorate of Technical Education (https://dte.tn.gov.in/)
  const doteCategories = [
    { key: "GOVERNMENT", ta: "அரசுப் பொறியியல் கல்லூரிகள்", en: "Government Engineering Colleges" },
    { key: "AIDED", ta: "அரசு உதவிபெறும் பொறியியல் கல்லூரிகள்", en: "Government Aided Engineering Colleges" },
    { key: "ANNA_UNIV_DEPT", ta: "அண்ணா பல்கலைக்கழகத் துறைக் கல்லூரிகள்", en: "Anna University Department Colleges" },
    { key: "ANNAMALAI", ta: "அண்ணாமலைப் பல்கலைக்கழகம்", en: "Annamalai University" },
    { key: "CONSTITUENT", ta: "அண்ணா பல்கலைக்கழக உறுப்புக் கல்லூரிகள்", en: "Anna University Constituent Colleges" },
    { key: "SFC", ta: "சுயநிதிப் பொறியியல் கல்லூரிகள் (மாவட்ட வாரியாக)", en: "Self Financing Engineering Colleges (District-wise)" },
  ];

  let html = "";
  for (const cat of doteCategories) {
    const list = colleges.filter((c) => getCollegeDoteCategory(c).key === cat.key);
    if (list.length === 0) continue;
    html += `<optgroup label="${esc(t(cat.ta, cat.en))} (${list.length})">`;
    for (const c of list) {
      const displayName = formatCollegeDropdownLabel(c);
      const distInfo = loadApprovedCollegeFields().get(c.code);
      const distText = c.districtHeld || distInfo?.districtHeld ? "" : c.district;
      html += `<option value="${esc(c.code)}" ${selectedCode === c.code ? "selected" : ""}>[${esc(c.code)}] ${esc(displayName)}${distText ? ` — ${esc(distText)}` : ""}</option>`;
    }
    html += `</optgroup>`;
  }
  return html;
}

export function renderM5GuidancePage(
  params: URLSearchParams,
  inputState: M5GuidanceRenderOptions = {}
): string {
  const lang: SupportedLanguage = params.get("lang") === "ta" ? "ta" : "en";
  const activeTab = params.get("tab") ?? "comparison";
  const m9Enabled = inputState.m9OwnerAccess === true && resolveMentorConfig().enabled;
  const copy = getComparisonCopy(lang);
  const guidance = getCounsellingGuidance(lang);

  // Sensitive student inputs are ONLY read from inputState (POST body in-memory);
  // they are NEVER read from GET params.
  const studentCutoff =
    typeof inputState.studentCutoff === "number" &&
    !isNaN(inputState.studentCutoff) &&
    inputState.studentCutoff >= 0 &&
    inputState.studentCutoff <= 200
      ? inputState.studentCutoff
      : null;

  const quota: QuotaStream =
    inputState.quota === "GOVT_SCHOOL_7_5" ? "GOVT_SCHOOL_7_5" : "GENERAL_ACADEMIC";

  const community: CommunityCategory =
    inputState.community &&
    ["OC", "BC", "BCM", "MBC", "SC", "SCA", "ST"].includes(inputState.community)
      ? (inputState.community as CommunityCategory)
      : "OC";

  const communitySelected = inputState.communitySelected ?? inputState.community !== undefined;

  const rawRound = inputState.round ?? params.get("round");
  const defaultRoundForQuota: AllotmentRoundOrAll =
    quota === "GOVT_SCHOOL_7_5" ? "ALL" : "ROUND_1";
  const roundExplicitParam = params.get("round_explicit");
  const roundExplicit =
    roundExplicitParam === "1" ||
    (inputState as any).roundExplicit === true ||
    (roundExplicitParam !== "0" &&
      ((Boolean(inputState.round) && inputState.round !== defaultRoundForQuota) ||
        (Boolean(params.get("round")) && params.get("round") !== defaultRoundForQuota)));
  const round: AllotmentRoundOrAll =
    roundExplicit && rawRound && ["ROUND_1", "ROUND_2", "ROUND_3", "ALL"].includes(rawRound)
      ? (rawRound as AllotmentRoundOrAll)
      : defaultRoundForQuota;

  const availableYears = HISTORICAL_OBSERVATIONS.getAvailableYears();
  const defaultYear = availableYears[0] ?? 2026;
  const rawYear = inputState.year ?? (params.get("year") ? Number(params.get("year")) : defaultYear);
  const year: number = availableYears.includes(rawYear) ? rawYear : defaultYear;

  // Non-sensitive navigation / search filters from URL
  const query = (params.get("q") ?? "").trim().toLowerCase();
  const typeFilter = params.get("type") ?? "all";
  const districtFilter = (params.get("district") ?? "").trim();
  const collegeFilter = (params.get("college") ?? "").trim();
  const branchFilter = (params.get("branch") ?? "").trim().toUpperCase();
  const onlyAvailable = params.get("only_available") === "1";
  const showAllOfferings = params.get("show_all") === "1";
  const sortOption = params.get("sort") ?? "cutoff_desc";

  const isEditingSearch = params.get("edit_search") === "1";
  const hasExplicitSearch = params.get("searched") === "1";
  const hasPage = params.get("page") !== null;
  const hasShowAll = params.get("show_all") === "1";
  const hasQuery = Boolean(params.get("q") || inputState?.searchQuery);
  const hasDistrict = Boolean(params.get("district") || inputState?.districtFilter);
  const hasBranch = Boolean(params.get("branch") || inputState?.branchFilter);
  const hasType = Boolean((params.has("type") && params.get("type") !== "all") || (inputState?.typeFilter && inputState?.typeFilter !== "all"));
  const hasCollege = Boolean((params.has("college") && params.get("college") !== "all") || (inputState?.collegeFilter && inputState?.collegeFilter !== "all"));
  const hasOnlyAvailable = params.get("only_available") === "1";
  const hasCustomSort = params.has("sort") && params.get("sort") !== "cutoff_desc";
  const hasActiveCutoffSearch = studentCutoff !== null && communitySelected;

  // Shortlist state from URL params (choice IDs only, zero marks)
  const rawShortlist = params.get("shortlist") ?? "";
  const shortIds = rawShortlist.split(",").filter(Boolean);
  const hasShortlist = shortIds.length > 0;

  const hasSearched =
    !isEditingSearch &&
    !(studentCutoff !== null && !communitySelected) &&
    (hasExplicitSearch ||
      hasPage ||
      hasShowAll ||
      hasQuery ||
      hasDistrict ||
      hasBranch ||
      hasType ||
      hasCollege ||
      hasOnlyAvailable ||
      hasCustomSort ||
      hasShortlist ||
      hasActiveCutoffSearch);

  // Load ALL 2,628 governed offerings across 300 approved institutions
  const governedOfferings = HISTORICAL_OBSERVATIONS.getAllGovernedOfferings();

  // All 300 colleges sorted by name
  const allColleges = Object.values(COHORT_300_METADATA).sort((a, b) => {
    const n = a.name.localeCompare(b.name);
    return n !== 0 ? n : a.code.localeCompare(b.code);
  });

  // Filtered colleges for college-select dropdown based on active type, district, branch, and query filters
  const filteredColleges = allColleges.filter((c) => {
    if (typeFilter !== "all") {
      const doteCat = getCollegeDoteCategory(c).key;
      if (!matchesCollegeTypeFilter(c, doteCat, typeFilter, districtFilter)) return false;
    }
    const distInfo = resolveM5District(c);
    if (districtFilter && !matchesCollegeDistrictFilter({ code: c.code, district: distInfo.district }, districtFilter, typeFilter)) return false;
    if (branchFilter) {
      const colOfferings = governedOfferings.filter((o) => o.collegeCode === c.code);
      const hasBranch = colOfferings.some((o) => o.programmeCode.toUpperCase() === branchFilter);
      if (!hasBranch) return false;
    }
    if (query) {
      const colOfferings = governedOfferings.filter((o) => o.collegeCode === c.code);
      const matches = colOfferings.some((o) => matchesOfferingSearch(c, o, query));
      if (!matches) return false;
    }
    return true;
  });

  // Build deterministic, sorted filter options from governed metadata with canonical spelling normalization
  const districtMap = new Map<string, string>();
  for (const c of Object.values(COHORT_300_METADATA)) {
    const distInfo = resolveM5District(c);
    if (!distInfo.district) continue;
    const key = normalizeCanonicalDistrictKey(distInfo.district);
    if (!key) continue;
    if (!districtMap.has(key)) {
      districtMap.set(key, formatCanonicalDistrictDisplay(distInfo.district));
    }
  }
  const allDistricts = Array.from(districtMap.values()).sort((a, b) => a.localeCompare(b));

  const branchMap = new Map<string, string>();
  for (const off of governedOfferings) {
    if (!branchMap.has(off.programmeCode)) {
      branchMap.set(off.programmeCode, off.programmeName);
    }
  }
  const allBranches = Array.from(branchMap.entries())
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => {
      const n = a.name.localeCompare(b.name);
      return n !== 0 ? n : a.code.localeCompare(b.code);
    });

  // Evaluate comparison for each offering
  const evaluatedRows: Array<{
    college: CollegeMeta;
    offering: GovernedOffering;
    result: ComparisonResult;
  }> = [];

  for (const off of governedOfferings) {
    const college = COHORT_300_METADATA[off.collegeCode] ?? {
      code: off.collegeCode,
      name: `College ${off.collegeCode}`,
      type: "GOVERNMENT",
      district: "Tamil Nadu",
      aliases: [],
    };

    if (typeFilter !== "all") {
      const doteCat = getCollegeDoteCategory(college).key;
      if (!matchesCollegeTypeFilter(college, doteCat, typeFilter, districtFilter)) continue;
    }

    // Filter by district
    const distInfo = resolveM5District(college);
    if (districtFilter && !matchesCollegeDistrictFilter({ code: college.code, district: distInfo.district }, districtFilter, typeFilter)) continue;

    // Filter by specific college
    if (collegeFilter && collegeFilter !== "all" && off.collegeCode !== collegeFilter) continue;

    // Filter by exact governed branch code
    if (branchFilter && off.programmeCode.toUpperCase() !== branchFilter) continue;

    // Filter by search query
    if (query && !matchesOfferingSearch(college, off, query)) continue;

    const result = compareOffering({
      studentCutoff,
      year,
      stage: "PROVISIONAL_ALLOTMENT",
      round,
      quota,
      community,
      collegeCode: off.collegeCode,
      programmeCode: off.programmeCode,
      metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
    });

    // Optional filter: show only offerings that have historical data
    if (onlyAvailable && result.status !== "AVAILABLE" && result.status !== "STUDENT_CUTOFF_MISSING") {
      continue;
    }

    evaluatedRows.push({
      college,
      offering: off,
      result,
    });
  }

  // Neutral ordering by default:
  // Default 'college_name': Alphabetical by College Name (A-Z), breaking ties by programme code.
  // Students can explicitly select numerical historical sorting (High to Low or Low to High) or College Code.
  // Numerical sorting strictly reflects mathematical order of historical observations without recommendation or suitability implications.
  evaluatedRows.sort((a, b) => {
    if (sortOption === "college_code") {
      const c = a.college.code.localeCompare(b.college.code, undefined, { numeric: true });
      return c !== 0 ? c : a.offering.programmeCode.localeCompare(b.offering.programmeCode);
    }

    if (sortOption === "cutoff_desc") {
      const aHas = a.result.historicalMin !== null;
      const bHas = b.result.historicalMin !== null;
      if (aHas && !bHas) return -1;
      if (!aHas && bHas) return 1;
      if (aHas && bHas) {
        const diff = b.result.historicalMin! - a.result.historicalMin!;
        if (diff !== 0) return diff;
      }
      const c = a.college.name.localeCompare(b.college.name);
      return c !== 0 ? c : a.offering.programmeCode.localeCompare(b.offering.programmeCode);
    }

    if (sortOption === "cutoff_asc") {
      const aHas = a.result.historicalMin !== null;
      const bHas = b.result.historicalMin !== null;
      if (aHas && !bHas) return -1;
      if (!aHas && bHas) return 1;
      if (aHas && bHas) {
        const diff = a.result.historicalMin! - b.result.historicalMin!;
        if (diff !== 0) return diff;
      }
      const c = a.college.name.localeCompare(b.college.name);
      return c !== 0 ? c : a.offering.programmeCode.localeCompare(b.offering.programmeCode);
    }

    // Default: 'college_name' (Alphabetical by College Name, then Programme Code)
    const c = a.college.name.localeCompare(b.college.name);
    return c !== 0 ? c : a.offering.programmeCode.localeCompare(b.offering.programmeCode);
  });

  // Bounded Pagination: Default 50 offerings per page to optimize mobile performance
  const rawPage = params.get("page");
  const currentPage = Math.max(1, parseInt(rawPage ?? "1", 10) || 1);
  const pageSize = showAllOfferings ? evaluatedRows.length || 1 : 50;
  const totalPages = Math.max(1, Math.ceil(evaluatedRows.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);


  const t = (taStr: string, enStr: string) => (lang === "ta" ? taStr : enStr);

  // Language toggle parameters (strictly non-sensitive navigation parameters only)
  const makeLangUrl = (target: SupportedLanguage) => {
    const p = new URLSearchParams();
    p.set("tab", activeTab);
    p.set("lang", target);
    if (safePage > 1) p.set("page", String(safePage));
    if (query) p.set("q", query);
    if (typeFilter !== "all") p.set("type", typeFilter);
    if (districtFilter) p.set("district", districtFilter);
    if (collegeFilter && collegeFilter !== "all") p.set("college", collegeFilter);
    if (branchFilter) p.set("branch", branchFilter);
    if (sortOption !== "cutoff_desc") p.set("sort", sortOption);
    if (onlyAvailable) p.set("only_available", "1");
    if (rawShortlist) p.set("shortlist", rawShortlist);
    return `?${p.toString()}`;
  };

  // Language toggle parameters:
  // When active comparison context exists (studentCutoff, explicit community, or search),
  // switch language using a privacy-safe POST form so sensitive context is never lost or leaked in GET URLs.
  const hasPostContext = studentCutoff !== null || communitySelected || hasSearched;
  const makeLangSwitch = (target: SupportedLanguage, label: string) => {
    if (!hasPostContext) {
      return `<a class="lang-switch" lang="${target}" href="${esc(makeLangUrl(target))}">${label}</a>`;
    }
    return `<form method="POST" action="/m5-guidance?lang=${target}" class="lang-switch-form" style="margin: 0; display: inline;">
      <input type="hidden" name="tab" value="${esc(activeTab)}">
      <input type="hidden" name="lang" value="${target}">
      ${studentCutoff !== null ? `<input type="hidden" name="cutoff" value="${studentCutoff}">` : ""}
      ${communitySelected ? `<input type="hidden" name="community_selected" value="1"><input type="hidden" name="community" value="${esc(community)}">` : ""}
      <input type="hidden" name="quota" value="${esc(quota)}">
      <input type="hidden" name="round" value="${esc(round)}">
      ${roundExplicit ? `<input type="hidden" name="round_explicit" value="1">` : ""}
      <input type="hidden" name="year" value="${year}">
      ${query ? `<input type="hidden" name="q" value="${esc(query)}">` : ""}
      ${typeFilter !== "all" ? `<input type="hidden" name="type" value="${esc(typeFilter)}">` : ""}
      ${districtFilter ? `<input type="hidden" name="district" value="${esc(districtFilter)}">` : ""}
      ${collegeFilter && collegeFilter !== "all" ? `<input type="hidden" name="college" value="${esc(collegeFilter)}">` : ""}
      ${branchFilter ? `<input type="hidden" name="branch" value="${esc(branchFilter)}">` : ""}
      ${sortOption !== "cutoff_desc" ? `<input type="hidden" name="sort" value="${esc(sortOption)}">` : ""}
      ${onlyAvailable ? `<input type="hidden" name="only_available" value="1">` : ""}
      ${safePage > 1 ? `<input type="hidden" name="page" value="${safePage}">` : ""}
      ${hasSearched ? `<input type="hidden" name="searched" value="1">` : ""}
      ${rawShortlist ? `<input type="hidden" name="shortlist" value="${esc(rawShortlist)}">` : ""}
      <button type="submit" class="lang-switch" lang="${target}">${label}</button>
    </form>`;
  };

  const langControl =
    lang === "ta"
      ? `<span lang="ta" aria-current="page">தமிழ்</span>${makeLangSwitch("en", '<span class="lang-long">English</span><span class="lang-short">EN</span>')}`
      : `${makeLangSwitch("ta", "தமிழ்")}<span lang="en" aria-current="page"><span class="lang-long">English</span><span class="lang-short">EN</span></span>`;

  const navTabsHtml = `
    <nav class="nav-tabs" aria-label="Milestone M5 Views">
      <a class="nav-tab ${activeTab === "comparison" ? "active" : ""}" href="?tab=comparison&amp;lang=${lang}&amp;shortlist=${esc(rawShortlist)}">
        ${t("கட்-ஆஃப் ஒப்பீடு &amp; கல்லூரித் தேடல்", "Cutoff Comparison &amp; Directory")}
      </a>
      <a class="nav-tab ${activeTab === "shortlist" ? "active" : ""}" href="?tab=shortlist&amp;lang=${lang}&amp;shortlist=${esc(rawShortlist)}">
        ${t("என் விருப்பப் பட்டியல்", "My Shortlist")} <span class="shortlist-badge">${shortIds.length}</span>
      </a>
      <a class="nav-tab ${activeTab === "counselling" ? "active" : ""}" href="?tab=counselling&amp;lang=${lang}&amp;shortlist=${esc(rawShortlist)}">
        ${t("கலந்தாய்வு வழிகாட்டி", "Counselling Procedure Guidance")}
      </a>
      ${m9Enabled ? `<a class="nav-tab ${activeTab === "ai" ? "active" : ""}" href="?tab=ai&amp;lang=${lang}">${t("AI வழிகாட்டல்", "AI Guidance")}</a>` : ""}
    </nav>`;

  const fromAi = params.get("from") === "ai" && m9Enabled;
  const headerStep =
    activeTab === "ai" && m9Enabled
      ? "ai"
      : activeTab === "shortlist"
      ? "planner"
      : activeTab === "counselling"
      ? "counselling"
      : "comparison";
  const pageHeading =
    activeTab === "ai" && m9Enabled
      ? t("AI வழிகாட்டல்", "AI Guidance")
      : activeTab === "shortlist"
      ? t("விருப்பப் பட்டியல் பணியிடம்", "Choice-list workspace")
      : activeTab === "counselling"
      ? t("கலந்தாய்வு வழிகாட்டி", "Counselling guide")
      : copy.title;
  const pageSubtitle =
    activeTab === "ai" && m9Enabled
      ? t("உங்கள் கேள்வியைத் தமிழிலோ ஆங்கிலத்திலோ கேளுங்கள். அதிகாரப்பூர்வ முடிவுகளுக்கு வழக்கமான கருவிகளைப் பயன்படுத்துங்கள்.", "Ask a question in Tamil or English. Use the regular tools for official results.")
      : activeTab === "shortlist"
      ? t(
          "உங்கள் விருப்பங்களை முன்னுரிமைப்படி வரிசைப்படுத்தி, TNEA இணையதளப் பதிவிற்குத் தயாராக்குங்கள்.",
          "Arrange your saved choices in priority order and prepare them for official TNEA entry."
        )
      : activeTab === "counselling"
      ? t(
          "TNEA சுற்றுகள், மேல்நோக்கிய நகர்வு (Upward Movement), மற்றும் சான்றிதழ் சரிபார்ப்பு பற்றிய அதிகாரப்பூர்வ வழிகாட்டி.",
          "Verified guidance on TNEA rounds, Upward Movement, and official counselling steps."
        )
      : t(
          "உங்கள் கட்-ஆஃப் மதிப்பெண்ணை TNEA அதிகாரப்பூர்வ தற்காலிக ஒதுக்கீடுகளுடன் ஒப்பிட்டு, உங்களுக்கான விருப்பப் பட்டியலைத் திட்டமிடுங்கள்.",
          "Compare your marks with governed TNEA official provisional allotments and organize a balanced choice list for your counselling journey."
        );

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(copy.title)} | TN Engineering Guidance</title>
  ${GOOGLE_FONTS_HTML}
  <style>
    ${SITE_SHELL_CSS}
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; width: 100%; max-width: 100vw; overflow-x: hidden;
      font-family: ${SHARED_FONT_FAMILY};
      background: #FCFBF8; color: #0f172a; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;
    }
    .m5-container { max-width: 1280px; margin: 0 auto; padding: 1.5rem 1.25rem; width: 100%; overflow-x: hidden; }
    @media (max-width: 640px) {
      .m5-container { padding: 0.75rem; }
    }
    .m5-header-card {
      background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1.15rem 1.4rem; margin-bottom: 1rem; box-shadow: none;
    }
    .m5-header-card h1 { margin: 0 0 0.3rem; font-size: 1.6rem; font-weight: 800; color: #0f2c59; letter-spacing: -0.02em; }
    .nav-tabs {
      display: inline-flex; background: #EFEAE0; padding: 0.3rem; border-radius: 10px; gap: 0.25rem; margin-bottom: 1rem; border: none; flex-wrap: wrap; width: 100%;
    }
    .nav-tab {
      padding: 0.6rem 1rem; font-weight: 600; text-decoration: none; color: #475569; border-radius: 8px; border: none; min-height: 44px; display: inline-flex; align-items: center; font-size: 0.92rem; line-height: 1.35; transition: all 0.15s ease;
    }
    .nav-tab:hover { color: #0f2c59; background: rgba(255, 255, 255, 0.7); }
    .nav-tab.active { background: #ffffff; color: #0f766e; font-weight: 750; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
    .shortlist-badge { margin-left: 0.45rem; padding: 0.1rem 0.5rem; border-radius: 9999px; background: #f0fdfa; color: #0f766e; font-size: 0.76rem; font-weight: 800; border: 1px solid #99e2da; }
    .form-grid {
      display: flex; flex-direction: column; gap: 1rem; background: #ffffff; padding: 1.25rem 1.5rem; border-radius: 12px; margin-bottom: 1.25rem; border: 1px solid #e2e8f0; width: 100%; box-shadow: 0 2px 6px rgba(0,0,0,0.03);
    }
    .form-tier { display: grid; gap: 0.85rem 1rem; width: 100%; }
    .form-tier-1 { grid-template-columns: 1fr; border-bottom: 1px solid #f1f5f9; padding-bottom: 1rem; }
    .form-tier-2 { grid-template-columns: 1fr; border-bottom: 1px solid #f1f5f9; padding-bottom: 1rem; }
    .form-tier-3 { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; width: 100%; }
    @media (min-width: 640px) {
      .form-tier-1 { grid-template-columns: repeat(auto-fit, minmax(225px, 1fr)); align-items: end; }
      .form-tier-2 { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); align-items: end; }
    }
    @media (max-width: 768px) {
      .form-tier-3 { flex-direction: column; align-items: stretch; }
      .form-tier-3 > div { margin-left: 0 !important; padding-top: 0 !important; }
    }
    .form-group { display: flex; flex-direction: column; gap: 0.35rem; min-width: 0; }
    .form-group label { font-size: 0.8rem; font-weight: 700; color: #334155; text-transform: uppercase; letter-spacing: 0.03em; }
    .form-group input, .form-group select {
      padding: 0.6rem 0.75rem; border: 1.5px solid #cbd5e1; border-radius: 8px; font-size: 0.95rem; min-height: 44px; width: 100%; max-width: 100%; background: #ffffff; color: #0f172a; transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .form-group input:focus, .form-group select:focus {
      border-color: #2563eb; outline: none; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
    }
    .truth-banner {
      background: #eff6ff; border: 1px solid #bfdbfe; border-left: 4px solid #2563eb; padding: 1rem 1.25rem; border-radius: 8px; margin-bottom: 1.25rem; font-size: 0.9rem; color: #1e3a8a; word-break: break-word; line-height: 1.55;
    }
    .truth-banner p { margin: 0.3rem 0; }
    .table-responsive {
      width: 100%; max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; margin-top: 0.75rem; margin-bottom: 1.25rem; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.03);
    }
    .comparison-table { width: 100%; border-collapse: collapse; font-size: 0.92rem; line-height: 1.45; }
    .comparison-table th {
      background: #f8fafc; font-weight: 700; font-size: 0.8rem; color: #475569; text-transform: uppercase; letter-spacing: 0.04em; padding: 0.9rem 1rem; border-bottom: 2px solid #e2e8f0;
    }
    .comparison-table td {
      padding: 0.95rem 1rem; text-align: left; border-bottom: 1px solid #f1f5f9; word-break: break-word; vertical-align: middle;
    }
    .comparison-table tbody tr:hover { background: #f8fafc; }
    .results-meta-bar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin: 0.5rem 0 0.5rem; }
    .results-count-pill {
      display: inline-flex; align-items: center; padding: 0.3rem 0.85rem; background: #eff6ff; border: 1px solid #bfdbfe; color: #1d4ed8; border-radius: 999px; font-weight: 700; font-size: 0.86rem;
    }
    .college-title { font-weight: 700; color: #0f172a; font-size: 0.98rem; line-height: 1.35; display: inline; }
    .college-code { color: #64748b; font-weight: 600; font-size: 0.85rem; }
    .type-pill {
      display: inline-block; font-size: 0.72rem; font-weight: 700; padding: 0.12rem 0.45rem; border-radius: 4px; letter-spacing: 0.02em; vertical-align: middle; margin-left: 0.35rem;
    }
    .type-gov { background: #dbeafe; color: #1e40af; border: 1px solid #bfdbfe; }
    .type-aided { background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }
    .type-univ { background: #ede9fe; color: #5b21b6; border: 1px solid #ddd6fe; }
    .type-constituent { background: #e0e7ff; color: #3730a3; border: 1px solid #c7d2fe; }
    .type-sfc { background: #f1f5f9; color: #475569; border: 1px solid #e2e8f0; }
    .type-annamalai { background: #fdf2f8; color: #9d174d; border: 1px solid #fbcfe8; }
    .offering-subrow { display: flex; align-items: center; flex-wrap: wrap; gap: 0.45rem; margin-top: 0.35rem; font-size: 0.86rem; color: #475569; }
    .branch-pill {
      min-height: 44px;
      min-width: 44px;
      padding: 0.45rem 0.85rem;
      border: 1px solid #cbd5e1;
      border-radius: 9999px;
      background: #ffffff;
      color: #334155;
      font-size: 0.84rem;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.15s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
    }
    .pagination-btn:hover:not(.disabled) { background: #eff6ff; border-color: #2563eb; color: #1d4ed8; }
    .pagination-btn.disabled { opacity: 0.45; cursor: not-allowed; background: #f1f5f9; border-color: #e2e8f0; color: #94a3b8; }
    .context-chips-bar { display: flex; flex-wrap: wrap; gap: 0.45rem; align-items: center; margin: 0.75rem 0 1rem; }
    .context-chips-label { font-size: 0.8rem; font-weight: 700; color: #475569; }
    .context-chip { display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.82rem; font-weight: 600; padding: 0.25rem 0.65rem; border-radius: 999px; background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; }
    .context-chip strong { font-weight: 800; color: #1d4ed8; }

    /* Level 1 Primary Surface */
    .m5-primary-surface {
      background: #ffffff;
      border: 1.5px solid #e2e8f0;
      border-radius: 12px;
      padding: 1rem 1.15rem;
      margin-bottom: 1rem;
      box-shadow: 0 2px 6px rgba(0,0,0,0.03);
    }
    .m5-surface-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 0.65rem;
    }
    .m5-surface-title {
      font-size: 1.15rem;
      font-weight: 800;
      color: #0f172a;
      margin: 0;
      letter-spacing: -0.01em;
    }
    .m5-search-bar-form {
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
    }
    .m5-search-input-wrap {
      display: flex;
      gap: 0.45rem;
      align-items: center;
      width: 100%;
    }
    .m5-search-input {
      flex: 1;
      min-width: 0;
      padding: 0.6rem 0.85rem;
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.95rem;
      min-height: 44px;
      background: #ffffff;
      color: #0f172a;
      transition: all 0.15s ease;
    }
    .m5-search-input:focus {
      border-color: #2563eb;
      outline: none;
      box-shadow: 0 0 0 3px rgba(37,99,235,0.12);
    }
    .m5-search-btn {
      padding: 0.6rem 1rem;
      background: #2563eb;
      color: #ffffff;
      border: 1.5px solid #2563eb;
      border-radius: 8px;
      font-weight: 700;
      font-size: 0.92rem;
      min-height: 44px;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.15s ease;
    }
    .m5-search-btn:hover {
      background: #1d4ed8;
      border-color: #1d4ed8;
    }
    .m5-context-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
      background: #f8fafc;
      padding: 0.55rem 0.75rem;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
    }
    .m5-context-field {
      display: flex;
      align-items: center;
      gap: 0.3rem;
      font-size: 0.82rem;
      font-weight: 700;
      color: #334155;
    }
    .m5-context-field label {
      white-space: nowrap;
    }
    .m5-context-field input, .m5-context-field select {
      padding: 0.35rem 0.5rem;
      border: 1.5px solid #cbd5e1;
      border-radius: 6px;
      font-size: 0.86rem;
      min-height: 38px;
      background: #ffffff;
      color: #0f172a;
    }
    .m5-cutoff-field input {
      width: 78px;
    }
    .m5-filter-trigger-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      margin-left: auto;
      padding: 0.35rem 0.8rem;
      background: #ffffff;
      border: 1.5px solid #3b82f6;
      color: #1d4ed8;
      border-radius: 8px;
      font-weight: 700;
      font-size: 0.85rem;
      min-height: 38px;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.15s ease;
    }
    .m5-filter-trigger-btn:hover {
      background: #eff6ff;
    }
    .filter-count-badge {
      background: #2563eb;
      color: #ffffff;
      font-size: 0.72rem;
      font-weight: 800;
      padding: 1px 6px;
      border-radius: 9999px;
    }
    .branch-shortcuts-row {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      padding: 0.35rem 0 0.15rem;
      scrollbar-width: none;
    }
    .branch-shortcuts-row::-webkit-scrollbar {
      display: none;
    }
    .branch-pill-shortcut {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0.3rem 0.7rem;
      border: 1.5px solid #cbd5e1;
      background: #ffffff;
      border-radius: 9999px;
      font-size: 0.8rem;
      font-weight: 700;
      color: #334155;
      cursor: pointer;
      white-space: nowrap;
      min-height: 32px;
      text-decoration: none;
      transition: all 0.15s ease;
    }
    .branch-pill-shortcut:hover {
      border-color: #2563eb;
      color: #1d4ed8;
      background: #eff6ff;
    }
    .branch-pill-shortcut.active {
      background: #1e40af;
      color: #ffffff;
      border-color: #1e40af;
    }
    .branch-pill-more {
      border-style: dashed;
      color: #2563eb;
    }
    .active-chips-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.35rem;
      margin-top: 0.45rem;
      padding-top: 0.45rem;
      border-top: 1px dashed #e2e8f0;
    }
    .active-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      padding: 0.2rem 0.5rem;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      font-size: 0.78rem;
      font-weight: 600;
      color: #334155;
    }
    .active-chip-remove {
      border: none;
      background: transparent;
      color: #64748b;
      cursor: pointer;
      font-size: 0.85rem;
      padding: 0 0.15rem;
      line-height: 1;
      font-weight: 700;
    }
    .active-chip-remove:hover {
      color: #dc2626;
    }
    .active-chips-clear-all {
      font-size: 0.76rem;
      color: #dc2626;
      background: transparent;
      border: none;
      cursor: pointer;
      font-weight: 600;
      text-decoration: underline;
      padding: 0.15rem 0.35rem;
    }
    .evidence-context-strip {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-top: 0.55rem;
      padding: 0.45rem 0.75rem;
      background: #eff6ff;
      border-left: 3px solid #2563eb;
      border-radius: 6px;
      font-size: 0.83rem;
      color: #1e40af;
      line-height: 1.4;
    }
    .evidence-context-text strong {
      color: #1d4ed8;
      font-weight: 700;
    }
    .evidence-change-btn {
      background: transparent;
      border: 1px solid #bfdbfe;
      color: #1d4ed8;
      font-size: 0.76rem;
      font-weight: 700;
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
      cursor: pointer;
    }
    .evidence-change-btn:hover {
      background: #dbeafe;
    }
    .filter-sheet-modal {
      border: none;
      border-radius: 16px 16px 0 0;
      padding: 0;
      max-width: 640px;
      width: 100%;
      box-shadow: 0 -10px 25px rgba(0,0,0,0.15);
      background: #ffffff;
    }
    .filter-sheet-modal::backdrop {
      background: rgba(15, 23, 42, 0.45);
      backdrop-filter: blur(2px);
    }
    .filter-sheet-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.9rem 1.15rem;
      border-bottom: 1px solid #e2e8f0;
      background: #f8fafc;
      border-radius: 16px 16px 0 0;
    }
    .filter-sheet-title {
      font-size: 1.05rem;
      font-weight: 800;
      color: #0f172a;
      margin: 0;
    }
    .filter-sheet-close-btn {
      background: transparent;
      border: none;
      font-size: 1.2rem;
      cursor: pointer;
      color: #64748b;
      padding: 0.25rem;
      min-height: 44px;
      min-width: 44px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .filter-sheet-body {
      padding: 1rem 1.15rem 1.25rem;
      max-height: 75vh;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    /* Compact 2-Stage Pre-Search Card */
    .compact-search-card {
      background: #ffffff;
      border: 1.5px solid #cbd5e1;
      border-radius: 12px;
      padding: 1rem;
      margin-bottom: 1rem;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .compact-search-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.65rem 0.75rem;
      align-items: end;
    }
    .compact-search-grid .form-group {
      gap: 0.25rem;
    }
    .compact-search-grid .form-group label,
    .compact-search-grid .field-label-span {
      font-size: 0.76rem;
      font-weight: 700;
      color: #334155;
      text-transform: uppercase;
      letter-spacing: 0.02em;
      display: block;
    }
    .compact-search-grid input,
    .compact-search-grid select {
      min-height: 40px;
      padding: 0.45rem 0.6rem;
      font-size: 0.9rem;
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      background: #ffffff;
      color: #0f172a;
      width: 100%;
    }
    .comm-pills-group {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      margin-top: 0.2rem;
    }
    .comm-pill-label {
      position: relative;
      display: inline-flex;
      cursor: pointer;
    }
    .comm-pill-label input[type="radio"] {
      position: absolute;
      opacity: 0;
      width: 1px;
      height: 1px;
      margin: 0;
    }
    .comm-pill-label span {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 38px;
      min-width: 42px;
      padding: 0.25rem 0.65rem;
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      background: #f8fafc;
      color: #334155;
      font-size: 0.84rem;
      font-weight: 700;
      transition: all 0.12s ease;
    }
    .comm-pill-label input[type="radio"]:checked + span {
      background: #1e40af;
      color: #ffffff;
      border-color: #1e40af;
      box-shadow: 0 1px 2px rgba(30, 64, 175, 0.2);
    }
    .comm-pill-label input[type="radio"]:focus-visible + span {
      outline: 2px solid #2563eb;
      outline-offset: 2px;
    }
    .compact-search-actions {
      display: flex;
      gap: 0.5rem;
      margin-top: 0.15rem;
    }
    .compact-search-actions .btn-primary {
      width: 100%;
      min-height: 44px;
      font-size: 0.98rem;
      font-weight: 700;
      background: #1d4ed8;
      color: #ffffff;
      border: none;
    }
    /* College Group Cards (Compact Student-Centered Architecture) */
    .college-group-card {
      background: #ffffff;
      border: 1.5px solid #cbd5e1;
      border-radius: 10px;
      margin: 0.65rem 0;
      padding: 0.75rem 0.9rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
      transition: border-color 0.15s ease;
    }
    .college-group-card:hover {
      border-color: #94a3b8;
    }
    .college-group-header {
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 0.45rem;
      margin-bottom: 0.35rem;
    }
    .college-group-top {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      margin-bottom: 0.25rem;
      font-size: 0.76rem;
      color: #475569;
    }
    .college-group-title-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .college-group-title {
      margin: 0;
      font-size: 0.98rem;
      font-weight: 800;
      color: #0f2c59;
      line-height: 1.3;
      flex: 1;
    }
    .college-offerings-badge {
      font-size: 0.74rem;
      font-weight: 700;
      color: #0f766e;
      background: #f0fdfa;
      border: 1px solid #ccfbf1;
      padding: 2px 8px;
      border-radius: 9999px;
      white-space: nowrap;
    }
    .college-courses-table {
      width: 100%;
      border-collapse: collapse;
    }
    .course-cell-main {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 6px;
    }
    td .branch-pill {
      min-height: auto;
      min-width: auto;
      padding: 2px 7px;
      border-radius: 5px;
      font-size: 0.74rem;
      background: #eff6ff;
      color: #1d4ed8;
      border-color: #bfdbfe;
      cursor: default;
    }
    .course-name-text {
      color: #1e293b;
      font-size: 0.88rem;
      font-weight: 700;
      line-height: 1.3;
    }
    /* Results Toolbar (Compact Post-Search Refinement) */
    .m5-results-toolbar {
      background: #ffffff;
      border: 1.5px solid #cbd5e1;
      border-radius: 10px;
      padding: 0.7rem 0.9rem;
      margin: 0 0 0.75rem;
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
    }
    .m5-toolbar-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .m5-context-summary-line {
      font-size: 0.82rem;
      color: #1e293b;
      line-height: 1.4;
      flex: 1;
      min-width: 180px;
    }
    .m5-edit-search-btn {
      min-height: 36px !important;
      padding: 4px 12px !important;
      font-size: 0.82rem !important;
      font-weight: 700 !important;
      background: #eff6ff !important;
      color: #1d4ed8 !important;
      border: 1px solid #bfdbfe !important;
      border-radius: 8px !important;
      cursor: pointer;
    }
    .m5-refine-fields {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.5rem;
      padding-top: 0.45rem;
      border-top: 1px solid #f1f5f9;
    }
    @media (max-width: 420px) {
      .m5-refine-fields {
        grid-template-columns: 1fr;
      }
    }
    .refine-field {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
    }
    .refine-field label {
      font-size: 0.72rem;
      font-weight: 700;
      color: #475569;
      text-transform: uppercase;
    }
    .refine-field select {
      width: 100%;
      min-height: 38px;
      padding: 4px 8px;
      border: 1.5px solid #cbd5e1;
      border-radius: 6px;
      font-size: 0.84rem;
      background: #ffffff;
    }
    .community-quick-pills button.active {
      background: #1e40af !important;
      color: #ffffff !important;
      border-color: #1e40af !important;
    }
    .sticky-shortlist-bar {
      position: fixed;
      bottom: 72px;
      left: 0;
      right: 0;
      z-index: 900;
      display: flex;
      justify-content: center;
      padding: 0 1rem;
      pointer-events: none;
    }
    .sticky-shortlist-inner {
      pointer-events: auto;
      max-width: 440px;
      width: 100%;
      background: #0f172a;
      color: #ffffff;
      padding: 0.55rem 0.95rem;
      border-radius: 9999px;
      box-shadow: 0 6px 18px rgba(0,0,0,0.25);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      border: 1px solid #334155;
    }
    .sticky-shortlist-info {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      font-size: 0.86rem;
    }
    .sticky-shortlist-btn {
      background: #2563eb;
      color: #ffffff;
      padding: 0.35rem 0.85rem;
      border-radius: 9999px;
      font-weight: 700;
      font-size: 0.82rem;
      text-decoration: none;
      white-space: nowrap;
      transition: background 0.15s ease;
    }
    .sticky-shortlist-btn:hover {
      background: #1d4ed8;
    }
    .offering-card-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      align-items: center;
      margin-top: 0.45rem;
      padding-top: 0.45rem;
      border-top: 1px dashed #f1f5f9;
    }
    .contextual-action-btn {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      color: #334155;
      border-radius: 6px;
      font-size: 0.75rem;
      font-weight: 600;
      padding: 0.25rem 0.55rem;
      cursor: pointer;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      white-space: nowrap;
      min-height: 32px;
      transition: all 0.15s ease;
    }
    .contextual-action-btn:hover {
      background: #eff6ff;
      border-color: #93c5fd;
      color: #1d4ed8;
    }
    .card-truth-boundary {
      font-size: 0.72rem;
      color: #64748b;
      margin-top: 0.25rem;
      line-height: 1.3;
      display: block;
    }
    @media (min-width: 769px) {
      .sticky-shortlist-bar {
        bottom: 24px;
      }
      .filter-sheet-modal {
        border-radius: 16px;
      }
      .filter-sheet-header {
        border-radius: 16px 16px 0 0;
      }
    }

    @media (max-width: 640px) {
      .m5-container { padding: 0.5rem; }
      .m5-header-card { padding: 0.9rem 1rem; margin-bottom: 0.75rem; }
      .m5-header-card h1 { font-size: 1.3rem; line-height: 1.35; }
      .form-grid { padding: 0.9rem 1rem; gap: 0.7rem; }
      .category-legend { display: none !important; }
      .table-responsive {
        border: none;
        background: transparent;
        box-shadow: none;
        overflow: visible;
      }
      .comparison-table thead, .shortlist-table thead {
        display: none;
      }
      .comparison-table, .comparison-table tbody,
      .shortlist-table, .shortlist-table tbody {
        display: block;
        width: 100%;
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped {
        display: grid !important;
        grid-template-columns: minmax(0, 1fr) auto;
        grid-template-areas:
          "prog prog"
          "min action"
          "delta delta";
        align-items: center;
        gap: 0.4rem 0.65rem;
        width: 100%;
        background: #ffffff !important;
        border: none !important;
        border-bottom: 1px solid #f1f5f9 !important;
        border-radius: 0 !important;
        margin: 0 !important;
        padding: 0.55rem 0 !important;
        box-shadow: none !important;
        box-sizing: border-box;
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped:last-child {
        border-bottom: none !important;
        padding-bottom: 0.15rem !important;
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped td {
        padding: 0 !important;
        margin: 0 !important;
        border: none !important;
        background: transparent !important;
        width: auto !important;
        min-width: 0;
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped td:nth-child(1) {
        grid-area: prog;
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped td:nth-child(2) {
        grid-area: min;
        display: flex !important;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 4px 6px;
        min-width: 0;
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped td:nth-child(2)::before {
        content: "கட்-ஆஃப்: ";
        display: inline;
        font-size: 0.72rem;
        font-weight: 700;
        color: #64748b;
        margin: 0;
      }
      html[lang="en"] .comparison-table:not(.shortlist-table) tr.offering-grouped td:nth-child(2)::before {
        content: "Min: ";
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped td:nth-child(2) .cutoff-value {
        font-size: 0.94rem;
        font-weight: 800;
        display: inline;
        white-space: nowrap;
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped td:nth-child(2) .multiyear-trend-pill {
        flex-basis: 100%;
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped td:nth-child(2) .cutoff-subtext {
        display: none;
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped td:nth-child(3) {
        grid-area: delta;
        display: flex !important;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px 8px;
        width: 100% !important;
        min-width: 0;
        white-space: normal;
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped td:nth-child(3) .delta-badge {
        font-size: 0.78rem;
        padding: 3px 8px;
        white-space: normal;
        word-break: normal;
        overflow-wrap: break-word;
        line-height: 1.35;
      }
      .college-group-title .college-code {
        display: none;
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped td:nth-child(3) .neutral-badge {
        font-size: 0.72rem;
        padding: 2px 6px;
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped td:nth-child(3) .delta-caution {
        display: none !important;
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped td:nth-child(4) {
        display: none !important;
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped td:nth-child(5) {
        grid-area: action;
        justify-self: end;
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped td:nth-child(5) form {
        width: auto;
      }
      .comparison-table:not(.shortlist-table) tr.offering-grouped td:nth-child(5) .btn-action {
        width: auto !important;
        min-height: 36px !important;
        min-width: 64px !important;
        padding: 4px 12px !important;
        font-size: 0.82rem !important;
        font-weight: 700;
      }
      /* Shortlist GOV.UK Summary Cards on mobile */
      .shortlist-table tr {
        display: block;
        width: 100%;
        background: #ffffff;
        border: 1.5px solid #cbd5e1;
        border-radius: 10px;
        margin-bottom: 0.9rem;
        padding: 0;
        overflow: hidden;
        box-shadow: 0 1px 3px rgba(0,0,0,0.03);
        box-sizing: border-box;
      }
      .shortlist-table td,
      .shortlist-table td.screen-only {
        display: block;
        width: 100%;
        border: none;
        padding: 0.75rem 1rem;
        box-sizing: border-box;
      }
      .shortlist-table td:first-child {
        background: #f1f5f9;
        border-bottom: 1px solid #cbd5e1;
        font-size: 1.05rem;
        color: #0f2c59;
        font-weight: 800;
        padding: 0.55rem 1rem;
      }
      .shortlist-table td:last-child {
        padding: 0.65rem 1rem;
        margin-top: 0;
        background: #f8fafc;
        border-top: 1px solid #e2e8f0;
      }
      .shortlist-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
        width: 100%;
        align-items: center;
      }
      .shortlist-actions-primary {
        display: flex;
        gap: 0.45rem;
        flex: 1 1 100%;
      }
      .shortlist-more-actions {
        flex: 1 1 100%;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        background: #ffffff;
        padding: 0.25rem 0.5rem;
      }
      .shortlist-more-actions > summary {
        cursor: pointer;
        font-size: 0.84rem;
        font-weight: 700;
        color: #475569;
        min-height: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
        list-style: none;
      }
      .shortlist-actions-secondary {
        display: flex;
        gap: 0.35rem;
        padding-top: 0.4rem;
        margin-top: 0.25rem;
        border-top: 1px solid #f1f5f9;
        align-items: center;
      }
      .shortlist-actions .btn-reorder {
        flex: 1 1 40px;
        min-height: 44px;
        min-width: 40px;
        padding: 0.35rem 0.55rem;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        font-size: 0.9rem;
        font-weight: 700;
        border-radius: 8px;
        background: #ffffff;
        border: 1.5px solid #cbd5e1;
      }
      .shortlist-actions-primary .btn-reorder {
        border-color: #99e2da;
        color: #0f766e;
        background: #f0fdfa;
      }
      .form-tier-3 {
        flex-direction: column;
        align-items: stretch;
      }
    }
    .btn-action {
      min-height: 40px;
      min-width: 44px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      padding: 0.45rem 0.95rem;
      border-radius: 8px;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .shortlist-actions-primary .btn-reorder {
      border-color: #99e2da;
      color: #0f766e;
      background: #f0fdfa;
    }
    .btn-primary {
      background: #0f766e;
      color: #ffffff;
      border: 1px solid #0f766e;
    }
    .btn-primary:hover {
      background: #0d655e;
      border-color: #0d655e;
    }
    @media (max-width: 480px) {
      .btn-action { padding: 0.4rem 0.65rem; font-size: 0.84rem; min-height: 36px; min-width: 44px; }
      .delta-badge { font-size: 0.78rem; padding: 0.15rem 0.4rem; line-height: 1.3; }
    }
    .print-only { display: none !important; }
    .screen-only { display: block; }
    th.screen-only, td.screen-only { display: table-cell; }

    @media print {
      @page {
        size: A4 portrait;
        margin: 10mm;
      }
      body, html {
        background: #fff !important;
        color: #000 !important;
        font-family: Arial, -apple-system, sans-serif !important;
        font-size: 9.5pt !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      .site-header, .site-footer, .nav-tabs, .form-grid, .truth-banner, .btn-action, .shortlist-actions, .screen-only, .lang-switch, header, .export-container, .m5-header-card, .mobile-bottom-nav {
        display: none !important;
      }
      .m5-container {
        max-width: 100% !important;
        padding: 0 !important;
        margin: 0 !important;
        overflow: visible !important;
      }
      .print-only {
        display: block !important;
      }
      th.print-only, td.print-only {
        display: table-cell !important;
      }
      .print-header {
        display: block !important;
        margin-bottom: 8pt !important;
        border-bottom: 1.5pt solid #000 !important;
        padding-bottom: 4pt !important;
      }
      .print-header h1 {
        font-size: 13pt !important;
        font-weight: bold !important;
        margin: 0 0 2pt 0 !important;
        color: #000 !important;
      }
      .print-header p {
        font-size: 8.5pt !important;
        color: #333 !important;
        margin: 0 !important;
      }
      .table-responsive {
        border: none !important;
        overflow: visible !important;
        margin: 0 !important;
      }
      .shortlist-table {
        width: 100% !important;
        border-collapse: collapse !important;
        font-size: 8.5pt !important;
      }
      .shortlist-table th, .shortlist-table td {
        border: 0.75pt solid #333 !important;
        padding: 3.5pt 5pt !important;
        color: #000 !important;
        text-align: left !important;
        word-break: normal !important;
      }
      .shortlist-table th {
        background-color: #f2f2f2 !important;
        font-weight: bold !important;
      }
      .shortlist-table tr {
        page-break-inside: avoid !important;
      }
    }
    ${
      resolveMentorConfig().enabled
        ? `.m9-guidance-mode { width: 100%; max-width: 850px; margin: 0 auto; }
    .m9-chat { background: #FAF6EE; }
    .m9-chat .mentor-thread { max-height: none; overflow-y: visible; }
    .m9-discovery { margin-top: 0.85rem; padding-top: 0.75rem; border-top: 1px solid #d5e5e2; }
    .m9-discovery-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:0.65rem; margin-top:0.55rem; }
    .m9-discovery-card { min-width:0; padding:0.75rem 0.85rem; border:1px solid #cbd5e1; border-radius:12px; background:#fff; overflow-wrap:anywhere; }
    .m9-discovery-card h3 { margin:0 0 0.25rem; font-size:0.96rem; color:#0f2c59; }
    .m9-discovery-card p { margin:0.25rem 0 0.45rem; font-size:0.84rem; color:#334155; line-height:1.45; }
    .m9-card-more { margin:0.25rem 0 0.5rem; font-size:0.82rem; color:#475569; }
    .m9-card-more summary { cursor:pointer; font-weight:650; color:#0f766e; min-height:36px; display:inline-flex; align-items:center; }
    .m9-discovery-links { display:flex; flex-wrap:wrap; gap:0.4rem; }
    .m9-discovery-links a, .m9-nav-pill { display:inline-flex; align-items:center; min-height:44px; padding:0.35rem 0.7rem; border:1px solid #0f766e; border-radius:8px; color:#0f766e; background:#fff; text-decoration:none; font-size:0.84rem; font-weight:650; }
    .m9-discovery-links a:hover, .m9-nav-pill:hover { background:#f0fdfa; }
    .m9-return-link-row { margin: 0.85rem 0 0; }
    .m9-filters-bar { margin: 0.5rem 0 0.65rem; padding: 0.55rem 0.7rem; background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; }
    .m9-filters-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.4rem; margin-bottom: 0.35rem; font-size: 0.8rem; font-weight: 700; color: #334155; }
    .m9-filters-chips { display: flex; flex-wrap: wrap; gap: 0.4rem; align-items: center; }
    .m9-filters-chip { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.22rem 0.35rem 0.22rem 0.6rem; border-radius: 999px; background: #f0fdfa; border: 1.5px solid #0f766e; color: #0f2c59; font-size: 0.8rem; font-weight: 650; max-width: 100%; overflow-wrap: anywhere; }
    .m9-filters-chip.is-carried { background: #f8fafc; border-style: dashed; border-color: #64748b; color: #334155; }
    .m9-filter-origin { font-size: 0.7rem; font-weight: 600; color: #475569; }
    .m9-filter-clear { display: inline-flex; align-items: center; justify-content: center; min-width: 28px; min-height: 28px; border: none; border-radius: 999px; background: #e2e8f0; color: #0f172a; font-size: 0.82rem; font-weight: 800; cursor: pointer; padding: 0; }
    .m9-filter-clear:hover, .m9-filter-clear:focus-visible { background: #fee2e2; color: #991b1b; }
    .m9-filters-cleared { margin: 0.3rem 0 0; font-size: 0.78rem; font-weight: 650; color: #0f766e; }
    .m9-filters-edit { margin-top: 0.45rem; }
    .m9-filters-edit summary { cursor: pointer; font-size: 0.8rem; font-weight: 700; color: #0f766e; min-height: 36px; display: inline-flex; align-items: center; }
    .m9-filters-edit-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.45rem; margin: 0.35rem 0 0.5rem; }
    .m9-filters-edit-grid label { display: block; font-size: 0.78rem; font-weight: 650; color: #334155; }
    .m9-filters-edit-grid input, .m9-filters-edit-grid select { display: block; width: 100%; min-height: 40px; margin-top: 0.2rem; padding: 0.3rem 0.45rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.84rem; background: #fff; color: #0f172a; box-sizing: border-box; }
    @media (max-width: 600px) {
      .m9-guidance-mode { max-width: 100%; padding-bottom: 5.5rem; }
      .m9-chat { padding: 0.75rem !important; }
      .m9-chat .mentor-thread { max-height: none; }
      .m9-discovery-grid { grid-template-columns:minmax(0,1fr); }
      .m9-filters-edit-grid { grid-template-columns: minmax(0, 1fr); }
    }
    .mentor-explain-details {
      box-sizing: border-box;
      max-width: 100%;
      width: 100%;
      overflow-wrap: anywhere;
    }
    .mentor-explain-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.45rem;
    }
    .mentor-badge-row {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.35rem;
    }
    .mentor-staging-badge,
    .mentor-turn-badge {
      display: inline-block;
      font-size: 0.72rem;
      font-weight: 700;
      padding: 0.12rem 0.45rem;
      border-radius: 999px;
      background: #e2e8f0;
      color: #334155;
      white-space: nowrap;
    }
    .mentor-context-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      margin: 0.4rem 0 0.55rem;
    }
    .mentor-chip {
      display: inline-block;
      font-size: 0.75rem;
      padding: 0.18rem 0.55rem;
      border-radius: 6px;
      background: #FAF6EE;
      color: #0f2c59;
      border: 1px solid #E7E2D8;
      max-width: 100%;
      overflow-wrap: anywhere;
    }
    .mentor-loading-box {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      font-size: 0.88rem;
      color: #0f766e;
      font-weight: 650;
      padding: 0.35rem 0;
    }
    .mentor-spinner {
      width: 14px;
      height: 14px;
      border: 2px solid #99e2da;
      border-top-color: #0f766e;
      border-radius: 50%;
      flex-shrink: 0;
      animation: mentor-spin 0.8s linear infinite;
    }
    @keyframes mentor-spin {
      to { transform: rotate(360deg); }
    }
    @media (prefers-reduced-motion: reduce) {
      .mentor-spinner { animation: none; border-top-color: #0f766e; border-right-color: #0f766e; }
    }
    .mentor-thread {
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
      margin: 0.75rem 0;
    }
    .mentor-msg-user {
      align-self: flex-end;
      max-width: 88%;
      background: #f0fdfa;
      border: 1px solid #99e2da;
      color: #0f2c59;
      border-radius: 14px 14px 4px 14px;
      padding: 0.55rem 0.85rem;
      font-size: 0.92rem;
      line-height: 1.55;
      overflow-wrap: anywhere;
    }
    .mentor-msg-bot {
      align-self: flex-start;
      max-width: 96%;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-left: 3.5px solid #0f766e;
      color: #0f172a;
      border-radius: 4px 14px 14px 14px;
      padding: 0.7rem 0.9rem;
      font-size: 0.94rem;
      line-height: 1.65;
      overflow-wrap: anywhere;
    }
    .mentor-msg-bot.is-fallback {
      border-left-color: #d97706;
      background: #fffbeb;
    }
    .mentor-msg-bot.is-deterministic {
      border-left-color: #475569;
      background: #f8fafc;
    }
    .mentor-msg-bot.is-reviewed {
      border-left-color: #0f2c59;
      background: #f8fafc;
    }
    .mentor-msg-tag {
      display: inline-block;
      font-size: 0.72rem;
      font-weight: 750;
      padding: 0.1rem 0.45rem;
      border-radius: 999px;
      margin-bottom: 0.35rem;
      background: #f0fdfa;
      color: #0f766e;
      border: 1px solid #ccfbf1;
    }
    .mentor-msg-bot.is-fallback .mentor-msg-tag {
      background: #fef3c7;
      color: #92400e;
      border-color: #fde68a;
    }
    .mentor-msg-bot.is-deterministic .mentor-msg-tag {
      background: #e2e8f0;
      color: #1e293b;
      border-color: #cbd5e1;
    }
    .mentor-msg-bot.is-reviewed .mentor-msg-tag {
      background: #e0e7ff;
      color: #0f2c59;
      border-color: #c7d2fe;
    }
    .mentor-msg-bot p {
      margin: 0.3rem 0;
    }
    .mentor-msg-bot .mentor-card-head { font-weight: 750; margin: 0.2rem 0 0.35rem; }
    .mentor-msg-bot .mentor-compact-table, .mentor-msg-bot .mentor-factor-grid { width: 100%; max-width: 100%; border-collapse: collapse; table-layout: auto; font-size: 0.78rem; }
    .mentor-msg-bot .mentor-compact-table th, .mentor-msg-bot .mentor-compact-table td,
    .mentor-msg-bot .mentor-factor-grid th, .mentor-msg-bot .mentor-factor-grid td { padding: 0.26rem 0.2rem; text-align: left; border-bottom: 1px solid #e2e8f0; overflow-wrap: anywhere; }
    .mentor-msg-bot .mentor-portal-list { display: grid; gap: 0.45rem; }
    .mentor-msg-bot .mentor-portal-card { padding: 0.55rem; border: 1px solid #d6e5e1; border-radius: 10px; overflow-wrap: anywhere; }
    .mentor-msg-bot .mentor-compact-group { font-weight: 700; background: #f8fafc; }
    .mentor-msg-bot .mentor-ev-badge { display: inline-block; margin-left: 0.35rem; margin-top: 0.15rem; vertical-align: middle; font-size: 0.68rem; padding: 0.08rem 0.35rem; border-radius: 8px; background: #f1f5f9; }
    .mentor-msg-bot .mentor-ev-badge--verified { color: #065f46; background: #dcfce7; }
    .mentor-msg-bot .mentor-ev-badge--reported { color: #854d0e; background: #fef3c7; }
    .mentor-msg-bot .mentor-ev-badge--unknown, .mentor-msg-bot .mentor-ev-badge--held, .mentor-msg-bot .mentor-ev-badge--expired { color: #7f1d1d; background: #fee2e2; }
    @media (max-width: 520px) { .mentor-msg-bot .mentor-factor-grid, .mentor-msg-bot .mentor-factor-grid tbody, .mentor-msg-bot .mentor-factor-grid tr, .mentor-msg-bot .mentor-factor-grid td { display: block; width: 100%; box-sizing: border-box; } .mentor-msg-bot .mentor-factor-grid thead { display: none; } .mentor-msg-bot .mentor-factor-grid tr > th { display: block; font-weight: 750; padding-top: 0.65rem; } .mentor-msg-bot .mentor-factor-grid td { min-height: 2.5rem; padding: 0.55rem 0.45rem; overflow-wrap: anywhere; } .mentor-msg-bot .mentor-factor-grid td[data-option]::before { content: attr(data-option); display: block; font-weight: 700; margin-bottom: 0.25rem; } .mentor-msg-bot { overflow-wrap: anywhere; } }
    .mentor-sources-drawer {
      margin-top: 0.5rem;
      padding-top: 0.4rem;
      border-top: 1px solid #f1f5f9;
      font-size: 0.82rem;
      color: #475569;
    }
    .mentor-hist-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.35rem;
      margin: 0.45rem 0 0.25rem;
      padding: 0.35rem 0.55rem;
      border-radius: 8px;
      background: #f1f5f9;
      color: #0f172a;
      font-size: 0.78rem;
      font-weight: 600;
    }
    .mentor-hist-pagination {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.4rem;
      margin: 0.45rem 0;
    }
    .mentor-page-btn {
      min-height: 44px;
      min-width: 44px;
      padding: 0.35rem 0.7rem;
      border-radius: 8px;
      border: 1px solid #0f766e;
      background: #ffffff;
      color: #0f766e;
      font-size: 0.78rem;
      font-weight: 650;
      cursor: pointer;
    }
    .mentor-page-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
      border-color: #cbd5e1;
      color: #64748b;
    }
    .mentor-page-status {
      font-size: 0.78rem;
      color: #334155;
      font-weight: 600;
      padding: 0 0.25rem;
    }
    .mentor-sources-drawer summary {
      cursor: pointer;
      font-weight: 650;
      color: #0f766e;
      min-height: 36px;
      display: flex;
      align-items: center;
    }
    .mentor-input-row {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      background: #ffffff;
      border: 1.5px solid #cbd5e1;
      border-radius: 16px;
      padding: 0.3rem 0.35rem 0.3rem 0.85rem;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
      transition: border-color 150ms ease, box-shadow 150ms ease;
      box-sizing: border-box;
      width: 100%;
    }
    .mentor-input-row:focus-within {
      border-color: #0f766e;
      box-shadow: 0 0 0 3px rgba(15, 118, 110, 0.14);
    }
    .mentor-input-row.is-recording {
      border-color: #dc2626;
      box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.12);
    }
    .mentor-input-row input {
      min-width: 0;
      width: 100%;
      flex: 1 1 auto;
      min-height: 40px;
      padding: 0.35rem 0.25rem;
      border: none;
      border-radius: 0;
      font-size: 0.98rem;
      background: transparent;
      color: #0f172a;
      box-sizing: border-box;
    }
    .mentor-input-row input:focus {
      outline: none;
      box-shadow: none;
    }
    .mentor-input-row input::placeholder {
      color: #64748b;
    }
    .mentor-composer-actions {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      flex-shrink: 0;
    }
    .mentor-voice-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.35rem;
      min-width: 40px;
      min-height: 40px;
      padding: 0;
      border: 1px solid transparent;
      border-radius: 999px;
      background: transparent;
      color: #475569;
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;
    }
    .mentor-voice-btn:hover:not(:disabled),
    .mentor-voice-btn:focus-visible {
      background: #f0fdfa;
      color: #0f766e;
      border-color: #99e2da;
      outline: none;
    }
    .mentor-voice-btn.is-recording {
      min-width: auto;
      padding: 0 0.65rem;
      background: #dc2626;
      color: #ffffff;
      border-color: #dc2626;
    }
    .mentor-voice-btn.is-recording:hover,
    .mentor-voice-btn.is-recording:focus-visible {
      background: #b91c1c;
      color: #ffffff;
      border-color: #b91c1c;
    }
    .mentor-voice-btn.is-transcribing {
      background: #f0fdfa;
      color: #0f766e;
      border-color: #99e2da;
      cursor: wait;
    }
    .mentor-voice-cancel {
      display: none;
      align-items: center;
      justify-content: center;
      min-width: 36px;
      min-height: 36px;
      padding: 0;
      border: 1px solid #fecaca;
      border-radius: 999px;
      background: #fef2f2;
      color: #b91c1c;
      cursor: pointer;
      transition: background-color 150ms ease, border-color 150ms ease;
    }
    .mentor-voice-cancel:hover,
    .mentor-voice-cancel:focus-visible {
      background: #fee2e2;
      border-color: #f87171;
      outline: none;
    }
    .mentor-send-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 40px;
      min-height: 40px;
      padding: 0;
      border: none;
      border-radius: 999px;
      background: #0f766e;
      color: #ffffff;
      cursor: pointer;
      flex-shrink: 0;
      transition: background-color 150ms ease, transform 120ms ease, opacity 150ms ease;
    }
    .mentor-send-btn:hover:not(:disabled),
    .mentor-send-btn:focus-visible {
      background: #115e59;
      outline: 2px solid rgba(15, 118, 110, 0.28);
      outline-offset: 2px;
    }
    .mentor-send-btn:disabled {
      opacity: 0.72;
      cursor: wait;
    }
    .mentor-send-btn .mentor-send-spinner { display: none; }
    .mentor-send-btn.is-sending .mentor-send-icon { display: none; }
    .mentor-send-btn.is-sending .mentor-send-spinner { display: inline-block; }
    .mentor-voice-wave {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      height: 14px;
    }
    .mentor-voice-wave span {
      display: block;
      width: 2.5px;
      border-radius: 2px;
      background: currentColor;
      animation: mentorVoiceWave 0.9s ease-in-out infinite;
    }
    .mentor-voice-wave span:nth-child(1) { height: 6px; animation-delay: 0s; }
    .mentor-voice-wave span:nth-child(2) { height: 12px; animation-delay: 0.18s; }
    .mentor-voice-wave span:nth-child(3) { height: 8px; animation-delay: 0.36s; }
    @keyframes mentorVoiceWave {
      0%, 100% { transform: scaleY(0.55); opacity: 0.75; }
      50% { transform: scaleY(1); opacity: 1; }
    }
    .mentor-voice-spinner {
      display: inline-block;
      width: 16px;
      height: 16px;
      border: 2px solid currentColor;
      border-right-color: transparent;
      border-radius: 999px;
      animation: mentorVoiceSpin 0.75s linear infinite;
    }
    @keyframes mentorVoiceSpin {
      to { transform: rotate(360deg); }
    }
    .mentor-voice-bar {
      margin-top: 0.4rem;
      font-size: 0.76rem;
      color: #64748b;
      line-height: 1.45;
    }
    .mentor-voice-status {
      display: none;
      margin-bottom: 0.25rem;
      padding: 0.3rem 0.55rem;
      border-radius: 8px;
      font-size: 0.77rem;
      font-weight: 600;
      background: #f0fdfa;
      color: #0f766e;
      border: 1px solid #ccebe6;
    }
    .mentor-voice-status.is-error {
      background: #fef2f2;
      color: #b91c1c;
      border-color: #fecaca;
    }
    .mentor-voice-disclosure {
      margin: 0;
      display: flex;
      align-items: flex-start;
      gap: 0.35rem;
      color: #64748b;
      font-size: 0.74rem;
      line-height: 1.4;
    }
    .mentor-voice-disclosure svg {
      flex-shrink: 0;
      margin-top: 2px;
      color: #64748b;
    }
    @media (max-width: 600px) {
      .mentor-input-row {
        padding: 0.25rem 0.3rem 0.25rem 0.7rem;
        border-radius: 14px;
      }
      .mentor-input-row input {
        font-size: 0.95rem;
      }
    }
    .mentor-footer-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      margin-top: 0.65rem;
      padding-top: 0.55rem;
      border-top: 1px solid #e2e8f0;
    }
    .mentor-quick-pill {
      max-width: 100%;
      white-space: normal;
      overflow-wrap: anywhere;
    }
    .se03-starters {
      margin: 0.4rem 0 0.7rem;
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }
    .se03-starters-heading {
      margin: 0;
      font-size: 1rem;
      font-weight: 750;
      color: #0f4c46;
      line-height: 1.3;
    }
    .se03-starters-sub {
      margin: 0 0 0.15rem;
      font-size: 0.84rem;
      color: #475569;
      line-height: 1.4;
    }
    .se03-q-row {
      width: 100%;
      min-height: 44px;
      padding: 0.52rem 0.75rem;
      border-radius: 10px;
      border: 1px solid #b6dfd9;
      background: #ffffff;
      color: #0f4c46;
      font-size: 0.86rem;
      font-weight: 600;
      line-height: 1.35;
      text-align: left;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      box-sizing: border-box;
      overflow-wrap: anywhere;
    }
    .se03-q-row:hover, .se03-q-row:focus-visible {
      background: #f0fdfa;
      border-color: #0f766e;
    }
    .se03-q-row:disabled { opacity: 0.55; cursor: not-allowed; }
    .se03-q-arrow { color: #0f766e; font-size: 0.95rem; flex: 0 0 auto; }
    .se03-explorer {
      margin-top: 0.45rem;
      border-radius: 10px;
      border: 1px solid #cfe3df;
      background: #f7fbfa;
      padding: 0.15rem 0.65rem;
    }
    .se03-explorer > summary {
      cursor: pointer;
      min-height: 44px;
      display: flex;
      align-items: center;
      font-size: 0.88rem;
      font-weight: 700;
      color: #0f766e;
      list-style: none;
    }
    .se03-explorer > summary::-webkit-details-marker { display: none; }
    .se03-cat {
      border-top: 1px solid #dcebe8;
      padding: 0.1rem 0;
    }
    .se03-cat > summary {
      cursor: pointer;
      min-height: 42px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      font-size: 0.85rem;
      font-weight: 650;
      color: #1e293b;
    }
    .se03-cat-count {
      font-size: 0.72rem;
      font-weight: 700;
      color: #0f766e;
      background: #e6f6f4;
      border-radius: 999px;
      padding: 1px 7px;
      flex: 0 0 auto;
    }
    .se03-cat-list {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      padding: 0.15rem 0 0.5rem;
    }
    .se03-clarify {
      display: none;
      margin: 0.45rem 0 0.6rem;
      padding: 0.7rem 0.75rem;
      border-radius: 10px;
      border: 1.5px solid #0f766e;
      background: #f0fdfa;
    }
    .se03-clarify-title {
      margin: 0 0 0.35rem;
      font-size: 0.86rem;
      font-weight: 700;
      color: #0f4c46;
    }
    .se03-clarify label {
      display: block;
      font-size: 0.8rem;
      color: #334155;
      margin: 0.3rem 0;
    }
    .se03-clarify input {
      display: block;
      width: 100%;
      max-width: 100%;
      box-sizing: border-box;
      min-height: 42px;
      margin-top: 0.18rem;
      padding: 0.4rem 0.6rem;
      border: 1px solid #94a3b8;
      border-radius: 8px;
      font-size: 0.88rem;
      background: #fff;
    }
    .se03-clarify-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      margin-top: 0.5rem;
    }
    .se03-followups-label {
      width: 100%;
      font-size: 0.78rem;
      font-weight: 700;
      color: #0f4c46;
      margin: 0.1rem 0 0.15rem;
    }`
        : ""
    }
  </style>
</head>
<body>
  ${renderSiteHeader(lang, activeTab === "ai" && m9Enabled ? "ai" : "planner", langControl, undefined, headerStep, rawShortlist)}
  <main class="m5-container" data-working-shortlist="${esc(rawShortlist)}">
    ${fromAi && activeTab !== "ai" ? `<p style="margin: 0 0 0.75rem;"><a class="btn-action" href="?tab=ai&amp;lang=${lang}" style="min-height: 44px; display: inline-flex; align-items: center; border: 1.5px solid #0f766e; color: #0f766e; background: #f0fdfa; text-decoration: none;">← ${t("AI வழிகாட்டலுக்குத் திரும்பு", "Back to AI Guidance")}</a></p>` : ""}
    <header class="m5-header-card" ${(hasSearched && activeTab === "comparison") || (activeTab === "ai" && m9Enabled) ? 'style="display: none;"' : ""}>
      <h1>${esc(pageHeading)}</h1>
      <p style="font-size: 0.95rem; color: #334155; margin: 0.25rem 0 0.5rem; line-height: 1.5; font-weight: 500;">
        ${pageSubtitle}
      </p>
      ${activeTab === "ai" && m9Enabled ? "" : `<details class="gov-header-details" style="border-left: 3px solid #0f766e; padding-left: 0.75rem; margin-top: 0.4rem;">
        <summary style="cursor: pointer; font-size: 0.88rem; font-weight: 700; color: #0f766e; padding: 0.2rem 0;">
          ${t("முக்கியக் குறிப்பு: இந்த கட்-ஆஃப் ஒப்பீட்டை எப்படிப் புரிந்துகொள்வது?", "Important note: How to understand this historical cutoff comparison")}
        </summary>
        <div style="margin-top: 0.5rem;">
          <div class="honest-evidence-card">
            <div class="honest-evidence-icon" aria-hidden="true">
              <svg width="38" height="38" viewBox="0 0 56 56" fill="none">
                <rect x="8" y="10" width="30" height="34" rx="5" fill="#FFFFFF" stroke="#94A3B8" stroke-width="2"/>
                <path d="M8 15C8 12.2386 10.2386 10 13 10H33C35.7614 10 38 12.2386 38 15V19H8V15Z" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
                <rect x="15" y="7" width="3" height="6" rx="1.5" fill="#D97706"/>
                <rect x="28" y="7" width="3" height="6" rx="1.5" fill="#D97706"/>
                <line x1="38" y1="36" x2="48" y2="46" stroke="#0F766E" stroke-width="4" stroke-linecap="round"/>
                <circle cx="34" cy="32" r="11" fill="#E6F6F4" stroke="#0F766E" stroke-width="2.5"/>
                <circle cx="34" cy="28.5" r="1.2" fill="#0F766E"/>
                <path d="M34 31.5V36" stroke="#0F766E" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </div>
            <div class="honest-evidence-text">
              ${t(
                "“இது கடந்த ஆண்டு தற்காலிக ஒதுக்கீடு பதிவு மட்டுமே — சீட் உத்தரவாதம் அல்ல. உங்கள் உண்மையான விருப்ப வரிசையையே மேலே வைக்கவும்.”",
                "“Observed past provisional allotment record only — not an admission guarantee. Order strictly by your genuine preference.”"
              )}
            </div>
          </div>
          <p style="font-size: 0.85rem; color: #475569; margin: 0 0 0.65rem; line-height: 1.5;">${esc(copy.nonPredictionDisclaimer)}</p>

          <!-- 3 Visible Guidance Points -->
          <div class="guidance-points-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 0.6rem; margin: 0.5rem 0;">
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 3px solid #2563eb; padding: 0.55rem 0.75rem; border-radius: 6px;">
              <strong style="color: #1d4ed8; font-size: 0.85rem; display: block; margin-bottom: 0.15rem;">
                ${t("1. வரலாற்றுத் தரவு மட்டுமே", "1. Historical Benchmarks Only")}
              </strong>
              <span style="font-size: 0.8rem; color: #475569; line-height: 1.4;">
                ${t("கடந்த ஆண்டு தற்காலிக ஒதுக்கீட்டு குறைந்தபட்ச மதிப்பெண். இது எதிர்கால சேர்க்கைக்கான உத்தரவாதம் அல்ல.", "Past provisional allotment minimums — historical reference only, not a future admission guarantee.")}
              </span>
            </div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 3px solid #2563eb; padding: 0.55rem 0.75rem; border-radius: 6px;">
              <strong style="color: #1d4ed8; font-size: 0.85rem; display: block; margin-bottom: 0.15rem;">
                ${t("2. கணிப்புகள் எதுவும் இல்லை", "2. Zero Admission Prediction")}
              </strong>
              <span style="font-size: 0.8rem; color: #475569; line-height: 1.4;">
                ${t("Safe / Target / Dream லேபிள்கள் அல்லது வாய்ப்புக் கணிப்புகள் இல்லை. சுய விருப்பப்படி முடிவெடுங்கள்.", "No Safe / Target / Dream labels or speculative chances; evaluate every choice objectively.")}
              </span>
            </div>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 3px solid #2563eb; padding: 0.55rem 0.75rem; border-radius: 6px;">
              <strong style="color: #1d4ed8; font-size: 0.85rem; display: block; margin-bottom: 0.15rem;">
                ${t("3. மாணவரே வரிசையைத் தீர்மானிக்கிறார்", "3. Student Controls Preference Order")}
              </strong>
              <span style="font-size: 0.8rem; color: #475569; line-height: 1.4;">
                ${t("TNEA விருப்பங்களை #1 முதல் கீழ்நோக்கிப் பரிசீலிக்கும். உண்மையான விருப்பப்படி அச்சமின்றி வரிசைப்படுத்துங்கள்.", "TNEA allocates strictly from Choice #1 downwards; order purely by your genuine preference.")}
              </span>
            </div>
          </div>

          <!-- Compact Process Strip -->
          <div class="process-strip" style="display: flex; flex-wrap: wrap; gap: 0.35rem; padding: 0.35rem 0; font-size: 0.78rem; color: #64748b;">
            <span style="white-space: nowrap; font-weight: 700; color: #1e293b;">${t("செயல்முறை:", "Flow:")}</span>
            <span style="white-space: nowrap;">${t("1. புரிந்துகொள் →", "1. Learn →")}</span>
            <span style="white-space: nowrap;">${t("2. கட்-ஆஃப் உள்ளீடு →", "2. Context →")}</span>
            <span style="white-space: nowrap;">${t("3. ஒப்பிடு &amp; ஆராய் →", "3. Compare →")}</span>
            <span style="white-space: nowrap;">${t("4. பட்டியலில் சேர் →", "4. Shortlist →")}</span>
            <span style="white-space: nowrap;">${t("5. வரிசைப்படுத்து →", "5. Plan Order →")}</span>
            <span style="white-space: nowrap;">${t("6. கலந்தாய்வு", "6. Counselling")}</span>
          </div>
        </div>
      </details>`}
    </header>

    ${activeTab === "ai" && m9Enabled ? "" : navTabsHtml}

    ${
      activeTab === "ai" && m9Enabled
        ? `<section class="m9-guidance-mode" aria-label="${t("AI வழிகாட்டல் உரையாடல்", "AI Guidance conversation")}">${renderMentorPanel({idPrefix: "ai", lang, intent: "GENERAL_GUIDANCE", activePage: "guidance", contextIds: [], shortlistIds: [], year: 2026, round: "ALL", community: "OC", quota: "GENERAL_ACADEMIC", hasHeldOrNoData: false, contextSummaryLabel: t("பொதுவான கேள்வி", "General question")})}<p class="m9-return-link-row"><a class="m9-nav-pill" href="?tab=comparison&amp;lang=${lang}">← ${t("வழக்கமான வழிகாட்டலுக்குத் திரும்பு", "Return to regular guidance")}</a></p></section>`
        : activeTab === "counselling"
        ? renderCounsellingTab(guidance, lang, rawShortlist)
        : activeTab === "shortlist"
        ? renderShortlistTab(shortIds, lang, { round, quota, community })
        : renderComparisonTab(
            copy,
            lang,
            studentCutoff,
            quota,
            community,
            round,
            communitySelected,
            year,
            query,
            typeFilter,
            districtFilter,
            collegeFilter,
            branchFilter,
            allDistricts,
            filteredColleges,
            allBranches,
            onlyAvailable,
            sortOption,
            evaluatedRows,
            shortIds,
            rawShortlist,
            governedOfferings.length,
            {
              currentPage: safePage,
              totalPages,
              pageSize,
              totalItems: evaluatedRows.length,
            },
            hasSearched,
            roundExplicit,
            isEditingSearch
          )
    }
  </main>
  ${renderIndependenceFooter(lang)}
  ${renderSiteBottomNav(
    lang,
    activeTab === "ai" && m9Enabled
      ? "none"
      : activeTab === "shortlist"
      ? "shortlist"
      : activeTab === "counselling"
      ? "guide"
      : activeTab === "comparison" && studentCutoff !== null
      ? "cutoff"
      : "colleges",
    shortIds.length,
    rawShortlist
  )}
</body>
</html>`;
}

function renderComparisonTab(
  copy: ReturnType<typeof getComparisonCopy>,
  lang: SupportedLanguage,
  studentCutoff: number | null,
  quota: QuotaStream,
  community: CommunityCategory,
  round: AllotmentRoundOrAll,
  communitySelected: boolean,
  year: number,
  query: string,
  typeFilter: string,
  districtFilter: string,
  collegeFilter: string,
  branchFilter: string,
  allDistricts: string[],
  filteredColleges: CollegeMeta[],
  allBranches: Array<{ code: string; name: string }>,
  onlyAvailable: boolean,
  sortOption: string,
  rows: Array<{ college: CollegeMeta; offering: GovernedOffering; result: ComparisonResult }>,
  shortIds: string[],
  rawShortlist: string,
  totalOfferingsCount: number,
  pagination: {
    currentPage: number;
    totalPages: number;
    pageSize: number;
    totalItems: number;
  },
  hasSearched: boolean = false,
  roundExplicit: boolean = false,
  isEditingSearch: boolean = false
): string {
  const t = (taStr: string, enStr: string) => (lang === "ta" ? taStr : enStr);
  const totalOfferings = totalOfferingsCount;
  const totalOfferingsFormatted = totalOfferings.toLocaleString("en-US");
  const approvedHistoricalResult = rows
    .map((row) => row.result)
    .find(
      (result) =>
        (result.status === "AVAILABLE" || result.status === "STUDENT_CUTOFF_MISSING") &&
        result.year !== null &&
        result.stage !== null &&
        result.round !== null &&
        result.sourceTitle !== null &&
        result.locator !== null
    );
  const historicalDisclosure = approvedHistoricalResult
    ? copy.formatDisclosure(round)
    : t(
        `தேர்ந்தெடுத்த ஒதுக்கீடு / பிரிவு / சுற்றிற்கு இந்தப் பட்டியலில் அங்கீகரிக்கப்பட்ட ${year} வரலாற்றுத் தரவு கிடைக்கவில்லை. தரவு இல்லாமை கல்லூரி அல்லது படிப்பு இல்லை என்பதைக் குறிக்காது.`,
        `No approved ${year} historical observation is available for the currently displayed offerings under the selected quota, community, and round. Missing historical data does not mean the college or branch is unavailable.`
      );
  const availableCount = rows.filter(
    (r) => r.result.status === "AVAILABLE" || r.result.status === "STUDENT_CUTOFF_MISSING"
  ).length;

  const pageStartIndex = (pagination.currentPage - 1) * pagination.pageSize;
  const pageRows = rows.slice(pageStartIndex, pageStartIndex + pagination.pageSize);

  const renderPaginationBar = () => {
    if (pagination.totalPages <= 1) return "";
    const isPostSession = studentCutoff !== null;
    const prevPage = pagination.currentPage - 1;
    const nextPage = pagination.currentPage + 1;
    const hasPrev = pagination.currentPage > 1;
    const hasNext = pagination.currentPage < pagination.totalPages;

    if (isPostSession) {
      return `
        <div class="pagination-bar screen-only" aria-label="Pagination controls">
          <span class="pagination-info">
            ${t(
              `பக்கம் ${pagination.currentPage} / ${pagination.totalPages} (${rows.length} படிப்புகள்)`,
              `Page ${pagination.currentPage} of ${pagination.totalPages} (${rows.length} total)`
            )}
          </span>
          <form method="POST" action="/m5-guidance" class="pagination-controls" style="margin: 0;">
            <input type="hidden" name="tab" value="comparison">
            <input type="hidden" name="lang" value="${lang}">
            <input type="hidden" name="shortlist" value="${esc(rawShortlist)}">
            <input type="hidden" name="searched" value="1">
            <input type="hidden" name="cutoff" value="${studentCutoff}">
            <input type="hidden" name="quota" value="${quota}">
            <input type="hidden" name="community" value="${community}">
            <input type="hidden" name="round" value="${round}">
            ${roundExplicit ? `<input type="hidden" name="round_explicit" value="1">` : ""}
            <input type="hidden" name="year" value="${year}">
            <input type="hidden" name="community_selected" value="${communitySelected ? "1" : "0"}">
            <input type="hidden" name="q" value="${esc(query)}">
            <input type="hidden" name="type" value="${esc(typeFilter)}">
            <input type="hidden" name="district" value="${esc(districtFilter)}">
            <input type="hidden" name="college" value="${esc(collegeFilter)}">
            <input type="hidden" name="branch" value="${esc(branchFilter)}">
            <input type="hidden" name="sort" value="${esc(sortOption)}">
            ${onlyAvailable ? `<input type="hidden" name="only_available" value="1">` : ""}
            <button type="submit" name="page" value="${prevPage}" aria-label="${t("முந்தைய பக்கம்", "Previous page")}" class="pagination-btn ${hasPrev ? "" : "disabled"}" ${hasPrev ? "" : "disabled"}>
              ← ${t("முந்தைய", "Prev")}
            </button>
            <span style="font-weight: 700; color: #1e293b; padding: 0 0.25rem;">${pagination.currentPage}</span>
            <button type="submit" name="page" value="${nextPage}" aria-label="${t("அடுத்த பக்கம்", "Next page")}" class="pagination-btn ${hasNext ? "" : "disabled"}" ${hasNext ? "" : "disabled"}>
              ${t("அடுத்த", "Next")} →
            </button>
          </form>
        </div>
      `;
    } else {
      const makePageUrl = (p: number) => {
        const u = new URLSearchParams();
        u.set("tab", "comparison");
        u.set("lang", lang);
        u.set("searched", "1");
        u.set("page", String(p));
        if (query) u.set("q", query);
        if (typeFilter !== "all") u.set("type", typeFilter);
        if (districtFilter) u.set("district", districtFilter);
        if (collegeFilter && collegeFilter !== "all") u.set("college", collegeFilter);
        if (branchFilter) u.set("branch", branchFilter);
        if (sortOption !== "cutoff_desc") u.set("sort", sortOption);
        if (onlyAvailable) u.set("only_available", "1");
        if (rawShortlist) u.set("shortlist", rawShortlist);
        return `?${u.toString()}`;
      };

      return `
        <div class="pagination-bar screen-only" aria-label="Pagination controls">
          <span class="pagination-info">
            ${t(
              `பக்கம் ${pagination.currentPage} / ${pagination.totalPages} (${rows.length} படிப்புகள்)`,
              `Page ${pagination.currentPage} of ${pagination.totalPages} (${rows.length} total)`
            )}
          </span>
          <div class="pagination-controls">
            ${
              hasPrev
                ? `<a href="${esc(makePageUrl(prevPage))}" aria-label="${t("முந்தைய பக்கம்", "Previous page")}" class="pagination-btn">← ${t("முந்தைய", "Prev")}</a>`
                : `<span class="pagination-btn disabled" aria-disabled="true">← ${t("முந்தைய", "Prev")}</span>`
            }
            <span style="font-weight: 700; color: #1e293b; padding: 0 0.25rem;">${pagination.currentPage}</span>
            ${
              hasNext
                ? `<a href="${esc(makePageUrl(nextPage))}" aria-label="${t("அடுத்த பக்கம்", "Next page")}" class="pagination-btn">${t("அடுத்த", "Next")} →</a>`
                : `<span class="pagination-btn disabled" aria-disabled="true">${t("அடுத்த", "Next")} →</span>`
            }
          </div>
          ${renderRoundGuidanceCallout()}
        </div>
      `;
    }
  };

  const renderRoundGuidanceCallout = () => {
    if (studentCutoff === null) return "";
    if (studentCutoff < 179.0 && round === "ROUND_1") {
      return `
        <div class="round-guidance-callout screen-only" style="margin: 0.75rem 0 1rem; padding: 0.85rem 1.15rem; background: #eff6ff; border: 1.5px solid #93c5fd; border-left: 4px solid #2563eb; border-radius: 8px; font-size: 0.88rem; color: #1e3a8a; line-height: 1.55;">
          <strong style="color: #1e40af; display: block; margin-bottom: 0.25rem;">
            ℹ️ ${t("வரலாற்றுத் தரவு விவரம் — கலந்தாய்வுச் சுற்று 1:", "Historical Evidence Coverage Notice — Round 1:")}
          </strong>
          ${t(
            `உங்கள் கட்-ஆஃப் மதிப்பெண் <strong>${studentCutoff}</strong>. TNEA கலந்தாய்வில் சுற்று 1 வரலாற்றுத் தரவுகள் பெரும்பாலும் 179.00 முதல் 200.00 வரையிலான மதிப்பெண்களைக் கொண்ட மாணவர்களின் சேர்க்கையை மட்டுமே பிரதிபலிக்கின்றன. எனவே 179-க்குக் குறைவான மதிப்பெண்களுக்கு சுற்று 1-ல் குறைவான ஒப்பீட்டுத் தரவுகளே காணப்படலாம். இது வாய்ப்பு இல்லை என்பதைக் குறிக்காது. உங்கள் மதிப்பெண்ணுக்குரிய பிற சுற்றுகளின் உண்மையான வரலாற்றுத் தரவுகளைப் பார்க்க மேலே அல்லது கீழே உள்ள கலந்தாய்வுச் சுற்றுகளில் <strong>சுற்று 2 (~178.99–145)</strong> அல்லது <strong>சுற்று 3 (~144.99–77.50)</strong> என்பதைத் தேர்வு செய்து ஒப்பிடலாம். பிற சுற்றுகளைத் தேர்வு செய்வது வரலாற்றை அறிந்துகொள்வதற்கு மட்டுமே; இது சேர்க்கை உத்தரவாதம் அல்ல.`,
            `You entered an academic cutoff of <strong>${studentCutoff}</strong>. In TNEA single-window counselling, Round 1 historical publications primarily reflect candidate allotments in the ~179.00–200.00 score band. For cutoffs below 179, Round 1 contains fewer comparable historical observations. This does not mean options are unavailable; you can select <strong>Round 2 (~178.99–145.00)</strong> or <strong>Round 3 (~144.99–77.50)</strong> in the Counselling Round filter to inspect historical allotments from those rounds. Inspecting another round is for educational exploration only and does not predict, imply, or guarantee admission.`
          )}
        </div>
      `;
    }
    if (studentCutoff < 145.0 && round === "ROUND_2") {
      return `
        <div class="round-guidance-callout screen-only" style="margin: 0.75rem 0 1rem; padding: 0.85rem 1.15rem; background: #eff6ff; border: 1.5px solid #93c5fd; border-left: 4px solid #2563eb; border-radius: 8px; font-size: 0.88rem; color: #1e3a8a; line-height: 1.55;">
          <strong style="color: #1e40af; display: block; margin-bottom: 0.25rem;">
            ℹ️ ${t("வரலாற்றுத் தரவு விவரம் — கலந்தாய்வுச் சுற்று 2:", "Historical Evidence Coverage Notice — Round 2:")}
          </strong>
          ${t(
            `உங்கள் கட்-ஆஃப் மதிப்பெண் <strong>${studentCutoff}</strong>. TNEA கலந்தாய்வில் சுற்று 2 வரலாற்றுத் தரவுகள் 145.00 முதல் ~178.99 வரையிலான மதிப்பெண்களைக் கொண்ட மாணவர்களின் சேர்க்கையை மட்டுமே குறிக்கின்றன. 145-க்குக் குறைவான மதிப்பெண்களுக்கு <strong>சுற்று 3 (~144.99–77.50)</strong> என்பதைத் தேர்வு செய்து அந்தச் சுற்றுக்கான உண்மையான வரலாற்றுத் தரவுகளை ஒப்பிடலாம்.`,
            `You entered an academic cutoff of <strong>${studentCutoff}</strong>. In TNEA counselling, Round 2 historical publications reflect allotments in the ~145.00–178.99 score band. For cutoffs below 145, you can select <strong>Round 3 (~144.99–77.50)</strong> in the Counselling Round filter to inspect round-appropriate historical allotments.`
          )}
        </div>
      `;
    }
    return "";
  };

  const renderActiveContextStrip = () => `
      <div class="active-context-strip" role="status" style="margin: 0 0 1rem; padding: 0.8rem 1rem; background: #edf2f7; border-left: 4px solid #2b6cb0; border-radius: 4px; font-size: 0.9rem; color: #1a202c; line-height: 1.5;">
        <!-- Context Chips (Requirement 9) -->
        <div class="context-chips-bar screen-only" aria-label="Active Context Chips" style="margin: 0 0 0.5rem;">
          <span class="context-chips-label">${t("தேர்ந்தெடுத்த விவரங்கள்:", "Active Chips:")}</span>
          ${studentCutoff !== null ? `<span class="context-chip">🎯 ${t("கட்-ஆஃப்:", "Cutoff:")} <strong>${studentCutoff.toFixed(2)}</strong></span>` : ""}
          <span class="context-chip">📋 ${esc(copy.quotaName(quota))}</span>
          <span class="context-chip">🏷️ ${esc(copy.communityName(community))}</span>
          <span class="context-chip">🔄 ${esc(copy.roundName(round))}</span>
          <span class="context-chip">📅 ${year}</span>
          ${query ? `<span class="context-chip">🔍 "${esc(query)}"</span>` : ""}
          ${districtFilter ? `<span class="context-chip">📍 ${esc(districtFilter)}</span>` : ""}
          ${typeFilter !== "all" ? `<span class="context-chip">🏛️ ${esc(typeFilter)}</span>` : ""}
        </div>
        <div>
          <strong>${t("தற்போது தேர்ந்தெடுத்துள்ள விவரம்:", "Current Comparison Context:")}</strong>
          ${year} · ${esc(copy.quotaName(quota))} · <strong>${esc(copy.communityName(community))}</strong> · ${esc(copy.roundName(round))}
          ${districtFilter ? ` · ${t("மாவட்டம்:", "District:")} <strong>${esc(districtFilter)}</strong>` : ""}
          ${branchFilter ? ` · ${t("பாடப்பிரிவு:", "Branch:")} <strong>${esc(branchFilter)}</strong>` : ""}
          ${query ? ` · ${t("தேடல்:", "Search:")} <strong>${esc(query)}</strong>` : ""}
          ${onlyAvailable ? ` · <strong>${t("கட்-ஆஃப் உள்ளவை மட்டும்", "Only available")}</strong>` : ""}
          (${
            rows.length === totalOfferings
              ? t(
                  `மொத்தமுள்ள ${totalOfferingsFormatted} படிப்புகளில், ${esc(copy.roundName(round))}-ல் ${availableCount} படிப்புகளில் இடங்கள் ஒதுக்கப்பட்டுள்ளன`,
                  `${availableCount} of ${totalOfferingsFormatted} total offerings were allotted in ${esc(copy.roundName(round))}`
                )
              : t(
                  `காட்டப்படும் ${rows.length} படிப்புகளில், ${esc(copy.roundName(round))}-ல் ${availableCount} படிப்புகளில் இடங்கள் ஒதுக்கப்பட்டுள்ளன`,
                  `${availableCount} of ${rows.length} shown offerings were allotted in ${esc(copy.roundName(round))}`
                )
          })
        </div>
        ${
          quota === "GOVT_SCHOOL_7_5"
            ? `<p class="quota-75-context-reminder" role="note" style="margin: 0.4rem 0 0; padding: 0.45rem 0.65rem; background: #fffbeb; border-left: 3px solid #d97706; border-radius: 4px; font-size: 0.83rem; color: #78350f;">${t(
                `<strong>7.5% தகுதி நினைவூட்டல்:</strong> இந்த ஒப்பீடு தகவல் அறிய மட்டுமே; இது 7.5% இடஒதுக்கீட்டுத் தகுதியை உறுதிப்படுத்தாது. அதிகாரப்பூர்வ TNEA ஆவணச் சரிபார்ப்பின்படியே தகுதி முடிவாகும் (<a href="/counselling?lang=ta" style="color: #92400e; font-weight: 700; text-decoration: underline;">7.5% விதிகளைப் பார்க்க</a>).`,
                `<strong>7.5% Eligibility Reminder:</strong> This comparison view is for exploration only and does not establish 7.5% quota eligibility. Eligibility must be verified through official Std 6–12 government-school certificates and TNEA verification (<a href="/counselling?lang=en" style="color: #92400e; font-weight: 700; text-decoration: underline;">view 7.5% rules</a>).`
              )}</p>`
            : ""
        }
        ${
          year === 2024
            ? `<p style="margin: 0.35rem 0 0; font-size: 0.83rem; color: #4a5568;">${t(
                "<strong>2024 தரவு வரம்பு:</strong> 300 கல்லூரிகள் கொண்ட பட்டியலில் 296 கல்லூரிகளின் 2,420 படிப்புகளுக்கு 2024-ஆம் ஆண்டின் அதிகாரப்பூர்வ தற்காலிக ஒதுக்கீட்டுத் தரவு உள்ளது (4 கல்லூரிகள் உட்பட மீதமுள்ள 208 படிப்புகளுக்கு 'ஒப்பீட்டிற்குத் தரவு இல்லை' எனக் காட்டப்படும்). 2026-ஆம் ஆண்டின் தரவைப் பார்க்க மேலே உள்ள 'கலந்தாய்வு ஆண்டு' தேர்வில் <strong>2026</strong>-ஐத் தேர்ந்தெடுக்கவும்.",
                "<strong>2024 Evidence Coverage:</strong> Across the 300-college catalogue (2,628 offerings), approved 2024 provisional allotment observations cover 296 colleges (2,420 offerings); the remaining 208 offerings (including 4 colleges with no 2024 provisional allotment records) appear as 'Not available for comparison'. Select <strong>2026</strong> in 'Counselling Year' above to inspect 2026 data."
              )}</p>`
            : year === 2025
            ? `<p style="margin: 0.35rem 0 0; font-size: 0.83rem; color: #4a5568;">${t(
                "<strong>2025 தரவு வரம்பு:</strong> 300 கல்லூரிகள் கொண்ட பட்டியலில் 298 கல்லூரிகளின் 2,526 படிப்புகளுக்கு 2025-ஆம் ஆண்டின் அதிகாரப்பூர்வ தற்காலிக ஒதுக்கீட்டுத் தரவு உள்ளது (2 கல்லூரிகள் உட்பட மீதமுள்ள 102 படிப்புகளுக்கு 'ஒப்பீட்டிற்குத் தரவு இல்லை' எனக் காட்டப்படும்). 2026-ஆம் ஆண்டின் தரவைப் பார்க்க மேலே உள்ள 'கலந்தாய்வு ஆண்டு' தேர்வில் <strong>2026</strong>-ஐத் தேர்ந்தெடுக்கவும்.",
                "<strong>2025 Evidence Coverage:</strong> Across the 300-college catalogue (2,628 offerings), approved 2025 provisional allotment observations cover 298 colleges (2,526 offerings); the remaining 102 offerings (including 2 colleges with no 2025 provisional allotment records) appear as 'Not available for comparison'. Select <strong>2026</strong> in 'Counselling Year' above to inspect 2026 data."
              )}</p>`
            : `<p style="margin: 0.35rem 0 0; font-size: 0.83rem; color: #4a5568;">${t(
                "<strong>2026 தரவு வரம்பு:</strong> 300 கல்லூரிகளில் உள்ள 2,628 படிப்புகளில், 2,627 படிப்புகளுக்கு 2026-ஆம் ஆண்டின் தற்காலிக ஒதுக்கீட்டுத் தரவு உள்ளது (1 படிப்பு: 1217~CB-க்கு 2026 தரவு இல்லை).",
                "<strong>2026 Evidence Coverage:</strong> Across the 300 approved colleges (2,628 offerings), 2026 provisional allotment observations are available for 2,627 offerings (1 offering, 1217~CB, has no 2026 observation and appears as 'Not available for comparison')."
              )}</p>`
        }
        <p style="margin: 0.35rem 0 0; font-size: 0.83rem; color: #4a5568;">
          <strong>${t("அதிகாரப்பூர்வ வெளிப்படைத்தன்மை அறிவிப்பு:", "Official Truth-in-Guidance Disclosure:")}</strong> ${esc(historicalDisclosure)}
        </p>
        <div class="student-safety-rule-banner" style="background: #f0fdf4; border: 1.5px solid #86efac; border-left: 4px solid #16a34a; border-radius: 8px; padding: 0.6rem 0.85rem; margin: 0.65rem 0 0.35rem; font-size: 0.86rem; color: #14532d; line-height: 1.45;">
          <strong style="display: flex; align-items: center; gap: 0.35rem; color: #166534; font-size: 0.88rem; margin-bottom: 0.15rem;">
            🛡️ ${t("மாணவர்களுக்கான வழிகாட்டுதல் (Choice List Guidance)", "Student Choice Guidance")}
          </strong>
          <span>${t(
            "உங்கள் விருப்பங்களை பரவலாக ஆராய்ந்து பட்டியலிடுங்கள். கடந்த ஆண்டு பதிவுகளை ஒரு வழிகாட்டியாக மட்டுமே கருதி, உங்கள் உண்மையான விருப்ப வரிசையின் அடிப்படையில் விருப்பப் பட்டியலை உருவாக்குங்கள்.",
            "Explore genuine preferences across a broad set of college/branch options and use historical observations only as one reference while preparing your own choice list."
          )}</span>
        </div>
        <div class="college-code-alert-banner" style="background: #fff7ed; border: 1.5px solid #fdba74; border-left: 4px solid #ea580c; border-radius: 8px; padding: 0.6rem 0.85rem; margin: 0.35rem 0 0.2rem; font-size: 0.85rem; color: #7c2d12; line-height: 1.45;">
          <strong style="display: flex; align-items: center; gap: 0.35rem; color: #9a3412; font-size: 0.87rem; margin-bottom: 0.15rem;">
            ⚠️ ${t("கல்லூரிக் குறியீடு எச்சரிக்கை: ஒரே பெயர் கொண்ட கல்லூரிகள்", "College Code Alert: Watch out for similar college names")}
          </strong>
          <span>${t(
            "தமிழ்நாட்டில் பல கல்லூரிகள் ஒரே பெயரிலோ அல்லது ஒரே குடும்பப் பெயரிலோ (Loyola, Venkateswara, Meenakshi, St. Joseph போன்றவை) வெவ்வேறு இடங்களில் இயங்குகின்றன. TNEA ஆன்லைன் விருப்பத் தேர்வு நிரப்புதலில் கல்லூரியின் <strong>4-இலக்க அதிகாரப்பூர்வக் குறியீட்டை (College Code)</strong> கட்டாயம் சரிபார்த்துத் தேர்வு செய்யவும்.",
            "Colleges with identical or similar family names (Loyola, Venkateswara, Meenakshi, St. Joseph, etc.) operate in different locations. Always verify the <strong>4-digit official TNEA College Code</strong> when filling choices on the official portal."
          )}</span>
        </div>
      </div>
  `;

  const renderSearchForm = () => `
      <!-- Form method is POST to prevent sensitive student marks from appearing in GET query strings or browser history -->
      <form method="POST" action="/m5-guidance" class="form-grid compact-search-card" role="search" aria-label="Cutoff comparison form">
        <input type="hidden" name="tab" value="comparison">
        <input type="hidden" name="lang" value="${lang}">
        <input type="hidden" name="shortlist" value="${esc(rawShortlist)}">
        <input type="hidden" name="community_selected" value="1">
        <input type="hidden" name="searched" value="1">

        <div class="compact-search-grid">
          <div class="form-group">
            <label for="cutoff-input">${esc(copy.studentCutoffLabel)} (0–200) <span style="color: #dc2626;" aria-hidden="true">*</span></label>
            <input id="cutoff-input" type="number" step="0.25" min="0" max="200" name="cutoff" required aria-required="true" inputmode="decimal" aria-label="${esc(copy.studentCutoffLabel)} (0–200)" value="${studentCutoff !== null ? studentCutoff : ""}" placeholder="${t("எ.கா: 185.5", "e.g. 185.5")}">
          </div>

          <div class="form-group">
            <label for="district-select">${t("மாவட்டம்", "District")}</label>
            <select id="district-select" name="district" aria-label="${t("மாவட்டம்", "District")}">
              <option value="" ${!districtFilter ? "selected" : ""}>${t("அனைத்து மாவட்டங்கள்", "All Districts")}</option>
              ${allDistricts
                .map(
                  (d) =>
                    `<option value="${esc(d)}" ${normalizeCanonicalDistrictKey(districtFilter) === normalizeCanonicalDistrictKey(d) ? "selected" : ""}>${esc(d)}</option>`
                )
                .join("")}
            </select>
          </div>

          <div class="form-group" style="grid-column: 1 / -1;">
            <span class="field-label-span">${esc(copy.communityLabel)}</span>
            <div class="comm-pills-group" role="radiogroup" aria-label="${esc(copy.communityLabel)}">
              ${(["OC", "BC", "BCM", "MBC", "SC", "SCA", "ST"] as CommunityCategory[])
                .map(
                  (cat) =>
                    `<label class="comm-pill-label"><input type="radio" name="community" value="${cat}" ${community === cat ? "checked" : ""}><span>${cat}</span></label>`
                )
                .join("")}
            </div>
          </div>

          <div class="form-group" style="grid-column: 1 / -1;">
            <label for="branch-select">${t("துறை (Department)", "Department")}</label>
            <select id="branch-select" name="branch" aria-label="${t("துறை (Department / Branch)", "Branch / Department")}">
              <option value="" ${!branchFilter ? "selected" : ""}>${t("அனைத்துத் துறைகள்", "All Programmes")}</option>
              ${allBranches
                .map(
                  (b) =>
                    `<option value="${esc(b.code)}" ${branchFilter === b.code ? "selected" : ""}>${esc(formatBranchDropdownLabel(b.name))} (${esc(b.code)})</option>`
                )
                .join("")}
            </select>
          </div>

          <details class="m5-extra-options" ${quota === "GOVT_SCHOOL_7_5" || roundExplicit ? "open" : ""} style="grid-column: 1 / -1; margin-top: 0.15rem; padding: 0.45rem 0.7rem; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
            <summary style="cursor: pointer; font-size: 0.85rem; font-weight: 650; color: #0f766e; min-height: 36px; display: inline-flex; align-items: center;">
              ⚙️ ${t("மேலும் தேர்வுகள் (ஒதுக்கீடு, சுற்று, ஆண்டு)", "More options (Quota, Round, Year)")}
            </summary>
            <div class="compact-search-grid" style="margin-top: 0.55rem;">
              <div class="form-group">
                <label for="quota-select">${esc(copy.quotaLabel)}</label>
                <select id="quota-select" name="quota" aria-label="${esc(copy.quotaLabel)}" onchange="var w=document.getElementById('quota-75-warning');if(w)w.hidden=(this.value!=='GOVT_SCHOOL_7_5');var re=document.getElementById('round-explicit-input');var rs=document.getElementById('round-select');if(rs&&(!re||re.value!=='1')){rs.value=(this.value==='GOVT_SCHOOL_7_5'?'ALL':'ROUND_1');}">
                  <option value="GENERAL_ACADEMIC" ${quota === "GENERAL_ACADEMIC" ? "selected" : ""}>${t("பொது (General)", "General Academic")}</option>
                  <option value="GOVT_SCHOOL_7_5" ${quota === "GOVT_SCHOOL_7_5" ? "selected" : ""}>${t("7.5% அரசுப் பள்ளி", "7.5% Govt School")}</option>
                </select>
              </div>

              <div class="form-group">
                <label for="round-select">${esc(copy.roundLabel)}</label>
                <input type="hidden" name="round_explicit" id="round-explicit-input" value="${roundExplicit ? "1" : "0"}">
                <select id="round-select" name="round" aria-label="${esc(copy.roundLabel)}" onchange="var el=document.getElementById('round-explicit-input'); if(el) el.value='1';">
                  <option value="ROUND_1" ${round === "ROUND_1" ? "selected" : ""}>${esc(copy.roundName("ROUND_1"))} (${t("இயல்புநிலை", "Default")})</option>
                  <option value="ROUND_2" ${round === "ROUND_2" ? "selected" : ""}>${esc(copy.roundName("ROUND_2"))}</option>
                  <option value="ROUND_3" ${round === "ROUND_3" ? "selected" : ""}>${esc(copy.roundName("ROUND_3"))}</option>
                  <option value="ALL" ${round === "ALL" ? "selected" : ""}>${esc(copy.roundName("ALL"))}</option>
                </select>
              </div>

              <div class="form-group">
                <label for="year-select">${t("ஆண்டு", "Year")}</label>
                <select id="year-select" name="year" aria-label="${t("கலந்தாய்வு ஆண்டு", "Counselling Year")}">
                  ${HISTORICAL_OBSERVATIONS.getAvailableYears()
                    .map((yr) => `<option value="${yr}" ${year === yr ? "selected" : ""}>${yr}</option>`)
                    .join("")}
                </select>
              </div>

              <div id="quota-75-warning" class="quota-75-warning" role="note" ${quota === "GOVT_SCHOOL_7_5" ? "" : "hidden"} style="grid-column: 1 / -1; padding: 0.5rem 0.7rem; background: #fffbeb; border: 1px solid #f59e0b; border-left: 3px solid #d97706; border-radius: 6px; font-size: 0.8rem; color: #78350f; line-height: 1.4;">
                ${t(
                  `<strong>7.5% ஒதுக்கீடு:</strong> ஒப்பீட்டிற்கு மட்டுமே; 6–12 அரசுப் பள்ளிச் சான்றிதழ் சரிபார்ப்பே தகுதியைத் தீர்மானிக்கும்.`,
                  `<strong>7.5% Quota:</strong> For comparison only; Std 6–12 Govt school verification determines eligibility.`
                )}
              </div>
            </div>
          </details>
        </div>

        <div class="compact-search-actions">
          <a class="btn-action" aria-label="${t("வடிகட்டிகளை மீட்டமை", "Reset filters")}" href="?tab=comparison&amp;lang=${lang}${rawShortlist ? `&amp;shortlist=${esc(rawShortlist)}` : ""}" style="color: #475569; background: #f1f5f9; border: 1px solid #cbd5e1; white-space: nowrap;">
            ${t("மீட்டமை", "Reset")}
          </a>
          <button type="submit" class="btn-action btn-primary" aria-label="${t("தேடு மற்றும் ஒப்பிடு", "Search and Compare")}">
            🔍 ${t("தேடு &amp; ஒப்பிடு", "Search &amp; Compare")}
          </button>
        </div>
      </form>
  `;

  // ========================================================
  // Progressive Disclosure: Level 1 Primary Surface & Chips
  // ========================================================
  const activeFilterChips: Array<{ label: string; field: string; clearValue: string }> = [];
  if (query) {
    activeFilterChips.push({ label: `🔍 "${query}"`, field: "q", clearValue: "" });
  }
  if (branchFilter) {
    activeFilterChips.push({ label: `📚 ${branchFilter}`, field: "branch", clearValue: "" });
  }
  if (districtFilter) {
    activeFilterChips.push({ label: `📍 ${districtFilter}`, field: "district", clearValue: "" });
  }
  if (typeFilter && typeFilter !== "all") {
    const doteName =
      typeFilter === "GOVERNMENT" ? t("அரசு", "Govt")
      : typeFilter === "AIDED" ? t("அரசு உதவி", "Aided")
      : typeFilter === "ANNA_UNIV_DEPT" ? t("அண்ணா பல்கலை.", "Anna Univ Dept")
      : typeFilter === "ANNAMALAI" ? t("அண்ணாமலை", "Annamalai")
      : typeFilter === "CONSTITUENT" ? t("உறுப்புக் கல்லூரி", "Constituent")
      : t("சுயநிதி தன்னாட்சி", "Autonomous");
    activeFilterChips.push({ label: `🏛️ ${doteName}`, field: "type", clearValue: "all" });
  }
  if (collegeFilter && collegeFilter !== "all") {
    const colMeta = COHORT_300_METADATA[collegeFilter];
    const colName = colMeta ? colMeta.code : collegeFilter;
    activeFilterChips.push({ label: `🏫 [${colName}]`, field: "college", clearValue: "all" });
  }
  if (roundExplicit && round !== "ALL") {
    activeFilterChips.push({ label: `🔄 ${copy.roundName(round)}`, field: "round", clearValue: "ALL" });
  }
  if (quota === "GOVT_SCHOOL_7_5") {
    activeFilterChips.push({ label: `🏫 7.5% அரசுப் பள்ளி`, field: "quota", clearValue: "GENERAL_ACADEMIC" });
  }

  const activeFiltersCount = activeFilterChips.length;

  const quickBranches = [
    { code: "CS", label: "CSE" },
    { code: "IT", label: "IT" },
    { code: "EC", label: "ECE" },
    { code: "EE", label: "EEE" },
    { code: "ME", label: "Mech" },
    { code: "CE", label: "Civil" },
  ];

  const quickBranchShortcutsHtml = quickBranches
    .map((b) => {
      const isActive = branchFilter === b.code;
      const targetBranch = isActive ? "" : b.code;
      return `
        <form method="POST" action="/m5-guidance" style="display: inline; margin: 0;">
          <input type="hidden" name="tab" value="comparison">
          <input type="hidden" name="lang" value="${lang}">
          <input type="hidden" name="shortlist" value="${esc(rawShortlist)}">
          <input type="hidden" name="community_selected" value="${communitySelected ? "1" : "0"}">
          <input type="hidden" name="searched" value="1">
          <input type="hidden" name="q" value="${esc(query)}">
          <input type="hidden" name="type" value="${esc(typeFilter)}">
          <input type="hidden" name="district" value="${esc(districtFilter)}">
          <input type="hidden" name="branch" value="${esc(targetBranch)}">
          <input type="hidden" name="college" value="${esc(collegeFilter)}">
          <input type="hidden" name="round" value="${round}">
          <input type="hidden" name="round_explicit" value="${roundExplicit ? "1" : "0"}">
          <input type="hidden" name="quota" value="${quota}">
          ${studentCutoff !== null ? `<input type="hidden" name="cutoff" value="${studentCutoff}">` : ""}
          ${communitySelected ? `<input type="hidden" name="community" value="${community}">` : ""}
          <button type="submit" class="branch-pill ${isActive ? "active" : ""}" aria-label="${b.label} ${t("பாடப்பிரிவு வடிகட்டியை மாற்று", "Toggle branch filter")}">
            ${b.label}
          </button>
        </form>
      `;
    })
    .join("");

  const activeChipsHtml = activeFilterChips
    .map((chip) => {
      return `
        <form method="POST" action="/m5-guidance" style="display: inline; margin: 0;">
          <input type="hidden" name="tab" value="comparison">
          <input type="hidden" name="lang" value="${lang}">
          <input type="hidden" name="shortlist" value="${esc(rawShortlist)}">
          <input type="hidden" name="community_selected" value="${communitySelected ? "1" : "0"}">
          <input type="hidden" name="searched" value="1">
          <input type="hidden" name="q" value="${chip.field === "q" ? chip.clearValue : esc(query)}">
          <input type="hidden" name="type" value="${chip.field === "type" ? chip.clearValue : esc(typeFilter)}">
          <input type="hidden" name="district" value="${chip.field === "district" ? chip.clearValue : esc(districtFilter)}">
          <input type="hidden" name="branch" value="${chip.field === "branch" ? chip.clearValue : esc(branchFilter)}">
          <input type="hidden" name="college" value="${chip.field === "college" ? chip.clearValue : esc(collegeFilter)}">
          <input type="hidden" name="round" value="${chip.field === "round" ? chip.clearValue : round}">
          <input type="hidden" name="round_explicit" value="${chip.field === "round" ? "0" : (roundExplicit ? "1" : "0")}">
          <input type="hidden" name="quota" value="${chip.field === "quota" ? chip.clearValue : quota}">
          ${studentCutoff !== null ? `<input type="hidden" name="cutoff" value="${studentCutoff}">` : ""}
          ${communitySelected ? `<input type="hidden" name="community" value="${community}">` : ""}
          <button type="submit" class="active-chip" title="${t("இந்த வடிகட்டியை நீக்கு", "Remove filter")}">
            ${chip.label} <span class="chip-remove" aria-hidden="true">✕</span>
          </button>
        </form>
      `;
    })
    .join("");

  const renderPrimarySurface = () => `
    <section class="m5-primary-surface screen-only" aria-label="${t("விரைவுத் தேடல் &amp; வடிகட்டிகள்", "Quick Search &amp; Filters")}">
      <div class="m5-surface-header">
        <h2 class="m5-surface-title">${t("உங்கள் விருப்பங்களைத் தேடுங்கள்", "Search your choices")}</h2>
        <span class="m5-results-badge" role="status">
          ${t(`${rows.length} விருப்பங்கள் கிடைக்கின்றன`, `${rows.length} choices available`)}
        </span>
      </div>

      <form method="POST" action="/m5-guidance" class="m5-search-bar-form">
        <input type="hidden" name="tab" value="comparison">
        <input type="hidden" name="lang" value="${lang}">
        <input type="hidden" name="shortlist" value="${esc(rawShortlist)}">
        <input type="hidden" name="community_selected" value="${communitySelected ? "1" : "0"}">
        <input type="hidden" name="searched" value="1">
        <input type="hidden" name="type" value="${esc(typeFilter)}">
        <input type="hidden" name="district" value="${esc(districtFilter)}">
        <input type="hidden" name="branch" value="${esc(branchFilter)}">
        <input type="hidden" name="college" value="${esc(collegeFilter)}">
        <input type="hidden" id="m5-surf-round" name="round" value="${round}">
        <input type="hidden" id="m5-surf-round-explicit" name="round_explicit" value="${roundExplicit ? "1" : "0"}">

        <div class="m5-search-input-wrap">
          <input
            type="search"
            name="q"
            class="m5-search-input"
            value="${esc(query)}"
            placeholder="${t("கல்லூரி பெயர், குறியீடு (CEG, PSG, 2006) அல்லது துறை (CSE, ECE)...", "College name, code (CEG, PSG, 2006) or branch (CSE, ECE)...")}"
            aria-label="${t("கல்லூரி அல்லது துறை தேடல்", "Search college or branch")}"
          />
          <button type="submit" class="m5-search-btn">
            🔍 ${t("தேடு", "Search")}
          </button>
        </div>

        <div class="m5-context-bar">
          <div class="m5-context-field m5-cutoff-field">
            <label for="m5-surf-cutoff">${t("கட்-ஆஃப்:", "Cutoff:")}</label>
            <input
              type="text"
              id="m5-surf-cutoff"
              name="cutoff"
              inputmode="decimal"
              value="${studentCutoff !== null ? studentCutoff.toFixed(2) : ""}"
              placeholder="185.50"
              style="width: 80px;"
            />
          </div>

          <div class="m5-context-field">
            <label for="m5-surf-community">${t("பிரிவு:", "Community:")}</label>
            <select id="m5-surf-community" name="community" onchange="var el=document.getElementById('m5-surf-comm-sel'); if(el) el.value='1';">
              <option value="OC" ${community === "OC" ? "selected" : ""}>OC</option>
              <option value="BC" ${community === "BC" ? "selected" : ""}>BC</option>
              <option value="BCM" ${community === "BCM" ? "selected" : ""}>BCM</option>
              <option value="MBC" ${community === "MBC" ? "selected" : ""}>MBC</option>
              <option value="SC" ${community === "SC" ? "selected" : ""}>SC</option>
              <option value="SCA" ${community === "SCA" ? "selected" : ""}>SCA</option>
              <option value="ST" ${community === "ST" ? "selected" : ""}>ST</option>
            </select>
            <input type="hidden" id="m5-surf-comm-sel" name="community_selected" value="${communitySelected ? "1" : "0"}">
          </div>

          <div class="m5-context-field">
            <label for="m5-surf-quota">${t("ஒதுக்கீடு:", "Quota:")}</label>
            <select id="m5-surf-quota" name="quota" onchange="var re=document.getElementById('m5-surf-round-explicit');var r=document.getElementById('m5-surf-round');if(r&&(!re||re.value!=='1')){r.value=(this.value==='GOVT_SCHOOL_7_5'?'ALL':'ROUND_1');}">
              <option value="GENERAL_ACADEMIC" ${quota === "GENERAL_ACADEMIC" ? "selected" : ""}>${t("பொது", "General")}</option>
              <option value="GOVT_SCHOOL_7_5" ${quota === "GOVT_SCHOOL_7_5" ? "selected" : ""}>${t("7.5% அரசுப் பள்ளி", "7.5% Govt School")}</option>
            </select>
          </div>

          <button
            type="button"
            class="m5-filter-trigger-btn"
            onclick="var d=document.getElementById('m5-filter-dialog'); if(d) d.showModal();"
            aria-haspopup="dialog"
          >
            ⚙️ ${t("வடிகட்டிகள்", "Filters")}${activeFiltersCount > 0 ? ` <span class="filter-count-badge">${activeFiltersCount}</span>` : ""}
          </button>
        </div>
      </form>

      <div class="branch-shortcuts-row">
        <span class="branch-shortcuts-label">${t("முக்கியத் துறைகள்:", "Key branches:")}</span>
        ${quickBranchShortcutsHtml}
        <button
          type="button"
          class="branch-pill more"
          onclick="var d=document.getElementById('m5-filter-dialog'); if(d) d.showModal();"
        >
          ${t("மேலும்...", "More...")}
        </button>
      </div>

      <p class="screen-only" style="margin: 0.25rem 0 0.75rem; font-size: 0.84rem; color: #4a5568;">
        ${t(
          "உங்களுக்குப் பிடித்த கல்லூரி மற்றும் துறையின் அருகே உள்ள '+ தேர்வு' என்பதை அழுத்தி உங்கள் விருப்பப் பட்டியலில் சேர்த்துக்கொள்ளலாம் (இது தளத்தின் பரிந்துரை அல்ல; 'என் விருப்பப் பட்டியல்' பகுதியில் நீங்களே வரிசையை மாற்றிக்கொள்ளலாம்).",
          "Click '+ Add' to save an offering to your personal shortlist (not a system recommendation; you manually set preference order in 'My Shortlist')."
        )}
      </p>

      ${
        activeFilterChips.length > 0
          ? `
      <div class="active-chips-bar" aria-label="${t("செயலில் உள்ள வடிகட்டிகள்", "Active filter chips")}">
        ${activeChipsHtml}
        <form method="POST" action="/m5-guidance" style="display: inline; margin: 0;">
          <input type="hidden" name="tab" value="comparison">
          <input type="hidden" name="lang" value="${lang}">
          <input type="hidden" name="shortlist" value="${esc(rawShortlist)}">
          <input type="hidden" name="searched" value="1">
          <input type="hidden" name="round" value="ALL">
          <input type="hidden" name="round_explicit" value="0">
          <input type="hidden" name="community_selected" value="${communitySelected ? "1" : "0"}">
          ${studentCutoff !== null ? `<input type="hidden" name="cutoff" value="${studentCutoff}">` : ""}
          ${communitySelected ? `<input type="hidden" name="community" value="${community}">` : ""}
          <button type="submit" class="active-chips-clear-all" style="background: none; border: none; color: #0f766e; font-weight: 650; font-size: 0.84rem; cursor: pointer; text-decoration: underline; padding: 0.2rem 0.4rem;">
            ${t("அனைத்தையும் நீக்கு", "Clear all")}
          </button>
        </form>
      </div>`
          : ""
      }

      <div class="evidence-context-strip">
        <span>${t(
          `<strong>வரலாற்றுத் தரவு:</strong> ${year} · ${quota === "GOVT_SCHOOL_7_5" ? "7.5% அரசுப் பள்ளி ஒதுக்கீடு" : "பொதுக் கல்வி"} · ${esc(copy.roundName(round))}`,
          `<strong>Historical evidence:</strong> ${year} · ${quota === "GOVT_SCHOOL_7_5" ? "7.5% Govt School" : "General Academic"} · ${esc(copy.roundName(round))}`
        )}</span>
        ${
          round !== "ALL" && rows.some((r) => r.result.historicalMin === null)
            ? `<form method="POST" action="/m5-guidance" style="display: inline-flex; align-items: center; gap: 0.35rem; margin: 0;">
                <input type="hidden" name="tab" value="comparison">
                <input type="hidden" name="lang" value="${lang}">
                <input type="hidden" name="shortlist" value="${esc(rawShortlist)}">
                <input type="hidden" name="community_selected" value="${communitySelected ? "1" : "0"}">
                <input type="hidden" name="searched" value="1">
                <input type="hidden" name="q" value="${esc(query)}">
                <input type="hidden" name="type" value="${esc(typeFilter)}">
                <input type="hidden" name="district" value="${esc(districtFilter)}">
                <input type="hidden" name="branch" value="${esc(branchFilter)}">
                <input type="hidden" name="college" value="${esc(collegeFilter)}">
                <input type="hidden" name="round" value="ALL">
                <input type="hidden" name="round_explicit" value="1">
                <input type="hidden" name="quota" value="${quota}">
                <input type="hidden" name="sort" value="${sortOption}">
                <input type="hidden" name="year" value="${year}">
                ${onlyAvailable ? `<input type="hidden" name="only_available" value="1">` : ""}
                ${studentCutoff !== null ? `<input type="hidden" name="cutoff" value="${studentCutoff}">` : ""}
                ${communitySelected ? `<input type="hidden" name="community" value="${community}">` : ""}
                <button type="submit" class="m5-switch-all-rounds-btn" style="background: #f0fdfa; border: 1px solid #0f766e; color: #0f766e; border-radius: 999px; min-height: 44px; padding: 0.35rem 0.75rem; font-size: 0.8rem; font-weight: 650; cursor: pointer;">
                  ${t("அனைத்து சுற்றுகளையும் பார் (R1–R3)", "View All Rounds (R1–R3)")}
                </button>
              </form>`
            : ""
        }
        ${
          activeFiltersCount > 0
            ? `<span style="margin-left: auto; font-size: 0.8rem; color: #1e40af;">${t("வடிகட்டப்பட்டது", "Filtered")}</span>`
            : ""
        }
      </div>
    </section>

    <!-- Level 2 Mobile Filter Sheet Modal -->
    <dialog id="m5-filter-dialog" class="filter-sheet-modal">
      <div class="filter-sheet-header">
        <h3>⚙️ ${t("தேர்வு &amp; வடிகட்டிகள்", "Filters &amp; Search")}</h3>
        <button type="button" class="filter-sheet-close" onclick="var d=document.getElementById('m5-filter-dialog'); if(d) d.close();" aria-label="${t("மூடு", "Close")}">✕</button>
      </div>
      <div class="filter-sheet-body">
        <div class="screen-only" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.75rem; margin-bottom: 1rem;">
        <a href="/colleges?lang=${lang}" style="display: block; padding: 0.85rem 1rem; border-radius: 10px; background: #ffffff; border: 1.5px solid #cbd5e1; text-decoration: none; color: #0f172a;">
          <strong style="display: block; font-size: 0.96rem; color: #0f766e;">${t("மதிப்பெண் இல்லாமல் தேடு", "Explore without marks")}</strong>
          <span style="display: block; font-size: 0.82rem; color: #475569; margin-top: 0.2rem;">${t("கட்-ஆஃப் இல்லாமல் கல்லூரிகள் மற்றும் பாடப்பிரிவுகளைப் பார்க்கவும்.", "Browse colleges and branches freely without entering cutoff marks.")}</span>
        </a>
        <div style="padding: 0.85rem 1rem; border-radius: 10px; background: #f0fdfa; border: 1.5px solid #0f766e; color: #0f172a;">
          <strong style="display: block; font-size: 0.96rem; color: #0f766e;">${t("என் கட்-ஆஃப் கொண்டு ஒப்பிடு", "Compare using my cutoff")}</strong>
          <span style="display: block; font-size: 0.82rem; color: #334155; margin-top: 0.2rem;">${t("கீழே உங்கள் கட்-ஆஃப் மற்றும் பிரிவை உள்ளிட்டு முந்தைய ஆண்டு ஒதுக்கீட்டுடன் ஒப்பிடுங்கள்.", "Enter your cutoff and category below to compare with past allotments.")}</span>
        </div>
      </div>
      ${renderSearchForm()}
      </div>
    </dialog>
  `;

  const renderLearnBeforeComparing = (): string => `
    <div style="margin: 1.25rem 0;">
      <!-- Learn before comparing accordion -->
      <details class="learn-before-comparing screen-only" style="margin: 0 0 1rem; padding: 0.85rem 1rem; background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 10px;">
        <summary style="cursor: pointer; font-weight: 700; color: #0f766e; font-size: 0.98rem; padding: 0.2rem 0;">
          ${t("📖 ஒப்பிடும் முன் தெரிந்துகொள்ள வேண்டியவை (அதிகாரப்பூர்வ வழிகாட்டி &amp; குறிப்புகள்)", "📖 Learn Before Comparing (Official Guides, Rounds &amp; Disclosures)")}
        </summary>
        <div style="margin-top: 0.85rem; display: flex; flex-direction: column; gap: 0.85rem;">
          <aside class="truth-banner" aria-label="Official truth-in-guidance disclosures">
            <p><strong>${t("முக்கியக் குறிப்பு — அதிகாரப்பூர்வ வெளிப்படைத்தன்மை அறிவிப்பு:", "Important Note — Official Truth-in-Guidance Disclosure:")}</strong></p>
            <p>${esc(historicalDisclosure)}</p>
            <p>${esc(copy.nonPredictionDisclaimer)}</p>
            <p style="font-size: 0.86rem; color: #4a5568;">
              ${t(
                `அங்கீகரிக்கப்பட்ட 300 கல்லூரிகளில் உள்ள ${totalOfferingsFormatted} படிப்புகளும் கீழே பட்டியலிடப்பட்டுள்ளன. முந்தைய ஆண்டு அதிகாரப்பூர்வத் தரவு இல்லாத படிப்புகளுக்கு மட்டும் 'ஒப்பீட்டிற்குத் தரவு இல்லை' என்று தெளிவாகக் குறிக்கப்பட்டுள்ளது.`,
                `All ${totalOfferingsFormatted} governed offerings across the 300 approved institutions are listed below. Where approved historical evidence is absent, offerings are transparently shown as 'Not available for comparison'.`
              )}
            </p>
          </aside>

          <details class="dote-guide" style="padding: 0.75rem 0.9rem; background: #f0fdfa; border: 1.5px solid #99f6e4; border-radius: 8px; font-size: 0.9rem; color: #134e4a; line-height: 1.6;">
            <summary style="cursor: pointer; font-weight: 700; color: #0f766e; padding: 0.2rem 0; font-size: 0.92rem;">
              ${t("🏛️ தமிழ்நாடு தொழில்நுட்பக் கல்வி இயக்ககம் (DOTE) கல்லூரி வகைப்பாடுகள் — அதிகாரப்பூர்வ வழிகாட்டி", "🏛️ Directorate of Technical Education (DOTE) College Classification — Official Guide")}
            </summary>
            <div style="margin-top: 0.65rem; border-top: 1px solid #ccfbf1; padding-top: 0.65rem;">
              <p style="margin: 0 0 0.5rem; font-size: 0.88rem;">
                ${t(
                  "தொழில்நுட்பக் கல்வி இயக்ககத்தின் (<a href=\"https://dte.tn.gov.in/\" target=\"_blank\" rel=\"noopener\" style=\"color: #0f766e; text-decoration: underline; font-weight: 600;\">dte.tn.gov.in</a>) அதிகாரப்பூர்வ வகைப்பாட்டின்படி, தமிழ்நாட்டில் உள்ள பொறியியல் கல்லூரிகள் பின்வருமாறு பிரிக்கப்பட்டுள்ளன:",
                  "According to the official Directorate of Technical Education (<a href=\"https://dte.tn.gov.in/\" target=\"_blank\" rel=\"noopener\" style=\"color: #0f766e; text-decoration: underline; font-weight: 600;\">dte.tn.gov.in</a>) classification, Tamil Nadu engineering colleges are categorized as follows:"
                )}
              </p>
              <ul style="margin: 0.35rem 0 0.5rem; padding-left: 1.2rem; line-height: 1.65; font-size: 0.88rem;">
                <li><strong>${t("அரசுப் பொறியியல் கல்லூரிகள் (Government Engineering Colleges — 11)", "Government Engineering Colleges (11)")}:</strong> ${t("அரசால் முழுமையாக நிர்வகிக்கப்படும் 11 அரசுப் பொறியியல் கல்லூரிகள்.", "11 fully state-governed institutions.")}</li>
                <li><strong>${t("அரசு உதவிபெறும் பொறியியல் கல்லூரிகள் (Government Aided Engineering Colleges — 3)", "Government Aided Engineering Colleges (3)")}:</strong> ${t("அரசு நிதி உதவிபெறும் 3 பொறியியல் கல்லூரிகள் (PSG Tech 2006, CIT 2007, TCE 5008).", "3 state-aided engineering institutions (PSG Tech 2006, CIT 2007, TCE 5008).")}</li>
                <li><strong>${t("அண்ணா பல்கலைக்கழகத் துறைக் கல்லூரிகள் (Anna University Department Colleges — 4)", "Anna University Department Colleges (4)")}:</strong> ${t("அண்ணா பல்கலைக்கழகத்தின் நேரடி துறைக் கல்லூரிகள் (CEG 1, ACT 2, SAP 3, MIT 4).", "Anna University department institutions (CEG 1, ACT 2, SAP 3, MIT 4).")}</li>
                <li><strong>${t("அண்ணாமலைப் பல்கலைக்கழகம் (Annamalai University — 1)", "Annamalai University (1)")}:</strong> ${t("சிதம்பரத்தில் உள்ள அண்ணாமலைப் பல்கலைக்கழக பொறியியல் மற்றும் தொழில்நுட்பப் புலம் (குறியீடு 5).", "Faculty of Engineering & Technology, Annamalai University (Code 5).")}</li>
                <li><strong>${t("அண்ணா பல்கலைக்கழக உறுப்புக் கல்லூரிகள் (Anna University Constituent Colleges — 16)", "Anna University Constituent Colleges (16)")}:</strong> ${t("மண்டல வளாகங்கள் மற்றும் உறுப்புக் கல்லூரிகள் (UCEs).", "Regional campuses and University Colleges of Engineering (UCEs).")}</li>
                <li><strong>${t("மத்திய அரசு பொறியியல் கல்லூரிகள் (Central Government Colleges)", "Central Government Colleges")}:</strong> ${t("மத்திய அரசால் நிர்வகிக்கப்படும் நிறுவனங்கள் (நேரடி சேர்க்கை).", "Centrally funded institutions (central admissions).")}</li>
                <li><strong>${t("சுயநிதிப் பொறியியல் கல்லூரிகள் — தன்னாட்சி (86)", "Self Financing Engineering Colleges (86 Autonomous)")}:</strong> ${t("தமிழ்நாட்டின் 29 மாவட்டங்களில் அமைந்துள்ள தன்னாட்சி பெற்ற சுயநிதிப் பொறியியல் கல்லூரிகள் (மாவட்டம் வாரியாகப் பிரிக்கப்பட்டுள்ளது).", "Autonomous private engineering institutions across 29 districts in Tamil Nadu (district-wise).")}</li>
              </ul>
            </div>
          </details>

          <details class="community-guide" style="padding: 0.75rem 0.9rem; background: #fff; border: 1px solid #cbd5e0; border-radius: 6px; font-size: 0.9rem; color: #2d3748;">
            <summary style="cursor: pointer; font-weight: 600; color: #2b6cb0; padding: 0.2rem 0;">${t("இட ஒதுக்கீட்டுப் பிரிவுகள் (OC / BC / MBC / SC / ST) — எளிய விளக்கம்", "Reservation Community Categories (OC / BC / MBC / SC / ST) — Quick Guide")}</summary>
            <ul style="margin: 0.5rem 0 0.25rem; padding-left: 1.2rem; line-height: 1.6;">
              <li><strong>OC</strong> — ${t("பொதுப் பிரிவு (Open Competition): அனைத்து வகுப்பினரும் தகுதியின் அடிப்படையில் போட்டியிடக்கூடிய பொது இடங்கள்.", "Open Competition: Open merit pool available to all eligible candidates regardless of community.")}</li>
              <li><strong>BC / BCM</strong> — ${t("பிற்படுத்தப்பட்டோர் (Backward Class) மற்றும் பிற்படுத்தப்பட்ட முஸ்லிம் (BC Muslim).", "Backward Class (BC) and Backward Class Muslim (BCM).")}</li>
              <li><strong>MBC</strong> — ${t("மிகவும் பிற்படுத்தப்பட்டோர் மற்றும் சீர்மரபினர் (MBC / DNC).", "Most Backward Class and Denotified Communities (MBC / DNC).")}</li>
              <li><strong>SC / SCA / ST</strong> — ${t("ஆதிதிராவிடர் (SC), அருந்ததியர் (SCA) மற்றும் பழங்குடியினர் (ST).", "Scheduled Caste (SC), Scheduled Caste Arunthathiyar (SCA), and Scheduled Tribe (ST).")}</li>
            </ul>
            <p style="margin: 0.35rem 0 0; font-size: 0.85rem; color: #4a5568;">${t("உங்கள் சாதிச் சான்றிதழின்படி பொருந்தும் பிரிவை நீங்களே தேர்ந்தெடுங்கள்; தளம் தானாகப் பிரிவைக் கணிக்காது.", "Select the category that matches your official certificate; this tool never infers your category.")}</p>
          </details>

          <details class="delta-guide" style="padding: 0.75rem 0.9rem; background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 8px; font-size: 0.9rem; color: #14532d; line-height: 1.6;">
            <summary style="cursor: pointer; font-weight: 700; color: #15803d; padding: 0.2rem 0; font-size: 0.92rem;">
              ${t("💡 கட்-ஆஃப் ஒப்பீட்டு வேறுபாடு (Δ) கணக்கீடு மற்றும் விருப்பப் பட்டியல் அமைக்கும் முறை", "💡 How Comparison Delta (Δ) Works & Practical Guide for Structuring Your Choice List")}
            </summary>
            <div style="margin-top: 0.65rem; border-top: 1px solid #bbf7d0; padding-top: 0.65rem;">
              <p style="margin: 0 0 0.5rem;">
                <strong>${t("கணக்கிடும் முறை:", "Calculation Method:")}</strong>
                <code style="background: #dcfce7; padding: 0.15rem 0.4rem; border-radius: 4px; font-weight: 700; color: #166534;">${t("உங்கள் கட்-ஆஃப் மதிப்பெண் − கண்டறியப்பட்ட தற்காலிக குறைந்தபட்ச மதிப்பெண் = ஒப்பீட்டு வேறுபாடு (Δ)", "Your Cutoff Mark − Observed Provisional Allotment Minimum Mark = Comparison Delta (Δ)")}</code>
              </p>
              <ul style="margin: 0.35rem 0 0.65rem; padding-left: 1.2rem;">
                <li>
                  <strong>${t("கூடுதல் மதிப்பெண் (+):", "Positive (+) Difference:")}</strong>
                  ${t(
                    "உதாரணமாக, <strong>+3.00</strong> — முந்தைய ஆண்டு தற்காலிக ஒதுக்கீட்டில் இந்த இடத்திற்கு ஒதுக்கப்பட்ட மிகக் குறைந்த மதிப்பெண்ணை விட உங்கள் கட்-ஆஃப் 3.00 மதிப்பெண்கள் அதிகம்.",
                    "e.g., <strong>+3.00</strong> — Your cutoff mark is 3.00 marks higher than the lowest score allotted for this offering in the past provisional allotment."
                  )}
                </li>
                <li>
                  <strong>${t("குறைவான மதிப்பெண் (−):", "Negative (−) Difference:")}</strong>
                  ${t(
                    "உதாரணமாக, <strong>-3.00</strong> — முந்தைய ஆண்டு தற்காலிக ஒதுக்கீட்டில் இந்த இடத்திற்கு ஒதுக்கப்பட்ட மிகக் குறைந்த மதிப்பெண்ணை விட உங்கள் கட்-ஆஃப் 3.00 மதிப்பெண்கள் குறைவு.",
                    "e.g., <strong>-3.00</strong> — Your cutoff mark is 3.00 marks lower than the lowest score allotted for this offering in the past provisional allotment."
                  )}
                </li>
                <li>
                  <strong>${t("பூஜ்ஜியம் (0.00):", "Zero (0.00):")}</strong>
                  ${t("முந்தைய ஆண்டு தற்காலிக ஒதுக்கீட்டில் கண்டறியப்பட்ட குறைந்தபட்ச மதிப்பெண்ணிற்குச் சமம்.", "Exact match with the past provisional allotment observed minimum mark.")}
                </li>
              </ul>
            </div>
          </details>

          <details class="rounds-guide" style="padding: 0.75rem 0.9rem; background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 8px; font-size: 0.9rem; color: #1e293b; line-height: 1.6;">
            <summary style="cursor: pointer; font-weight: 700; color: #1e40af; padding: 0.2rem 0; font-size: 0.92rem;">
              ${t("🏛️ TNEA கலந்தாய்வு சுற்றுகள் (Round 1, 2, 3) &amp; நடைமுறை நிலைகள் — அதிகாரப்பூர்வ விளக்கம்", "🏛️ TNEA Counselling Rounds Architecture (Round 1, 2, 3) &amp; Allotment Stages — Official Guide")}
            </summary>
            <div style="margin-top: 0.65rem; border-top: 1px solid #e2e8f0; padding-top: 0.65rem;">
              <p style="margin: 0 0 0.5rem; font-size: 0.88rem; color: #334155;">
                ${t(
                  "TNEA ஒற்றைச் சாளரப் பொறியியல் கலந்தாய்வு பொதுத் தரவரிசை (General Merit Rank) மற்றும் 200-க்கு கணக்கிடப்படும் கட்-ஆஃப் மதிப்பெண்களின் அடிப்படையில் 3 தொடர்ச்சியான சுற்றுகளாக நடத்தப்படுகிறது.",
                  "TNEA single-window engineering counselling is conducted across 3 sequential rounds based strictly on candidate General Merit Rank and aggregate cut-off score (out of 200)."
                )}
              </p>

              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 0.65rem; margin: 0.5rem 0 0.85rem;">
                <div style="background: #ffffff; border: 1px solid #bfdbfe; border-left: 3px solid #2563eb; padding: 0.65rem 0.8rem; border-radius: 6px;">
                  <strong style="color: #1d4ed8; display: block; font-size: 0.9rem; margin-bottom: 0.2rem;">
                    ${t("சுற்று 1 (Round 1)", "Round 1")}
                  </strong>
                  <div style="font-size: 0.83rem; color: #475569; line-height: 1.45;">
                    <strong>${t("தரவரிசை:", "Rank:")}</strong> 1 - ~24,000<br>
                    <strong>${t("கட்-ஆஃப்:", "Cut-off:")}</strong> 200.00 - ~179.00
                  </div>
                </div>

                <div style="background: #ffffff; border: 1px solid #bfdbfe; border-left: 3px solid #2563eb; padding: 0.65rem 0.8rem; border-radius: 6px;">
                  <strong style="color: #1d4ed8; display: block; font-size: 0.9rem; margin-bottom: 0.2rem;">
                    ${t("சுற்று 2 (Round 2)", "Round 2")}
                  </strong>
                  <div style="font-size: 0.83rem; color: #475569; line-height: 1.45;">
                    <strong>${t("தரவரிசை:", "Rank:")}</strong> ~24,001 - ~75,000<br>
                    <strong>${t("கட்-ஆஃப்:", "Cut-off:")}</strong> ~178.99 - ~145.00
                  </div>
                </div>

                <div style="background: #ffffff; border: 1px solid #bfdbfe; border-left: 3px solid #2563eb; padding: 0.65rem 0.8rem; border-radius: 6px;">
                  <strong style="color: #1d4ed8; display: block; font-size: 0.9rem; margin-bottom: 0.2rem;">
                    ${t("சுற்று 3 (Round 3)", "Round 3")}
                  </strong>
                  <div style="font-size: 0.83rem; color: #475569; line-height: 1.45;">
                    <strong>${t("தரவரிசை:", "Rank:")}</strong> ${t("~75,001 முதல் கடைசி வரை", "~75,001 to qualifying rank")}<br>
                    <strong>${t("கட்-ஆஃப்:", "Cut-off:")}</strong> ~144.99 - ~77.50
                  </div>
                </div>
              </div>

              <div style="background: #eff6ff; border-left: 4px solid #2563eb; padding: 0.75rem 0.95rem; border-radius: 6px; font-size: 0.85rem; color: #1e3a8a; margin-top: 0.65rem; line-height: 1.55;">
                <strong style="color: #1e40af; display: block; margin-bottom: 0.25rem;">
                  📌 ${t("முக்கியக் குறிப்பு — கலந்தாய்வு சுற்றுகளும் ஒதுக்கீட்டு மதிப்பெண்களும்:", "Important Note — Counselling Rounds vs Observed Allotment Marks:")}
                </strong>
                ${t(
                  "மேலே உள்ள கட்-ஆஃப் வரம்புகள் எந்த மாணவர் எந்தச் சுற்றில் கலந்தாய்வில் பங்கேற்க அழைக்கப்படுகிறார் என்பதற்கானவை (Student Eligibility Band). ஒவ்வொரு சுற்றிலும், ஒவ்வொரு கல்லூரி மற்றும் பாடப்பிரிவிற்கும் அந்தச் சுற்றுக்கான தனித்துவமான குறைந்தபட்ச தற்காலிக ஒதுக்கீட்டு மதிப்பெண் உண்டு. சுற்றுகளை ஒன்றாக இணைத்தால் தவறான புரிதல் ஏற்படும் என்பதால், உங்கள் மதிப்பெண்ணுக்குரிய சுற்றைத் தேர்ந்தெடுத்து அந்தச் சுற்றுக்கான தற்காலிக ஒதுக்கீட்டு மதிப்பெண்களை ஒப்பிடுவதே சரியானது.",
                  "The cut-off ranges above determine which round of counselling a student is called for based on their 12th board marks (Student Eligibility Band). Within each round, every college and branch has its own distinct observed minimum provisional allotment mark. Combining rounds produces inaccurate comparisons; always select your assigned counselling round below to inspect meaningful, round-specific observed provisional allotment marks."
                )}
              </div>
            </div>
          </details>
        </div>
      </details>
    </div>
  `;

  if (isEditingSearch || !hasSearched) {
    return `
    <section>
      ${
        studentCutoff !== null && !communitySelected
          ? `
      <aside class="community-prompt screen-only" role="status" style="margin: 0 0 0.75rem; padding: 0.75rem 0.9rem; background: #fffbeb; border: 1.5px solid #d69e2e; border-radius: 8px; color: #744210; font-size: 0.88rem; line-height: 1.45;">
        <strong>${t("உங்கள் இட ஒதுக்கீட்டுப் பிரிவைத் (Community) தேர்ந்தெடுத்துத் தேடவும்", "Select Your Community &amp; Click Search")}</strong>
      </aside>`
          : ""
      }
      <div class="screen-only" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.75rem; margin-bottom: 1rem;">
        <a href="/colleges?lang=${lang}" style="display: block; padding: 0.85rem 1rem; border-radius: 10px; background: #ffffff; border: 1.5px solid #cbd5e1; text-decoration: none; color: #0f172a;">
          <strong style="display: block; font-size: 0.96rem; color: #0f766e;">${t("மதிப்பெண் இல்லாமல் தேடு", "Explore without marks")}</strong>
          <span style="display: block; font-size: 0.82rem; color: #475569; margin-top: 0.2rem;">${t("கட்-ஆஃப் இல்லாமல் கல்லூரிகள் மற்றும் பாடப்பிரிவுகளைப் பார்க்கவும்.", "Browse colleges and branches freely without entering cutoff marks.")}</span>
        </a>
        <div style="padding: 0.85rem 1rem; border-radius: 10px; background: #f0fdfa; border: 1.5px solid #0f766e; color: #0f172a;">
          <strong style="display: block; font-size: 0.96rem; color: #0f766e;">${t("என் கட்-ஆஃப் கொண்டு ஒப்பிடு", "Compare using my cutoff")}</strong>
          <span style="display: block; font-size: 0.82rem; color: #334155; margin-top: 0.2rem;">${t("கீழே உங்கள் கட்-ஆஃப் மற்றும் பிரிவை உள்ளிட்டு முந்தைய ஆண்டு ஒதுக்கீட்டுடன் ஒப்பிடுங்கள்.", "Enter your cutoff and category below to compare with past allotments.")}</span>
        </div>
      </div>
      ${renderSearchForm()}
      ${renderLearnBeforeComparing()}
    </section>
    `;
  }

  const collegeGroupsMap = new Map<string, { college: CollegeMeta; offerings: Array<{ college: CollegeMeta; offering: GovernedOffering; result: ComparisonResult }> }>();
  for (const row of pageRows) {
    if (!collegeGroupsMap.has(row.college.code)) {
      collegeGroupsMap.set(row.college.code, { college: row.college, offerings: [] });
    }
    collegeGroupsMap.get(row.college.code)!.offerings.push(row);
  }
  const collegeGroups = Array.from(collegeGroupsMap.values());
  const totalMatchingCollegesCount = new Set(rows.map((r) => r.college.code)).size;

  return `
    <section>
      <!-- Compact Post-Search Refinement Toolbar -->
      <div class="m5-results-toolbar screen-only">
        <div class="m5-toolbar-top">
          <div class="m5-context-summary-line" role="status">
            <strong>${year}</strong> · ${esc(copy.roundName(round))} · <strong>${esc(community)}</strong> · ${quota === "GOVT_SCHOOL_7_5" ? t("7.5% அரசு", "7.5% Govt") : t("பொது", "General")}${studentCutoff !== null ? ` · ${t("கட்-ஆஃப்:", "Cutoff:")} <strong>${studentCutoff.toFixed(2)}</strong>` : ""}${districtFilter ? ` · ${esc(districtFilter)}` : ""}${branchFilter ? ` · ${esc(branchFilter)}` : ""} · <span class="results-count-pill" style="padding: 0.15rem 0.5rem; font-size: 0.78rem;">${totalMatchingCollegesCount} ${t("கல்லூரிகள்", "Colleges")} (${rows.length})</span>
            ${
              round !== "ALL" && rows.some((r) => r.result.historicalMin === null)
                ? `<form method="POST" action="/m5-guidance" style="display: inline-flex; margin: 0 0 0 0.35rem; vertical-align: middle;">
                    <input type="hidden" name="tab" value="comparison">
                    <input type="hidden" name="lang" value="${lang}">
                    <input type="hidden" name="shortlist" value="${esc(rawShortlist)}">
                    <input type="hidden" name="community_selected" value="${communitySelected ? "1" : "0"}">
                    <input type="hidden" name="searched" value="1">
                    <input type="hidden" name="q" value="${esc(query)}">
                    <input type="hidden" name="type" value="${esc(typeFilter)}">
                    <input type="hidden" name="district" value="${esc(districtFilter)}">
                    <input type="hidden" name="branch" value="${esc(branchFilter)}">
                    <input type="hidden" name="college" value="${esc(collegeFilter)}">
                    <input type="hidden" name="round" value="ALL">
                    <input type="hidden" name="round_explicit" value="1">
                    <input type="hidden" name="quota" value="${quota}">
                    <input type="hidden" name="sort" value="${sortOption}">
                    <input type="hidden" name="year" value="${year}">
                    ${onlyAvailable ? `<input type="hidden" name="only_available" value="1">` : ""}
                    ${studentCutoff !== null ? `<input type="hidden" name="cutoff" value="${studentCutoff}">` : ""}
                    ${communitySelected ? `<input type="hidden" name="community" value="${community}">` : ""}
                    <button type="submit" class="m5-switch-all-rounds-btn" style="background: #f0fdfa; border: 1px solid #0f766e; color: #0f766e; border-radius: 999px; min-height: 44px; padding: 0.35rem 0.75rem; font-size: 0.8rem; font-weight: 650; cursor: pointer;">
                      ${t("அனைத்து சுற்றுகளையும் பார் (R1–R3)", "View All Rounds (R1–R3)")}
                    </button>
                  </form>`
                : ""
            }
          </div>
          <form method="POST" action="/m5-guidance" style="margin: 0;">
            <input type="hidden" name="tab" value="comparison">
            <input type="hidden" name="lang" value="${lang}">
            <input type="hidden" name="shortlist" value="${esc(rawShortlist)}">
            <input type="hidden" name="edit_search" value="1">
            ${studentCutoff !== null ? `<input type="hidden" name="cutoff" value="${studentCutoff}">` : ""}
            <input type="hidden" name="community" value="${community}">
            <input type="hidden" name="community_selected" value="${communitySelected ? "1" : "0"}">
            <input type="hidden" name="quota" value="${quota}">
            <input type="hidden" name="district" value="${esc(districtFilter)}">
            <input type="hidden" name="branch" value="${esc(branchFilter)}">
            <input type="hidden" name="round" value="${round}">
            ${roundExplicit ? `<input type="hidden" name="round_explicit" value="1">` : ""}
            <input type="hidden" name="year" value="${year}">
            <button type="submit" class="m5-edit-search-btn" aria-label="${t("தேடலை மாற்ற", "Change search")}">
              ← ${t("தேடலை மாற்ற", "Edit Search")}
            </button>
          </form>
        </div>

        <details class="m5-edit-filters-details" style="margin-top: 0.5rem;">
          <summary style="cursor: pointer; font-size: 0.84rem; font-weight: 700; color: #0f766e; min-height: 40px; display: inline-flex; align-items: center; gap: 6px;">
            ⚙️ ${t("வடிகட்டி &amp; வரிசை (Edit Filters)", "Edit Filters &amp; Sort")}
          </summary>
          <form method="POST" action="/m5-guidance" class="m5-quick-refine-form" style="margin: 0.45rem 0 0;">
            <input type="hidden" name="tab" value="comparison">
            <input type="hidden" name="lang" value="${lang}">
            <input type="hidden" name="shortlist" value="${esc(rawShortlist)}">
            <input type="hidden" name="searched" value="1">
            <input type="hidden" name="round" value="${round}">
            ${roundExplicit ? `<input type="hidden" name="round_explicit" value="1">` : ""}
            <input type="hidden" name="year" value="${year}">
            <input type="hidden" name="q" value="${esc(query)}">
            <input type="hidden" name="district" value="${esc(districtFilter)}">
            <input type="hidden" name="college" value="${esc(collegeFilter)}">
            <input type="hidden" name="branch" value="${esc(branchFilter)}">
            ${studentCutoff !== null ? `<input type="hidden" name="cutoff" value="${studentCutoff}">` : ""}
            ${communitySelected ? `<input type="hidden" name="community" value="${community}">` : ""}
            <input type="hidden" name="community_selected" value="${communitySelected ? "1" : "0"}">
            <input type="hidden" name="quota" value="${quota}">
            <div class="m5-refine-fields">
              <div class="refine-field">
                <label for="m5-toolbar-type">${t("கல்லூரி வகை:", "College Type:")}</label>
                <select id="m5-toolbar-type" name="type" onchange="this.form.submit()">
                  <option value="all" ${typeFilter === "all" ? "selected" : ""}>${t("அனைத்து வகைகள்", "All Types")}</option>
                  <option value="GOVERNMENT" ${typeFilter === "GOVERNMENT" ? "selected" : ""}>${t("அரசு", "Government")}</option>
                  <option value="AIDED" ${typeFilter === "AIDED" ? "selected" : ""}>${t("அரசு உதவிபெறும்", "Govt Aided")}</option>
                  <option value="ANNA_UNIV_DEPT" ${typeFilter === "ANNA_UNIV_DEPT" ? "selected" : ""}>${t("அண்ணா பல்கலை.", "Anna Univ")}</option>
                  <option value="ANNAMALAI" ${typeFilter === "ANNAMALAI" ? "selected" : ""}>${t("அண்ணாமலைப் பல்கலை", "Annamalai Univ")}</option>
                  <option value="CONSTITUENT" ${typeFilter === "CONSTITUENT" ? "selected" : ""}>${t("உறுப்புக் கல்லூரி", "Constituent")}</option>
                  <option value="SFC" ${typeFilter === "SFC" ? "selected" : ""}>${t("தனியார் / சுயநிதி", "Private (SFC)")}</option>
                </select>
              </div>
              <div class="refine-field">
                <label for="m5-toolbar-sort">${t("வரிசைப்படுத்து:", "Sort By:")}</label>
                <select id="m5-toolbar-sort" name="sort" onchange="this.form.submit()">
                  <option value="cutoff_desc" ${sortOption === "cutoff_desc" ? "selected" : ""}>${t("கட்-ஆஃப்: அதிகம் → குறைவு (High to Low)", "Cutoff: High to Low")}</option>
                  <option value="cutoff_asc" ${sortOption === "cutoff_asc" ? "selected" : ""}>${t("கட்-ஆஃப்: குறைவு → அதிகம் (Low to High)", "Cutoff: Low to High")}</option>
                  <option value="college_name" ${sortOption === "college_name" ? "selected" : ""}>${t("கல்லூரிப் பெயர் (A–Z)", "College Name (A-Z)")}</option>
                  <option value="college_code" ${sortOption === "college_code" ? "selected" : ""}>${t("கல்லூரிக் குறியீடு", "College Code")}</option>
                </select>
              </div>
            </div>
          </form>
        </details>
      </div>

      ${
        shortIds.length > 0
          ? `
      <div class="shortlist-summary-pill screen-only" style="margin: 0 0 0.75rem; padding: 0.6rem 0.9rem; background: #e6fffa; border: 1.5px solid #81e6d9; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">
        <span style="font-size: 0.88rem;">
          <strong>${t(`தேர்ந்தெடுக்கப்பட்ட விருப்பங்கள்: ${shortIds.length}`, `Selected Choices: ${shortIds.length}`)}</strong>
        </span>
        <a class="btn-action btn-primary" style="min-height: 36px; padding: 4px 12px; font-size: 0.84rem;" href="?tab=shortlist&amp;lang=${lang}&amp;shortlist=${esc(rawShortlist)}">
          ${t("விருப்பப் பட்டியல் →", "My Shortlist →")}
        </a>
      </div>`
          : ""
      }

      ${renderPaginationBar()}

      ${
        pageRows.length === 0
          ? `<div class="table-responsive">
              <table class="comparison-table" role="table" aria-label="College Cutoff Comparison Table">
                <tbody>
                  <tr><td colspan="5" style="text-align: center; padding: 1.75rem 1.25rem;">
                    <div class="no-results-recovery" role="status" style="max-width: 640px; margin: 0 auto; text-align: left; background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 1.25rem;">
                      <h3 style="margin: 0 0 0.45rem; font-size: 1.05rem; color: #0f172a;">
                        ${t("பொருந்தும் கல்லூரிகள் எதுவும் காணப்படவில்லை.", "No matching offerings found for this filter.")}
                      </h3>
                      <p style="margin: 0 0 0.75rem; font-size: 0.9rem; color: #334155; line-height: 1.55;">
                        ${t(
                          "உங்கள் தேடல் சொல் (Search), மாவட்டம் (District), கல்லூரி வகை (Category), குறிப்பிட்ட கல்லூரி (College) அல்லது துறைத் (Branch) தேர்வுகளை மாற்றி மீண்டும் முயற்சிக்கவும். உலாவியின் 'Back' பொத்தானை அழுத்தாமல் கீழே உள்ள மீட்டமைப்புப் பொத்தானை அழுத்தி அனைத்துக் கல்லூரிகளையும் பார்க்கலாம்.",
                          "Try changing your search keyword, district, college category, specific college, or department filters above. You can reset all search filters below without using browser Back."
                        )}
                      </p>
                      <div style="display: flex; gap: 0.65rem; flex-wrap: wrap; align-items: center;">
                        ${
                          studentCutoff !== null
                            ? `<form method="POST" action="/m5-guidance" style="margin: 0; display: inline;">
                                <input type="hidden" name="tab" value="comparison">
                                <input type="hidden" name="lang" value="${lang}">
                                <input type="hidden" name="shortlist" value="${esc(rawShortlist)}">
                                <input type="hidden" name="searched" value="1">
                                <input type="hidden" name="cutoff" value="${studentCutoff}">
                                <input type="hidden" name="quota" value="${quota}">
                                <input type="hidden" name="community" value="${community}">
                                <input type="hidden" name="round" value="${round}">
                                <input type="hidden" name="year" value="${year}">
                                <input type="hidden" name="community_selected" value="${communitySelected ? "1" : "0"}">
                                <button type="submit" class="btn-action btn-primary no-results-reset-btn" aria-label="${t("தேர்வுகளை அழித்து அனைத்துக் கல்லூரிகளையும் காட்டு", "Clear filters and show all colleges")}">
                                  ${t("🔄 தேர்வுகளை அழி (அனைத்துக் கல்லூரிகளையும் காட்டு)", "🔄 Reset / Clear Filters (Show All Colleges)")}
                                </button>
                              </form>`
                            : `<a class="btn-action btn-primary no-results-reset-btn" aria-label="${t("தேர்வுகளை அழித்து அனைத்துக் கல்லூரிகளையும் காட்டு", "Clear filters and show all colleges")}" href="?tab=comparison&amp;lang=${lang}&amp;shortlist=${esc(rawShortlist)}&amp;searched=1">
                                ${t("🔄 தேர்வுகளை அழி (அனைத்துக் கல்லூரிகளையும் காட்டு)", "🔄 Reset / Clear Filters (Show All Colleges)")}
                              </a>`
                        }
                      </div>
                    </div>
                  </td></tr>
                </tbody>
              </table>
            </div>`
          : collegeGroups
              .map((group) => {
                const doteCat = getCollegeDoteCategory(group.college);
                const fieldsRec = loadApprovedCollegeFields().get(group.college.code);
                const distInfo = resolveM5District(group.college);
                const districtLabel = distInfo.held
                  ? t("மாவட்டம்: சரிபார்ப்பில்", "District: Under review")
                  : distInfo.district ?? t("தெரியவில்லை", "Not known");
                const webInfo = fieldsRec?.officialWebsite;
                const webPill =
                  webInfo?.status === "VERIFIED_BOOKLET_URL" && webInfo.href
                    ? `<a href="${esc(webInfo.href)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:4px;font-size:0.78rem;font-weight:700;color:#0f766e;text-decoration:none;padding:3px 9px;border-radius:9999px;background:#f0fdfa;border:1px solid #99e2da;">🌐 ${t("இணையதளம் ↗", "Official site ↗")}</a>`
                    : "";
                const profileLink = `<a href="/colleges?view=college&amp;college=${encodeURIComponent(group.college.code)}&amp;lang=${lang}" style="display:inline-flex;align-items:center;gap:4px;font-size:0.78rem;font-weight:700;color:#174ea6;text-decoration:none;padding:3px 9px;border-radius:9999px;background:#eff6ff;border:1px solid #bfdbfe;">${t("கல்லூரி விவரம் &amp; சரிபார்ப்பு →", "College profile &amp; verify →")}</a>`;
                return `
                  <article class="college-group-card" id="college-card-${esc(group.college.code)}">
                    <div class="college-group-header">
                      <div class="college-group-top">
                        <span class="meta-chip chip-code"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg><span>${t("குறியீடு: ", "Code: ")}<strong>${esc(group.college.code)}</strong></span></span>
                        <span class="meta-chip chip-district"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg><span><span class="district-tag">· ${esc(districtLabel)}</span></span></span>
                        <span class="type-pill ${doteCat.badgeClass}">${esc(t(doteCat.nameTa, doteCat.nameEn))}</span>
                      </div>
                      <div class="college-group-title-row">
                        <h3 class="college-group-title">${esc(group.college.name)} <span class="college-code">(${esc(group.college.code)})</span></h3>
                        <span class="college-offerings-badge">${group.offerings.length} ${t(group.offerings.length === 1 ? "படிப்பு" : "படிப்புகள்", group.offerings.length === 1 ? "course" : "courses")}</span>
                      </div>
                      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
                        ${webPill}
                        ${profileLink}
                      </div>
                    </div>

                    <div class="table-responsive">
                      <table class="comparison-table" role="table" aria-label="College Cutoff Comparison Table">
                        <thead>
                          <tr>
                            <th scope="col">${t("கல்லூரி &amp; துறை", "College &amp; Programme")}</th>
                            <th scope="col">${esc(t(`குறைந்தபட்ச ஒதுக்கீட்டு மதிப்பெண் (${year})`, `Observed Minimum Mark (${year})`))}</th>
                            <th scope="col">${esc(copy.deltaLabel)}</th>
                            <th scope="col">${t("அதிகாரப்பூர்வ விவரம்", "Official Source")}</th>
                            <th scope="col">${t("விருப்பப் பட்டியல்", "Shortlist")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${group.offerings
                            .map((r) => {
                              const id = `${r.college.code}~${r.offering.programmeCode}`;
                              const isShortlisted = shortIds.includes(id);
                              return renderOfferingRow(
                                r,
                                copy,
                                isShortlisted,
                                lang,
                                rawShortlist,
                                {
                                  studentCutoff,
                                  quota,
                                  community,
                                  round,
                                  communitySelected,
                                  year,
                                  query,
                                  typeFilter,
                                  districtFilter,
                                  collegeFilter,
                                  branchFilter,
                                  onlyAvailable,
                                  sortOption,
                                  currentPage: pagination.currentPage,
                                  roundExplicit,
                                },
                                { isGrouped: true, groupCount: group.offerings.length }
                              );
                            })
                            .join("")}
                        </tbody>
                      </table>
                    </div>
                  </article>
                `;
              })
              .join("")
      }

      ${renderPaginationBar()}

      <p class="delta-caution screen-only" style="margin: 0.75rem 0; font-size: 0.78rem; color: #64748b; text-align: center;">
        * ${t("கடந்த ஆண்டுத் தரவு மட்டுமே — சேர்க்கை உத்தரவாதமோ கணிப்போ அல்ல. விருப்பப் பட்டியலை நீங்களே தேர்வு செய்யுங்கள்.", "Historical provisional allotment minimum marks only — not an admission guarantee or prediction.")}
      </p>

      <div class="comparison-bottom-cta screen-only" style="margin-top: 1.5rem; padding: 1.25rem; background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 10px; display: flex; flex-wrap: wrap; gap: 0.75rem; justify-content: space-between; align-items: center; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
        <div>
          <strong style="color: #0f172a; font-size: 0.95rem; display: block;">${t("அடுத்த படி:", "Next Step:")}</strong>
          <span style="color: #475569; font-size: 0.88rem;">${t("உங்களுக்கு விருப்பமான கல்லூரிகளைச் சேர்த்த பிறகு, அவற்றை முன்னுரிமைப்படி வரிசைப்படுத்தி அச்சிடலாம்.", "Review your selected options, organize priority order, and export for counselling.")}</span>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <a class="btn-action btn-primary" href="?tab=shortlist&amp;lang=${lang}&amp;shortlist=${esc(rawShortlist)}">
            ${t("என் விருப்பப் பட்டியலை வரிசைப்படுத்த →", "Go to Choice Order Planner →")}
          </a>
          <a class="btn-action" href="?tab=counselling&amp;lang=${lang}&amp;shortlist=${esc(rawShortlist)}">
            ${t("கலந்தாய்வு நடைமுறைகள் →", "Counselling Guidance →")}
          </a>
        </div>
      </div>

      ${renderMentorPanel({
        idPrefix: "comparison",
        lang,
        intent: pageRows.length > 1 ? "COMPARE_SELECTED_OPTIONS" : "EXPLAIN_SELECTED_RESULT",
        activePage: "guidance",
        contextIds: pageRows.slice(0, 6).map((r) => `${r.college.code}~${r.offering.programmeCode}`),
        shortlistIds: shortIds.slice(0, 6),
        year,
        round,
        community,
        quota,
        hasHeldOrNoData: pageRows.some(
          (r) => r.result.isHeld || r.result.historicalMin === null
        ),
        contextSummaryLabel:
          pageRows.length > 0
            ? pageRows
                .slice(0, 2)
                .map((r) => `${r.college.code} (${r.offering.programmeCode})`)
                .join(" · ")
            : t("தேர்ந்தெடுத்த முடிவுகள் இல்லை", "No active results"),
      })}

      ${renderLearnBeforeComparing()}

      ${
        shortIds.length > 0
          ? `
      <div class="sticky-shortlist-bar screen-only" role="region" aria-label="${t("விருப்பப் பட்டியல் சுருக்கம்", "Shortlist summary tray")}">
        <div class="sticky-shortlist-inner">
          <div class="sticky-shortlist-info">
            <span style="font-size: 1.1rem;">📋</span>
            <span>
              <strong>${t("என் பட்டியல்", "My Shortlist")}</strong> · <strong>${shortIds.length}</strong> ${t("விருப்பங்கள்", "choices")}
            </span>
          </div>
          <a href="?tab=shortlist&amp;lang=${lang}&amp;shortlist=${esc(rawShortlist)}" class="sticky-shortlist-btn">
            ${t("திறக்க →", "Open Planner →")}
          </a>
        </div>
      </div>`
          : ""
      }
    </section>
  `;
}

function renderOfferingRow(
  row: { college: CollegeMeta; offering: GovernedOffering; result: ComparisonResult },
  copy: ReturnType<typeof getComparisonCopy>,
  isShortlisted: boolean,
  lang: SupportedLanguage,
  rawShortlist: string,
  sessionState: {
    studentCutoff: number | null;
    quota: QuotaStream;
    community: CommunityCategory;
    round: AllotmentRoundOrAll;
    communitySelected: boolean;
    year: number;
    query: string;
    typeFilter: string;
    districtFilter: string;
    collegeFilter: string;
    branchFilter: string;
    onlyAvailable: boolean;
    sortOption: string;
    currentPage?: number;
    roundExplicit?: boolean;
  },
  groupingOptions: { isGrouped?: boolean; isFirstInGroup?: boolean; isLastInGroup?: boolean; groupCount?: number } = {}
): string {
  const { college, offering, result } = row;
  const isGrouped = groupingOptions.isGrouped === true;
  const isFirstInGroup = groupingOptions.isFirstInGroup === true;
  const isLastInGroup = groupingOptions.isLastInGroup === true;
  const groupCount = groupingOptions.groupCount ?? 1;
  const id = `${college.code}~${offering.programmeCode}`;
  const t = (taStr: string, enStr: string) => (lang === "ta" ? taStr : enStr);
  const doteCat = getCollegeDoteCategory(college);

  let deltaHtml = "";
  if (result.isHeld) {
    deltaHtml = `<span class="held-badge">${esc(copy.heldNotice)}</span>`;
  } else if (result.status === "NO_HISTORICAL_DATA") {
    if (result.otherRound && result.otherRoundMark !== null && result.otherRoundMark !== undefined) {
      deltaHtml = `<span class="neutral-badge" style="background: #f8fafc; border-left: 3px solid #64748b;">${esc(
        t(
          `இந்தச் சுற்றில் தரவு இல்லை; ${copy.roundName(result.otherRound)}-ல் குறைந்தபட்ச ஒதுக்கீட்டு மதிப்பெண் உள்ளது (${result.otherRoundMark.toFixed(2)})`,
          `No comparable record available for this round; a record exists in ${copy.roundName(result.otherRound)} (${result.otherRoundMark.toFixed(2)})`
        )
      )}</span>`;
    } else {
      deltaHtml = `<span class="neutral-badge">${esc(copy.noDataNotice)}</span>`;
    }
  } else if (result.status === "STUDENT_CUTOFF_MISSING") {
    deltaHtml = `<span class="neutral-badge">${t("கட்-ஆஃப் உள்ளிடவும்", "Enter cutoff")}</span>`;
  } else if (result.delta !== null) {
    deltaHtml = `<span class="delta-badge">${esc(copy.formatDelta(result.delta))}</span><small class="delta-caution" style="display: block; margin-top: 2px; font-size: 0.72rem; color: #64748b; line-height: 1.3;">${t("கடந்த ஆண்டுத் தரவு மட்டுமே — சேர்க்கை உத்தரவாதமோ கணிப்போ அல்ல", "Past historical benchmark only — not a guarantee or prediction")}</small>`;
  }

  // Toggle shortlist action via privacy-preserving POST form so cutoff/community/search remain intact in memory without appearing in GET URLs
  const nextShortlist = isShortlisted
    ? shortIdsWithout(rawShortlist, id)
    : shortIdsWith(rawShortlist, id);

  let sourceHtml = "—";
  if (result.isHeld) {
    sourceHtml = `<span class="footnote">${esc(
      t(
        "2026 கல்லூரி கையேடு பக். 160 — உறுதிப்படுத்தல் நிலுவையில்",
        "Booklet p. 160 '(Previous year data)' hold"
      )
    )}</span>`;
  } else if (result.status === "NO_HISTORICAL_DATA") {
    if (result.otherRound && result.otherRoundLocator) {
      sourceHtml = `<details class="source-details"><summary>${esc(copy.roundName(result.otherRound))}</summary><div class="source-details-body">${esc(result.otherRoundLocator)}</div></details>`;
    } else if (result.otherRound) {
      sourceHtml = `<span class="footnote">${esc(copy.roundName(result.otherRound))}</span>`;
    } else {
      sourceHtml = `<span class="footnote">${esc(t("தரவு இல்லை", "No data"))}</span>`;
    }
  } else if (result.locator) {
    const fullCitation =
      lang === "ta" && result.round
        ? `${result.year ?? 2026} TNEA அதிகாரப்பூர்வ ${copy.roundName(result.round)} — ${copy.quotaName(sessionState.quota)} (${result.locator})`
        : `${result.sourceTitle ?? ""} (${result.locator})`;
    const shortTag = result.round
      ? `${result.year ?? 2026} · ${copy.roundName(result.round)}`
      : `${result.year ?? 2026}`;
    sourceHtml = `<details class="source-details"><summary>${esc(shortTag)}</summary><div class="source-details-body">${esc(fullCitation)}</div></details>`;
  }

  const fieldsRecRow = loadApprovedCollegeFields().get(college.code);
  const effectiveRowDist = college.districtHeld || fieldsRecRow?.districtHeld
    ? (lang === "en" ? "District: Under review" : "மாவட்டம்: சரிபார்ப்பில்")
    : college.district;
  let firstColHtml = "";
  if (isGrouped) {
    firstColHtml = `
      <div class="course-cell-main">
        <span class="branch-pill">${esc(offering.programmeCode)}</span>
        <strong class="course-name-text">${esc(offering.programmeName)}</strong>
      </div>
      <span class="district-tag sr-only" style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);border:0;">· ${esc(effectiveRowDist)}</span>
    `;
  } else {
    firstColHtml = `
      <span class="college-title">${esc(college.name)}</span> <span class="college-code">(${esc(college.code)})</span>
      <span class="type-pill ${doteCat.badgeClass}">${esc(t(doteCat.nameTa, doteCat.nameEn))}</span>
      <div class="offering-subrow">
        <span class="branch-pill">${esc(offering.programmeCode)}</span>
        <span>${esc(offering.programmeName)}</span>
        <span class="district-tag">· ${esc(effectiveRowDist)}</span>
      </div>
    `;
  }

  const getYearTrendVal = (targetYear: number): string => {
    if (result.isHeld) return "—";
    const yearResult =
      targetYear === sessionState.year
        ? result
        : compareOffering({
            studentCutoff: sessionState.studentCutoff,
            year: targetYear,
            stage: "PROVISIONAL_ALLOTMENT",
            round: sessionState.round,
            quota: sessionState.quota,
            community: sessionState.community,
            collegeCode: college.code,
            programmeCode: offering.programmeCode,
            metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
          });
    if (yearResult.isHeld || yearResult.historicalMin === null) return "—";
    return yearResult.historicalMin.toFixed(1);
  };
  const trendYears = HISTORICAL_OBSERVATIONS.getAvailableYears().slice(0, 3);
  const trendPillSpans = trendYears
    .map((yr) => `<span><strong>'${String(yr).slice(-2)}:</strong> ${getYearTrendVal(yr)}</span>`)
    .join('<span style="color: #cbd5e1;">|</span>');

  return `
    <tr class="offering-row ${isGrouped ? "offering-grouped" : ""} ${isFirstInGroup ? "offering-first-in-group" : ""} ${isLastInGroup ? "offering-last-in-group" : ""}" data-college-code="${esc(college.code)}">
      <td>
        ${firstColHtml}
      </td>
      <td>
        <span class="cutoff-value">${
          result.isHeld
            ? "—"
            : result.historicalMin !== null
            ? result.historicalMin.toFixed(2)
            : "—"
        }</span>
        <div class="multiyear-trend-pill" style="display: flex; flex-wrap: wrap; gap: 4px; font-size: 0.72rem; color: #475569; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 4px; padding: 2px 5px; margin-top: 3px; width: fit-content; max-width: 100%;">
          ${trendPillSpans}
        </div>
        ${
          !result.isHeld && result.historicalMin !== null && result.round
            ? `<span class="cutoff-subtext">${esc(copy.roundName(result.round))} · ${result.year ?? 2026}</span>`
            : !result.isHeld && result.otherRound && result.otherRoundMark !== null && result.otherRoundMark !== undefined
            ? `<span class="cutoff-subtext" style="color: #64748b;">${esc(copy.roundName(result.otherRound))}: ${result.otherRoundMark.toFixed(2)}</span>`
            : ""
        }
      </td>
      <td>
        ${deltaHtml}
      </td>
      <td>
        ${sourceHtml}
      </td>
      <td>
        ${
          isShortlisted
            ? `
          <div style="display: inline-flex; flex-direction: column; gap: 4px; align-items: flex-end;">
            <span class="shortlist-saved-badge" style="display: inline-flex; align-items: center; gap: 3px; font-size: 0.8rem; font-weight: 700; color: #047857; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 2px 8px; border-radius: 4px; white-space: nowrap;">
              ✓ ${t("சேர்க்கப்பட்டது", "Saved")}
            </span>
            <form method="POST" action="/m5-guidance" class="shortlist-toggle-form" style="margin: 0;">
              <input type="hidden" name="tab" value="comparison">
              <input type="hidden" name="lang" value="${lang}">
              <input type="hidden" name="shortlist" value="${esc(nextShortlist)}">
              <input type="hidden" name="searched" value="1">
              <input type="hidden" name="q" value="${esc(sessionState.query)}">
              <input type="hidden" name="type" value="${esc(sessionState.typeFilter)}">
              <input type="hidden" name="district" value="${esc(sessionState.districtFilter)}">
              <input type="hidden" name="college" value="${esc(sessionState.collegeFilter)}">
              <input type="hidden" name="branch" value="${esc(sessionState.branchFilter)}">
              <input type="hidden" name="sort" value="${esc(sessionState.sortOption)}">
              ${sessionState.onlyAvailable ? `<input type="hidden" name="only_available" value="1">` : ""}
              <input type="hidden" name="quota" value="${sessionState.quota}">
              <input type="hidden" name="community" value="${sessionState.community}">
              <input type="hidden" name="round" value="${sessionState.round}">
              ${sessionState.roundExplicit ? `<input type="hidden" name="round_explicit" value="1">` : ""}
              <input type="hidden" name="year" value="${sessionState.year}">
              <input type="hidden" name="community_selected" value="${sessionState.communitySelected ? "1" : "0"}">
              <input type="hidden" name="page" value="${sessionState.currentPage ?? 1}">
              ${sessionState.studentCutoff !== null ? `<input type="hidden" name="cutoff" value="${sessionState.studentCutoff}">` : ""}
              <button type="submit"
                 class="btn-action btn-remove-shortlist"
                 style="font-size: 0.78rem; padding: 3px 8px; min-height: 40px; border: 1px solid #fca5a5; color: #b91c1c; background: #fff; cursor: pointer; border-radius: 4px; white-space: nowrap;"
                 aria-label="${t("விருப்பப் பட்டியலிலிருந்து நீக்கு", "Remove from shortlist")}">
                ${t("நீக்கு ✕", "Remove ✕")}
              </button>
            </form>
          </div>
        `
            : `
          <form method="POST" action="/m5-guidance" class="shortlist-toggle-form" style="margin: 0;">
            <input type="hidden" name="tab" value="comparison">
            <input type="hidden" name="lang" value="${lang}">
            <input type="hidden" name="shortlist" value="${esc(nextShortlist)}">
            <input type="hidden" name="searched" value="1">
            <input type="hidden" name="q" value="${esc(sessionState.query)}">
            <input type="hidden" name="type" value="${esc(sessionState.typeFilter)}">
            <input type="hidden" name="district" value="${esc(sessionState.districtFilter)}">
            <input type="hidden" name="college" value="${esc(sessionState.collegeFilter)}">
            <input type="hidden" name="branch" value="${esc(sessionState.branchFilter)}">
            <input type="hidden" name="sort" value="${esc(sessionState.sortOption)}">
            ${sessionState.onlyAvailable ? `<input type="hidden" name="only_available" value="1">` : ""}
            <input type="hidden" name="quota" value="${sessionState.quota}">
            <input type="hidden" name="community" value="${sessionState.community}">
            <input type="hidden" name="round" value="${sessionState.round}">
            ${sessionState.roundExplicit ? `<input type="hidden" name="round_explicit" value="1">` : ""}
            <input type="hidden" name="year" value="${sessionState.year}">
            <input type="hidden" name="community_selected" value="${sessionState.communitySelected ? "1" : "0"}">
            <input type="hidden" name="page" value="${sessionState.currentPage ?? 1}">
            ${sessionState.studentCutoff !== null ? `<input type="hidden" name="cutoff" value="${sessionState.studentCutoff}">` : ""}
            <button type="submit"
               class="btn-action btn-primary"
               style="white-space: nowrap; min-height: 36px; padding: 6px 12px;"
               aria-label="${t("விருப்பப் பட்டியலில் சேர் (கைமுறை வரிசைப்படுத்தல்)", "Add to manual shortlist")}">
              ${t("+ தேர்வு", "+ Add")}
            </button>
          </form>
        `
        }
      </td>
    </tr>
  `;
}

interface MentorPanelInput {
  readonly idPrefix: "shortlist" | "comparison" | "ai";
  readonly lang: SupportedLanguage;
  readonly intent:
    | "EXPLAIN_SELECTED_RESULT"
    | "COMPARE_SELECTED_OPTIONS"
      | "EXPLAIN_SHORTLIST"
      | "GENERAL_GUIDANCE";
  readonly activePage: "shortlist" | "guidance";
  readonly contextIds: readonly string[];
  readonly shortlistIds: readonly string[];
  readonly year: number;
  readonly round: AllotmentRoundOrAll;
  readonly community: CommunityCategory;
  readonly quota: QuotaStream;
  readonly hasHeldOrNoData: boolean;
  readonly contextSummaryLabel: string;
}

function renderMentorPanel(input: MentorPanelInput): string {
  const mentorConfig = resolveMentorConfig();
  if (!mentorConfig.enabled) return "";

  const {
    idPrefix,
    lang,
    intent,
    activePage,
    contextIds,
    shortlistIds,
    year,
    round,
    community,
    quota,
    hasHeldOrNoData,
    contextSummaryLabel,
  } = input;
  const t = (taStr: string, enStr: string) => (lang === "ta" ? taStr : enStr);
  const stagingModeLabel = t("AI உதவி வழிகாட்டி", "Optional AI Guide");

  const summaryTitle =
    idPrefix === "ai"
      ? t("AI வழிகாட்டல் — உங்கள் கேள்வியைக் கேளுங்கள்", "AI Guidance — Ask your question")
      : idPrefix === "shortlist"
      ? t("AI உதவி விளக்கம் — என் பட்டியலை எளிய தமிழில் விளக்கவும்", "AI-assisted explanation — Explain my shortlist")
      : t("AI உதவி விளக்கம் — தேர்ந்தெடுத்த முடிவுகளை எளிய தமிழில் விளக்கவும்", "AI-assisted explanation — Explain selected results");

  const roundLabel = round === "ALL" ? t("அனைத்து சுற்று", "All Rounds") : round.replace("_", " ");
  const quotaLabel = quota === "GOVT_SCHOOL_7_5" ? t("7.5% அரசுப் பள்ளி", "7.5% Govt School") : t("பொது", "General");
  const heldLabel = hasHeldOrNoData
    ? `<span class="mentor-chip">${esc(t("தரவு இல்லை / நிறுத்தி வைக்கப்பட்டது", "Held / No historical data"))}</span>`
    : "";

  const quickPrompts =
    idPrefix === "ai"
      ? [
          t("பொறியியல் என்றால் என்ன, இதில் என்ன கற்கலாம்?", "What is engineering, and what might students learn?"),
          t("பொருட்களை உருவாக்குவது பிடிக்கும்; எந்தப் பிரிவுகளை ஆராயலாம்?", "I like making things; what branches could I explore?"),
        ]
      : idPrefix === "shortlist"
      ? [
          t("இந்த முடிவை விளக்கவும்", "Explain this"),
          t("தேர்ந்தெடுத்த விருப்பங்களை ஒப்பிடவும்", "Compare selected options"),
          t("என் பெற்றோருக்கு இதை எப்படி விளக்குவது?", "Explain to parent"),
          t("ஏன் தரவு இல்லை?", "Why no data?"),
          t("Upward Movement எனக்கு உதவுமா?", "How does Upward Movement work?"),
        ]
      : [
          t("பொறியியல் என்றால் என்ன, இதில் என்ன கற்கலாம்?", "What is engineering, and what might students learn?"),
          t("பொருட்களை உருவாக்குவது பிடிக்கும்; எந்தப் பிரிவுகளை ஆராயலாம்?", "I like making things; what branches could I explore?"),
          t("இது ஏன் காட்டப்படுகிறது?", "Why is this shown?"),
          t("என் பெற்றோருக்கு எளிமையாக விளக்கவும்", "Explain to parent"),
        ];

  const payloadBase = {
    ...(idPrefix === "ai" ? { m9Mode: true } : {}),
    intent,
    activePage,
    language: lang,
    year,
    round,
    community,
    quota,
    contextIds: contextIds.slice(0, 6),
    shortlistIdsInOrder: shortlistIds.slice(0, 6),
  };

  const qId = `mentor-${idPrefix}-q`;
  const submitId = `mentor-${idPrefix}-submit`;
  const resetId = `mentor-${idPrefix}-reset`;
  const threadId = `mentor-${idPrefix}-thread`;
  const outId = `mentor-${idPrefix}-out`;
  const actionsId = `mentor-${idPrefix}-actions`;
  const turnId = `mentor-${idPrefix}-turn`;
  const discoveryId = `mentor-${idPrefix}-discovery`;
  const filtersId = `mentor-${idPrefix}-filters`;

  const turnLimit = idPrefix === "ai" ? 8 : 3;
  const resetLabelDefault = esc(idPrefix === "ai" ? t("8 கேள்விகள் வரை", "Up to 8 turns") : t("3 கேள்விகள் வரை", "Up to 3 follow-ups"));
  const sendLabel = esc(t("விளக்கவும் →", "Ask Mentor →"));
  const sendingLabel = esc(t("அனுப்புகிறது...", "Sending..."));
  const emptyMsg = esc(t("தயவுசெய்து உங்கள் கேள்வியை உள்ளிடவும்.", "Please enter your question first."));
  const loadingMsg = esc(t("விளக்கம் தயாராகிறது...", "Preparing explanation..."));
  const slowMsg = esc(t("இன்னும் சில வினாடிகள் காத்திருக்கவும்...", "Still working — thanks for waiting..."));
  const verySlowMsg = esc(t("தொடர்பு மெதுவாக உள்ளது; பதிலைச் சரிபார்க்கிறது...", "Taking longer than usual; still checking..."));
  const timeoutMsg = esc(t("பதில் வர அதிக நேரம் ஆனது. உங்கள் கேள்வி பாதுகாக்கப்பட்டுள்ளது — மீண்டும் முயற்சிக்கவும்.", "The request took too long. Your question is kept below — please try again."));
  const errorMsg = esc(t("தற்போது விளக்கம் கிடைக்கவில்லை. கீழே உள்ள அதிகாரப்பூர்வத் தரவைப் பார்க்கவும்.", "Explanation unavailable right now. Please refer to the governed data on this page."));
  const retryLabel = esc(t("மீண்டும் முயற்சி", "Try again"));
  const guideLabel = esc(t("கலந்தாய்வு வழிகாட்டிக்குச் செல் →", "Go to Counselling Guide →"));
  const youLabel = esc(t("நீங்கள்", "You"));
  const aiLabel = esc(t("AI உதவி விளக்கம்", "AI-assisted grounded explanation"));
  const aiGovernedLabel = esc(t("AI புரிதல் · சரிபார்க்கப்பட்ட தரவு", "AI-understood, governed-data answer"));
  const clarificationLabel = esc(t("தெளிவுபடுத்தல் / வரம்பு", "Clarification or limitation"));
  const canonicalLabel = esc(t("சரிபார்க்கப்பட்ட பொது வழிகாட்டல்", "Reviewed guidance (not AI)"));
  const reviewedEducationalLabel = esc(t("சரிபார்க்கப்பட்ட கல்வி விளக்கம் (AI அல்ல)", "Reviewed educational explanation (not AI)"));
  const deterministicLabel = esc(t("அதிகாரப்பூர்வ தரவு வழிகாட்டல் (AI அல்ல)", "Verified directory guidance (not AI)"));
  const fallbackLabel = esc(t("காப்புத் தகவல் குறிப்பு (AI பதில் அல்ல)", "Fallback summary (not live AI)"));
  const detailsLabel = esc(t("ஆதாரம் & நிபந்தனைகள்", "Sources & limitations"));
  const limitReachedMsg = esc(idPrefix === "ai" ? t("8 கேள்விகள் முடிந்தன. புதிய உரையாடலைத் தொடங்கவும்.", "8-turn limit reached. Reset to start a new conversation.") : t("இந்தத் தலைப்பில் 3 கேள்விகள் முடிந்தன. தொடர “புதிய தலைப்பு” பொத்தானை அழுத்தவும்.", "3-question limit reached for this topic. Press “Reset Topic” to start a new question."));

  const resetJs =
    `(function(){` +
    `window.__mentorResetNext=true;` +
    `if(window.__mentorAbort_${idPrefix}){try{window.__mentorAbort_${idPrefix}.abort('reset');}catch(e){}window.__mentorAbort_${idPrefix}=null;}` +
    `(window.__mentorTimers_${idPrefix}||[]).forEach(function(t){clearTimeout(t);});window.__mentorTimers_${idPrefix}=[];` +
    `window.__mentorLastReq_${idPrefix}=null;window.__mentorRetryReq_${idPrefix}=null;` +
    (idPrefix === "ai" ? `window.__m9Epoch=(window.__m9Epoch||0)+1;window.__m9LastTurn=0;window.__m9Preferences=null;if(window.__renderM9Discovery)window.__renderM9Discovery(null);if(window.__renderM9Filters)window.__renderM9Filters(null);var qp=document.getElementById('mentor-${idPrefix}-quick');if(qp){qp.innerHTML='';qp.style.display='none';}var stBox=document.getElementById('mentor-ai-starters');if(stBox)stBox.style.display='flex';var clBox=document.getElementById('mentor-ai-clarify');if(clBox){clBox.style.display='none';clBox.innerHTML='';}var exBox=document.getElementById('mentor-ai-explorer');if(exBox){exBox.open=false;exBox.querySelectorAll('details').forEach(function(cd){cd.open=false;});}document.querySelectorAll('[data-m9-pref]').forEach(function(e){e.value='';});window.__m9ResetPromise=fetch('/api/mentor/explain',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({m9Mode:true,resetTopic:true})});` : ``) +
    `window.__mentorPending_${idPrefix}=false;` +
    `document.querySelectorAll('#mentor-${idPrefix}-quick button, #mentor-ai-starters button, #mentor-ai-explorer button').forEach(function(pb){pb.disabled=false;pb.removeAttribute('aria-disabled');pb.style.opacity='';});` +
    `var q=document.getElementById('${qId}');` +
    `var sub=document.getElementById('${submitId}');` +
    `var th=document.getElementById('${threadId}');` +
    `var out=document.getElementById('${outId}');` +
    `var act=document.getElementById('${actionsId}');` +
    `var turnEl=document.getElementById('${turnId}');` +
    `if(q)q.value='';` +
    `if(sub){sub.disabled=false;sub.classList.remove('is-sending');sub.setAttribute('aria-label','${sendLabel}');sub.setAttribute('title','${sendLabel}');sub.removeAttribute('aria-busy');}` +
    `if(th)th.innerHTML='';` +
    `if(out){out.innerHTML='';out.removeAttribute('aria-busy');}` +
    `if(act)act.innerHTML='';` +
    `if(turnEl)turnEl.textContent='${resetLabelDefault}';` +
    `})();`;

  const onSubmitJs =
    `(function(){` +
    `if(window.__mentorPending_${idPrefix})return;` +
    `var q=document.getElementById('${qId}');` +
    `var sub=document.getElementById('${submitId}');` +
    `var th=document.getElementById('${threadId}');` +
    `var out=document.getElementById('${outId}');` +
    `var turnEl=document.getElementById('${turnId}');` +
    `var actBox=document.getElementById('${actionsId}');` +
    `if(!out)return;` +
    `var retrySnap=window.__mentorRetryReq_${idPrefix};window.__mentorRetryReq_${idPrefix}=null;` +
    `var txt=retrySnap?retrySnap.question:(q?q.value.trim():'');` +
    `if(!txt){if(th){while(out.firstChild){if(out.firstChild.classList&&(out.firstChild.classList.contains('mentor-msg-user')||out.firstChild.classList.contains('mentor-msg-bot')))th.appendChild(out.firstChild);else out.removeChild(out.firstChild);}}out.textContent='${emptyMsg}';if(q)q.focus();return;}` +
    `if(retrySnap&&q&&!q.value.trim()){q.value=txt;}` +
    `window.__mentorPending_${idPrefix}=true;` +
    `function setQuickDisabled(dis){document.querySelectorAll('#mentor-${idPrefix}-quick button, #mentor-ai-starters button, #mentor-ai-explorer button').forEach(function(pb){pb.disabled=dis;if(dis){pb.setAttribute('aria-disabled','true');pb.style.opacity='0.6';}else{pb.removeAttribute('aria-disabled');pb.style.opacity='';}});}` +
    `function clearTimers(){(window.__mentorTimers_${idPrefix}||[]).forEach(function(t){clearTimeout(t);});window.__mentorTimers_${idPrefix}=[];}` +
    `clearTimers();setQuickDisabled(true);` +
    `if(sub){sub.disabled=true;sub.classList.add('is-sending');sub.setAttribute('aria-label','${sendingLabel}');sub.setAttribute('title','${sendingLabel}');sub.setAttribute('aria-busy','true');}` +
    (idPrefix === "ai" ? `var vst=document.getElementById('mentor-ai-voice-status');if(vst){vst.textContent='';vst.style.display='none';vst.className='mentor-voice-status';}` : ``) +
    `if(th){while(out.firstChild){if(out.firstChild.classList&&(out.firstChild.classList.contains('mentor-msg-user')||out.firstChild.classList.contains('mentor-msg-bot')))th.appendChild(out.firstChild);else out.removeChild(out.firstChild);}}` +
    `out.setAttribute('aria-busy','true');out.innerHTML='';` +
    `var lb=document.createElement('span');lb.className='mentor-loading-box';` +
    `var sp=document.createElement('span');sp.className='mentor-spinner';sp.setAttribute('aria-hidden','true');lb.appendChild(sp);` +
    `var loadTxt=document.createElement('span');loadTxt.textContent='${loadingMsg}';lb.appendChild(loadTxt);out.appendChild(lb);` +
    `window.__mentorTimers_${idPrefix}=[setTimeout(function(){if(window.__mentorPending_${idPrefix}&&loadTxt)loadTxt.textContent='${slowMsg}';},4500),setTimeout(function(){if(window.__mentorPending_${idPrefix}&&loadTxt)loadTxt.textContent='${verySlowMsg}';},9500)];` +
    `var req=retrySnap?Object.assign({},retrySnap):Object.assign({},${esc(JSON.stringify(payloadBase))},{question:txt,resetTopic:!!window.__mentorResetNext});` +
    (idPrefix === "ai" ? `if(!retrySnap&&window.__m9Preferences)req.explicitPreferences=window.__m9Preferences;` : ``) +
    `window.__mentorLastReq_${idPrefix}=req;` +
    `var ac=typeof AbortController!=='undefined'?new AbortController():null;window.__mentorAbort_${idPrefix}=ac;` +
    `var timedOut=false;` +
    `var timeoutId=ac?setTimeout(function(){timedOut=true;try{ac.abort('timeout');}catch(e){}},22000):null;` +
    `function showRecovery(msgText){` +
    `clearTimers();if(timeoutId)clearTimeout(timeoutId);out.removeAttribute('aria-busy');out.innerHTML='';` +
    `var box=document.createElement('p');box.className='mentor-status-msg';box.setAttribute('role','alert');` +
    `var p=document.createElement('span');p.textContent=msgText+' ';box.appendChild(p);` +
    `var rb=document.createElement('button');rb.type='button';rb.className='btn-action';rb.style.cssText='font-size:0.78rem;padding:0.25rem 0.6rem;min-height:44px;margin-right:6px;border:1px solid #0f766e;color:#0f766e;background:#fff;';rb.textContent='${retryLabel}';` +
    `rb.onclick=function(){if(sub&&!sub.disabled){window.__mentorRetryReq_${idPrefix}=window.__mentorLastReq_${idPrefix};sub.click();}};box.appendChild(rb);` +
    `var gl=document.createElement('a');gl.href='?tab=counselling&lang=${lang}&shortlist=${esc(shortlistIds.join(","))}';gl.style.cssText='font-size:0.8rem;font-weight:700;color:#0f766e;';gl.textContent='${guideLabel}';box.appendChild(gl);` +
    `out.appendChild(box);` +
    `}` +
    (idPrefix === "ai" ? `var epoch=window.__m9Epoch||0;Promise.resolve(window.__m9ResetPromise).then(function(){return ` : ``) +
    `fetch('/api/mentor/explain',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(req),signal:ac?ac.signal:undefined})` +
    (idPrefix === "ai" ? `;})` : ``) +
    `.then(function(r){return r.json().then(function(j){return{ok:r.ok,data:j};}).catch(function(){return{ok:false,data:null};});})` +
    `.then(function(res){` +
    (idPrefix === "ai" ? `if(epoch!==(window.__m9Epoch||0))return;` : ``) +
    `clearTimers();if(timeoutId)clearTimeout(timeoutId);window.__mentorAbort_${idPrefix}=null;` +
    `window.__mentorPending_${idPrefix}=false;setQuickDisabled(false);out.removeAttribute('aria-busy');` +
    `if(sub){sub.disabled=false;sub.classList.remove('is-sending');sub.setAttribute('aria-label','${sendLabel}');sub.setAttribute('title','${sendLabel}');sub.removeAttribute('aria-busy');}` +
    `var d=res.data;` +
    (idPrefix === "ai" ? `if(d&&d.conversationState&&d.conversationState.preferences){var prefs=d.conversationState.preferences;window.__m9Preferences=null;document.querySelectorAll('[data-m9-pref]').forEach(function(e){e.value=prefs[e.getAttribute('data-m9-pref')]||'';});}` : ``) +
    `if(!res.ok||!d||d.status==='error'||typeof d.reply!=='string'){showRecovery((d&&typeof d.reply==='string'&&d.reply)||'${errorMsg}');return;}` +
    `window.__mentorResetNext=false;window.__mentorLastReq_${idPrefix}=null;` +
    `out.innerHTML='';` +
    (idPrefix === "ai" ? `if(d.conversationState){if((window.__m9LastTurn||0)>0&&d.conversationState.turnCount===1&&!req.resetTopic){if(th)th.innerHTML='';var expired=document.createElement('p');expired.textContent='${esc(t("முந்தைய உரையாடல் காலாவதியானது. புதிய உரையாடல் தொடங்கியது.", "Your previous session expired. A new conversation has started."))}';out.appendChild(expired);}window.__m9LastTurn=d.conversationState.turnCount;}` : ``) +
    `if(q)q.value='';` +
    `var uDiv=document.createElement('div');uDiv.className='mentor-msg-user';` +
    `var uStrong=document.createElement('strong');uStrong.style.cssText='display:block;font-size:0.74rem;color:#0f766e;margin-bottom:2px;';uStrong.textContent='${youLabel}';uDiv.appendChild(uStrong);` +
    `var uSpan=document.createElement('span');uSpan.textContent=txt;uDiv.appendChild(uSpan);` +
    `out.appendChild(uDiv);` +
    `var isFb=(d.responseStatus==='FALLBACK'||d.validationResult==='FALLBACK'||Boolean(d.fallbackSource));` +
    `var isClarif=(!isFb&&(d.responseStatus==='CLARIFICATION_REQUIRED'||d.responseStatus==='BLOCKED'));` +
    `var isExt=(!isFb&&!isClarif&&d.explanationSource==='EXTERNAL_PROVIDER'&&d.provider&&d.provider!=='none');` +
    `var isAiInterp=(!isFb&&!isClarif&&!isExt&&Boolean(d.adaptiveTelemetry&&d.adaptiveTelemetry.interpretation&&d.adaptiveTelemetry.interpretation.invoked));` +
    `var isReviewedEdu=(!isFb&&!isClarif&&!isExt&&!isAiInterp&&d.explanationSource==='REVIEWED_EDUCATIONAL');` +
    `var isCanon=(!isFb&&!isClarif&&!isExt&&!isAiInterp&&!isReviewedEdu&&(d.responseStatus==='CANONICAL'||d.explanationSource==='CANONICAL'||d.route==='CANONICAL_REVIEWED'));` +
    `var isDet=(!isFb&&!isClarif&&!isExt&&!isAiInterp&&!isCanon&&(d.responseStatus==='DETERMINISTIC'||d.explanationSource==='DETERMINISTIC'||d.route==='DETERMINISTIC'||d.provider==='none'));` +
    `var botCls=isFb?' is-fallback':isClarif?' is-clarification':(isCanon||isReviewedEdu)?' is-reviewed':(isDet||isAiInterp||!isExt)?' is-deterministic':'';` +
    `var badgeTxt=isFb?'${fallbackLabel}':isClarif?'${clarificationLabel}':isExt?'${aiLabel}':isAiInterp?'${aiGovernedLabel}':isReviewedEdu?'${reviewedEducationalLabel}':isCanon?'${canonicalLabel}':'${deterministicLabel}';` +
    `var bDiv=document.createElement('div');bDiv.className='mentor-msg-bot'+botCls;` +
    `var tag=document.createElement('span');tag.className='mentor-msg-tag';tag.textContent=badgeTxt;bDiv.appendChild(tag);` +
    `if(Array.isArray(d.evidenceCategories)&&d.evidenceCategories.length){var ev=document.createElement('div');ev.className='mentor-evidence-categories';ev.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 7px;';var evLabels={VERIFIED:'${esc(t("உறுதிப்படுத்தப்பட்ட தகவல்", "Verified facts"))}',GENERAL_GUIDANCE:'${esc(t("பொதுவான வழிகாட்டல்; கல்லூரிக்கான உறுதிப்படுத்தப்பட்ட தகவல் அல்ல", "General guidance; not a verified college-specific fact"))}',UNKNOWN:'${esc(t("கல்லூரி சார்ந்த விவரத்தைச் சரிபார்க்கவும்", "College-specific details need verification"))}'};d.evidenceCategories.forEach(function(c){if(!evLabels[c])return;var chip=document.createElement('span');chip.textContent=evLabels[c];chip.style.cssText='font-size:0.69rem;line-height:1.25;padding:3px 7px;border-radius:999px;background:#f1f5f4;color:#38534e;border:1px solid #d6e5e1;';ev.appendChild(chip);});if(ev.childNodes.length)bDiv.appendChild(ev);}` +
    `if(d.presentation){var pr=d.presentation;var addText=function(parent,tag,value,cls){var el=document.createElement(tag);if(cls)el.className=cls;el.textContent=String(value||'');parent.appendChild(el);return el;};var addLink=function(parent,url,label){if(typeof url!=='string'||!url.startsWith('https://'))return;try{var parsed=new window.URL(url);if(parsed.protocol!=='https:')return;}catch(_){return;}var a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=String(label||url);parent.appendChild(a);};var cleanMd=function(s){return String(s||'').replace(/^[ \\t]*#{1,6}[ \\t]+/gm,'').replace(/\\*\\*([^*]+)\\*\\*/g,'$1').replace(/(^|[\\s(])\\*([^*\\n]{1,60})\\*(?=[\\s.,;:!?)]|$)/g,'$1$2').trim();};var buildHistTable=function(hObj){var allRows=Array.isArray(hObj.rows)?hObj.rows:[];var pageSize=10;var totalRowsCount=typeof hObj.totalRecords==='number'?hObj.totalRecords:allRows.length;var totalCollegesCount=typeof hObj.totalColleges==='number'?hObj.totalColleges:0;var wrap=document.createElement('div');if(allRows.length===0)return wrap;var ht=document.createElement('table');ht.className='mentor-compact-table';var headers=['${esc(t("ஆண்டு","Year"))}','${esc(t("பிரிவு","Cat"))}','${esc(t("சுற்று","Round"))}','${esc(t("மதிப்பெண்","Mark"))}'];var renderHistRows=function(slice){ht.innerHTML='';var lastGroup='';var hh=document.createElement('tr');headers.forEach(function(v){addText(hh,'th',v);});ht.appendChild(hh);slice.forEach(function(row){var groupKey=[row.collegeLabel,row.programmeLabel].filter(Boolean).join(' — ');if(groupKey&&groupKey!==lastGroup){lastGroup=groupKey;var gtr=document.createElement('tr');var gtd=addText(gtr,'td',groupKey,'mentor-compact-group');gtd.colSpan=4;ht.appendChild(gtr);}var tr=document.createElement('tr');[row.year,row.category,row.round,row.value].forEach(function(v){addText(tr,'td',v);});ht.appendChild(tr);});};if(allRows.length>pageSize){var curPage=0;var showAllRows=false;var totalPages=Math.ceil(allRows.length/pageSize);var metaBar=document.createElement('p');metaBar.className='mentor-hist-meta';wrap.appendChild(metaBar);wrap.appendChild(ht);var nav=document.createElement('div');nav.className='mentor-hist-pagination';var prevBtn=document.createElement('button');prevBtn.type='button';prevBtn.className='mentor-page-btn';prevBtn.textContent='${esc(t("← முந்தைய", "← Previous"))}';prevBtn.setAttribute('aria-label','${esc(t("முந்தைய பக்கம்", "Previous page"))}');var pageInfo=document.createElement('span');pageInfo.className='mentor-page-status';var nextBtn=document.createElement('button');nextBtn.type='button';nextBtn.className='mentor-page-btn';nextBtn.textContent='${esc(t("அடுத்து →", "Next →"))}';nextBtn.setAttribute('aria-label','${esc(t("அடுத்த பக்கம்", "Next page"))}');var allBtn=document.createElement('button');allBtn.type='button';allBtn.className='mentor-page-btn';var updateHistView=function(){var start=showAllRows?0:curPage*pageSize;var end=showAllRows?allRows.length:Math.min(allRows.length,start+pageSize);renderHistRows(allRows.slice(start,end));var colTxt=totalCollegesCount>1?('${esc(t(" · ", " across "))}'+totalCollegesCount+'${esc(t(" கல்லூரிகள்", " colleges"))}'):'';metaBar.textContent=showAllRows?('${esc(t("மொத்தம் ", "Showing all "))}'+allRows.length+'${esc(t(" பதிவுகள்", " records"))}'+colTxt):('${esc(t("பதிவுகள் ", "Showing "))}'+(start+1)+'–'+end+'${esc(t(" / ", " of "))}'+totalRowsCount+'${esc(t("", " records"))}'+colTxt);pageInfo.textContent=showAllRows?'${esc(t("அனைத்தும்", "All shown"))}':((curPage+1)+' / '+totalPages);prevBtn.disabled=showAllRows||curPage<=0;nextBtn.disabled=showAllRows||curPage>=totalPages-1;allBtn.textContent=showAllRows?'${esc(t("பக்கங்களாகப் பார்", "Show pages"))}':'${esc(t("அனைத்தையும் காட்டு", "Show all"))} ('+allRows.length+')';};prevBtn.onclick=function(){if(curPage>0){curPage--;updateHistView();}};nextBtn.onclick=function(){if(curPage<totalPages-1){curPage++;updateHistView();}};allBtn.onclick=function(){showAllRows=!showAllRows;updateHistView();};nav.appendChild(prevBtn);nav.appendChild(pageInfo);nav.appendChild(nextBtn);nav.appendChild(allBtn);wrap.appendChild(nav);updateHistView();}else{renderHistRows(allRows);wrap.appendChild(ht);}return wrap;};var renderNarrativeBlock=function(parent,rawText,collapseThreshold,clsName){var txt=cleanMd(rawText);if(!txt)return;var paras=txt.split(/\\n+/).filter(Boolean);if(!paras.length)return;if(collapseThreshold&&txt.length>collapseThreshold&&paras.length>1){addText(parent,'p',paras[0]);var ndet=document.createElement('details');ndet.className=clsName||'mentor-comparison-narrative';addText(ndet,'summary','${esc(t("முழு விளக்கத்தைப் பார்","Show full explanation"))}');paras.slice(1).forEach(function(pa){addText(ndet,'p',pa);});parent.appendChild(ndet);}else if(clsName){var nwrap=document.createElement('div');nwrap.className=clsName;paras.forEach(function(pa){addText(nwrap,'p',pa);});parent.appendChild(nwrap);}else{paras.forEach(function(pa){addText(parent,'p',pa);});}};addText(bDiv,'div',pr.title,'mentor-card-head');if(pr.summary&&String(pr.summary).trim()){addText(bDiv,'p',cleanMd(pr.summary));}if(pr.kind==='historical_table'){if(typeof pr.narrative==='string'&&pr.narrative.trim()){var narrTxt=pr.privacyNote?pr.narrative.replace(pr.privacyNote,'').trim():pr.narrative;if(narrTxt)renderNarrativeBlock(bDiv,narrTxt,420,'mentor-comparison-narrative');}addText(bDiv,'p',[pr.subjectLabel,pr.quotaLabel,pr.yearsLabel,pr.scopeDisclosure].filter(Boolean).join(' · '));if(pr.privacyNote){addText(bDiv,'p',pr.privacyNote,'mentor-status-msg');}bDiv.appendChild(buildHistTable(pr));}else if(pr.kind==='comparison_factors'){if(typeof pr.narrative==='string'&&pr.narrative.trim()){renderNarrativeBlock(bDiv,pr.narrative,420,'mentor-comparison-narrative');}var grid=document.createElement('table');grid.className='mentor-factor-grid';var head=document.createElement('thead');var gh=document.createElement('tr');addText(gh,'th','${esc(t("காரணி","Factor"))}');(pr.options||[]).forEach(function(o){var th=addText(gh,'th',o.label);if(o.badge){th.appendChild(document.createTextNode(' '));addText(th,'span',o.badge,'mentor-ev-badge');}});head.appendChild(gh);grid.appendChild(head);var body=document.createElement('tbody');(pr.factors||[]).forEach(function(f){var tr=document.createElement('tr');addText(tr,'th',f.factor);(f.values||[]).forEach(function(v,index){var td=document.createElement('td');td.setAttribute('data-option',(pr.options||[])[index]?(pr.options||[])[index].label:'');addText(td,'span',v.text);var statusLabels={verified:'${esc(t("சரிபார்க்கப்பட்டது","Verified"))}',reported:'${esc(t("அறிவிக்கப்பட்டது","Reported"))}',unknown:'${esc(t("தெரியவில்லை","Unknown"))}',held:'${esc(t("நிறுத்திவைக்கப்பட்டது","Held"))}',expired:'${esc(t("காலாவதியானது","Expired"))}'};addText(td,'span',statusLabels[v.status]||v.status,'mentor-ev-badge mentor-ev-badge--'+v.status);tr.appendChild(td);});body.appendChild(tr);});grid.appendChild(body);bDiv.appendChild(grid);if(pr.supportingHistory&&Array.isArray(pr.supportingHistory.rows)&&pr.supportingHistory.rows.length){var shDet=document.createElement('details');shDet.className='mentor-comparison-narrative';addText(shDet,'summary','${esc(t("முந்தைய ஒதுக்கீட்டுப் பதிவுகளைப் பார்","View supporting historical records"))} ('+(pr.supportingHistory.totalRecords||pr.supportingHistory.rows.length)+')');addText(shDet,'p',[pr.supportingHistory.subjectLabel,pr.supportingHistory.quotaLabel,pr.supportingHistory.yearsLabel,pr.supportingHistory.scopeDisclosure].filter(Boolean).join(' · '));shDet.appendChild(buildHistTable(pr.supportingHistory));bDiv.appendChild(shDet);}if(Array.isArray(pr.tradeOffs)&&pr.tradeOffs.length)pr.tradeOffs.forEach(function(item){addText(bDiv,'p',item);});(pr.options||[]).forEach(function(o){addLink(bDiv,o.officialUrl,o.label);});}else if(pr.kind==='awareness_cards'){var list=document.createElement('div');list.className='mentor-portal-list';(pr.cards||[]).forEach(function(c){var card=document.createElement('div');card.className='mentor-portal-card';addText(card,'strong',c.title);addText(card,'span',c.accessBadge,'mentor-ev-badge');addText(card,'p',c.subtitle);addLink(card,c.officialUrl,c.title);list.appendChild(card);});bDiv.appendChild(list);}else if(pr.kind==='guided_explanation'){var gPts=Array.isArray(pr.points)?pr.points:[];if(gPts.length>6){gPts.slice(0,2).forEach(function(pt){addText(bDiv,'p',cleanMd(pt));});var gDet=document.createElement('details');gDet.className='mentor-comparison-narrative';addText(gDet,'summary','${esc(t("மேலும் விவரங்களைப் பார்","Show more details"))}');gPts.slice(2).forEach(function(pt){var cleanPt=cleanMd(String(pt||'').replace(/^\\s*(?:[•▪▫‣◦●○]|[-*–—])+\\s+/,''));if(cleanPt)addText(gDet,'p',cleanPt);});bDiv.appendChild(gDet);}else{gPts.forEach(function(point){var cleanPt=cleanMd(String(point||'').replace(/^\\s*(?:[•▪▫‣◦●○]|[-*–—])+\\s+/,''));if(cleanPt)addText(bDiv,'p',cleanPt);});}}if(pr.kind!=='comparison_factors'&&pr.kind!=='historical_table'&&typeof pr.narrative==='string'&&pr.narrative.trim()){renderNarrativeBlock(bDiv,pr.narrative,0);}if(pr.caveat&&(!pr.summary||String(pr.summary).indexOf(String(pr.caveat).slice(0,24))===-1))addText(bDiv,'p',pr.caveat);(pr.unknowns||[]).forEach(function(v){addText(bDiv,'p',v);});if(Array.isArray(pr.unknownDetails)&&pr.unknownDetails.length){var uDet=document.createElement('details');uDet.className='mentor-comparison-narrative';addText(uDet,'summary','${esc(t("விடுபட்ட பதிவுகளின் விவரங்கள்","View missing-data details"))} ('+pr.unknownDetails.length+')');pr.unknownDetails.forEach(function(line){addText(uDet,'p',line);});bDiv.appendChild(uDet);}if(pr.nextStep)addText(bDiv,'p',pr.nextStep);}else{d.reply.split(/\\n+/).filter(Boolean).forEach(function(para){var p=document.createElement('p');p.textContent=para;bDiv.appendChild(p);});}` +
    `if((d.presentation&&Array.isArray(d.presentation.sources)&&d.presentation.sources.length)||d.provenance||(d.officialEscalation&&d.officialEscalation.explanation)){` +
    `var det=document.createElement('details');det.className='mentor-sources-drawer';` +
    `var sum=document.createElement('summary');sum.textContent='${detailsLabel}';det.appendChild(sum);` +
    `if(d.presentation&&Array.isArray(d.presentation.sources)){d.presentation.sources.forEach(function(src){var line=document.createElement('p');line.textContent=[src.title,src.locator,src.authority,src.cycle].filter(Boolean).join(' · ');det.appendChild(line);if(Array.isArray(src.locators)&&src.locators.length>1){var ldet=document.createElement('details');var lsum=document.createElement('summary');lsum.textContent='${esc(t("பக்கக் குறிப்புகளைப் பார்","Show individual locators"))} ('+src.locators.length+')';ldet.appendChild(lsum);var lp=document.createElement('p');lp.textContent=src.locators.join(', ');ldet.appendChild(lp);det.appendChild(ldet);}if(typeof src.url==='string'&&src.url.startsWith('https://')){try{var u=new window.URL(src.url);if(u.protocol==='https:'){var a=document.createElement('a');a.href=src.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=src.url;det.appendChild(a);}}catch(_){}}});}` +
    `if(d.provenance){var pp=document.createElement('p');pp.textContent=d.provenance;det.appendChild(pp);}` +
    `if(d.officialEscalation&&d.officialEscalation.explanation){var ep=document.createElement('p');ep.textContent=d.officialEscalation.explanation;det.appendChild(ep);}` +
    `bDiv.appendChild(det);}` +
    `out.appendChild(bDiv);` +
    (idPrefix === "ai" ? `if(window.__renderM9Filters)window.__renderM9Filters(d.m9Effective||null);if(window.__renderM9Discovery)window.__renderM9Discovery(d.m9Effective&&d.m9Effective.intent==='EDUCATIONAL_EXPLORATION'?(d.discovery||null):(d.discovery&&d.discovery.status==='READY'?d.discovery:null));var stBox=document.getElementById('mentor-ai-starters');if(stBox)stBox.style.display='none';var exBox=document.getElementById('mentor-ai-explorer');if(exBox){exBox.open=false;exBox.querySelectorAll('details').forEach(function(cd){cd.open=false;});}var clBox=document.getElementById('mentor-ai-clarify');if(clBox){clBox.style.display='none';clBox.innerHTML='';}var qp=document.getElementById('mentor-${idPrefix}-quick');if(qp){var fups=(d.suggestedFollowUps||[]).slice(0,3);var tc=d.conversationState&&typeof d.conversationState.turnCount==='number'?d.conversationState.turnCount:0;if(tc>=8||fups.length===0){qp.innerHTML='';qp.style.display='none';}else{qp.innerHTML='';var fl=document.createElement('div');fl.className='se03-followups-label';fl.textContent='${esc(t("அடுத்து நீங்கள் கேட்கலாம்", "You can also ask"))}';qp.appendChild(fl);fups.forEach(function(pt){var pb=document.createElement('button');pb.type='button';pb.className='mentor-quick-pill';pb.style.cssText='font-size:0.78rem;padding:0.3rem 0.65rem;min-height:40px;border-radius:999px;border:1px solid #99e2da;background:#ffffff;color:#0f766e;cursor:pointer;text-align:left;';pb.textContent='💡 '+pt;pb.setAttribute('data-prompt',pt);pb.onclick=function(){if(window.__mentorPending_ai)return;var qi=document.getElementById('${qId}');var si=document.getElementById('${submitId}');if(qi){qi.value=pt;}if(si&&!si.disabled){si.click();}};qp.appendChild(pb);});qp.style.display='flex';}}` : ``) +
    `var reachedLimit=false;` +
    `if(turnEl&&d.conversationState&&typeof d.conversationState.turnCount==='number'){` +
    `turnEl.textContent='${esc(t("கேள்வி", "Question"))} '+d.conversationState.turnCount+'/${turnLimit}';` +
    `if(d.conversationState.turnCount>=${turnLimit}){reachedLimit=true;}` +
    `}` +
    `if(reachedLimit){var lm=document.createElement('p');lm.className='mentor-status-msg';lm.style.cssText='font-size:0.84rem;color:#92400e;margin:0.25rem 0;';lm.textContent='${limitReachedMsg}';out.appendChild(lm);}` +
    `if(actBox){actBox.innerHTML='';(d.suggestedActions||[]).slice(0,3).forEach(function(a){` +
    `var isPrimaryFilter=a.actionKind==='REQUEST_FILTER_VIEW'&&a.payload&&a.payload.mode==='POST_COMPARISON';` +
    `var b=document.createElement('button');b.type='button';b.className='mentor-action-btn';` +
    `b.style.cssText=isPrimaryFilter?'font-size:0.82rem;font-weight:700;padding:0.42rem 0.85rem;min-height:40px;border-radius:10px;border:1px solid #0f766e;background:#0f766e;color:#fff;cursor:pointer;margin-right:6px;margin-top:6px;':'font-size:0.78rem;padding:0.35rem 0.7rem;min-height:38px;border-radius:8px;border:1px solid #0f766e;background:#fff;color:#0f766e;cursor:pointer;margin-right:6px;margin-top:6px;';` +
    `b.textContent=a.displayLabel||a.actionKind;` +
    `b.onclick=function(){` +
    `if(a.actionKind==='RESET_TOPIC'){${resetJs}}` +
    `else if(a.actionKind==='OPEN_COLLEGE'&&a.canonicalIds&&a.canonicalIds.collegeCode){var ocu=new URLSearchParams({view:'college',college:String(a.canonicalIds.collegeCode),lang:'${lang}',from:'ai'});if(a.canonicalIds.branchId)ocu.set('branch',String(a.canonicalIds.branchId));window.location.href='/colleges?'+ocu.toString();}` +
    `else if(a.actionKind==='VIEW_OTHER_BRANCHES'&&a.canonicalIds&&a.canonicalIds.collegeCode){var vbu=new URLSearchParams({view:'college',college:String(a.canonicalIds.collegeCode),lang:'${lang}',from:'ai'});window.location.href='/colleges?'+vbu.toString()+'#programme-list';}` +
    `else if((a.actionKind==='SHOW_BRANCH_DETAILS'||a.actionKind==='SHOW_HISTORICAL_EVIDENCE')&&a.canonicalIds&&a.canonicalIds.branchId){var sdu=new URLSearchParams({lang:'${lang}',from:'ai'});if(a.canonicalIds.collegeCode){sdu.set('view','detail');sdu.set('college',String(a.canonicalIds.collegeCode));sdu.set('programme',String(a.canonicalIds.branchId));}else{sdu.set('view','branch');sdu.set('branch',String(a.canonicalIds.branchId));}window.location.href='/colleges?'+sdu.toString();}` +
    `else if(a.actionKind==='OPEN_OFFICIAL_SOURCE'){var targetUrl=(a.payload&&typeof a.payload.url==='string'&&a.payload.url.startsWith('https://'))?a.payload.url:'https://www.tneaonline.org/';window.open(targetUrl,'_blank','noopener');}` +
    `else if(a.actionKind==='SHOW_OFFICIAL_GUIDANCE'){var slug=a.canonicalIds&&a.canonicalIds.guideSlug;if((a.payload&&a.payload.url==='https://www.tneaonline.org/')||slug==='tnea-portal'){window.open('https://www.tneaonline.org/','_blank','noopener');}else if(slug==='counselling-rounds'){window.location.href='/m5-guidance?tab=counselling&lang=${lang}';}else if(slug==='seven-point-five'){window.location.href='/journey/questions?guide=S07&lang=${lang}';}else if(slug==='cutoff-meaning'){window.location.href='/journey/questions?guide=S06&lang=${lang}';}else if(slug==='autonomous-college'){window.location.href='/journey/questions?guide=S08&lang=${lang}';}else{window.location.href='/journey/questions?lang=${lang}';}}` +
    `else if(a.actionKind==='OPEN_SHORTLIST'){window.location.href='?tab=shortlist&lang=${lang}&shortlist=${esc(shortlistIds.join(","))}';}` +
    `else if(a.actionKind==='VIEW_OTHER_COLLEGES_FOR_BRANCH'&&a.canonicalIds&&a.canonicalIds.branchId){var bu=new URLSearchParams({view:'colleges',lang:'${lang}',from:'ai',branch:String(a.canonicalIds.branchId)});window.location.href='/colleges?'+bu.toString();}` +
    `else if(a.actionKind==='REQUEST_FILTER_VIEW'&&a.payload){` +
    `if(a.payload.mode==='POST_COMPARISON'){` +
    `var f=document.createElement('form');f.method='POST';f.action='/m5-guidance?lang=${lang}&from=ai';f.style.display='none';` +
    `var fields={tab:'comparison',searched:'1'};` +
    (shortlistIds.length > 0 ? `fields.shortlist='${esc(shortlistIds.join(","))}';` : ``) +
    `if(a.payload.cutoff)fields.cutoff=String(a.payload.cutoff);` +
    `if(a.payload.community){fields.community_selected='1';fields.community=String(a.payload.community);}` +
    `if(a.payload.quota)fields.quota=String(a.payload.quota);` +
    `if(a.payload.branch)fields.branch=String(a.payload.branch);` +
    `if(a.payload.district)fields.district=String(a.payload.district);` +
    `if(a.payload.type)fields.type=String(a.payload.type);` +
    `if(a.payload.year)fields.year=String(a.payload.year);` +
    `Object.keys(fields).forEach(function(k){var inp=document.createElement('input');inp.type='hidden';inp.name=k;inp.value=fields[k];f.appendChild(inp);});` +
    `document.body.appendChild(f);f.submit();` +
    `}else{` +
    `var cu=new URLSearchParams({view:'colleges',lang:'${lang}',from:'ai'});` +
    `['branch','district','type','year'].forEach(function(k){if(a.payload[k])cu.set(k,String(a.payload[k]));});` +
    `window.location.href='/colleges?'+cu.toString();` +
    `}` +
    `}` +
    `};actBox.appendChild(b);});}` +
    `}).catch(function(err){` +
    `clearTimers();if(timeoutId)clearTimeout(timeoutId);` +
    `if(err&&(err==='reset'||(err.name==='AbortError'&&!timedOut))){window.__mentorPending_${idPrefix}=false;setQuickDisabled(false);out.removeAttribute('aria-busy');if(sub){sub.disabled=false;sub.classList.remove('is-sending');sub.setAttribute('aria-label','${sendLabel}');sub.setAttribute('title','${sendLabel}');sub.removeAttribute('aria-busy');}return;}` +
    `window.__mentorPending_${idPrefix}=false;setQuickDisabled(false);out.removeAttribute('aria-busy');window.__mentorAbort_${idPrefix}=null;` +
    `if(sub){sub.disabled=false;sub.classList.remove('is-sending');sub.setAttribute('aria-label','${sendLabel}');sub.setAttribute('title','${sendLabel}');sub.removeAttribute('aria-busy');}` +
    `showRecovery(timedOut?'${timeoutMsg}':'${errorMsg}');` +
    `});` +
    `})();`;

  return `
    <details class="mentor-explain-details screen-only${idPrefix === "ai" ? " m9-chat" : ""}"${idPrefix === "ai" ? " open" : ""} style="margin-top: 0.9rem; padding: 0.85rem 1rem; background: #FAF6EE; border: 1px solid #D5E5E2; border-radius: 12px;">
      <summary class="mentor-explain-header" style="cursor: pointer; font-weight: 750; color: #0f766e; font-size: 0.94rem; min-height: 44px;">
        <span>${summaryTitle}</span>
        <span class="mentor-badge-row">
          <span class="mentor-staging-badge">${esc(stagingModeLabel)}</span>
          <span id="${turnId}" class="mentor-turn-badge">${resetLabelDefault}</span>
        </span>
      </summary>
      <p style="margin: 0.45rem 0; font-size: 0.82rem; color: #334155; line-height: 1.5;">
        ${idPrefix === "ai"
          ? t(
              "AI உதவி — தவறுகள் இருக்கலாம். சேர்க்கை முடிவுகளுக்கு அதிகாரப்பூர்வ TNEA தகவலைச் சரிபார்க்கவும்.",
              "AI help — may be wrong. Check official TNEA information for admission decisions."
            )
          : t(
              "AI உதவி விளக்கம் (மனித ஆலோசகர் அல்ல; தவறுகள் இருக்கலாம்): தேர்ந்தெடுத்த அதிகாரப்பூர்வத் தகவலின் அடிப்படையில் மட்டுமே விளக்கும். இது சேர்க்கையை கணிக்காது; உங்கள் பட்டியலை மாற்றாது.",
              "AI-assisted explanation (not a human counsellor; may be mistaken): based only on selected governed information. It does not predict admission or modify your list."
            )}
      </p>
      ${idPrefix === "ai" ? "" : `<div class="mentor-context-chips" aria-label="${esc(t("பயன்படுத்தப்படும் சூழல்", "Context used by Mentor"))}">
        <span class="mentor-chip">${esc(t("சூழல்:", "Context:"))} ${esc(contextSummaryLabel)}</span>
        <span class="mentor-chip">${esc(`${year} · ${roundLabel} · ${community} · ${quotaLabel}`)}</span>
        ${heldLabel}
      </div>`}
      <div id="${threadId}" class="mentor-thread" aria-label="${esc(t("முந்தைய உரையாடல்", "Previous turns"))}"></div>
      <div id="${outId}" class="mentor-thread" role="status" aria-live="polite" aria-label="${esc(t("உரையாடல்", "Conversation thread"))}"></div>
      ${idPrefix === "ai" ? `<div id="${actionsId}" class="mentor-actions-bar" style="margin-bottom: 0.5rem;"></div><div id="${filtersId}" class="m9-filters-host" aria-live="polite"></div>` : ""}
      ${idPrefix === "ai"
        ? (() => {
            const starters = getStarterQuestions();
            const cats = getCategorizedQuestions();
            const btnOnClick = `window.__se03SelectQuestion && window.__se03SelectQuestion(this);`;
            const renderItemBtn = (q: (typeof starters)[number]) => {
              const label = lang === "ta" ? q.ta : q.en;
              const tpl = lang === "ta" ? (q.templateTa ?? q.ta) : (q.templateEn ?? q.en);
              return `<button type="button" class="se03-q-row" data-qid="${esc(q.id)}" data-prompt="${esc(label)}" data-req="${esc(q.requiredInputs.join(","))}" data-opt="${esc((q.optionalInputs ?? []).join(","))}" data-tpl="${esc(tpl)}" onclick="${btnOnClick}"><span>${esc(label)}</span><span class="se03-q-arrow" aria-hidden="true">→</span></button>`;
            };
            return `<section id="mentor-ai-starters" class="se03-starters" aria-label="${esc(t("எங்கிருந்து தொடங்கலாம்?", "Where would you like to start?"))}">
              <h2 class="se03-starters-heading">${esc(t("எங்கிருந்து தொடங்கலாம்?", "Where would you like to start?"))}</h2>
              <p class="se03-starters-sub">${esc(t("ஒரு கேள்வியைத் தேர்ந்தெடுக்கலாம் அல்லது நீங்களே எழுதலாம்.", "Choose a question or type your own."))}</p>
              ${starters.map(renderItemBtn).join("")}
            </section>
            <div id="mentor-ai-clarify" class="se03-clarify" role="region" aria-live="polite"></div>`;
          })()
        : ""}
      <div id="mentor-${idPrefix}-composer" class="mentor-input-row mentor-composer">
        <label for="${qId}" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0);">${t("கேள்வி", "Question")}</label>
        <input id="${qId}" type="text" maxlength="280" onkeydown="if(event.key==='Enter'){event.preventDefault();var s=document.getElementById('${submitId}');if(s&&!s.disabled)s.click();}" placeholder="${esc(idPrefix === "ai" ? t("கேள்வி கேளுங்கள்...", "Ask your question...") : t("எ.கா: இந்த இரண்டு தேர்வுகளை பெற்றோருக்கு எளிமையாக விளக்கவும்", "e.g. Explain these choices simply for a parent"))}">
        <div class="mentor-composer-actions">
          ${idPrefix === "ai" && isVoiceInputEnabled() ? `<button type="button" id="mentor-ai-voice-btn" class="mentor-voice-btn" aria-label="${esc(t("குரல் மூலம் கேள்வி பதிவு", "Record voice question"))}" title="${esc(t("குரல் மூலம் பேசவும் (அதிகபட்சம் 20 வினாடி)", "Speak your question (max 20s)"))}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 17v5"/><path d="M8 22h8"/></svg></button><button type="button" id="mentor-ai-voice-cancel" class="mentor-voice-cancel" aria-label="${esc(t("குரல் பதிவை ரத்து செய்", "Cancel voice recording"))}" title="${esc(t("ரத்து செய்", "Cancel"))}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg></button>` : ""}
          <button type="button" id="${submitId}" class="mentor-send-btn" aria-label="${sendLabel}" title="${sendLabel}" onclick="${onSubmitJs}">
            <span class="mentor-send-icon" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg></span>
            <span class="mentor-send-spinner mentor-voice-spinner" aria-hidden="true"></span>
          </button>
        </div>
      </div>
      ${idPrefix === "ai" && isVoiceInputEnabled() ? `<div id="mentor-ai-voice-bar" class="mentor-voice-bar"><div id="mentor-ai-voice-status" class="mentor-voice-status" role="status" aria-live="polite"></div><p class="mentor-voice-disclosure"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg><span>${t("குரல் உள்ளீடு (விருப்பம்): ஒலி எழுத்தாக மாற்ற Azure-க்கு அனுப்பப்படும்; எங்கள் தளத்தில் சேமிக்கப்படாது. மதிப்பெண் மற்றும் தனிப்பட்ட விவரங்களைத் தட்டச்சு செய்யவும்.", "Optional voice: Audio is sent to Azure for transcription and is not retained by our site. Type marks or personal details directly.")}</span></p></div>` : ""}
      ${idPrefix === "ai" ? "" : `<div id="${actionsId}" class="mentor-actions-bar" style="margin-top: 0.5rem;"></div>`}
      <div id="mentor-${idPrefix}-quick" class="mentor-quick-pills" style="display: ${idPrefix === "ai" ? "none" : "flex"}; flex-wrap: wrap; gap: 6px; margin-top: 0.55rem;">
        ${idPrefix === "ai"
          ? ""
          : quickPrompts
              .map(
                (promptText) =>
                  `<button type="button" class="mentor-quick-pill" style="font-size: 0.78rem; padding: 0.3rem 0.65rem; min-height: 36px; border-radius: 999px; border: 1px solid #99e2da; background: #ffffff; color: #0f766e; cursor: pointer; text-align: left;" onclick="(function(b){var q=document.getElementById('${qId}');var s=document.getElementById('${submitId}');if(q){q.value=b.getAttribute('data-prompt')||'';}if(s&&!s.disabled){s.click();}})(this)" data-prompt="${esc(promptText)}">💡 ${esc(promptText)}</button>`
              )
              .join("")}
      </div>
      ${idPrefix === "ai"
        ? (() => {
            const cats = getCategorizedQuestions();
            const btnOnClick = `window.__se03SelectQuestion && window.__se03SelectQuestion(this);`;
            const renderItemBtn = (q: (typeof cats)[number]["questions"][number]) => {
              const label = lang === "ta" ? q.ta : q.en;
              const tpl = lang === "ta" ? (q.templateTa ?? q.ta) : (q.templateEn ?? q.en);
              return `<button type="button" class="se03-q-row" data-qid="${esc(q.id)}" data-prompt="${esc(label)}" data-req="${esc(q.requiredInputs.join(","))}" data-opt="${esc((q.optionalInputs ?? []).join(","))}" data-tpl="${esc(tpl)}" onclick="${btnOnClick}"><span>${esc(label)}</span><span class="se03-q-arrow" aria-hidden="true">→</span></button>`;
            };
            return `<details id="mentor-ai-explorer" class="se03-explorer">
              <summary>${esc(t("எல்லாக் கேள்விகளையும் பார்க்க →", "Explore all questions →"))}</summary>
              ${cats
                .map(
                  (g) => `<details class="se03-cat" data-cat="${esc(g.category.id)}">
                    <summary><span>${esc(lang === "ta" ? g.category.ta : g.category.en)}</span><span class="se03-cat-count">${g.questions.length}</span></summary>
                    <div class="se03-cat-list">${g.questions.map(renderItemBtn).join("")}</div>
                  </details>`,
                )
                .join("")}
            </details>`;
          })()
        : ""}
      <div class="mentor-footer-row">
        <span style="font-size: 0.78rem; color: #64748b;">${t("மதிப்பெண் இல்லாமலும் பொதுவான கேள்விகள் கேட்கலாம்.", "Marks-free questions are supported.")}</span>
        <button type="button" id="${resetId}" class="btn-action" style="min-height: 44px; background: #fff; color: #334155; border: 1px solid #cbd5e1; border-radius: 8px; padding: 0.4rem 0.85rem; font-size: 0.82rem; cursor: pointer;" onclick="${resetJs}">
          ${t("புதிய தலைப்பு", "Reset Topic")}
        </button>
      </div>
      ${idPrefix === "ai" ? `<section id="${discoveryId}" class="m9-discovery" aria-live="polite" aria-label="${esc(t("ஆராயக்கூடிய பொறியியல் துறைகள்", "Engineering fields to explore"))}"></section>` : ""}
      ${idPrefix === "ai" ? `<details style="margin-top:0.65rem"><summary style="cursor:pointer;font-size:0.86rem;font-weight:650;color:#334155;min-height:40px;display:inline-flex;align-items:center">${t("என் விருப்பங்கள் — பார்க்க / திருத்த", "My preferences — review / correct")}</summary><p style="font-size:0.8rem;color:#475569;margin:0.35rem 0">${t("நீங்கள் பகிர்ந்த விருப்பங்கள் மட்டுமே; சரிபார்க்கப்பட்ட தகுதி அல்ல. பெயர், மதிப்பெண், முகவரி வேண்டாம். திருத்தங்கள் அடுத்த கேள்வியுடன் சேரும்.", "Self-reported preferences, not verified eligibility. Do not enter names, marks or addresses. Edits apply with your next question.")}</p>${[["interests", t("ஆர்வங்கள்", "Interests")], ["strengths", t("கற்றல் பலங்கள்", "Learning strengths")], ["concerns", t("கவலைகள்", "Concerns")], ["location", t("விரும்பும் பகுதி", "Preferred location")], ["constraints", t("நடைமுறைத் தேவைகள்", "Practical constraints")]].map(([key, label]) => `<label style="display:block;font-size:0.84rem;margin:0.35rem 0">${label}<input data-m9-pref="${key}" maxlength="80" style="display:block;width:100%;max-width:100%;min-height:44px;margin-top:0.2rem" oninput="window.__m9Preferences={};document.querySelectorAll('[data-m9-pref]').forEach(function(e){window.__m9Preferences[e.getAttribute('data-m9-pref')]=e.value;})"></label>`).join("")}</details>` : ""}
    </details>
    ${idPrefix === "ai" ? `<script>(function(){
      window.__se03SelectQuestion = function(btn) {
        if (!btn || window.__mentorPending_ai) return;
        var qEl = document.getElementById('${qId}');
        var subEl = document.getElementById('${submitId}');
        var clBox = document.getElementById('mentor-ai-clarify');
        var exBox = document.getElementById('mentor-ai-explorer');
        var promptTxt = btn.getAttribute('data-prompt') || '';
        var reqRaw = (btn.getAttribute('data-req') || '').trim();
        var optRaw = (btn.getAttribute('data-opt') || '').trim();
        var tpl = btn.getAttribute('data-tpl') || promptTxt;
        var reqs = reqRaw ? reqRaw.split(',').filter(Boolean) : [];
        var opts = optRaw ? optRaw.split(',').filter(Boolean) : [];
        if (reqs.length === 0) {
          if (clBox) { clBox.style.display = 'none'; clBox.innerHTML = ''; }
          if (exBox) { exBox.open = false; exBox.querySelectorAll('details').forEach(function(cd){ cd.open = false; }); }
          if (qEl) qEl.value = promptTxt;
          if (subEl && !subEl.disabled) subEl.click();
          return;
        }
        if (!clBox) return;
        clBox.innerHTML = '';
        var title = document.createElement('p');
        title.className = 'se03-clarify-title';
        title.textContent = promptTxt;
        clBox.appendChild(title);
        var inputs = {};
        reqs.forEach(function(rk) {
          var lb = document.createElement('label');
          var lblTxt = rk === 'district'
            ? '${esc(t("மாவட்டம் (கட்டாயம்)", "District (required)"))}'
            : rk === 'colleges'
              ? '${esc(t("ஒப்பிட வேண்டிய கல்லூரிகள் (கட்டாயம்)", "Colleges to compare (required)"))}'
              : '${esc(t("பாடப்பிரிவு (கட்டாயம்)", "Programme (required)"))}';
          lb.textContent = lblTxt;
          var inp = document.createElement('input');
          inp.type = 'text';
          inp.maxLength = 120;
          inp.setAttribute('data-se03-input', rk);
          inp.placeholder = rk === 'district'
            ? '${esc(t("எ.கா: Coimbatore, Erode, Madurai", "e.g., Coimbatore, Erode, Madurai"))}'
            : rk === 'colleges'
              ? '${esc(t("எ.கா: GCT Coimbatore vs CIT Coimbatore", "e.g., GCT Coimbatore vs CIT Coimbatore"))}'
              : '${esc(t("எ.கா: CSE, ECE, Mechanical", "e.g., CSE, ECE, Mechanical"))}';
          lb.appendChild(inp);
          clBox.appendChild(lb);
          inputs[rk] = inp;
        });
        opts.forEach(function(ok) {
          if (ok === 'programme') {
            var lb2 = document.createElement('label');
            lb2.textContent = '${esc(t("பாடப்பிரிவு (விருப்பம்)", "Programme (optional)"))}';
            var inp2 = document.createElement('input');
            inp2.type = 'text';
            inp2.maxLength = 80;
            inp2.setAttribute('data-se03-input', 'programme');
            inp2.placeholder = '${esc(t("எ.கா: CSE, ECE (விட்டுவிடலாம்)", "e.g., CSE, ECE (optional)"))}';
            lb2.appendChild(inp2);
            clBox.appendChild(lb2);
            inputs.programme = inp2;
          }
        });
        var errP = document.createElement('p');
        errP.style.cssText = 'margin:0.25rem 0 0;font-size:0.78rem;color:#9e1f2d;display:none;';
        clBox.appendChild(errP);
        var actRow = document.createElement('div');
        actRow.className = 'se03-clarify-actions';
        var askBtn = document.createElement('button');
        askBtn.type = 'button';
        askBtn.textContent = '${esc(t("கேள்வி அனுப்பு", "Ask question"))}';
        askBtn.style.cssText = 'min-height:42px;padding:0.4rem 0.9rem;border-radius:8px;border:1px solid #0f766e;background:#0f766e;color:#fff;font-weight:700;cursor:pointer;';
        askBtn.onclick = function() {
          if (window.__mentorPending_ai) return;
          for (var i = 0; i < reqs.length; i++) {
            var val = (inputs[reqs[i]].value || '').trim();
            if (!val) {
              errP.textContent = '${esc(t("தயவுசெய்து தேவையான தகவலை உள்ளிடவும்.", "Please enter the required detail."))}';
              errP.style.display = 'block';
              inputs[reqs[i]].focus();
              return;
            }
          }
          var composed = tpl;
          Object.keys(inputs).forEach(function(k) {
            var v = (inputs[k].value || '').trim();
            if (v) {
              composed = composed.replaceAll('{' + k + '}', v);
            } else {
              composed = composed.replaceAll('{' + k + '} படிப்பு ', '').replaceAll('{' + k + '} ', '').replaceAll(' offer {' + k + '}', '').replaceAll('{' + k + '}', '');
            }
          });
          composed = composed.replace(/\s+/g, ' ').replace(/\s+\?/g, '?').trim();
          clBox.style.display = 'none';
          clBox.innerHTML = '';
          if (exBox) { exBox.open = false; exBox.querySelectorAll('details').forEach(function(cd){ cd.open = false; }); }
          if (qEl) qEl.value = composed;
          if (subEl && !subEl.disabled) subEl.click();
        };
        var cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.textContent = '${esc(t("ரத்து", "Cancel"))}';
        cancelBtn.style.cssText = 'min-height:42px;padding:0.4rem 0.8rem;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#334155;cursor:pointer;';
        cancelBtn.onclick = function() {
          clBox.style.display = 'none';
          clBox.innerHTML = '';
        };
        actRow.appendChild(askBtn);
        actRow.appendChild(cancelBtn);
        clBox.appendChild(actRow);
        clBox.style.display = 'block';
        if (inputs[reqs[0]]) inputs[reqs[0]].focus();
      };
      ${isVoiceInputEnabled() ? `(function initMentorVoice(){
        var vBtn=document.getElementById('mentor-ai-voice-btn');
        var cBtn=document.getElementById('mentor-ai-voice-cancel');
        var stEl=document.getElementById('mentor-ai-voice-status');
        var compEl=document.getElementById('mentor-ai-composer');
        var qEl=document.getElementById('${qId}');
        var rBtn=document.getElementById('${resetId}');
        if(!vBtn||!cBtn||!stEl||!qEl)return;
        if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){vBtn.style.display='none';return;}
        var micIcon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 17v5"/><path d="M8 22h8"/></svg>';
        var stopIcon='<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="1.5" y="1.5" width="9" height="9" rx="1.5"/></svg>';
        var waveMarkup='<span class="mentor-voice-wave" aria-hidden="true"><span></span><span></span><span></span></span>';
        var spinMarkup='<span class="mentor-voice-spinner" aria-hidden="true"></span>';
        var idleLabel='${esc(t("குரல் மூலம் கேள்வி பதிவு", "Record voice question"))}';
        var stopLabel='${esc(t("பதிவை நிறுத்தி எழுத்தாக மாற்று", "Stop recording and transcribe"))}';
        var busyLabel='${esc(t("குரல் எழுத்தாக மாற்றப்படுகிறது...", "Transcribing voice..."))}';
        var active=null,voiceAbort=null,voiceEpoch=0,inputVer=0,tickId=null,maxTimer=null;
        var setStatus=function(msg,isErr){
          stEl.textContent=msg||'';
          stEl.style.display=msg?'block':'none';
          stEl.className=isErr?'mentor-voice-status is-error':'mentor-voice-status';
        };
        var setBtnIdle=function(){
          vBtn.className='mentor-voice-btn';
          vBtn.innerHTML=micIcon;
          vBtn.disabled=false;
          vBtn.setAttribute('aria-label',idleLabel);
          vBtn.removeAttribute('aria-busy');
          if(compEl)compEl.classList.remove('is-recording');
          cBtn.style.display='none';
        };
        var setBtnRecording=function(sec){
          vBtn.className='mentor-voice-btn is-recording';
          vBtn.innerHTML=waveMarkup+'<span>'+sec+'s/20s</span>'+stopIcon;
          vBtn.disabled=false;
          vBtn.setAttribute('aria-label',stopLabel);
          vBtn.removeAttribute('aria-busy');
          if(compEl)compEl.classList.add('is-recording');
          cBtn.style.display='inline-flex';
        };
        var setBtnTranscribing=function(){
          vBtn.className='mentor-voice-btn is-transcribing';
          vBtn.innerHTML=spinMarkup;
          vBtn.disabled=true;
          vBtn.setAttribute('aria-label',busyLabel);
          vBtn.setAttribute('aria-busy','true');
          if(compEl)compEl.classList.remove('is-recording');
          cBtn.style.display='inline-flex';
        };
        var cleanupAudio=function(){
          if(tickId){clearInterval(tickId);tickId=null;}
          if(maxTimer){clearTimeout(maxTimer);maxTimer=null;}
          if(active){
            try{active.proc.disconnect();}catch(_){}
            try{active.src.disconnect();}catch(_){}
            try{active.stream.getTracks().forEach(function(tr){tr.stop();});}catch(_){}
            try{active.ctx.close();}catch(_){}
            active=null;
          }
          setBtnIdle();
        };
        var cancelAll=function(msg){
          voiceEpoch+=1;
          if(voiceAbort){try{voiceAbort.abort();}catch(_){}voiceAbort=null;}
          cleanupAudio();
          setStatus(msg||'',false);
        };
        qEl.addEventListener('input',function(){inputVer+=1;if(qEl.value.length<=280&&!qEl.hasAttribute('maxlength'))qEl.setAttribute('maxlength','280');});
        if(rBtn)rBtn.addEventListener('click',function(){cancelAll('');});
        window.addEventListener('pagehide',function(){cancelAll('');});
        cBtn.onclick=function(){cancelAll('${esc(t("குரல் பதிவு ரத்து செய்யப்பட்டது.", "Voice recording cancelled."))}');};
        var encodeWav=function(chunks,inRate){
          var len=0,i;for(i=0;i<chunks.length;i++)len+=chunks[i].length;
          var merged=new Float32Array(len),off=0;for(i=0;i<chunks.length;i++){merged.set(chunks[i],off);off+=chunks[i].length;}
          var rate=16000,ratio=inRate/rate,outLen=Math.round(merged.length/ratio),out=new Float32Array(outLen);
          for(i=0;i<outLen;i++){out[i]=merged[Math.min(merged.length-1,Math.round(i*ratio))];}
          var buf=new ArrayBuffer(44+outLen*2),v=new DataView(buf);
          var ws=function(o,s){for(var j=0;j<s.length;j++)v.setUint8(o+j,s.charCodeAt(j));};
          ws(0,'RIFF');v.setUint32(4,36+outLen*2,true);ws(8,'WAVE');ws(12,'fmt ');
          v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
          v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);
          ws(36,'data');v.setUint32(40,outLen*2,true);
          var p=44;for(i=0;i<outLen;i++){var s=Math.max(-1,Math.min(1,out[i]));v.setInt16(p,s<0?s*0x8000:s*0x7FFF,true);p+=2;}
          return new Blob([buf],{type:'audio/wav'});
        };
        var stopAndTranscribe=function(){
          if(!active)return;
          var rec=active;active=null;
          var reqEpoch=++voiceEpoch,reqInputVer=inputVer,baseVal=qEl.value;
          if(tickId){clearInterval(tickId);tickId=null;}
          if(maxTimer){clearTimeout(maxTimer);maxTimer=null;}
          try{rec.proc.disconnect();}catch(_){}
          try{rec.src.disconnect();}catch(_){}
          try{rec.stream.getTracks().forEach(function(tr){tr.stop();});}catch(_){}
          var inRate=rec.ctx.sampleRate;
          try{rec.ctx.close();}catch(_){}
          setBtnTranscribing();
          setStatus('${esc(t("குரல் எழுத்தாக மாற்றப்படுகிறது...", "Transcribing voice..."))}',false);
          var wav=encodeWav(rec.chunks,inRate);
          voiceAbort=typeof AbortController!=='undefined'?new AbortController():null;
          fetch('/api/mentor/transcribe',{method:'POST',headers:{'Content-Type':'audio/wav'},body:wav,credentials:'same-origin',signal:voiceAbort?voiceAbort.signal:undefined})
            .then(function(r){return r.json().catch(function(){return {ok:false,errorCode:'VOICE_UPSTREAM_ERROR'};});})
            .then(function(d){
              voiceAbort=null;cleanupAudio();
              if(reqEpoch!==voiceEpoch||reqInputVer!==inputVer)return;
              if(!d||!d.ok||!d.transcript){
                var code=d&&d.errorCode?d.errorCode:'VOICE_UPSTREAM_ERROR';
                var errMsg=code==='AUDIO_TOO_SHORT'?'${esc(t("குரல் மிகக் குறுகியதாக உள்ளது. மீண்டும் பேசவும் அல்லது தட்டச்சு செய்யவும்.", "Recording too short. Try again or type your question."))}'
                  :code==='VOICE_EMPTY_TRANSCRIPT'?'${esc(t("குரல் தெளிவாகக் கேட்கவில்லை. மீண்டும் பேசவும் அல்லது தட்டச்சு செய்யவும்.", "No speech detected. Try again or type your question."))}'
                  :(code==='VOICE_RATE_LIMITED'||code==='VOICE_COOLDOWN'||code==='VOICE_UPSTREAM_BUSY'||code==='VOICE_SESSION_LIMIT'||code==='VOICE_QUOTA_REACHED')?'${esc(t("குரல் சேவை தற்காலிகமாக வரம்பை எட்டியுள்ளது. தயவுசெய்து உங்கள் கேள்வியைத் தட்டச்சு செய்யவும்.", "Voice limit reached temporarily. Please type your question directly."))}'
                  :code==='VOICE_QUOTA_UNAVAILABLE'?'${esc(t("குரல் சேவை தற்போது கிடைக்கவில்லை. தயவுசெய்து உங்கள் கேள்வியை நேரடியாகத் தட்டச்சு செய்யவும்.", "Voice input is temporarily unavailable. Please type your question directly."))}'
                  :'${esc(t("குரல் மாற்றம் தோல்வியடைந்தது. உங்கள் கேள்வியை நேரடியாகத் தட்டச்சு செய்யவும்.", "Voice transcription failed. You can type your question directly."))}';
                setStatus(errMsg,true);return;
              }
              var combined=baseVal.trim()?baseVal.trim()+' '+d.transcript:d.transcript;
              if(combined.length>280){
                qEl.removeAttribute('maxlength');
                qEl.value=combined;
                setStatus('${esc(t("280 எழுத்துகளுக்கு மேல் உள்ளது — அனுப்பும் முன் சுருக்கி சரிபார்க்கவும்:", "Exceeds 280 characters — please shorten and review before sending:"))} ('+combined.length+'/280)',true);
              }else{
                qEl.setAttribute('maxlength','280');
                qEl.value=combined;
                setStatus('${esc(t("எழுத்து சேர்க்கப்பட்டது — சரிபார்த்து திருத்திய பின் அனுப்பவும்.", "Transcript added — review or edit before clicking Send."))}',false);
              }
              inputVer+=1;
              try{qEl.focus();}catch(_){}
            })
            .catch(function(err){
              voiceAbort=null;cleanupAudio();
              if(reqEpoch!==voiceEpoch||(err&&err.name==='AbortError'))return;
              setStatus('${esc(t("இணையப் பிழை. உங்கள் கேள்வியை நேரடியாகத் தட்டச்சு செய்யவும்.", "Network error. Please type your question directly."))}',true);
            });
        };
        vBtn.onclick=function(){
          if(active){stopAndTranscribe();return;}
          setStatus('${esc(t("மைக்ரோஃபோன் அனுமதி கேட்கப்படுகிறது...", "Requesting microphone access..."))}',false);
          navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
            var Ctx=window.AudioContext||window.webkitAudioContext;
            var ctx=new Ctx();var src=ctx.createMediaStreamSource(stream);
            var proc=ctx.createScriptProcessor(4096,1,1);var chunks=[];
            proc.onaudioprocess=function(ev){chunks.push(new Float32Array(ev.inputBuffer.getChannelData(0)));};
            src.connect(proc);proc.connect(ctx.destination);
            var startedAt=Date.now();
            active={stream:stream,ctx:ctx,src:src,proc:proc,chunks:chunks};
            setBtnRecording(0);
            setStatus('${esc(t("பதிவாகிறது... முடிந்ததும் Stop அழுத்தவும் (அதிகபட்சம் 20 வினாடி).", "Recording... tap Stop when done (max 20s)."))}',false);
            tickId=setInterval(function(){
              var sec=Math.min(20,Math.floor((Date.now()-startedAt)/1000));
              setBtnRecording(sec);
            },500);
            maxTimer=setTimeout(function(){stopAndTranscribe();},20000);
          }).catch(function(){
            cleanupAudio();
            setStatus('${esc(t("மைக்ரோஃபோன் அனுமதி கிடைக்கவில்லை. கேள்வியை நேரடியாகத் தட்டச்சு செய்யவும்.", "Microphone permission denied. You can type your question directly."))}',true);
          });
        };
      })();` : ``}
      window.__renderM9Discovery=function(discovery){
        var root=document.getElementById('${discoveryId}');if(!root)return;root.replaceChildren();if(!discovery)return;
        var note=document.createElement('p');note.textContent=discovery.status==='HELD'
          ? '${esc(t("இந்தப் படிப்புக்கு வெளியிடப்பட்ட விளக்கம் இல்லை. சரியான 2026 படிப்புப் பெயர்களைப் பார்க்கவும்.", "A released explanation is unavailable for this programme. Browse exact 2026 programme names."))}'
          : discovery.status==='NEED_INTEREST'
          ? '${esc(t("உங்களுக்கு ஆர்வமான பாடம் அல்லது செயலைச் சொல்லுங்கள். பிறகு 2–4 துறைகளை ஆராயலாம்.", "Tell me a subject or activity you enjoy, then explore 2–4 fields."))}'
          : '${esc(t("ஆராய்வதற்கான துறைகள்; இவற்றின் வரிசை தரவரிசை அல்ல. சேர்க்கை வாய்ப்பைக் கணிக்கவில்லை.", "Fields to explore; their order is not a ranking or admission prediction."))}';
        root.appendChild(note);
        if(discovery.status!=='READY'){var all=document.createElement('a');all.href='/colleges?view=branches&from=ai&lang=${lang}';all.textContent='${esc(t("எல்லாப் படிப்புகளையும் பார்", "Browse all programmes"))}';root.appendChild(all);return;}
        var grid=document.createElement('div');grid.className='m9-discovery-grid';
        (discovery.cards||[]).slice(0,4).forEach(function(card){
          if(!/^[A-Z]{2}$/.test(card.code))return;
          var article=document.createElement('article');article.className='m9-discovery-card';
          var title=document.createElement('h3');title.textContent=card.name+' ('+card.code+')';article.appendChild(title);
          var reasonP=document.createElement('p');reasonP.textContent=card.reason;article.appendChild(reasonP);
          var more=document.createElement('details');more.className='m9-card-more';
          var sum=document.createElement('summary');sum.textContent='${esc(t("பாட விவரம் மற்றும் ஒப்பீட்டுக் குறிப்பு", "Course subjects and comparison note"))}';more.appendChild(sum);
          [card.learning,card.investigate].forEach(function(value){var p=document.createElement('p');p.textContent=value;more.appendChild(p);});
          article.appendChild(more);
          var links=document.createElement('div');links.className='m9-discovery-links';
          [['/colleges?view=branch&branch='+card.code+'&from=ai&lang=${lang}','${esc(t("படிப்பை அறிக", "Understand field"))}'],
           ['/colleges?view=colleges&branch='+card.code+'&from=ai&lang=${lang}','${esc(t("கல்லூரிகளைப் பார்", "Explore colleges"))}'],
           ['/m5-guidance?tab=comparison&branch='+card.code+'&from=ai&lang=${lang}','${esc(t("வரலாற்று ஒப்பீடு", "Historical comparison"))}']
          ].forEach(function(pair){var a=document.createElement('a');a.href=pair[0];a.textContent=pair[1];links.appendChild(a);});
          article.appendChild(links);grid.appendChild(article);
        });
        root.appendChild(grid);
        var sl=document.createElement('p');sl.style.margin='0.65rem 0 0';var sla=document.createElement('a');sla.className='m9-nav-pill';sla.href='/m5-guidance?tab=shortlist&from=ai&lang=${lang}';sla.textContent='${esc(t("என் விருப்பப் பட்டியலைப் பார் →", "Open My Shortlist →"))}';sl.appendChild(sla);root.appendChild(sl);
        if(discovery.locationReminder){var loc=document.createElement('p');loc.style.cssText='font-size:0.82rem;color:#475569;margin:0.55rem 0 0;';loc.textContent=discovery.locationReminder;root.appendChild(loc);}
      };
      window.__sendM9FilterUpdate=function(msg){
        var qi=document.getElementById('${qId}');
        var si=document.getElementById('${submitId}');
        if(qi&&si&&!si.disabled&&msg){qi.value=msg;si.click();}
      };
      window.__renderM9Filters=function(eff){
        var host=document.getElementById('${filtersId}');if(!host)return;host.replaceChildren();
        if(!eff||eff.intent==='EDUCATIONAL_EXPLORATION')return;
        var s=eff.activeSearch||{};var ops=eff.operations||{};
        var distList=(s.districts&&s.districts.length)?s.districts:(s.district?[s.district]:[]);
        var cleared=[];
        if(ops.district==='CLEAR')cleared.push('${esc(t("மாவட்டம் நீக்கப்பட்டது", "District cleared"))}');
        if(ops.branch==='CLEAR')cleared.push('${esc(t("படிப்பு நீக்கப்பட்டது", "Branch cleared"))}');
        if(ops.institutionType==='CLEAR')cleared.push('${esc(t("கல்லூரி வகை நீக்கப்பட்டது", "College type cleared"))}');
        var hasAny=distList.length>0||Boolean(s.branch)||Boolean(s.institutionType);
        if(!hasAny&&cleared.length===0)return;
        var typeNames={
          GOVERNMENT:'${esc(t("அரசுக் கல்லூரி", "Government"))}',
          GOVERNMENT_AIDED:'${esc(t("அரசு உதவி பெறும்", "Government-Aided"))}',
          UNIVERSITY:'${esc(t("பல்கலைக்கழகம்", "University"))}',
          CONSTITUENT:'${esc(t("உறுப்புக் கல்லூரி", "Constituent"))}',
          SELF_FINANCING:'${esc(t("சுயநிதி", "Self-Financing"))}'
        };
        var bar=document.createElement('div');bar.className='m9-filters-bar';bar.setAttribute('aria-label','${esc(t("செயலில் உள்ள தேடல் வடிகட்டிகள்", "Active search filters"))}');
        var head=document.createElement('div');head.className='m9-filters-head';
        var hLabel=document.createElement('span');hLabel.textContent='${esc(t("செயலில் உள்ள தேடல் வடிகட்டிகள்", "Active search filters"))}';
        head.appendChild(hLabel);bar.appendChild(head);
        if(hasAny){
          var chips=document.createElement('div');chips.className='m9-filters-chips';
          var addChip=function(slot,label,val,op,clearPhrase){
            var chip=document.createElement('span');chip.className='m9-filters-chip'+(op==='KEEP'?' is-carried':'');
            chip.setAttribute('data-filter-slot',slot);
            var txt=document.createElement('span');txt.textContent=label+': '+val;chip.appendChild(txt);
            var orig=document.createElement('span');orig.className='m9-filter-origin';
            orig.textContent=op==='KEEP'?'(${esc(t("தொடரும்", "carried"))})':'(${esc(t("மாற்றம்", "updated"))})';
            chip.appendChild(orig);
            var btn=document.createElement('button');btn.type='button';btn.className='m9-filter-clear';
            btn.setAttribute('aria-label','${esc(t("வடிகட்டியை நீக்கு:", "Clear filter:"))} '+label);
            btn.textContent='×';
            btn.onclick=function(){window.__sendM9FilterUpdate(clearPhrase);};
            chip.appendChild(btn);chips.appendChild(chip);
          };
          if(distList.length>0)addChip('district','${esc(t("மாவட்டம்", "District"))}',distList.join(', '),ops.district,'${esc(t("எந்த மாவட்டமாக இருந்தாலும் கல்லூரிகள்", "colleges any district"))}');
          if(s.branch)addChip('branch','${esc(t("படிப்பு", "Branch"))}',s.branch,ops.branch,'${esc(t("எந்தப் பிரிவாக இருந்தாலும் கல்லூரிகள்", "colleges any branch"))}');
          if(s.institutionType)addChip('institutionType','${esc(t("வகை", "Type"))}',typeNames[s.institutionType]||s.institutionType,ops.institutionType,'${esc(t("எல்லா வகை கல்லூரி", "any college type"))}');
          bar.appendChild(chips);
        }
        if(cleared.length>0){
          var cl=document.createElement('p');cl.className='m9-filters-cleared';cl.textContent='✓ '+cleared.join(' · ');bar.appendChild(cl);
        }
        var ed=document.createElement('details');ed.className='m9-filters-edit';
        var es=document.createElement('summary');es.textContent='${esc(t("வடிகட்டிகளை மாற்று", "Edit filters"))}';ed.appendChild(es);
        var grid=document.createElement('div');grid.className='m9-filters-edit-grid';
        var dLbl=document.createElement('label');dLbl.textContent='${esc(t("மாவட்டம்", "District"))}';
        var dInp=document.createElement('input');dInp.type='text';dInp.maxLength=40;dInp.value=distList.join(', ');dInp.placeholder='${esc(t("எ.கா: சென்னை", "e.g. Chennai"))}';dLbl.appendChild(dInp);grid.appendChild(dLbl);
        var bLbl=document.createElement('label');bLbl.textContent='${esc(t("படிப்பு", "Branch"))}';
        var bInp=document.createElement('input');bInp.type='text';bInp.maxLength=24;bInp.value=s.branch||'';bInp.placeholder='${esc(t("எ.கா: CSE", "e.g. CSE"))}';bLbl.appendChild(bInp);grid.appendChild(bLbl);
        var tLbl=document.createElement('label');tLbl.textContent='${esc(t("கல்லூரி வகை", "College type"))}';
        var tSel=document.createElement('select');
        [['','${esc(t("அனைத்து வகைகளும்", "Any college type"))}'],['government college','${esc(t("அரசுக் கல்லூரி", "Government"))}'],['government aided college','${esc(t("அரசு உதவி பெறும்", "Government-Aided"))}'],['university college','${esc(t("பல்கலைக்கழகம்", "University"))}'],['self financing college','${esc(t("சுயநிதி", "Self-Financing"))}']].forEach(function(pair){var o=document.createElement('option');o.value=pair[0];o.textContent=pair[1];tSel.appendChild(o);});
        tSel.value=s.institutionType==='GOVERNMENT'?'government college':s.institutionType==='GOVERNMENT_AIDED'?'government aided college':s.institutionType==='UNIVERSITY'?'university college':s.institutionType==='SELF_FINANCING'?'self financing college':'';
        tLbl.appendChild(tSel);grid.appendChild(tLbl);
        ed.appendChild(grid);
        var ap=document.createElement('button');ap.type='button';ap.className='btn-action';
        ap.style.cssText='min-height:40px;padding:0.35rem 0.9rem;border-radius:8px;border:1px solid #0f766e;background:#0f766e;color:#fff;font-size:0.82rem;font-weight:700;cursor:pointer;';
        ap.textContent='${esc(t("வடிகட்டிகளைப் பயன்படுத்து", "Apply filters"))}';
        ap.onclick=function(){
          var parts=[];
          var dv=dInp.value.trim();var bv=bInp.value.trim();var tv=tSel.value;
          if(dv)parts.push(dv);else if(distList.length>0)parts.push('any district');
          if(bv)parts.push(bv);else if(s.branch)parts.push('any branch');
          if(tv)parts.push(tv);else if(s.institutionType)parts.push('any college type');
          if(parts.length===0)parts.push('any college type');
          window.__sendM9FilterUpdate(parts.join(' ')+' colleges');
        };
        ed.appendChild(ap);bar.appendChild(ed);host.appendChild(bar);
      };
      fetch('/api/mentor/explain',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({m9Mode:true,m9StateOnly:true,language:'${lang}'})}).then(function(r){return r.json();}).then(function(d){if(!d.session)return;window.__m9LastTurn=d.session.turnCount;document.getElementById('${turnId}').textContent='${esc(t("கேள்வி", "Question"))} '+d.session.turnCount+'/8';var qp=document.getElementById('mentor-${idPrefix}-quick');if(qp&&d.session.turnCount>=1)qp.style.display='none';document.querySelectorAll('[data-m9-pref]').forEach(function(e){e.value=d.session.preferences[e.getAttribute('data-m9-pref')]||'';});if(d.session.m9Search&&Object.keys(d.session.m9Search).length>0&&window.__renderM9Filters){window.__renderM9Filters({intent:'DIRECTORY_SEARCH',activeSearch:d.session.m9Search,operations:{district:d.session.m9Search.district||(d.session.m9Search.districts||[]).length?'KEEP':'UNSPECIFIED',branch:d.session.m9Search.branch?'KEEP':'UNSPECIFIED',institutionType:d.session.m9Search.institutionType?'KEEP':'UNSPECIFIED'}});}window.__renderM9Discovery(d.discovery||null);}).catch(function(){});
    })();</script>` : ""}
  `;
}

function renderShortlistTab(
  shortIds: string[],
  lang: SupportedLanguage,
  benchmarkCtx: { round: AllotmentRoundOrAll; quota: QuotaStream; community: CommunityCategory } = {
    round: "ROUND_1",
    quota: "GENERAL_ACADEMIC",
    community: "OC",
  }
): string {
  const t = (taStr: string, enStr: string) => (lang === "ta" ? taStr : enStr);
  const roundShort =
    benchmarkCtx.round === "ROUND_1"
      ? "R1"
      : benchmarkCtx.round === "ROUND_2"
      ? "R2"
      : benchmarkCtx.round === "ROUND_3"
      ? "R3"
      : "All";

  if (shortIds.length === 0) {
    return `
      <section style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.35rem 1.45rem;">
        <h2 style="margin: 0 0 0.5rem; color: #0f2c59;">${t("என் விருப்பப் பட்டியல்", "My Shortlist")}</h2>
        <p style="margin: 0 0 1rem; color: #475569; line-height: 1.6;">${t("உங்கள் விருப்பப் பட்டியலில் இதுவரை எந்தக் கல்லூரியும் இல்லை. கல்லூரி மற்றும் துறைகளைத் தேடி உங்கள் விருப்பப் பட்டியலை உருவாக்கலாம்.", "Your shortlist is empty. Explore colleges and programmes to add your preferred choices.")}</p>
        <div style="display: flex; flex-wrap: wrap; gap: 0.65rem; align-items: center;">
          <a class="btn-action btn-primary" href="?tab=comparison&amp;lang=${lang}">${t("கல்லூரிகளைத் தேர்வு செய்ய →", "Browse Colleges →")}</a>
          <a class="btn-action" href="/colleges?lang=${lang}" style="border: 1.5px solid #0f766e; color: #0f766e; background: #fff;">${t("மதிப்பெண் இன்றி கல்லூரிகளைப் பார் →", "Explore without marks →")}</a>
        </div>
      </section>
    `;
  }

  const items = shortIds.map((id, index) => {
    const [cCode, pCode] = id.split("~");
    const meta = COHORT_300_METADATA[cCode] || COHORT_55_METADATA[cCode] || COHORT_120_METADATA[cCode];
    const name = meta ? meta.name : `College ${cCode}`;
    const govOff = HISTORICAL_OBSERVATIONS.getGovernedOffering(cCode, pCode);
    const progName = govOff ? govOff.programmeName : pCode;
    return createShortlistItem(cCode, name, pCode, progName, index + 1);
  });

  const shortlistState: ShortlistState = { items };
  const plainTextExport = formatShortlistPlainText(shortlistState, lang);
  const csvExport = formatShortlistCsv(shortlistState, lang);

  const auditFindings = auditChoiceOrder({
    rawShortIds: shortIds,
    lang,
    round: benchmarkCtx.round,
    quota: benchmarkCtx.quota,
    community: benchmarkCtx.community,
  });
  const auditorPanelHtml =
    auditFindings.length > 0
      ? `
      <div class="choice-auditor-panel screen-only" style="margin-bottom: 1rem; padding: 0.75rem 1rem; background: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #d97706; border-radius: 8px;">
        <h3 style="margin: 0 0 0.4rem; font-size: 0.95rem; color: #92400e;">${t("🔍 விருப்ப வரிசை சரிபார்ப்புக் குறிப்புகள் (Choice Order Auditor)", "🔍 Choice Order Audit Notes (Informational)")}</h3>
        <ul style="margin: 0; padding-left: 1.15rem; font-size: 0.85rem; color: #78350f; line-height: 1.45;">
          ${auditFindings
            .map(
              (f) =>
                `<li style="margin-bottom: 0.3rem;"><strong>${esc(f.title)}:</strong> ${esc(f.message)}</li>`
            )
            .join("")}
        </ul>
      </div>
    `
      : "";

  const mentorShortlistWidget = renderMentorPanel({
    idPrefix: "shortlist",
    lang,
    intent: "EXPLAIN_SHORTLIST",
    activePage: "shortlist",
    contextIds: shortIds.slice(0, 6),
    shortlistIds: shortIds.slice(0, 6),
    year: 2026,
    round: benchmarkCtx.round,
    community: benchmarkCtx.community,
    quota: benchmarkCtx.quota,
    hasHeldOrNoData: false,
    contextSummaryLabel:
      shortIds.length > 0
        ? t(`பட்டியல் (${shortIds.length} விருப்பங்கள்)`, `Shortlist (${shortIds.length} choices)`)
        : t("காலியான பட்டியல்", "Empty shortlist"),
  });

  return `
    <section>
      <div class="print-header print-only">
        <h1>${esc(t("தமிழ்நாடு பொறியியல் சேர்க்கை (TNEA) — மாணவர் விருப்பத் திட்டமிடல் பணித்தாள்", "Tamil Nadu Engineering Admissions (TNEA) — Student Choice-Planning Worksheet"))}</h1>
        <p>${esc(t("மாணவர் விருப்பத் திட்டமிடல் பணித்தாள் — அதிகாரப்பூர்வ TNEA சமர்ப்பிப்பு அல்ல (கணிப்பு அல்லாத குறிப்பு)", "Student Choice-Planning Worksheet — Not an Official TNEA Submission (Non-predictive Reference)"))}</p>
        <p style="margin-top: 4pt; font-size: 8.5pt; color: #555;">${esc(t("அதிகாரப்பூர்வ TNEA இணையதளத்தில் உங்கள் விருப்பங்களை வரிசைப்படி பதிவு செய்வதற்கான குறிப்புப் பட்டியல்.", "Student-controlled preference worksheet organized according to genuine priority for official TNEA online choice filling."))}</p>
        <p style="margin-top: 4pt; font-size: 8.5pt; font-weight: bold; color: #b91c1c;">${esc(t("⚠️ முக்கியக் குறிப்பு: TNEA இணையதளத்தில் விருப்பத் தேர்வு நிரப்பும் போது கல்லூரியின் 4-இலக்கக் குறியீட்டை (College Code) கட்டாயம் சரிபார்க்கவும்! (ஒரே பெயரில் வெவ்வேறு கல்லூரிகள் உள்ளன)", "⚠️ Important: Always verify the 4-digit TNEA College Code when entering choices on tneaonline.org (Colleges with similar names have distinct codes)."))}</p>
      </div>

      <div class="screen-only" style="background: #ffffff; border: 1px solid #cbd5e1; border-left: 4px solid #0f766e; border-radius: 12px; padding: 0.85rem 1.1rem; margin-bottom: 1rem; display: flex; flex-wrap: wrap; gap: 0.65rem; align-items: center; justify-content: space-between;">
        <div>
          <h2 style="margin: 0; font-size: 1.15rem; color: #0f2c59;">${esc(t(`என் விருப்பப் பட்டியல் (${shortIds.length} விருப்பங்கள்)`, `My Choice List (${shortIds.length} choices)`))}</h2>
          <p style="margin: 0.2rem 0 0; font-size: 0.86rem; color: #475569; line-height: 1.45;">
            ${t("திட்டமிடல் பட்டியல் மட்டுமே — அதிகாரப்பூர்வ TNEA இணையதளத்தில் நீங்களே விருப்பங்களைப் பதிவு செய்ய வேண்டும்.", "Planning list only — submit your final choices on tneaonline.org.")}
          </p>
        </div>
        <a class="btn-action btn-primary" href="#shortlist-export-panel" style="white-space: nowrap;">
          ${t("🖨️ அச்சிடு / நகலெடு →", "🖨️ Export / Print →")}
        </a>
      </div>

      <div class="table-responsive">
        <table class="comparison-table shortlist-table" role="table" aria-label="Shortlist reordering table">
          <thead>
            <tr>
              <th scope="col" style="width: 70px;">${t("வரிசை", "Choice Order")}</th>
              <th scope="col" class="screen-only">${t("கல்லூரி &amp; துறை", "College &amp; Programme")}</th>
              <th scope="col" class="print-only">${t("கல்லூரி குறியீடு", "College Code")}</th>
              <th scope="col" class="print-only">${t("கல்லூரி பெயர்", "College Name")}</th>
              <th scope="col" class="print-only">${t("பாடப்பிரிவு குறியீடு", "Branch Code")}</th>
              <th scope="col" class="print-only">${t("பாடப்பிரிவு பெயர்", "Branch Name")}</th>
              <th scope="col" class="print-only">${esc(t(`கடந்த குறைந்தபட்சம் (${roundShort} · ${benchmarkCtx.community})`, `Past Min (${roundShort} · ${benchmarkCtx.community})`))}</th>
              <th scope="col" class="print-only" style="width: 44px; text-align: center;">${t("பதிவு சரி", "Entered")}</th>
              <th scope="col" class="screen-only" style="width: 240px;">${t("வரிசை மாற்று", "Actions")}</th>
            </tr>
          </thead>
          <tbody>
            ${items
              .map((item, index) => {
                const id = `${item.collegeCode}~${item.programmeCode}`;

                // Move up ID swap
                const upList = [...shortIds];
                if (index > 0) {
                  const tmp = upList[index - 1];
                  upList[index - 1] = upList[index];
                  upList[index] = tmp;
                }

                // Move down ID swap
                const downList = [...shortIds];
                if (index < shortIds.length - 1) {
                  const tmp = downList[index + 1];
                  downList[index + 1] = downList[index];
                  downList[index] = tmp;
                }

                // Move to top / bottom / explicit position via manual shortlist engine helpers
                const topState = moveToTop(shortlistState, id);
                const topIds = topState.items.map((x) => `${x.collegeCode}~${x.programmeCode}`);
                const bottomState = moveToBottom(shortlistState, id);
                const bottomIds = bottomState.items.map((x) => `${x.collegeCode}~${x.programmeCode}`);

                const positionOptions = items
                  .map((_, targetIdx) => {
                    const targetPos = targetIdx + 1;
                    const posState = moveToPosition(shortlistState, id, targetPos);
                    const posIds = posState.items.map((x) => `${x.collegeCode}~${x.programmeCode}`);
                    const posHref = `?tab=shortlist&lang=${lang}&shortlist=${posIds.join(",")}`;
                    return `<option value="${esc(posHref)}" ${targetPos === item.order ? "selected" : ""}>#${targetPos}</option>`;
                  })
                  .join("");

                // Remove ID
                const remList = shortIds.filter((x) => x !== id);

                const getPrintMin = (yr: number): string => {
                  const res = compareOffering({
                    studentCutoff: null,
                    year: yr,
                    stage: "PROVISIONAL_ALLOTMENT",
                    round: benchmarkCtx.round,
                    quota: benchmarkCtx.quota,
                    community: benchmarkCtx.community,
                    collegeCode: item.collegeCode,
                    programmeCode: item.programmeCode,
                    metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
                  });
                  if (res.isHeld || res.historicalMin === null) return "—";
                  return res.historicalMin.toFixed(1);
                };
                const printMinSummary = HISTORICAL_OBSERVATIONS.getAvailableYears()
                  .slice(0, 3)
                  .map((yr) => `'${String(yr).slice(-2)}: ${getPrintMin(yr)}`)
                  .join(" | ");

                return `
                  <tr>
                    <td><strong>#${item.order}</strong></td>
                    <td class="screen-only">
                      <div style="display: flex; align-items: baseline; gap: 0.45rem; flex-wrap: wrap;">
                        <strong style="color: #0f172a;">${esc(item.collegeName)}</strong>
                        <span style="display: inline-block; padding: 0.1rem 0.45rem; border-radius: 6px; background: #f1f5f9; border: 1px solid #cbd5e1; font-size: 0.8rem; font-weight: 800; color: #0f172a;">${esc(item.collegeCode)}</span>
                      </div>
                      <div style="margin-top: 0.2rem; font-size: 0.88rem; color: #334155;">
                        <strong>${esc(item.programmeCode)}</strong> · ${esc(item.programmeName)}
                      </div>
                    </td>
                    <td class="print-only"><strong>${esc(item.collegeCode)}</strong></td>
                    <td class="print-only">${esc(item.collegeName)}</td>
                    <td class="print-only"><strong>${esc(item.programmeCode)}</strong></td>
                    <td class="print-only">${esc(item.programmeName)}</td>
                    <td class="print-only" style="white-space: nowrap;">${printMinSummary}</td>
                    <td class="print-only" style="text-align: center; font-size: 12pt;">☐</td>
                    <td class="screen-only">
                      <div class="shortlist-actions">
                        <div class="shortlist-actions-primary">
                          ${
                            index > 0
                              ? `<a class="btn-action btn-reorder" href="?tab=shortlist&amp;lang=${lang}&amp;shortlist=${esc(upList.join(","))}" aria-label="${t(`விருப்பம் #${item.order}-ஐ மேலே நகர்த்து`, `Move Choice #${item.order} up`)}" title="${t("மேலே நகர்த்து", "Move Up")}">↑ ${t("மேலே", "Move Up")}</a>`
                              : `<span class="btn-action btn-reorder" aria-disabled="true" style="opacity: 0.4; cursor: not-allowed;">↑ ${t("மேலே", "Move Up")}</span>`
                          }
                          ${
                            index < shortIds.length - 1
                              ? `<a class="btn-action btn-reorder" href="?tab=shortlist&amp;lang=${lang}&amp;shortlist=${esc(downList.join(","))}" aria-label="${t(`விருப்பம் #${item.order}-ஐ கீழே நகர்த்து`, `Move Choice #${item.order} down`)}" title="${t("கீழே நகர்த்து", "Move Down")}">↓ ${t("கீழே", "Move Down")}</a>`
                              : `<span class="btn-action btn-reorder" aria-disabled="true" style="opacity: 0.4; cursor: not-allowed;">↓ ${t("கீழே", "Move Down")}</span>`
                          }
                        </div>
                        <details class="shortlist-more-actions">
                          <summary>${t("மேலும் (நிலை / நீக்கு)", "More (Position / Remove)")}</summary>
                          <div class="shortlist-actions-secondary">
                            ${
                              index > 0
                                ? `<a class="btn-action btn-reorder" href="?tab=shortlist&amp;lang=${lang}&amp;shortlist=${esc(topIds.join(","))}" aria-label="${t(`விருப்பம் #${item.order}-ஐ முதல் இடத்திற்கு (#1) நகர்த்து`, `Move Choice #${item.order} to top (#1)`)}" title="${t("முதல் இடத்திற்கு (#1) நகர்த்து", "Move to Top (#1)")}">⇈</a>`
                                : `<span class="btn-action btn-reorder" aria-disabled="true" style="opacity: 0.35; cursor: not-allowed;" title="${t("முதல் இடத்தில் உள்ளது", "Already at Top")}">⇈</span>`
                            }
                            ${
                              index < shortIds.length - 1
                                ? `<a class="btn-action btn-reorder" href="?tab=shortlist&amp;lang=${lang}&amp;shortlist=${esc(bottomIds.join(","))}" aria-label="${t(`விருப்பம் #${item.order}-ஐ கடைசி இடத்திற்கு நகர்த்து`, `Move Choice #${item.order} to bottom`)}" title="${t("கடைசி இடத்திற்கு நகர்த்து", "Move to Bottom")}">⇊</a>`
                                : `<span class="btn-action btn-reorder" aria-disabled="true" style="opacity: 0.35; cursor: not-allowed;" title="${t("கடைசி இடத்தில் உள்ளது", "Already at Bottom")}">⇊</span>`
                            }
                            <label for="pos-select-${item.order}" style="font-size: 0.75rem; font-weight: 600; color: #475569; display: inline-flex; align-items: center; gap: 2px; margin: 0;">
                              <span class="sr-only" style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);border:0;">${t(`விருப்பம் #${item.order} வரிசை எண் மாற்று`, `Move Choice #${item.order} to position`)}</span>
                              <select id="pos-select-${item.order}" class="position-jump-select" aria-label="${t(`விருப்பம் #${item.order} வரிசை எண் மாற்று`, `Move Choice #${item.order} to position`)}" title="${t("குறிப்பிட்ட வரிசை எண்ணுக்கு நகர்த்து", "Move directly to position")}" onchange="if(this.value)window.location.href=this.value" style="min-height: 44px; padding: 0.25rem 0.45rem; border: 1.5px solid #cbd5e1; border-radius: 8px; font-weight: 700; font-size: 0.85rem; background: #fff; color: #0f172a; cursor: pointer;">
                                ${positionOptions}
                              </select>
                            </label>
                            <a class="btn-action btn-reorder" href="/colleges?view=detail&amp;college=${esc(item.collegeCode)}&amp;programme=${esc(item.programmeCode)}&amp;lang=${lang}" aria-label="${t(`விருப்பம் #${item.order} விவரம்`, `View details for Choice #${item.order}`)}" title="${t("படிப்பு விவரம்", "Details")}" style="color: #0f766e; font-size: 0.8rem;">${t("விவரம்", "Details")}</a>
                            <a class="btn-action btn-reorder" href="?tab=shortlist&amp;lang=${lang}&amp;shortlist=${esc(remList.join(","))}" aria-label="${t(`விருப்பம் #${item.order}-ஐ நீக்கு`, `Remove Choice #${item.order}`)}" title="${t("நீக்கு", "Remove")}" style="color: #b91c1c;">✕</a>
                          </div>
                        </details>
                      </div>
                    </td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      </div>

      <div id="shortlist-export-panel" class="screen-only export-container" style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 1rem 1.15rem; margin-top: 1rem;">
        <p style="margin: 0 0 0.75rem; font-size: 0.86rem; color: #92400e; font-weight: 600;">
          ⚠️ ${t("திட்டமிடல் பணித்தாள் மட்டுமே: TNEA இணையதளத்தில் (tneaonline.org) பதிவு செய்யும் போது 4-இலக்கக் கல்லூரிக் குறியீட்டைச் சரிபார்க்கவும்.", "Planning worksheet only: verify the 4-digit College Code when entering choices on tneaonline.org.")}
        </p>
        <div style="display: flex; flex-direction: column; gap: 0.75rem;">
          <div>
            <button type="button" class="btn-action btn-primary" style="width: 100%; justify-content: center;" onclick="window.print()" aria-label="${t("அச்சுப் படிவம் அல்லது PDF ஆகச் சேமி", "Print Worksheet or Save as PDF")}" title="${t("அச்சுப் படிவம் / PDF பதிவிறக்கு", "Print Worksheet / Save as PDF")}">
              ${t("🖨️ அச்சிடு / PDF ஆகச் சேமி", "🖨️ Print / Save PDF")}
            </button>
          </div>
          <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center;">
            <span style="font-size: 0.8rem; color: #64748b; font-weight: 600; margin-right: 0.25rem;">${t("மற்ற வடிவங்கள்:", "Other exports:")}</span>
            <button type="button" class="btn-action" style="border: 1px solid #cbd5e1; color: #0f766e; background: #f8fafc; font-size: 0.84rem;" aria-label="${t("விருப்பப் பட்டியலை உரை வடிவில் நகலெடு", "Copy choice list as plain text")}" title="${t("விருப்பப் பட்டியலை உரை வடிவில் நகலெடு", "Copy choice list as plain text")}" onclick="navigator.clipboard?.writeText(document.getElementById('export-text').value); alert('${t("உரை கிளிப்போர்டில் நகலெடுக்கப்பட்டது!", "Plain text copied to clipboard!")}')">
              ${t("📋 நகலெடு (Text)", "📋 Copy Plain Text")}
            </button>
            <button type="button" class="btn-action" style="border: 1px solid #cbd5e1; color: #0f766e; background: #f8fafc; font-size: 0.84rem;" aria-label="${t("விருப்பப் பட்டியலை CSV வடிவில் நகலெடு", "Copy choice list as CSV")}" title="${t("விருப்பப் பட்டியலை CSV வடிவில் நகலெடு", "Copy choice list as CSV")}" onclick="navigator.clipboard?.writeText(document.getElementById('export-csv').value); alert('${t("CSV கிளிப்போர்டில் நகலெடுக்கப்பட்டது!", "CSV copied to clipboard!")}')">
              ${t("📊 CSV நகலெடு", "📊 Copy CSV")}
            </button>
          </div>
        </div>

        <details class="export-details" style="margin-top: 0.85rem; padding-top: 0.75rem; border-top: 1px solid #f1f5f9;">
          <summary style="font-size: 0.88rem; font-weight: 650; color: #475569; cursor: pointer; min-height: 44px; display: flex; align-items: center;">
            ${t("உரை &amp; CSV முன்னோட்டத்தைக் காண்க", "Preview Plain Text &amp; CSV")}
          </summary>
          <div style="display: flex; flex-direction: column; gap: 0.85rem; margin-top: 0.65rem;">
            <div>
              <label for="export-text" style="font-size: 0.825rem; font-weight: 600; color: #475569; display: block; margin-bottom: 0.25rem;">
                ${t("உரை வடிவம் (Plain Text):", "Plain Text Format:")}
              </label>
              <textarea id="export-text" aria-label="${t("விருப்பப் பட்டியல் உரை ஏற்றுமதி", "Choice list plain text export")}" readonly rows="6" style="width: 100%; max-width: 100%; box-sizing: border-box; font-family: monospace, Consolas, sans-serif; font-size: 0.85rem; padding: 0.6rem; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc; line-height: 1.4; resize: vertical;">${esc(plainTextExport)}</textarea>
            </div>
            <div>
              <label for="export-csv" style="font-size: 0.825rem; font-weight: 600; color: #475569; display: block; margin-bottom: 0.25rem;">
                ${t("CSV அட்டவணை வடிவம்:", "CSV Format:")}
              </label>
              <textarea id="export-csv" aria-label="${t("விருப்பப் பட்டியல் CSV ஏற்றுமதி", "Choice list CSV export")}" readonly rows="5" style="width: 100%; max-width: 100%; box-sizing: border-box; font-family: monospace, Consolas, sans-serif; font-size: 0.85rem; padding: 0.6rem; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc; line-height: 1.4; resize: vertical;">${esc(csvExport)}</textarea>
            </div>
          </div>
        </details>
        <div style="margin-top: 0.85rem; padding-top: 0.75rem; border-top: 1px solid #fee2e2; display: flex; justify-content: flex-end;">
          <a class="btn-action" aria-label="${t("விருப்பப் பட்டியலை முழுமையாக அழி", "Clear entire shortlist")}" href="?tab=shortlist&amp;lang=${lang}&amp;shortlist=" onclick="return confirm('${t("உங்கள் விருப்பப் பட்டியலை முழுமையாக அழிக்கவா?", "Clear your entire shortlist?")}')" style="color: #b91c1c; border: 1px solid #fecaca; background: #fef2f2; font-size: 0.84rem;">
            ${t("பட்டியலை அழி", "Clear Shortlist")}
          </a>
        </div>
      </div>

      <details class="screen-only" style="margin-top: 1rem; background: #FAF6EE; border: 1px solid #E7E2D8; border-radius: 10px; padding: 0.75rem 1.1rem;">
        <summary style="font-size: 0.94rem; font-weight: 700; color: #0f2c59; cursor: pointer;">
          ${t("விருப்ப வரிசை & குறியீடு சரிபார்ப்பு வழிகாட்டி", "How choice order & code checks work")}
        </summary>
        <ul style="margin: 0.65rem 0 0.75rem; padding-left: 1.2rem; font-size: 0.88rem; color: #334155; line-height: 1.55;">
          <li><strong>${t("வரிசை உங்கள் கையில்:", "Student controls order:")}</strong> ${t("விருப்பங்களின் வரிசையை நீங்களே முழுமையாகத் தீர்மானிக்கலாம். இந்தத் தளம் தானாக எந்த வரிசையையும் மாற்றாது.", "You have full control over the preference order with zero automated ranking.")}</li>
          <li><strong>${t("வரிசை மிக முக்கியம்:", "Order matters:")}</strong> ${t("TNEA கணினி விருப்பம் #1-லிருந்து கீழ்நோக்கி வரிசையாக மட்டுமே பார்க்கும். 'மேல்நோக்கிய நகர்வு' (Upward Movement) எப்போதுமே #1-ஐ நோக்கி மட்டுமே உயர்த்தும்.", "TNEA allocates strictly from Choice #1 downwards; upward movement only moves toward #1.")}</li>
        </ul>
        ${auditorPanelHtml}
      </details>

      <div class="screen-only" style="margin-top: 1rem;">
        ${mentorShortlistWidget}
      </div>

      <div class="next-step-card screen-only" style="margin-top: 1.25rem; padding: 1.15rem 1.25rem; background: #FAF6EE; border: 1px solid #99e2da; border-left: 4px solid #0f766e; border-radius: 12px;">
        <h3 style="margin: 0 0 0.4rem; color: #0f2c59;">${t("அடுத்த படி: TNEA கலந்தாய்வு ஒதுக்கீட்டு விதிகளை அறிதல்", "Next Step: Understand Official TNEA Allocation &amp; Upward Movement")}</h3>
        <p style="margin: 0 0 0.85rem; color: #334155; font-size: 0.93rem; line-height: 1.55;">
          ${t("உங்கள் விருப்பப் பட்டியலை வரிசைப்படுத்திய பிறகு, TNEA கலந்தாய்வில் இட ஒதுக்கீடு எப்படி நடக்கிறது என்பதையும், 'மேல்நோக்கிய நகர்வு' (Upward Movement) விதிகளையும் தெளிவாகத் தெரிந்துகொள்ளுங்கள்.", "Once your preference order is set, learn how single-window counselling evaluates choices sequentially from Choice #1 downwards and how upward movement allows you to reach higher preferences without risk.")}
        </p>
        <a class="btn-action btn-primary" style="min-height: 44px; display: inline-flex; align-items: center; justify-content: center;" href="?tab=counselling&amp;lang=${lang}&amp;shortlist=${esc(shortIds.join(","))}">
          ${t("கலந்தாய்வு நடைமுறைகள் &amp; விதிகளைப் படிக்க →", "Read Counselling Procedures &amp; Rules →")}
        </a>
      </div>
    </section>
  `;
}

function renderCounsellingTab(
  guidance: ReturnType<typeof getCounsellingGuidance>,
  lang: SupportedLanguage = "en",
  rawShortlist: string = ""
): string {
  const t = (taStr: string, enStr: string) => (lang === "ta" ? taStr : enStr);
  return `
    <section>
      <h2>${esc(guidance.title)}</h2>
      <p>${esc(guidance.subtitle)}</p>
      <p class="screen-only" style="margin: 0 0 1rem; padding: 0.75rem 1rem; background: #FAF6EE; border-left: 4px solid #0f766e; border-radius: 6px; font-size: 0.9rem; color: #334155; line-height: 1.5;">
        ${t(
          `இது விருப்பப் பட்டியல் தயாரிப்பிற்கான சுருக்க வழிகாட்டி. TFC அறிக்கை சமர்ப்பித்தல், Accept vs Decline விதிகள், முதல் பட்டதாரி மற்றும் PMSS கட்டணச் சலுகைகளின் முழு விவரங்களுக்கு <a href="/counselling?lang=ta">முழு TNEA கலந்தாய்வு வழிகாட்டியைப் பார்க்கவும் →</a>.`,
          `This tab summarizes choice-filling and allotment rules alongside your shortlist. For complete procedural details (Accept vs. Decline, TFC reporting, First Graduate, and PMSS fee concessions), open the <a href="/counselling?lang=en">Full TNEA Counselling Guide →</a>.`
        )}
      </p>

      ${guidance.sections
        .map(
          (sec, idx) => `
        <details ${idx < 2 ? "open" : ""} style="background: #fff; padding: 1rem 1.25rem; border: 1px solid #e2e8f0; border-radius: 6px; margin-bottom: 0.9rem;">
          <summary style="color: #2b6cb0; font-weight: 700; font-size: 1.05rem; cursor: pointer; padding: 0.2rem 0;">${esc(sec.title)}</summary>
          <div style="margin-top: 0.65rem;">
            ${sec.content.map((p) => `<p style="line-height: 1.6; color: #4a5568; margin: 0.5rem 0;">${esc(p)}</p>`).join("")}
          </div>
        </details>
      `
        )
        .join("")}

      <details class="fee-guidance-card" open style="background: #fff; padding: 1rem 1.25rem; border: 1px solid #e2e8f0; border-radius: 6px; margin-bottom: 0.9rem;">
        <summary style="color: #0f766e; font-weight: 700; font-size: 1.05rem; cursor: pointer; padding: 0.2rem 0;">
          ${t("கட்டணம் &amp; செலவுச் சரிபார்ப்புப் பட்டியல் (அதிகாரப்பூர்வ வழிகாட்டி)", "Fee &amp; Expense Verification Checklist (Official Guidance)")}
        </summary>
        <div style="margin-top: 0.65rem; font-size: 0.92rem; color: #334155; line-height: 1.6;">
          <p style="margin: 0 0 0.6rem;">
            ${t(
              "TNEA ஒதுக்கீட்டுத் தரவில் கல்லூரி வாரியான கட்டணத் தொகைகள் இல்லை; கல்லூரி வகையை மட்டும் வைத்து கட்டணத்தை ஊகிக்கக் கூடாது. சேர்க்கைக்கு முன் கீழ்க்கண்ட செலவுகளைக் கல்லூரியின் அதிகாரப்பூர்வ அறிவிப்பில் தனித்தனியாகச் சரிபார்க்கவும்:",
              "Verified college-specific fee figures are not stored in the TNEA allotment dataset, and fees should not be inferred from institution category alone. Verify each expense separately in official college disclosures:"
            )}
          </p>
          <ul style="margin: 0 0 0.6rem; padding-left: 1.25rem;">
            <li><strong>${t("கல்விக் கட்டணம் (Tuition / Academic Fees):", "Tuition &amp; Academic Fees:")}</strong> ${t("படிப்பு, அரசு/உதவி பெறும்/சுயநிதிப் பிரிவு (SS உட்பட) மற்றும் DOTE/கல்லூரி கட்டண அட்டவணைப்படி மாறுபடும்.", "Varies by programme, aided vs. self-supporting (SS) / self-financing seat, and official DOTE/college fee schedules.")}</li>
            <li><strong>${t("விடுதி &amp; உணவுக் கட்டணம் (Hostel &amp; Mess):", "Hostel &amp; Mess Fees:")}</strong> ${t("கல்விக் கட்டணத்திலிருந்து தனிப்பட்டது; அறை வகை மற்றும் உணவகக் கட்டணத்தைக் கல்லூரி விடுதி அலுவலகத்தில் சரிபார்க்கவும்.", "Separate from tuition; confirm room and mess charges directly with the college hostel office.")}</li>
            <li><strong>${t("போக்குவரத்துக் கட்டணம் (Transport / Bus):", "Transport / Bus Fees:")}</strong> ${t("தினசரிப் பயணத்திற்குப் பேருந்து வழித்தடக் கட்டணத்தைத் தனியாக விசாரிக்கவும்.", "If commuting daily, check route-specific college transport fees separately.")}</li>
            <li><strong>${t("பிற செலவுகள் (Other Expenses):", "Other Possible Expenses:")}</strong> ${t("சேர்க்கை, ஆய்வகம், தேர்வு, காப்புத் தொகை (Caution Deposit) மற்றும் புத்தகக் கட்டணங்களைச் சரிபார்க்கவும்.", "Check admission, lab, examination, refundable caution deposit, and book charges.")}</li>
          </ul>
          <p style="margin: 0; font-size: 0.85rem; color: #475569;">
            ${t(
              "7.5% அரசுப் பள்ளி ஒதுக்கீடு, முதல் பட்டதாரி (First Graduate) மற்றும் PMSS சலுகை விவரங்களுக்கு tneaonline.org மற்றும் சம்பந்தப்பட்ட கல்லூரியின் அதிகாரப்பூர்வ இணையதளத்தைச் சரிபார்க்கவும்.",
              "Check tneaonline.org and the specific college's official website for 7.5% Govt School quota, First Graduate, and PMSS concession verification."
            )}
          </p>
        </div>
      </details>

      <div class="counselling-bottom-actions screen-only" style="margin-top: 1.5rem; padding: 1.25rem; background: #f7fafc; border: 1px solid #e2e8f0; border-radius: 8px; display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center;">
        <a class="btn-action btn-primary" href="?tab=shortlist&amp;lang=${lang}&amp;shortlist=${esc(rawShortlist)}">
          ${t("← என் விருப்பப் பட்டியலுக்குத் திரும்பு", "← Back to My Shortlist")}
        </a>
        <a class="btn-action" href="/counselling?lang=${lang}">
          ${t("முழு கலந்தாய்வு விதிகள் →", "Full Counselling Guide →")}
        </a>
        <a class="btn-action" href="?tab=comparison&amp;lang=${lang}&amp;shortlist=${esc(rawShortlist)}">
          ${t("கூடுதல் கல்லூரிகளைப் பார்வையிட", "Browse More Colleges")}
        </a>
        <a class="btn-action" href="/personal?lang=${lang}">
          ${t("கட்-ஆஃப் கணக்கீடு", "Cutoff Calculator")}
        </a>
        <a class="btn-action" href="https://www.tneaonline.org/" target="_blank" rel="noopener">
          ${t("அதிகாரப்பூர்வ TNEA தளம் ↗", "Official TNEA Portal ↗")}
        </a>
      </div>
    </section>
  `;
}

function shortIdsWith(raw: string, id: string): string {
  const parts = raw.split(",").filter(Boolean);
  if (!parts.includes(id)) parts.push(id);
  return parts.join(",");
}

function shortIdsWithout(raw: string, id: string): string {
  return raw
    .split(",")
    .filter(Boolean)
    .filter((x) => x !== id)
    .join(",");
}
