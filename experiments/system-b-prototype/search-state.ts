import { COHORT_300_METADATA, matchesCollegeDistrictFilter } from "../../src/m5/cohort-metadata.ts";
import type { HistoricalRepository } from "../../src/m5/historical-data.ts";
import type { AllotmentRound, QuotaStream } from "../../src/m5/types.ts";
import type {
  ActiveSearchState,
  FieldPatch,
  InstitutionTypeFilter,
  SearchScopeMode,
  SearchStatePatch,
} from "./types.ts";

export function createEmptySearchState(): ActiveSearchState {
  return {
    scope: "NONE",
    activeDistricts: [],
    institutionTypes: [],
    explicitlySelectedCollegeCodes: [],
    requestedProgrammeCodes: [],
    years: [],
    rounds: [],
    quota: "GENERAL_ACADEMIC",
    lastDisplayedSampleCollegeCodes: [],
    excludedCollegeCodes: [],
  };
}

function applyFieldPatch<T>(
  prior: readonly T[],
  patch: FieldPatch<T> | undefined,
  normalize: (v: T) => T = (v) => v,
): readonly T[] {
  if (!patch || patch.op === "KEEP") return prior;
  const incoming = (patch.values ?? []).map(normalize);
  if (patch.op === "CLEAR") return [];
  if (patch.op === "REPLACE") return [...new Set(incoming)];
  if (patch.op === "ADD") return [...new Set([...prior, ...incoming])];
  if (patch.op === "REMOVE") {
    const drop = new Set(incoming);
    return prior.filter((item) => !drop.has(item));
  }
  return prior;
}

const VALID_TYPES = new Set<InstitutionTypeFilter>(["GOVERNMENT", "AIDED", "SFC", "UNIVERSITY", "CONSTITUENT"]);
const VALID_ROUNDS = new Set<AllotmentRound>(["ROUND_1", "ROUND_2", "ROUND_3"]);
const VALID_SCOPES = new Set<SearchScopeMode>(["NONE", "DISTRICT_DISCOVERY", "EXPLICIT_COLLEGES", "MIXED_FILTERED"]);

function normalizeTypeToken(raw: string): InstitutionTypeFilter | null {
  const up = raw.trim().toUpperCase();
  if (up === "GOVT" || up === "GOVERNMENT") return "GOVERNMENT";
  if (up === "GOVT_AIDED" || up === "GOVERNMENT_AIDED" || up === "AIDED") return "AIDED";
  if (up === "PRIVATE" || up === "SELF_FINANCING" || up === "SFC") return "SFC";
  if (VALID_TYPES.has(up as InstitutionTypeFilter)) return up as InstitutionTypeFilter;
  return null;
}

function normalizeRoundToken(raw: string): AllotmentRound | null {
  const up = raw.trim().toUpperCase().replace(/\s+/g, " ");
  if (up === "R1" || up === "ROUND 1" || up === "ROUND1" || up === "ROUND_1") return "ROUND_1";
  if (up === "R2" || up === "ROUND 2" || up === "ROUND2" || up === "ROUND_2") return "ROUND_2";
  if (up === "R3" || up === "ROUND 3" || up === "ROUND3" || up === "ROUND_3") return "ROUND_3";
  if (VALID_ROUNDS.has(up as AllotmentRound)) return up as AllotmentRound;
  return null;
}

function normalizeFieldPatch<T>(raw: unknown, mapItem: (v: unknown) => T | null): FieldPatch<T> | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const op = typeof obj.op === "string" ? obj.op.trim().toUpperCase() : "KEEP";
  if (op !== "KEEP" && op !== "ADD" && op !== "REPLACE" && op !== "REMOVE" && op !== "CLEAR") return undefined;
  const rawVals = Array.isArray(obj.values) ? obj.values : [];
  const values: T[] = [];
  for (const v of rawVals) {
    const mapped = mapItem(v);
    if (mapped !== null) values.push(mapped);
  }
  return { op, values };
}

