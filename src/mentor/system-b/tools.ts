import { getApprovedCollegeFields } from "../../m4/approved-college-fields.ts";
import { APPROVED_BRANCH_COPY, isReleasedBranchCopy } from "../../m4/branch-copy.ts";
import { getBranchCareerProfile } from "../../m4/branch-career-enrichment.ts";
import type { SupportedLanguage } from "../../m5/bilingual-copy.ts";
import {
  COHORT_300_METADATA,
  matchesCollegeDistrictFilter,
} from "../../m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS, HistoricalRepository } from "../../m5/historical-data.ts";
import { getGovernedInstitutionalProfile, getSourceGapNotes } from "../../m5/institutional-profiles-wave1.ts";
import { isClaimActiveForDisplay } from "../../m5/institutional-validation.ts";
import type { AllotmentRound, QuotaStream } from "../../m5/types.ts";
import { buildTrackBGroundedContext } from "../evidence-registry.ts";
import {
  buildGovernedHistoricalPresentation,
  compactCollegeName,
  describeProgrammeVariant,
  findOfferingsForDiscipline,
  formatRoundTag,
  retrieveGovernedHistoricalRecords,
  type GovernedHistoricalQuery,
  type GovernedHistoricalRecord,
} from "../governed-admission-retrieval.ts";
import {
  detectM9EducationalBranchCodes,
  detectM9ExplicitCollegeCodes,
  detectM9ExplicitProgrammeCodes,
  detectM9NamedCollegeCodes,
  formatM9BranchLabel,
  hasAmbiguousM9CollegeMention,
  hasConflictingM9CollegeNameAndCode,
} from "../m9-handoff.ts";
import {
  extractRequestedKnowledgeUnitIds,
  getOfficialKnowledgeUnit,
  type OfficialKnowledgeId,
} from "../official-tnea-knowledge.ts";
import type { MentorStructuredPresentation } from "../types.ts";
import type {
  CommonToolResult,
  InstitutionTypeFilter,
  LocalHistoricalComparisonSummary,
  RequestLocalPrivateSignals,
  ResolvedCollegeEntity,
  ResolvedEntitiesSummary,
  ResolvedOfferingEntity,
  SourceReference,
  SystemBToolName,
  UnverifiedOfferingNote,
} from "./types.ts";

const EMPTY_ENTITIES: ResolvedEntitiesSummary = {
  colleges: [],
  branchCodes: [],
  offerings: [],
  unverifiedOfferings: [],
  ambiguousCollegeMentions: [],
  unresolvedCollegeMentions: [],
  conflictingNameAndCode: false,
};

const AS_OF_ISO_DATE = "2026-12-31";

