import type {
  BoundedExplanationContext,
  GovernedPracticalFact,
  MentorIntent,
  PracticalFactType,
} from "./types.ts";

export type PracticalFactGovernanceBucket =
  | "GOVERNED_NOW"
  | "GOVERNABLE_WITH_VERIFIED_SOURCE"
  | "UNSUPPORTED_SHOULD_REMAIN_BLOCKED";

export interface PracticalFactAuditEntry {
  readonly factName: string;
  readonly family: "COLLEGE_IDENTITY" | "ACADEMIC_STRUCTURE" | "FINANCIAL" | "CAREER_OUTCOMES" | "ADMISSIONS";
  readonly currentDataStatus: PracticalFactGovernanceBucket;
  readonly source: string;
  readonly officialGoverned: boolean;
  readonly currentlyAvailableToMentor: boolean;
  readonly studentValue: "HIGH" | "MEDIUM" | "LOW";
}

export const PRACTICAL_FACT_AUDIT_TABLE: readonly PracticalFactAuditEntry[] = Object.freeze([
  // College identity
  {
    factName: "institution_type",
    family: "COLLEGE_IDENTITY",
    currentDataStatus: "GOVERNED_NOW",
    source: "COHORT_300_METADATA.type (TNEA official college metadata)",
    officialGoverned: true,
    currentlyAvailableToMentor: true,
    studentValue: "HIGH",
  },
  {
    factName: "management_category_gov_aided_constituent_sfc_university",
    family: "COLLEGE_IDENTITY",
    currentDataStatus: "GOVERNED_NOW",
    source: "COHORT_300_METADATA.type (GOVERNMENT|UNIVERSITY|AIDED|CONSTITUENT|SFC)",
    officialGoverned: true,
    currentlyAvailableToMentor: true,
    studentValue: "HIGH",
  },
  {
    factName: "district",
    family: "COLLEGE_IDENTITY",
    currentDataStatus: "GOVERNED_NOW",
    source: "COHORT_300_METADATA.district",
    officialGoverned: true,
    currentlyAvailableToMentor: true,
    studentValue: "HIGH",
  },
  {
    factName: "college_location_address",
    family: "COLLEGE_IDENTITY",
    currentDataStatus: "GOVERNABLE_WITH_VERIFIED_SOURCE",
    source: "COHORT_300_METADATA.name (partial city/area); TNEA Information About Colleges PDF",
    officialGoverned: true,
    currentlyAvailableToMentor: false,
    studentValue: "MEDIUM",
  },
  // Academic structure
  {
    factName: "branch_programme",
    family: "ACADEMIC_STRUCTURE",
    currentDataStatus: "GOVERNED_NOW",
    source: "BRANCH_NAMES & HISTORICAL_OBSERVATIONS programme codes",
    officialGoverned: true,
    currentlyAvailableToMentor: true,
    studentValue: "HIGH",
  },
  {
    factName: "autonomy",
    family: "ACADEMIC_STRUCTURE",
    currentDataStatus: "GOVERNABLE_WITH_VERIFIED_SOURCE",
    source: "TNEA Information About Colleges PDF / UGC Autonomous list (not yet in COHORT_300_METADATA)",
    officialGoverned: false,
    currentlyAvailableToMentor: false,
    studentValue: "HIGH",
  },
  {
    factName: "affiliation",
    family: "ACADEMIC_STRUCTURE",
    currentDataStatus: "GOVERNABLE_WITH_VERIFIED_SOURCE",
    source: "Anna University / TNEA Information About Colleges PDF (not yet structured per college)",
    officialGoverned: false,
    currentlyAvailableToMentor: false,
    studentValue: "MEDIUM",
  },
  {
    factName: "minority_status",
    family: "ACADEMIC_STRUCTURE",
    currentDataStatus: "GOVERNABLE_WITH_VERIFIED_SOURCE",
    source: "TNEA Minority Seat Matrix / DOTE official status (not yet in COHORT_300_METADATA)",
    officialGoverned: false,
    currentlyAvailableToMentor: false,
    studentValue: "MEDIUM",
  },
  {
    factName: "accreditation_aicte_nba_naac_nirf",
    family: "ACADEMIC_STRUCTURE",
    currentDataStatus: "GOVERNABLE_WITH_VERIFIED_SOURCE",
    source: "AICTE / NBA / NAAC / NIRF official disclosures (not yet ingested)",
    officialGoverned: false,
    currentlyAvailableToMentor: false,
    studentValue: "HIGH",
  },
  // Financial
  {
    factName: "tuition_fee",
    family: "FINANCIAL",
    currentDataStatus: "GOVERNABLE_WITH_VERIFIED_SOURCE",
    source: "TN Fee Fixation Committee / DOTE & TNEA Booklet (general type guidance only via COHORT_300_METADATA.type)",
    officialGoverned: false,
    currentlyAvailableToMentor: false,
    studentValue: "HIGH",
  },
  {
    factName: "special_fee",
    family: "FINANCIAL",
    currentDataStatus: "GOVERNABLE_WITH_VERIFIED_SOURCE",
    source: "TN Fee Fixation Committee / official college fee schedule (not yet ingested)",
    officialGoverned: false,
    currentlyAvailableToMentor: false,
    studentValue: "MEDIUM",
  },
  {
    factName: "hostel_fee",
    family: "FINANCIAL",
    currentDataStatus: "GOVERNABLE_WITH_VERIFIED_SOURCE",
    source: "Official college hostel fee schedule (not yet ingested)",
    officialGoverned: false,
    currentlyAvailableToMentor: false,
    studentValue: "MEDIUM",
  },
  {
    factName: "scholarships_concessions",
    family: "FINANCIAL",
    currentDataStatus: "GOVERNABLE_WITH_VERIFIED_SOURCE",
    source: "TNEA 7.5% / First Graduate / PMSS official circulars (canonical process only; not per-college)",
    officialGoverned: false,
    currentlyAvailableToMentor: false,
    studentValue: "HIGH",
  },
  // Career outcomes
  {
    factName: "placement_percentage",
    family: "CAREER_OUTCOMES",
    currentDataStatus: "GOVERNABLE_WITH_VERIFIED_SOURCE",
    source: "NIRF / AICTE mandatory disclosure (not yet ingested)",
    officialGoverned: false,
    currentlyAvailableToMentor: false,
    studentValue: "HIGH",
  },
  {
    factName: "number_placed",
    family: "CAREER_OUTCOMES",
    currentDataStatus: "GOVERNABLE_WITH_VERIFIED_SOURCE",
    source: "NIRF / official placement cell disclosure (not yet ingested)",
    officialGoverned: false,
    currentlyAvailableToMentor: false,
    studentValue: "HIGH",
  },
  {
    factName: "median_average_package",
    family: "CAREER_OUTCOMES",
    currentDataStatus: "GOVERNABLE_WITH_VERIFIED_SOURCE",
    source: "NIRF median salary disclosure (not yet ingested)",
    officialGoverned: false,
    currentlyAvailableToMentor: false,
    studentValue: "HIGH",
  },
  {
    factName: "recruiter_information",
    family: "CAREER_OUTCOMES",
    currentDataStatus: "UNSUPPORTED_SHOULD_REMAIN_BLOCKED",
    source: "Unverified marketing / non-standardized college claims",
    officialGoverned: false,
    currentlyAvailableToMentor: false,
    studentValue: "LOW",
  },
  // Admissions
  {
    factName: "historical_allotment_evidence",
    family: "ADMISSIONS",
    currentDataStatus: "GOVERNED_NOW",
    source: "HISTORICAL_OBSERVATIONS (DOTE provisional allotment CSVs)",
    officialGoverned: true,
    currentlyAvailableToMentor: true,
    studentValue: "HIGH",
  },
  {
    factName: "year",
    family: "ADMISSIONS",
    currentDataStatus: "GOVERNED_NOW",
    source: "HISTORICAL_OBSERVATIONS.getAvailableYears()",
    officialGoverned: true,
    currentlyAvailableToMentor: true,
    studentValue: "HIGH",
  },
  {
    factName: "round",
    family: "ADMISSIONS",
    currentDataStatus: "GOVERNED_NOW",
    source: "HISTORICAL_OBSERVATIONS round dimension",
    officialGoverned: true,
    currentlyAvailableToMentor: true,
    studentValue: "HIGH",
  },
  {
    factName: "quota",
    family: "ADMISSIONS",
    currentDataStatus: "GOVERNED_NOW",
    source: "HISTORICAL_OBSERVATIONS quota dimension (GENERAL_ACADEMIC | GOVT_SCHOOL_7_5)",
    officialGoverned: true,
    currentlyAvailableToMentor: true,
    studentValue: "HIGH",
  },
  {
    factName: "community",
    family: "ADMISSIONS",
    currentDataStatus: "GOVERNED_NOW",
    source: "HISTORICAL_OBSERVATIONS community dimension (OC|BC|BCM|MBC|SC|SCA|ST)",
    officialGoverned: true,
    currentlyAvailableToMentor: true,
    studentValue: "HIGH",
  },
  {
    factName: "seat_vacancy_live",
    family: "ADMISSIONS",
    currentDataStatus: "UNSUPPORTED_SHOULD_REMAIN_BLOCKED",
    source: "AdmissionSeatFact domain schema exists, but live per-round vacancy feed is not ingested",
    officialGoverned: false,
    currentlyAvailableToMentor: false,
    studentValue: "MEDIUM",
  },
]);