export function normalizeSearchStatePatch(raw: unknown): SearchStatePatch | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const districts = normalizeFieldPatch<string>(obj.districts, (v) => (typeof v === "string" && v.trim() ? v.trim() : null));
  const institutionTypes = normalizeFieldPatch<InstitutionTypeFilter>(obj.institutionTypes, (v) =>
    typeof v === "string" ? normalizeTypeToken(v) : null,
  );
  const explicitCollegeCodes = normalizeFieldPatch<string>(obj.explicitCollegeCodes, (v) => {
    const s = typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
    return /^\d{1,4}$/.test(s) ? s : null;
  });
  const programmeCodes = normalizeFieldPatch<string>(obj.programmeCodes, (v) => {
    const s = typeof v === "string" ? v.trim().toUpperCase() : "";
    return /^[A-Z0-9]{2,4}$/.test(s) ? s : null;
  });
  const years = normalizeFieldPatch<number>(obj.years, (v) => {
    const n = typeof v === "number" ? v : typeof v === "string" && /^\d{4}$/.test(v.trim()) ? Number(v.trim()) : NaN;
    return Number.isInteger(n) && n >= 2000 && n <= 2040 ? n : null;
  });
  const rounds = normalizeFieldPatch<AllotmentRound>(obj.rounds, (v) =>
    typeof v === "string" ? normalizeRoundToken(v) : null,
  );

  let quota: SearchStatePatch["quota"];
  if (obj.quota && typeof obj.quota === "object" && !Array.isArray(obj.quota)) {
    const qObj = obj.quota as Record<string, unknown>;
    const qOp = typeof qObj.op === "string" ? qObj.op.trim().toUpperCase() : "KEEP";
    const qVal = typeof qObj.value === "string" ? qObj.value.trim().toUpperCase() : "";
    if (qOp === "CLEAR" || qOp === "KEEP") {
      quota = { op: qOp };
    } else if (qOp === "REPLACE" && (qVal === "GENERAL_ACADEMIC" || qVal === "GOVT_SCHOOL_7_5")) {
      quota = { op: "REPLACE", value: qVal as QuotaStream };
    }
  }

  const rawScope = typeof obj.searchScope === "string" ? obj.searchScope.trim().toUpperCase() : "";
  const searchScope = VALID_SCOPES.has(rawScope as SearchScopeMode) ? (rawScope as SearchScopeMode) : undefined;

  return {
    districts,
    institutionTypes,
    explicitCollegeCodes,
    programmeCodes,
    years,
    rounds,
    quota,
    searchScope,
  };
}

export function deriveSearchScope(state: Pick<ActiveSearchState, "activeDistricts" | "institutionTypes" | "explicitlySelectedCollegeCodes">): SearchScopeMode {
  const hasDistricts = state.activeDistricts.length > 0;
  const hasExplicit = state.explicitlySelectedCollegeCodes.length > 0;
  const hasTypes = state.institutionTypes.length > 0;
  if (hasExplicit && !hasDistricts && !hasTypes) return "EXPLICIT_COLLEGES";
  if ((hasDistricts || hasTypes) && !hasExplicit) return hasTypes ? "MIXED_FILTERED" : "DISTRICT_DISCOVERY";
  if (hasExplicit && (hasDistricts || hasTypes)) return "MIXED_FILTERED";
  return "NONE";
}

export function applySearchStatePatch(
  prior: ActiveSearchState,
  patch: SearchStatePatch | null | undefined,
  topicReset: boolean,
): ActiveSearchState {
  if (topicReset) return createEmptySearchState();
  if (!patch) return prior;

  const activeDistricts = applyFieldPatch(prior.activeDistricts, patch.districts, (d) => d.trim());
  const institutionTypes = applyFieldPatch(prior.institutionTypes, patch.institutionTypes);
  const explicitlySelectedCollegeCodes = applyFieldPatch(prior.explicitlySelectedCollegeCodes, patch.explicitCollegeCodes);
  const requestedProgrammeCodes = applyFieldPatch(prior.requestedProgrammeCodes, patch.programmeCodes, (p) => p.toUpperCase());
  const years = applyFieldPatch(prior.years, patch.years);
  const rounds = applyFieldPatch(prior.rounds, patch.rounds);
  const quota: QuotaStream =
    patch.quota?.op === "CLEAR"
      ? "GENERAL_ACADEMIC"
      : patch.quota?.op === "REPLACE" && patch.quota.value
        ? patch.quota.value
        : prior.quota;

  const filtersChanged =
    JSON.stringify(activeDistricts) !== JSON.stringify(prior.activeDistricts) ||
    JSON.stringify(institutionTypes) !== JSON.stringify(prior.institutionTypes) ||
    JSON.stringify(explicitlySelectedCollegeCodes) !== JSON.stringify(prior.explicitlySelectedCollegeCodes) ||
    JSON.stringify(requestedProgrammeCodes) !== JSON.stringify(prior.requestedProgrammeCodes);

  return {
    scope: deriveSearchScope({ activeDistricts, institutionTypes, explicitlySelectedCollegeCodes }),
    activeDistricts,
    institutionTypes,
    explicitlySelectedCollegeCodes,
    requestedProgrammeCodes,
    years,
    rounds,
    quota,
    lastDisplayedSampleCollegeCodes: filtersChanged ? [] : prior.lastDisplayedSampleCollegeCodes,
    excludedCollegeCodes: filtersChanged ? [] : prior.excludedCollegeCodes,
  };
}

