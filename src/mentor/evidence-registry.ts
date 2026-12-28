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

/** Canonical allowlisted Tamil Nadu education & counselling hostnames derived from governed records. */
export const GOVERNED_PORTAL_HOSTS: readonly string[] = [
  ...PORTALS.map(([, , url]) => new URL(url).hostname.replace(/^www\./, "")),
  "tngasa.in",
  "tndte.gov.in",
  "tnsocialwelfare.tn.gov.in",
  "tn.gov.in",
  "nbaind.org",
  "naac.gov.in",
  "nirfindia.org",
  "aicte-india.org",
  "ugc.gov.in",
];

/** Select Track-B verified portal cards tailored to a cross-stream Tamil Nadu career question. */
export function selectTrackBStreamFromQuestion(question: string): "engineering" | "bio" | "bio_no_math" | "commerce" | "all" {
  const q = question.toLowerCase();
  const hasBio = /\b(?:bio(?:logy)?|medical|neet|paramedical|allied|nursing|agri(?:culture)?|horticulture|vet)\b|உயிரியல்|மருத்துவ|வேளாண்|தோட்டக்கலை/i.test(q);
  const hasNoMath = /\b(?:without\s+(?:maths?|mathematics)|no\s+(?:maths?|mathematics)|did(?:n.t| not)\s+(?:study|take)\s+(?:maths?|mathematics)|not\s+(?:taken|studied)\s+(?:maths?|mathematics)|maths?\s+illa|maths?\s+illai|maths?\s+illama|maths?\s+padikkala)\b|(?:கணிதம்|maths?|mathematics)\s*(?:இல்லாமல்|இல்லை|இல்லாம|படிக்கவில்லை|படிக்கல|எடுக்கவில்லை)/i.test(q);
  if (hasBio && hasNoMath) return "bio_no_math";
  if (hasBio) return "bio";
  if (/\b(?:commerce|arts|law|llb|b\.?com|b\.?a\.?|b\.?c\.?a|b\.?b\.?a|tndalu|tngasa)\b|வணிகவியல்|காமர்ஸ்|கலை|சட்டம்/i.test(q)) return "commerce";
  return "all";
}

const DOMAIN_PORTAL_SPECS: readonly {
  readonly domainId: string;
  readonly portalId: string;
  readonly matchRe: RegExp;
}[] = [
  {
    domainId: "AGRICULTURE",
    portalId: "tnau",
    matchRe: /(?<!\bengineering\s+)\b(?:b\.?\s*sc\.?\s+agri(?:culture)?|agri(?:culture)?|horticulture|tnau)\b|வேளாண்மை|தோட்டக்கலை/i,
  },
  {
    domainId: "MEDICAL_ALLIED",
    portalId: "tnmedical",
    matchRe: /\b(?:allied\s+health|paramedical|medical|mbbs|bds|ayush|nursing|optometry|physiotherapy|b\.?\s*pharm)\b|மருத்துவ|துணை\s*மருத்துவ|செவிலியர்/i,
  },
  {
    domainId: "LAW",
    portalId: "tndalu",
    matchRe: /\b(?:5[- ]?year\s+law|law|ll\.?\s*b\.?|tndalu|b\.?\s*a\.?\s*ll\.?\s*b|b\.?\s*com\.?\s*ll\.?\s*b)\b|சட்டப்?\s*படிப்பு|சட்டம்/i,
  },
  {
    domainId: "COMMERCE_PRO",
    portalId: "tngasa",
    matchRe: /\b(?:ca\s*\/\s*cma|ca\s*\/\s*cs|\bcma\b|chartered\s+account|company\s+secretary|cost\s+account|b\.?\s*com\.?(?!\s*ll)|commerce)\b|(?:\bcommerce\b|வணிகவியல்)/i,
  },
  {
    domainId: "ARTS_SCIENCE",
    portalId: "tngasa",
    matchRe: /\b(?:tngasa|arts\s+(?:and|&)\s+science|(?:commerce\s*\/\s*arts|arts\s*\/\s*commerce)|b\.?\s*sc\.?(?!\s*agri)|b\.?\s*a\.?|bba|bca|life\s+sciences?)\b|கலை\s*(?:மற்றும்|&)\s*அறிவியல்|பி\.?\s*எஸ்சி/i,
  },
  {
    domainId: "POLYTECHNIC",
    portalId: "tnpoly",
    matchRe: /\b(?:polytechnic|diploma|tndte|tnpoly)\b|பாலிடெக்னிக்|டிப்ளமோ/i,
  },
  {
    domainId: "ITI_SKILL",
    portalId: "skills",
    matchRe: /\b(?:\biti\b|industrial\s+training|skill\s+courses?|trade\s+skills?|naan\s+mudhalvan|skilltraining)\b|தொழிற்பயிற்சி|திறன்\s*பயிற்சி/i,
  },
];

