import test from "node:test";
import assert from "node:assert/strict";
import { lookupEvidenceRecord, listTrackPortalCards } from "../../src/mentor/evidence-registry.ts";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";
import { buildTamilNaduPathwayOrientation } from "../../src/mentor/tn-awareness-guidance.ts";

const env = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

test("Release B adaptive interpreter response retains its structured presentation", async () => {
  const adaptiveInterpreter = {
    name: "release-b-test-interpreter", model: "test-model",
    async interpret() {
      return { model: this.model, inputTokens: 10, outputTokens: 10, latencyMs: 1, rawJson: {
        activeTrack: "tn_awareness", learnerStage: "zero_knowledge", primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
        secondaryIntents: [], requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
        publicFilters: {}, contextReference: "NONE", topicTransition: "CONTINUE", clarificationRequirement: { needed: false },
        requiredEvidenceTypes: [], responseComplexity: "DIRECT", recommendedResponseMode: "DIRECT_VERIFIED",
      } };
    },
  };
  const response = await explainWithMentorAsync({ m9Mode: true, sessionId: "release-b-adaptive-presentation", language: "en", question: "12th Bio-Maths mudichiten, enna padikkalam?" }, { env, sessionStore: new MentorSessionStore(), adaptiveInterpreter });
  assert.equal(response.presentation?.kind, "awareness_cards");
});

test("Release B evidence wrapper preserves governed verification, gaps and holds", () => {
  assert.equal(lookupEvidenceRecord("tnea", "2005", "institution_type").status, "verified");
  assert.equal(lookupEvidenceRecord("tnea", "2005", "official_website").officialUrl?.startsWith("https://"), true);
  assert.equal(lookupEvidenceRecord("tnea", "2005", "fee_schedule").status, "unknown");
  assert.equal(lookupEvidenceRecord("tnea", "1516", "offering_status").status, "held");
  assert.equal(lookupEvidenceRecord("tnea", "1122", "accreditation_naac").status, "reported");
  assert.equal(lookupEvidenceRecord("tnea", "2718", "fee_schedule").status, "expired");
  const portals = listTrackPortalCards("tn_awareness", "bio");
  for (const id of ["tnea", "tnmedical", "tnau", "14417", "seven_point_five"]) assert.ok(portals.some((item) => item.entityId === id), id);
  assert.ok(portals.every((item) => !item.officialUrl || item.officialUrl.startsWith("https://")));
});

test("Release B historical chain has compact, sourced rows and keeps legacy reply", async () => {
  const sessionStore = new MentorSessionStore();
  const questions = [
    "Show me 2024, 2025 and 2026 Mechanical historical cutoffs for GCT Coimbatore (2005) under OC",
    "What about ECE in the same college?", "Same info under 7.5% quota",
  ];
  for (const question of questions) {
    const result = await explainWithMentorAsync({ m9Mode: true, sessionId: "release-b-history", language: "en", question }, { env, sessionStore });
    assert.equal(result.presentation?.kind, "historical_table");
    if (result.presentation?.kind !== "historical_table") continue;
    assert.match(result.reply, /Governed historical provisional allotment observations/);
    assert.match(result.presentation.subjectLabel, /2005/);
    assert.ok(result.presentation.rows.every((row) => !row.collegeLabel && !/Document|GENERAL ACADEMIC|pp\./i.test(row.value)));
    assert.ok(result.presentation.sources.length > 0);
    assert.ok(result.presentation.sources.every((source) => source.title && source.locator));
    assert.doesNotMatch(JSON.stringify(result.presentation), /student@example\.com|9876543210|185\.5/);
  }
});

test("Release B comparison and affordability use compact evidence factors", async () => {
  const sessionStore = new MentorSessionStore();
  const compare = await explainWithMentorAsync({ m9Mode: true, sessionId: "release-b-compare", language: "en", question: "Compare GCT 2005 and PSG Tech 2006 for ECE" }, { env, sessionStore });
  assert.equal(compare.presentation?.kind, "comparison_factors");
  if (compare.presentation?.kind !== "comparison_factors") return;
  assert.deepEqual(compare.presentation.options.map((option) => option.id), ["2005", "2006"]);
  assert.ok(compare.presentation.factors.some((factor) => factor.factor === "Fee schedule" && factor.values.every((value) => value.status === "unknown")));
  assert.ok(compare.presentation.options.every((option) => option.officialUrl?.startsWith("https://")));
  const fees = await explainWithMentorAsync({ m9Mode: true, sessionId: "release-b-compare", language: "en", question: "Which one is more affordable?" }, { env, sessionStore });
  assert.equal(fees.presentation?.kind, "comparison_factors");
  if (fees.presentation?.kind === "comparison_factors") {
    assert.equal(fees.presentation.factors[0]?.factor, "Institution type");
    assert.ok(fees.presentation.factors.some((factor) => factor.factor === "Fee-relief schemes"));
    assert.match(fees.presentation.summary, /exact current fees are unavailable/i);
  }
});

