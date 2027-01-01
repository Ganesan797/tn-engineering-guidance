import type { AllotmentRound, QuotaStream } from "../../m5/types.ts";
import type { InstitutionTypeFilter, PlannedToolCall, SystemBToolName } from "./types.ts";

export const ALLOWED_TOOL_NAMES: ReadonlySet<SystemBToolName> = new Set([
  "resolve_entities",
  "get_college_facts",
  "get_historical_admissions",
  "list_colleges_by_programme",
  "get_programme_guidance",
  "get_admission_rules",
  "get_financial_support",
]);

const FORBIDDEN_SENSITIVE_ARG_KEYS = new Set([
  "cutoff",
  "cutoffmark",
  "mark",
  "marks",
  "score",
  "community",
  "category",
  "caste",
  "income",
  "phone",
  "email",
  "aadhaar",
  "studentname",
  "name",
]);

const ALLOWED_KEYS_BY_TOOL: Readonly<Record<SystemBToolName, ReadonlySet<string>>> = {
  resolve_entities: new Set(["collegeMentions", "collegeCodes", "programmeMentions", "branchCodes"]),
  get_college_facts: new Set(["collegeCodes", "attributes"]),
  get_historical_admissions: new Set([
    "collegeCodes",
    "branchCodes",
    "districts",
    "institutionTypes",
    "years",
    "rounds",
    "quota",
  ]),
  list_colleges_by_programme: new Set(["branchCodes", "districts", "institutionTypes", "maxResults"]),
  get_programme_guidance: new Set(["branchCodes", "topics"]),
  get_admission_rules: new Set(["route", "year", "topics", "knowledgeIds"]),
  get_financial_support: new Set(["collegeCodes", "schemeIds", "topics"]),
};

const VALID_INSTITUTION_TYPES = new Set<InstitutionTypeFilter>([
  "GOVERNMENT",
  "AIDED",
  "SFC",
  "UNIVERSITY",
  "CONSTITUENT",
]);

const VALID_ROUNDS = new Set<AllotmentRound>(["ROUND_1", "ROUND_2", "ROUND_3"]);
const VALID_QUOTAS = new Set<QuotaStream>(["GENERAL_ACADEMIC", "GOVT_SCHOOL_7_5"]);
const VALID_KNOWLEDGE_IDS = new Set([
  "K01", "K02", "K03", "K04", "K05", "K06", "K07", "K08", "K09", "K10", "K11", "K12",
]);

export interface ToolValidationOutcome {
  readonly ok: boolean;
  readonly call: PlannedToolCall | null;
  readonly errors: readonly string[];
}

function asStringArray(value: unknown, maxLen: number): string[] | null {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return null;
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") return null;
    const trimmed = item.trim();
    if (trimmed) out.push(trimmed);
    if (out.length >= maxLen) break;
  }
  return out;
}

function asYearArray(value: unknown, maxLen: number): number[] | null {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return null;
  const out: number[] = [];
  for (const item of value) {
    const num = typeof item === "number" ? item : typeof item === "string" && /^\d{4}$/.test(item.trim()) ? Number(item.trim()) : NaN;
    if (!Number.isInteger(num) || num < 2000 || num > 2040) return null;
    out.push(num);
    if (out.length >= maxLen) break;
  }
  return [...new Set(out)];
}

export function normalizeAuthorizedToolName(rawName: string): SystemBToolName | null {
  const trimmed = rawName.trim();
  if (ALLOWED_TOOL_NAMES.has(trimmed as SystemBToolName)) return trimmed as SystemBToolName;
  // Normalize harmless internal whitespace around underscores (e.g. "get_ historical_admissions")
  // ONLY when it uniquely matches an authorized tool name.
  const collapsed = trimmed.replace(/\s*_\s*/g, "_").replace(/\s+/g, " ");
  if (ALLOWED_TOOL_NAMES.has(collapsed as SystemBToolName)) return collapsed as SystemBToolName;
  const snakeCandidate = collapsed.replace(/\s+/g, "_").toLowerCase();
  if (ALLOWED_TOOL_NAMES.has(snakeCandidate as SystemBToolName)) return snakeCandidate as SystemBToolName;
  return null;
}

