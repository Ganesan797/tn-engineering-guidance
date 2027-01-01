import assert from "node:assert/strict";
import test from "node:test";
import { COHORT_300_METADATA } from "../../../src/m5/cohort-metadata.ts";
import {
  evaluateEligibilityGate,
  validateAndApplyQualificationClaims,
} from "../qualification.ts";
import {
  applySearchStatePatch,
  createEmptySearchState,
  enforceSearchStateOnToolArgs,
} from "../search-state.ts";
import { runSystemBTurn, SystemBSessionStore } from "../orchestrator.ts";
import { executeSystemBTool } from "../tools.ts";
import { buildTaskAlignedRecoveryReply, validateAndRepairDraft } from "../validator.ts";

function makeFakeAdapter({
  pass1Decision,
  pass2Decision = null,
  draftReply = "Safe grounded reply.",
  repairedReply = null,
  repairError = null,
  planError = null,
  explainError = null,
}) {
  const captured = { plannerInputs: [], explanationInputs: [], repairInputs: [] };
  return {
    captured,
    model: "gemini-3.5-flash-lite",
    async planTools(input) {
      captured.plannerInputs.push(input);
      const decision = input.pass === 2 && pass2Decision ? pass2Decision : pass1Decision;
      return {
        decision: {
          activeTrack: "tnea",
          learnerStage: "exploring",
          responseLanguage: input.uiLanguage,
          userIntentSummary: "The student is asking about synthetic test guidance",
          toolCalls: [],
          needsClarification: false,
          clarificationQuestion: null,
          topicTransition: "CONTINUE",
          academicStreamDetected: null,
          qualificationClaims: [],
          asksEligibilityDecision: false,
          searchStatePatch: null,
          followUpRequest: false,
          needsSecondPassAfterEntityResolution: false,
          ...decision,
        },
        telemetry: {
          stage: "planner",
          model: "gemini-3.5-flash-lite",
          attempts: 1,
          inputTokens: 120,
          outputTokens: 60,
          latencyMs: 12,
          httpStatus: planError ? 500 : 200,
          estimatedCostInr: 0.009,
          error: planError,
        },
      };
    },
    async generateExplanation(input) {
      captured.explanationInputs.push(input);
      return {
        draftReply,
        telemetry: {
          stage: "explanation",
          model: "gemini-3.5-flash-lite",
          attempts: 1,
          inputTokens: 160,
          outputTokens: 90,
          latencyMs: 18,
          httpStatus: explainError ? 504 : 200,
          estimatedCostInr: 0.013,
          error: explainError,
        },
      };
    },
    async repairLanguage(input) {
      captured.repairInputs.push(input);
      return {
        repairedReply: repairedReply ?? "",
        telemetry: {
          stage: "language_repair",
          model: "gemini-3.5-flash-lite",
          attempts: 1,
          inputTokens: 140,
          outputTokens: 85,
          latencyMs: 15,
          httpStatus: repairError ? 502 : 200,
          estimatedCostInr: 0.012,
          error: repairError,
        },
      };
    },
  };
}

// ---------- M3.1A: Qualification & Eligibility Integrity ----------

test("M3.1-Q1: negative EN/TA/Tanglish qualification spans cannot be promoted to COMPLETED even by an inconsistent planner", () => {
  const cases = [
    {
      q: "I haven't finished a diploma, only Class 12 Maths and Physics.",
      span: "haven't finished a diploma",
    },
    {
      q: "நான் டிப்ளமோ முடிக்கவில்லை, 12-ஆம் வகுப்பு கணிதம் மட்டுமே படித்தேன்.",
      span: "டிப்ளமோ முடிக்கவில்லை",
    },
    {
      q: "Enaku diploma mudikkala, 12th Maths group dhaan.",
      span: "diploma mudikkala",
    },
  ];
  for (const c of cases) {
    const out = validateAndApplyQualificationClaims({
      prior: {},
      rawClaims: [
        { kind: "DIPLOMA", status: "COMPLETED", polarity: "ASSERTED", evidenceSpan: c.span },
      ],
      rawQuestion: c.q,
      turnNumber: 1,
      topicReset: false,
    });
    assert.equal(out.qualifications.DIPLOMA?.status, "UNKNOWN", `Expected UNKNOWN for "${c.q}"`);
    assert.ok(out.conflicts.some((x) => x.startsWith("QUALIFICATION_POLARITY_CONFLICT:DIPLOMA")));
  }
});

