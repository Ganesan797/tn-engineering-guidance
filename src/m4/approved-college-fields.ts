// @ts-expect-error Node built-in types are not installed in this offline project.
import { createHash } from "node:crypto";
// @ts-expect-error Node built-in types are not installed in this offline project.
import { readFileSync } from "node:fs";

const EXPECTED_CSV_HASHES = Object.freeze({
  "batch-supported.csv": "114cfb51bd6463282efcfab3a821847953c9dc7445d10a9507a438378d5412ff",
  "batch-exceptions.csv": "a848606d097f4b720e0910d4c36ca585d3824ec424cb4db8a67b73a6e4d9a150",
  "field-provenance.csv": "86bcb43bb1ecb0e7cffbe1365412373a08fd487f5692dff39214f083bfbc5336",
});

const BOOKLET_URL = "https://static.tneaonline.org/docs/Information_about_colleges_2026.pdf";
const DIRECTORY_ROOT = new URL("../../experiments/m4-governance-census/directory-candidates-2026/", import.meta.url);
const HELD_IDENTITY_CODES = new Set(["1133", "1301", "1424", "2345", "2776", "3815"]);
const EXTRA_FIELD_NAMES = [
  "address",
  "taluk",
  "pincode",
  "website",
  "phone_fax",
  "email",
  "autonomous_status",
  "minority_status",
] as const;

const TYPE_MAP: ReadonlyMap<string, string> = new Map([
  ["GOVERNMENT COLLEGES", "GOVERNMENT"],
  ["GOVERNMENT AIDED COLLEGES", "AIDED"],
  ["SELF FINANCING ENGINEERING COLLEGES", "PRIVATE"],
  ["UNIVERSITY DEPARTMENTS", "UNIVERSITY"],
  ["CONSTITUENT COLLEGES", "UNIVERSITY"],
]);

/** Canonical Tamil Nadu district key and display mappings so official spelling variants never split search/filters. */
const DISTRICT_SPELLING_CANONICAL: ReadonlyMap<string, { readonly key: string; readonly display: string }> = new Map([
  ["chengalpattu", { key: "chengalpattu", display: "Chengalpattu" }],
  ["chengalpet", { key: "chengalpattu", display: "Chengalpattu" }],
  ["kancheepuram", { key: "kanchipuram", display: "Kanchipuram" }],
  ["kanchipuram", { key: "kanchipuram", display: "Kanchipuram" }],
  ["kanniyakumari", { key: "kanniyakumari", display: "Kanniyakumari" }],
  ["kanyakumari", { key: "kanniyakumari", display: "Kanniyakumari" }],
  ["nagapattinam", { key: "nagapattinam", display: "Nagapattinam" }],
  ["nagappattinam", { key: "nagapattinam", display: "Nagapattinam" }],
  ["sivaganga", { key: "sivagangai", display: "Sivagangai" }],
  ["sivagangai", { key: "sivagangai", display: "Sivagangai" }],
  ["thiruvallur", { key: "tiruvallur", display: "Tiruvallur" }],
  ["tiruvallur", { key: "tiruvallur", display: "Tiruvallur" }],
  ["thiruvannamalai", { key: "tiruvannamalai", display: "Tiruvannamalai" }],
  ["tiruvannamalai", { key: "tiruvannamalai", display: "Tiruvannamalai" }],
  ["thoothukudi", { key: "thoothukudi", display: "Thoothukudi" }],
  ["tuticorin", { key: "thoothukudi", display: "Thoothukudi" }],
  ["tiruchirapalli", { key: "tiruchirappalli", display: "Tiruchirappalli" }],
  ["tiruchirappalli", { key: "tiruchirappalli", display: "Tiruchirappalli" }],
  ["trichirappalli", { key: "tiruchirappalli", display: "Tiruchirappalli" }],
  ["trichy", { key: "tiruchirappalli", display: "Tiruchirappalli" }],
  ["tirupathur", { key: "tirupathur", display: "Tirupathur" }],
  ["tirupattur", { key: "tirupathur", display: "Tirupathur" }],
  ["villupuram", { key: "villupuram", display: "Villupuram" }],
  ["viluppuram", { key: "villupuram", display: "Villupuram" }],
]);