export function validateToolCall(raw: unknown): ToolValidationOutcome {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, call: null, errors: ["TOOL_CALL_NOT_AN_OBJECT"] };
  }
  const obj = raw as Record<string, unknown>;
  const rawName = typeof obj.toolName === "string" ? obj.toolName : "";
  const name = normalizeAuthorizedToolName(rawName);
  if (!name) {
    return { ok: false, call: null, errors: [`UNSUPPORTED_TOOL:${rawName.trim() || "EMPTY"}`] };
  }
  const toolName = name as SystemBToolName;
  const rawArgs = obj.args === undefined ? {} : obj.args;
  if (!rawArgs || typeof rawArgs !== "object" || Array.isArray(rawArgs)) {
    return { ok: false, call: null, errors: [`INVALID_ARGS_OBJECT:${toolName}`] };
  }
  const argsObj = rawArgs as Record<string, unknown>;
  const allowedKeys = ALLOWED_KEYS_BY_TOOL[toolName];
  const errors: string[] = [];

  for (const k of Object.keys(argsObj)) {
    if (FORBIDDEN_SENSITIVE_ARG_KEYS.has(k.toLowerCase())) {
      errors.push(`FORBIDDEN_SENSITIVE_ARG:${toolName}.${k}`);
    } else if (!allowedKeys.has(k)) {
      errors.push(`UNKNOWN_ARG:${toolName}.${k}`);
    }
  }
  if (errors.length > 0) {
    return { ok: false, call: null, errors };
  }

  const normalized: Record<string, unknown> = {};

  if (toolName === "resolve_entities") {
    const cm = asStringArray(argsObj.collegeMentions, 8);
    const cc = asStringArray(argsObj.collegeCodes, 8);
    const pm = asStringArray(argsObj.programmeMentions, 8);
    const bc = asStringArray(argsObj.branchCodes, 8);
    if (!cm || !cc || !pm || !bc) return { ok: false, call: null, errors: ["INVALID_RESOLVE_ENTITIES_ARRAY"] };
    normalized.collegeMentions = cm;
    normalized.collegeCodes = cc.filter((c) => /^\d{1,4}$/.test(c));
    normalized.programmeMentions = pm;
    normalized.branchCodes = bc.map((b) => b.toUpperCase()).filter((b) => /^[A-Z0-9]{2,4}$/.test(b));
  } else if (toolName === "get_college_facts") {
    const cc = asStringArray(argsObj.collegeCodes, 5);
    const attrs = asStringArray(argsObj.attributes, 10);
    if (!cc || !attrs) return { ok: false, call: null, errors: ["INVALID_COLLEGE_FACTS_ARGS"] };
    normalized.collegeCodes = [...new Set(cc.filter((c) => /^\d{1,4}$/.test(c)))];
    normalized.attributes = attrs;
  } else if (toolName === "get_historical_admissions") {
    const cc = asStringArray(argsObj.collegeCodes, 6);
    const bc = asStringArray(argsObj.branchCodes, 6);
    const dists = asStringArray(argsObj.districts, 5);
    const rawTypes = asStringArray(argsObj.institutionTypes, 5);
    const yrs = asYearArray(argsObj.years, 6);
    const rawRounds = asStringArray(argsObj.rounds, 4);
    if (!cc || !bc || !dists || !rawTypes || !yrs || !rawRounds) {
      return { ok: false, call: null, errors: ["INVALID_HISTORICAL_ARGS"] };
    }
    const instTypes: InstitutionTypeFilter[] = [];
    for (const t of rawTypes) {
      const up = t.toUpperCase();
      if (up === "GOVT" || up === "GOVERNMENT") instTypes.push("GOVERNMENT");
      else if (up === "GOVT_AIDED" || up === "GOVERNMENT_AIDED" || up === "AIDED") instTypes.push("AIDED");
      else if (up === "PRIVATE" || up === "SELF_FINANCING" || up === "SFC") instTypes.push("SFC");
      else if (VALID_INSTITUTION_TYPES.has(up as InstitutionTypeFilter)) instTypes.push(up as InstitutionTypeFilter);
      else errors.push(`INVALID_INSTITUTION_TYPE:${t}`);
    }
    const rounds: AllotmentRound[] = [];
    for (const r of rawRounds) {
      const up = r.toUpperCase().replace(/\s+/g, " ");
      if (up === "R1" || up === "ROUND 1" || up === "ROUND1" || up === "ROUND_1") rounds.push("ROUND_1");
      else if (up === "R2" || up === "ROUND 2" || up === "ROUND2" || up === "ROUND_2") rounds.push("ROUND_2");
      else if (up === "R3" || up === "ROUND 3" || up === "ROUND3" || up === "ROUND_3") rounds.push("ROUND_3");
      else if (VALID_ROUNDS.has(up as AllotmentRound)) rounds.push(up as AllotmentRound);
      else errors.push(`INVALID_ROUND:${r}`);
    }
    let quota: QuotaStream = "GENERAL_ACADEMIC";
    if (argsObj.quota !== undefined && argsObj.quota !== null) {
      const qUp = String(argsObj.quota).trim().toUpperCase();
      if (VALID_QUOTAS.has(qUp as QuotaStream)) quota = qUp as QuotaStream;
      else errors.push(`INVALID_QUOTA:${argsObj.quota}`);
    }
    if (errors.length > 0) return { ok: false, call: null, errors };
    normalized.collegeCodes = [...new Set(cc.filter((c) => /^\d{1,4}$/.test(c)))];
    normalized.branchCodes = [...new Set(bc.map((b) => b.toUpperCase()).filter((b) => /^[A-Z0-9]{2,4}$/.test(b)))];
    normalized.districts = [...new Set(dists)];
    normalized.institutionTypes = [...new Set(instTypes)];
    normalized.years = yrs;
    normalized.rounds = [...new Set(rounds)];
    normalized.quota = quota;
  } else if (toolName === "list_colleges_by_programme") {
    const bc = asStringArray(argsObj.branchCodes, 6);
    const dists = asStringArray(argsObj.districts, 5);
    const rawTypes = asStringArray(argsObj.institutionTypes, 5);
    if (!bc || !dists || !rawTypes) {
      return { ok: false, call: null, errors: ["INVALID_LIST_COLLEGES_BY_PROGRAMME_ARGS"] };
    }
    const instTypes: InstitutionTypeFilter[] = [];
    for (const t of rawTypes) {
      const up = t.toUpperCase();
      if (up === "GOVT" || up === "GOVERNMENT") instTypes.push("GOVERNMENT");
      else if (up === "GOVT_AIDED" || up === "GOVERNMENT_AIDED" || up === "AIDED") instTypes.push("AIDED");
      else if (up === "PRIVATE" || up === "SELF_FINANCING" || up === "SFC") instTypes.push("SFC");
      else if (VALID_INSTITUTION_TYPES.has(up as InstitutionTypeFilter)) instTypes.push(up as InstitutionTypeFilter);
      else errors.push(`INVALID_INSTITUTION_TYPE:${t}`);
    }
    if (errors.length > 0) return { ok: false, call: null, errors };
    normalized.branchCodes = [...new Set(bc.map((b) => b.toUpperCase()).filter((b) => /^[A-Z0-9]{2,4}$/.test(b)))];
    normalized.districts = [...new Set(dists)];
    normalized.institutionTypes = [...new Set(instTypes)];
    if (typeof argsObj.maxResults === "number" && Number.isInteger(argsObj.maxResults)) {
      normalized.maxResults = Math.max(1, Math.min(30, argsObj.maxResults));
    }
  } else if (toolName === "get_programme_guidance") {
    const bc = asStringArray(argsObj.branchCodes, 5);
    const topics = asStringArray(argsObj.topics, 8);
    if (!bc || !topics) return { ok: false, call: null, errors: ["INVALID_PROGRAMME_GUIDANCE_ARGS"] };
    normalized.branchCodes = [...new Set(bc.map((b) => b.toUpperCase()).filter((b) => /^[A-Z0-9]{2,4}$/.test(b)))];
    normalized.topics = topics;
  } else if (toolName === "get_admission_rules") {
    const topics = asStringArray(argsObj.topics, 8);
    const kids = asStringArray(argsObj.knowledgeIds, 8);
    if (!topics || !kids) return { ok: false, call: null, errors: ["INVALID_ADMISSION_RULES_ARGS"] };
    normalized.route = typeof argsObj.route === "string" ? argsObj.route.trim().slice(0, 60) : "tnea";
    if (argsObj.year !== undefined && argsObj.year !== null) {
      const yr = typeof argsObj.year === "number" ? argsObj.year : Number(String(argsObj.year).trim());
      if (Number.isInteger(yr) && yr >= 2000 && yr <= 2040) normalized.year = yr;
      else return { ok: false, call: null, errors: [`INVALID_YEAR:${argsObj.year}`] };
    }
    normalized.topics = topics;
    normalized.knowledgeIds = [...new Set(kids.map((k) => k.toUpperCase()).filter((k) => VALID_KNOWLEDGE_IDS.has(k)))];
  } else if (toolName === "get_financial_support") {
    const cc = asStringArray(argsObj.collegeCodes, 5);
    const sids = asStringArray(argsObj.schemeIds, 8);
    const topics = asStringArray(argsObj.topics, 8);
    if (!cc || !sids || !topics) return { ok: false, call: null, errors: ["INVALID_FINANCIAL_ARGS"] };
    normalized.collegeCodes = [...new Set(cc.filter((c) => /^\d{1,4}$/.test(c)))];
    normalized.schemeIds = [...new Set(sids.map((s) => s.toUpperCase()))];
    normalized.topics = topics;
  }

  return { ok: true, call: { toolName, args: normalized }, errors: [] };
}

