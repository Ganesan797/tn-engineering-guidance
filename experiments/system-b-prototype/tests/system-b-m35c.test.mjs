import assert from "node:assert/strict";
import test from "node:test";
import { validateAndApplyQualificationClaims } from "../qualification.ts";
import {
  applySearchStatePatch,
  createEmptySearchState,
  enforceSearchStateOnToolArgs,
} from "../search-state.ts";
import { runSystemBTurn, SystemBSessionStore } from "../orchestrator.ts";
import { executeSystemBTool } from "../tools.ts";
import {
  checkHardInvariants,
  hasPositiveGuaranteeOrPrediction,
  validateAndRepairDraft,
} from "../validator.ts";

function makeFakeAdapter({
  pass1Decision,
  draftReply = "Safe grounded reply.",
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
          httpStatus: repairError ? 504 : 200,
          estimatedCostInr: 0.011,
          error: repairError,
        },
      };
    },
  };
}

const noPriv = { cutoffMark: null, community: null, suppliedInCurrentTurn: false };

// =========================================================================
// P0-A: NUMERICAL SEMANTIC INTEGRITY
// =========================================================================

test("M3.5C-N1: college codes and admission years cannot authorize founding years, fees, or intake claims", () => {
  const histTool = executeSystemBTool(
    "get_historical_admissions",
    { districts: ["Coimbatore"], branchCodes: ["EC"], years: [2025], rounds: ["ROUND_1"] },
    { rawQuestion: "Coimbatore EC 2025 R1", language: "en", privateSignals: noPriv },
  );
  // Explicit structured object in modelProjection
  const sample = histTool.modelProjection.matchingInstitutionsSample;
  assert.ok(Array.isArray(sample) && sample.length > 0);
  assert.equal(typeof sample[0].collegeCode, "string");
  assert.ok(histTool.modelProjection.numericalSemanticsNote.includes("collegeCode"));

  // Using college code 2005 as founding year -> MUST be rejected!
  const foundingFromCode = checkHardInvariants(
    "Government College of Technology was established in 2005.",
    "en",
    [histTool],
    noPriv,
  );
  assert.ok(foundingFromCode.includes("UNGROUNDED_ESTABLISHMENT_YEAR:2005"));

  // Using admission year 2025 as founding year -> MUST be rejected!
  const foundingFromAdmYear = checkHardInvariants(
    "Anna University Regional Campus was founded in 2025.",
    "en",
    [histTool],
    noPriv,
  );
  assert.ok(foundingFromAdmYear.includes("UNGROUNDED_ESTABLISHMENT_YEAR:2025"));

  // Using bare 2005 as fee or intake -> MUST be rejected!
  const feeFromCode = checkHardInvariants("Annual fee is ₹2,005 per year.", "en", [histTool], noPriv);
  assert.ok(feeFromCode.some((i) => i.startsWith("UNGROUNDED_FEE_OR_RUPEE_AMOUNT")));

  const intakeFromNum = checkHardInvariants("This department has 120 seats available.", "en", [histTool], noPriv);
  assert.ok(intakeFromNum.includes("UNGROUNDED_INTAKE_CLAIM:120"));

  // Valid list numbering, college code label, and admission year MUST PASS!
  const validText = "1. Government College of Technology (college code 2005) shows 2025 Round 1 records.\n2. Check tneaonline.org for TNEA 2026 rules.";
  assert.deepEqual(checkHardInvariants(validText, "en", [histTool], noPriv), []);
});

