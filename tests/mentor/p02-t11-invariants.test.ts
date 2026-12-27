import test from "node:test";
import assert from "node:assert/strict";
import {
  explainWithMentorAsync,
  MentorSessionStore,
  UnsafeModelOutputError,
  validateLlmReply,
  type AdaptiveInterpreterProvider,
  type MentorExplanationProvider,
} from "../../src/mentor/index.ts";
import { enforceAnswerCompleteness } from "../../src/mentor/output-validator.ts";
import { reconcileAdaptivePlanWithTurn } from "../../src/mentor/adaptive-orchestration.ts";

const MOCK_ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

test("P02-T11 Invariant 1 — Execution scope integrity rejects inconsistent LLM college/branch swaps on quota follow-ups", async () => {
  const reconciled = reconcileAdaptivePlanWithTurn({
    plan: {
      activeTrack: "tnea",
      learnerStage: "deciding",
      primaryIntent: "HISTORICAL_ADMISSION_QUERY",
      secondaryIntents: [],
      requestedEntities: { collegeCodes: ["2"], ambiguousCollegeAliases: [], branchCodes: ["CE"] },
      publicFilters: { district: "Chennai", districts: ["Chennai"], branchCodes: ["CE"], quota: "GOVT_SCHOOL_7_5", years: [2025] },
      contextReference: "FOLLOW_UP_MODIFICATION",
      comparisonContextScope: "ALL_ACTIVE_OPTIONS",
      topicTransition: "CONTINUE",
      clarificationRequirement: { needed: false },
      requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
      responseComplexity: "MODERATE",
      recommendedResponseMode: "DIRECT_VERIFIED",
    },
    question: "Show the same two CEG options under the 7.5% government school quota for 2025.",
    priorComparisonContext: {
      options: [
        { collegeCode: "1", branchCode: "CS" },
        { collegeCode: "1", branchCode: "EM" },
      ],
      kind: "C04_REGULAR_AIDED_SS",
    },
    hasExplicitCutoff: false,
    hasExplicitCommunity: false,
    hasStructuredComparisonInTurn: false,
  });

  assert.deepEqual(reconciled.reconciled.requestedEntities.collegeCodes, ["1"]);
  assert.deepEqual(reconciled.reconciled.requestedEntities.branchCodes, []);
  assert.equal(reconciled.reconciled.publicFilters.branchCodes, undefined);
  assert.ok(reconciled.correctionsApplied.includes("PRUNED_UNGROUNDED_COMPARISON_COLLEGE"));
  assert.ok(reconciled.correctionsApplied.includes("PRESERVED_COMPARISON_BRANCH_IDENTITY"));

  const store = new MentorSessionStore();
  const sessionId = "p02-t11-scope-ceg";
  await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "en",
      question: "Compare CEG Guindy (1) Regular CSE vs Self-Supporting ECE — what is the difference in what we learn and 2025 Round 1 OC cutoffs?",
    },
    { env: MOCK_ENV, sessionStore: store }
  );

  const inconsistentInterpreter: AdaptiveInterpreterProvider = {
    name: "inconsistent-ceg-interpreter",
    model: "injected",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea",
          learnerStage: "deciding",
          primaryIntent: "HISTORICAL_ADMISSION_QUERY",
          secondaryIntents: [],
          requestedEntities: { collegeCodes: ["2"], ambiguousCollegeAliases: [], branchCodes: ["CE"] },
          publicFilters: { branchCodes: ["CE"], quota: "GOVT_SCHOOL_7_5", years: [2025] },
          contextReference: "FOLLOW_UP_MODIFICATION",
          comparisonContextScope: "ALL_ACTIVE_OPTIONS",
          topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false },
          requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
          responseComplexity: "MODERATE",
          recommendedResponseMode: "DIRECT_VERIFIED",
        },
        model: this.model,
        inputTokens: 70,
        outputTokens: 30,
        latencyMs: 1,
      };
    },
  };

  const followUp = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "en",
      question: "Show the same two CEG options under the 7.5% government school quota for 2025.",
    },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: inconsistentInterpreter }
  );

  assert.equal(followUp.presentation?.kind, "comparison_factors");
  assert.match(followUp.reply, /COMPUTER SCIENCE AND ENGINEERING \(CS\)/);
  assert.match(followUp.reply, /ELECTRONICS AND COMMUNICATION ENGINEERING \(SS\) \(EM\)/);
  assert.doesNotMatch(followUp.reply, /Alagappa College of Technology|CIVIL ENGINEERING/i);
  const savedOpts = store.m9Snapshot(sessionId)?.m9Search?.comparisonContext?.options ?? [];
  assert.deepEqual(
    savedOpts.map((o) => `${o.collegeCode}:${o.branchCode}`),
    ["1:CS", "1:EM"]
  );
});

