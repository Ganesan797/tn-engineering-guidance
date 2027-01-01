import { COHORT_300_METADATA } from "../m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS, HistoricalRepository } from "../m5/historical-data.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import type {
  AllotmentRound,
  CommunityCategory,
  DerivedHistoricalObservation,
  GovernedOffering,
  QuotaStream,
} from "../m5/types.ts";
import { toNormalizedMentorText } from "./tamil-language-aliases.ts";
import type { MentorStructuredPresentation } from "./types.ts";

export type ProgrammeVariantType =
  | "REGULAR"
  | "SELF_SUPPORTING"
  | "TAMIL_MEDIUM"
  | "INTEGRATED_5_YEARS"
  | "SANDWICH"
  | "OTHER"
  | "UNCLASSIFIED";

export type ProgrammeFundingType =
  | "SELF_SUPPORTING"
  | "REGULAR"
  | "AIDED_OR_REGULAR"
  | "SELF_FINANCING"
  | "UNKNOWN";

export type ProgrammeMediumType = "TAMIL_MEDIUM" | "UNSPECIFIED";
export type ProgrammeFormatType = "INTEGRATED_5_YEARS" | "SANDWICH" | "STANDARD";

export interface ProgrammeVariantDescriptor {
  readonly primaryVariant: ProgrammeVariantType;
  readonly funding: ProgrammeFundingType;
  readonly medium: ProgrammeMediumType;
  readonly format: ProgrammeFormatType;
}

export interface GovernedHistoricalQuery {
  readonly collegeCodes: readonly string[];
  readonly programmeCodes: readonly string[];
  readonly years: readonly number[];
  readonly unsupportedYears: readonly number[];
  readonly rounds: readonly AllotmentRound[] | "ALL";
  readonly quota: QuotaStream;
  readonly communities: readonly CommunityCategory[];
  readonly communityExplicit: boolean;
  readonly language: SupportedLanguage;
  readonly includeDualVariants?: boolean;
}

export interface GovernedHistoricalRecord {
  readonly collegeCode: string;
  readonly collegeName: string;
  readonly institutionType?: string;
  readonly programmeCode: string;
  readonly programmeName: string;
  readonly programmeVariant: ProgrammeVariantType;
  readonly variantDescriptor: ProgrammeVariantDescriptor;
  readonly year: number;
  readonly round: AllotmentRound;
  readonly quota: QuotaStream;
  readonly community: CommunityCategory;
  readonly derivedMinimumMark: number;
  readonly allotmentCount: number;
  readonly sourceTitle: string;
  readonly locator: string;
  readonly metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK";
}

export interface HeldRecordNotice {
  readonly collegeCode: string;
  readonly collegeName: string;
  readonly programmeCode?: string;
  readonly notice: string;
}

export type GovernedHistoricalRetrievalStatus =
  | "AVAILABLE"
  | "HELD_NEEDS_REVIEW"
  | "UNSUPPORTED_YEAR"
  | "AMBIGUOUS_PROGRAMME"
  | "NO_HISTORICAL_DATA";

export interface GovernedHistoricalRetrievalResult {
  readonly status: GovernedHistoricalRetrievalStatus;
  readonly records: readonly GovernedHistoricalRecord[];
  readonly heldNotices: readonly HeldRecordNotice[];
  readonly missingCombinations: readonly string[];
  /** Requested college/programme pairs absent from governed offering records; distinct from missing history. */
  readonly unverifiedCombinations?: readonly {
    readonly collegeCode: string;
    readonly programmeCode: string;
    readonly availableProgrammeCodes: readonly string[];
  }[];
  readonly unsupportedYears: readonly number[];
  readonly clarificationRequired?: string;
  readonly exactGroundedNumbers: readonly number[];
}

const ALL_ROUNDS: readonly AllotmentRound[] = ["ROUND_1", "ROUND_2", "ROUND_3"];
const DEFAULT_COMMUNITY_OVERVIEW: readonly CommunityCategory[] = ["OC", "BC", "MBC", "SC"];

export function describeProgrammeVariant(
  programmeName: string,
  institutionType?: string
): ProgrammeVariantDescriptor {
  const isSS = /\(SS\)\s*$/i.test(programmeName) || /\(SELF[\s-]*SUPPORTING\)/i.test(programmeName);
  const isTamilMedium = /\(TAMIL(?:\s+MEDIUM)?\)/i.test(programmeName);
  const isIntegrated = /\(INTEGRATED\s+5\s+YEARS?\)/i.test(programmeName);
  const isSandwich = /\(SANDWICH\)/i.test(programmeName);

  const normalizedType = institutionType?.trim().toUpperCase();
  let funding: ProgrammeFundingType = "UNKNOWN";
  if (isSS) {
    funding = "SELF_SUPPORTING";
  } else if (normalizedType === "UNIVERSITY" || normalizedType === "GOVERNMENT" || normalizedType === "CONSTITUENT") {
    funding = "REGULAR";
  } else if (normalizedType === "AIDED") {
    funding = "AIDED_OR_REGULAR";
  } else if (normalizedType === "SFC") {
    funding = "SELF_FINANCING";
  }

  const medium: ProgrammeMediumType = isTamilMedium ? "TAMIL_MEDIUM" : "UNSPECIFIED";
  const format: ProgrammeFormatType = isIntegrated
    ? "INTEGRATED_5_YEARS"
    : isSandwich
      ? "SANDWICH"
      : "STANDARD";

  let primaryVariant: ProgrammeVariantType = "UNCLASSIFIED";
  if (funding === "SELF_SUPPORTING") {
    primaryVariant = "SELF_SUPPORTING";
  } else if (medium === "TAMIL_MEDIUM") {
    primaryVariant = "TAMIL_MEDIUM";
  } else if (format === "INTEGRATED_5_YEARS") {
    primaryVariant = "INTEGRATED_5_YEARS";
  } else if (format === "SANDWICH") {
    primaryVariant = "SANDWICH";
  } else if (funding === "REGULAR") {
    primaryVariant = "REGULAR";
  } else if (funding === "AIDED_OR_REGULAR" || funding === "SELF_FINANCING") {
    primaryVariant = "OTHER";
  }

  return { primaryVariant, funding, medium, format };
}

export function classifyProgrammeVariant(
  programmeName: string,
  institutionType?: string
): ProgrammeVariantType {
  return describeProgrammeVariant(programmeName, institutionType).primaryVariant;
}