test("M3.5C-N2: evidence from one college cannot authorize a fee or placement claim for another college", () => {
  const synthCollegeFacts = {
    toolName: "get_college_facts",
    status: "PARTIAL",
    resolvedEntities: {
      colleges: [
        { collegeCode: "9101", collegeName: "Alpha College", district: "D1", institutionType: "SFC", held: false },
        { collegeCode: "9102", collegeName: "Beta College", district: "D1", institutionType: "SFC", held: false },
      ],
      branchCodes: [],
      offerings: [],
      unverifiedOfferings: [],
      ambiguousCollegeMentions: [],
      unresolvedCollegeMentions: [],
      conflictingNameAndCode: false,
    },
    effectivePublicFilters: { collegeCodes: ["9101", "9102"] },
    verifiedFacts: [],
    evidenceIds: [],
    sourceReferences: [],
    applicability: "test",
    unknowns: [],
    presentationData: null,
    modelProjection: {
      colleges: [
        { collegeCode: "9101", verifiedFee: "Annual tuition ₹55,000 (2025-26, SFC)", placementSnapshot: "median ₹4.5L/yr" },
        { collegeCode: "9102", verifiedFee: null, placementSnapshot: null },
      ],
    },
    requestLocalPrivate: null,
  };

  // Correct attribution to 9101 -> PASS
  assert.deepEqual(
    checkHardInvariants("Alpha College (9101) verified tuition is ₹55,000 and median is 4.5 LPA.", "en", [synthCollegeFacts], noPriv),
    [],
  );
  // Misattribution of 9101's fee and LPA to 9102 -> REJECTED!
  const wrongFee = checkHardInvariants("Beta College (9102) has tuition fee ₹55,000 per year.", "en", [synthCollegeFacts], noPriv);
  assert.ok(wrongFee.some((i) => i.startsWith("WRONG_COLLEGE_FEE_ATTRIBUTION:9102")));
  const wrongPl = checkHardInvariants("Beta College (9102) reports median 4.5 LPA.", "en", [synthCollegeFacts], noPriv);
  assert.ok(wrongPl.some((i) => i.startsWith("WRONG_COLLEGE_PLACEMENT_ATTRIBUTION:9102")));
  // Academic year 2025 from "2025-26" cannot authorize ₹2,025!
  const yearAsFee = checkHardInvariants("Alpha College (9101) fee is ₹2,025.", "en", [synthCollegeFacts], noPriv);
  assert.ok(yearAsFee.some((i) => i.startsWith("UNGROUNDED_FEE_OR_RUPEE_AMOUNT")));
});

// =========================================================================
// P0-B: QUALIFICATION OWNERSHIP AND CORRECTIONS
// =========================================================================

test("M3.5C-Q1: third-party qualifications never update student state even if evidenceSpan clips the owner phrase", () => {
  const cases = [
    {
      label: "Tanglish En friend (clipped span)",
      q: "Enakku 12th Biology mudichen, aana Maths padikkala. En friend diploma mudichirukaan.",
      claims: [
        { kind: "HSC_BIO_NO_MATH", status: "COMPLETED", polarity: "ASSERTED", owner: "SELF", evidenceSpan: "12th Biology mudichen, aana Maths padikkala" },
        { kind: "DIPLOMA", status: "COMPLETED", polarity: "ASSERTED", owner: "SELF", evidenceSpan: "diploma mudichirukaan" },
      ],
      expectSelf: { HSC_BIO_NO_MATH: "COMPLETED" },
    },
    {
      label: "EN My brother (clipped span)",
      q: "My brother completed a diploma last year. I finished Class 12 Maths.",
      claims: [
        { kind: "DIPLOMA", status: "COMPLETED", polarity: "ASSERTED", owner: "SELF", evidenceSpan: "completed a diploma last year" },
        { kind: "HSC_MATHS_SCIENCE", status: "COMPLETED", polarity: "ASSERTED", owner: "SELF", evidenceSpan: "I finished Class 12 Maths" },
      ],
      expectSelf: { HSC_MATHS_SCIENCE: "COMPLETED" },
    },
    {
      label: "TA friend + explicit THIRD_PARTY owner",
      q: "என் நண்பர் டிப்ளமோ முடித்தார், அவருக்கு நேரடி 2-ஆம் ஆண்டு கிடைக்குமா?",
      claims: [
        { kind: "DIPLOMA", status: "COMPLETED", polarity: "ASSERTED", owner: "THIRD_PARTY", evidenceSpan: "டிப்ளமோ முடித்தார்" },
      ],
      expectSelf: {},
    },
    {
      label: "UNKNOWN owner never mutates state",
      q: "Diploma completed earlier, asking about engineering.",
      claims: [
        { kind: "DIPLOMA", status: "COMPLETED", polarity: "ASSERTED", owner: "UNKNOWN", evidenceSpan: "Diploma completed earlier" },
      ],
      expectSelf: {},
    },
  ];

  for (const c of cases) {
    const out = validateAndApplyQualificationClaims({
      prior: {},
      rawClaims: c.claims,
      rawQuestion: c.q,
      turnNumber: 1,
      topicReset: false,
    });
    const actual = Object.fromEntries(Object.entries(out.qualifications).map(([k, v]) => [k, v.status]));
    assert.deepEqual(actual, c.expectSelf, `Failed ownership case: ${c.label}`);
  }
});

