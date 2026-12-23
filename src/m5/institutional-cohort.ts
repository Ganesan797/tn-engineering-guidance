/**
 * M11-T04B-01 — Objective 100-College Research Cohort Registry (Waves 1, 2, 3).
 *
 * Selection is strictly objective (no subjective Tier 1 / Tier 2 college rankings):
 * - 100% of non-held UNIVERSITY (5), AIDED (3), GOVERNMENT (13), CONSTITUENT (16)
 *   institutions covered by Wave 3 (37 public/aided/university + 63 SFC = 100).
 * - All 6 dual-variant Regular/SS colleges (1, 2, 4, 2006, 2007, 5008) in Wave 1.
 * - Wave 1 incorporates owner-approved promotion of GCT Coimbatore (2005) while
 *   retaining exactly 25 colleges by moving the lowest-demand/lowest-mark Wave 1
 *   Government college under the objective rule (3465 — GCE Srirangam) to Wave 2.
 * - Held institution 1516 remains excluded from active research waves.
 */

export type InstitutionalResearchWave = 1 | 2 | 3;

export const WAVE_1_COLLEGE_CODES: readonly string[] = Object.freeze([
  "1", "2", "3", "4", "5",
  "1013", "1026", "1211", "1399", "1432", "1450",
  "2005", "2006", "2007", "2377",
  "2603", "2615", "2709", "2712", "2739", "2764",
  "4023", "4974", "5008", "5012",
]);

export const WAVE_2_ADDITION_CODES: readonly string[] = Object.freeze([
  "1015", "1137", "1321", "1520", "1605",
  "2343", "2369", "2607", "2622", "2656", "2705",
  "3016", "3018", "3464", "3465",
  "3801", "3803", "3805", "3908",
  "4024", "4960", "5009", "5017", "5022", "5901",
]);

export const WAVE_3_ADDITION_CODES: readonly string[] = Object.freeze([
  "1014", "1111", "1112", "1113", "1118", "1120", "1122", "1128",
  "1210", "1216", "1219",
  "1304", "1306", "1307", "1309", "1311", "1317",
  "1414", "1419", "1422", "1442",
  "2025", "2329", "2618",
  "2702", "2706", "2710", "2711", "2718", "2719", "2725", "2729", "2736", "2743", "2750", "2751",
  "3011", "3019", "3021", "3819", "3830",
  "4020", "4955", "4962", "4967", "4971", "4994",
  "5010", "5910", "5986",
]);

export const WAVE_2_CUMULATIVE_CODES: readonly string[] = Object.freeze([
  ...WAVE_1_COLLEGE_CODES,
  ...WAVE_2_ADDITION_CODES,
]);

export const WAVE_3_CUMULATIVE_CODES: readonly string[] = Object.freeze([
  ...WAVE_2_CUMULATIVE_CODES,
  ...WAVE_3_ADDITION_CODES,
]);

const WAVE_1_SET = new Set(WAVE_1_COLLEGE_CODES);
const WAVE_2_SET = new Set(WAVE_2_ADDITION_CODES);
const WAVE_3_SET = new Set(WAVE_3_ADDITION_CODES);

export const WAVE_1_PROMOTION_RECORD = Object.freeze({
  promotedToWave1: "2005",
  movedToWave2: "3465",
  rationale:
    "Owner-approved promotion of GCT Coimbatore (2005; avg26=176.93, allotments=2173) into Wave 1. Lowest-ranked Wave 1 Government college under the objective rule (3465 GCE Srirangam; avg26=153.86, allotments=978) moved to Wave 2 to preserve exact 25-college Wave 1 size and U:5/A:3/G:6/C:3/S:8 type balance.",
});

export function getInstitutionalResearchWave(collegeCode: string): InstitutionalResearchWave | null {
  if (WAVE_1_SET.has(collegeCode)) return 1;
  if (WAVE_2_SET.has(collegeCode)) return 2;
  if (WAVE_3_SET.has(collegeCode)) return 3;
  return null;
}