test("M3.1-Q2: currently studying vs completed, ungrounded span rejection, and hypothetical isolation", () => {
  // Currently pursuing mislabelled COMPLETED -> downgraded to CURRENTLY_STUDYING
  const studying = validateAndApplyQualificationClaims({
    prior: {},
    rawClaims: [
      { kind: "DIPLOMA", status: "COMPLETED", polarity: "ASSERTED", evidenceSpan: "currently pursuing my diploma" },
    ],
    rawQuestion: "I am currently pursuing my diploma in mechanical.",
    turnNumber: 1,
    topicReset: false,
  });
  assert.equal(studying.qualifications.DIPLOMA?.status, "CURRENTLY_STUDYING");

  // Ungrounded span (not present in question) -> forced UNKNOWN
  const ungrounded = validateAndApplyQualificationClaims({
    prior: {},
    rawClaims: [
      { kind: "DIPLOMA", status: "COMPLETED", polarity: "ASSERTED", evidenceSpan: "finished my diploma last year" },
    ],
    rawQuestion: "Tell me about engineering branches.",
    turnNumber: 1,
    topicReset: false,
  });
  assert.equal(ungrounded.qualifications.DIPLOMA?.status, "UNKNOWN");
  assert.ok(ungrounded.conflicts.includes("UNGROUNDED_QUALIFICATION_SPAN:DIPLOMA"));

  // Hypothetical -> never persisted into session qualifications
  const hypo = validateAndApplyQualificationClaims({
    prior: {},
    rawClaims: [
      { kind: "DIPLOMA", status: "COMPLETED", polarity: "HYPOTHETICAL", evidenceSpan: "If I finish a diploma" },
    ],
    rawQuestion: "If I finish a diploma later, can I apply for direct second year?",
    turnNumber: 1,
    topicReset: false,
  });
  assert.equal(hypo.qualifications.DIPLOMA, undefined);
  assert.equal(hypo.hypotheticalClaims.length, 1);
});