test("Release B awareness cards retain track scope and verified portal links", async () => {
  for (const [question, track] of [
    ["I finished 12th Bio-Maths, where should I start for engineering?", "tnea"],
    ["12th Bio-Maths mudichiten, enna padikkalam?", "tn_awareness"],
    ["12th Commerce mudichiten, engineering illama vera enna good options irukku?", "tn_awareness"],
  ] as const) {
    const result = await explainWithMentorAsync({ m9Mode: true, sessionId: question, language: "en", question }, { env, sessionStore: new MentorSessionStore() });
    assert.equal(result.presentation?.kind, "awareness_cards");
    assert.equal(result.presentation?.track, track);
    if (result.presentation?.kind === "awareness_cards") {
      assert.ok(result.presentation.cards.some((card) => card.id === "14417"));
      assert.ok(result.presentation.cards.every((card) => !card.officialUrl || card.officialUrl.startsWith("https://")));
      assert.match(result.presentation.caveat ?? "", /TNEA Engineering only/i);
    }
  }
});

function interpretation(input: {
  intent?: string;
  branches?: string[];
  collegeCodes?: string[];
  filters?: Record<string, unknown>;
  contextReference?: string;
  track?: "tnea" | "tn_awareness";
  stage?: "zero_knowledge" | "exploring" | "deciding";
  mode?: string;
} = {}) {
  return {
    activeTrack: input.track ?? "tnea", learnerStage: input.stage ?? "exploring",
    primaryIntent: input.intent ?? "HISTORICAL_ADMISSION_QUERY", secondaryIntents: [],
    requestedEntities: { collegeCodes: input.collegeCodes ?? [], ambiguousCollegeAliases: [], branchCodes: input.branches ?? [] },
    publicFilters: input.filters ?? {}, contextReference: input.contextReference ?? "NONE", topicTransition: "CONTINUE",
    clarificationRequirement: { needed: false }, requiredEvidenceTypes: [], responseComplexity: "MODERATE",
    recommendedResponseMode: input.mode ?? "DIRECT_VERIFIED",
  };
}

function interpreterFor(make: (input: { scrubbedQuestion: string; priorPublicContext: unknown; hadSensitiveInput: boolean }) => unknown,
  seen: Array<{ scrubbedQuestion: string; priorPublicContext: unknown; hadSensitiveInput: boolean }> = []) {
  return {
    name: "pass2-test-interpreter", model: "offline-test-model",
    async interpret(input: { scrubbedQuestion: string; priorPublicContext: unknown; hadSensitiveInput: boolean }) {
      seen.push(input);
      return { rawJson: make(input), model: this.model, inputTokens: 8, outputTokens: 8, latencyMs: 1 };
    },
  };
}

test("Pass 2 keeps comparative affordability context for Tamil and Tanglish follow-ups", async () => {
  for (const [id, question, lang] of [
    ["pass2-fee-ta", "இந்த இரண்டு கல்லூரிகளில் விடுதி செலவு வேறுபாடு என்ன?", "ta"],
    ["pass2-fee-tanglish", "Indha rendu college hostel selavu difference enna?", "en"],
  ] as const) {
    const sessionStore = new MentorSessionStore();
    const start = await explainWithMentorAsync({ m9Mode: true, sessionId: id, language: "en", question: "Compare GCT 2005 and PSG Tech 2006 for ECE" }, { env, sessionStore });
    assert.equal(start.conversationState?.m9Search?.comparisonContext?.options.length, 2, start.reply);
    const result = await explainWithMentorAsync({ m9Mode: true, sessionId: id, language: lang, question }, { env, sessionStore });
    assert.equal(result.presentation?.kind, "comparison_factors", `${result.route} ${result.answerPolicy}: ${result.reply}`);
    if (result.presentation?.kind === "comparison_factors") assert.deepEqual(result.presentation.options.map((option) => option.id), ["2005", "2006"]);
    assert.match(result.reply, /GCT|Government/i);
    assert.match(result.reply, /PSG|Aided/i);
    assert.match(result.reply, /cannot give an exact|துல்லியமான/i);
  }
});