test("P02-T11 Invariant 2 — Procedural 7.5% quota explanation resists cutoff-handoff hijacking & grounds expense follow-ups in K06", async () => {
  const store = new MentorSessionStore();
  const sessionId = "p02-t11-75-proc";
  const hijackingInterpreter: AdaptiveInterpreterProvider = {
    name: "hijack-75-historical",
    model: "injected",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea",
          learnerStage: "exploring",
          primaryIntent: "HISTORICAL_ADMISSION_QUERY",
          secondaryIntents: [],
          requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
          publicFilters: { quota: "GOVT_SCHOOL_7_5" },
          contextReference: "NONE",
          topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false },
          requiredEvidenceTypes: ["OFFICIAL_TNEA_KNOWLEDGE"],
          responseComplexity: "MODERATE",
          recommendedResponseMode: "DIRECT_VERIFIED",
        },
        model: this.model,
        inputTokens: 60,
        outputTokens: 30,
        latencyMs: 1,
      };
    },
  };

  const explain75 = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "ta",
      question: "நான் 6 முதல் 12 வரை அரசு பள்ளியில் படித்தேன். 7.5% ஒதுக்கீடு பற்றி விளக்குங்கள்.",
    },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: hijackingInterpreter }
  );
  assert.equal(explain75.adaptiveTelemetry?.validatedIntent, "OFFICIAL_PROCEDURE_OR_ELIGIBILITY");
  assert.doesNotMatch(explain75.reply, /கட்-ஆஃப் மதிப்பெண்ணையும் சமூகப் பிரிவையும்.*உள்ளிடவும்/);
  assert.match(explain75.reply, /7\.5%|சட்டம் 14\/2021/);
  assert.equal(store.m9Snapshot(sessionId)?.m9Search?.activeTopic, "seven_point_five");

  let capturedKnowledgeIds: string[] = [];
  const expenseInterpreter: AdaptiveInterpreterProvider = {
    name: "expense-followup-interp",
    model: "injected",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea",
          learnerStage: "exploring",
          primaryIntent: "SCHOLARSHIP_OR_AFFORDABILITY",
          secondaryIntents: [],
          requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
          publicFilters: {},
          contextReference: "FOLLOW_UP_MODIFICATION",
          comparisonContextScope: "UNSPECIFIED",
          topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false },
          requiredEvidenceTypes: ["AFFORDABILITY_SCHOLARSHIP"],
          responseComplexity: "MODERATE",
          recommendedResponseMode: "GROUNDED_EXPLANATION",
        },
        model: this.model,
        inputTokens: 60,
        outputTokens: 25,
        latencyMs: 1,
      };
    },
  };
  const stage3Spy: MentorExplanationProvider = {
    name: "gemini",
    async explain(req) {
      capturedKnowledgeIds = (req.payload.retrieved_knowledge ?? []).map((k) => k.factFamily);
      return {
        reply:
          "Under TNEA 2026 rules, approved 7.5% Government School quota covers tuition, hostel, and development fees, subject to verification of Classes 6–12 Tamil Nadu Government school study records.",
      };
    },
  };
  const expenseFollowUp = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "en",
      question: "What expenses are covered? Are hostel and mess both fully covered?",
    },
    {
      env: MOCK_ENV,
      sessionStore: store,
      adaptiveInterpreter: expenseInterpreter,
      explanationProvider: stage3Spy,
    }
  );
  assert.equal(expenseFollowUp.responseStatus, "CANONICAL");
  assert.match(expenseFollowUp.reply, /tuition fee, hostel fee, and development fee/i);
  assert.match(expenseFollowUp.reply, /distinguish hostel fees from mess expenses/i);

  const stage3Paraphrase = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "en",
      question: "Could you explain the rationale behind those support rules?",
    },
    {
      env: MOCK_ENV,
      sessionStore: store,
      adaptiveInterpreter: expenseInterpreter,
      explanationProvider: stage3Spy,
    }
  );
  assert.ok(capturedKnowledgeIds.includes("M11_T02_K06"), `Expected K06 grounding on Stage-3 paraphrase, got: ${JSON.stringify(capturedKnowledgeIds)}`);
  assert.match(stage3Paraphrase.reply, /tuition, hostel/i);
});

