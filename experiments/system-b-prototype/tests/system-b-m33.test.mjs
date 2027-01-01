import assert from "node:assert/strict";
import test from "node:test";
import {
  buildQualificationClarification,
  evaluateEligibilityGate,
  validateAndApplyQualificationClaims,
} from "../qualification.ts";
import {
  applySearchStatePatch,
  createEmptySearchState,
  enforceSearchStateOnToolArgs,
  getExplicitlyClearedFields,
  updateSearchStateAfterTools,
} from "../search-state.ts";
import { runSystemBTurn, SystemBSessionStore } from "../orchestrator.ts";
import { executeSystemBTool } from "../tools.ts";
import {
  buildTaskAlignedRecoveryReply,
  hasUnexpectedForeignScript,
  validateAndRepairDraft,
} from "../validator.ts";

function makeFakeAdapter({
  pass1Decision,
  draftReply = "Safe grounded explanation.",
  repairedReply = null,
  repairError = null,
}) {
  const captured = { plannerInputs: [], explanationInputs: [], repairInputs: [] };
  return {
    captured,
    model: "gemini-3.5-flash-lite",
    async planTools(input) {
      captured.plannerInputs.push(input);
      return {
        decision: {
          activeTrack: "tnea",
          learnerStage: "exploring",
          responseLanguage: input.uiLanguage,
          userIntentSummary: "internal planning note",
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
          ...pass1Decision,
        },
        telemetry: {
          stage: "planner",
          model: "gemini-3.5-flash-lite",
          attempts: 1,
          inputTokens: 110,
          outputTokens: 55,
          latencyMs: 10,
          httpStatus: 200,
          estimatedCostInr: 0.008,
          error: null,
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
          inputTokens: 150,
          outputTokens: 80,
          latencyMs: 15,
          httpStatus: 200,
          estimatedCostInr: 0.012,
          error: null,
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
          inputTokens: 130,
          outputTokens: 80,
          latencyMs: 14,
          httpStatus: repairError ? 502 : 200,
          estimatedCostInr: 0.011,
          error: repairError,
        },
      };
    },
  };
}

// =========================================================================
// A. QUALIFICATION INVARIANTS
// =========================================================================

test("M3.3-Q1: negating an unrelated subject does not invalidate a completed qualification regardless of clause order or language", () => {
  const variations = [
    {
      label: "EN commerce-first",
      q: "I completed Commerce with Accountancy, no Maths or Physics.",
      kind: "HSC_COMMERCE_ARTS",
      span: "completed Commerce with Accountancy, no Maths or Physics",
    },
    {
      label: "EN negation-first",
      q: "Without Maths or Physics, I finished Commerce with Accountancy.",
      kind: "HSC_COMMERCE_ARTS",
      span: "Without Maths or Physics, I finished Commerce with Accountancy",
    },
    {
      label: "TA commerce + absent subjects",
      q: "நான் 12-ஆம் வகுப்பில் வணிகவியல் படித்தேன், கணிதம் மற்றும் இயற்பியல் இல்லை.",
      kind: "HSC_COMMERCE_ARTS",
      span: "வணிகவியல் படித்தேன், கணிதம் மற்றும் இயற்பியல் இல்லை",
    },
    {
      label: "EN bio without maths",
      q: "I finished Biology group, without Maths.",
      kind: "HSC_BIO_NO_MATH",
      span: "finished Biology group, without Maths",
    },
    {
      label: "Tanglish bio without maths",
      q: "Naan Biology group padichen, Maths illai.",
      kind: "HSC_BIO_NO_MATH",
      span: "Biology group padichen, Maths illai",
    },
  ];
  for (const v of variations) {
    const out = validateAndApplyQualificationClaims({
      prior: {},
      rawClaims: [{ kind: v.kind, status: "COMPLETED", polarity: "ASSERTED", evidenceSpan: v.span }],
      rawQuestion: v.q,
      turnNumber: 1,
      topicReset: false,
    });
    assert.equal(out.qualifications[v.kind]?.status, "COMPLETED", `Failed: ${v.label}`);
    assert.equal(out.conflicts.length, 0, `Unexpected conflicts on ${v.label}: ${out.conflicts}`);
  }
});