export function matchesInstitutionTypes(metaType: string, allowed: readonly InstitutionTypeFilter[]): boolean {
  if (allowed.length === 0) return true;
  const up = metaType.trim().toUpperCase();
  return allowed.some((t) => {
    if (t === "GOVERNMENT") {
      return up === "GOVERNMENT" || up === "UNIVERSITY" || up === "CONSTITUENT";
    }
    if (t === "AIDED") {
      return up === "AIDED" || up === "GOVERNMENT-AIDED" || up === "GOVERNMENT_AIDED";
    }
    if (t === "SFC") {
      return up === "SFC" || up === "SELF-FINANCING" || up === "SELF_FINANCING" || up === "PRIVATE";
    }
    return up === t;
  });
}

/**
 * Computes which candidate college codes are excluded under the active search state
 * (districts + institutionTypes + held status).
 */
export function filterCollegeCodesBySearchState(
  candidateCodes: readonly string[],
  searchState: ActiveSearchState,
  repo?: HistoricalRepository,
): { readonly allowed: string[]; readonly excluded: string[] } {
  const allowed: string[] = [];
  const excluded: string[] = [];
  for (const raw of candidateCodes) {
    const code = String(raw).trim();
    const meta = COHORT_300_METADATA[code] ?? COHORT_300_METADATA[String(parseInt(code, 10))];
    if (!meta) {
      excluded.push(code);
      continue;
    }
    if (repo?.isCollegeHeld(meta.code)) {
      excluded.push(meta.code);
      continue;
    }
    if (searchState.activeDistricts.length > 0) {
      const okDistrict = searchState.activeDistricts.some((d) =>
        matchesCollegeDistrictFilter(meta, d, searchState.institutionTypes[0] ?? ""),
      );
      if (!okDistrict) {
        excluded.push(meta.code);
        continue;
      }
    }
    if (searchState.institutionTypes.length > 0 && !matchesInstitutionTypes(meta.type, searchState.institutionTypes)) {
      excluded.push(meta.code);
      continue;
    }
    allowed.push(meta.code);
  }
  return { allowed: [...new Set(allowed)], excluded: [...new Set(excluded)] };
}

/**
 * Authoritatively enforces ActiveSearchState onto planner-proposed tool arguments so that:
 * - Follow-up refinements NEVER silently lose active districts, institutionTypes, years, rounds, or quota.
 * - Sample college IDs from prior results NEVER silently narrow district discovery searches.
 * - Excluded colleges are stripped from get_college_facts and get_historical_admissions calls.
 */
export function enforceSearchStateOnToolArgs(
  toolName: string,
  rawArgs: Record<string, unknown>,
  searchState: ActiveSearchState,
  repo?: HistoricalRepository,
): { readonly args: Record<string, unknown>; readonly droppedExcluded: string[] } {
  const args: Record<string, unknown> = { ...rawArgs };
  const droppedExcluded: string[] = [];

  if (toolName === "get_historical_admissions") {
    const proposedColleges = (args.collegeCodes as string[] | undefined) ?? [];
    const proposedDistricts = (args.districts as string[] | undefined) ?? [];
    const proposedTypes = (args.institutionTypes as InstitutionTypeFilter[] | undefined) ?? [];
    const proposedBranches = (args.branchCodes as string[] | undefined) ?? [];
    const proposedYears = (args.years as number[] | undefined) ?? [];
    const proposedRounds = (args.rounds as AllotmentRound[] | undefined) ?? [];

    const effectiveDistricts = proposedDistricts.length > 0 ? proposedDistricts : [...searchState.activeDistricts];
    const effectiveTypes = proposedTypes.length > 0 ? proposedTypes : [...searchState.institutionTypes];
    const effectiveBranches = proposedBranches.length > 0 ? proposedBranches : [...searchState.requestedProgrammeCodes];
    const effectiveYears = proposedYears.length > 0 ? proposedYears : [...searchState.years];
    const effectiveRounds = proposedRounds.length > 0 ? proposedRounds : [...searchState.rounds];
    const effectiveQuota = (args.quota as QuotaStream | undefined) ?? searchState.quota;

    let effectiveColleges: string[];
    if (searchState.explicitlySelectedCollegeCodes.length > 0) {
      // Explicit student selection exists: keep explicit codes (plus any newly validated explicit codes), filter against active types/districts
      const baseList = proposedColleges.length > 0 ? proposedColleges : [...searchState.explicitlySelectedCollegeCodes];
      const filtered = filterCollegeCodesBySearchState(baseList, { ...searchState, activeDistricts: effectiveDistricts, institutionTypes: effectiveTypes }, repo);
      effectiveColleges = filtered.allowed;
      droppedExcluded.push(...filtered.excluded);
    } else if (effectiveDistricts.length > 0 || effectiveTypes.length > 0) {
      // District / type discovery mode: NEVER allow sample college IDs to narrow the search!
      const priorSamples = new Set(searchState.lastDisplayedSampleCollegeCodes);
      const onlySampleCarryover =
        proposedColleges.length > 0 && proposedColleges.every((c) => priorSamples.has(c));
      if (onlySampleCarryover || proposedColleges.length > 0) {
        effectiveColleges = [];
      } else {
        effectiveColleges = [];
      }
    } else {
      effectiveColleges = proposedColleges;
    }

    args.collegeCodes = effectiveColleges;
    args.districts = effectiveDistricts;
    args.institutionTypes = effectiveTypes;
    args.branchCodes = effectiveBranches;
    args.years = effectiveYears;
    args.rounds = effectiveRounds;
    args.quota = effectiveQuota;
    return { args, droppedExcluded };
  }

  if (toolName === "get_college_facts") {
    const proposedColleges = (args.collegeCodes as string[] | undefined) ?? [];
    if (searchState.institutionTypes.length > 0 || searchState.activeDistricts.length > 0 || searchState.excludedCollegeCodes.length > 0) {
      const excludedSet = new Set(searchState.excludedCollegeCodes);
      const filtered = filterCollegeCodesBySearchState(proposedColleges, searchState, repo);
      const allowed = filtered.allowed.filter((c) => !excludedSet.has(c));
      droppedExcluded.push(...filtered.excluded, ...proposedColleges.filter((c) => excludedSet.has(c)));
      args.collegeCodes = allowed;
    }
    return { args, droppedExcluded: [...new Set(droppedExcluded)] };
  }

  return { args, droppedExcluded };
}