test("Pass 2 keeps hostel preference inside educational exploration and keeps exact unsupported facts unknown", async () => {
  const guidance = await explainWithMentorAsync({ m9Mode: true, sessionId: "pass2-hostel-preference", language: "en", question: "I like ECE, but I prefer not to stay in a hostel. What should I think about while choosing a branch?" }, { env, sessionStore: new MentorSessionStore() });
  assert.match(guidance.reply, /ECE|branch|course|subjects/i);
  assert.doesNotMatch(guidance.reply, /cannot verify.*hostel.*therefore/i);
  const exactFact = await explainWithMentorAsync({ m9Mode: true, sessionId: "pass2-exact-hostel", language: "en", question: "What is the exact current hostel fee at GCT Coimbatore?" }, { env, sessionStore: new MentorSessionStore() });
  assert.match(exactFact.reply, /official|verify|not available|not.*verified/i);
  assert.doesNotMatch(exactFact.reply, /₹\s*\d|Rs\.?\s*\d/i);
});

test("Pass 2 treats cutoff and community as background to a branch trade-off and scrubs both provider payloads", async () => {
  const seen: Array<{ scrubbedQuestion: string; priorPublicContext: unknown; hadSensitiveInput: boolean }> = [];
  let providerPayload = "";
  const adaptiveInterpreter = interpreterFor(() => interpretation({
    intent: "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION", branches: ["EC", "CS"], mode: "GROUNDED_EXPLANATION",
  }), seen);
  const explanationProvider = {
    name: "pass2-mock-explanation",
    async explain(input: { payload: unknown }) {
      providerPayload = JSON.stringify(input.payload);
      return { reply: "Compare the subjects you enjoy, the learning you want to do, travel and total costs. Check each curriculum and keep the final choice order under your control." };
    },
  };
  const result = await explainWithMentorAsync({ m9Mode: true, sessionId: "pass2-privacy-tradeoff", language: "en", question: "With cutoff 185 and BC, I like circuits but my family prefers software. How should I weigh my branch interests?" }, { env, sessionStore: new MentorSessionStore(), adaptiveInterpreter, explanationProvider });
  assert.match(result.reply, /subjects you enjoy|curriculum/i, `${result.route} ${result.responseStatus}: ${JSON.stringify(result.adaptiveTelemetry)}`);
  assert.equal(result.route, "AI_EXPLANATION_PROVIDER");
  assert.equal(seen.length, 1, `${result.route}: ${result.reply}`);
  assert.equal(seen[0]?.hadSensitiveInput, true);
  assert.doesNotMatch(seen[0]?.scrubbedQuestion ?? "", /185|\bBC\b/i);
  const sentPayload = JSON.parse(providerPayload) as Record<string, unknown>;
  assert.doesNotMatch(String(sentPayload.student_question ?? ""), /185|\bBC\b/i);
  assert.doesNotMatch(providerPayload, /"(?:cutoff|community|subjectMarks)"\s*:\s*(?:185|"?BC"?)/i);
  assert.equal(result.suggestedActions?.some((action) => action.actionKind === "REQUEST_FILTER_VIEW"), false);
});

test("Pass 2 clarifies unresolved named institutions before district retrieval without interpreter help", async () => {
  for (const [index, question] of [
    "Show the Mechanical historical cutoff for Northstar Institute in Coimbatore",
    "Find ECE allotment history for Riverstone College in Chennai",
    "Show the cutoff for northstar in Coimbatore",
  ].entries()) {
    const result = await explainWithMentorAsync({ m9Mode: true, sessionId: `pass2-unknown-college-${index}`, language: "en", question }, { env, sessionStore: new MentorSessionStore() });
    assert.equal(result.responseStatus, "CLARIFICATION_REQUIRED", `${question}: ${result.reply}`);
    assert.equal(result.presentation?.kind === "historical_table", false);
    assert.match(result.reply, /full official name|four-digit TNEA code/i);
    assert.match(result.reply, /tneaonline\.org/i);
    assert.doesNotMatch(result.reply, /Government College of Technology|PSG College of Technology|2005|2006/i);
  }
  const discovery = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "pass2-district-discovery", language: "en", question: "Show ECE colleges in Coimbatore" },
    { env, sessionStore: new MentorSessionStore() },
  );
  assert.notEqual(discovery.responseStatus, "CLARIFICATION_REQUIRED", "a district discovery request remains a governed multi-college search");
});