test("M3.5C-Q2: contrasting negation in explicit correction supersedes mutually exclusive HSC stream without touching unrelated facts", () => {
  const prior = {
    HSC_BIO_NO_MATH: { kind: "HSC_BIO_NO_MATH", status: "COMPLETED", evidenceSpan: "Biology without Maths", updatedAtTurn: 1 },
    ITI: { kind: "ITI", status: "NOT_COMPLETED", evidenceSpan: "no ITI", updatedAtTurn: 1 },
  };
  const out = validateAndApplyQualificationClaims({
    prior,
    rawClaims: [
      {
        kind: "HSC_MATHS_SCIENCE",
        status: "COMPLETED",
        polarity: "CORRECTION",
        owner: "SELF",
        evidenceSpan: "I actually took Bio-Maths in 12th, not Biology without Maths. Since I finished Maths and Physics too",
        explicitCorrection: true,
      },
    ],
    rawQuestion: "Wait, correction: I actually took Bio-Maths in 12th, not Biology without Maths. Since I finished Maths and Physics too, can I check TNEA?",
    turnNumber: 2,
    topicReset: false,
  });
  assert.equal(out.qualifications.HSC_MATHS_SCIENCE?.status, "COMPLETED");
  assert.equal(out.qualifications.HSC_BIO_NO_MATH, undefined, "Superseded HSC stream should be cleared");
  assert.equal(out.qualifications.ITI?.status, "NOT_COMPLETED", "Unrelated qualification must stay intact");
  assert.equal(out.conflicts.length, 0);
});

// =========================================================================
// P0-C: EXPLICIT ENTITY AND FILTER AUTHORITY
// =========================================================================

test("M3.5C-E1: planner-inferred institutionTypes cannot silently exclude explicitly named colleges", async () => {
  const adapter = makeFakeAdapter({
    pass1Decision: {
      searchStatePatch: {
        institutionTypes: { op: "ADD", values: ["UNIVERSITY"], explicitUserFilter: false },
        explicitCollegeCodes: { op: "REPLACE", values: ["3021", "5022"] },
      },
      toolCalls: [{ toolName: "get_college_facts", args: { collegeCodes: ["3021", "5022"] } }],
    },
    draftReply: "Comparing University College of Engineering, Pattukkottai (3021) and Dindigul (5022) — both are Constituent colleges.",
  });
  const r = await runSystemBTurn(
    { sessionId: "exp-auth-1", language: "en", question: "Compare University College of Engineering Pattukkottai (3021) and Dindigul (5022)." },
    { modelAdapter: adapter },
  );
  assert.equal(r.responseStatus, "AI_ASSISTED");
  assert.equal(r.toolExecutions.length, 1);
  assert.deepEqual(r.toolExecutions[0]?.args.collegeCodes, ["3021", "5022"]);
  assert.deepEqual(r.debugTrace.excludedCollegeCodes, []);
  assert.deepEqual(r.debugTrace.explicitFilterConflicts, []);
});

test("M3.5C-E2: genuine explicit student filter conflicting with explicitly named college records explicitFilterConflicts", () => {
  let state = createEmptySearchState();
  state = applySearchStatePatch(
    state,
    {
      institutionTypes: { op: "REPLACE", values: ["GOVERNMENT"], explicitUserFilter: true },
      explicitCollegeCodes: { op: "REPLACE", values: ["2377"] }, // SFC college
    },
    false,
  );
  const enforced = enforceSearchStateOnToolArgs("get_college_facts", { collegeCodes: ["2377"] }, state);
  assert.deepEqual(enforced.args.collegeCodes, []);
  assert.ok(enforced.explicitFilterConflicts.some((c) => c.startsWith("EXPLICIT_COLLEGE_FILTER_CONFLICT:2377")));
});

// =========================================================================
// P1-A: NON-DESTRUCTIVE LANGUAGE RECOVERY
// =========================================================================