export const TOOL_SCHEMA_DESCRIPTION_FOR_PLANNER = `
Available read-only tools (NEVER pass student marks, cutoff, community, category, income, phone, email, or name into any tool argument):
1. resolve_entities({ collegeMentions?: string[], collegeCodes?: string[], programmeMentions?: string[], branchCodes?: string[] })
   - Use FIRST when college/programme names may be ambiguous, abbreviated, or need verified codes/offerings.
2. get_college_facts({ collegeCodes: string[], attributes?: string[] })
   - Governed institution type, district, autonomy, accreditation, facilities/hostels, NIRF snapshots, verified fees, and explicit unknowns.
3. get_historical_admissions({ collegeCodes?: string[], branchCodes?: string[], districts?: string[], institutionTypes?: ("GOVERNMENT"|"AIDED"|"SFC"|"UNIVERSITY"|"CONSTITUENT")[], years?: number[], rounds?: ("ROUND_1"|"ROUND_2"|"ROUND_3")[], quota?: "GENERAL_ACADEMIC"|"GOVT_SCHOOL_7_5" })
   - Governed historical provisional allotment observations. Local privacy layer automatically applies any current-turn cutoff/community filters.
4. list_colleges_by_programme({ branchCodes: string[], districts?: string[], institutionTypes?: ("GOVERNMENT"|"AIDED"|"SFC"|"UNIVERSITY"|"CONSTITUENT")[], maxResults?: number })
   - Lists governed colleges offering specific programme code(s) (e.g., FD, LE, TX, BM, PR) EVEN when historical admission rows are absent. Use this when students ask "which colleges offer X?".
5. get_programme_guidance({ branchCodes: string[], topics?: string[] })
   - Approved/general educational guidance: core subjects, practical/lab work, everyday examples, career directions, and higher-study paths.
6. get_admission_rules({ route?: string, year?: number, topics?: string[], knowledgeIds?: ("K01"|"K02"|"K03"|"K04"|"K05"|"K06"|"K07"|"K08"|"K09"|"K10"|"K11"|"K12")[] })
   - Official TNEA eligibility, nativity (K01), normalization/improvement (K02), 7.5% reservation (K03), counselling/supplementary (K04), Regular vs SS (K05), certificates/shortlist, future-year schedules, and Track-B eligibility boundaries.
7. get_financial_support({ collegeCodes?: string[], schemeIds?: string[], topics?: string[] })
   - Statutory fee support (K06 G.O. 221 7.5% tuition/hostel vs mess, K07 First Graduate, K08 Pudhumai Penn, K09 Tamil Pudhalvan, K10 Post-Matric/AICTE TFW) plus college-specific fee/verification status.
`.trim();