test("Pass 2 deterministic historical follow-up changes year and round while retaining its exact college and branch", async () => {
  const store = new MentorSessionStore();
  const first = await explainWithMentorAsync({ m9Mode: true, sessionId: "pass2-history-dimensions", language: "en", question: "Show me 2024, 2025 and 2026 ECE historical cutoffs for GCT Coimbatore (2005) under OC" }, { env, sessionStore: store });
  assert.equal(first.conversationState?.m9Search?.historicalContext?.collegeCodes?.[0], "2005");
  assert.equal(first.conversationState?.m9Search?.historicalContext?.branch, "EC", JSON.stringify(first.conversationState?.m9Search?.historicalContext));
  const seen: Array<{ scrubbedQuestion: string; priorPublicContext: unknown; hadSensitiveInput: boolean }> = [];
  const followUpInterpreter = interpreterFor(() => interpretation({
    intent: "MISSING_HISTORICAL_RECORD_EXPLANATION", filters: { years: [2024], rounds: ["ROUND_2"] }, contextReference: "FOLLOW_UP_MODIFICATION",
  }), seen);
  const followUp = await explainWithMentorAsync({ m9Mode: true, sessionId: "pass2-history-dimensions", language: "en", question: "What about 2024 round 2?" }, { env, sessionStore: store, adaptiveInterpreter: followUpInterpreter });
  assert.equal(seen.length, 0, "the exact active historical follow-up is fully resolvable from public context and uses the deterministic retrieval path");
  assert.match(followUp.reply, /2024/);
  assert.match(followUp.reply, /Round 2|R2/i);
  assert.equal(followUp.presentation?.kind, "historical_table");
  if (followUp.presentation?.kind === "historical_table") {
    assert.match(followUp.presentation.subjectLabel, /2005/);
    assert.equal(followUp.presentation.rows.length, 0, "Unavailable exact bucket must remain empty, not be filled with unrelated colleges");
    assert.match(followUp.reply, /requested scope:.*2024.*R2/i);
  }
  assert.deepEqual(followUp.conversationState?.m9Search?.historicalContext?.collegeCodes, ["2005"]);
  assert.deepEqual(followUp.conversationState?.m9Search?.historicalContext?.years, [2024]);
  assert.deepEqual(followUp.conversationState?.m9Search?.historicalContext?.rounds, ["ROUND_2"]);
});

test("Pass 2 biology-without-maths awareness differs from Bio-Maths and ambiguous pure science", () => {
  const withoutMaths = buildTamilNaduPathwayOrientation({ question: "12th Biology, no Maths; what can I study?", language: "en", activeTrack: "tn_awareness", learnerStage: "zero_knowledge" });
  assert.ok(withoutMaths);
  assert.match(withoutMaths.reply, /Mathematics.*may not apply/i);
  assert.match(withoutMaths.reply, /allied-health|agriculture|arts and science/i);
  if (withoutMaths.presentation.kind === "awareness_cards") {
    assert.ok(withoutMaths.presentation.cards.some((card) => card.id === "tnmedical"));
    assert.ok(withoutMaths.presentation.cards.some((card) => card.id === "tnea" && card.accessBadge === "Official portal"));
  }
  const bioMaths = buildTamilNaduPathwayOrientation({ question: "12th Bio-Maths முடித்தேன்; என்ன படிக்கலாம்?", language: "ta", activeTrack: "tn_awareness", learnerStage: "zero_knowledge" });
  assert.ok(bioMaths);
  assert.match(bioMaths.reply, /பொறியியல்/);
  const pureScience = buildTamilNaduPathwayOrientation({ question: "After 12th, I may study pure science; what paths can I explore?", language: "en", activeTrack: "tn_awareness", learnerStage: "zero_knowledge" });
  assert.ok(pureScience);
  assert.match(pureScience.reply, /check official subject eligibility/i);
  assert.doesNotMatch(pureScience.reply, /did not study Mathematics/i);
});

test("Pass 2 AI-assisted education carries the validated answer in a grounded presentation", async () => {
  const adaptiveInterpreter = interpreterFor(() => interpretation({
    intent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION", branches: ["EC"], mode: "GROUNDED_EXPLANATION",
  }));
  const answer = "ECE combines electronics, signals and communication systems.\n\nStudents can explore circuits, embedded devices and communication projects; verify the exact syllabus with the college.\n\nA possible next step is to compare the published ECE curriculum with your interests.";
  const explanationProvider = { name: "mock", async explain() { return { reply: answer }; } };
  const result = await explainWithMentorAsync({ m9Mode: true, sessionId: "pass2-guided-ui", language: "en", question: "What might I study in ECE and how can I explore it?" }, { env, sessionStore: new MentorSessionStore(), adaptiveInterpreter, explanationProvider });
  assert.equal(result.responseStatus, "AI_ASSISTED_MOCK");
  assert.equal(result.presentation?.kind, "guided_explanation");
  assert.equal([result.presentation?.summary, ...(result.presentation?.kind === "guided_explanation" ? result.presentation.points : [])].join("\n\n"), result.reply);
  assert.equal(result.presentation?.sources.every((source) => !source.url || source.url.startsWith("https://")), true);
});
