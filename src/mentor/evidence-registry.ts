import { getApprovedCollegeFields } from "../m4/approved-college-fields.ts";
import { COHORT_300_METADATA } from "../m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";
import { getGovernedInstitutionalProfile, getSourceGapNotes } from "../m5/institutional-profiles-wave1.ts";
import { isClaimActiveForDisplay, isClaimExpired } from "../m5/institutional-validation.ts";
import type { GovernedClaim } from "../m5/institutional-types.ts";

export type EvidenceTrack = "tnea" | "tn_awareness";
export type EvidenceStatus = "verified" | "reported" | "unknown" | "held" | "expired";
export interface EvidenceRecord {
  readonly track: EvidenceTrack;
  readonly entityId: string;
  readonly dimension: string;
  readonly label: string;
  readonly value: string | null;
  readonly authority: string;
  readonly cycle: string;
  readonly scope: string;
  readonly status: EvidenceStatus;
  readonly officialUrl?: string;
  readonly sourceLocator?: string;
  readonly limitation?: string;
}

const PORTALS = [
  ["tnea", "Engineering / TNEA", "https://www.tneaonline.org/", "engineering"],
  ["tngasa", "Arts and Science / TNGASA", "https://admissionportal.tngasa.in/", "commerce"],
  ["tnpoly", "Polytechnic / TN DOTE", "https://www.tnpoly.in/", "all"],
  ["tnmedical", "Medical selection", "https://tnmedicalselection.org/", "bio"],
  ["tnau", "Agriculture / TNAU", "https://tnau.ucanapply.com/", "bio"],
  ["tndalu", "Law / TNDALU", "https://www.tndalu.ac.in/", "commerce"],
  ["skills", "Skill training", "https://skilltraining.tn.gov.in/", "all"],
  ["naanmudhalvan", "Naan Mudhalvan", "https://naanmudhalvan.tn.gov.in/", "all"],
] as const;
const SCHEMES = [
  ["14417", "14417 guidance helpline", "Helpline; verify current availability"],
  ["seven_point_five", "7.5% Government School quota", "Eligibility requires official verification"],
  ["pudhumai_penn", "Pudhumai Penn", "Verify current scheme criteria"],
  ["tamil_pudhalvan", "Tamil Pudhalvan", "Verify current scheme criteria"],
] as const;

export function listTrackPortalCards(track: EvidenceTrack, stream: "engineering" | "bio" | "bio_no_math" | "commerce" | "all" = "all"): readonly EvidenceRecord[] {
  if (track !== "tn_awareness") return [];
  const portals = PORTALS.filter(([id, , , group]) => {
    if (stream === "bio_no_math") return group === "bio" || group === "all" || id === "tnea";
    return stream === "all" || group === "all" || group === stream || (stream === "bio" && group === "engineering");
  });
  return [
    ...portals.map(([entityId, label, officialUrl]) => ({ track, entityId, dimension: "official_portal", label, value: label, authority: "Official Tamil Nadu admissions / education portal", cycle: "Current cycle: verify on portal", scope: "Starting point; eligibility not decided here", status: "verified" as const, officialUrl })),
    ...SCHEMES.map(([entityId, label, limitation]) => ({ track, entityId, dimension: "guidance", label, value: label, authority: "Tamil Nadu official guidance; check current notice", cycle: "Current cycle: verify officially", scope: "General pointer", status: "verified" as const, limitation })),
  ];
}

const getTodayIso = () => new Date().toISOString().slice(0, 10);
function claimRecord<T>(entityId: string, dimension: string, label: string, claim: GovernedClaim<T> | null | undefined, value: string | null): EvidenceRecord | null {
  if (!claim) return null;
  const today = getTodayIso();
  const status: EvidenceStatus = claim.verificationStatus === "CONFLICT_HELD" ? "held"
    : claim.verificationStatus === "EXPIRED_NEEDS_REFRESH" || isClaimExpired(claim, today) ? "expired"
    : !isClaimActiveForDisplay(claim, today) || claim.value === null ? "unknown"
    : claim.authorityTier === "INSTITUTION_REPORTED" || claim.authorityTier === "REGULATORY_SUBMITTED" ? "reported" : "verified";
  return { track: "tnea", entityId, dimension, label, value: status === "verified" || status === "reported" ? value : null,
    authority: claim.sourceAuthority, cycle: claim.applicableYear, scope: claim.scope, status,
    ...(claim.officialUrl.startsWith("https://") ? { officialUrl: claim.officialUrl } : {}), sourceLocator: claim.sourceLocator,
    limitation: claim.limitations.join("; ") || undefined };
}