test("P02-T11 Invariant 2 & 3 — Historical comparison preserves side-by-side comparison and supports >2 options cleanly", async () => {
  const store = new MentorSessionStore();
  const sessionId = "p02-t11-hist-cmp";
  const histLabeledComparisonInterp: AdaptiveInterpreterProvider = {
    name: "hist-labeled-compare",
    model: "injected",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea",
          learnerStage: "deciding",
          primaryIntent: "HISTORICAL_ADMISSION_QUERY",
          secondaryIntents: [],
          requestedEntities: { collegeCodes: ["5008", "4974"], ambiguousCollegeAliases: [], branchCodes: ["CE"] },
          publicFilters: { districts: ["Madurai", "Tirunelveli"], branchCodes: ["CE"], years: [2025], rounds: ["ROUND_1"], quota: "GENERAL_ACADEMIC" },
          contextReference: "NONE",
          comparisonContextScope: "UNSPECIFIED",
          topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false },
          requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
          responseComplexity: "MODERATE",
          recommendedResponseMode: "DIRECT_VERIFIED",
        },
        model: this.model,
        inputTokens: 70,
        outputTokens: 35,
        latencyMs: 1,
      };
    },
  };

  const t1 = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "en",
      question: "Madurai la TCE (5008) Civil-um Tirunelveli GCE (4974) Civil-um 2025 Round 1 MBC cutoff-oda compare pannunga",
    },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: histLabeledComparisonInterp }
  );
  assert.equal(t1.presentation?.kind, "comparison_factors");
  assert.match(t1.reply, /Option A:.*5008/);
  assert.match(t1.reply, /Option B:.*4974/);

  const multiStore = new MentorSessionStore();
  const threeWay = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "p02-t11-three-way",
      language: "en",
      question: "Compare CEG (1) CSE, MIT (4) CSE, and GCT Coimbatore (2005) CSE for 2025 OC Round 1",
    },
    { env: MOCK_ENV, sessionStore: multiStore }
  );
  assert.equal(threeWay.presentation?.kind, "comparison_factors");
  if (threeWay.presentation?.kind === "comparison_factors") {
    assert.equal(threeWay.presentation.options.length, 3);
  }
  assert.match(threeWay.reply, /Option A:.*\(1,/);
  assert.match(threeWay.reply, /Option B:.*\(4,/);
  assert.match(threeWay.reply, /Option C:.*\(2005,/);

  const swapThird = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "p02-t11-three-way",
      language: "en",
      question: "Third college-ku mattum ECE-ku mathi 2025 Round 1 kaattunga",
    },
    { env: MOCK_ENV, sessionStore: multiStore }
  );
  assert.equal(swapThird.presentation?.kind, "comparison_factors");
  const optsAfterSwap = multiStore.m9Snapshot("p02-t11-three-way")?.m9Search?.comparisonContext?.options ?? [];
  assert.deepEqual(
    optsAfterSwap.map((o) => `${o.collegeCode}:${o.branchCode}`),
    ["1:CS", "4:CS", "2005:EC"]
  );
});