const FEE_QUESTION_RE =
  /\b(?:fee|fees|tuition|hostel|scholarship|concession|waiver|cost|cheap|expensive|kammi|adhigam)\b|(?:கட்டணம்|விடுதி|உதவித்தொகை|பணம்)/i;
const PLACEMENT_QUESTION_RE =
  /\b(?:placements?|placed|package|salary|ctc|lpa|recruiters?|jobs?|career|tier[- ]?1|reputation)\b|(?:வேலைவாய்ப்பு|சம்பளம்)/i;
const AUTONOMY_QUESTION_RE = /\b(?:autonomous|autonomy|thannaa?tchi)\b|தன்னாட்சி/i;
const AFFILIATION_QUESTION_RE = /\b(?:affiliated|affiliation)\b|(?:இணைக்கப்பட்|இணைப்பு)/i;
const ACCREDITATION_QUESTION_RE = /\b(?:aicte|nba|naac|nirf|accreditation|approved|approval)\b|அங்கீகாரம்/i;
const MINORITY_QUESTION_RE = /\bminority\b|சிறுபான்மை/i;
const COMPARE_QUESTION_RE = /\b(?:compare|comparison|difference|vs|versus|trade[- ]?off)\b|(?:வித்தியாசம்|ஒப்பிட)/i;