export function normalizeCanonicalDistrictKey(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (!cleaned) return "";
  return DISTRICT_SPELLING_CANONICAL.get(cleaned)?.key ?? cleaned;
}

export function formatCanonicalDistrictDisplay(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  const hit = DISTRICT_SPELLING_CANONICAL.get(cleaned.toLowerCase());
  if (hit) return hit.display;
  return cleaned.toLowerCase().replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

export type ApprovedOfficialWebsiteStatus =
  | "VERIFIED_BOOKLET_URL"
  | "MULTI_URL_UNSPLIT"
  | "MALFORMED_SOURCE_STRING";

export interface ParsedOfficialWebsite {
  readonly display: string;
  readonly href: string | null;
  readonly status: ApprovedOfficialWebsiteStatus;
}

export interface ApprovedWebsiteEvidence extends ParsedOfficialWebsite {
  readonly year: string;
  readonly url: string;
  readonly printedPage: string;
  readonly pdfPage: string;
}

export interface ApprovedFieldEvidence {
  readonly field: string;
  readonly value: string;
  readonly year: string;
  readonly url: string;
  readonly printedPage: string;
  readonly pdfPage: string;
  readonly recordId: string;
  readonly identityDecision: string;
  readonly approval: string;
}

export interface ApprovedFieldSourceCitation {
  readonly field: "district" | "institution_type";
  readonly url: string;
  readonly year: string;
  readonly printedPage: string;
  readonly pdfPage: string;
}

export interface ApprovedCollegeFields {
  readonly code: string;
  readonly district: string | null;
  readonly districtRaw: string | null;
  readonly districtHeld: boolean;
  readonly districtHoldReasons: readonly string[];
  readonly identityHeld: boolean;
  readonly previousYearHeld: boolean;
  readonly type: string | null;
  readonly fieldEvidence: readonly ApprovedFieldSourceCitation[];
  readonly metadata: readonly ApprovedFieldEvidence[];
  readonly officialWebsite: ApprovedWebsiteEvidence | null;
}

export interface ApprovedCollegeFieldsRegistry {
  readonly byCode: ReadonlyMap<string, ApprovedCollegeFields>;
  readonly get: (code: string) => ApprovedCollegeFields | null;
}

/**
 * Normalizes a literal website string from the approved 2026 booklet without guessing
 * when the source string concatenates multiple hosts or contains malformed punctuation.
 */
export function parseApprovedOfficialWebsite(rawValue: string): ParsedOfficialWebsite | null {
  const display = rawValue.trim();
  if (!display) return null;
  if (/\s|@/.test(display)) {
    return { display, href: null, status: "MALFORMED_SOURCE_STRING" };
  }
  const hasHttpScheme = /^https?:\/\//i.test(display);
  if (!hasHttpScheme && display.includes(":")) {
    return { display, href: null, status: "MALFORMED_SOURCE_STRING" };
  }
  const withoutScheme = hasHttpScheme ? display.replace(/^https?:\/\//i, "") : display;
  const slashIdx = withoutScheme.indexOf("/");
  if (slashIdx >= 0) {
    const restPath = withoutScheme.slice(slashIdx + 1);
    if (/(?:^|\/)(?:www\.|[a-z0-9-]+\.(?:edu|ac|org|net|com|gov)\.in\b|[a-z0-9-]+\.edu\b)/i.test(restPath)) {
      return { display, href: null, status: "MULTI_URL_UNSPLIT" };
    }
  }
  const candidate = hasHttpScheme ? display : `https://${display}`;
  try {
    const parsed = new URL(candidate);
    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      parsed.username ||
      parsed.password ||
      !parsed.hostname.includes(".")
    ) {
      return { display, href: null, status: "MALFORMED_SOURCE_STRING" };
    }
    return { display, href: parsed.toString(), status: "VERIFIED_BOOKLET_URL" };
  } catch {
    return { display, href: null, status: "MALFORMED_SOURCE_STRING" };
  }
}

function parseCsv(text: string): Array<Record<string, string>> {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"' && cell === "") {
      quoted = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (quoted || row.length || cell) throw new Error("Invalid directory CSV termination");
  const headers = rows.shift();
  if (!headers || new Set(headers).size !== headers.length) throw new Error("Invalid directory CSV headers");
  return rows.map((values) => {
    if (values.length !== headers.length) throw new Error("Invalid directory CSV row");
    return Object.fromEntries(headers.map((h, i) => [h, values[i] ?? ""]));
  });
}

let cachedDefaultRegistry: ApprovedCollegeFieldsRegistry | null = null;

const defaultReadFile = (name: keyof typeof EXPECTED_CSV_HASHES): Uint8Array =>
  readFileSync(new URL(name, DIRECTORY_ROOT));

export function loadApprovedCollegeFields(
  read?: (name: keyof typeof EXPECTED_CSV_HASHES) => string | Uint8Array,
  useCache = read === undefined
): ApprovedCollegeFieldsRegistry {
  if (useCache && cachedDefaultRegistry) return cachedDefaultRegistry;
  const activeRead = read ?? defaultReadFile;

  const data: Partial<Record<keyof typeof EXPECTED_CSV_HASHES, Array<Record<string, string>>>> = {};
  for (const [name, hash] of Object.entries(EXPECTED_CSV_HASHES) as Array<
    [keyof typeof EXPECTED_CSV_HASHES, string]
  >) {
    const bytes = activeRead(name);
    if (createHash("sha256").update(bytes).digest("hex") !== hash) {
      throw new Error(`Directory approval hash mismatch: ${name}`);
    }
    data[name] = parseCsv(typeof bytes === "string" ? bytes : new TextDecoder().decode(bytes));
  }

  const manifest = data["batch-supported.csv"]!;
  const exceptions = data["batch-exceptions.csv"]!;
  const provenance = data["field-provenance.csv"]!;

  const allowed = new Set(manifest.map((r) => r.record_id));
  const held = new Set(exceptions.map((r) => r.record_id));
  if (
    allowed.size !== 8622 ||
    manifest.length !== 8622 ||
    held.size !== 191 ||
    exceptions.length !== 191 ||
    [...allowed].some((x) => held.has(x))
  ) {
    throw new Error("Invalid directory approval sets");
  }

  const fields = new Map<string, Record<string, string>>();
  const allCodes = new Set<string>();
  for (const f of provenance) {
    allCodes.add(f.college_code);
    const key = `F|${f.college_code}|${f.field}`;
    if (fields.has(key)) throw new Error("Duplicate directory field");
    fields.set(key, f);
  }
  for (const e of exceptions) {
    if (e.college_code) allCodes.add(e.college_code);
  }

  const identityHeldCodes = new Set<string>(HELD_IDENTITY_CODES);
  const previousYearHeldCodes = new Set<string>();
  const districtHoldReasonsByCode = new Map<string, Set<string>>();
  const addDistrictHoldReason = (code: string, reason: string) => {
    let set = districtHoldReasonsByCode.get(code);
    if (!set) {
      set = new Set<string>();
      districtHoldReasonsByCode.set(code, set);
    }
    set.add(reason);
  };

  for (const ex of exceptions) {
    const code = ex.college_code;
    if (!code) continue;
    if (ex.kind === "IDENTITY_JOIN" || ex.disposition.includes("IDENTITY_DIFFERENCE")) {
      identityHeldCodes.add(code);
      addDistrictHoldReason(code, ex.disposition);
    }
    if (
      ex.disposition.includes("PREVIOUS_YEAR_HEADER") ||
      ex.disposition.includes("SOURCE_STATUS_NOT_PUBLISHED") ||
      (ex.kind === "FIELD" && ex.field_or_programme === "district" && ex.source_field_status === "NEEDS_REVIEW")
    ) {
      previousYearHeldCodes.add(code);
      addDistrictHoldReason(code, ex.disposition);
    }
    if (
      ex.kind === "DISTRICT_HEADER" ||
      (ex.kind === "FIELD" &&
        (ex.field_or_programme === "district" || ex.field_or_programme === "matrix_district_conflict"))
    ) {
      addDistrictHoldReason(code, ex.disposition);
    }
  }

  const getField = (code: string, field: string): Record<string, string> | null => {
    const key = `F|${code}|${field}`;
    const f = fields.get(key);
    if (!allowed.has(key) || held.has(key)) return null;
    if (!f || f.status !== "OFFICIAL_SUPPORTED" || f.source_year !== "2026") return null;
    return f;
  };

  const byCode = new Map<string, ApprovedCollegeFields>();
  for (const code of allCodes) {
    const identityHeld = identityHeldCodes.has(code);
    const previousYearHeld = previousYearHeldCodes.has(code);
    const distReasons = [...(districtHoldReasonsByCode.get(code) ?? [])];
    const distRow = !identityHeld && !previousYearHeld && distReasons.length === 0 ? getField(code, "district") : null;
    const districtHeld = distReasons.length > 0 || identityHeld || previousYearHeld || !distRow;
    const districtRaw = distRow ? distRow.value.trim() : null;
    const district = districtRaw ? formatCanonicalDistrictDisplay(districtRaw) : null;

    const typeRow = !identityHeld && !previousYearHeld ? getField(code, "institution_type") : null;
    const type = typeRow ? (TYPE_MAP.get(typeRow.value.trim()) ?? null) : null;

    const fieldEvidence: ApprovedFieldSourceCitation[] = [];
    if (distRow && district) {
      fieldEvidence.push({
        field: "district",
        url: distRow.source_url,
        year: distRow.source_year,
        printedPage: distRow.printed_page,
        pdfPage: distRow.pdf_page,
      });
    }
    if (typeRow && type) {
      fieldEvidence.push({
        field: "institution_type",
        url: typeRow.source_url,
        year: typeRow.source_year,
        printedPage: typeRow.printed_page,
        pdfPage: typeRow.pdf_page,
      });
    }

    const metadata: ApprovedFieldEvidence[] = [];
    if (!identityHeld && !previousYearHeld) {
      for (const field of EXTRA_FIELD_NAMES) {
        if (code === "4" && (field === "autonomous_status" || field === "minority_status")) continue;
        if ((code === "1303" || code === "4967") && field === "taluk") continue;
        const f = getField(code, field);
        if (f && f.value.trim() && f.source_url === BOOKLET_URL && /^[1-9]\d*$/.test(f.pdf_page)) {
          metadata.push({
            field,
            value: f.value,
            year: f.source_year,
            url: f.source_url,
            printedPage: f.printed_page,
            pdfPage: f.pdf_page,
            recordId: `F|${code}|${field}`,
            identityDecision: "docs/planning/m4_b_owner_decisions_2026-10-28.md",
            approval: "experiments/m4-governance-census/directory-candidates-2026/owner-batch-decision-2026-10-29.md",
          });
        }
      }
    }

    const webEntry = metadata.find((m) => m.field === "website");
    const parsedWeb = webEntry ? parseApprovedOfficialWebsite(webEntry.value) : null;
    const officialWebsite: ApprovedWebsiteEvidence | null =
      webEntry && parsedWeb
        ? {
            ...parsedWeb,
            year: webEntry.year,
            url: webEntry.url,
            printedPage: webEntry.printedPage,
            pdfPage: webEntry.pdfPage,
          }
        : null;

    byCode.set(code, {
      code,
      district,
      districtRaw,
      districtHeld,
      districtHoldReasons: distReasons,
      identityHeld,
      previousYearHeld,
      type,
      fieldEvidence,
      metadata,
      officialWebsite,
    });
  }

  const registry: ApprovedCollegeFieldsRegistry = {
    byCode,
    get: (code) => byCode.get(code) ?? null,
  };
  if (useCache) cachedDefaultRegistry = registry;
  return registry;
}

export function getApprovedCollegeFields(code: string): ApprovedCollegeFields | null {
  return loadApprovedCollegeFields().get(code);
}

/**
 * Normalize booklet autonomy strings ("Yes", "yes", "No", "no") without
 * mutating the SHA-256 verified source CSVs. Unknown values stay null.
 */
export function normalizeAutonomyStatus(raw: string | null | undefined): boolean | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === "yes") return true;
  if (cleaned === "no") return false;
  return null;
}

