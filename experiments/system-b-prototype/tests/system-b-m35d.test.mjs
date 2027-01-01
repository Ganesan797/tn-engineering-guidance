import assert from "node:assert/strict";
import test from "node:test";
import { runSystemBTurn, SystemBSessionStore } from "../orchestrator.ts";
import { executeSystemBTool } from "../tools.ts";
import {
  checkHardInvariants,
  normalizeMonetaryToInr,
  parseMonetaryClaims,
  validateAndRepairDraft,
} from "../validator.ts";

const NO_PRIV = { cutoffMark: null, community: null, suppliedInCurrentTurn: false };

function makeTelemetry(stage) {
  return {
    stage,
    model: "fake-offline-model",
    attempts: 1,
    inputTokens: 100,
    outputTokens: 60,
    latencyMs: 10,
    httpStatus: 200,
    estimatedCostInr: 0,
    error: null,
  };
}

function makeFakeAdapter({ planSequence = [], draftReply = "Clean educational guidance for your request." }) {
  let planIdx = 0;
  let planCalls = 0;
  return {
    getPlanCallCount: () => planCalls,
    async planTools() {
      planCalls += 1;
      const spec = planSequence[Math.min(planIdx++, Math.max(0, planSequence.length - 1))] ?? {};
      return {
        decision: {
          activeTrack: spec.activeTrack ?? "tnea",
          learnerStage: spec.learnerStage ?? "exploring",
          responseLanguage: spec.responseLanguage ?? "en",
          userIntentSummary: spec.userIntentSummary ?? "synthetic test",
          toolCalls: spec.toolCalls ?? [],
          needsClarification: Boolean(spec.needsClarification),
          clarificationQuestion: spec.clarificationQuestion ?? null,
          topicTransition: spec.topicTransition ?? "CONTINUE",
          academicStreamDetected: spec.academicStreamDetected ?? null,
          qualificationClaims: spec.qualificationClaims ?? [],
          asksEligibilityDecision: Boolean(spec.asksEligibilityDecision),
          searchStatePatch: spec.searchStatePatch ?? null,
          followUpRequest: Boolean(spec.followUpRequest),
          needsSecondPassAfterEntityResolution: false,
        },
        telemetry: makeTelemetry("planner"),
      };
    },
    async generateExplanation() {
      return {
        draftReply: typeof draftReply === "function" ? draftReply() : draftReply,
        telemetry: makeTelemetry("explanation"),
      };
    },
  };
}

function makeSyntheticSchemeTool(language = "en") {
  return executeSystemBTool(
    "get_financial_support",
    { collegeCodes: ["4974"], schemeIds: ["K06", "K08", "K09", "K10"] },
    { rawQuestion: "scholarships", language, privateSignals: NO_PRIV },
  );
}

function makeSyntheticCollegeFactsTool(colleges) {
  return {
    toolName: "get_college_facts",
    status: "PARTIAL",
    resolvedEntities: {
      colleges: colleges.map((c) => ({
        collegeCode: c.collegeCode,
        collegeName: c.collegeName,
        district: c.district ?? "TestDistrict",
        institutionType: c.institutionType ?? "GOVERNMENT",
        held: false,
      })),
      branchCodes: [],
      offerings: [],
      unverifiedOfferings: [],
      ambiguousCollegeMentions: [],
      unresolvedCollegeMentions: [],
      conflictingNameAndCode: false,
    },
    effectivePublicFilters: { collegeCodes: colleges.map((c) => c.collegeCode) },
    verifiedFacts: [],
    evidenceIds: [],
    sourceReferences: [],
    applicability: "Synthetic test facts.",
    unknowns: [],
    presentationData: null,
    modelProjection: { colleges },
    requestLocalPrivate: null,
  };
}

// =========================================================================
// P0: FINANCIAL NORMALIZATION, SEMANTIC BINDING & COLLEGE IDENTITY
// =========================================================================