export function formatProgrammeVariantTag(
  descriptor: ProgrammeVariantDescriptor,
  language: SupportedLanguage = "en"
): string {
  const ta = language === "ta";
  const parts: string[] = [];
  if (descriptor.funding === "SELF_SUPPORTING") {
    parts.push("Self-Supporting (SS)");
  } else if (descriptor.funding === "REGULAR") {
    parts.push("Regular");
  } else if (descriptor.funding === "AIDED_OR_REGULAR") {
    parts.push(ta ? "அரசு உதவி பெறும் / Regular" : "Aided / Regular");
  } else if (descriptor.funding === "SELF_FINANCING") {
    parts.push(ta ? "சுயநிதி" : "Self-Financing");
  }
  if (descriptor.medium === "TAMIL_MEDIUM") {
    parts.push(ta ? "தமிழ் வழி" : "Tamil Medium");
  }
  if (descriptor.format === "INTEGRATED_5_YEARS") {
    parts.push(ta ? "ஒருங்கிணைந்த 5-ஆண்டு" : "Integrated 5-Year");
  } else if (descriptor.format === "SANDWICH") {
    parts.push(ta ? "சாண்ட்விச்" : "Sandwich");
  }
  if (parts.length === 0) {
    return ta ? " [வகை வகைப்படுத்தப்படவில்லை]" : " [Variant Unclassified]";
  }
  return ` [${parts.join(" · ")}]`;
}

