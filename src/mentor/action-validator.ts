import { COHORT_300_METADATA } from "../m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import {
  MAX_MENTOR_ACTIONS_PER_RESPONSE,
  type MentorSiteAction,
  type MentorSiteActionKind,
  type MentorWorkspaceContext,
} from "./types.ts";

const ALLOWED_ACTION_KINDS = new Set<MentorSiteActionKind>([
  "OPEN_COLLEGE",
  "SHOW_BRANCH_DETAILS",
  "SHOW_HISTORICAL_EVIDENCE",
  "SHOW_OFFICIAL_GUIDANCE",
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

function isValidCollegeCode(code?: string): boolean {
  if (!code) return false;
  const normalized = String(parseInt(code, 10));
  return Boolean(COHORT_300_METADATA[code] || COHORT_300_METADATA[normalized]);
}

function isValidBranchId(branchId?: string): boolean {
  if (!branchId) return false;
  return /^[A-Z0-9]{2,8}$/i.test(branchId);
}

/**
 * Validates and filters proposed MentorSiteActions against the allowlist,
 * canonical directory IDs, and MAX_MENTOR_ACTIONS_PER_RESPONSE.
 * Rejects arbitrary URLs, forged entity IDs, or un-allowlisted action kinds.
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
    if (typeof rawUrl === "string" && rawUrl !== "https://www.tneaonline.org/") {
      continue;
    }

    switch (action.actionKind) {
      case "OPEN_COLLEGE": {
        if (!isValidCollegeCode(action.canonicalIds.collegeCode)) continue;
        valid.push({ ...action, requiresConfirmation: false, validationResult: "VALID" });
        break;
      }
      case "SHOW_BRANCH_DETAILS":
      case "SHOW_HISTORICAL_EVIDENCE": {
        if (
          !isValidCollegeCode(action.canonicalIds.collegeCode) ||
          !isValidBranchId(action.canonicalIds.branchId)
        ) {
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
  options: { includeOfficialGuidance?: boolean; includeReset?: boolean; includeShortlist?: boolean } = {}
): MentorSiteAction[] {
  const ta = language === "ta";
  const proposed: MentorSiteAction[] = [];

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

  // Ensure historical years list is referenced cleanly without unused import warnings
  void HISTORICAL_OBSERVATIONS;
  return validateMentorSiteActions(proposed);
}