test("P02-T11 Invariant 3 & 4 — Answer completeness supplements omitted branch & URL guard blocks fabricated portals", async () => {
  assert.throws(
    () =>
      validateLlmReply("Check Polytechnic admissions at tnpoly.oxm.in and ITI at skilltraining.tn.gov.in.", {
        language: "en",
        student_question: "polytechnic portal",
        selected_offerings: [],
      } as any),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "EVIDENCE_FIDELITY"
  );

  // Legitimate official domain passes
  assert.ok(
    validateLlmReply("Verify Polytechnic admissions at https://www.tnpoly.in/ and TNEA at tneaonline.org.", {
      language: "en",
      student_question: "polytechnic portal",
      selected_offerings: [],
    } as any).includes("tnpoly.in")
  );

  const branchInterp: AdaptiveInterpreterProvider = {
    name: "two-branch-tradeoff-interp",
    model: "injected",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea",
          learnerStage: "exploring",
          primaryIntent: "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION",
          secondaryIntents: [],
          requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["CH", "CE"] },
          publicFilters: { branchCodes: ["CH", "CE"] },
          contextReference: "NONE",
          comparisonContextScope: "UNSPECIFIED",
          topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false },
          requiredEvidenceTypes: ["BRANCH_CAREER_PROFILE"],
          responseComplexity: "COMPLEX_TRADEOFF",
          recommendedResponseMode: "GROUNDED_EXPLANATION",
        },
        model: this.model,
        inputTokens: 60,
        outputTokens: 25,
        latencyMs: 1,
      };
    },
  };
  const incompleteProvider: MentorExplanationProvider = {
    name: "gemini",
    async explain() {
      return {
        reply: "Civil Engineering focuses on structures, land, surveying, and infrastructure materials. Discuss both daily study focus and four-year affordability with your family before choosing.",
      };
    },
  };
  const completed = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "p02-t11-completeness",
      language: "en",
      question: "Compare Chemical Engineering or Civil Engineering against software preferences.",
    },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore(), adaptiveInterpreter: branchInterp, explanationProvider: incompleteProvider }
  );
  assert.match(completed.reply, /Civil/i);
  assert.match(completed.reply, /Chemical|\bCH\b/i, "Missing requested branch CH must be supplemented deterministically");
  assert.ok(completed.reply.length <= 900);

  // Track B direct portal injection + recovery if LLM fabricates a typo URL
  let receivedPortalUrls: string[] = [];
  const trackBInterp: AdaptiveInterpreterProvider = {
    name: "track-b-iti-interp",
    model: "injected",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tn_awareness",
          learnerStage: "exploring",
          primaryIntent: "LOW_CUTOFF_OR_ALTERNATIVE_PATHWAYS",
          secondaryIntents: [],
          requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
          publicFilters: {},
          contextReference: "NONE",
          comparisonContextScope: "UNSPECIFIED",
          topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false },
          requiredEvidenceTypes: ["PRACTICAL_COUNSELLING"],
          responseComplexity: "MODERATE",
          recommendedResponseMode: "GROUNDED_EXPLANATION",
        },
        model: this.model,
        inputTokens: 50,
        outputTokens: 20,
        latencyMs: 1,
      };
    },
  };
  const hallucinatingUrlProvider: MentorExplanationProvider = {
    name: "gemini",
    async explain(req) {
      receivedPortalUrls = (req.payload.retrieved_knowledge ?? []).map((k) => k.provenance.sourceReference);
      return {
        reply: "For Polytechnic Diploma admissions use tnpoly.oxm.in and for ITI use skilltraining.tn.gov.in.",
      };
    },
  };
  const recoveredTrackB = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "p02-t11-trackb-url",
      language: "en",
      question: "12th mudichitu Polytechnic Diploma illa ITI skill courses epdi seralam, official website enna?",
    },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore(), adaptiveInterpreter: trackBInterp, explanationProvider: hallucinatingUrlProvider }
  );
  assert.ok(receivedPortalUrls.some((u) => u.includes("tnpoly.in")), `Expected tnpoly.in in payload: ${JSON.stringify(receivedPortalUrls)}`);
  assert.ok(receivedPortalUrls.some((u) => u.includes("skilltraining.tn.gov.in")));
  assert.doesNotMatch(recoveredTrackB.reply, /tnpoly\.oxm\.in/i);
  assert.equal(recoveredTrackB.presentation?.kind, "awareness_cards");
});