/**
 * Reconciles search state AFTER tool execution without EVER promoting displayed
 * sample college IDs into explicitlySelectedCollegeCodes.
 */
export function updateSearchStateAfterTools(input: {
  readonly state: ActiveSearchState;
  readonly toolName: string;
  readonly toolArgs: Record<string, unknown>;
  readonly resolvedCollegeCodes: readonly string[];
  readonly excludedCollegeCodes: readonly string[];
  readonly explicitMentionsOnly: boolean;
}): ActiveSearchState {
  const { state } = input;
  if (input.toolName === "resolve_entities" && input.explicitMentionsOnly && input.resolvedCollegeCodes.length > 0) {
    const explicit = [...new Set([...state.explicitlySelectedCollegeCodes, ...input.resolvedCollegeCodes])].slice(0, 6);
    const updated = { ...state, explicitlySelectedCollegeCodes: explicit };
    return { ...updated, scope: deriveSearchScope(updated) };
  }
  if (input.toolName === "get_historical_admissions") {
    const mergedDistricts = (input.toolArgs.districts as string[] | undefined)?.length
      ? (input.toolArgs.districts as string[])
      : state.activeDistricts;
    const mergedTypes = (input.toolArgs.institutionTypes as InstitutionTypeFilter[] | undefined)?.length
      ? (input.toolArgs.institutionTypes as InstitutionTypeFilter[])
      : state.institutionTypes;
    const mergedBranches = (input.toolArgs.branchCodes as string[] | undefined)?.length
      ? (input.toolArgs.branchCodes as string[])
      : state.requestedProgrammeCodes;
    const mergedYears = (input.toolArgs.years as number[] | undefined)?.length
      ? (input.toolArgs.years as number[])
      : state.years;
    const mergedRounds = (input.toolArgs.rounds as AllotmentRound[] | undefined)?.length
      ? (input.toolArgs.rounds as AllotmentRound[])
      : state.rounds;
    const excluded = [...new Set([...state.excludedCollegeCodes, ...input.excludedCollegeCodes])];
    const updated: ActiveSearchState = {
      ...state,
      activeDistricts: [...new Set(mergedDistricts)],
      institutionTypes: [...new Set(mergedTypes)],
      requestedProgrammeCodes: [...new Set(mergedBranches)],
      years: [...new Set(mergedYears)],
      rounds: [...new Set(mergedRounds)],
      quota: (input.toolArgs.quota as QuotaStream | undefined) ?? state.quota,
      lastDisplayedSampleCollegeCodes: [...new Set(input.resolvedCollegeCodes)].slice(0, 10),
      excludedCollegeCodes: excluded,
    };
    return { ...updated, scope: deriveSearchScope(updated) };
  }
  return state;
}