/**
 * Extract human-reviewable candidate URLs from an unsplit multi-URL booklet
 * string (e.g. "www.annauniv.edu/www.mitindia.edu"). Never promotes an unsplit
 * string into a verified single href automatically.
 */
export function extractMultiUrlCandidates(display: string): readonly string[] {
  const cleaned = display.trim();
  if (!cleaned) return [];
  const parts = cleaned
    .split(/(?:\/+|\s+|,|;)(?=www\.|https?:\/\/)/i)
    .map((p) => p.trim().replace(/\/+$/, ""))
    .filter((p) => p.includes("."));
  return [...new Set(parts)];
}

export interface MetadataHygieneAuditSummary {
  readonly totalColleges: number;
  readonly districtHeldCodes: readonly string[];
  readonly identityHeldCodes: readonly string[];
  readonly multiUrlWebsiteCodes: readonly { readonly code: string; readonly display: string; readonly candidates: readonly string[] }[];
  readonly malformedWebsiteCodes: readonly { readonly code: string; readonly display: string }[];
  readonly missingWebsiteCodes: readonly string[];
  readonly lowercaseAutonomyNormalizedCodes: readonly string[];
}

/**
 * Non-mutating hygiene audit over the SHA-256 verified M4/SF-02 registry.
 * Preserves all existing holds when authoritative source evidence is ambiguous
 * or conflicting.
 */