test("M3.5D-F1: equivalent monetary formats normalize identically while malformed groupings fail", () => {
  const equivalent250k = [
    "₹2,50,000",
    "Rs. 2,50,000",
    "INR 250000",
    "₹250,000",
    "₹2.5 lakh",
    "₹2.5L",
    "ரூ. 2.5 லட்சம்",
    "ரூபாய் 2,50,000",
    "₹2.5 இலட்சம்",
    "2.5 lakhs per annum",
  ];
  for (const repr of equivalent250k) {
    assert.equal(normalizeMonetaryToInr(repr), 250_000, `Expected ${repr} -> 250000`);
  }
  assert.equal(normalizeMonetaryToInr("₹3.0L/yr"), 300_000);
  assert.equal(normalizeMonetaryToInr("3.4 LPA"), 340_000);
  assert.equal(normalizeMonetaryToInr("ரூ. 50 ஆயிரம்"), 50_000);
  assert.equal(normalizeMonetaryToInr("₹1.5 crore"), 15_000_000);

  // Malformed or ambiguous groupings must be rejected rather than guessed
  for (const bad of ["₹2,50,00", "Rs. 1,2,3", "₹2.5.3 lakh"]) {
    const parsed = parseMonetaryClaims(bad);
    assert.equal(parsed.length, 1, `Expected 1 claim for ${bad}`);
    assert.equal(parsed[0].malformed, true, `Expected malformed=true for ${bad}`);
    assert.equal(parsed[0].amountInr, null);
  }
});

test("M3.5D-F2: tenfold/hundredfold income errors rejected even with 'Rs. ' spacing; valid formats pass", () => {
  const schemeTool = makeSyntheticSchemeTool("en");

  // Exact equivalent valid representations PASS
  for (const good of [
    "For SC/SCA/ST PMSS, parental income limit is Rs. 2,50,000.",
    "For SC/SCA/ST PMSS, parental income limit is INR 250000.",
    "For SC/SCA/ST PMSS, parental income limit is ₹2.5 lakh.",
    "For SC/SCA/ST PMSS, parental income limit is ₹2.5L.",
    "For AICTE TFW, parental income limit is ₹8.0 lakhs.",
  ]) {
    const issues = checkHardInvariants(good, "en", [schemeTool], NO_PRIV);
    assert.deepEqual(issues, [], `Expected PASS for: ${good}`);
  }

  // Tamil equivalent passes
  const taGood = checkHardInvariants(
    "PMSS உதவித்தொகைக்கு குடும்ப ஆண்டு வருமான வரம்பு ரூ. 2.5 லட்சம் ஆகும். தமிழ்ப் புதல்வன் மாதம் ₹1,000.",
    "ta",
    [schemeTool],
    NO_PRIV,
  );
  assert.deepEqual(taGood, []);

  // Tenfold & hundredfold errors MUST FAIL (including "Rs. " abbreviation boundary!)
  for (const bad of [
    "PMSS applies if parental income is below Rs. 2,500,000.",
    "PMSS applies if parental income is below ₹25,00,000.",
    "PMSS applies if parental income is below INR 25000000.",
    "PMSS applies if parental income is below ₹25 lakh.",
    "AICTE TFW applies if parental income is below Rs. 80,00,000.",
  ]) {
    const issues = checkHardInvariants(bad, "en", [schemeTool], NO_PRIV);
    assert.ok(issues.some((i) => i.startsWith("UNGROUNDED_INCOME_LIMIT:")), `Expected rejection for: ${bad}, got ${issues}`);
  }
});