/** Normalize programme display names to base discipline names without funding/medium/format suffixes. */
export function normalizeBaseProgrammeName(programmeName: string): string {
  return programmeName
    .replace(/\s*\((?:SS|SELF[\s-]*SUPPORTING|TAMIL(?:\s+MEDIUM)?|INTEGRATED\s+5\s+YEARS?|SANDWICH)\)\s*/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

/**
 * Data-driven resolver: returns all governed offerings at `collegeCode` matching
 * either the exact TNEA code OR the same base discipline with a governed variant
 * (e.g., querying "IT" at CEG/MIT discovers `IM` = INFORMATION TECHNOLOGY (SS),
 * querying "FD" at AC Tech discovers `FS` = FOOD TECHNOLOGY (SS)).
 */
export function findOfferingsForDiscipline(
  collegeCode: string,
  requestedCode: string,
  repository: HistoricalRepository = HISTORICAL_OBSERVATIONS
) {
  const codeUpper = requestedCode.toUpperCase();
  const allOfferings = repository.getAllGovernedOfferings();
  const collegeOfferings = allOfferings.filter((o) => o.collegeCode === collegeCode);
  const exact = collegeOfferings.filter((o) => o.programmeCode.toUpperCase() === codeUpper);
  const baseNames = new Set(
    allOfferings
      .filter((o) => o.programmeCode.toUpperCase() === codeUpper)
      .map((o) => normalizeBaseProgrammeName(o.programmeName))
  );
  const matched =
    baseNames.size > 0
      ? collegeOfferings.filter(
          (o) =>
            o.programmeCode.toUpperCase() === codeUpper ||
            baseNames.has(normalizeBaseProgrammeName(o.programmeName))
        )
      : exact;
  return {
    hasExactRegular: exact.some((o) => !/\((?:SS|SELF[\s-]*SUPPORTING)\)/i.test(o.programmeName)),
    offerings: matched.sort((a, b) => a.programmeCode.localeCompare(b.programmeCode)),
  };
}

/**
 * Resolves a requested discipline code + variant qualifier (Regular/Aided vs Self-Supporting)
 * against a college's governed offerings from the repository (dataset-driven across all 300 colleges).
 */
export function resolveProgrammeVariantForCollege(
  contextText: string,
  collegeCode: string,
  branchCode: string,
  repository: HistoricalRepository = HISTORICAL_OBSERVATIONS
): string {
  const upper = branchCode.toUpperCase();
  const explicitSS = /(?:self[\s-]*supporting|\(ss\)|செல்ஃப்\s*சப்போர்ட்டிங்)/i.test(contextText);
  const explicitRegular = /\b(?:regular|aided)\b|ரெகுலர்|உதவி\s*பெறும்/i.test(contextText);
  const { offerings } = findOfferingsForDiscipline(collegeCode, upper, repository);
  if (explicitSS && !explicitRegular) {
    const ssOff = offerings.find((o) => /\((?:SS|SELF[\s-]*SUPPORTING)\)/i.test(o.programmeName));
    if (ssOff) return ssOff.programmeCode.toUpperCase();
  }
  if (explicitRegular && !explicitSS) {
    const regOff = offerings.find((o) => !/\((?:SS|SELF[\s-]*SUPPORTING)\)/i.test(o.programmeName));
    if (regOff) return regOff.programmeCode.toUpperCase();
  }
  return upper;
}

export function extractRequestedYears(
  question: string,
  availableYears: readonly number[] = HISTORICAL_OBSERVATIONS.getAvailableYears()
): { years: number[]; unsupportedYears: number[]; explicit: boolean } {
  const availSet = new Set(availableYears);
  const found = new Set<number>();
  const unsupported = new Set<number>();

  // Detect explicit ranges such as "2024-2026", "2024 to 2026", "2024 முதல் 2026"
  const rangeRe = /\b(20\d{2})\s*(?:-|–|—|to|முதல்)\s*(20\d{2})\b/gi;
  let rm: RegExpExecArray | null;
  while ((rm = rangeRe.exec(question)) !== null) {
    const start = Number(rm[1]);
    const end = Number(rm[2]);
    if (start <= end && end - start <= 5) {
      for (let y = start; y <= end; y++) {
        if (availSet.has(y)) found.add(y);
        else unsupported.add(y);
      }
    }
  }

  // Detect individual 4-digit years (2020–2035)
  const yearRe = /\b(20(?:2\d|3[0-5]))\b/g;
  let ym: RegExpExecArray | null;
  while ((ym = yearRe.exec(question)) !== null) {
    const y = Number(ym[1]);
    if (availSet.has(y)) found.add(y);
    else unsupported.add(y);
  }

  const explicit = found.size > 0 || unsupported.size > 0;
  if (!explicit) {
    if (/\b(?:previous|last)[- ]year\b(?!s)|கடந்த\s*ஆண்டு(?!கள்|களில்)|முந்தைய\s*ஆண்டு(?!கள்|களில்)/i.test(question)) {
      const previous = Math.max(...availableYears) - 1;
      if (availSet.has(previous)) return { years: [previous], unsupportedYears: [], explicit: true };
    }
    if (/\b(?:trend|multi[- ]?year|past\s+years?|previous\s+years?|last\s+(?:3|three)\s+years?)\b|மாற்றம்|முந்தைய\s*ஆண்டு(?:கள்|களில்)/i.test(question)) {
      return { years: [...availableYears].sort((a, b) => a - b), unsupportedYears: [], explicit: false };
    }
    return { years: [availableYears[0] ?? 2026], unsupportedYears: [], explicit: false };
  }

  return {
    years: [...found].sort((a, b) => a - b),
    unsupportedYears: [...unsupported].sort((a, b) => a - b),
    explicit: true,
  };
}

export function extractRequestedRounds(question: string, quota: QuotaStream): readonly AllotmentRound[] | "ALL" {
  const q = toNormalizedMentorText(question);
  if (/\b(?:all\s+rounds?|r1\s*[-–to]+\s*r3|round\s*1\s*[-–to]+\s*(?:round\s*)?3)\b|எல்லா\s*சுற்று|அனைத்து\s*சுற்று/i.test(q)) {
    return "ALL";
  }
  const rounds = new Set<AllotmentRound>();
  if (/\b(?:round\s*1|r1)\b|முதல்\s*சுற்று|சுற்று\s*[- ]?1/i.test(q)) rounds.add("ROUND_1");
  if (/\b(?:round\s*2|r2)\b|இரண்டாம்\s*சுற்று|சுற்று\s*[- ]?2/i.test(q)) rounds.add("ROUND_2");
  if (/\b(?:round\s*3|r3)\b|மூன்றாம்\s*சுற்று|சுற்று\s*[- ]?3/i.test(q)) rounds.add("ROUND_3");
  if (rounds.size > 0) return [...rounds];
  // 7.5% quota records span R1–R3; never silently restrict to R1 only.
  if (quota === "GOVT_SCHOOL_7_5") return "ALL";
  return "ALL";
}

export function extractExplicitVariantProgrammeCodes(
  question: string,
  collegeCode: string,
  baseBranchCode: string | null,
  repository: HistoricalRepository = HISTORICAL_OBSERVATIONS
): { codes: string[]; ambiguousVariant: boolean } {
  const q = toNormalizedMentorText(question);
  const offerings = repository.getAllGovernedOfferings().filter((o) => o.collegeCode === collegeCode);
  const offeredSet = new Set(offerings.map((o) => o.programmeCode.toUpperCase()));

  const explicitlyMentioned = new Set<string>();
  // Check explicit 2-letter uppercase TNEA codes present for this college (e.g., CS, CM, EC, EM, IT, IM, AD, AT)
  for (const off of offerings) {
    const code = off.programmeCode.toUpperCase();
    const re = new RegExp(`(?:^|[^\\p{L}\\p{N}])${code}(?=$|[^\\p{L}\\p{N}]|[\\u0B80-\\u0BFF])`, "u");
    if (re.test(q)) {
      explicitlyMentioned.add(code);
    }
  }

  const mentionsSS = /(?:self[\s-]*supporting|\(ss\)|செல்ஃப்\s*சப்போர்ட்டிங்)/i.test(q);
  const mentionsRegular = /\b(?:regular|aided)\b|ரெகுலர்|உதவி\s*பெறும்/i.test(q);

  if (baseBranchCode && offeredSet.has(baseBranchCode)) {
    const pairs = repository.getDualVariantOfferings(collegeCode);
    const matchingPair = pairs.find(
      (p) => p.regular.programmeCode === baseBranchCode || p.selfSupporting.programmeCode === baseBranchCode
    );
    if (matchingPair) {
      if (mentionsSS && mentionsRegular) {
        explicitlyMentioned.add(matchingPair.regular.programmeCode);
        explicitlyMentioned.add(matchingPair.selfSupporting.programmeCode);
        return { codes: [...explicitlyMentioned], ambiguousVariant: false };
      }
      if (mentionsSS && !explicitlyMentioned.has(matchingPair.regular.programmeCode)) {
        explicitlyMentioned.add(matchingPair.selfSupporting.programmeCode);
        return { codes: [...explicitlyMentioned], ambiguousVariant: false };
      }
      if (mentionsRegular && !explicitlyMentioned.has(matchingPair.selfSupporting.programmeCode)) {
        explicitlyMentioned.add(matchingPair.regular.programmeCode);
        return { codes: [...explicitlyMentioned], ambiguousVariant: false };
      }
      // If both codes (e.g. CS and CM) were explicitly named, return both cleanly
      if (
        explicitlyMentioned.has(matchingPair.regular.programmeCode) &&
        explicitlyMentioned.has(matchingPair.selfSupporting.programmeCode)
      ) {
        return { codes: [...explicitlyMentioned], ambiguousVariant: false };
      }
      // If only one exact code (e.g. CM) was named without mentioning the other, honor that exact code
      if (explicitlyMentioned.size > 0) {
        return { codes: [...explicitlyMentioned], ambiguousVariant: false };
      }
      // Neither Regular nor SS specified on a dual-variant college+branch -> flag ambiguity & return both clearly labelled
      return {
        codes: [matchingPair.regular.programmeCode, matchingPair.selfSupporting.programmeCode],
        ambiguousVariant: true,
      };
    }
    explicitlyMentioned.add(baseBranchCode);
  }

  return { codes: [...explicitlyMentioned], ambiguousVariant: false };
}

/**
 * Pure, deterministic governed historical admission data retrieval.
 * Enforces general held-data governance, exact year/round/quota/category isolation,
 * exact Regular vs. Self-Supporting (SS) programme identity, and zero synthetic aggregation.
 */
export function retrieveGovernedHistoricalRecords(
  query: GovernedHistoricalQuery,
  repository: HistoricalRepository = HISTORICAL_OBSERVATIONS
): GovernedHistoricalRetrievalResult {
  const heldNotices: HeldRecordNotice[] = [];
  const records: GovernedHistoricalRecord[] = [];
  const missingCombinations: string[] = [];
  const unverifiedCombinations: {
    collegeCode: string;
    programmeCode: string;
    availableProgrammeCodes: readonly string[];
  }[] = [];
  const groundedNumbers = new Set<number>();
  const governedOfferings = repository.getAllGovernedOfferings();

  // 1. Unsupported future-year fail-closed check when NO valid historical years were requested
  if (query.unsupportedYears.length > 0 && query.years.length === 0) {
    return {
      status: "UNSUPPORTED_YEAR",
      records: [],
      heldNotices: [],
      missingCombinations: [],
      unsupportedYears: [...query.unsupportedYears],
      exactGroundedNumbers: [],
    };
  }

  const roundsToQuery: readonly AllotmentRound[] = query.rounds === "ALL" ? ALL_ROUNDS : query.rounds;
  const communitiesToQuery: readonly CommunityCategory[] =
    query.communities.length > 0 ? query.communities : DEFAULT_COMMUNITY_OVERVIEW;

  for (const collegeCode of query.collegeCodes) {
    const meta = COHORT_300_METADATA[collegeCode];
    const collegeName = meta?.name ?? `College ${collegeCode}`;

    // 2. General held-college governance gate (blocks 1516 and ANY held institution)
    if (repository.isCollegeHeld(collegeCode)) {
      heldNotices.push({
        collegeCode,
        collegeName,
        notice:
          repository.getCollegeHoldNotice(collegeCode) ??
          "Historical data for this institution is currently held for official review.",
      });
      continue;
    }

    for (const programmeCode of query.programmeCodes) {
      const offering: GovernedOffering | undefined = repository.getGovernedOffering(collegeCode, programmeCode);
      if (!offering) {
        unverifiedCombinations.push({
          collegeCode,
          programmeCode,
          availableProgrammeCodes: governedOfferings
            .filter((candidate) => candidate.collegeCode === collegeCode)
            .map((candidate) => candidate.programmeCode)
            .sort(),
        });
        continue;
      }

      // 3. General held-offering governance gate
      if (repository.isOfferingHeld(collegeCode, programmeCode)) {
        heldNotices.push({
          collegeCode,
          collegeName,
          programmeCode,
          notice:
            repository.getCollegeHoldNotice(collegeCode) ??
            `Historical data for ${collegeName} (${collegeCode}) ${programmeCode} is held for official review.`,
        });
        continue;
      }

      const variantDescriptor = describeProgrammeVariant(offering.programmeName, meta?.type);
      const variant = variantDescriptor.primaryVariant;
      for (const year of query.years) {
        for (const community of communitiesToQuery) {
          const obsList: readonly DerivedHistoricalObservation[] = repository.getObservationsForOffering({
            collegeCode,
            programmeCode,
            years: [year],
            rounds: roundsToQuery,
            quota: query.quota,
            community,
            includeHeld: false,
          });

          if (obsList.length === 0) {
            missingCombinations.push(`${collegeCode}~${programmeCode} ${year} ${query.quota} ${community}`);
            continue;
          }

          for (const obs of obsList) {
            // Double defense-in-depth: never emit any held observation
            if (repository.isObservationHeld(obs)) continue;
            groundedNumbers.add(obs.derivedMinimumMark);
            records.push({
              collegeCode,
              collegeName,
              institutionType: meta?.type,
              programmeCode: offering.programmeCode,
              programmeName: offering.programmeName,
              programmeVariant: variant,
              variantDescriptor,
              year: obs.year,
              round: obs.round,
              quota: obs.quota,
              community: obs.allottedCategory,
              derivedMinimumMark: obs.derivedMinimumMark,
              allotmentCount: obs.allotmentCount,
              sourceTitle: obs.sourceTitle,
              locator: obs.locator,
              metricType: obs.metricType,
            });
          }
        }
      }
    }
  }

  if (records.length === 0 && heldNotices.length > 0) {
    return {
      status: "HELD_NEEDS_REVIEW",
      records: [],
      heldNotices,
      missingCombinations,
      unverifiedCombinations,
      unsupportedYears: [...query.unsupportedYears],
      exactGroundedNumbers: [],
    };
  }

  if (records.length === 0) {
    return {
      status: "NO_HISTORICAL_DATA",
      records: [],
      heldNotices,
      missingCombinations,
      unverifiedCombinations,
      unsupportedYears: [...query.unsupportedYears],
      exactGroundedNumbers: [],
    };
  }

  return {
    status: "AVAILABLE",
    records,
    heldNotices,
    missingCombinations,
    unverifiedCombinations,
    unsupportedYears: [...query.unsupportedYears],
    exactGroundedNumbers: [...groundedNumbers],
  };
}

export function formatRoundTag(round: AllotmentRound): string {
  if (round === "ROUND_1") return "R1";
  if (round === "ROUND_2") return "R2";
  return "R3";
}

function formatQuotaLabel(quota: QuotaStream, lang: SupportedLanguage): string {
  if (quota === "GOVT_SCHOOL_7_5") {
    return lang === "ta" ? "7.5% அரசுப் பள்ளி ஒதுக்கீடு" : "7.5% Govt School Quota";
  }
  return lang === "ta" ? "பொதுக் கலந்தாய்வு (General Academic)" : "General Academic";
}

/** Display-only projection of the same governed result; the existing text reply remains authoritative. */
function formatQuotaHumanLabel(quotaCode: string, language: SupportedLanguage): string {
  if (quotaCode === "GOVT_SCHOOL_7_5") {
    return language === "ta" ? "7.5% அரசுப் பள்ளி ஒதுக்கீடு" : "7.5% Govt School Quota";
  }
  return language === "ta" ? "General Academic" : "General Academic";
}

/**
 * Strips verbose street-address, post-office, village, and pincode suffixes from
 * official college directory strings for clean mobile student display while
 * preserving the recognizable institution name and TNEA code.
 * Full official names remain intact in source provenance.
 */
export function compactCollegeName(rawName: string): string {
  let name = rawName.trim().replace(/\.+$/, "");
  const parts = name.split(",").map((pt) => pt.trim()).filter(Boolean);
  if (parts.length > 1) {
    const kept: string[] = [parts[0]!];
    for (let i = 1; i < parts.length; i++) {
      const seg = parts[i]!;
      const isAddress =
        /\b6\d{5}\b/.test(seg) ||
        /\b(post|village|nagar|road|rd\.?|street|salai|taluk|tk\.?|district|dt\.?|highway|bypass|nh\s*-?\d+|colony|enclave|peelamedu|pitchanur|aerodrome|karundevanpalayam|eranapuram|uthukkuli|perundurai|sathyamangalam|karuppur|kovilpatti|neelambur|rasipuram|tiruchengode)\b/i.test(seg);
      if (isAddress) continue;
      if (kept.length === 1 && seg.length <= 28 && !/\d/.test(seg)) {
        kept.push(seg);
      } else if (/\(autonomous\)/i.test(seg)) {
        kept.push(seg);
      }
    }
    name = kept.join(", ");
  }
  return name.replace(/\s*-\s*6\d{5}\b\.?/g, "").replace(/\s{2,}/g, " ").replace(/\.+$/, "").trim();
}

export function formatCollegeShortDisplay(collegeCode: string): string {
  const meta = COHORT_300_METADATA[collegeCode];
  return meta ? `${compactCollegeName(meta.name)} (${collegeCode})` : `College ${collegeCode}`;
}

export function formatMissingCombinationsDetailed(
  missingCombinations: readonly string[],
  language: SupportedLanguage,
  rounds?: GovernedHistoricalQuery["rounds"],
  options?: { readonly isDistrictDiscovery?: boolean },
): { readonly summary: string[]; readonly details: string[] } {
  if (missingCombinations.length === 0) return { summary: [], details: [] };
  const ta = language === "ta";
  const isDiscovery = Boolean(options?.isDistrictDiscovery);
  const unlisted: { collegeCode: string; programmeCode: string }[] = [];
  const absentBuckets: {
    collegeCode: string;
    programmeCode: string;
    year: string;
    quota: string;
    community: string;
  }[] = [];

  for (const rawItem of missingCombinations) {
    const unlistedMatch = rawItem.match(/^(\d+)~([A-Z0-9]+)\s+\(not listed in governed offerings\)$/i);
    if (unlistedMatch) {
      unlisted.push({ collegeCode: unlistedMatch[1]!, programmeCode: unlistedMatch[2]! });
      continue;
    }
    const bucketMatch = rawItem.match(/^(\d+)~([A-Z0-9]+)\s+(\d{4})\s+([A-Z0-9_]+)\s+([A-Z0-9_+()]+)$/i);
    if (bucketMatch) {
      absentBuckets.push({
        collegeCode: bucketMatch[1]!,
        programmeCode: bucketMatch[2]!,
        year: bucketMatch[3]!,
        quota: bucketMatch[4]!,
        community: bucketMatch[5]!,
      });
    }
  }

  const summary: string[] = [];
  const details: string[] = [];
  if (unlisted.length > 0) {
    const labels = unlisted.slice(0, 3).map((u) => `${formatCollegeShortDisplay(u.collegeCode)} — ${u.programmeCode}`);
    const extra = unlisted.length > 3 ? (ta ? ` (+${unlisted.length - 3} மேலும்)` : ` (+${unlisted.length - 3} more)`) : "";
    const msg = ta
      ? `ஆளுகைப் பட்டியலில் இல்லாத படிப்புகள்: ${labels.join(", ")}${extra}.`
      : `Not listed in governed offerings for: ${labels.join(", ")}${extra}.`;
    if (isDiscovery) details.push(msg);
    else summary.push(msg);
  }

  const roundScope = rounds === "ALL" ? "R1–R3" : rounds?.map(formatRoundTag).join(", ");
  if (absentBuckets.length > 0 && !isDiscovery && absentBuckets.length <= 3) {
    for (const b of absentBuckets) {
      const qLabel = formatQuotaHumanLabel(b.quota, language);
      const colLabel = formatCollegeShortDisplay(b.collegeCode);
      summary.push(
        ta
          ? `${colLabel} — ${b.programmeCode} (${b.year}${roundScope ? ` · ${roundScope}` : ""} · ${qLabel} · ${b.community}) பிரிவுக்கு இந்தத் தரவில் சரிபார்க்கப்பட்ட ஒதுக்கீட்டுப் பதிவு இல்லை; இதனால் சேர்க்கை சாத்தியமில்லை என்று அர்த்தமல்ல.`
          : `No verified allotment observation in this dataset for ${colLabel} — ${b.programmeCode} (${b.year}${roundScope ? `, ${roundScope}` : ""}, ${qLabel}, ${b.community}); this does not indicate zero allotments or impossible admission.`
      );
    }
  } else if (absentBuckets.length > 0) {
    const distinctColleges = new Set(absentBuckets.map((b) => b.collegeCode));
    const sampleColleges = [...distinctColleges].slice(0, 2).map(formatCollegeShortDisplay);
    summary.push(
      ta
        ? `${distinctColleges.size} கல்லூரிகளில் உள்ள ${absentBuckets.length} பிரிவு/ஆண்டுத் தொகுப்புகளுக்கு ஒதுக்கீட்டுப் பதிவு இல்லை; இது சேர்க்கை சாத்தியமில்லை என்று அர்த்தமல்ல.`
        : `No verified allotment record appears in this dataset for ${absentBuckets.length} category/year buckets across ${distinctColleges.size} college(s) (e.g., ${sampleColleges.join(", ")}); missing rows do not indicate impossible admission.`
    );
    for (const b of absentBuckets.slice(0, 20)) {
      details.push(`${formatCollegeShortDisplay(b.collegeCode)} — ${b.programmeCode} (${b.year}, ${b.community})`);
    }
    if (absentBuckets.length > 20) {
      details.push(ta ? `(+${absentBuckets.length - 20} மேலும்)` : `(+${absentBuckets.length - 20} more)`);
    }
  } else if (summary.length === 0 && details.length === 0) {
    summary.push(
      ta
        ? "சில கோரப்பட்ட கல்லூரி/பிரிவு தொகுப்புகளுக்கு சரிபார்க்கப்பட்ட ஆளுகைப் பதிவு இல்லை."
        : "Some requested college/category buckets do not have a verified approved observation in this dataset."
    );
  }

  return { summary, details };
}

/** Formats raw composite missing-record keys into student-friendly bilingual notices. */
export function formatMissingCombinationsForStudents(
  missingCombinations: readonly string[],
  language: SupportedLanguage,
  rounds?: GovernedHistoricalQuery["rounds"]
): string[] {
  return formatMissingCombinationsDetailed(missingCombinations, language, rounds).summary;
}

function formatUnverifiedOfferingsForStudents(
  combinations: NonNullable<GovernedHistoricalRetrievalResult["unverifiedCombinations"]>,
  language: SupportedLanguage,
): string[] {
  const ta = language === "ta";
  return combinations.map(({ collegeCode, programmeCode, availableProgrammeCodes }) => {
    const college = formatCollegeShortDisplay(collegeCode);
    const offered = availableProgrammeCodes.slice(0, 10);
    const more = availableProgrammeCodes.length > offered.length
      ? (ta ? ` (+${availableProgrammeCodes.length - offered.length} மேலும்)` : ` (+${availableProgrammeCodes.length - offered.length} more)`)
      : "";
    const listed = offered.length > 0
      ? (ta ? ` பதிவுகளில் உள்ள குறியீடுகள்: ${offered.join(", ")}${more}.` : ` Codes listed for this college: ${offered.join(", ")}${more}.`)
      : (ta ? " இந்தக் கல்லூரிக்கான படிப்புக் குறியீடுகள் இங்கு இல்லை." : " No programme codes for this college are listed in the current governed records.");
    return ta
      ? `${college} — ${programmeCode} இணைப்பை தற்போதைய ஆளுகைப் படிப்புப் பதிவுகளில் சரிபார்க்க முடியவில்லை; இது அந்தப் படிப்பு இல்லை என்று உறுதிப்படுத்துவதல்ல. எந்த ஆளுகைப் படிப்பைக் குறிக்கிறீர்கள்?${listed}`
      : `${college} — ${programmeCode} is not verified as an offering in the current governed programme records; this does not establish that the programme is unavailable. Which governed programme did you mean?${listed}`;
  });
}

function formatUnverifiedOfferingsDetailed(
  combinations: NonNullable<GovernedHistoricalRetrievalResult["unverifiedCombinations"]>,
  language: SupportedLanguage,
  options?: { readonly isDistrictDiscovery?: boolean },
): { readonly summary: string[]; readonly details: string[] } {
  if (combinations.length === 0) return { summary: [], details: [] };
  const ta = language === "ta";
  const isDiscovery = Boolean(options?.isDistrictDiscovery);

  if (isDiscovery) {
    const distinctColleges = [...new Set(combinations.map((c) => c.collegeCode))];
    const distinctProgs = [...new Set(combinations.map((c) => c.programmeCode))];
    const sample = distinctColleges.slice(0, 2).map(formatCollegeShortDisplay).join(", ");
    const summaryLine = ta
      ? `${distinctColleges.length} கல்லூரிகளில் ${distinctProgs.join(", ")} குறித்த நேரடி ஆளுகைப் பதிவு இல்லை (எ.கா., ${sample}); இது அந்தப் படிப்பு இல்லை என்று உறுதிப்படுத்துவதல்ல.`
      : `${distinctColleges.length} college(s) did not list an exact governed match for ${distinctProgs.join(", ")} (e.g., ${sample}); other variants or official listings may exist.`;
    const details = combinations.slice(0, 20).map(
      (c) => `${formatCollegeShortDisplay(c.collegeCode)} — ${c.programmeCode}: ${ta ? "நேரடி ஆளுகைப் படிப்புப் பதிவு இல்லை" : "no exact governed offering match"}`,
    );
    if (combinations.length > 20) details.push(ta ? `(+${combinations.length - 20} மேலும்)` : `(+${combinations.length - 20} more)`);
    return { summary: [summaryLine], details };
  }

  // Explicitly requested college: keep clear per-college disclosure without dumping raw 10-code walls inline.
  const summary = combinations.map(({ collegeCode, programmeCode }) => {
    const college = formatCollegeShortDisplay(collegeCode);
    return ta
      ? `${college} — ${programmeCode} இணைப்பை தற்போதைய ஆளுகைப் படிப்புப் பதிவுகளில் சரிபார்க்க முடியவில்லை; இது அந்தப் படிப்பு இல்லை என்று உறுதிப்படுத்துவதல்ல. கல்லூரிப் பட்டியலில் உள்ள சரியான படிப்பு வகைகளை (Regular/SS) சரிபார்க்கவும்.`
      : `${college} — ${programmeCode} is not verified as an exact offering in current governed records; this does not establish that the programme is unavailable. Check the college directory for exact offered variants (Regular/SS).`;
  });
  return { summary, details: [] };
}

export function buildGovernedHistoricalPresentation(
  result: GovernedHistoricalRetrievalResult,
  query: GovernedHistoricalQuery,
  options?: { readonly isDistrictDiscovery?: boolean; readonly narrative?: string },
): MentorStructuredPresentation {
  const ta = query.language === "ta";
  const isDistrictDiscovery = Boolean(options?.isDistrictDiscovery);
  const colleges = new Set(result.records.map((record) => record.collegeCode));
  const programmes = new Set(result.records.map((record) => record.programmeCode));
  const first = result.records[0];
  let subjectLabel: string;
  if (first) {
    const firstCompact = compactCollegeName(first.collegeName);
    if (colleges.size === 1 && programmes.size === 1) {
      subjectLabel = `${firstCompact} (${first.collegeCode}) — ${first.programmeName} (${first.programmeCode})`;
    } else if (colleges.size > 1 && programmes.size === 1) {
      subjectLabel = ta
        ? `${colleges.size} ஆளுகைக் கல்லூரிகள் — ${first.programmeName} (${first.programmeCode})`
        : `${colleges.size} governed colleges — ${first.programmeName} (${first.programmeCode})`;
    } else if (colleges.size === 1 && programmes.size > 1) {
      subjectLabel = ta
        ? `${firstCompact} (${first.collegeCode}) — ${programmes.size} பாடப்பிரிவுகள்`
        : `${firstCompact} (${first.collegeCode}) — ${programmes.size} governed programmes`;
    } else {
      subjectLabel = ta
        ? `${colleges.size} கல்லூரிகள் · ${programmes.size} பாடப்பிரிவுகள்`
        : `${colleges.size} governed colleges · ${programmes.size} governed programmes`;
    }
  } else {
    const collegeText =
      query.collegeCodes.length === 0
        ? ""
        : query.collegeCodes.length <= 2
          ? query.collegeCodes.map((c) => formatCollegeShortDisplay(c)).join(", ")
          : ta
            ? `${query.collegeCodes.length} ஆளுகைக் கல்லூரிகள்`
            : `${query.collegeCodes.length} governed colleges`;
    const progText = query.programmeCodes.join(", ");
    subjectLabel = collegeText && progText ? `${collegeText} — ${progText}` : collegeText || progText;
  }

  // Group repeated source references by publication title + year while preserving all individual locators.
  const groupedSources = new Map<string, { title: string; authority: string; cycle: string; locators: Set<string> }>();
  for (const record of result.records) {
    const cycle = String(record.year);
    const key = `${record.sourceTitle}|${cycle}`;
    let entry = groupedSources.get(key);
    if (!entry) {
      entry = { title: record.sourceTitle, authority: "TNEA provisional allotment publication", cycle, locators: new Set() };
      groupedSources.set(key, entry);
    }
    if (record.locator) entry.locators.add(record.locator);
  }
  const sources = [...groupedSources.values()].map((s) => {
    const locs = [...s.locators].sort();
    return {
      title: s.title,
      authority: s.authority,
      cycle: s.cycle,
      locator: locs.length === 1 ? locs[0] : locs.length > 1 ? (ta ? `${locs.length} பக்கக் குறிப்புகள்` : `${locs.length} source locators`) : undefined,
      locators: locs.length > 1 ? locs : undefined,
    };
  });

  const rows = result.records.map((record) => ({
    year: record.year, category: record.community, round: formatRoundTag(record.round),
    value: record.derivedMinimumMark.toFixed(2), count: record.allotmentCount,
    ...(colleges.size > 1 ? { collegeLabel: `${compactCollegeName(record.collegeName)} (${record.collegeCode})` } : {}),
    ...(programmes.size > 1
      ? {
          programmeLabel: `${record.programmeName} (${record.programmeCode})${formatProgrammeVariantTag(record.variantDescriptor, query.language)}`,
        }
      : {}),
  }));

  const unverifiedFmt = formatUnverifiedOfferingsDetailed(result.unverifiedCombinations ?? [], query.language, { isDistrictDiscovery });
  const missingFmt = formatMissingCombinationsDetailed(result.missingCombinations, query.language, query.rounds, { isDistrictDiscovery });
  const allDetails = [...unverifiedFmt.details, ...missingFmt.details];

  const summary =
    result.status === "AVAILABLE" || result.records.length > 0
      ? ""
      : formatGovernedHistoricalReply(result, query);

  return {
    kind: "historical_table",
    track: "tnea",
    title: ta ? "முந்தைய ஒதுக்கீட்டுப் பதிவுகள்" : "Historical allotment observations",
    summary,
    ...(options?.narrative ? { narrative: options.narrative } : {}),
    subjectLabel,
    quotaLabel: formatQuotaLabel(query.quota, query.language),
    yearsLabel: query.years.join(", ") || (ta ? "ஆண்டு குறிப்பிடப்படவில்லை" : "Year unspecified"),
    scopeDisclosure: query.communityExplicit ? (ta ? "இந்தக் கேள்வியில் குறிப்பிடப்பட்ட சமூகப் பிரிவு மட்டும்" : "Only the category supplied in this request") : (ta ? "சமூகப் பிரிவு வடிகட்டி இல்லை" : "No community-specific filter applied"),
    totalRecords: rows.length,
    totalColleges: colleges.size,
    totalProgrammes: programmes.size,
    caveat: ta ? "பெறப்பட்ட தற்காலிக ஒதுக்கீட்டுக் குறைந்தபட்ச மதிப்பெண்; அதிகாரப்பூர்வ closing cutoff அல்லது சேர்க்கை உத்தரவாதம் அல்ல." : "Derived provisional allotment minimum mark; not an official closing cutoff or admission guarantee.",
    unknowns: [...unverifiedFmt.summary, ...missingFmt.summary],
    ...(allDetails.length > 0 ? { unknownDetails: allDetails } : {}),
    nextStep: ta ? "அதிகாரப்பூர்வ TNEA அறிவிப்பையும் பிற சுற்றுகளையும் சரிபார்க்கவும்." : "Check official TNEA notices and other rounds.",
    sources,
    rows,
  };
}

/**
 * Deterministically renders exact governed historical admission records without LLM number synthesis.
 */
export function formatGovernedHistoricalReply(
  result: GovernedHistoricalRetrievalResult,
  query: GovernedHistoricalQuery,
  options?: { readonly ambiguousVariantNote?: boolean }
): string {
  const ta = query.language === "ta";

  if (result.status === "UNSUPPORTED_YEAR") {
    const yrs = result.unsupportedYears.join(", ");
    return ta
      ? `${yrs} ஆண்டிற்கான அதிகாரப்பூர்வ TNEA ஒதுக்கீட்டுத் தரவு இன்னும் வெளியிடப்படவில்லை; எதிர்கால கட்-ஆஃப்பை ஊகிக்கவோ கணிக்கவோ முடியாது. இங்கு 2024, 2025 மற்றும் 2026 முந்தைய அதிகாரப்பூர்வ ஒதுக்கீட்டுப் பதிவுகள் மட்டுமே உள்ளன (அதிகாரப்பூர்வ அறிவிப்பு: tneaonline.org).`
      : `Official TNEA allotment data for ${yrs} has not been published and cannot be predicted or inferred. Only governed historical provisional allotment records for 2024, 2025, and 2026 are available here (official updates: tneaonline.org).`;
  }

  if (result.status === "HELD_NEEDS_REVIEW") {
    const lines = result.heldNotices.map((h) =>
      h.programmeCode
        ? ta
          ? `• ${h.collegeName} (${h.collegeCode}) — ${h.programmeCode}: இந்தப் பாடப்பிரிவின் வரலாற்றுத் தரவு தற்போது அதிகாரப்பூர்வ சரிபார்ப்பிற்காக நிறுத்திவைக்கப்பட்டுள்ளது (Held for review).`
          : `• ${h.collegeName} (${h.collegeCode}) — ${h.programmeCode}: historical admission data for this specific programme offering is currently held for official governance review (Held for review).`
        : ta
          ? `• ${h.collegeName} (${h.collegeCode}): வரலாற்றுத் தரவு தற்போது அதிகாரப்பூர்வ சரிபார்ப்பிற்காக நிறுத்திவைக்கப்பட்டுள்ளது (Held for review).`
          : `• ${h.collegeName} (${h.collegeCode}): historical admission data for this institution is currently held for official governance review (Held for review).`
    );
    return ta
      ? `கீழ்க்காணும் பதிவின் வரலாற்று ஒதுக்கீட்டுத் தரவு தற்போது நிறுத்திவைக்கப்பட்டுள்ளதால் (Held for review) எந்த கட்-ஆஃப் எண்ணையும் அதிகாரப்பூர்வ ஆதாரமாகக் காட்ட முடியாது:\n${lines.join("\n")}\n\nநடப்பு ஆண்டு விவரங்களை tneaonline.org அதிகாரப்பூர்வ பட்டியலில் நேரடியாகச் சரிபார்க்கவும்.`
      : `Historical allotment records for the requested item are currently held for governance review and cannot be presented as approved admission facts:\n${lines.join("\n")}\n\nPlease verify current-cycle details directly on tneaonline.org.`;
  }

  if (result.status === "NO_HISTORICAL_DATA") {
    const unverifiedNotes = formatUnverifiedOfferingsForStudents(result.unverifiedCombinations ?? [], query.language);
    if (unverifiedNotes.length > 0) {
      const verifiedPairsWithoutHistory = result.missingCombinations.filter(
        (item) => !/\(not listed in governed offerings\)$/i.test(item),
      );
      const historyNotes = formatMissingCombinationsForStudents(verifiedPairsWithoutHistory, query.language, query.rounds);
      return [...unverifiedNotes, ...historyNotes].join("\n");
    }
    const quotaLabel = formatQuotaLabel(query.quota, query.language);
    const requestedInstitutions = query.collegeCodes.map((code) => {
      const meta = COHORT_300_METADATA[code];
      return meta ? `${meta.name} (${code})` : `College ${code}`;
    }).join(", ");
    const requestedProgrammes = query.programmeCodes.join(", ");
    const requestedYears = query.years.length > 0 ? query.years.join(", ") : (ta ? "குறிப்பிடப்படவில்லை" : "not specified");
    const requestedRounds = query.rounds === "ALL"
      ? "R1–R3"
      : query.rounds.map(formatRoundTag).join(", ");
    const requestedScope = [requestedInstitutions, requestedProgrammes, requestedYears, requestedRounds, quotaLabel]
      .filter(Boolean).join(" | ");
    return ta
      ? `கேட்கப்பட்ட தொகுப்பிற்கு சரிபார்க்கப்பட்ட ஆளுகை செய்யப்பட்ட வரலாற்றுப் பதிவு எங்களிடம் இல்லை: ${requestedScope}. இதனால் அங்கு ஒதுக்கீடு நடக்கவில்லை என்றோ சேர்க்கை சாத்தியமில்லை என்றோ பொருளல்ல — இந்தத் துல்லியமான தொகுப்பிற்கு சரிபார்க்கப்பட்ட தரவு கிடைக்கவில்லை என்பதை மட்டுமே குறிக்கும் (அதிகாரப்பூர்வ இறுதி closing cutoff மதிப்பு இங்கு வெளியிடப்படவில்லை). பிற சுற்றுகள் அல்லது ஆண்டுகளை ஒப்பீட்டுக் கருவியில் சரிபார்க்கவும் (tneaonline.org).${query.communityExplicit ? "" : " Community அடிப்படையிலான தனி வடிகட்டல் பயன்படுத்தப்படவில்லை."}`
      : `We do not have a verified approved historical observation for the requested scope: ${requestedScope}. This does not establish that no allotment occurred or that admission was impossible — only that no approved record is available for this exact institution/programme/year/round/quota bucket (and official published closing cutoffs are not available here).${query.communityExplicit ? "" : " No community-specific filter was applied."} Check other rounds or years in the deterministic comparison tool (tneaonline.org).`;
  }

  const quotaLabel = formatQuotaLabel(query.quota, query.language);
  const header = ta
    ? `ஆளுகை செய்யப்பட்ட முந்தைய ஒதுக்கீட்டுப் பதிவுகள் (${quotaLabel} — பெறப்பட்ட குறைந்தபட்ச ஒதுக்கீட்டு மதிப்பெண்; அதிகாரப்பூர்வ closing cutoff அல்ல, எதிர்கால உத்தரவாதமும் அல்ல):`
    : `Governed historical provisional allotment observations (${quotaLabel} — Derived Provisional Allotment Minimum Mark, not an official published closing cutoff and not an admission guarantee):`;

  // Group records by college+programme+year+community so individual rounds and exact source locators stay explicit without synthetic aggregation
  const grouped = new Map<string, GovernedHistoricalRecord[]>();
  for (const rec of result.records) {
    const key = `${rec.collegeCode}~${rec.programmeCode}~${rec.year}~${rec.community}`;
    const list = grouped.get(key) ?? [];
    list.push(rec);
    grouped.set(key, list);
  }

  const lines: string[] = [];
  const provenanceEntries = new Set<string>();
  let missingProvenanceCount = 0;

  for (const group of grouped.values()) {
    const first = group[0]!;
    const variantTag = formatProgrammeVariantTag(first.variantDescriptor, query.language);
    const roundParts = group.map((r) => {
      const srcTitle = r.sourceTitle?.trim();
      const loc = r.locator?.trim();
      if (srcTitle && loc) {
        provenanceEntries.add(`${srcTitle} [${r.year} ${formatRoundTag(r.round)}, ${loc}]`);
      } else {
        missingProvenanceCount += 1;
      }
      const locTag = loc ? `, ${loc}` : "";
      return `${formatRoundTag(r.round)}: ${r.derivedMinimumMark.toFixed(2)} (n=${r.allotmentCount}${locTag})`;
    });
    lines.push(
      `• ${first.collegeName} (${first.collegeCode}) — ${first.programmeName} (${first.programmeCode})${variantTag} | ${first.year} | ${first.community} | ${roundParts.join(" · ")}`
    );
  }

  const extraNotes: string[] = [];
  if (result.heldNotices.length > 0) {
    const heldLabels = result.heldNotices.map((h) =>
      `${h.collegeName} (${h.collegeCode})${h.programmeCode ? ` — ${h.programmeCode}` : ""}`
    );
    extraNotes.push(
      ta
        ? `குறிப்பு: நிறுத்திவைக்கப்பட்ட (Held) பதிவுகள் (${heldLabels.join(", ")}) இந்த எண் பட்டியலில் சேர்க்கப்படவில்லை.`
        : `Note: Held records (${heldLabels.join(", ")}) are excluded from approved historical figures.`
    );
  }
  if (result.unsupportedYears.length > 0) {
    extraNotes.push(
      ta
        ? `குறிப்பு: ${result.unsupportedYears.join(", ")} ஆண்டிற்கான அதிகாரப்பூர்வ தரவு இன்னும் வெளியிடப்படவில்லை.`
        : `Note: Official data for ${result.unsupportedYears.join(", ")} is unpublished and not inferred.`
    );
  }
  if (options?.ambiguousVariantNote) {
    extraNotes.push(
      ta
        ? "குறிப்பு: இந்தக் கல்லூரியில் Regular மற்றும் Self-Supporting (SS) என இரண்டு தனிப் பிரிவுகளும் உள்ளன; இரண்டும் தனித் தனி குறியீடு மற்றும் கட்டண அமைப்பு கொண்டவை என்பதால் இரண்டும் தனித்தனியே காட்டப்பட்டுள்ளன."
        : "Note: This college offers both Regular and Self-Supporting (SS) variants under separate TNEA codes and fee structures; both are shown separately without substitution."
    );
  }
  if (result.missingCombinations.length > 0 && result.records.length > 0) {
    extraNotes.push(...formatMissingCombinationsForStudents(result.missingCombinations, query.language, query.rounds));
  }
  if ((result.unverifiedCombinations?.length ?? 0) > 0) {
    extraNotes.push(...formatUnverifiedOfferingsForStudents(result.unverifiedCombinations ?? [], query.language));
  }
  if (query.quota === "GOVT_SCHOOL_7_5") {
    extraNotes.push(
      ta
        ? "7.5% வரலாற்றுப் பதிவுகளைப் பார்ப்பது தகுதியை உறுதிப்படுத்தாது; 6–12 அரசுப் பள்ளிப் பயில் பதிவுகளின் TNEA அதிகாரப்பூர்வ சரிபார்ப்பே தகுதியைத் தீர்மானிக்கும்."
        : "Viewing 7.5% historical records does not establish quota eligibility; official TNEA verification of your Std 6–12 TN Government School study records governs eligibility."
    );
  }

  const provenanceList = [...provenanceEntries].slice(0, 6);
  const provenanceFooter =
    provenanceList.length > 0
      ? ta
        ? `ஆதார விவரம் (Derived Provisional Allotment Minimum Mark — அதிகாரப்பூர்வ closing cutoff அல்ல): ${provenanceList.join("; ")}${provenanceEntries.size > 6 ? ` (+${provenanceEntries.size - 6} மேலும்)` : ""}.${missingProvenanceCount > 0 ? " (சில பதிவுகளுக்குப் பக்கக் குறிப்பு இல்லை.)" : ""}`
        : `Source provenance (Derived Provisional Allotment Minimum Mark — official closing value unavailable / not established by D5): ${provenanceList.join("; ")}${provenanceEntries.size > 6 ? ` (+${provenanceEntries.size - 6} more)` : ""}.${missingProvenanceCount > 0 ? " (Source locator unavailable for some entries.)" : ""}`
      : ta
        ? "ஆதார விவரம்: இந்தப் பதிவுகளுக்கான ஆவணத் தலைப்பு/பக்கக் குறிப்பு தரவில் கிடைக்கவில்லை (Derived Provisional Allotment Minimum Mark; tneaonline.org)."
        : "Source provenance: Publication title or page locator metadata is unavailable for these entries (Derived Provisional Allotment Minimum Mark; verify on tneaonline.org).";

  return [header, ...lines, ...extraNotes, provenanceFooter].join("\n");
}