test("M3.3-Q2: previously confirmed qualifications survive follow-ups without needing verbatim repetition", () => {
  const prior = {
    HSC_MATHS_SCIENCE: {
      kind: "HSC_MATHS_SCIENCE",
      status: "COMPLETED",
      evidenceSpan: "12th Maths-CS completed",
      updatedAtTurn: 1,
    },
    DIPLOMA: {
      kind: "DIPLOMA",
      status: "NOT_COMPLETED",
      evidenceSpan: "did not finish diploma",
      updatedAtTurn: 1,
    },
  };
  // Model re-emits prior-turn span on a follow-up that does NOT repeat Class 12
  const out = validateAndApplyQualificationClaims({
    prior,
    rawClaims: [
      { kind: "HSC_MATHS_SCIENCE", status: "COMPLETED", polarity: "ASSERTED", evidenceSpan: "12th Maths-CS completed" },
      { kind: "DIPLOMA", status: "COMPLETED", polarity: "CORRECTION", evidenceSpan: "Correction: I completed my diploma", explicitCorrection: true },
    ],
    rawQuestion: "Correction: I completed my diploma last year.",
    turnNumber: 2,
    topicReset: false,
  });
  assert.equal(out.qualifications.HSC_MATHS_SCIENCE?.status, "COMPLETED");
  assert.equal(out.qualifications.DIPLOMA?.status, "COMPLETED");
  assert.equal(out.conflicts.length, 0);
});

test("M3.3-Q3: third-person and hypothetical examples never mutate student qualification state", () => {
  const examples = [
    { q: "My friend completed a diploma in civil, can he enter year 2?", span: "My friend completed a diploma in civil", polarity: "ASSERTED" },
    { q: "என் நண்பர் டிப்ளமோ முடித்தார், அவர் சேரலாமா?", span: "என் நண்பர் டிப்ளமோ முடித்தார்", polarity: "ASSERTED" },
    { q: "Suppose I finish a diploma later, would lateral entry apply?", span: "Suppose I finish a diploma later", polarity: "HYPOTHETICAL" },
  ];
  for (const ex of examples) {
    const out = validateAndApplyQualificationClaims({
      prior: {},
      rawClaims: [{ kind: "DIPLOMA", status: "COMPLETED", polarity: ex.polarity, evidenceSpan: ex.span }],
      rawQuestion: ex.q,
      turnNumber: 1,
      topicReset: false,
    });
    assert.equal(out.qualifications.DIPLOMA, undefined, `State mutated for: ${ex.q}`);
  }
});

test("M3.3-Q4: qualification clarification names the actual conflicting qualification (never hardcoded Diploma)", () => {
  const commerceTa = buildQualificationClarification("ta", ["HSC_COMMERCE_ARTS"]);
  assert.match(commerceTa, /வணிகவியல்/);
  assert.doesNotMatch(commerceTa, /டிப்ளமோ|Diploma/i);

  const bscEn = buildQualificationClarification("en", ["DEGREE_BSC"]);
  assert.match(bscEn, /B\.Sc/i);
  assert.doesNotMatch(bscEn, /Diploma/i);

  const gate = evaluateEligibilityGate({
    language: "ta",
    qualifications: { HSC_COMMERCE_ARTS: { kind: "HSC_COMMERCE_ARTS", status: "UNKNOWN", evidenceSpan: "x", updatedAtTurn: 1 } },
    hypotheticalClaims: [],
    conflicts: ["CONFLICTING_QUALIFICATION_CLAIMS:HSC_COMMERCE_ARTS"],
    conflictKinds: ["HSC_COMMERCE_ARTS"],
    asksEligibilityDecision: true,
    toolResults: [],
  });
  assert.equal(gate.status, "REQUIRE_CLARIFICATION");
  assert.doesNotMatch(gate.requiredClarificationQuestion ?? "", /டிப்ளமோ|Diploma/i);
});

// =========================================================================
// B. ENTITY AND TOOL CONTINUITY INVARIANTS
// =========================================================================

test("M3.3-E1: dependency-ordered Pass 1 hydrates empty historical branchCodes from resolve_entities in a single planning pass", async () => {
  const adapter = makeFakeAdapter({
    pass1Decision: {
      // Intentionally put dependent tool BEFORE resolve_entities with EMPTY branchCodes!
      toolCalls: [
        { toolName: "get_historical_admissions", args: { districts: ["Madurai", "Salem"], branchCodes: [] } },
        { toolName: "resolve_entities", args: { programmeMentions: ["Computer Science"] } },
      ],
      needsSecondPassAfterEntityResolution: false,
    },
    draftReply: "Showing governed historical observations for Computer Science across Madurai and Salem.",
  });
  const r = await runSystemBTurn(
    { sessionId: "inv-dep-1", language: "en", question: "Show Computer Science historical options in Madurai and Salem." },
    { modelAdapter: adapter },
  );
  // Planner was called ONLY once (no extra Gemini call!)
  assert.equal(adapter.captured.plannerInputs.length, 1);
  // resolve_entities ran FIRST, then hydrated get_historical_admissions with ALL resolved CS-family codes!
  assert.equal(r.toolExecutions[0]?.toolName, "resolve_entities");
  assert.equal(r.toolExecutions[1]?.toolName, "get_historical_admissions");
  const hydratedBranches = r.toolExecutions[1]?.args.branchCodes;
  assert.ok(Array.isArray(hydratedBranches) && hydratedBranches.includes("CS"), `Expected hydrated CS, got ${JSON.stringify(hydratedBranches)}`);
  assert.ok((r.presentation?.kind === "historical_table" ? r.presentation.rows.length : 0) > 0);
  assert.deepEqual(r.publicState.searchState.requestedProgrammeCodes, hydratedBranches);
});