test("M3.5D-F3: cross-role and cross-scheme monetary misuse fails (income≠fee, fee≠salary, PMSS≠TFW)", () => {
  const schemeTool = makeSyntheticSchemeTool("en");
  const factTool = makeSyntheticCollegeFactsTool([
    { collegeCode: "4101", collegeName: "Alpha Institute, North", verifiedFee: "Annual tuition ₹85,000", placementSnapshot: "Median ₹4.2L/yr, 72% placed" },
  ]);

  // PMSS income limit (₹2.5L) CANNOT authorize tuition fee
  const incAsFee = checkHardInvariants("Annual tuition fee is ₹2,50,000.", "en", [schemeTool, factTool], NO_PRIV);
  assert.ok(incAsFee.some((i) => i.startsWith("UNGROUNDED_FEE_OR_RUPEE_AMOUNT:")));

  // Tuition fee (₹85,000) CANNOT authorize placement salary
  const feeAsSal = checkHardInvariants("Median placement salary package is ₹85,000 per year.", "en", [factTool], NO_PRIV);
  assert.ok(feeAsSal.some((i) => i.startsWith("UNGROUNDED_PLACEMENT_STAT:")));

  // Placement median (₹4.2L) CANNOT authorize tuition fee
  const salAsFee = checkHardInvariants("College 4101 tuition fee is ₹4.2 lakh.", "en", [factTool], NO_PRIV);
  assert.ok(salAsFee.some((i) => i.startsWith("UNGROUNDED_FEE_OR_RUPEE_AMOUNT:")));

  // TFW cap (₹8L) CANNOT be attributed to PMSS and vice versa
  const wrongScheme = checkHardInvariants("PMSS parental income limit is ₹8.0 lakhs.", "en", [schemeTool], NO_PRIV);
  assert.ok(wrongScheme.some((i) => i.startsWith("WRONG_SCHEME_AMOUNT_ATTRIBUTION:PMSS:")));
});

test("M3.5D-F4: verified decimal-lakh placement medians survive; wrong-college attribution and code≠year fail", () => {
  const factTool = makeSyntheticCollegeFactsTool([
    { collegeCode: "4101", collegeName: "Alpha Institute, Kaveri", verifiedFee: "Tuition ₹75,000", placementSnapshot: "NIRF median ₹3.4L/yr, 68% placed" },
    { collegeCode: "4202", collegeName: "Beta College, Vaigai", verifiedFee: null, placementSnapshot: "NIRF median ₹5.0L/yr, 82% placed" },
  ]);

  // Verified decimal lakh medians PASS (including equivalent formats)
  for (const ok of [
    "Alpha Institute (4101) reported a verified NIRF median of ₹3.4L/yr (non-guaranteed).",
    "Alpha Institute (4101) reported a verified NIRF median of Rs. 3.4 Lakhs per year.",
    "Beta College (4202) reported a verified NIRF median of INR 500000 per annum.",
  ]) {
    assert.deepEqual(checkHardInvariants(ok, "en", [factTool], NO_PRIV), [], `Expected PASS for: ${ok}`);
  }

  // Wrong-college fee & placement attribution FAIL
  assert.ok(
    checkHardInvariants("Beta College (4202) tuition fee is ₹75,000.", "en", [factTool], NO_PRIV)
      .some((i) => i.startsWith("WRONG_COLLEGE_FEE_ATTRIBUTION:4202:")),
  );
  assert.ok(
    checkHardInvariants("Alpha Institute (4101) median salary is ₹5.0L/yr.", "en", [factTool], NO_PRIV)
      .some((i) => i.startsWith("WRONG_COLLEGE_PLACEMENT_ATTRIBUTION:4101:")),
  );

  // College code as establishment year FAILS
  assert.ok(
    checkHardInvariants("Alpha Institute was established in 4101.", "en", [factTool], NO_PRIV)
      .includes("UNGROUNDED_ESTABLISHMENT_YEAR:4101"),
  );
});

