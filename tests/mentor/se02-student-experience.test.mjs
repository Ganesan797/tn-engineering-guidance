import test from "node:test";
import assert from "node:assert/strict";
import { HISTORICAL_OBSERVATIONS } from "../../src/m5/historical-data.ts";
import {
  buildGovernedHistoricalPresentation,
  compactCollegeName,
  retrieveGovernedHistoricalRecords,
} from "../../src/mentor/governed-admission-retrieval.ts";
import { runSystemBMentorTurn } from "../../src/mentor/system-b/engine-adapter.ts";
import { runSystemBTurn, SystemBSessionStore } from "../../src/mentor/system-b/orchestrator.ts";
import { reconcileToolBranchCodes } from "../../src/mentor/system-b/programme-identity.ts";
import { executeSystemBTool } from "../../src/mentor/system-b/tools.ts";
import {
  stripContradictoryHistoricalUnavailability,
  stripInternalKnowledgeIdPrefix,
  stripInternalOutputArtifacts,
  stripPhantomTableReferences,
} from "../../src/mentor/system-b/validator.ts";
import { verifyOutboundEvidencePrivacy } from "../../src/mentor/system-b/privacy.ts";
import { evaluateClausePolarityForKind } from "../../src/mentor/system-b/qualification.ts";
import { detectM9NamedCollegeCodes, hasAmbiguousM9CollegeMention } from "../../src/mentor/m9-handoff.ts";

function makeFakeAdapter(planFn, explainFn) {
  return {
    async planTools(input) {
      return {
        decision: planFn(input),
        telemetry: {
          stage: "planner",
          model: "fake-offline",
          attempts: 1,
          inputTokens: 100,
          outputTokens: 50,
          latencyMs: 5,
          httpStatus: 200,
          estimatedCostInr: 0,
          error: null,
        },
      };
    },
    async generateExplanation(input) {
      return {
        draftReply: explainFn(input),
        telemetry: {
          stage: "explanation",
          model: "fake-offline",
          attempts: 1,
          inputTokens: 120,
          outputTokens: 80,
          latencyMs: 5,
          httpStatus: 200,
          estimatedCostInr: 0,
          error: null,
        },
      };
    },
    async repairLanguage() {
      throw new Error("Should not call repairLanguage in offline contract test");
    },
  };
}

test("SE02-1 & SE02-4 & SE02-13: historical_table preserves validated narrative, aggregates district discovery disclosures, strips addresses/code dumps, and groups sources with retained locators", async () => {
  const adapter = makeFakeAdapter(
    () => ({
      activeTrack: "tnea",
      learnerStage: "exploring",
      responseLanguage: "en",
      userIntentSummary: "Coimbatore CS historical lookup",
      topicTransition: "CONTINUE",
      academicStreamDetected: null,
      qualificationClaims: [],
      asksEligibilityDecision: false,
      searchStatePatch: { districts: { op: "REPLACE", values: ["Coimbatore"] }, programmeCodes: { op: "REPLACE", values: ["CS"] } },
      followUpRequest: false,
      needsClarification: false,
      clarificationQuestion: null,
      needsSecondPassAfterEntityResolution: false,
      toolCalls: [
        { toolName: "get_historical_admissions", args: { districts: ["Coimbatore"], branchCodes: ["CS"] } },
      ],
    }),
    () => "Several Coimbatore colleges have CS provisional allotment observations. Compare options carefully alongside official notices.",
  );

  const res = await runSystemBTurn(
    { sessionId: "se02-t1", question: "198 BC coimbatore, Computer science", language: "en" },
    { modelAdapter: adapter, sessionStore: new SystemBSessionStore(), repository: HISTORICAL_OBSERVATIONS },
  );

  assert.equal(res.presentation?.kind, "historical_table");
  assert.ok(res.presentation.narrative?.includes("Several Coimbatore colleges"), "narrative must be preserved on historical_table");
  assert.equal(res.presentation.summary, "", "must not duplicate provisional-allotment caveat in summary");
  const joinedUnknowns = (res.presentation.unknowns ?? []).join(" ");
  assert.doesNotMatch(joinedUnknowns, /Codes listed for this college:/i, "must not dump raw code walls in district discovery");
  assert.doesNotMatch(joinedUnknowns, /\b6\d{5}\b/, "must not expose pincodes in inline disclosures");
  assert.doesNotMatch(joinedUnknowns, /Which governed programme did you mean/i, "must not ask per-college clarifications in district discovery");
  assert.ok((res.presentation.sources?.length ?? 0) <= 12, `sources should be grouped by publication+year (<=12 for 3 years × 3 rounds), got ${res.presentation.sources?.length}`);
  assert.ok(
    res.presentation.sources.some((s) => (s.locators?.length ?? 0) > 1 || Boolean(s.locator)),
    "grouped sources must preserve individual locators",
  );
  assert.ok(compactCollegeName("Dhaanish Ahmed Institute of Technology (Autonomous), Pitchanur Village, Coimbatore-641018.") === "Dhaanish Ahmed Institute of Technology (Autonomous)");
});

