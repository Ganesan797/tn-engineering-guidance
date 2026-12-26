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