export function lookupEvidenceRecord(track: EvidenceTrack, entityId: string, dimension: string): EvidenceRecord {
  if (track === "tn_awareness") return listTrackPortalCards(track).find((item) => item.entityId === entityId && item.dimension === dimension) ??
    { track, entityId, dimension, label: dimension, value: null, authority: "No approved record", cycle: "unknown", scope: "unknown", status: "unknown" };
  const [collegeCode, programmeCode] = entityId.split("~");
  const college = COHORT_300_METADATA[collegeCode ?? ""];
  const approved = getApprovedCollegeFields(collegeCode ?? "");
  const profile = getGovernedInstitutionalProfile(collegeCode ?? "");
  const base = { track, entityId, dimension, label: dimension.replaceAll("_", " "), authority: "TNEA 2026 governed directory", cycle: "2026", scope: "institution" } as const;
  const unknown = (limitation?: string): EvidenceRecord => ({ ...base, value: null, status: "unknown", limitation });
  if (!college) return unknown("Institution not in the governed directory");
  if (approved?.identityHeld || HISTORICAL_OBSERVATIONS.isCollegeHeld(collegeCode!)) return { ...base, value: null, status: "held" };
  if (dimension === "offering_status") {
    if (!programmeCode) return unknown("Programme code required");
    if (HISTORICAL_OBSERVATIONS.isOfferingHeld(collegeCode!, programmeCode)) return { ...base, value: null, status: "held" };
    return HISTORICAL_OBSERVATIONS.getGovernedOffering(collegeCode!, programmeCode)
      ? { ...base, value: "Listed in governed programme catalogue", status: "verified", scope: "programme" }
      : unknown("Not listed in governed programme catalogue; this does not prove it is unavailable elsewhere");
  }
  if (dimension === "institution_type") return { ...base, value: college.type, status: "verified" };
  if (dimension === "district") return approved?.districtHeld ? { ...base, value: null, status: "held" } : { ...base, value: college.district, status: "verified" };
  if (dimension === "official_website") return approved?.officialWebsite?.href?.startsWith("https://")
    ? { ...base, value: approved.officialWebsite.display, officialUrl: approved.officialWebsite.href, status: "verified", sourceLocator: approved.officialWebsite.printedPage }
    : unknown("Official website not verified in the governed directory");
  if (dimension === "autonomy_status") return claimRecord(collegeCode!, dimension, "Autonomy status", profile?.autonomyValidity,
    profile?.autonomyValidity?.value?.isAutonomous === null ? null : profile?.autonomyValidity?.value?.isAutonomous ? "Autonomous" : "Not autonomous") ?? unknown(getSourceGapNotes(collegeCode!).map((g) => g.note).join("; ") || undefined);
  if (dimension === "accreditation_naac" || dimension === "accreditation_nba") {
    const body = dimension.endsWith("naac") ? "NAAC" : "NBA";
    const claim = profile?.accreditation.find((item) => item.value?.body === body);
    return claimRecord(collegeCode!, dimension, `${body} accreditation`, claim, claim?.value?.gradeOrStatus ?? null) ?? unknown();
  }
  if (dimension === "fee_schedule") {
    const claim = profile?.feeStructures[0];
    return claimRecord(collegeCode!, dimension, "Fee schedule", claim, "Source-specific fee schedule; verify applicable programme and seat type") ?? unknown("Current college-specific annual fees not in the verified cutoff dataset");
  }
  return unknown();
}
