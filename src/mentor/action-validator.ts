import { COHORT_300_METADATA, normalizeCanonicalDistrictKey } from "../m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import { GOVERNED_PORTAL_HOSTS } from "./evidence-registry.ts";
import {
  MAX_MENTOR_ACTIONS_PER_RESPONSE,
  type MentorSiteAction,
  type MentorSiteActionKind,
  type MentorWorkspaceContext,
} from "./types.ts";

function isGovernedActionUrl(rawUrl: string): boolean {
  if (rawUrl === "https://www.tneaonline.org/") return true;
  if (!rawUrl.startsWith("https://")) return false;
  try {
    const host = new URL(rawUrl).hostname.replace(/^www\./, "").toLowerCase();
    return GOVERNED_PORTAL_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

const ALLOWED_ACTION_KINDS = new Set<MentorSiteActionKind>([
  "OPEN_COLLEGE",
  "VIEW_OTHER_BRANCHES",
  "VIEW_OTHER_COLLEGES_FOR_BRANCH",
  "SHOW_BRANCH_DETAILS",
  "SHOW_HISTORICAL_EVIDENCE",
  "SHOW_OFFICIAL_GUIDANCE",
  "OPEN_OFFICIAL_SOURCE",
  "REQUEST_FILTER_VIEW",
  "OPEN_SHORTLIST",
  "RESET_TOPIC",
]);

const ALLOWED_GUIDE_SLUGS = new Set([
  "tnea-portal",
  "counselling-rounds",
  "seven-point-five",
  "autonomous-college",
  "cutoff-meaning",
]);

const ALLOWED_FILTER_KEYS = new Set(["district", "branch", "type", "year", "mode", "cutoff", "community", "quota"]);
const VALID_COMMUNITIES = new Set(["OC", "BC", "BCM", "MBC", "SC", "SCA", "ST"]);
const VALID_QUOTAS = new Set(["GENERAL_ACADEMIC", "GOVT_SCHOOL_7_5"]);

function normalizeCollegeCode(code?: string): string | null {
  if (!code || !/^\d{1,4}$/.test(code.trim())) return null;
  const raw = code.trim();
  const normalized = String(parseInt(raw, 10));
  if (COHORT_300_METADATA[raw]) return COHORT_300_METADATA[raw].code;
  if (COHORT_300_METADATA[normalized]) return COHORT_300_METADATA[normalized].code;
  return null;
}

function isValidOfferingPair(collegeCode?: string, branchId?: string): boolean {
  const normCode = normalizeCollegeCode(collegeCode);
  if (!normCode || !branchId) return false;
  const normBranch = branchId.trim().toUpperCase();
  return HISTORICAL_OBSERVATIONS.getAllGovernedOfferings().some(
    (off) => off.collegeCode === normCode && off.programmeCode.toUpperCase() === normBranch
  );
}

function isValidFilterPayload(payload: Readonly<Record<string, string | boolean | undefined>>): boolean {
  const keys = Object.keys(payload).filter((k) => payload[k] !== undefined);
  if (keys.length === 0) return false;
  for (const key of keys) {
    if (!ALLOWED_FILTER_KEYS.has(key)) return false;
    const val = payload[key];
    if (typeof val !== "string" || !val.trim()) return false;
    const trimmed = val.trim();
    if (key === "district") {
      const normTrimmed = normalizeCanonicalDistrictKey(trimmed);
      const ok = Boolean(normTrimmed) && Object.values(COHORT_300_METADATA).some(
        (m) => normalizeCanonicalDistrictKey(m.district) === normTrimmed
      );
      if (!ok) return false;
    } else if (key === "branch") {
      const ok = HISTORICAL_OBSERVATIONS.getAllGovernedOfferings().some(
        (o) => o.programmeCode.toUpperCase() === trimmed.toUpperCase()
      );
      if (!ok) return false;
    } else if (key === "type") {
      const ok = Object.values(COHORT_300_METADATA).some(
        (m) => m.type.toUpperCase() === trimmed.toUpperCase()
      );
      if (!ok) return false;
    } else if (key === "year") {
      const yr = Number(trimmed);
      if (!Number.isInteger(yr) || !HISTORICAL_OBSERVATIONS.getAvailableYears().includes(yr)) {
        return false;
      }
    } else if (key === "mode") {
      if (trimmed !== "POST_COMPARISON" && trimmed !== "COLLEGES_GET") return false;
    } else if (key === "cutoff") {
      if (!/^\d{2,3}(?:\.\d{1,2})?$/.test(trimmed)) return false;
      const val = Number(trimmed);
      if (!Number.isFinite(val) || val < 70 || val > 200) return false;
    } else if (key === "community") {
      if (!VALID_COMMUNITIES.has(trimmed)) return false;
    } else if (key === "quota") {
      if (!VALID_QUOTAS.has(trimmed)) return false;
    }
  }
  return true;
}

/**
 * Validates and filters proposed MentorSiteActions against the allowlist,
 * canonical directory/offering registry, strict REQUEST_FILTER_VIEW schema,
 * and MAX_MENTOR_ACTIONS_PER_RESPONSE.
 * Rejects arbitrary URLs, forged/unpaired entity IDs, or un-allowlisted action kinds.
 */
export function validateMentorSiteActions(
  candidates: readonly MentorSiteAction[]
): MentorSiteAction[] {
  const valid: MentorSiteAction[] = [];

  for (const action of candidates) {
    if (valid.length >= MAX_MENTOR_ACTIONS_PER_RESPONSE) break;
    if (!ALLOWED_ACTION_KINDS.has(action.actionKind)) continue;

    // Reject any arbitrary external URL payload
    const rawUrl = action.payload?.url;
    if (typeof rawUrl === "string" && !isGovernedActionUrl(rawUrl)) {
      continue;
    }

    switch (action.actionKind) {
      case "OPEN_COLLEGE":
      case "VIEW_OTHER_BRANCHES": {
        if (!normalizeCollegeCode(action.canonicalIds.collegeCode)) continue;
        valid.push({ ...action, requiresConfirmation: false, validationResult: "VALID" });
        break;
      }
      case "VIEW_OTHER_COLLEGES_FOR_BRANCH": {
        const bId = action.canonicalIds.branchId?.trim().toUpperCase();
        const exists =
          Boolean(bId) &&
          HISTORICAL_OBSERVATIONS.getAllGovernedOfferings().some(
            (o) => o.programmeCode.toUpperCase() === bId
          );
        if (!exists) continue;
        valid.push({ ...action, requiresConfirmation: false, validationResult: "VALID" });
        break;
      }
      case "OPEN_OFFICIAL_SOURCE": {
        const dest = action.payload?.url;
        if (dest !== undefined && (typeof dest !== "string" || !isGovernedActionUrl(dest))) continue;
        valid.push({ ...action, requiresConfirmation: false, validationResult: "VALID" });
        break;
      }
      case "SHOW_BRANCH_DETAILS":
      case "SHOW_HISTORICAL_EVIDENCE": {
        if (!isValidOfferingPair(action.canonicalIds.collegeCode, action.canonicalIds.branchId)) {
          continue;
        }
        valid.push({ ...action, requiresConfirmation: false, validationResult: "VALID" });
        break;
      }
      case "SHOW_OFFICIAL_GUIDANCE": {
        const slug = action.canonicalIds.guideSlug;
        if (slug && !ALLOWED_GUIDE_SLUGS.has(slug)) continue;
        valid.push({ ...action, requiresConfirmation: false, validationResult: "VALID" });
        break;
      }
      case "REQUEST_FILTER_VIEW": {
        if (!isValidFilterPayload(action.payload ?? {})) continue;
        valid.push({ ...action, requiresConfirmation: true, validationResult: "VALID" });
        break;
      }
      case "OPEN_SHORTLIST": {
        valid.push({ ...action, requiresConfirmation: false, validationResult: "VALID" });
        break;
      }
      case "RESET_TOPIC": {
        valid.push({ ...action, requiresConfirmation: true, validationResult: "VALID" });
        break;
      }
    }
  }

  return valid;
}

export function buildSafeMentorActions(
  workspace: MentorWorkspaceContext,
  language: SupportedLanguage,
  options: {
    includeOfficialGuidance?: boolean;
    includeReset?: boolean;
    includeShortlist?: boolean;
    extraActions?: readonly MentorSiteAction[];
  } = {}
): MentorSiteAction[] {
  const ta = language === "ta";
  const proposed: MentorSiteAction[] = [...(options.extraActions ?? [])];

  if (options.includeReset) {
    proposed.push({
      actionKind: "RESET_TOPIC",
      canonicalIds: {},
      payload: { reset: true },
      displayLabel: ta ? "புதிய கேள்வி தொடங்கவும்" : "Start a new topic",
      requiresConfirmation: true,
      validationResult: "VALID",
    });
  }

  if (workspace.selectedCollegeCode && workspace.selectedBranchCode) {
    proposed.push({
      actionKind: "SHOW_HISTORICAL_EVIDENCE",
      canonicalIds: {
        collegeCode: workspace.selectedCollegeCode,
        branchId: workspace.selectedBranchCode,
      },
      payload: {
        collegeCode: workspace.selectedCollegeCode,
        branchId: workspace.selectedBranchCode,
        year: String(workspace.activeYear),
      },
      displayLabel: ta ? "முந்தைய ஆண்டு தரவைப் பார்க்கவும்" : "Show historical evidence",
      requiresConfirmation: false,
      validationResult: "VALID",
    });
  } else if (workspace.selectedCollegeCode) {
    proposed.push({
      actionKind: "OPEN_COLLEGE",
      canonicalIds: { collegeCode: workspace.selectedCollegeCode },
      payload: { collegeCode: workspace.selectedCollegeCode },
      displayLabel: ta ? "கல்லூரி விவரங்களைத் திறக்கவும்" : "Open selected college",
      requiresConfirmation: false,
      validationResult: "VALID",
    });
  }

  if (options.includeShortlist || workspace.shortlistIdsInOrder.length > 0) {
    proposed.push({
      actionKind: "OPEN_SHORTLIST",
      canonicalIds: {},
      payload: { section: "shortlist" },
      displayLabel: ta ? "விருப்பப் பட்டியலைப் பார்க்கவும்" : "Open shortlist",
      requiresConfirmation: false,
      validationResult: "VALID",
    });
  }

  if (options.includeOfficialGuidance || !workspace.yearAvailable) {
    proposed.push({
      actionKind: "SHOW_OFFICIAL_GUIDANCE",
      canonicalIds: { guideSlug: "tnea-portal" },
      payload: { url: "https://www.tneaonline.org/" },
      displayLabel: ta ? "அதிகாரப்பூர்வ TNEA தளம் (tneaonline.org)" : "Official TNEA portal (tneaonline.org)",
      requiresConfirmation: false,
      validationResult: "VALID",
    });
  }

  return validateMentorSiteActions(proposed);
}