test("M3.5D-F5: unsupported college identifiers & name/code mismatches rejected; ordinary numbering preserved", () => {
  const factTool = makeSyntheticCollegeFactsTool([
    { collegeCode: "4101", collegeName: "Kaveri College of Engineering", placementSnapshot: "Median ₹3.0L/yr" },
    { collegeCode: "4202", collegeName: "Vaigai Institute of Technology", placementSnapshot: null },
  ]);

  // Unverified 4-digit code in prose (not just parentheses!) MUST FAIL
  for (const bad of [
    "Kaveri College (College Code 4999) offers Mechanical.",
    "கல்லூரி குறியீடு 4999 பற்றிய விவரம்.",
    "Check code: 4888 for details.",
  ]) {
    assert.ok(
      checkHardInvariants(bad, "en", [factTool], NO_PRIV).some((i) => i.startsWith("UNRESOLVED_COLLEGE_CODE:")),
      `Expected unresolved code error for: ${bad}`,
    );
  }

  // Wrong college name paired with another resolved college's code MUST FAIL
  assert.ok(
    checkHardInvariants("Vaigai Institute (4101) is verified.", "en", [factTool], NO_PRIV)
      .includes("WRONG_COLLEGE_CODE_NAME_MISMATCH:4101:4202"),
  );

  // Ordinary list numbering, Act numbers, G.O. references, and 2026 cycle remain completely untouched
  const ordinaryText = [
    "1. Check TNEA 2026 official brochure (G.O. Ms. No. 221, Act No. 14 of 2021, Section 7.1).",
    "2. Kaveri College (4101) reported a verified median of ₹3.0L/yr in the snapshot above.",
    "3. Compare commute and hostel options before ordering your choices.",
  ].join("\n");
  assert.deepEqual(checkHardInvariants(ordinaryText, "en", [factTool], NO_PRIV), []);
});

test("M3.5D-F6: mixed safe + unsafe reply removes ONLY offending sentence, keeps verified median & prose, and revalidates", () => {
  const factTool = makeSyntheticCollegeFactsTool([
    { collegeCode: "4101", collegeName: "Kaveri College", placementSnapshot: "NIRF median ₹3.0L/yr" },
  ]);
  const schemeTool = makeSyntheticSchemeTool("en");
  const draft = [
    "Kaveri College (4101) reported a verified NIRF median of ₹3.0L/yr (never a salary guarantee).",
    "For SC/SCA/ST PMSS, parental income must be below Rs. 2,500,000.",
    "Always verify current-cycle brochures, fee circulars, and dates directly on tneaonline.org before deciding.",
  ].join(" ");
  const out = validateAndRepairDraft({
    draftReply: draft,
    language: "en",
    toolResults: [factTool, schemeTool],
    privateSignals: NO_PRIV,
    userIntentSummary: "mixed test",
  });
  assert.equal(out.status, "REPAIRED");
  assert.match(out.reply, /₹3\.0L\/yr/, "Verified median sentence must survive surgical repair");
  assert.match(out.reply, /tneaonline\.org/, "Safe advisory sentence must survive");
  assert.doesNotMatch(out.reply, /2,500,000/, "10x wrong PMSS amount must be removed");
});

// =========================================================================
// P1: RELIABLE SEARCH REFINEMENT EXECUTION
// =========================================================================