test("SE02-2 & SE02-3: comparison_factors takes precedence over historical_table and attaches supportingHistory", async () => {
  const adapter = makeFakeAdapter(
    () => ({
      activeTrack: "tnea",
      learnerStage: "deciding",
      responseLanguage: "en",
      userIntentSummary: "Compare two colleges for ME",
      topicTransition: "CONTINUE",
      academicStreamDetected: null,
      qualificationClaims: [],
      asksEligibilityDecision: false,
      searchStatePatch: { explicitCollegeCodes: { op: "REPLACE", values: ["2006", "5008"] }, programmeCodes: { op: "REPLACE", values: ["ME"] } },
      followUpRequest: false,
      needsClarification: false,
      clarificationQuestion: null,
      needsSecondPassAfterEntityResolution: false,
      toolCalls: [
        { toolName: "get_college_facts", args: { collegeCodes: ["2006", "5008"], attributes: ["autonomy", "accreditation"] } },
        { toolName: "get_historical_admissions", args: { collegeCodes: ["2006", "5008"], branchCodes: ["ME"] } },
      ],
    }),
    () => "Both institutions are established options for Mechanical Engineering. Review their verified autonomy status and supporting historical rows.",
  );

  const res = await runSystemBTurn(
    { sessionId: "se02-t2", question: "Compare PSG Tech and Thiagarajar College of Engineering for Mechanical Engineering", language: "en" },
    { modelAdapter: adapter, sessionStore: new SystemBSessionStore(), repository: HISTORICAL_OBSERVATIONS },
  );

  assert.equal(res.presentation?.kind, "comparison_factors");
  assert.equal(res.presentation.options.length, 2, "must preserve both requested colleges");
  assert.ok(res.presentation.narrative?.includes("Mechanical Engineering"));
  assert.ok((res.presentation.supportingHistory?.rows.length ?? 0) > 0, "historical rows should attach as expandable supportingHistory");
});

test("SE02-5: strict programme identity blocks unrequested TS/MF/MS/PE/EC/EI expansion", () => {
  const cs = reconcileToolBranchCodes({
    toolName: "get_historical_admissions",
    rawQuestion: "Coimbatore Computer Science options",
    proposedBranchCodes: ["CS", "TS"],
  });
  assert.deepEqual(cs.branchCodes, ["CS"]);

  const me = reconcileToolBranchCodes({
    toolName: "get_historical_admissions",
    rawQuestion: "Compare colleges for Mechanical Engineering",
    proposedBranchCodes: ["ME", "MF", "MS"],
  });
  assert.deepEqual(me.branchCodes, ["ME"]);

  const pr = reconcileToolBranchCodes({
    toolName: "get_programme_guidance",
    rawQuestion: "Explain Production Engineering",
    proposedBranchCodes: ["PE"],
  });
  assert.deepEqual(pr.branchCodes, ["PR"]);
});

