/**
 * M11-T04B — Reusable Institutional Wave Validation & Coverage Matrix Runner.
 *
 * Reusable for Wave 1, Wave 2, and Wave 3 with zero code changes:
 *   node --disable-warning=ExperimentalWarning --experimental-strip-types scripts/m11_t04b_ingest_wave.mts --wave 1
 */
import { COHORT_300_METADATA } from "../src/m5/cohort-metadata.ts";
import {
  WAVE_1_COLLEGE_CODES,
  WAVE_2_CUMULATIVE_CODES,
  WAVE_3_CUMULATIVE_CODES,
} from "../src/m5/institutional-cohort.ts";
import {
  ALL_100_INSTITUTIONAL_PROFILES,
  ALL_100_SOURCE_MANIFEST,
} from "../src/m5/institutional-profiles-wave1.ts";
import {
  INSTITUTIONAL_DIMENSION_KEYS,
  buildFieldCoverageMatrix,
  createEmptyInstitutionalProfile,
  validateInstitutionalProfile,
  validateSourceManifest,
} from "../src/m5/institutional-validation.ts";

const waveArgIdx = process.argv.indexOf("--wave");
const wave = waveArgIdx >= 0 ? Number(process.argv[waveArgIdx + 1]) : 1;
const asOf = new Date().toISOString().slice(0, 10);

const codes =
  wave === 3 ? WAVE_3_CUMULATIVE_CODES : wave === 2 ? WAVE_2_CUMULATIVE_CODES : WAVE_1_COLLEGE_CODES;

const manifestResult = validateSourceManifest(ALL_100_SOURCE_MANIFEST);
let errors = manifestResult.valid ? 0 : manifestResult.issues.length;
const totalsByStatus: Record<string, number> = {};
const perDimension: Record<string, Record<string, number>> = {};
for (const key of INSTITUTIONAL_DIMENSION_KEYS) {
  perDimension[key] = {};
}

const rowsOut = [];
for (const code of codes) {
  const profile = ALL_100_INSTITUTIONAL_PROFILES.get(code) ?? createEmptyInstitutionalProfile(code);
  const vr = validateInstitutionalProfile(profile, ALL_100_SOURCE_MANIFEST, asOf);
  if (!vr.valid) errors += vr.issues.filter((i) => i.severity === "ERROR").length;
  const matrix = buildFieldCoverageMatrix(profile, asOf);
  const summary: Record<string, string> = {};
  for (const r of matrix) {
    summary[r.field] = r.status;
    totalsByStatus[r.status] = (totalsByStatus[r.status] ?? 0) + 1;
    perDimension[r.field]![r.status] = (perDimension[r.field]![r.status] ?? 0) + 1;
  }
  rowsOut.push({
    code,
    name: COHORT_300_METADATA[code]?.name ?? code,
    valid: vr.valid,
    issueCount: vr.issues.length,
    fields: summary,
  });
}

console.log(
  JSON.stringify(
    {
      wave,
      asOf,
      collegeCount: codes.length,
      manifestValid: manifestResult.valid,
      totalValidationErrors: errors,
      totalsByStatus,
      perDimension,
      colleges: rowsOut,
    },
    null,
    2
  )
);

if (errors > 0 || !manifestResult.valid) process.exitCode = 1;
