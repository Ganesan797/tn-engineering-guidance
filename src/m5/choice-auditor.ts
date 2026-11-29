import type { SupportedLanguage } from "./bilingual-copy.ts";
import { COHORT_300_METADATA } from "./cohort-metadata.ts";
import { compareOffering } from "./comparison-engine.ts";
import type { AllotmentRoundOrAll, CommunityCategory, QuotaStream } from "./types.ts";

export type ChoiceAuditKind = "LOOK_ALIKE_CODE" | "UPWARD_MOVEMENT_INVERSION" | "DUPLICATE_OPTION";

export interface ChoiceAuditFinding {
  readonly kind: ChoiceAuditKind;
  readonly severity: "info" | "caution";
  readonly title: string;
  readonly message: string;
  readonly affectedIds: readonly string[];
}

export interface ChoiceAuditOptions {
  readonly rawShortIds: readonly string[];
  readonly lang: SupportedLanguage;
  readonly year?: number;
  readonly round?: AllotmentRoundOrAll;
  readonly quota?: QuotaStream;
  readonly community?: CommunityCategory;
}

const LOOK_ALIKE_BRAND_PREFIXES: readonly string[] = [
  "government college of engineering",
  "saveetha",
  "velammal",
  "sri sairam",
  "panimalar",
  "karpagam",
  "rajalakshmi",
  "kongu",
  "bannari",
  "psg",
  "meenakshi",
  "loyola",
  "st. joseph",
  "sri krishna",
  "sns",
  "hindusthan",
  "sona",
  "adhiparasakthi",
  "tagore",
  "easwari",
  "srm",
  "jeppiaar",
];

function findLookAlikeSiblings(collegeCode: string): Array<{ code: string; name: string }> {
  const meta = COHORT_300_METADATA[collegeCode];
  if (!meta) return [];

  const siblings = new Map<string, string>();
  const myAliases = new Set(meta.aliases.map((a) => a.trim().toLowerCase()).filter((a) => a.length >= 2 && a.length <= 6));
  const myNameLower = meta.name.toLowerCase();
  const matchedPrefixes = LOOK_ALIKE_BRAND_PREFIXES.filter((p) => myNameLower.includes(p));

  for (const other of Object.values(COHORT_300_METADATA)) {
    if (other.code === collegeCode) continue;

    // Shared short acronym alias (e.g., CIT -> 1399 vs 2007, PSG -> 2006 vs 2377)
    const sharesAlias = other.aliases.some((a) => myAliases.has(a.trim().toLowerCase()));
    // Shared multi-campus brand prefix (e.g., Velammal, Sri Sairam, Saveetha, GCE)
    const otherNameLower = other.name.toLowerCase();
    const sharesPrefix = matchedPrefixes.some((p) => otherNameLower.includes(p));

    if (sharesAlias || sharesPrefix) {
      siblings.set(other.code, other.name);
    }
  }

  return [...siblings.entries()].map(([code, name]) => ({ code, name }));
}

/**
 * Milestone M8: Pure, deterministic Choice Order Auditor (<1ms, $0 cost, zero auto-reordering).
 * Surfaces informational warnings for:
 *  1) Look-alike college codes/names (Task 4.1)
 *  2) Upward Movement historical mark inversions >= 10 marks (Task 4.2, neutral non-ranking wording)
 *  3) Exact duplicate college~branch entries (Task 4.3)
 */