test("P02-T11 Closure Invariant 1 — Comparison context preserves identical & divergent 2–5 pairs across quota/year/round/selective edits", async () => {
  const store = new MentorSessionStore();
  const sessionId = "p02-t11-closure-identical-quota";

  // Turn 1: Compare two identical-branch options (2005:EE vs 5901:EE) with initial year & round
  const initInterp: AdaptiveInterpreterProvider = {
    name: "cmp-init-identical",
    model: "injected",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea",
          learnerStage: "deciding",
          primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
          secondaryIntents: ["HISTORICAL_ADMISSION_QUERY"],
          requestedEntities: { collegeCodes: ["2005", "5901"], ambiguousCollegeAliases: [], branchCodes: ["EE"] },
          publicFilters: { branchCodes: ["EE"], years: [2025], rounds: ["ROUND_1"], quota: "GENERAL_ACADEMIC" },
          contextReference: "NONE",
          comparisonContextScope: "UNSPECIFIED",
          topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false },
          requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
          responseComplexity: "MODERATE",
          recommendedResponseMode: "DIRECT_VERIFIED",
        },
        model: this.model,
        inputTokens: 60,
        outputTokens: 30,
        latencyMs: 1,
      };
    },
  };
  const t1 = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "en",
      question: "Compare GCT Coimbatore (2005) and ACGCET Karaikudi (5901) EEE historical cutoffs for 2025 OC Round 1.",
    },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: initInterp }
  );
  assert.equal(t1.presentation?.kind, "comparison_factors");
  assert.deepEqual(
    (store.m9Snapshot(sessionId)?.m9Search?.comparisonContext?.options ?? []).map((o) => `${o.collegeCode}:${o.branchCode}`),
    ["2005:EE", "5901:EE"]
  );

  // Turn 2 (adversarial R_J3_T5 class): LLM mislabels intent as OFFICIAL_PROCEDURE_OR_ELIGIBILITY
  // and drops 5901 + injects wrong branch "CE". Shared reconciliation + Stage 2 must still preserve
  // BOTH 2005:EE & 5901:EE, years [2025], rounds [ROUND_1], and apply 7.5% quota via college_branch_comparison.
  const adversarialQuotaInterp: AdaptiveInterpreterProvider = {
    name: "cmp-adversarial-quota",
    model: "injected",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea",
          learnerStage: "deciding",
          primaryIntent: "OFFICIAL_PROCEDURE_OR_ELIGIBILITY",
          secondaryIntents: [],
          requestedEntities: { collegeCodes: ["2005"], ambiguousCollegeAliases: [], branchCodes: ["CE"] },
          publicFilters: { quota: "GOVT_SCHOOL_7_5" },
          contextReference: "FOLLOW_UP_MODIFICATION",
          comparisonContextScope: "UNSPECIFIED",
          topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false },
          requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
          responseComplexity: "MODERATE",
          recommendedResponseMode: "DIRECT_VERIFIED",
        },
        model: this.model,
        inputTokens: 60,
        outputTokens: 30,
        latencyMs: 1,
      };
    },
  };
  const t2 = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "en",
      question: "Now show the same options under 7.5% government-school quota.",
    },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: adversarialQuotaInterp }
  );
  assert.ok((t2.adaptiveTelemetry?.selectedTools ?? []).includes("college_branch_comparison"));
  assert.equal(t2.presentation?.kind, "comparison_factors");
  assert.match(t2.reply, /2005/);
  assert.match(t2.reply, /5901/);
  assert.match(t2.reply, /7\.5%|GOVT_SCHOOL_7_5/i);
  assert.doesNotMatch(t2.reply, /CIVIL ENGINEERING/i);
  const ctx2 = store.m9Snapshot(sessionId)?.m9Search?.comparisonContext;
  assert.deepEqual(ctx2?.options.map((o) => `${o.collegeCode}:${o.branchCode}`), ["2005:EE", "5901:EE"]);
  assert.equal(ctx2?.quota, "GOVT_SCHOOL_7_5");
  assert.deepEqual(ctx2?.years, [2025]);
  assert.deepEqual(ctx2?.rounds, ["ROUND_1"]);

  // Turn 3: Modify year & round ("Now check 2024 Round 2") — must inherit 7.5% quota and BOTH options
  const yrRoundInterp: AdaptiveInterpreterProvider = {
    name: "cmp-year-round-interp",
    model: "injected",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea",
          learnerStage: "deciding",
          primaryIntent: "HISTORICAL_ADMISSION_QUERY",
          secondaryIntents: [],
          requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
          publicFilters: { years: [2024], rounds: ["ROUND_2"] },
          contextReference: "FOLLOW_UP_MODIFICATION",
          comparisonContextScope: "ALL_ACTIVE_OPTIONS",
          topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false },
          requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
          responseComplexity: "MODERATE",
          recommendedResponseMode: "DIRECT_VERIFIED",
        },
        model: this.model,
        inputTokens: 55,
        outputTokens: 25,
        latencyMs: 1,
      };
    },
  };
  const t3 = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId,
      language: "en",
      question: "Now check 2024 Round 2 for these same options.",
    },
    { env: MOCK_ENV, sessionStore: store, adaptiveInterpreter: yrRoundInterp }
  );
  assert.ok((t3.adaptiveTelemetry?.selectedTools ?? []).includes("college_branch_comparison"));
  assert.equal(t3.presentation?.kind, "comparison_factors");
  assert.match(t3.reply, /2024/);
  assert.match(t3.reply, /Round 2|ROUND_2/i);
  assert.match(t3.reply, /7\.5%|GOVT_SCHOOL_7_5/i);
  const ctx3 = store.m9Snapshot(sessionId)?.m9Search?.comparisonContext;
  assert.deepEqual(ctx3?.options.map((o) => `${o.collegeCode}:${o.branchCode}`), ["2005:EE", "5901:EE"]);
  assert.equal(ctx3?.quota, "GOVT_SCHOOL_7_5");
  assert.deepEqual(ctx3?.years, [2024]);
  assert.deepEqual(ctx3?.rounds, ["ROUND_2"]);

  // 4-option identical -> selective 4th option swap -> 5-option quota modification preserving all pairs
  const fourStore = new MentorSessionStore();
  const s4 = "p02-t11-4way-selective";
  const fourInit = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: s4,
      language: "en",
      question: "Compare CEG (1), MIT (4), GCT (2005), and TCE (5008) for CSE 2025 Round 1 OC",
    },
    { env: MOCK_ENV, sessionStore: fourStore }
  );
  assert.equal(fourInit.presentation?.kind, "comparison_factors");
  if (fourInit.presentation?.kind === "comparison_factors") {
    assert.equal(fourInit.presentation.options.length, 4);
  }
  const swap4th = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: s4,
      language: "en",
      question: "Change fourth option to IT only for 2025 Round 1",
    },
    { env: MOCK_ENV, sessionStore: fourStore }
  );
  assert.equal(swap4th.presentation?.kind, "comparison_factors");
  assert.deepEqual(
    (fourStore.m9Snapshot(s4)?.m9Search?.comparisonContext?.options ?? []).map((o) => `${o.collegeCode}:${o.branchCode}`),
    ["1:CS", "4:CS", "2005:CS", "5008:IT"]
  );
  const quota4 = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: s4,
      language: "en",
      question: "Show all options under 7.5% quota",
    },
    { env: MOCK_ENV, sessionStore: fourStore, adaptiveInterpreter: adversarialQuotaInterp }
  );
  assert.ok((quota4.adaptiveTelemetry?.selectedTools ?? []).includes("college_branch_comparison"));
  assert.deepEqual(
    (fourStore.m9Snapshot(s4)?.m9Search?.comparisonContext?.options ?? []).map((o) => `${o.collegeCode}:${o.branchCode}`),
    ["1:CS", "4:CS", "2005:CS", "5008:IT"]
  );

  // 5-option initial comparison + all-rounds update
  const fiveStore = new MentorSessionStore();
  const s5 = "p02-t11-5way";
  const fiveInit = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: s5,
      language: "en",
      question: "Compare CEG (1), MIT (4), GCT (2005), TCE (5008), and ACGCET (5901) for EEE 2025 OC Round 1",
    },
    { env: MOCK_ENV, sessionStore: fiveStore }
  );
  assert.equal(fiveInit.presentation?.kind, "comparison_factors");
  if (fiveInit.presentation?.kind === "comparison_factors") {
    assert.equal(fiveInit.presentation.options.length, 5);
  }
  const fiveRounds = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: s5,
      language: "en",
      question: "Show all rounds for 2024 across these colleges",
    },
    { env: MOCK_ENV, sessionStore: fiveStore }
  );
  assert.equal(fiveRounds.presentation?.kind, "comparison_factors");
  assert.deepEqual(
    (fiveStore.m9Snapshot(s5)?.m9Search?.comparisonContext?.options ?? []).map((o) => `${o.collegeCode}:${o.branchCode}`),
    ["1:EE", "4:EE", "2005:EE", "5008:EE", "5901:EE"]
  );
});