export function auditApprovedMetadataHygiene(): MetadataHygieneAuditSummary {
  const registry = loadApprovedCollegeFields();
  const districtHeldCodes: string[] = [];
  const identityHeldCodes: string[] = [];
  const multiUrlWebsiteCodes: Array<{ code: string; display: string; candidates: readonly string[] }> = [];
  const malformedWebsiteCodes: Array<{ code: string; display: string }> = [];
  const missingWebsiteCodes: string[] = [];
  const lowercaseAutonomyNormalizedCodes: string[] = [];

  for (const [code, entry] of [...registry.byCode.entries()].sort((a, b) => Number(a[0]) - Number(b[0]))) {
    if (entry.districtHeld) districtHeldCodes.push(code);
    if (entry.identityHeld) identityHeldCodes.push(code);
    if (!entry.officialWebsite) {
      missingWebsiteCodes.push(code);
    } else if (entry.officialWebsite.status === "MULTI_URL_UNSPLIT") {
      multiUrlWebsiteCodes.push({
        code,
        display: entry.officialWebsite.display,
        candidates: extractMultiUrlCandidates(entry.officialWebsite.display),
      });
    } else if (entry.officialWebsite.status === "MALFORMED_SOURCE_STRING") {
      malformedWebsiteCodes.push({ code, display: entry.officialWebsite.display });
    }
    const rawAuto = entry.metadata.find((m) => m.field === "autonomous_status")?.value;
    if (rawAuto && rawAuto.trim() === "yes" && normalizeAutonomyStatus(rawAuto) === true) {
      lowercaseAutonomyNormalizedCodes.push(code);
    }
  }

  return {
    totalColleges: registry.byCode.size,
    districtHeldCodes,
    identityHeldCodes,
    multiUrlWebsiteCodes,
    malformedWebsiteCodes,
    missingWebsiteCodes,
    lowercaseAutonomyNormalizedCodes,
  };
}