export function auditChoiceOrder(options: ChoiceAuditOptions): readonly ChoiceAuditFinding[] {
  const { rawShortIds, lang } = options;
  const ta = lang === "ta";
  const year = options.year ?? 2026;
  const round = options.round ?? "ROUND_1";
  const quota = options.quota ?? "GENERAL_ACADEMIC";
  const community = options.community ?? "OC";

  const findings: ChoiceAuditFinding[] = [];
  if (rawShortIds.length === 0) return findings;

  // Task 4.3: Duplicate branch & redundant option guard
  const seenCounts = new Map<string, number>();
  for (const id of rawShortIds) {
    seenCounts.set(id, (seenCounts.get(id) ?? 0) + 1);
  }
  const duplicates = [...seenCounts.entries()].filter(([, count]) => count > 1).map(([id]) => id);
  if (duplicates.length > 0) {
    findings.push({
      kind: "DUPLICATE_OPTION",
      severity: "caution",
      title: ta ? "ஒரே விருப்பம் மீண்டும் சேர்க்கப்பட்டுள்ளது" : "Duplicate College–Branch Entry Detected",
      message: ta
        ? `உங்கள் பட்டியலில் ஒரே கல்லூரி–துறை குறியீடு (${duplicates.join(", ")}) ஒன்றுக்கு மேற்பட்ட முறை உள்ளது. TNEA இணையதளத்தில் பதிவு செய்யும் முன் நகல்களை நீக்கவும்.`
        : `Your choice list contains duplicate offering ID(s): ${duplicates.join(", ")}. Remove duplicates before entering choices on tneaonline.org.`,
      affectedIds: duplicates,
    });
  }

  // Task 4.1: Look-alike college code warning
  const checkedCodes = new Set<string>();
  for (const id of rawShortIds) {
    const [collegeCode] = id.split("~");
    if (!collegeCode || checkedCodes.has(collegeCode)) continue;
    checkedCodes.add(collegeCode);
    const siblings = findLookAlikeSiblings(collegeCode);
    if (siblings.length > 0) {
      const meta = COHORT_300_METADATA[collegeCode];
      const siblingPreview = siblings
        .slice(0, 2)
        .map((s) => `${s.name} (${s.code})`)
        .join("; ");
      findings.push({
        kind: "LOOK_ALIKE_CODE",
        severity: "info",
        title: ta
          ? `குறியீடு சரிபார்ப்பு: ${meta?.name ?? collegeCode} (${collegeCode})`
          : `Verify 4-Digit Code: ${meta?.name ?? collegeCode} (${collegeCode})`,
        message: ta
          ? `ஒரே பெயர்/சுருக்கம் கொண்ட பிற TNEA கல்லூரிகள் உள்ளன: ${siblingPreview}. TNEA இணையதளத்தில் குறியீடு ${collegeCode}-ஐ சரியாகப் பதிவிடுகிறீர்களா எனச் சரிபார்க்கவும்.`
          : `Similar-sounding TNEA institutions exist: ${siblingPreview}. Double-check that code ${collegeCode} matches the exact campus you intend on tneaonline.org.`,
        affectedIds: [id],
      });
    }
  }

  // Task 4.2: Upward Movement inversion checker (neutral, >= 10 mark gap, zero auto-reordering)
  const resolvedMarks = rawShortIds.map((id, idx) => {
    const [collegeCode, programmeCode] = id.split("~");
    if (!collegeCode || !programmeCode) return { id, pos: idx + 1, mark: null as number | null };
    const res = compareOffering({
      studentCutoff: null,
      year,
      stage: "PROVISIONAL_ALLOTMENT",
      round,
      quota,
      community,
      collegeCode,
      programmeCode,
      metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
    });
    return {
      id,
      pos: idx + 1,
      mark: !res.isHeld && res.historicalMin !== null ? res.historicalMin : null,
    };
  });

  let flaggedInversion: { upperPos: number; upperId: string; upperMark: number; lowerPos: number; lowerId: string; lowerMark: number } | null = null;
  for (let i = 0; i < resolvedMarks.length; i += 1) {
    const upper = resolvedMarks[i];
    if (upper.mark === null) continue;
    for (let j = i + 1; j < resolvedMarks.length; j += 1) {
      const lower = resolvedMarks[j];
      if (lower.mark === null) continue;
      if (lower.mark - upper.mark >= 10) {
        flaggedInversion = {
          upperPos: upper.pos,
          upperId: upper.id,
          upperMark: upper.mark,
          lowerPos: lower.pos,
          lowerId: lower.id,
          lowerMark: lower.mark,
        };
        break;
      }
    }
    if (flaggedInversion) break;
  }

  if (flaggedInversion) {
    findings.push({
      kind: "UPWARD_MOVEMENT_INVERSION",
      severity: "info",
      title: ta ? "Upward Movement வரிசைச் சரிபார்ப்பு" : "Upward Movement Order Check",
      message: ta
        ? `கவனிக்க: உங்கள் பட்டியலில் #${flaggedInversion.upperPos} (${flaggedInversion.upperId}, ${year} குறைந்தபட்சம் ${flaggedInversion.upperMark.toFixed(1)}) கீழே #${flaggedInversion.lowerPos} (${flaggedInversion.lowerId}, ${year} குறைந்தபட்சம் ${flaggedInversion.lowerMark.toFixed(1)}) உள்ளது. TNEA கணினி #1-லிருந்து கீழ்நோக்கி மட்டுமே பார்க்கும் என்பதால், உங்கள் உண்மையான விருப்ப முன்னுரிமைப்படி வரிசை உள்ளதா எனச் சரிபார்க்கவும் (இறுதி வரிசை உங்கள் முடிவு).`
        : `Note: Choice #${flaggedInversion.lowerPos} (${flaggedInversion.lowerId}, ${year} observed min ${flaggedInversion.lowerMark.toFixed(1)}) is placed below #${flaggedInversion.upperPos} (${flaggedInversion.upperId}, ${year} observed min ${flaggedInversion.upperMark.toFixed(1)}). Because TNEA evaluates strictly from #1 downward and Upward Movement only moves toward #1, verify that this reflects your genuine preference order (final order is always your choice).`,
      affectedIds: [flaggedInversion.upperId, flaggedInversion.lowerId],
    });
  }

  return findings;
}