test("M3.5D-S1: active search refinement with omitted tool call auto-executes locally with zero extra planner call", async () => {
  const store = new SystemBSessionStore();
  const adapter = makeFakeAdapter({
    planSequence: [
      {
        searchStatePatch: {
          districts: { op: "REPLACE", values: ["Thoothukudi", "Kanniyakumari"] },
          programmeCodes: { op: "REPLACE", values: ["CS"] },
        },
        toolCalls: [
          {
            toolName: "get_historical_admissions",
            args: { districts: ["Thoothukudi", "Kanniyakumari"], branchCodes: ["CS"] },
          },
        ],
      },
      // Turn 2: planner emits searchStatePatch ONLY (toolCalls: [])!
      {
        searchStatePatch: {
          institutionTypes: { op: "REPLACE", explicitUserFilter: true, values: ["GOVERNMENT", "CONSTITUENT", "AIDED"] },
        },
        toolCalls: [],
      },
      // Turn 3: change programme CS -> ME and add year 2025, AGAIN with toolCalls: [] + private marks!
      {
        searchStatePatch: {
          programmeCodes: { op: "REPLACE", values: ["ME"] },
          years: { op: "REPLACE", values: [2025] },
        },
        toolCalls: [],
      },
    ],
  });

  const t1 = await runSystemBTurn(
    { sessionId: "m35d-s1", language: "en", question: "174 BC. Show CS options in Thoothukudi and Kanniyakumari." },
    { modelAdapter: adapter, sessionStore: store },
  );
  assert.equal(t1.presentation?.kind, "historical_table");
  assert.equal(t1.publicState.searchState.hasActiveHistoricalSearch, true);

  const t2 = await runSystemBTurn(
    { sessionId: "m35d-s1", language: "en", question: "Filter strictly to Government, Constituent, and Aided only." },
    { modelAdapter: adapter, sessionStore: store },
  );
  assert.equal(t2.toolExecutions.filter((e) => e.toolName === "get_historical_admissions").length, 1);
  assert.equal(t2.presentation?.kind, "historical_table");
  assert.ok((t2.presentation?.rows?.length ?? 0) > 0, "Expected non-empty filtered historical rows");
  assert.ok(t2.debugTrace.excludedCollegeCodes.length > 0, "Expected SFC colleges excluded");
  assert.equal(adapter.getPlanCallCount(), 2, "Must NOT issue an extra planner call!");

  const t3 = await runSystemBTurn(
    { sessionId: "m35d-s1", language: "en", question: "176 MBC. Switch to 2025 ME records." },
    { modelAdapter: adapter, sessionStore: store },
  );
  assert.equal(t3.toolExecutions.filter((e) => e.toolName === "get_historical_admissions").length, 1);
  assert.deepEqual(t3.toolExecutions[0]?.args.branchCodes, ["ME"]);
  assert.deepEqual(t3.toolExecutions[0]?.args.years, [2025]);
  assert.match(t3.reply, /Private comparison note/, "Current-turn private marks must still run locally");
  assert.doesNotMatch(JSON.stringify(t3.publicState), /176|MBC/);
});

test("M3.5D-S2: existing valid tool call is never duplicated", async () => {
  const store = new SystemBSessionStore();
  const adapter = makeFakeAdapter({
    planSequence: [
      {
        searchStatePatch: { districts: { op: "REPLACE", values: ["Theni"] }, programmeCodes: { op: "REPLACE", values: ["CS"] } },
        toolCalls: [{ toolName: "get_historical_admissions", args: { districts: ["Theni"], branchCodes: ["CS"] } }],
      },
      {
        searchStatePatch: { institutionTypes: { op: "REPLACE", explicitUserFilter: true, values: ["GOVERNMENT"] } },
        toolCalls: [{ toolName: "get_historical_admissions", args: { districts: ["Theni"], branchCodes: ["CS"], institutionTypes: ["GOVERNMENT"] } }],
      },
    ],
  });
  await runSystemBTurn({ sessionId: "m35d-s2", language: "en", question: "CS in Theni" }, { modelAdapter: adapter, sessionStore: store });
  const t2 = await runSystemBTurn({ sessionId: "m35d-s2", language: "en", question: "Only govt" }, { modelAdapter: adapter, sessionStore: store });
  assert.equal(t2.toolExecutions.filter((e) => e.toolName === "get_historical_admissions").length, 1);
});