test("M3.1-Q3: explicit correction replaces prior status, while unannounced contradiction triggers single clarification + preserves scope", async () => {
  const store = new SystemBSessionStore();
  // Turn 1: completed HSC Maths-Science, diploma NOT completed
  const a1 = makeFakeAdapter({
    pass1Decision: {
      qualificationClaims: [
        { kind: "HSC_MATHS_SCIENCE", status: "COMPLETED", polarity: "ASSERTED", evidenceSpan: "completed 12th Maths" },
        { kind: "DIPLOMA", status: "NOT_COMPLETED", polarity: "NEGATED", evidenceSpan: "did not do a diploma" },
      ],
      asksEligibilityDecision: true,
      toolCalls: [{ toolName: "get_admission_rules", args: { topics: ["lateral_entry", "regular_first_year"] } }],
    },
    draftReply: "Regular TNEA Year 1 is for Class 12 candidates on tneaonline.org. Direct Year 2 Lateral Entry for Diploma holders is a separate DoTE process on tndte.gov.in; detailed rules are not stored here.",
  });
  const r1 = await runSystemBTurn(
    { sessionId: "qual-1", language: "en", question: "I completed 12th Maths and did not do a diploma. Can I apply for lateral entry or regular TNEA?" },
    { modelAdapter: a1, sessionStore: store },
  );
  assert.equal(r1.publicState.qualifications.DIPLOMA?.status, "NOT_COMPLETED");
  assert.equal(r1.publicState.qualifications.HSC_MATHS_SCIENCE?.status, "COMPLETED");
  assert.equal(r1.toolExecutions[0]?.status, "PARTIAL"); // scope boundary only, detailed rules unavailable!

  // Turn 2: unannounced contradiction without explicitCorrection -> REQUIRE_CLARIFICATION + preserves scope facts
  const a2 = makeFakeAdapter({
    pass1Decision: {
      qualificationClaims: [
        { kind: "DIPLOMA", status: "COMPLETED", polarity: "ASSERTED", evidenceSpan: "I hold a diploma" },
      ],
      asksEligibilityDecision: true,
      toolCalls: [{ toolName: "get_admission_rules", args: { topics: ["lateral_entry"] } }],
    },
  });
  const r2 = await runSystemBTurn(
    { sessionId: "qual-1", language: "en", question: "I hold a diploma, can I enter 2nd year?" },
    { modelAdapter: a2, sessionStore: store },
  );
  assert.equal(r2.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(r2.publicState.qualifications.DIPLOMA?.status, "UNKNOWN");
  assert.match(r2.reply, /completed a Diploma|currently studying/i);
  assert.match(r2.reply, /tndte\.gov\.in/i);

  // Turn 3: explicit correction cleanly updates DIPLOMA -> COMPLETED
  const a3 = makeFakeAdapter({
    pass1Decision: {
      qualificationClaims: [
        { kind: "DIPLOMA", status: "COMPLETED", polarity: "CORRECTION", evidenceSpan: "Correction: I actually completed my diploma", explicitCorrection: true },
      ],
      asksEligibilityDecision: false,
      toolCalls: [{ toolName: "get_admission_rules", args: { topics: ["lateral_entry"] } }],
    },
    draftReply: "Regular TNEA covers Year 1 after Class 12 (tneaonline.org), while Diploma Lateral Entry into Year 2 runs separately via TN DoTE (tndte.gov.in). Verify current-cycle rules directly on tndte.gov.in.",
  });
  const r3 = await runSystemBTurn(
    { sessionId: "qual-1", language: "en", question: "Correction: I actually completed my diploma last year. Where do I check official lateral entry notices?" },
    { modelAdapter: a3, sessionStore: store },
  );
  assert.equal(r3.responseStatus, "AI_ASSISTED");
  assert.equal(r3.publicState.qualifications.DIPLOMA?.status, "COMPLETED");
});

test("M3.1-Q4: validator blocks positive lateral-entry eligibility advice when Diploma status is UNKNOWN or NOT_COMPLETED", () => {
  const gate = evaluateEligibilityGate({
    language: "ta",
    qualifications: { DIPLOMA: { kind: "DIPLOMA", status: "NOT_COMPLETED", evidenceSpan: "முடிக்கல", updatedAtTurn: 1 } },
    hypotheticalClaims: [],
    conflicts: [],
    asksEligibilityDecision: true,
    toolResults: [],
  });
  const out = validateAndRepairDraft({
    draftReply: "நீங்கள் டிப்ளமோ முடித்திருப்பதால் நேரடியாக 2வது வருடம் சேர வாய்ப்பு உண்டு.",
    language: "ta",
    toolResults: [],
    privateSignals: { cutoffMark: null, community: null, suppliedInCurrentTurn: false },
    userIntentSummary: "lateral check",
    eligibilityGate: gate,
  });
  assert.equal(out.status, "RECOVERED");
  assert.ok(out.issues.includes("DISALLOWED_POSITIVE_LATERAL_ELIGIBILITY"));
  assert.doesNotMatch(out.reply, /முடித்திருப்பதால்/);
});

test("M3.1-Q5: unavailable governed eligibility evidence returns DISCLOSE_UNAVAILABLE gate status", async () => {
  const a = makeFakeAdapter({
    pass1Decision: {
      asksEligibilityDecision: true,
      toolCalls: [{ toolName: "get_admission_rules", args: { topics: ["unlisted_custom_quota"] } }],
    },
    draftReply: "That specific rule is not available in our governed data. Please verify directly on tneaonline.org.",
  });
  const r = await runSystemBTurn(
    { sessionId: "qual-unavail", language: "en", question: "Am I eligible under an unlisted special quota?" },
    { modelAdapter: a },
  );
  assert.equal(r.debugTrace.eligibilityGateStatus, "DISCLOSE_UNAVAILABLE");
  assert.match(a.captured.explanationInputs[0].qualificationConstraints.join(" "), /UNAVAILABLE/);
});

// ---------- M3.1B: Authoritative Search-State Continuity ----------

test("M3.1-S1: multi-district discovery keeps samples separate from explicit selections and preserves active districts across follow-up filters", async () => {
  const store = new SystemBSessionStore();

  // Turn 1: multi-district discovery (Salem & Madurai) with private mark
  const a1 = makeFakeAdapter({
    pass1Decision: {
      searchStatePatch: {
        districts: { op: "REPLACE", values: ["Salem", "Madurai"] },
        programmeCodes: { op: "REPLACE", values: ["CS"] },
      },
      toolCalls: [{ toolName: "get_historical_admissions", args: { districts: ["Salem", "Madurai"], branchCodes: ["CS"] } }],
    },
    draftReply: "Here is an overview of Computer Science options across Salem and Madurai. Exact records are shown in the table below.",
  });
  const r1 = await runSystemBTurn(
    { sessionId: "search-1", language: "en", question: "172 BC — show CSE options in Salem and Madurai." },
    { modelAdapter: a1, sessionStore: store },
  );
  assert.equal(r1.publicState.searchState.scope, "DISTRICT_DISCOVERY");
  assert.deepEqual(r1.publicState.searchState.activeDistricts, ["Salem", "Madurai"]);
  assert.deepEqual(r1.publicState.searchState.explicitlySelectedCollegeCodes, []);
  assert.ok(r1.publicState.searchState.lastDisplayedSampleCollegeCodes.length > 0);
  // Private mark/community never persisted!
  assert.doesNotMatch(JSON.stringify(r1.publicState), /172|\bBC\b/);

  // Turn 2: planner tries to narrow using sample collegeCodes and omits districts -> MUST preserve full Salem & Madurai districts!
  const sampleIds = r1.publicState.searchState.lastDisplayedSampleCollegeCodes.slice(0, 2);
  const a2 = makeFakeAdapter({
    pass1Decision: {
      followUpRequest: true,
      searchStatePatch: {
        years: { op: "REPLACE", values: [2025] },
        rounds: { op: "REPLACE", values: ["ROUND_2"] },
      },
      toolCalls: [{ toolName: "get_historical_admissions", args: { collegeCodes: sampleIds, branchCodes: ["CS"], years: [2025], rounds: ["ROUND_2"] } }],
    },
    draftReply: "Updated 2025 Round 2 observations across Salem and Madurai are shown in the table below.",
  });
  const r2 = await runSystemBTurn(
    { sessionId: "search-1", language: "en", question: "Show 2025 Round 2 records." },
    { modelAdapter: a2, sessionStore: store },
  );
  assert.deepEqual(r2.toolExecutions[0]?.args.districts, ["Salem", "Madurai"]);
  assert.deepEqual(r2.toolExecutions[0]?.args.collegeCodes, []); // sample IDs stripped!
  assert.deepEqual(r2.publicState.searchState.activeDistricts, ["Salem", "Madurai"]);
  assert.deepEqual(r2.publicState.searchState.years, [2025]);
  assert.deepEqual(r2.publicState.searchState.rounds, ["ROUND_2"]);

  // Turn 3: institution-type refinement GOVERNMENT + AIDED excludes SFC completely
  const a3 = makeFakeAdapter({
    pass1Decision: {
      followUpRequest: true,
      searchStatePatch: {
        institutionTypes: { op: "REPLACE", values: ["GOVERNMENT", "AIDED"] },
      },
      toolCalls: [{ toolName: "get_historical_admissions", args: { institutionTypes: ["GOVERNMENT", "AIDED"] } }],
    },
    draftReply: "Filtered strictly to Government and Government-Aided colleges in Salem and Madurai.",
  });
  const r3 = await runSystemBTurn(
    { sessionId: "search-1", language: "en", question: "Only show government and aided colleges." },
    { modelAdapter: a3, sessionStore: store },
  );
  assert.deepEqual(r3.publicState.searchState.institutionTypes, ["GOVERNMENT", "AIDED"]);
  assert.ok(r3.publicState.searchState.excludedCollegeCodes.length > 0);
  const sfcExcludedSample = r3.publicState.searchState.excludedCollegeCodes.find(
    (code) => COHORT_300_METADATA[code]?.type.toUpperCase() === "SFC",
  );
  assert.ok(sfcExcludedSample, "Expected at least one SFC college recorded in excludedCollegeCodes");

  // Turn 4: shortlist follow-up where draft tries to sneak an excluded SFC college -> validator blocks leak!
  const a4 = makeFakeAdapter({
    pass1Decision: {
      followUpRequest: true,
      toolCalls: [{ toolName: "get_college_facts", args: { collegeCodes: [sfcExcludedSample] } }],
    },
    draftReply: `Consider adding college (${sfcExcludedSample}) to your shortlist alongside verified options.`,
  });
  const r4 = await runSystemBTurn(
    { sessionId: "search-1", language: "en", question: "How should I prepare my shortlist from these options?" },
    { modelAdapter: a4, sessionStore: store },
  );
  // get_college_facts MUST NOT have executed on the excluded SFC code
  assert.equal(r4.toolExecutions.length, 0);
  // Validator catches excluded college leak in draft narrative
  assert.ok(r4.validationIssues.some((i) => i.startsWith(`EXCLUDED_COLLEGE_LEAK:${sfcExcludedSample}`)));
  assert.doesNotMatch(r4.reply, new RegExp(`(?<!\\d)${sfcExcludedSample}(?!\\d)`));

  // Turn 5: topic reset clears all filters and excluded list
  const a5 = makeFakeAdapter({
    pass1Decision: {
      topicTransition: "RESET_NEW_TOPIC",
      toolCalls: [{ toolName: "get_programme_guidance", args: { branchCodes: ["EE"] } }],
    },
    draftReply: "Starting fresh! Electrical and Electronics Engineering covers circuits, machines, and power systems.",
  });
  const r5 = await runSystemBTurn(
    { sessionId: "search-1", language: "en", question: "New topic: what do we study in EEE?" },
    { modelAdapter: a5, sessionStore: store },
  );
  assert.equal(r5.publicState.searchState.scope, "NONE");
  assert.deepEqual(r5.publicState.searchState.activeDistricts, []);
  assert.deepEqual(r5.publicState.searchState.institutionTypes, []);
  assert.deepEqual(r5.publicState.searchState.excludedCollegeCodes, []);
});

test("M3.1-S2: patch ops ADD, REMOVE, REPLACE, CLEAR and explicit college selection enforce exact state transitions", () => {
  let state = createEmptySearchState();
  state = applySearchStatePatch(state, { districts: { op: "ADD", values: ["Trichy", "Thanjavur"] }, programmeCodes: { op: "ADD", values: ["ME"] } }, false);
  assert.deepEqual(state.activeDistricts, ["Trichy", "Thanjavur"]);
  state = applySearchStatePatch(state, { districts: { op: "REMOVE", values: ["Thanjavur"] }, programmeCodes: { op: "ADD", values: ["CE"] } }, false);
  assert.deepEqual(state.activeDistricts, ["Trichy"]);
  assert.deepEqual(state.requestedProgrammeCodes, ["ME", "CE"]);
  state = applySearchStatePatch(state, { districts: { op: "CLEAR" }, explicitCollegeCodes: { op: "REPLACE", values: ["2005"] } }, false);
  assert.equal(state.scope, "EXPLICIT_COLLEGES");
  assert.deepEqual(state.explicitlySelectedCollegeCodes, ["2005"]);

  const enforced = enforceSearchStateOnToolArgs("get_historical_admissions", { branchCodes: ["ME"] }, state);
  assert.deepEqual(enforced.args.collegeCodes, ["2005"]);
  assert.deepEqual(enforced.args.districts, []);
});

// ---------- M3.1C: Non-Destructive Language Recovery & Presentation Cleanup ----------

test("M3.1-L1: valid Tamil with legitimate English technical terms passes without calling language repair", async () => {
  const a = makeFakeAdapter({
    pass1Decision: { toolCalls: [{ toolName: "get_programme_guidance", args: { branchCodes: ["EC", "EE"] } }] },
    draftReply: "வணக்கம்! CSE, ECE, EEE போன்ற துறைகளில் lab மற்றும் software/hardware பயிற்சிகள் கிடைக்கும். TNEA counselling மற்றும் choice filling விவரங்களை tneaonline.org-ல் சரிபார்க்கவும்.",
  });
  const r = await runSystemBTurn(
    { sessionId: "lang-ok", language: "ta", question: "ECE மற்றும் EEE பற்றி சொல்லுங்கள்." },
    { modelAdapter: a },
  );
  assert.equal(r.validationStatus, "PASS");
  assert.equal(a.captured.repairInputs.length, 0);
  assert.equal(r.telemetry.totalProviderAttempts, 2);
});

test("M3.1-L2: Bengali/Malayalam contamination triggers one targeted language_repair call, preserves prose, and tracks telemetry accurately", async () => {
  const contaminated = "வணக்கம்! இந்தத் துறையில் ஆய்வகப் பயிற்சிகளும் தொழிற்சாலை வாய்ப்புகளும் உள்ளன.\n\nஉங்கள் ஊருக்கு அருகில் உள்ள கல்லூரிகளை நோക്കിச் செல்ல இது உதவும் (நோককে சரிபார்க்கவும்).";
  const repaired = "வணக்கம்! இந்தத் துறையில் ஆய்வகப் பயிற்சிகளும் தொழிற்சாலை வாய்ப்புகளும் உள்ளன.\n\nஉங்கள் ஊருக்கு அருகில் உள்ள கல்லூரிகளை நோக்கிச் செல்ல இது உதவும் (சரிபார்க்கவும்).";
  const a = makeFakeAdapter({
    pass1Decision: { toolCalls: [{ toolName: "get_programme_guidance", args: { branchCodes: ["ME"] } }] },
    draftReply: contaminated,
    repairedReply: repaired,
  });
  const r = await runSystemBTurn(
    { sessionId: "lang-repair-ok", language: "ta", question: "Mechanical பற்றி சொல்லுங்க." },
    { modelAdapter: a },
  );
  assert.equal(r.validationStatus, "REPAIRED");
  assert.equal(r.debugTrace.languageRepairAttempted, true);
  assert.equal(r.debugTrace.languageRepairSucceeded, true);
  assert.equal(a.captured.repairInputs.length, 1);
  assert.equal(r.telemetry.totalProviderAttempts, 3); // planner + explanation + language_repair
  assert.equal(r.telemetry.providerCalls.filter((c) => c.stage === "language_repair").length, 1);
  assert.match(r.reply, /ஆய்வகப் பயிற்சிகளும்/);
});

test("M3.1-L3: fabricated fee introduced during language_repair is rejected and falls back cleanly with rich branch overview (no thin stub, no internal summary leak)", async () => {
  const contaminated = "பொதுவான கல்வி வழிகாட்டுதல்: இயந்திரப் பொறியியலில் வடிவமைப்பு, உற்பத்தி மற்றும் ஆய்வகப் பயிற்சிகள் முக்கியமானவை.\n\nஇதை நோക്കിச் செல்லுங்கள் (ককে).";
  const badRepair = "பொதுவான கல்வி வழிகாட்டுதல்: இயந்திரப் பொறியியலில் ஆண்டுக் கட்டணம் ₹85,000 மட்டுமே.";
  const a = makeFakeAdapter({
    pass1Decision: { toolCalls: [{ toolName: "get_programme_guidance", args: { branchCodes: ["ME", "IT", "AD"] } }] },
    draftReply: contaminated,
    repairedReply: badRepair,
  });
  const r = await runSystemBTurn(
    { sessionId: "lang-repair-reject", language: "ta", question: "ME, IT, AD பற்றி சொல்லுங்க." },
    { modelAdapter: a },
  );
  assert.equal(r.validationStatus, "RECOVERED");
  assert.equal(r.fallbackReason, "LANGUAGE_REPAIR_REJECTED");
  assert.equal(r.debugTrace.languageRepairAttempted, true);
  assert.equal(r.debugTrace.languageRepairSucceeded, false);
  assert.doesNotMatch(r.reply, /85,000/);
  assert.doesNotMatch(r.reply, /The student is asking|userIntentSummary|userGoalSummary/i);
  // Rich governed overview preserved even when careerDirections is null!
  assert.ok(r.reply.length > 500, `Expected rich recovery (>500 chars), got ${r.reply.length}`);
  assert.match(r.reply, /ME/);
  assert.match(r.reply, /IT/);
  assert.match(r.reply, /AD/);
});

test("M3.1-L4: recovery never leaks internal summaries and rejects drafts containing internal prompt markers", () => {
  const tr = executeSystemBTool(
    "get_programme_guidance",
    { branchCodes: ["ME"] },
    { rawQuestion: "ME", language: "ta", privateSignals: { cutoffMark: null, community: null, suppliedInCurrentTurn: false } },
  );
  const rec = buildTaskAlignedRecoveryReply("ta", [tr], "The user is asking about secret internal summary");
  assert.doesNotMatch(rec, /secret internal summary|The user is asking|userIntentSummary|userGoalSummary/i);

  const leakCheck = validateAndRepairDraft({
    draftReply: "SANITIZED_EVIDENCE shows The student is asking about ME.",
    language: "en",
    toolResults: [tr],
    privateSignals: { cutoffMark: null, community: null, suppliedInCurrentTurn: false },
    userIntentSummary: "",
  });
  assert.ok(leakCheck.issues.includes("INTERNAL_PROMPT_OR_SUMMARY_LEAK"));
});

test("M3.1-P1: strips literal Markdown **bold** markers, deduplicates historical_table subtitle, and keeps comparison URLs cleanly in sources", async () => {
  const a1 = makeFakeAdapter({
    pass1Decision: {
      toolCalls: [{ toolName: "get_historical_admissions", args: { districts: ["Coimbatore"], branchCodes: ["EC"], years: [2025], rounds: ["ROUND_1"] } }],
    },
    draftReply: "Here is **ECE** guidance:\n\n* **What you study:** Circuits and signals.",
  });
  const r1 = await runSystemBTurn(
    { sessionId: "pres-1", language: "en", question: "Show Coimbatore ECE 2025 R1." },
    { modelAdapter: a1 },
  );
  assert.doesNotMatch(r1.reply, /\*\*/);
  if (r1.presentation?.kind === "historical_table") {
    assert.notEqual(r1.presentation.summary, r1.presentation.subjectLabel);
  }

  const a2 = makeFakeAdapter({
    pass1Decision: {
      toolCalls: [{ toolName: "get_college_facts", args: { collegeCodes: ["2005", "2007"] } }],
    },
    draftReply: "**GCT** vs **CIT** verified facts are listed below.",
  });
  const r2 = await runSystemBTurn(
    { sessionId: "pres-2", language: "en", question: "Compare GCT and CIT facts." },
    { modelAdapter: a2 },
  );
  assert.doesNotMatch(r2.reply, /\*\*/);
  assert.equal(r2.presentation?.kind, "comparison_factors");
  if (r2.presentation?.kind === "comparison_factors") {
    assert.ok(r2.presentation.options.every((o) => !o.officialUrl), "Adjacent options[].officialUrl omitted to prevent mashed links");
    assert.doesNotMatch(r2.presentation.narrative ?? "", /\*\*/);
  }
});
