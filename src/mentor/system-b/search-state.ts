import { COHORT_300_METADATA, matchesCollegeDistrictFilter } from "../../m5/cohort-metadata.ts";
import type { HistoricalRepository } from "../../m5/historical-data.ts";
import type { AllotmentRound, QuotaStream } from "../../m5/types.ts";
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
    institutionTypesExplicit: false,
    explicitlySelectedCollegeCodes: [],
    requestedProgrammeCodes: [],
    years: [],
    rounds: [],
    quota: "GENERAL_ACADEMIC",
    lastDisplayedSampleCollegeCodes: [],
    excludedCollegeCodes: [],
    hasActiveHistoricalSearch: false,
    hasActiveDirectorySearch: false,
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
  const rawInstTypes = normalizeFieldPatch<InstitutionTypeFilter>(obj.institutionTypes, (v) =>
    typeof v === "string" ? normalizeTypeToken(v) : null,
  );
  const instTypesExplicit =
    obj.institutionTypes && typeof obj.institutionTypes === "object" && !Array.isArray(obj.institutionTypes)
      ? (obj.institutionTypes as Record<string, unknown>).explicitUserFilter
      : undefined;
  const institutionTypes = rawInstTypes
    ? {
        ...rawInstTypes,
        ...(typeof instTypesExplicit === "boolean" ? { explicitUserFilter: instTypesExplicit } : {}),
      }
    : undefined;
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

  const patchSetsDistricts = Boolean(patch.districts && patch.districts.op !== "KEEP" && patch.districts.op !== "CLEAR");
  const patchSetsExplicitColleges = Boolean(
    patch.explicitCollegeCodes &&
    (patch.explicitCollegeCodes.op === "REPLACE" || patch.explicitCollegeCodes.op === "ADD") &&
    (patch.explicitCollegeCodes.values?.length ?? 0) > 0,
  );
  const patchReplacesExplicitColleges = Boolean(
    patch.explicitCollegeCodes?.op === "REPLACE" && (patch.explicitCollegeCodes.values?.length ?? 0) > 0,
  );
  const patchSetsTypes = Boolean(patch.institutionTypes && patch.institutionTypes.op !== "KEEP" && patch.institutionTypes.op !== "CLEAR");
  const explicitlyKeptTypes = patch.institutionTypes?.op === "KEEP" && prior.institutionTypes.length > 0 && !patchReplacesExplicitColleges;
  const explicitlyKeptDistricts = patch.districts?.op === "KEEP" && prior.activeDistricts.length > 0 && !patchReplacesExplicitColleges;

  // SE-02-C Checkpoint 2: Switching to newly named explicit colleges clears stale discovery filters
  // (e.g. switching from "Erode+Namakkal Govt+Aided" discovery to "Kongu & Bannari Amman").
  const activeDistricts = patchReplacesExplicitColleges && !patchSetsDistricts && !explicitlyKeptDistricts
    ? []
    : applyFieldPatch(prior.activeDistricts, patch.districts, (d) => d.trim());
  const rawNextTypes = patchReplacesExplicitColleges && !patchSetsTypes && !explicitlyKeptTypes
    ? []
    : applyFieldPatch(prior.institutionTypes, patch.institutionTypes);
  const explicitlySelectedCollegeCodes = applyFieldPatch(prior.explicitlySelectedCollegeCodes, patch.explicitCollegeCodes);

  // P0-C: Distinguish explicit user-specified institution filters from model-inferred ones.
  // When the student explicitly names colleges in the SAME turn with explicitUserFilter=false
  // (e.g. planner inferred ["UNIVERSITY"] from a college name like "University College"),
  // never let that inferred tag enter active filters and exclude the explicitly named colleges!
  const isModelInferredTypeWithExplicitColleges =
    patchSetsTypes &&
    patch.institutionTypes?.explicitUserFilter === false &&
    explicitlySelectedCollegeCodes.length > 0;

  const institutionTypes = isModelInferredTypeWithExplicitColleges ? prior.institutionTypes : rawNextTypes;
  const institutionTypesExplicit =
    patch.institutionTypes?.op === "CLEAR" || (patchReplacesExplicitColleges && !patchSetsTypes)
      ? false
      : patchSetsTypes && !isModelInferredTypeWithExplicitColleges
        ? patch.institutionTypes?.explicitUserFilter !== false
        : Boolean(prior.institutionTypesExplicit && institutionTypes.length > 0);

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
    patchSetsExplicitColleges ||
    JSON.stringify(activeDistricts) !== JSON.stringify(prior.activeDistricts) ||
    JSON.stringify(institutionTypes) !== JSON.stringify(prior.institutionTypes) ||
    JSON.stringify(explicitlySelectedCollegeCodes) !== JSON.stringify(prior.explicitlySelectedCollegeCodes) ||
    JSON.stringify(requestedProgrammeCodes) !== JSON.stringify(prior.requestedProgrammeCodes);

  const nextScope = deriveSearchScope({ activeDistricts, institutionTypes, explicitlySelectedCollegeCodes });
  return {
    scope: nextScope,
    activeDistricts,
    institutionTypes,
    institutionTypesExplicit,
    explicitlySelectedCollegeCodes,
    requestedProgrammeCodes,
    years,
    rounds,
    quota,
    lastDisplayedSampleCollegeCodes: filtersChanged ? [] : prior.lastDisplayedSampleCollegeCodes,
    excludedCollegeCodes: filtersChanged ? [] : prior.excludedCollegeCodes,
    hasActiveHistoricalSearch: nextScope === "NONE" ? false : Boolean(prior.hasActiveHistoricalSearch),
    hasActiveDirectorySearch: nextScope === "NONE" ? false : Boolean(prior.hasActiveDirectorySearch),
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
export function getExplicitlyClearedFields(
  patch: SearchStatePatch | null | undefined,
  topicReset: boolean,
): ReadonlySet<string> {
  const cleared = new Set<string>();
  if (topicReset) {
    cleared.add("districts");
    cleared.add("institutionTypes");
    cleared.add("explicitCollegeCodes");
    cleared.add("programmeCodes");
    cleared.add("years");
    cleared.add("rounds");
    cleared.add("quota");
    return cleared;
  }
  if (!patch) return cleared;
  if (patch.districts?.op === "CLEAR") cleared.add("districts");
  if (patch.institutionTypes?.op === "CLEAR") cleared.add("institutionTypes");
  if (patch.explicitCollegeCodes?.op === "CLEAR") cleared.add("explicitCollegeCodes");
  if (patch.programmeCodes?.op === "CLEAR") cleared.add("programmeCodes");
  if (patch.years?.op === "CLEAR") cleared.add("years");
  if (patch.rounds?.op === "CLEAR") cleared.add("rounds");
  if (patch.quota?.op === "CLEAR") cleared.add("quota");
  return cleared;
}

export function enforceSearchStateOnToolArgs(
  toolName: string,
  rawArgs: Record<string, unknown>,
  searchState: ActiveSearchState,
  repo?: HistoricalRepository,
  hydration?: {
    readonly resolvedBranchCodes?: readonly string[];
    readonly resolvedCollegeCodes?: readonly string[];
    readonly clearedFields?: ReadonlySet<string>;
  },
): {
  readonly args: Record<string, unknown>;
  readonly droppedExcluded: string[];
  readonly explicitFilterConflicts: string[];
} {
  const args: Record<string, unknown> = { ...rawArgs };
  const droppedExcluded: string[] = [];
  const explicitFilterConflicts: string[] = [];
  const cleared = hydration?.clearedFields ?? new Set<string>();
  const resolvedBranches = (hydration?.resolvedBranchCodes ?? []).map((b) => b.toUpperCase());

  if (toolName === "get_programme_guidance") {
    const proposedBranches = ((args.branchCodes as string[] | undefined) ?? []).map((b) => b.toUpperCase());
    if (proposedBranches.length > 0) {
      args.branchCodes = [...new Set(proposedBranches)].sort();
    } else if (resolvedBranches.length > 0) {
      args.branchCodes = [...new Set(resolvedBranches)].sort();
    } else if (!cleared.has("programmeCodes") && searchState.requestedProgrammeCodes.length > 0) {
      args.branchCodes = [...searchState.requestedProgrammeCodes].sort();
    }
    return { args, droppedExcluded, explicitFilterConflicts };
  }

  if (toolName === "list_colleges_by_programme") {
    const proposedDistricts = (args.districts as string[] | undefined) ?? [];
    const proposedTypes = (args.institutionTypes as InstitutionTypeFilter[] | undefined) ?? [];
    const proposedBranches = ((args.branchCodes as string[] | undefined) ?? []).map((b) => b.toUpperCase());
    args.districts = proposedDistricts.length > 0
      ? proposedDistricts
      : cleared.has("districts") ? [] : [...searchState.activeDistricts];
    args.institutionTypes = proposedTypes.length > 0
      ? proposedTypes
      : cleared.has("institutionTypes") ? [] : [...searchState.institutionTypes];
    args.branchCodes = proposedBranches.length > 0
      ? [...new Set(proposedBranches)].sort()
      : resolvedBranches.length > 0
        ? [...new Set(resolvedBranches)].sort()
        : cleared.has("programmeCodes") ? [] : [...searchState.requestedProgrammeCodes].sort();
    return { args, droppedExcluded, explicitFilterConflicts };
  }

  if (toolName === "get_historical_admissions") {
    const proposedColleges = (args.collegeCodes as string[] | undefined) ?? [];
    const proposedDistricts = (args.districts as string[] | undefined) ?? [];
    const proposedTypes = (args.institutionTypes as InstitutionTypeFilter[] | undefined) ?? [];
    const proposedBranches = ((args.branchCodes as string[] | undefined) ?? []).map((b) => b.toUpperCase());
    const proposedYears = (args.years as number[] | undefined) ?? [];
    const proposedRounds = (args.rounds as AllotmentRound[] | undefined) ?? [];

    const effectiveDistricts = proposedDistricts.length > 0
      ? proposedDistricts
      : cleared.has("districts") ? [] : [...searchState.activeDistricts];
    const effectiveTypes = proposedTypes.length > 0
      ? proposedTypes
      : cleared.has("institutionTypes") ? [] : [...searchState.institutionTypes];
    const effectiveBranches = proposedBranches.length > 0
      ? [...new Set(proposedBranches)].sort()
      : resolvedBranches.length > 0
        ? [...new Set(resolvedBranches)].sort()
        : cleared.has("programmeCodes") ? [] : [...searchState.requestedProgrammeCodes].sort();
    const effectiveYears = proposedYears.length > 0
      ? proposedYears
      : cleared.has("years") ? [] : [...searchState.years];
    const effectiveRounds = proposedRounds.length > 0
      ? proposedRounds
      : cleared.has("rounds") ? [] : [...searchState.rounds];
    const effectiveQuota = (args.quota as QuotaStream | undefined) ?? searchState.quota;

    let effectiveColleges: string[];
    if (searchState.explicitlySelectedCollegeCodes.length > 0) {
      const baseList = proposedColleges.length > 0 ? proposedColleges : [...searchState.explicitlySelectedCollegeCodes];
      const explicitSet = new Set(searchState.explicitlySelectedCollegeCodes);
      const filtered = filterCollegeCodesBySearchState(
        baseList,
        { ...searchState, activeDistricts: effectiveDistricts, institutionTypes: effectiveTypes },
        repo,
      );
      if (searchState.institutionTypesExplicit) {
        // Explicit student filter genuinely conflicts with an explicitly named college:
        // preserve governed truth and record explicitFilterConflicts (never silently ignore or fake compliance).
        for (const c of filtered.excluded) {
          if (explicitSet.has(c)) {
            const actualType = COHORT_300_METADATA[c]?.type?.toUpperCase() ?? "UNKNOWN";
            explicitFilterConflicts.push(`EXPLICIT_COLLEGE_FILTER_CONFLICT:${c}:ACTUAL_${actualType}_vs_FILTER_${effectiveTypes.join(",")}`);
          }
        }
        effectiveColleges = filtered.allowed;
        droppedExcluded.push(...filtered.excluded);
      } else {
        // Model-inferred institutionTypes must NEVER silently exclude explicitly named colleges!
        effectiveColleges = [...new Set([...filtered.allowed, ...baseList.filter((c) => explicitSet.has(c))])];
        droppedExcluded.push(...filtered.excluded.filter((c) => !explicitSet.has(c)));
      }
    } else if (effectiveDistricts.length > 0 || effectiveTypes.length > 0) {
      effectiveColleges = [];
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
    return { args, droppedExcluded, explicitFilterConflicts };
  }

  if (toolName === "get_college_facts") {
    const proposedColleges = (args.collegeCodes as string[] | undefined) ?? [];
    const explicitSet = new Set(searchState.explicitlySelectedCollegeCodes);
    if (searchState.institutionTypes.length > 0 || searchState.activeDistricts.length > 0 || searchState.excludedCollegeCodes.length > 0) {
      const excludedSet = new Set(searchState.excludedCollegeCodes);
      const filtered = filterCollegeCodesBySearchState(proposedColleges, searchState, repo);
      if (searchState.institutionTypesExplicit || proposedColleges.every((c) => !explicitSet.has(c))) {
        const allowed = filtered.allowed.filter((c) => !excludedSet.has(c));
        for (const c of filtered.excluded) {
          if (explicitSet.has(c) && searchState.institutionTypesExplicit) {
            const actualType = COHORT_300_METADATA[c]?.type?.toUpperCase() ?? "UNKNOWN";
            explicitFilterConflicts.push(`EXPLICIT_COLLEGE_FILTER_CONFLICT:${c}:ACTUAL_${actualType}_vs_FILTER_${searchState.institutionTypes.join(",")}`);
          }
        }
        droppedExcluded.push(...filtered.excluded, ...proposedColleges.filter((c) => excludedSet.has(c)));
        args.collegeCodes = allowed;
      } else {
        // Explicit student-named colleges protected from non-explicit/inferred type filters
        const kept = proposedColleges.filter((c) => explicitSet.has(c) || (!excludedSet.has(c) && filtered.allowed.includes(c)));
        droppedExcluded.push(...proposedColleges.filter((c) => !kept.includes(c)));
        args.collegeCodes = [...new Set(kept)];
      }
    }
    return { args, droppedExcluded: [...new Set(droppedExcluded)], explicitFilterConflicts };
  }

  return { args, droppedExcluded, explicitFilterConflicts };
}

/**
 * Reconciles search state AFTER tool execution without EVER promoting displayed
 * sample college IDs into explicitlySelectedCollegeCodes.
 * Persists discussed/resolved programme codes across resolve_entities,
 * get_programme_guidance, AND get_historical_admissions.
 */
export function updateSearchStateAfterTools(input: {
  readonly state: ActiveSearchState;
  readonly toolName: string;
  readonly toolArgs: Record<string, unknown>;
  readonly resolvedCollegeCodes: readonly string[];
  readonly resolvedBranchCodes?: readonly string[];
  readonly excludedCollegeCodes: readonly string[];
  readonly explicitMentionsOnly: boolean;
  readonly replacedProgrammes?: boolean;
  readonly clearedDiscoveryFiltersForExplicitColleges?: boolean;
}): ActiveSearchState {
  const { state } = input;
  const incomingBranches = [
    ...((input.toolArgs.branchCodes as string[] | undefined) ?? []),
    ...(input.resolvedBranchCodes ?? []),
  ].map((b) => b.toUpperCase()).filter((b) => /^[A-Z0-9]{2,4}$/.test(b));

  if (input.toolName === "resolve_entities") {
    const clearStale = Boolean(input.clearedDiscoveryFiltersForExplicitColleges && input.explicitMentionsOnly && input.resolvedCollegeCodes.length > 0);
    const explicit = input.explicitMentionsOnly && input.resolvedCollegeCodes.length > 0
      ? clearStale
        ? [...new Set(input.resolvedCollegeCodes)].slice(0, 6)
        : [...new Set([...state.explicitlySelectedCollegeCodes, ...input.resolvedCollegeCodes])].slice(0, 6)
      : state.explicitlySelectedCollegeCodes;
    const programmes = incomingBranches.length > 0
      ? input.replacedProgrammes
        ? [...new Set(incomingBranches)].sort()
        : [...new Set([...state.requestedProgrammeCodes, ...incomingBranches])].sort()
      : state.requestedProgrammeCodes;
    const updated: ActiveSearchState = {
      ...state,
      ...(clearStale
        ? {
            activeDistricts: [],
            institutionTypes: [],
            institutionTypesExplicit: false,
            excludedCollegeCodes: [],
            lastDisplayedSampleCollegeCodes: [],
          }
        : {}),
      explicitlySelectedCollegeCodes: explicit,
      requestedProgrammeCodes: programmes,
    };
    return { ...updated, scope: deriveSearchScope(updated) };
  }

  if (input.toolName === "get_programme_guidance") {
    if (incomingBranches.length === 0) return state;
    return {
      ...state,
      requestedProgrammeCodes: [...new Set(incomingBranches)].sort(),
    };
  }

  if (input.toolName === "list_colleges_by_programme") {
    const mergedDistricts = (input.toolArgs.districts as string[] | undefined)?.length
      ? (input.toolArgs.districts as string[])
      : state.activeDistricts;
    const mergedTypes = (input.toolArgs.institutionTypes as InstitutionTypeFilter[] | undefined)?.length
      ? (input.toolArgs.institutionTypes as InstitutionTypeFilter[])
      : state.institutionTypes;
    const mergedBranches = incomingBranches.length > 0
      ? [...new Set(incomingBranches)].sort()
      : state.requestedProgrammeCodes;
    const updated: ActiveSearchState = {
      ...state,
      activeDistricts: [...new Set(mergedDistricts)],
      institutionTypes: [...new Set(mergedTypes)],
      requestedProgrammeCodes: mergedBranches,
      hasActiveDirectorySearch: true,
    };
    return { ...updated, scope: deriveSearchScope(updated) };
  }

  if (input.toolName === "get_historical_admissions") {
    const mergedDistricts = (input.toolArgs.districts as string[] | undefined)?.length
      ? (input.toolArgs.districts as string[])
      : state.activeDistricts;
    const mergedTypes = (input.toolArgs.institutionTypes as InstitutionTypeFilter[] | undefined)?.length
      ? (input.toolArgs.institutionTypes as InstitutionTypeFilter[])
      : state.institutionTypes;
    const mergedBranches = incomingBranches.length > 0
      ? [...new Set(incomingBranches)].sort()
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
      requestedProgrammeCodes: mergedBranches,
      years: [...new Set(mergedYears)],
      rounds: [...new Set(mergedRounds)],
      quota: (input.toolArgs.quota as QuotaStream | undefined) ?? state.quota,
      lastDisplayedSampleCollegeCodes: [...new Set(input.resolvedCollegeCodes)].slice(0, 10),
      excludedCollegeCodes: excluded,
      hasActiveHistoricalSearch: true,
    };
    return { ...updated, scope: deriveSearchScope(updated) };
  }
  return state;
}