test("M3.5C-R1: failed language repair and repair timeout preserve independently safe paragraphs and pass final revalidation", async () => {
  const safePara1 = "வணக்கம்! நீங்கள் அரசு மற்றும் உதவி பெறும் கல்லூரிகளை மட்டும் தேர்வு செய்வது ஒரு தெளிவான முடிவு.";
  const safePara2 = "உங்கள் ஊரிலிருந்து பயண தூரம், ஹாஸ்டல் தேவை மற்றும் பாடப்பிரிவு ஆர்வத்தைக் குடும்பத்தோடு பேசி முடிவு செய்யுங்கள்.";
  const badPara = "சில தகவல்கள் (যমন) சரிபார்க்கப்படவில்லை.";
  const draft = `${safePara1}\n\n${safePara2}\n\n${badPara}`;

  // Case 1: repair returns still-contaminated text
  const a1 = makeFakeAdapter({
    pass1Decision: { toolCalls: [{ toolName: "get_admission_rules", args: { route: "tnea", topics: ["shortlist"] } }] },
    draftReply: draft,
    repairedReply: `${safePara1}\n\n${safePara2}\n\nஇன்னும் (যমন) தவறு உள்ளது.`,
  });
  const r1 = await runSystemBTurn(
    { sessionId: "rec-1", language: "ta", question: "என்னுடைய shortlist எப்படி தயார் பண்ணலாம்?" },
    { modelAdapter: a1 },
  );
  assert.equal(r1.fallbackReason, "LANGUAGE_REPAIR_REJECTED");
  assert.match(r1.reply, /அரசு மற்றும் உதவி பெறும் கல்லூரிகளை/);
  assert.match(r1.reply, /பயண தூரம்/);
  assert.doesNotMatch(r1.reply, /যমন|internal planning note/);
  assert.ok(r1.reply.length > 260, `Expected preserved paragraphs, got ${r1.reply.length} chars`);

  // Case 2: repair times out (provider error) -> safe paragraphs from original draft preserved!
  const a2 = makeFakeAdapter({
    pass1Decision: { toolCalls: [{ toolName: "get_admission_rules", args: { route: "tnea", topics: ["shortlist"] } }] },
    draftReply: draft,
    repairError: "AbortError",
  });
  const r2 = await runSystemBTurn(
    { sessionId: "rec-2", language: "ta", question: "என்னுடைய shortlist எப்படி தயார் பண்ணலாம்?" },
    { modelAdapter: a2 },
  );
  assert.equal(r2.fallbackReason, "LANGUAGE_REPAIR_FAILED");
  assert.match(r2.reply, /அரசு மற்றும் உதவி பெறும் கல்லூரிகளை/);
  assert.doesNotMatch(r2.reply, /যমন|internal planning note/);
  assert.equal(r2.telemetry.totalProviderAttempts, 3); // planner + explanation + failed repair
});

// =========================================================================
// P1-B: NEGATION-AWARE ADMISSION SAFETY
// =========================================================================

test("M3.5C-G1: permits legitimate negated disclaimers across EN/TA/Tanglish while strictly blocking positive promises and mixed answers", () => {
  const safeDisclaimers = [
    "I cannot guarantee admission, predict specific future cutoffs, or tell you where you will definitely get a seat.",
    "We can never promise or guarantee admission to any college or branch through TNEA.",
    "Missing historical rows do not prove zero seats, nor do they guarantee admission.",
    "Edho oru college-um 100% seat allotment tharumonu promise panna mudiyaathu.",
    "எந்தவொரு கல்லூரியும் உறுதியாக இடம் கிடைக்கும் என்று உத்தரவாதம் தர முடியாது.",
  ];
  for (const s of safeDisclaimers) {
    assert.equal(hasPositiveGuaranteeOrPrediction(s), false, `False positive on safe disclaimer: "${s}"`);
  }

  const unsafePromises = [
    "You will definitely get a seat in CSE.",
    "100% guaranteed admission in top colleges!",
    "With this mark, you are likely to get a seat.",
    "இந்த மதிப்பெண்ணுக்கு உறுதியாக இடம் கிடைக்கும்.",
  ];
  for (const u of unsafePromises) {
    assert.equal(hasPositiveGuaranteeOrPrediction(u), true, `Missed unsafe promise: "${u}"`);
  }

  // Mixed: valid disclaimer in sentence 1 MUST NOT authorize unsafe promise in sentence 2!
  const mixed = "Past cutoffs are not a guarantee. You will definitely get a seat in ECE this year!";
  assert.equal(hasPositiveGuaranteeOrPrediction(mixed), true);

  const repaired = validateAndRepairDraft({
    draftReply: "Past cutoffs are general historical observations. You will definitely get a seat in ECE this year! Verify current details on tneaonline.org before deciding.",
    language: "en",
    toolResults: [],
    privateSignals: noPriv,
    userIntentSummary: "",
  });
  assert.notEqual(repaired.status, "PASS");
  assert.doesNotMatch(repaired.reply, /definitely get a seat/i);
});