/** Extracts all explicitly requested Track-B non-engineering pathway domains from student text. */
export function detectTrackBPathwayDomainIds(question: string): string[] {
  const out: string[] = [];
  for (const spec of DOMAIN_PORTAL_SPECS) {
    if (spec.matchRe.test(question) && !out.includes(spec.domainId)) {
      out.push(spec.domainId);
    }
  }
  return out;
}

/**
 * Build governed Track-B grounding entries and awareness cards for any direct or
 * beginner Tamil Nadu cross-stream query (Arts/Science, Commerce/Law, Polytechnic,
 * ITI/Skills, Agriculture, Medical/Allied Health).
 */
export function buildTrackBGroundedContext(
  question: string,
  language: "ta" | "en",
  options?: {
    readonly retainedPathwayIds?: readonly string[];
    readonly resolvedPathwayIds?: readonly string[];
    readonly excludeEngineering?: boolean;
  }
): {
  readonly portalItems: readonly {
    readonly knowledgeId: string;
    readonly factFamily: string;
    readonly content: string;
    readonly sourceType: string;
    readonly sourceId: string;
    readonly effectiveYear: number | null;
    readonly yearClassification: "TIMELESS_STATUTORY";
    readonly entityScope: "GLOBAL";
    readonly entityId: string;
    readonly governanceState: "APPROVED";
    readonly officialOrExplanatory: "OFFICIAL";
    readonly provenance: {
      readonly sourceName: string;
      readonly sourceReference: string;
      readonly publisher: string;
      readonly publicationDate: string;
      readonly pageOrSection: string | null;
    };
    readonly retrievalReason: string;
  }[];
  readonly presentation: import("./types.ts").MentorStructuredPresentation;
} {
  const stream = selectTrackBStreamFromQuestion(question);
  const explicitDomains = detectTrackBPathwayDomainIds(question);
  const mergedDomains = options?.resolvedPathwayIds ?? (explicitDomains.length > 0
    ? explicitDomains
    : options?.retainedPathwayIds ?? []);
  const records = listTrackPortalCardsForDomains("tn_awareness", mergedDomains, stream, options?.excludeEngineering);
  const portalItems = records
    .filter((r) => Boolean(r.officialUrl))
    .map((r) => ({
      knowledgeId: `tn-awareness-portal-${r.entityId}`,
      factFamily: "TN_AWARENESS_OFFICIAL_PORTALS",
      content: `${r.label}: exact official URL ${r.officialUrl} (${r.scope})`,
      sourceType: "OFFICIAL_BROCHURE",
      sourceId: "src/mentor/evidence-registry.ts",
      effectiveYear: null,
      yearClassification: "TIMELESS_STATUTORY" as const,
      entityScope: "GLOBAL" as const,
      entityId: r.entityId,
      governanceState: "APPROVED" as const,
      officialOrExplanatory: "OFFICIAL" as const,
      provenance: {
        sourceName: r.label,
        sourceReference: r.officialUrl ?? "official portal",
        publisher: r.authority,
        publicationDate: "2026-05-01",
        pageOrSection: null,
      },
      retrievalReason: "TRACK_B_OFFICIAL_PORTAL_GROUNDING",
    }));
  const presentation: import("./types.ts").MentorStructuredPresentation = {
    kind: "awareness_cards",
    track: "tn_awareness",
    title: language === "ta" ? "அதிகாரப்பூர்வ தமிழ்நாடு வழிகாட்டல் தளங்கள்" : "Official Tamil Nadu Guidance Portals",
    summary:
      language === "ta"
        ? "பிற கல்விப் பாதைகளின் தற்போதைய தகுதி மற்றும் சேர்க்கை அறிவிப்புகளைக் கீழே உள்ள அதிகாரப்பூர்வ தளங்களில் சரிபார்க்கவும்."
        : "Verify current eligibility and admission notifications for other pathways directly on these official Tamil Nadu portals.",
    caveat:
      language === "ta"
        ? "ஆழமான சரிபார்க்கப்பட்ட கல்லூரி/கட்-ஆஃப் தேடல் TNEA பொறியியலுக்கு மட்டுமே; பிற பாதைகளின் விதிகளை அதிகாரப்பூர்வ தளங்களில் சரிபார்க்கவும்."
        : "Deep verified college/cutoff lookup applies to TNEA Engineering only; verify eligibility rules for other pathways on their official portals.",
    nextStep:
      language === "ta"
        ? "உங்களுக்கு விருப்பமான பாடம் அல்லது துறையைச் சொல்லுங்கள்."
        : "Tell me which subject or field interests you most.",
    sources: records
      .filter((record) => record.officialUrl)
      .map((record) => ({
        title: record.label,
        authority: record.authority,
        cycle: record.cycle,
        url: record.officialUrl,
      })),
    cards: records.map((record) => ({
      id: record.entityId,
      title: record.label,
      subtitle: record.limitation ?? record.scope,
      officialUrl: record.officialUrl,
      accessBadge:
        record.entityId === "tnea" && stream !== "bio_no_math"
          ? ("Deep lookup live" as const)
          : record.dimension === "official_portal"
            ? ("Official portal" as const)
            : ("Helpline / Scheme" as const),
    })),
  };
  return { portalItems, presentation };
}
const SCHEMES = [
  ["14417", "14417 guidance helpline", "Helpline; verify current availability"],
  ["seven_point_five", "7.5% Government School quota", "Eligibility requires official verification"],
  ["pudhumai_penn", "Pudhumai Penn", "Verify current scheme criteria"],
  ["tamil_pudhalvan", "Tamil Pudhalvan", "Verify current scheme criteria"],
] as const;