function matchesAnyInstitutionType(
  metaType: string,
  allowed: readonly InstitutionTypeFilter[],
): boolean {
  if (allowed.length === 0) return true;
  const up = metaType.trim().toUpperCase();
  return allowed.some((t) => {
    if (t === "GOVERNMENT") {
      // Government filter allows GOVERNMENT, UNIVERSITY, CONSTITUENT — NEVER SFC or AIDED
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

function getCollegeEntity(code: string, repo: HistoricalRepository): ResolvedCollegeEntity | null {
  const norm = String(parseInt(code, 10));
  const meta = COHORT_300_METADATA[norm] ?? COHORT_300_METADATA[code];
  if (!meta) return null;
  return {
    collegeCode: meta.code,
    collegeName: meta.name,
    district: meta.district,
    institutionType: meta.type.toUpperCase(),
    held: repo.isCollegeHeld(meta.code),
  };
}

function buildCollegeComparisonPresentation(
  colleges: readonly ResolvedCollegeEntity[],
  language: SupportedLanguage,
  verifiedMap: ReadonlyMap<string, { autonomy: string; accreditation: string; placements: string; fees: string; hostel?: string; officialUrl?: string }>,
  includeHostelRow = false,
): MentorStructuredPresentation | null {
  if (colleges.length < 2) return null;
  const ta = language === "ta";
  return {
    kind: "comparison_factors",
    track: "tnea",
    title: ta ? "கல்லூரி ஒப்பீடு" : "College Comparison",
    summary: ta
      ? `${colleges.map((c) => `${c.collegeName} (${c.collegeCode})`).join(" vs ")} — சரிபார்க்கப்பட்ட விவரங்கள் மற்றும் சரிபார்க்க வேண்டியவை.`
      : `Verified institutional facts and unverified items for ${colleges.map((c) => `${c.collegeName} (${c.collegeCode})`).join(" vs. ")}.`,
    options: colleges.map((c) => ({
      id: c.collegeCode,
      label: `${c.collegeName} (${c.collegeCode})`,
      badge: c.institutionType,
      // Keep official college URLs in the cleanly separated Sources drawer so the
      // existing comparison_factors renderer does not concatenate adjacent <a> labels.
    })),
    factors: [
      {
        factor: ta ? "மாவட்டம்" : "District",
        values: colleges.map((c) => ({ text: c.district, status: "verified" as const })),
      },
      {
        factor: ta ? "கல்லூரி வகை" : "Institution type",
        values: colleges.map((c) => ({ text: c.institutionType, status: "verified" as const })),
      },
      {
        factor: ta ? "தன்னாட்சி நிலை" : "Autonomy",
        values: colleges.map((c) => {
          const val = verifiedMap.get(c.collegeCode)?.autonomy;
          return val ? { text: val, status: "verified" as const } : { text: ta ? "உறுதிப்படுத்தப்படவில்லை" : "Unverified", status: "unknown" as const };
        }),
      },
      {
        factor: ta ? "அங்கீகாரம்" : "Accreditation",
        values: colleges.map((c) => {
          const val = verifiedMap.get(c.collegeCode)?.accreditation;
          return val ? { text: val, status: "reported" as const } : { text: ta ? "உறுதிப்படுத்தப்படவில்லை" : "Unverified", status: "unknown" as const };
        }),
      },
      {
        factor: ta ? "கட்டணம்" : "Fees",
        values: colleges.map((c) => {
          const val = verifiedMap.get(c.collegeCode)?.fees;
          return val ? { text: val, status: "reported" as const } : { text: ta ? "கட்டணச் சுற்றறிக்கை சரிபார்க்கப்படவில்லை" : "Fee circular unverified", status: "unknown" as const };
        }),
      },
      ...(includeHostelRow
        ? [{
            factor: ta ? "விடுதி" : "Hostel",
            values: colleges.map((c) => {
              const val = verifiedMap.get(c.collegeCode)?.hostel;
              return val ? { text: val, status: "reported" as const } : { text: ta ? "விடுதிக் கட்டணம்/விவரம் சரிபார்க்கப்படவில்லை" : "Hostel details unverified", status: "unknown" as const };
            }),
          }]
        : []),
      {
        factor: ta ? "வேலைவாய்ப்பு" : "Placements (NIRF)",
        values: colleges.map((c) => {
          const val = verifiedMap.get(c.collegeCode)?.placements;
          return val ? { text: val, status: "reported" as const } : { text: ta ? "உறுதிப்படுத்தப்படவில்லை" : "Unverified here", status: "unknown" as const };
        }),
      },
    ],
    unknowns: [
      ta
        ? "சரிபார்க்கப்படாத கட்டணம், விடுதி மற்றும் பாடத்திட்ட விவரங்களை அதிகாரப்பூர்வ கல்லூரித் தளங்களில் உறுதிப்படுத்தவும்."
        : "Verify unconfirmed fee circulars, hostel charges, and branch-specific syllabi on each official college website.",
    ],
    sources: colleges
      .map((c) => {
        const url = verifiedMap.get(c.collegeCode)?.officialUrl;
        return url
          ? { title: `${c.collegeName} (${c.collegeCode})`, locator: url, authority: "Official institutional website", url }
          : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null),
  };
}

export interface ToolExecutionContext {
  readonly rawQuestion: string;
  readonly language: SupportedLanguage;
  readonly privateSignals: RequestLocalPrivateSignals;
  readonly repository?: HistoricalRepository;
  readonly resolvedCollegeCodesFromPass1?: readonly string[];
  readonly resolvedBranchCodesFromPass1?: readonly string[];
}

export function executeSystemBTool(
  toolName: SystemBToolName,
  args: Record<string, unknown>,
  ctx: ToolExecutionContext,
): CommonToolResult {
  const repo = ctx.repository ?? HISTORICAL_OBSERVATIONS;
  const ta = ctx.language === "ta";

  if (toolName === "resolve_entities") {
    const collegeMentions = (args.collegeMentions as string[] | undefined) ?? [];
    const rawCodes = (args.collegeCodes as string[] | undefined) ?? [];
    const progMentions = (args.programmeMentions as string[] | undefined) ?? [];
    const rawBranchCodes = (args.branchCodes as string[] | undefined) ?? [];

    const rawQuestionOnly = ctx.rawQuestion;
    const explicitFromRaw = detectM9ExplicitCollegeCodes(rawQuestionOnly);
    const namedFromRaw = detectM9NamedCollegeCodes(rawQuestionOnly);
    const ambiguousRaw = hasAmbiguousM9CollegeMention(rawQuestionOnly);

    const combinedText = [rawQuestionOnly, ...collegeMentions].join(" ");
    const conflict = hasConflictingM9CollegeNameAndCode(rawQuestionOnly);
    const explicitFromText = explicitFromRaw.length > 0 ? explicitFromRaw : detectM9ExplicitCollegeCodes(combinedText);
    const namedFromText = namedFromRaw.length > 0 ? namedFromRaw : detectM9NamedCollegeCodes(combinedText);
    // Avoid letting generic English phrases added by the planner inside collegeMentions
    // re-introduce ambiguity when rawQuestion already uniquely resolved an institution.
    const ambiguous = namedFromRaw.length === 1 && !ambiguousRaw
      ? false
      : ambiguousRaw || (namedFromRaw.length === 0 && hasAmbiguousM9CollegeMention(combinedText));

    // Authoritative entity scope: when the current turn explicitly resolves governed
    // colleges, ignore stale/incidental LLM-proposed rawCodes outside those matches.
    const candidateCodes = explicitFromRaw.length > 0
      ? [...new Set(explicitFromRaw)]
      : [...new Set([...rawCodes, ...explicitFromText])];
    const unresolved: string[] = [];
    const colleges: ResolvedCollegeEntity[] = [];

    for (const c of candidateCodes) {
      const ent = getCollegeEntity(c, repo);
      if (ent) colleges.push(ent);
      else unresolved.push(c);
    }

    // Track named college mentions that did not map to any verified code
    for (const mention of collegeMentions) {
      const found = [...detectM9ExplicitCollegeCodes(mention), ...detectM9NamedCollegeCodes(mention)];
      if (found.length === 0 && mention.trim().length >= 3) {
        unresolved.push(mention.trim());
      } else if (found.length === 1 && explicitFromRaw.length === 0 && !colleges.some((c) => c.collegeCode === found[0])) {
        const ent = getCollegeEntity(found[0], repo);
        if (ent) colleges.push(ent);
      }
    }

    const ambiguousList = ambiguous && namedFromText.length > 1
      ? namedFromText.map((c) => {
          const e = getCollegeEntity(c, repo);
          return e ? `${e.collegeName} (${e.collegeCode}, ${e.district})` : c;
        })
      : [];

    const branchSet = new Set<string>([
      ...rawBranchCodes.map((b) => b.toUpperCase()),
      ...detectM9ExplicitProgrammeCodes(progMentions.join(" ")),
      ...detectM9EducationalBranchCodes(progMentions.join(" ")),
    ]);
    const branchCodes = [...branchSet];

    const offerings: ResolvedOfferingEntity[] = [];
    const unverifiedOfferings: UnverifiedOfferingNote[] = [];

    for (const col of colleges) {
      if (col.held) continue;
      for (const bc of branchCodes) {
        const resolved = findOfferingsForDiscipline(col.collegeCode, bc, repo);
        if (resolved.offerings.length === 0) {
          const avail = [...new Set(
            repo.getAllGovernedOfferings()
              .filter((o) => o.collegeCode === col.collegeCode && !repo.isOfferingHeld(col.collegeCode, o.programmeCode))
              .map((o) => o.programmeCode.toUpperCase())
          )].sort();
          unverifiedOfferings.push({
            collegeCode: col.collegeCode,
            requestedProgrammeCode: bc,
            availableProgrammeCodes: avail.slice(0, 12),
          });
        } else {
          for (const off of resolved.offerings) {
            const desc = describeProgrammeVariant(off.programmeName, col.institutionType);
            offerings.push({
              collegeCode: col.collegeCode,
              programmeCode: off.programmeCode.toUpperCase(),
              programmeName: off.programmeName,
              variant: desc.primaryVariant,
              held: repo.isOfferingHeld(col.collegeCode, off.programmeCode),
            });
          }
        }
      }
    }

    const status = conflict || ambiguousList.length > 0
      ? "CLARIFICATION_REQUIRED"
      : colleges.some((c) => c.held)
        ? "HELD"
        : unresolved.length > 0 && colleges.length === 0
          ? "UNAVAILABLE"
          : "OK";

    const verifiedFacts = colleges.map(
      (c) => `${c.collegeName} (${c.collegeCode}) — ${c.district}, ${c.institutionType}${c.held ? " [HELD]" : ""}`
    );
    const unknowns: string[] = [];
    if (conflict) unknowns.push(ta ? "கல்லூரி பெயரும் TNEA குறியீடும் பொருந்தவில்லை. சரியான கல்லூரிப் பெயர் அல்லது குறியீட்டைத் தெளிவுபடுத்துங்கள்." : "College name and TNEA code conflict. Please clarify the intended college name or 4-digit TNEA code.");
    if (ambiguousList.length > 0) {
      const sample = ambiguousList.slice(0, 5).join("; ");
      unknowns.push(
        ta
          ? `கீழ்க்காணும் கல்லூரிகள் பொருந்துகின்றன — எதைப் பற்றி அறிய விரும்புகிறீர்கள்? ${sample}`
          : `Multiple governed colleges match this mention — which one did you mean? ${sample}`,
      );
    }
    for (const u of unresolved) unknowns.push(ta ? `சரிபார்க்கப்படாத கல்லூரி: ${u}` : `Unresolved institution: ${u}`);
    for (const uo of unverifiedOfferings) {
      unknowns.push(
        ta
          ? `${uo.collegeCode}: ${uo.requestedProgrammeCode} நடப்பு ஆளுகைப் பட்டியலில் உறுதிப்படுத்தப்படவில்லை.`
          : `${uo.collegeCode}: ${uo.requestedProgrammeCode} is not verified in current governed offerings.`
      );
    }

    const entities: ResolvedEntitiesSummary = {
      colleges,
      branchCodes,
      offerings,
      unverifiedOfferings,
      ambiguousCollegeMentions: ambiguousList,
      unresolvedCollegeMentions: unresolved,
      conflictingNameAndCode: conflict,
    };

    return {
      toolName,
      status,
      resolvedEntities: entities,
      effectivePublicFilters: {
        collegeCodes: colleges.map((c) => c.collegeCode),
        branchCodes,
      },
      verifiedFacts,
      evidenceIds: colleges.map((c) => `COLLEGE:${c.collegeCode}`),
      sourceReferences: [{ sourceId: "SRC-TNEA-COHORT", title: "Governed TNEA College Directory", authority: "DoTE / TNEA Governed Registry" }],
      applicability: "Governed TNEA institution and offering identity check (never substitutes another institution).",
      unknowns,
      presentationData: null,
      modelProjection: {
        status,
        colleges: colleges.map((c) => ({ code: c.collegeCode, name: c.collegeName, district: c.district, type: c.institutionType, held: c.held })),
        branchCodes,
        offerings: offerings.map((o) => ({ collegeCode: o.collegeCode, programmeCode: o.programmeCode, programmeName: o.programmeName, variant: o.variant, held: o.held })),
        unverifiedOfferings,
        ambiguousCollegeMentions: ambiguousList,
        unresolvedCollegeMentions: unresolved,
        conflictingNameAndCode: conflict,
      },
      requestLocalPrivate: null,
    };
  }

  if (toolName === "get_college_facts") {
    // Authoritative entity scope invariant:
    // - When the current turn explicitly names/codes colleges directly (1 or 2+), reconcile strictly
    //   against those current-turn resolved colleges — NEVER let stale/incidental planner codes
    //   (such as prior discovery samples 5901/5935) replace or pollute the comparison card.
    const argsCodes = [...new Set((args.collegeCodes as string[] | undefined) ?? [])];
    const explicitInCurrentTurn = detectM9ExplicitCollegeCodes(ctx.rawQuestion);
    const resolvedP1 = [...new Set(ctx.resolvedCollegeCodesFromPass1 ?? [])];
    let requestedCodes: string[];
    if (explicitInCurrentTurn.length >= 2) {
      const explicitSet = new Set(explicitInCurrentTurn);
      const argsMatchingExplicit = argsCodes.filter((c) => explicitSet.has(c));
      requestedCodes = [...new Set([...argsMatchingExplicit, ...explicitInCurrentTurn])].slice(0, 5);
    } else if (resolvedP1.length > 0 || explicitInCurrentTurn.length === 1) {
      const turnAllowed = new Set([...explicitInCurrentTurn, ...resolvedP1]);
      const argsMatchingTurn = argsCodes.filter((c) => turnAllowed.has(c));
      requestedCodes = [...new Set([...argsMatchingTurn, ...explicitInCurrentTurn, ...resolvedP1])].slice(0, 5);
    } else {
      requestedCodes = argsCodes.slice(0, 5);
    }
    const includeHostelRow = /\bhostels?\b|விடுதி/i.test(ctx.rawQuestion);

    const colleges: ResolvedCollegeEntity[] = [];
    const facts: string[] = [];
    const evidenceIds: string[] = [];
    const sources: SourceReference[] = [];
    const unknowns: string[] = [];
    const modelColleges: Record<string, unknown>[] = [];
    const verifiedMap = new Map<string, { autonomy: string; accreditation: string; placements: string; fees: string; hostel?: string; officialUrl?: string }>();

    for (const rawCode of requestedCodes) {
      const ent = getCollegeEntity(rawCode, repo);
      if (!ent) {
        unknowns.push(`Institution code ${rawCode} is not in the governed registry.`);
        continue;
      }
      colleges.push(ent);
      if (ent.held) {
        facts.push(`${ent.collegeName} (${ent.collegeCode}) is HELD pending verification.`);
        continue;
      }
      evidenceIds.push(`COLLEGE_FACTS:${ent.collegeCode}`);
      const profile = getGovernedInstitutionalProfile(ent.collegeCode);
      const approved = getApprovedCollegeFields(ent.collegeCode);
      const gaps = getSourceGapNotes(ent.collegeCode);

      let autonomy = "";
      let accreditation = "";
      let placements = "";
      let fees = "";
      const officialUrl =
        approved?.officialWebsite?.status === "VERIFIED_BOOKLET_URL" && approved.officialWebsite.href
          ? approved.officialWebsite.href
          : undefined;

      if (officialUrl) {
        sources.push({
          sourceId: `SITE-${ent.collegeCode}`,
          title: `${ent.collegeName} (${ent.collegeCode}) Official Website`,
          authority: "Official institutional website",
          url: officialUrl,
        });
      }

      const bookletAuto = approved?.metadata?.find((m) => m.field === "autonomous_status")?.value;
      if (profile?.autonomyValidity && isClaimActiveForDisplay(profile.autonomyValidity, AS_OF_ISO_DATE) && profile.autonomyValidity.value?.isAutonomous !== null) {
        const autoLabel = profile.autonomyValidity.value!.isAutonomous ? "Autonomous" : "Non-Autonomous";
        autonomy = `${autoLabel} (${profile.autonomyValidity.authorityTier})`;
        facts.push(`${ent.collegeCode} autonomy: ${autoLabel}`);
      } else if (bookletAuto) {
        autonomy = `${bookletAuto} (TNEA 2026)`;
        facts.push(`${ent.collegeCode} autonomy: ${bookletAuto}`);
      }
      const accParts: string[] = [];
      for (const ac of profile?.accreditation ?? []) {
        if (!isClaimActiveForDisplay(ac, AS_OF_ISO_DATE) || !ac.value) continue;
        accParts.push(
          ac.value.body === "NAAC"
            ? `NAAC ${ac.value.gradeOrStatus}${ac.value.cycleOrTier ? ` (${ac.value.cycleOrTier})` : ""}`
            : `NBA ${ac.value.programmeCode ? `${ac.value.programmeCode}: ` : ""}${ac.value.gradeOrStatus}`
        );
      }
      if (accParts.length > 0) {
        accreditation = accParts.slice(0, 6).join(" · ");
        facts.push(`${ent.collegeCode} accreditation: ${accreditation}`);
      }
      for (const pl of profile?.placementCohorts ?? []) {
        if (!isClaimActiveForDisplay(pl, AS_OF_ISO_DATE) || !pl.value) continue;
        const pv = pl.value;
        placements = `NIRF ${pv.cohortScope} ${pv.reportingYear}: ${pv.placedStudentCount ?? "?"}/${pv.graduatingStudentCount ?? "?"} placed` +
          (pv.medianSalaryInrPerYear ? `, median ₹${(pv.medianSalaryInrPerYear / 100000).toFixed(1)}L/yr` : "") +
          (pv.higherStudyCount !== null ? `, higher studies ${pv.higherStudyCount}` : "");
        facts.push(`${ent.collegeCode} placement snapshot: ${placements}`);
        break;
      }
      for (const fe of profile?.feeStructures ?? []) {
        if (!isClaimActiveForDisplay(fe, AS_OF_ISO_DATE) || !fe.value || fe.value.tuitionInr === null) continue;
        const fv = fe.value;
        fees = `Annual tuition ₹${fv.tuitionInr!.toLocaleString("en-IN")} (${fv.academicYear}, ${fv.fundingVariant})`;
        facts.push(`${ent.collegeCode} verified fee: ${fees}`);
        break;
      }

      const collegeUnknowns: string[] = [];
      if (!fees) collegeUnknowns.push("Verified current fee circular unavailable here");
      if (!placements) collegeUnknowns.push("Primary NIRF placement cohort unavailable here");
      let hostelSummary = "";
      if (profile?.hostelInfo && isClaimActiveForDisplay(profile.hostelInfo, AS_OF_ISO_DATE) && profile.hostelInfo.value) {
        const hv = profile.hostelInfo.value;
        const hDesc = [hv.boysAvailable ? "Boys" : null, hv.girlsAvailable ? "Girls" : null].filter(Boolean).join(" & ");
        hostelSummary = hDesc || hv.note.en;
        facts.push(`${ent.collegeCode} hostel: ${hostelSummary}`);
      } else {
        collegeUnknowns.push("Hostel & mess fee details unverified here");
      }
      for (const g of gaps.slice(0, 3)) {
        if (!collegeUnknowns.includes(g.note)) collegeUnknowns.push(g.note);
      }
      unknowns.push(...collegeUnknowns.map((u) => `${ent.collegeCode}: ${u}`));

      verifiedMap.set(ent.collegeCode, { autonomy, accreditation, placements, fees, ...(hostelSummary ? { hostel: hostelSummary } : {}), officialUrl });
      modelColleges.push({
        collegeCode: ent.collegeCode,
        collegeName: ent.collegeName,
        district: ent.district,
        institutionType: ent.institutionType,
        officialUrl: officialUrl ?? null,
        autonomy: autonomy || null,
        accreditation: accreditation || null,
        placementSnapshot: placements || null,
        verifiedFee: fees || null,
        hostel: hostelSummary || null,
        unverifiedHere: collegeUnknowns,
      });
    }

    const presentation = buildCollegeComparisonPresentation(colleges.filter((c) => !c.held), ctx.language, verifiedMap, includeHostelRow);
    return {
      toolName,
      status: colleges.length === 0 ? "UNAVAILABLE" : unknowns.length > 0 ? "PARTIAL" : "OK",
      resolvedEntities: { ...EMPTY_ENTITIES, colleges },
      effectivePublicFilters: { collegeCodes: colleges.map((c) => c.collegeCode) },
      verifiedFacts: facts,
      evidenceIds,
      sourceReferences: sources,
      applicability: "Governed institutional facts only; never infer fees, placements, or quality from institution type.",
      unknowns,
      presentationData: presentation,
      modelProjection: { colleges: modelColleges },
      requestLocalPrivate: null,
    };
  }

  if (toolName === "get_historical_admissions") {
    const rawColleges = (args.collegeCodes as string[] | undefined) ?? [];
    const rawBranches = (args.branchCodes as string[] | undefined) ?? [];
    const districts = (args.districts as string[] | undefined) ?? [];
    const institutionTypes = (args.institutionTypes as InstitutionTypeFilter[] | undefined) ?? [];
    const rawYears = (args.years as number[] | undefined) ?? [];
    const rawRounds = (args.rounds as AllotmentRound[] | undefined) ?? [];
    const quota: QuotaStream = (args.quota as QuotaStream | undefined) ?? "GENERAL_ACADEMIC";

    const availableYears = new Set(repo.getAvailableYears());
    const years = rawYears.filter((y) => availableYears.has(y));
    const unsupportedYears = rawYears.filter((y) => !availableYears.has(y));

    // Resolve target colleges strictly: when the student explicitly names/codes 2+ governed
    // colleges in the current turn, never let stray/incidental planner codes pollute results or footers.
    const explicitInCurrentTurn = detectM9ExplicitCollegeCodes(ctx.rawQuestion);
    let targetCollegeCodes: string[] = explicitInCurrentTurn.length >= 2
      ? [...new Set(explicitInCurrentTurn)]
      : [...new Set(rawColleges)];
    if (targetCollegeCodes.length === 0 && (districts.length > 0 || institutionTypes.length > 0)) {
      for (const [code, meta] of Object.entries(COHORT_300_METADATA)) {
        if (repo.isCollegeHeld(code)) continue;
        if (districts.length > 0) {
          const dOk = districts.some((d) => matchesCollegeDistrictFilter(meta, d, institutionTypes[0] ?? ""));
          if (!dOk) continue;
        }
        if (institutionTypes.length > 0 && !matchesAnyInstitutionType(meta.type, institutionTypes)) {
          continue;
        }
        targetCollegeCodes.push(meta.code);
      }
      targetCollegeCodes.sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
    }

    const query: GovernedHistoricalQuery = {
      collegeCodes: targetCollegeCodes,
      programmeCodes: rawBranches,
      years: years.length > 0 ? years : [...repo.getAvailableYears()].sort((a, b) => b - a),
      unsupportedYears,
      rounds: rawRounds.length > 0 ? rawRounds : "ALL",
      quota,
      communities: ctx.privateSignals.community ? [ctx.privateSignals.community] : [],
      communityExplicit: Boolean(ctx.privateSignals.community),
      language: ctx.language,
      includeDualVariants: true,
    };

    const retrieved = retrieveGovernedHistoricalRecords(query, repo);

    // Track colleges explicitly excluded by active institutionTypes/districts filters
    // so downstream narrative & shortlist guidance cannot re-introduce them.
    const excludedByFilterSet = new Set<string>();
    if (institutionTypes.length > 0) {
      const districtPool = districts.length > 0
        ? Object.values(COHORT_300_METADATA).filter((meta) =>
            districts.some((d) => matchesCollegeDistrictFilter(meta, d, institutionTypes[0] ?? "")),
          )
        : rawColleges.map((c) => COHORT_300_METADATA[c] ?? COHORT_300_METADATA[String(parseInt(c, 10))]).filter(Boolean);
      for (const meta of districtPool) {
        if (!matchesAnyInstitutionType(meta.type, institutionTypes)) {
          excludedByFilterSet.add(meta.code);
        }
      }
    }

    // STRICT ROW-BY-ROW POST-FILTER ENFORCEMENT (prevents any filter leakage such as SFC inside Govt+Aided!)
    const strictlyFilteredRecords: GovernedHistoricalRecord[] = retrieved.records.filter((rec) => {
      if (repo.isCollegeHeld(rec.collegeCode) || repo.isOfferingHeld(rec.collegeCode, rec.programmeCode)) {
        return false;
      }
      if (targetCollegeCodes.length > 0 && !targetCollegeCodes.includes(rec.collegeCode)) {
        return false;
      }
      const meta = COHORT_300_METADATA[rec.collegeCode];
      if (meta && institutionTypes.length > 0 && !matchesAnyInstitutionType(meta.type, institutionTypes)) {
        excludedByFilterSet.add(rec.collegeCode);
        return false;
      }
      if (meta && districts.length > 0 && !districts.some((d) => matchesCollegeDistrictFilter(meta, d, institutionTypes[0] ?? ""))) {
        return false;
      }
      if (years.length > 0 && !years.includes(rec.year)) {
        return false;
      }
      if (rawRounds.length > 0 && !rawRounds.includes(rec.round)) {
        return false;
      }
      if (rec.quota !== quota) {
        return false;
      }
      if (ctx.privateSignals.community && rec.community !== ctx.privateSignals.community) {
        return false;
      }
      return true;
    });

    const excludedCollegeCodes = [...excludedByFilterSet];
    const filteredResult = { ...retrieved, records: strictlyFilteredRecords };
    const isDistrictDiscovery = rawColleges.length === 0 && districts.length > 0;
    const rawPresentation = buildGovernedHistoricalPresentation(filteredResult, query, { isDistrictDiscovery });
    // Single concise summary — avoid duplicating subjectLabel or the provisional-allotment caveat.
    const presentation: MentorStructuredPresentation =
      rawPresentation && rawPresentation.kind === "historical_table" && rawPresentation.summary === rawPresentation.subjectLabel
        ? { ...rawPresentation, summary: "" }
        : rawPresentation;

    const matchedCollegeCodes = [...new Set(strictlyFilteredRecords.map((r) => r.collegeCode))];
    const matchedColleges = matchedCollegeCodes
      .map((c) => getCollegeEntity(c, repo))
      .filter((x): x is ResolvedCollegeEntity => x !== null);

    // Request-local private arithmetic (NEVER sent to Gemini!)
    let requestLocalPrivate: LocalHistoricalComparisonSummary | null = null;
    if (ctx.privateSignals.cutoffMark !== null && strictlyFilteredRecords.length > 0) {
      const atOrBelow = strictlyFilteredRecords.filter((r) => r.derivedMinimumMark <= ctx.privateSignals.cutoffMark!);
      const above = strictlyFilteredRecords.filter((r) => r.derivedMinimumMark > ctx.privateSignals.cutoffMark!);
      requestLocalPrivate = {
        cutoffMark: ctx.privateSignals.cutoffMark,
        community: ctx.privateSignals.community,
        atOrBelowCount: atOrBelow.length,
        aboveCount: above.length,
        matchingSample: atOrBelow
          .slice(0, 6)
          .map((r) => `${r.collegeCode} ${r.programmeCode} (${r.year} ${formatRoundTag(r.round)}: ${r.derivedMinimumMark.toFixed(2)})`),
      };
    }

    const unknowns: string[] = [];
    if (unsupportedYears.length > 0) {
      unknowns.push(`Historical years not available in governed dataset: ${unsupportedYears.join(", ")}.`);
    }
    for (const uo of retrieved.unverifiedCombinations ?? []) {
      unknowns.push(
        `${uo.collegeCode} — ${uo.programmeCode}: not verified as an offering in current governed records (available: ${uo.availableProgrammeCodes.slice(0, 8).join(", ")}).`
      );
    }
    if (retrieved.missingCombinations.length > 0) {
      unknowns.push(`Missing historical observations (${retrieved.missingCombinations.length} slice(s)); missing rows do not prove zero seats or impossible admission.`);
    }

    // STRICTLY SANITIZED MODEL PROJECTION: explicit semantic field names so college codes are NEVER read as years!
    const seenSample = new Set<string>();
    const safeSampleObjects: { collegeCode: string; collegeName: string; institutionType: string; district: string }[] = [];
    for (const r of strictlyFilteredRecords) {
      if (seenSample.has(r.collegeCode)) continue;
      seenSample.add(r.collegeCode);
      const meta = COHORT_300_METADATA[r.collegeCode];
      safeSampleObjects.push({
        collegeCode: r.collegeCode,
        collegeName: r.collegeName,
        institutionType: (r.institutionType ?? meta?.type ?? "").toUpperCase(),
        district: meta?.district ?? "",
      });
      if (safeSampleObjects.length >= 8) break;
    }
    const safeSampleColleges = safeSampleObjects.map(
      (s) => `${s.collegeName} [collegeCode: ${s.collegeCode}, type: ${s.institutionType}]`,
    );
    const verifiedFacts = [
      `Total governed observations matching public filters: ${strictlyFilteredRecords.length} across ${matchedCollegeCodes.length} college(s).`,
      ...(safeSampleColleges.length > 0 ? [`Matching institutions (sample up to 8): ${safeSampleColleges.join("; ")}`] : []),
    ];

    const unverifiedOfferings: UnverifiedOfferingNote[] = (retrieved.unverifiedCombinations ?? []).map((u) => ({
      collegeCode: u.collegeCode,
      requestedProgrammeCode: u.programmeCode,
      availableProgrammeCodes: u.availableProgrammeCodes,
    }));

    return {
      toolName,
      status: strictlyFilteredRecords.length === 0
        ? (retrieved.heldNotices.length > 0 ? "HELD" : "UNAVAILABLE")
        : unknowns.length > 0
          ? "PARTIAL"
          : "OK",
      resolvedEntities: {
        ...EMPTY_ENTITIES,
        colleges: matchedColleges.slice(0, 10),
        branchCodes: rawBranches,
        unverifiedOfferings,
      },
      effectivePublicFilters: {
        collegeCodes: targetCollegeCodes.slice(0, 10),
        branchCodes: rawBranches,
        districts,
        institutionTypes,
        years: query.years,
        unsupportedYears,
        rounds: rawRounds,
        quota,
      },
      verifiedFacts,
      evidenceIds: [`HIST:${quota}:${query.years.join(",")}`],
      sourceReferences: [{
        sourceId: "SRC-TNEA-HIST",
        title: "Governed TNEA Provisional Allotment Lists",
        authority: "DoTE / TNEA",
        applicableYear: query.years.join(", "),
      }],
      applicability: "Derived provisional allotment minimum marks (NOT official closing cutoffs or admission guarantees). Exact rows are rendered locally.",
      unknowns,
      presentationData: presentation,
      modelProjection: {
        totalMatchingRecords: strictlyFilteredRecords.length,
        totalMatchingColleges: matchedCollegeCodes.length,
        publicFiltersApplied: {
          collegeCount: targetCollegeCodes.length,
          branchCodes: rawBranches,
          districts,
          institutionTypes,
          years: query.years,
          rounds: rawRounds,
          quota,
        },
        unverifiedOfferingsCount: unverifiedOfferings.length,
        unverifiedOfferings: unverifiedOfferings.slice(0, 5),
        missingSlicesCount: retrieved.missingCombinations.length,
        unsupportedYears,
        excludedCollegeCodes,
        matchingInstitutionsSample: safeSampleObjects,
        numericalSemanticsNote: "collegeCode values are 4-digit TNEA identifiers — NEVER founding/establishment years, fees, or intake counts.",
        renderingNote: "Verified derived provisional allotment marks ARE displayed in the paginated table directly below (rendered locally outside the LLM; not official closing cutoffs). Do NOT claim marks are unavailable or not listed, and do NOT invent cutoff numbers.",
      },
      requestLocalPrivate,
    };
  }

  if (toolName === "list_colleges_by_programme") {
    const rawBranches = (args.branchCodes as string[] | undefined) ?? [];
    const branchCodes = [...new Set(rawBranches.map((b) => b.toUpperCase()))].slice(0, 6);
    const districts = (args.districts as string[] | undefined) ?? [];
    const institutionTypes = (args.institutionTypes as InstitutionTypeFilter[] | undefined) ?? [];
    const maxResults = typeof args.maxResults === "number" ? Math.max(1, Math.min(30, args.maxResults)) : 20;

    const allOfferings = repo.getAllGovernedOfferings();
    const matchedRows: {
      collegeCode: string;
      collegeName: string;
      district: string;
      institutionType: string;
      programmeCode: string;
      programmeName: string;
      variant: string;
    }[] = [];
    const seenPair = new Set<string>();

    for (const off of allOfferings) {
      const pCode = off.programmeCode.toUpperCase();
      if (!branchCodes.includes(pCode)) continue;
      if (repo.isCollegeHeld(off.collegeCode) || repo.isOfferingHeld(off.collegeCode, off.programmeCode)) continue;
      const meta = COHORT_300_METADATA[off.collegeCode];
      if (!meta) continue;
      if (districts.length > 0 && !districts.some((d) => matchesCollegeDistrictFilter(meta, d, institutionTypes[0] ?? ""))) continue;
      if (institutionTypes.length > 0 && !matchesAnyInstitutionType(meta.type, institutionTypes)) continue;
      const pairKey = `${meta.code}|${pCode}`;
      if (seenPair.has(pairKey)) continue;
      seenPair.add(pairKey);
      const desc = describeProgrammeVariant(off.programmeName, meta.type);
      matchedRows.push({
        collegeCode: meta.code,
        collegeName: compactCollegeName(meta.name),
        district: meta.district,
        institutionType: meta.type,
        programmeCode: pCode,
        programmeName: off.programmeName,
        variant: desc.primaryVariant,
      });
    }

    matchedRows.sort((a, b) => parseInt(a.collegeCode, 10) - parseInt(b.collegeCode, 10));
    const shown = matchedRows.slice(0, maxResults);
    const distinctColleges = [...new Set(matchedRows.map((r) => r.collegeCode))];
    const summaryText =
      shown.length > 0
        ? ta
          ? `ஆளுகைப் பட்டியலில் ${branchCodes.join(", ")} பாடப்பிரிவை வழங்கும் ${distinctColleges.length} கல்லூரிகள் (${matchedRows.length} பதிவுகள்) கண்டறியப்பட்டன. முந்தைய ஒதுக்கீட்டுத் தரவு இல்லாவிட்டாலும் இவை நடப்பு ஆளுகைப் பட்டியலில் உள்ள படிப்புகள்.`
          : `Found ${distinctColleges.length} governed college(s) (${matchedRows.length} offering(s)) listing ${branchCodes.join(", ")} in the current TNEA directory — even where historical allotment records are absent.`
        : ta
          ? `தற்போதைய ஆளுகைக் கல்லூரிப் பட்டியலில் ${branchCodes.join(", ")} படிப்புக்கான பதிவு கிடைக்கவில்லை. அதிகாரப்பூர்வ TNEA பட்டியலை (tneaonline.org) சரிபார்க்கவும்.`
          : `No governed directory offerings matched ${branchCodes.join(", ")} with those filters in the current cohort. Verify the full current-cycle list on tneaonline.org.`;

    const points = shown.map(
      (r) => `${r.collegeName} (${r.collegeCode}) — ${r.district} · ${r.institutionType} · ${r.programmeName} (${r.programmeCode}${r.variant && r.variant !== "REGULAR" ? `, ${r.variant}` : ""})`,
    );
    if (matchedRows.length > shown.length) {
      points.push(ta ? `(+${matchedRows.length - shown.length} மேலும் கல்லூரிகள்)` : `(+${matchedRows.length - shown.length} more matching offering(s))`);
    }

    const presentation: MentorStructuredPresentation = {
      kind: "guided_explanation",
      track: "tnea",
      title: ta ? `${branchCodes.join(", ")} வழங்கும் கல்லூரிகள்` : `Colleges offering ${branchCodes.join(", ")}`,
      summary: summaryText,
      points,
      nextStep: ta
        ? "ஏதேனும் கல்லூரியின் முந்தைய ஒதுக்கீட்டுப் பதிவு அல்லது கட்டண விவரங்களைத் தெரிந்துகொள்ளக் கல்லூரிப் பெயர் அல்லது குறியீட்டைக் கேளுங்கள்."
        : "Ask with a specific college name or code to check its historical observations, fees, or details.",
      sources: [{ title: "Governed TNEA College & Programme Directory", authority: "DoTE / TNEA Governed Registry" }],
    };

    return {
      toolName,
      status: shown.length > 0 ? "OK" : "UNAVAILABLE",
      resolvedEntities: {
        ...EMPTY_ENTITIES,
        colleges: distinctColleges
          .slice(0, 10)
          .map((c) => getCollegeEntity(c, repo))
          .filter((x): x is ResolvedCollegeEntity => x !== null),
        branchCodes,
      },
      effectivePublicFilters: { branchCodes, districts, institutionTypes },
      verifiedFacts: [summaryText, ...points.slice(0, 12)],
      evidenceIds: [`OFFERINGS:${branchCodes.join(",")}`],
      sourceReferences: [{ sourceId: "SRC-TNEA-COHORT", title: "Governed TNEA College Directory", authority: "DoTE / TNEA Governed Registry" }],
      applicability: "Governed TNEA offering availability (distinct from historical allotment observations).",
      unknowns: matchedRows.length === 0
        ? [ta ? "தற்போதைய 300-கல்லூரி தொகுப்பில் நேரடிப் பதிவு இல்லை." : "Not found in the current 300-college governed cohort."]
        : [],
      presentationData: presentation,
      modelProjection: {
        totalMatchingColleges: distinctColleges.length,
        totalMatchingOfferings: matchedRows.length,
        branchCodes,
        districts,
        institutionTypes,
        offeringsSample: shown.slice(0, 15).map((r) => ({
          collegeCode: r.collegeCode,
          collegeName: r.collegeName,
          district: r.district,
          institutionType: r.institutionType,
          programmeCode: r.programmeCode,
          programmeName: r.programmeName,
          variant: r.variant,
        })),
        note: "These are verified governed offerings even if historical allotment observations are absent.",
      },
      requestLocalPrivate: null,
    };
  }

  if (toolName === "get_programme_guidance") {
    const rawBranches = (args.branchCodes as string[] | undefined) ?? [];
    const branchCodes = [...new Set(rawBranches.map((b) => b.toUpperCase()))].slice(0, 5);
    const releasedMap = new Map(APPROVED_BRANCH_COPY.filter(isReleasedBranchCopy).map((p) => [p.id.toUpperCase(), p]));

    const modelBranches: Record<string, unknown>[] = [];
    const facts: string[] = [];
    const evidenceIds: string[] = [];
    const unknowns: string[] = [];

    for (const code of branchCodes) {
      const released = releasedMap.get(code);
      const career = getBranchCareerProfile(code);
      const label = formatM9BranchLabel(code, ctx.language);

      if (!released && !career) {
        unknowns.push(`${label}: no approved curriculum or career profile in governed registry; verify directly on official university/college syllabus.`);
        continue;
      }

      evidenceIds.push(`BRANCH:${code}`);
      const overview = released
        ? (ta ? released.copy.ta : released.copy.en).split("\n").map((l) => l.trim()).filter(Boolean).join(" ")
        : (ta ? career!.overview.ta : career!.overview.en);
      const careerText = career
        ? (ta ? career.careerPathways.ta : career.careerPathways.en)
        : null;
      const higherStudies = career
        ? (ta ? career.higherStudies.ta : career.higherStudies.en)
        : null;
      const labs = career
        ? (ta ? career.labsAndProjects.ta : career.labsAndProjects.en)
        : null;

      facts.push(`${label} — general educational profile (not college-specific syllabus).`);
      modelBranches.push({
        branchCode: code,
        label,
        generalOverview: overview,
        labsAndProjects: labs,
        careerDirections: careerText,
        higherStudies,
        disclaimer: "General educational guidance only; autonomous colleges set their own syllabi and lab setups. No salary/job guarantees.",
      });
    }

    return {
      toolName,
      status: modelBranches.length === 0 ? "UNAVAILABLE" : unknowns.length > 0 ? "PARTIAL" : "OK",
      resolvedEntities: { ...EMPTY_ENTITIES, branchCodes },
      effectivePublicFilters: { branchCodes },
      verifiedFacts: facts,
      evidenceIds,
      sourceReferences: [{
        sourceId: "SRC-M4-BRANCH",
        title: "Approved General Engineering Branch & Career Profiles",
        authority: "TN Engineering Guidance Curated Educational Base",
      }],
      applicability: "General educational guidance ONLY — never implies identical syllabus, labs, or placements at any specific college.",
      unknowns,
      presentationData: null,
      modelProjection: { branches: modelBranches, unavailableBranches: unknowns },
      requestLocalPrivate: null,
    };
  }

  if (toolName === "get_admission_rules") {
    const requestedYear = typeof args.year === "number" ? args.year : null;
    const rawKids = ((args.knowledgeIds as string[] | undefined) ?? []).filter((k): k is OfficialKnowledgeId => /^K(?:0[1-9]|1[0-2])$/.test(k));
    const derivedKids = extractRequestedKnowledgeUnitIds(ctx.rawQuestion);
    const kids = [...new Set([...rawKids, ...derivedKids])];
    const route = String(args.route ?? "tnea").toLowerCase();

    const facts: string[] = [];
    const evidenceIds: string[] = [];
    const sources: SourceReference[] = [];
    const unknowns: string[] = [];
    const modelUnits: Record<string, unknown>[] = [];

    for (const id of kids) {
      const unit = getOfficialKnowledgeUnit(id);
      evidenceIds.push(`M11_T02_${id}`);
      facts.push(`${id} (${unit.topic}): ${ta ? unit.ta : unit.en}`);
      sources.push({
        sourceId: unit.sourceId,
        title: unit.clauseReference,
        authority: unit.issuingAuthority,
        url: unit.sourceUrl,
        applicableYear: unit.applicableYear,
      });
      modelUnits.push({
        knowledgeId: id,
        topic: unit.topic,
        verifiedRule: ta ? unit.ta : unit.en,
        limitations: unit.exceptionsAndLimitations,
        officialUrl: unit.sourceUrl,
        applicableYear: unit.applicableYear,
      });
    }

    const topics = ((args.topics as string[] | undefined) ?? []).map((x) => x.trim()).filter(Boolean);
    const lateralRequested =
      topics.some((t) => /lateral|diploma|second.?year|2nd.?year|tnlea/i.test(t)) ||
      /\b(?:lateral\s*entry|direct\s*(?:2nd|second)\s*year|tnlea)\b|நேரடி\s*(?:2|இரண்டாம்)\s*ஆண்டு/i.test(ctx.rawQuestion);

    if (lateralRequested) {
      // Reuse existing reviewed scope-boundary wording (src/mentor/router.ts:506-507,
      // src/mentor/college-branch-comparison.ts:128-129) — NEVER invent detailed eligibility rules.
      const scopeText = ta
        ? "முக்கிய வேறுபாடு: வழக்கமான TNEA கலந்தாய்வு 12-ஆம் வகுப்பு (HSC / சமமான கல்வி) முடித்து முதல் ஆண்டு B.E./B.Tech சேருவதற்கானதாகும். டிப்ளமோ அல்லது B.Sc. முடித்து நேரடியாக இரண்டாம் ஆண்டில் (Lateral Entry) சேரும் மாணவர்களுக்கான கலந்தாய்வு தமிழ்நாடு DoTE வழியாகத் தனியாக நடைபெறும்; அதிகாரப்பூர்வ அறிவிப்புகள் மற்றும் விண்ணப்ப விவரங்களை tndte.gov.in மற்றும் tneaonline.org தளங்களில் சரிபார்க்கவும்."
        : "Scope distinction: regular TNEA counselling is for Class 12 (HSC or equivalent) entry into Year 1 B.E./B.Tech. Direct Year 2 Lateral Entry for Diploma/B.Sc. holders runs as a separate Tamil Nadu DoTE admission process; verify official schedules and notices on tndte.gov.in and tneaonline.org.";
      evidenceIds.push("M11_SCOPE_LATERAL_ENTRY_BOUNDARY");
      facts.push(`Lateral Entry scope boundary: ${scopeText}`);
      sources.push({
        sourceId: "SRC-DOTE-LATERAL-SCOPE",
        title: "TN DoTE Lateral Entry vs Regular TNEA Scope Boundary",
        authority: "Directorate of Technical Education (DoTE), Tamil Nadu",
        url: "https://tndte.gov.in/",
      });
      sources.push({
        sourceId: "SRC-TNEA-OFFICIAL",
        title: "TNEA Official Portal",
        authority: "Directorate of Technical Education (DoTE), Tamil Nadu",
        url: "https://www.tneaonline.org/",
      });
      unknowns.push(
        ta
          ? "விரிவான Lateral Entry தகுதி விதிகள், காலியிடங்கள் மற்றும் நடப்பு ஆண்டு தேதிகள் இங்கு சரிபார்க்கப்படவில்லை; tndte.gov.in தளத்தில் நேரடியாக உறுதிப்படுத்தவும்."
          : "Detailed Lateral Entry eligibility clauses, seat counts, and current-year schedules are NOT stored or verified here; verify directly on tndte.gov.in.",
      );
      modelUnits.push({
        knowledgeId: "SCOPE_LATERAL_ENTRY",
        topic: "Scope distinction: Regular TNEA (Year 1) vs DoTE Lateral Entry (Year 2)",
        verifiedRule: scopeText,
        limitations: [
          "Scope boundary only — NOT a confirmation of personal eligibility.",
          "Detailed Diploma/B.Sc. lateral-entry clauses, branch equivalence, and dates are unavailable here.",
        ],
        officialUrl: "https://tndte.gov.in/",
        applicableYear: "Verify current cycle",
      });
    }

    if (requestedYear !== null && requestedYear > 2026) {
      unknowns.push(
        ta
          ? `${requestedYear} ஆம் ஆண்டு TNEA கலந்தாய்வு தேதிகள் மற்றும் அட்டவணை இங்கு உறுதிப்படுத்தப்படவில்லை; அதிகாரப்பூர்வ tneaonline.org தளத்தில் சரிபார்க்கவும்.`
          : `The ${requestedYear} TNEA counselling schedule and dates are NOT published or verified here; verify directly on tneaonline.org.`
      );
    }

    let trackBPortals: Record<string, unknown>[] = [];
    if (route !== "tnea" || /non[- ]?engineering|commerce|arts|bio.*no.*math/i.test(ctx.rawQuestion)) {
      const tb = buildTrackBGroundedContext(ctx.rawQuestion, ctx.language);
      trackBPortals = tb.portalItems.map((p) => ({
        title: p.provenance.sourceName,
        content: p.content,
        url: p.provenance.sourceReference,
      }));
      sources.push({
        sourceId: "SRC-TN-AWARENESS",
        title: "Tamil Nadu Higher Education Official Portals",
        authority: "Government of Tamil Nadu",
      });
    }

    return {
      toolName,
      status: modelUnits.length === 0 && trackBPortals.length === 0 && unknowns.length === 0 ? "UNAVAILABLE" : unknowns.length > 0 ? "PARTIAL" : "OK",
      resolvedEntities: EMPTY_ENTITIES,
      effectivePublicFilters: {},
      verifiedFacts: facts,
      evidenceIds,
      sourceReferences: sources,
      applicability: "Official TNEA 2026 cycle clauses; verify annual updates for future years on tneaonline.org.",
      unknowns,
      presentationData: null,
      modelProjection: {
        route,
        topics,
        lateralEntryScopeOnly: lateralRequested,
        requestedYear,
        futureYearUnverified: requestedYear !== null && requestedYear > 2026,
        units: modelUnits,
        trackBPortals,
        limitations: unknowns,
      },
      requestLocalPrivate: null,
    };
  }

  // get_financial_support
  const collegeCodes = [
    ...new Set([
      ...((args.collegeCodes as string[] | undefined) ?? []),
      ...(ctx.resolvedCollegeCodesFromPass1 ?? []),
    ]),
  ].slice(0, 5);
  const rawSchemeIds = (args.schemeIds as string[] | undefined) ?? [];
  const schemeKids = new Set<OfficialKnowledgeId>(
    rawSchemeIds.filter((s): s is OfficialKnowledgeId => /^K0[6-9]|K10$/.test(s))
  );
  for (const id of extractRequestedKnowledgeUnitIds(ctx.rawQuestion)) {
    if (["K06", "K07", "K08", "K09", "K10"].includes(id)) schemeKids.add(id);
  }
  if (schemeKids.size === 0) {
    schemeKids.add("K06");
    schemeKids.add("K07");
    schemeKids.add("K10");
  }

  const facts: string[] = [];
  const evidenceIds: string[] = [];
  const sources: SourceReference[] = [];
  const unknowns: string[] = [];
  const modelSchemes: Record<string, unknown>[] = [];

  for (const id of schemeKids) {
    const unit = getOfficialKnowledgeUnit(id);
    evidenceIds.push(`M11_T02_${id}`);
    facts.push(`${id} (${unit.topic}): ${ta ? unit.ta : unit.en}`);
    sources.push({
      sourceId: unit.sourceId,
      title: unit.clauseReference,
      authority: unit.issuingAuthority,
      url: unit.sourceUrl,
      applicableYear: unit.applicableYear,
    });
    modelSchemes.push({
      knowledgeId: id,
      topic: unit.topic,
      verifiedText: ta ? unit.ta : unit.en,
      limitations: unit.exceptionsAndLimitations,
      officialUrl: unit.sourceUrl,
    });
  }

  const collegeFeeStatus: Record<string, unknown>[] = [];
  for (const c of collegeCodes) {
    const ent = getCollegeEntity(c, repo);
    if (!ent) continue;
    const profile = getGovernedInstitutionalProfile(ent.collegeCode);
    const activeFee = (profile?.feeStructures ?? []).find(
      (f) => isClaimActiveForDisplay(f, AS_OF_ISO_DATE) && f.value?.tuitionInr !== null,
    );
    if (activeFee?.value?.tuitionInr) {
      facts.push(`${ent.collegeCode} tuition fee (${activeFee.value.academicYear}, ${activeFee.value.fundingVariant}): ₹${activeFee.value.tuitionInr.toLocaleString("en-IN")}`);
      collegeFeeStatus.push({ collegeCode: ent.collegeCode, collegeName: ent.collegeName, institutionType: ent.institutionType, annualTuitionInr: activeFee.value.tuitionInr, year: activeFee.value.academicYear });
    } else {
      unknowns.push(`${ent.collegeCode} (${ent.collegeName}): exact tuition, hostel, and mess fee circulars are unverified here.`);
      collegeFeeStatus.push({ collegeCode: ent.collegeCode, collegeName: ent.collegeName, institutionType: ent.institutionType, annualTuitionInr: null, note: "Exact fee circular unverified here; never assume low/free fees from institution type." });
    }
  }

  return {
    toolName,
    status: unknowns.length > 0 ? "PARTIAL" : "OK",
    resolvedEntities: EMPTY_ENTITIES,
    effectivePublicFilters: { collegeCodes },
    verifiedFacts: facts,
    evidenceIds,
    sourceReferences: sources,
    applicability: "Individual eligibility and fee concessions require official verification; never assume entitlement.",
    unknowns,
    presentationData: null,
    modelProjection: {
      schemes: modelSchemes,
      collegeFeeStatus,
      commuteNote: "Day-scholar commute saves hostel/mess costs but adds daily transport cost — verify exact bus/train pass costs locally.",
    },
    requestLocalPrivate: null,
  };
}