const FEE_TYPES = new Set<PracticalFactType>(["TUITION_FEE", "SPECIAL_FEE", "HOSTEL_FEE", "SCHOLARSHIP"]);
const PLACEMENT_TYPES = new Set<PracticalFactType>([
  "PLACEMENT_PERCENTAGE",
  "NUMBER_PLACED",
  "MEDIAN_OR_AVERAGE_PACKAGE",
  "TOP_RECRUITERS",
]);
const ACCREDITATION_TYPES = new Set<PracticalFactType>(["AICTE", "NBA", "NAAC", "NIRF"]);

/**
 * Selects only question-relevant, approved, non-unavailable GovernedPracticalFact entries
 * for the active selected entities so unrelated metadata is never dumped into the prompt.
 */
export function selectQuestionRelevantPracticalFacts(
  question: string,
  intent: MentorIntent,
  context: BoundedExplanationContext,
  governedPracticalFacts: readonly GovernedPracticalFact[] = []
): readonly GovernedPracticalFact[] {
  const q = question.trim();
  const asksFee = FEE_QUESTION_RE.test(q);
  const asksPlacement = PLACEMENT_QUESTION_RE.test(q);
  const asksAutonomy = AUTONOMY_QUESTION_RE.test(q);
  const asksAffiliation = AFFILIATION_QUESTION_RE.test(q);
  const asksAccreditation = ACCREDITATION_QUESTION_RE.test(q);
  const asksMinority = MINORITY_QUESTION_RE.test(q);
  const asksCompare = intent === "COMPARE_SELECTED_OPTIONS" || COMPARE_QUESTION_RE.test(q);

  if (
    !asksFee &&
    !asksPlacement &&
    !asksAutonomy &&
    !asksAffiliation &&
    !asksAccreditation &&
    !asksMinority &&
    !asksCompare
  ) {
    return [];
  }

  const allowedEntities = new Set<string>();
  for (const ev of context.selected_evidence) {
    allowedEntities.add(ev.collegeCode);
    allowedEntities.add(ev.contextId);
  }

  const relevantTypes = new Set<PracticalFactType>();
  if (asksFee) {
    for (const t of FEE_TYPES) relevantTypes.add(t);
  }
  if (asksPlacement) {
    for (const t of PLACEMENT_TYPES) relevantTypes.add(t);
  }
  if (asksAutonomy) relevantTypes.add("AUTONOMY");
  if (asksAffiliation) relevantTypes.add("AFFILIATION");
  if (asksAccreditation) {
    for (const t of ACCREDITATION_TYPES) relevantTypes.add(t);
  }
  if (asksMinority) relevantTypes.add("MINORITY_STATUS");
  if (asksCompare) {
    relevantTypes.add("INSTITUTION_TYPE");
    relevantTypes.add("DISTRICT");
  }

  const approved = governedPracticalFacts.filter(
    (f) =>
      f.review_state === "APPROVED" &&
      f.truth_state !== "UNAVAILABLE" &&
      allowedEntities.has(f.entity_id) &&
      relevantTypes.has(f.fact_type)
  );

  const result: GovernedPracticalFact[] = [...approved];

  // If fee is asked and no verified fee fact exists, attach bounded general guidance derived only from governed institutionType
  if (asksFee && !approved.some((f) => FEE_TYPES.has(f.fact_type)) && context.selected_evidence.length > 0) {
    const first = context.selected_evidence[0]!;
    if (first.institutionType) {
      result.push({
        fact_type: "TUITION_FEE",
        value:
          "Government/aided institutions generally follow lower tuition structures than many self-financing colleges, but exact fees should be checked from official fee data.",
        entity_id: first.collegeCode,
        source_type: "COHORT_METADATA",
        source_reference: "COHORT_300_METADATA.type (bounded general guidance; not a college-specific fee figure)",
        source_year: context.historical_year,
        review_state: "APPROVED",
        truth_state: "BOUNDED_GENERAL",
        locator: `college:${first.collegeCode}`,
      });
    }
  }

  return result;
}