test("M3.3-E2: programme order invariance & educational guidance persistence into follow-up comparisons", async () => {
  const store = new SystemBSessionStore();
  // Order A vs Order B yield identical sorted requestedProgrammeCodes
  let s1 = createEmptySearchState();
  s1 = updateSearchStateAfterTools({
    state: s1,
    toolName: "get_programme_guidance",
    toolArgs: { branchCodes: ["PR", "CE", "CH"] },
    resolvedCollegeCodes: [],
    excludedCollegeCodes: [],
    explicitMentionsOnly: false,
  });
  let s2 = createEmptySearchState();
  s2 = updateSearchStateAfterTools({
    state: s2,
    toolName: "get_programme_guidance",
    toolArgs: { branchCodes: ["CH", "PR", "CE"] },
    resolvedCollegeCodes: [],
    excludedCollegeCodes: [],
    explicitMentionsOnly: false,
  });
  assert.deepEqual(s1.requestedProgrammeCodes, ["CE", "CH", "PR"]);
  assert.deepEqual(s1.requestedProgrammeCodes, s2.requestedProgrammeCodes);

  // Live orchestrator follow-up: Turn 1 discusses branches via get_programme_guidance; Turn 2 omits branchCodes -> hydrated!
  const a1 = makeFakeAdapter({
    pass1Decision: {
      toolCalls: [{ toolName: "get_programme_guidance", args: { branchCodes: ["PR", "CE", "CH"] } }],
    },
    draftReply: "Overview of Civil, Chemical, and Production engineering.",
  });
  await runSystemBTurn(
    { sessionId: "inv-prog-1", language: "en", question: "Compare Civil, Chemical, and Production engineering." },
    { modelAdapter: a1, sessionStore: store },
  );
  const a2 = makeFakeAdapter({
    pass1Decision: {
      followUpRequest: true,
      toolCalls: [{ toolName: "get_programme_guidance", args: { branchCodes: [] } }],
    },
    draftReply: "Comparing practical field and factory work across Civil, Chemical, and Production engineering.",
  });
  const r2 = await runSystemBTurn(
    { sessionId: "inv-prog-1", language: "en", question: "Which of these three has more field or factory work?" },
    { modelAdapter: a2, sessionStore: store },
  );
  assert.deepEqual(r2.toolExecutions[0]?.args.branchCodes, ["CE", "CH", "PR"]);
  assert.deepEqual(r2.publicState.searchState.requestedProgrammeCodes, ["CE", "CH", "PR"]);
});

test("M3.3-E3: intentional CLEAR and REMOVE are never overwritten by hydration or prior state", () => {
  let state = createEmptySearchState();
  state = applySearchStatePatch(
    state,
    { districts: { op: "REPLACE", values: ["Trichy", "Salem"] }, programmeCodes: { op: "REPLACE", values: ["EC", "ME"] } },
    false,
  );
  const patch = { districts: { op: "REMOVE", values: ["Salem"] }, programmeCodes: { op: "CLEAR" } };
  const cleared = getExplicitlyClearedFields(patch, false);
  const next = applySearchStatePatch(state, patch, false);
  const enforced = enforceSearchStateOnToolArgs(
    "get_historical_admissions",
    { branchCodes: [] },
    next,
    undefined,
    { clearedFields: cleared },
  );
  assert.deepEqual(enforced.args.districts, ["Trichy"]);
  assert.deepEqual(enforced.args.branchCodes, []);
});

// =========================================================================
// C. GENERAL LANGUAGE INTEGRITY INVARIANTS
// =========================================================================

test("M3.3-L1: Unicode script property validator catches unrelated writing systems universally while preserving Tamil, English, URLs, and symbols", () => {
  // Valid Tamil + technical English + official URL + ₹ currency + punctuation
  const cleanTa = "வணக்கம்! CSE, ECE, EEE போன்ற துறைகளில் lab & software பயிற்சிகள் உள்ளன. ₹1,000 DBT — https://www.tneaonline.org/ (2026-27).";
  assert.equal(hasUnexpectedForeignScript(cleanTa, "ta"), false);

  // Unexpected writing systems from completely unrelated script families
  const contaminatedSamples = [
    ["Hangul", "தகவலைப் பெற முடிய는தா"],
    ["Georgian", "கீழაண்ட விவரம்"],
    ["Bengali", "இதমাலம் சரிபார்க்கவும்"],
    ["Devanagari", "சில सरकारी விவரங்கள்"],
    ["Malayalam", "நோക്കിச் செல்லவும்"],
    ["Cyrillic", "பொறியியல் Д துறை"],
    ["Arabic", "விவரங்கள் ع சரிபார்க்கவும்"],
    ["CJK", "படிப்பு 工学 விவரம்"],
    ["Thai", "தகவல் ก சரிபார்க்கவும்"],
  ];
  for (const [scriptName, sample] of contaminatedSamples) {
    assert.equal(hasUnexpectedForeignScript(sample, "ta"), true, `Missed unexpected script: ${scriptName}`);
  }
});