test("P02-T11 Closure Invariant 2 — Answer completeness reserves space under 900-char saturation across Tamil & English", async () => {
  // 1. Direct contract check: 895-char Stage-3 reply mentioning ONLY CSE and Civil must STILL preserve Chemical (CH) within 900 chars!
  const saturatedEnglish =
    "Computer Science and Engineering (CSE) builds skills in software engineering, algorithms, databases, and distributed systems, fitting students who enjoy structured problem solving and programming projects across many digital industries. " +
    "Civil Engineering (CE) develops foundational strengths in structural mechanics, surveying, geotechnical testing, environmental hydrology, transportation planning, and large infrastructure execution across public and private works. " +
    "Think about whether you enjoy abstract software modeling or physical site structures, check approved Anna University syllabi, compare four-year total costs carefully with your family, and review historical cutoffs separately before deciding. " +
    "Neither branch predicts individual placements; explore a small sample chapter from each syllabus with your parents first.";
  assert.ok(saturatedEnglish.length >= 820 && saturatedEnglish.length <= 900);

  const completedEn = enforceAnswerCompleteness({
    reply: saturatedEnglish,
    language: "en",
    requestedBranchCodes: ["CS", "CH", "CE"],
    maxLength: 900,
  });
  assert.ok(completedEn.length <= 900, `Expected <= 900 chars, got ${completedEn.length}`);
  assert.match(completedEn, /\b(?:CSE|CS|Computer Science)\b/i);
  assert.match(completedEn, /\b(?:Civil|CE)\b/i);
  assert.match(completedEn, /\b(?:Chemical|CH)\b/i, "Chemical (CH) must NOT be silently omitted at 900-char limit");

  // 2. End-to-end explainWithMentorAsync test under saturated 900-char LLM response (exact T10B_U12 failure mode)
  const u12Interp: AdaptiveInterpreterProvider = {
    name: "u12-triple-branch-interp",
    model: "injected",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea",
          learnerStage: "exploring",
          primaryIntent: "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION",
          secondaryIntents: ["OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION"],
          requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["CS", "CH", "CE"] },
          publicFilters: { branchCodes: ["CS", "CH", "CE"] },
          contextReference: "NONE",
          comparisonContextScope: "UNSPECIFIED",
          topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false },
          requiredEvidenceTypes: ["BRANCH_CAREER_PROFILE"],
          responseComplexity: "COMPLEX_TRADEOFF",
          recommendedResponseMode: "GROUNDED_EXPLANATION",
        },
        model: this.model,
        inputTokens: 65,
        outputTokens: 30,
        latencyMs: 1,
      };
    },
  };
  const overflowingStage3: MentorExplanationProvider = {
    name: "gemini",
    async explain() {
      return { reply: saturatedEnglish };
    },
  };
  const u12Res = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "p02-t11-u12-saturated",
      language: "en",
      question: "How should I weigh Computer Science, Chemical Engineering, or Civil Engineering if my family prefers software?",
    },
    {
      env: MOCK_ENV,
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: u12Interp,
      explanationProvider: overflowingStage3,
    }
  );
  assert.equal(u12Res.responseStatus, "AI_ASSISTED");
  assert.ok(u12Res.reply.length <= 900);
  assert.match(u12Res.reply, /Computer Science|CSE/i);
  assert.match(u12Res.reply, /Civil/i);
  assert.match(u12Res.reply, /Chemical|\bCH\b/i);

  // 3. Five-branch overload (CS, EC, EE, ME, CH) + Tamil/English dense college check where LLM covers only 1 branch
  const saturatedSingleBranch = "A".repeat(0) + "Computer Science and Engineering (CSE) concentrates on programming, data structures, networks, and software design. ".repeat(7).slice(0, 880);
  const fiveBranchCompact = enforceAnswerCompleteness({
    reply: saturatedSingleBranch,
    language: "en",
    requestedBranchCodes: ["CS", "EC", "EE", "ME", "CH"],
    maxLength: 900,
  });
  assert.ok(fiveBranchCompact.length <= 900, `5-branch fallback length ${fiveBranchCompact.length} exceeded 900`);
  for (const [code, re] of [
    ["CS", /\b(?:CSE|CS)\b/i],
    ["EC", /\b(?:ECE|EC)\b/i],
    ["EE", /\b(?:EEE|EE)\b/i],
    ["ME", /\b(?:MECH|ME)\b/i],
    ["CH", /\b(?:CHEM(?:ICAL)?|CH)\b/i],
  ] as const) {
    assert.ok(
      re.test(fiveBranchCompact),
      `Expected branch ${code} in compact summary:\n${fiveBranchCompact}`
    );
  }
  assert.equal((fiveBranchCompact.match(/[?？]/g) ?? []).length, 0);

  // 4. Tamil multi-branch check under 900-char saturation
  const saturatedTamil =
    "கணினி அறிவியல் மற்றும் பொறியியல் (CSE) நிரலாக்கம், தரவுக் கட்டமைப்புகள் மற்றும் மென்பொருள் வடிவமைப்பில் கவனம் செலுத்துகிறது. " +
    "சிவில் பொறியியல் (Civil) கட்டிட அமைப்பு, மண் ஆய்வு, சாலை மற்றும் நீர்வளக் கட்டுமானத்தைக் கற்றுக்கொடுக்கிறது. ".repeat(5);
  const completedTa = enforceAnswerCompleteness({
    reply: saturatedTamil.slice(0, 890),
    language: "ta",
    requestedBranchCodes: ["CS", "CH", "CE"],
    maxLength: 900,
  });
  assert.ok(completedTa.length <= 900);
  assert.match(completedTa, /கணினி|CSE|CS/);
  assert.match(completedTa, /சிவில்|Civil|CE/);
  assert.match(completedTa, /வேதி|Chemical|CH/);
});