export function listTrackPortalCardsForDomains(
  track: EvidenceTrack,
  pathwayIds: readonly string[],
  streamFallback: "engineering" | "bio" | "bio_no_math" | "commerce" | "all" = "all",
  excludeEngineering = false
): readonly EvidenceRecord[] {
  if (track !== "tn_awareness") return [];
  if (pathwayIds.length === 0) {
    return listTrackPortalCards(track, streamFallback);
  }
  const requestedPortalIds = new Set<string>(["naanmudhalvan"]);
  for (const pid of pathwayIds) {
    const spec = DOMAIN_PORTAL_SPECS.find((s) => s.domainId === pid);
    if (spec) requestedPortalIds.add(spec.portalId);
  }
  const portals = PORTALS.filter(([id]) => {
    if (excludeEngineering && id === "tnea") return false;
    return requestedPortalIds.has(id);
  });
  const activeSchemes = SCHEMES.filter(([id]) => !(excludeEngineering && id === "seven_point_five"));
  return [
    ...portals.map(([entityId, label, officialUrl]) => ({ track, entityId, dimension: "official_portal", label, value: label, authority: "Official Tamil Nadu admissions / education portal", cycle: "Current cycle: verify on portal", scope: "Starting point; eligibility not decided here", status: "verified" as const, officialUrl })),
    ...activeSchemes.map(([entityId, label, limitation]) => ({ track, entityId, dimension: "guidance", label, value: label, authority: "Tamil Nadu official guidance; check current notice", cycle: "Current cycle: verify officially", scope: "General pointer", status: "verified" as const, limitation })),
  ];
}

export function listTrackPortalCards(track: EvidenceTrack, stream: "engineering" | "bio" | "bio_no_math" | "commerce" | "all" = "all"): readonly EvidenceRecord[] {
  if (track !== "tn_awareness") return [];
  const portals = PORTALS.filter(([id, , , group]) => {
    if (stream === "bio_no_math") return group === "bio" || group === "all" || id === "tnea";
    if (stream === "commerce") return group === "commerce" || group === "all";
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