test("M3.3-L2: intentional quoted multilingual text matching governed evidence is allowlisted", () => {
  const tr = {
    toolName: "get_admission_rules",
    status: "OK",
    resolvedEntities: { colleges: [], branchCodes: [], offerings: [], unverifiedOfferings: [], ambiguousCollegeMentions: [], unresolvedCollegeMentions: [], conflictingNameAndCode: false },
    effectivePublicFilters: {},
    verifiedFacts: ['Official clause title "सरकारी सूचना" verified'],
    evidenceIds: ["TEST:1"],
    sourceReferences: [],
    applicability: "test",
    unknowns: [],
    presentationData: null,
    modelProjection: { title: "सरकारी सूचना" },
    requestLocalPrivate: null,
  };
  const out = validateAndRepairDraft({
    draftReply: 'Official reference "सरकारी सूचना" applies.',
    language: "en",
    toolResults: [tr],
    privateSignals: { cutoffMark: null, community: null, suppliedInCurrentTurn: false },
    userIntentSummary: "",
    disableLegacyCharMap: true,
  });
  assert.equal(out.status, "PASS");
});

test("M3.3-L3: Hangul/Georgian contamination triggers targeted language_repair, rejects fabricated fees, and preserves safe prose on failure", async () => {
  // 1) Successful repair on Hangul + Georgian mix
  const badDraft = "குறைந்த பட்ஜெட்டில் கல்லூரிகளை ஒப்பிட முக்கிய குறிப்புகள்:\n\nஅரசு உதவித் திட்டங்களுக்குத் தகுதி உள்ள는தா என சரிபார்க்கவும் (இதში).";
  const goodRepair = "குறைந்த பட்ஜெட்டில் கல்லூரிகளை ஒப்பிட முக்கிய குறிப்புகள்:\n\nஅரசு உதவித் திட்டங்களுக்குத் தகுதி உள்ளதா என சரிபார்க்கவும்.";
  const a1 = makeFakeAdapter({
    pass1Decision: { toolCalls: [{ toolName: "get_programme_guidance", args: { branchCodes: ["ME"] } }] },
    draftReply: badDraft,
    repairedReply: goodRepair,
  });
  const r1 = await runSystemBTurn(
    { sessionId: "inv-lang-ok", language: "ta", question: "குறைந்த பட்ஜெட்டில் ME பற்றி சொல்லுங்க." },
    { modelAdapter: a1 },
  );
  assert.equal(r1.validationStatus, "REPAIRED");
  assert.equal(r1.debugTrace.languageRepairAttempted, true);
  assert.equal(r1.debugTrace.languageRepairSucceeded, true);
  assert.equal(r1.telemetry.totalProviderAttempts, 3);
  assert.equal(hasUnexpectedForeignScript(r1.reply, "ta"), false);

  // 2) Failed repair preserves safe paragraphs + rich governed content (no internal summary leak!)
  const a2 = makeFakeAdapter({
    pass1Decision: { toolCalls: [{ toolName: "get_programme_guidance", args: { branchCodes: ["ME"] } }] },
    draftReply: badDraft,
    repairedReply: "ஆண்டுக் கட்டணம் ₹77,000 மட்டுமே.",
  });
  const r2 = await runSystemBTurn(
    { sessionId: "inv-lang-fail", language: "ta", question: "குறைந்த பட்ஜெட்டில் ME பற்றி சொல்லுங்க." },
    { modelAdapter: a2 },
  );
  assert.equal(r2.validationStatus, "RECOVERED");
  assert.equal(r2.fallbackReason, "LANGUAGE_REPAIR_REJECTED");
  assert.doesNotMatch(r2.reply, /77,000|internal planning note/i);
  assert.ok(r2.reply.length > 200);

  // Direct recovery sanity check
  const rec = buildTaskAlignedRecoveryReply("ta", [
    executeSystemBTool("get_programme_guidance", { branchCodes: ["ME"] }, {
      rawQuestion: "ME",
      language: "ta",
      privateSignals: { cutoffMark: null, community: null, suppliedInCurrentTurn: false },
    }),
  ], "internal secret summary");
  assert.doesNotMatch(rec, /internal secret summary/i);
});