test("SE02-6: list_colleges_by_programme returns governed FD/LE offerings even without historical rows", () => {
  const res = executeSystemBTool(
    "list_colleges_by_programme",
    { branchCodes: ["FD", "LE"] },
    {
      rawQuestion: "Which colleges offer Food Technology or Leather Technology?",
      language: "en",
      privateSignals: { cutoffMark: null, community: null, suppliedInCurrentTurn: false },
      repository: HISTORICAL_OBSERVATIONS,
    },
  );
  assert.equal(res.status, "OK");
  assert.ok((res.modelProjection.totalMatchingOfferings ?? 0) >= 10);
  assert.equal(res.presentationData?.kind, "guided_explanation");
  assert.ok((res.presentationData?.points?.length ?? 0) >= 5);
});

test("SE02-7: ambiguous resolve_entities includes recognizable candidate names, districts, and codes", () => {
  const res = executeSystemBTool(
    "resolve_entities",
    { collegeMentions: ["Government College of Engineering"], collegeCodes: [], programmeMentions: [], branchCodes: [] },
    {
      rawQuestion: "Government College of Engineering cutoff",
      language: "en",
      privateSignals: { cutoffMark: null, community: null, suppliedInCurrentTurn: false },
      repository: HISTORICAL_OBSERVATIONS,
    },
  );
  assert.equal(res.status, "CLARIFICATION_REQUIRED");
  const msg = res.unknowns.join(" ");
  assert.match(msg, /\(\d{3,4},/);
  assert.match(msg, /which one did you mean/i);
});

test("SE02-8, SE02-9 & SE02-10: multi-turn branch REPLACE, filter preservation, privacy-safe note, and stale filter clear on topic switch", async () => {
  const store = new SystemBSessionStore();
  let turnIdx = 0;
  const adapter = makeFakeAdapter(
    () => {
      turnIdx++;
      if (turnIdx === 1) {
        return {
          activeTrack: "tnea", learnerStage: "exploring", responseLanguage: "en",
          userIntentSummary: "Erode+Namakkal ECE", topicTransition: "CONTINUE",
          academicStreamDetected: null, qualificationClaims: [], asksEligibilityDecision: false,
          searchStatePatch: { districts: { op: "REPLACE", values: ["Erode", "Namakkal"] }, programmeCodes: { op: "REPLACE", values: ["EC"] } },
          followUpRequest: false, needsClarification: false, clarificationQuestion: null, needsSecondPassAfterEntityResolution: false,
          toolCalls: [{ toolName: "get_historical_admissions", args: { districts: ["Erode", "Namakkal"], branchCodes: ["EC"] } }],
        };
      }
      if (turnIdx === 2) {
        return {
          activeTrack: "tnea", learnerStage: "exploring", responseLanguage: "en",
          userIntentSummary: "Govt and aided filter", topicTransition: "CONTINUE",
          academicStreamDetected: null, qualificationClaims: [], asksEligibilityDecision: false,
          searchStatePatch: { institutionTypes: { op: "REPLACE", explicitUserFilter: true, values: ["GOVERNMENT", "AIDED"] } },
          followUpRequest: true, needsClarification: false, clarificationQuestion: null, needsSecondPassAfterEntityResolution: false,
          toolCalls: [{ toolName: "get_historical_admissions", args: { institutionTypes: ["GOVERNMENT", "AIDED"] } }],
        };
      }
      if (turnIdx === 3) {
        return {
          activeTrack: "tnea", learnerStage: "exploring", responseLanguage: "en",
          userIntentSummary: "Switch ECE to EEE", topicTransition: "CONTINUE",
          academicStreamDetected: null, qualificationClaims: [], asksEligibilityDecision: false,
          searchStatePatch: { programmeCodes: { op: "REPLACE", values: ["EE"] } },
          followUpRequest: true, needsClarification: false, clarificationQuestion: null, needsSecondPassAfterEntityResolution: false,
          toolCalls: [{ toolName: "get_historical_admissions", args: { branchCodes: ["EC", "EE"] } }],
        };
      }
      return {
        activeTrack: "tnea", learnerStage: "deciding", responseLanguage: "en",
        userIntentSummary: "Compare Kongu and Bannari", topicTransition: "CONTINUE",
        academicStreamDetected: null, qualificationClaims: [], asksEligibilityDecision: false,
        searchStatePatch: { explicitCollegeCodes: { op: "REPLACE", values: ["2711", "2702"] } },
        followUpRequest: false, needsClarification: false, clarificationQuestion: null, needsSecondPassAfterEntityResolution: false,
        toolCalls: [{ toolName: "get_college_facts", args: { collegeCodes: ["2711", "2702"], attributes: ["hostels", "fees"] } }],
      };
    },
    () => "Here is the verified guidance for your current selection.",
  );

  // T1: Setup with sensitive cutoff/community
  const t1 = await runSystemBTurn({ sessionId: "mt", question: "172 MBC ECE in Erode and Namakkal", language: "en" }, { modelAdapter: adapter, sessionStore: store, repository: HISTORICAL_OBSERVATIONS });
  assert.doesNotMatch(JSON.stringify(t1.publicState), /\b172\b|\bMBC\b/, "sensitive cutoff/community must NEVER persist in publicState");

  // T2: Filter-only follow-up preserves districts & EC, adds privacy note
  const t2 = await runSystemBTurn({ sessionId: "mt", question: "Filter to only government and aided colleges", language: "en" }, { modelAdapter: adapter, sessionStore: store, repository: HISTORICAL_OBSERVATIONS });
  assert.deepEqual(t2.publicState.searchState.institutionTypes, ["GOVERNMENT", "AIDED"]);
  assert.deepEqual(t2.publicState.searchState.requestedProgrammeCodes, ["EC"]);
  assert.match(t2.reply, /never saved across turns|Re-enter/i);

  // T3: "badhila EEE" replaces EC strictly with EE (even if planner emitted [EC, EE]!)
  const t3 = await runSystemBTurn({ sessionId: "mt", question: "ECE ku badhila Electrical and Electronics (EEE) paakalam", language: "en" }, { modelAdapter: adapter, sessionStore: store, repository: HISTORICAL_OBSERVATIONS });
  assert.deepEqual(t3.publicState.searchState.requestedProgrammeCodes, ["EE"]);

  // T4: Switching to Kongu & Bannari clears stale GOVT+AIDED filter cleanly
  const t4 = await runSystemBTurn({ sessionId: "mt", question: "Compare Kongu Engineering College and Bannari Amman hostel and fees", language: "en" }, { modelAdapter: adapter, sessionStore: store, repository: HISTORICAL_OBSERVATIONS });
  assert.deepEqual(t4.publicState.searchState.institutionTypes, []);
  assert.equal(t4.presentation?.kind, "comparison_factors");
  assert.equal(t4.presentation.options.length, 2);
});

test("SE02-11, SE02-12, SE02-14 & SE02-15: contextual follow-ups, Markdown/jargon cleanup, phantom table guard, and honest provider failure", async () => {
  // Jargon stripping & phantom table reference guard
  assert.equal(
    stripInternalOutputArtifacts("SFC college (Excluded College Codes) [REDACTED_CUTOFF] verified."),
    "SFC college verified.",
  );
  const cleaned = stripPhantomTableReferences(
    "AI & DS focuses on math and ML.\n\nஉங்கள் மதிப்பெண்கள் மற்றும் கம்யூனிட்டி அடிப்படையில் கடந்த கால கட்-ஆஃப் விவரங்கள் கீழே தனி அட்டவணையாகக் கொடுக்கப்பட்டுள்ளன.",
    false,
  );
  assert.ok(cleaned.includes("AI & DS"));
  assert.doesNotMatch(cleaned, /கீழே தனி அட்டவணை/);

  // Contextual follow-ups via engine-adapter (zero starter repeats!)
  const adapter = makeFakeAdapter(
    () => ({
      activeTrack: "tnea", learnerStage: "exploring", responseLanguage: "en",
      userIntentSummary: "Branch learning", topicTransition: "CONTINUE",
      academicStreamDetected: null, qualificationClaims: [], asksEligibilityDecision: false,
      searchStatePatch: { programmeCodes: { op: "REPLACE", values: ["TX"] } },
      followUpRequest: false, needsClarification: false, clarificationQuestion: null, needsSecondPassAfterEntityResolution: false,
      toolCalls: [{ toolName: "get_programme_guidance", args: { branchCodes: ["TX"] } }],
    }),
    () => "### 1. Textile Technology\n*Note:* Covers fibres, spinning, weaving and dyeing.",
  );
  const apiRes = await runSystemBMentorTurn(
    { sessionId: "se02-api", intent: "GENERAL_GUIDANCE", activePage: "guidance", language: "en", question: "Explain Textile Technology" },
    { modelAdapter: adapter, sessionStore: new SystemBSessionStore(), env: { MENTOR_STAGING_AUTHORIZED: "1", MENTOR_QA_PROVIDER: "gemini" } },
  );
  assert.ok(apiRes.suggestedFollowUps.length >= 2, "must emit contextual follow-ups");
  assert.doesNotMatch(apiRes.presentation?.summary ?? "", /###|\*Note:\*/);

  // Honest provider-unavailable refusal (zero silent mock)
  const unavail = await runSystemBMentorTurn(
    { sessionId: "se02-fail", intent: "GENERAL_GUIDANCE", activePage: "guidance", language: "en", question: "Hello" },
    { sessionStore: new SystemBSessionStore(), env: { MENTOR_STAGING_AUTHORIZED: "", MENTOR_QA_PROVIDER: "gemini", GEMINI_API_KEY: "" } },
  );
  assert.equal(unavail.status, "error");
  assert.equal(unavail.fallbackSource, "PROVIDER_UNAVAILABLE");
  assert.equal(unavail.provider, "none");
});

test("SE02-E1: authoritative entity scope blocks stale/incidental college injection in get_college_facts and resolve_entities", () => {
  // Explicit 2-college comparison must NOT union a stale/incidental resolvedCollegeCodesFromPass1 code (e.g. 2709 or 2006).
  const cmpRes = executeSystemBTool(
    "get_college_facts",
    { collegeCodes: ["2702", "2711"] },
    {
      rawQuestion: "Compare Kongu Engineering College and Bannari Amman Institute of Technology for hostel and fees",
      language: "en",
      privateSignals: { cutoffMark: null, community: null, suppliedInCurrentTurn: false },
      repository: HISTORICAL_OBSERVATIONS,
      resolvedCollegeCodesFromPass1: ["2709", "2702", "2711"],
    },
  );
  assert.deepEqual(
    cmpRes.resolvedEntities.colleges.map((c) => c.collegeCode).sort(),
    ["2702", "2711"],
  );
  assert.ok(
    cmpRes.presentationData?.kind === "comparison_factors" &&
    cmpRes.presentationData.factors.some((f) => f.factor === "Hostel"),
    "must include Hostel row (even when unverified) when student asks about hostel",
  );

  // Generic planner collegeMentions phrase must not re-introduce false ambiguity when rawQuestion resolved uniquely.
  const resUnique = executeSystemBTool(
    "resolve_entities",
    { collegeMentions: ["Government College of Engineering"], collegeCodes: ["2603", "2709"] },
    {
      rawQuestion: "கிருஷ்ணகிரி Bargur அரசு பொறியியல் கல்லூரியில் CSE மற்றும் EEE வரலாற்று மதிப்பெண் விவரம் சொல்லுங்க",
      language: "ta",
      privateSignals: { cutoffMark: null, community: null, suppliedInCurrentTurn: false },
      repository: HISTORICAL_OBSERVATIONS,
    },
  );
  assert.equal(resUnique.status, "OK");
  assert.deepEqual(resUnique.resolvedEntities.colleges.map((c) => c.collegeCode), ["2603"]);
});

test("SE02-E2: task-completion guard attaches get_historical_admissions on cutoff/community queries without leaking private inputs", async () => {
  const seenPrompts = [];
  const adapter = makeFakeAdapter(
    (input) => {
      seenPrompts.push(input.scrubbedQuestion);
      return {
        activeTrack: "tnea", learnerStage: "exploring", responseLanguage: "en",
        userIntentSummary: "Explore CS colleges in Coimbatore", topicTransition: "RESET_NEW_TOPIC",
        academicStreamDetected: null, qualificationClaims: [], asksEligibilityDecision: false,
        searchStatePatch: { districts: { op: "REPLACE", values: ["Coimbatore"] }, programmeCodes: { op: "REPLACE", values: ["CS"] } },
        followUpRequest: false, needsClarification: false, clarificationQuestion: null, needsSecondPassAfterEntityResolution: false,
        toolCalls: [{ toolName: "list_colleges_by_programme", args: { branchCodes: ["CS"], districts: ["Coimbatore"] } }],
      };
    },
    (input) => {
      seenPrompts.push(JSON.stringify(input.sanitizedEvidence));
      return "Coimbatore has verified Computer Science offerings and historical allotment observations shown below.";
    },
  );
  const res = await runSystemBTurn(
    { sessionId: "se02e-ow01", language: "en", question: "198 BC coimbatore, Computer science" },
    { modelAdapter: adapter, sessionStore: new SystemBSessionStore(), repository: HISTORICAL_OBSERVATIONS },
  );
  assert.ok(res.toolExecutions.some((e) => e.toolName === "get_historical_admissions"));
  assert.equal(res.presentation?.kind, "historical_table");
  assert.ok((res.presentation?.totalRecords ?? 0) > 0);
  // Zero private cutoff mark or community leaked to Gemini prompts!
  for (const p of seenPrompts) {
    assert.doesNotMatch(p, /(?<![\d.])198(?![\d.])/);
    assert.doesNotMatch(p, /(?:^|[^A-Za-z])BC(?:[^A-Za-z]|$)/);
  }
  assert.ok(res.presentation?.privacyNote?.includes("198"), "local private comparison note must be surfaced visibly");
});

test("SE02-E3: evidence-answer contradiction guard removes only false unavailability sentence and preserves prose", () => {
  const input =
    "Government College of Engineering Salem offers Mechanical Engineering. " +
    "The exact historical cutoffs or admission numbers are not available for that specific government college and branch combination in our current verified records. " +
    "Official TNEA allotment marks change every year.";
  const cleaned = stripContradictoryHistoricalUnavailability(input, true);
  assert.ok(cleaned.includes("offers Mechanical Engineering"));
  assert.ok(cleaned.includes("Official TNEA allotment marks change every year"));
  assert.doesNotMatch(cleaned, /not available/i);

  // Preserve year-specific gap disclosures (e.g. 2025 absent while 2024 displayed).
  const yearGap = "The 2025 historical cutoffs are not available in our current verified records; 2024 rows are shown below.";
  assert.equal(stripContradictoryHistoricalUnavailability(yearGap, true), yearGap);
});

test("SE02-E4: Tamil parenthetical subject-absence preserves completed Commerce, strips Kxx IDs, and scopes policy privacy guard", () => {
  assert.deepEqual(
    evaluateClausePolarityForKind("12th Commerce (Maths இல்லை) முடிச்சிருக்கேன்", "HSC_COMMERCE_ARTS"),
    { negated: false, inProgress: false },
  );
  assert.deepEqual(
    evaluateClausePolarityForKind("12th Commerce (without Maths) completed", "HSC_COMMERCE_ARTS"),
    { negated: false, inProgress: false },
  );
  assert.equal(
    evaluateClausePolarityForKind("12th Commerce முடிக்கவில்லை", "HSC_COMMERCE_ARTS").negated,
    true,
  );
  assert.equal(
    stripInternalKnowledgeIdPrefix("• K07 (First Graduate tuition fee concession): Tuition only.\nK10: Post-Matric note."),
    "• First Graduate tuition fee concession: Tuition only.\nPost-Matric note.",
  );
  // Statutory multi-category enumerations inside policy tools are allowed; leaks in other tools stay blocked!
  assert.equal(
    verifyOutboundEvidencePrivacy(
      [{ toolName: "get_financial_support", evidence: { verifiedText: "BC/MBC/DNC Post-Matric scholarships" } }],
      { cutoffMark: null, community: "BC", suppliedInCurrentTurn: true },
    ).ok,
    true,
  );
  assert.equal(
    verifyOutboundEvidencePrivacy(
      [{ toolName: "get_historical_admissions", evidence: { text: "Student BC record" } }],
      { cutoffMark: null, community: "BC", suppliedInCurrentTurn: true },
    ).ok,
    false,
  );
});

test("SE02-E5: generic South-Indian transliteration resolves doubled/single consonant college spellings", () => {
  assert.deepEqual(
    detectM9NamedCollegeCodes("GCE Thanjavur, GCE Srirangam, மற்றும் GCE Bodinayakanur கல்லூரிகளை ஒப்பிடுங்கள்").sort(),
    ["3464", "3465", "5009"],
  );
  assert.equal(
    hasAmbiguousM9CollegeMention("கிருஷ்ணகிரி Bargur அரசு பொறியியல் கல்லூரியில் CSE மற்றும் EEE"),
    false,
  );
});

test("SE02-E6: filter-only follow-up surfaces privacy re-entry note visibly on historical_table", async () => {
  const store = new SystemBSessionStore();
  const adapter = makeFakeAdapter(
    (input) => ({
      activeTrack: "tnea", learnerStage: "exploring", responseLanguage: "en",
      userIntentSummary: "Filter historical options", topicTransition: "CONTINUE",
      academicStreamDetected: null, qualificationClaims: [], asksEligibilityDecision: false,
      searchStatePatch: input.publicState.turnCount === 0
        ? { districts: { op: "REPLACE", values: ["Erode"] }, programmeCodes: { op: "REPLACE", values: ["EC"] } }
        : { institutionTypes: { op: "REPLACE", explicitUserFilter: true, values: ["GOVERNMENT", "AIDED"] } },
      followUpRequest: input.publicState.turnCount > 0, needsClarification: false, clarificationQuestion: null, needsSecondPassAfterEntityResolution: false,
      toolCalls: [{ toolName: "get_historical_admissions", args: { branchCodes: ["EC"], districts: ["Erode"] } }],
    }),
    () => "Matching verified historical allotment observations are shown below.",
  );
  await runSystemBTurn(
    { sessionId: "se02e-privacy", language: "en", question: "172 MBC Erode ECE options" },
    { modelAdapter: adapter, sessionStore: store, repository: HISTORICAL_OBSERVATIONS },
  );
  const turn2 = await runSystemBTurn(
    { sessionId: "se02e-privacy", language: "en", question: "Filter to government and aided colleges only" },
    { modelAdapter: adapter, sessionStore: store, repository: HISTORICAL_OBSERVATIONS },
  );
  assert.equal(turn2.presentation?.kind, "historical_table");
  assert.ok(turn2.presentation?.privacyNote?.includes("Re-enter"), "privacy re-entry note must sit on presentation.privacyNote");
});