test("M3.5D-S3: shortlist, reset, clarification, and search-state-only without prior active search do NOT run historical lookup", async () => {
  const store = new SystemBSessionStore();
  const adapter = makeFakeAdapter({
    planSequence: [
      // Turn 1: establish active historical search
      {
        searchStatePatch: { districts: { op: "REPLACE", values: ["Theni"] }, programmeCodes: { op: "REPLACE", values: ["CS"] } },
        toolCalls: [{ toolName: "get_historical_admissions", args: { districts: ["Theni"], branchCodes: ["CS"] } }],
      },
      // Turn 2: search-to-shortlist (no filter mutation -> KEEP)
      { searchStatePatch: null, toolCalls: [] },
      // Turn 3: clarification turn
      { searchStatePatch: { years: { op: "REPLACE", values: [2024] } }, needsClarification: true, clarificationQuestion: "Which year?", toolCalls: [] },
      // Turn 4: explicit topic reset with filter clear
      { topicTransition: "RESET_NEW_TOPIC", searchStatePatch: null, toolCalls: [] },
      // Turn 5: state-only preference when NO active historical search exists
      { searchStatePatch: { districts: { op: "REPLACE", values: ["Karur"] } }, toolCalls: [] },
    ],
  });
  await runSystemBTurn({ sessionId: "m35d-s3", language: "en", question: "CS in Theni" }, { modelAdapter: adapter, sessionStore: store });
  const shortlist = await runSystemBTurn({ sessionId: "m35d-s3", language: "en", question: "How do I prepare my shortlist?" }, { modelAdapter: adapter, sessionStore: store });
  assert.equal(shortlist.toolExecutions.length, 0);

  const clarify = await runSystemBTurn({ sessionId: "m35d-s3", language: "en", question: "Earlier year?" }, { modelAdapter: adapter, sessionStore: store });
  assert.equal(clarify.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(clarify.toolExecutions.length, 0);

  const reset = await runSystemBTurn({ sessionId: "m35d-s3", language: "en", question: "Different topic: explain Civil." }, { modelAdapter: adapter, sessionStore: store });
  assert.equal(reset.toolExecutions.length, 0);
  assert.equal(reset.publicState.searchState.hasActiveHistoricalSearch, false);

  const stateOnly = await runSystemBTurn({ sessionId: "m35d-s3", language: "en", question: "Note that I live in Karur." }, { modelAdapter: adapter, sessionStore: store });
  assert.equal(stateOnly.toolExecutions.length, 0);
});

test("M3.5D-S4: retrieval failure on refined search suppresses stale prior rows and discloses unavailability honestly", async () => {
  const store = new SystemBSessionStore();
  const adapter = makeFakeAdapter({
    planSequence: [
      {
        searchStatePatch: { districts: { op: "REPLACE", values: ["Theni"] }, programmeCodes: { op: "REPLACE", values: ["CS"] } },
        toolCalls: [{ toolName: "get_historical_admissions", args: { districts: ["Theni"], branchCodes: ["CS"] } }],
      },
      {
        searchStatePatch: { years: { op: "REPLACE", values: [2024] } },
        toolCalls: [],
      },
    ],
  });

  const t1 = await runSystemBTurn({ sessionId: "m35d-s4", language: "en", question: "CS in Theni" }, { modelAdapter: adapter, sessionStore: store });
  assert.ok((t1.presentation?.rows?.length ?? 0) > 0);

  // Inject a repository whose methods throw to simulate retrieval failure
  const brokenRepo = {
    isCollegeHeld: () => { throw new Error("SIMULATED_DB_ERROR"); },
    getAll: () => { throw new Error("SIMULATED_DB_ERROR"); },
    getAllGovernedOfferings: () => { throw new Error("SIMULATED_DB_ERROR"); },
  };
  const t2 = await runSystemBTurn(
    { sessionId: "m35d-s4", language: "en", question: "Show 2024 instead." },
    { modelAdapter: adapter, sessionStore: store, repository: brokenRepo },
  );
  assert.equal(t2.toolExecutions[0]?.toolName, "get_historical_admissions");
  assert.equal(t2.toolExecutions[0]?.status, "UNAVAILABLE");
  assert.notEqual(t2.presentation?.kind, "historical_table", "Stale historical table MUST NOT be reused on failure");
  assert.deepEqual(t2.publicState.searchState.lastDisplayedSampleCollegeCodes, []);
  assert.ok(t2.unknowns.some((u) => /stale results were not reused|could not be retrieved/i.test(u)));
});
