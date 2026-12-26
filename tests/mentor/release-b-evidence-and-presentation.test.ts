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

test("P02-T8 historical completeness preserves all district colleges, formats missing buckets cleanly, and labels multi-programme tables", async () => {
  const districtRes = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t8-district-complete", language: "en", question: "Show Coimbatore CSE 2025 Round 1 historical cutoffs" },
    { env, sessionStore: new MentorSessionStore() },
  );
  assert.equal(districtRes.presentation?.kind, "historical_table");
  if (districtRes.presentation?.kind === "historical_table") {
    assert.ok((districtRes.presentation.totalColleges ?? 0) > 6, "All governed district colleges are retained, never truncated to 6");
    assert.equal(districtRes.presentation.totalRecords, districtRes.presentation.rows.length);
    assert.match(districtRes.presentation.subjectLabel, /\bgoverned colleges\b/i, "Multi-college heading summarizes count cleanly rather than naming only first college");
    assert.ok(districtRes.presentation.unknowns.every((u) => !/\d+~[A-Z0-9]+/.test(u)), "Missing bucket summaries must not leak raw composite IDs");
  }

  const adaptiveDistrict = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t8-adaptive-district-complete", language: "en", question: "Show Coimbatore CSE 2025 Round 1 OC historical cutoffs" },
    {
      env,
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: interpreterFor(() => interpretation({
        intent: "HISTORICAL_ADMISSION_QUERY",
        branches: ["CS"],
        filters: { district: "Coimbatore", years: [2025], rounds: ["ROUND_1"], quota: "GENERAL_ACADEMIC" },
      })),
    },
  );
  assert.equal(adaptiveDistrict.presentation?.kind, "historical_table");
  if (adaptiveDistrict.presentation?.kind === "historical_table") {
    assert.ok((adaptiveDistrict.presentation.totalColleges ?? 0) > 6, "Adaptive district historical retrieval retains all matching colleges");
  }

  const multiProgSingleCollege = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t8-ceg-dual", language: "en", question: "Show CEG Guindy (1) CSE historical allotment cutoffs across 2024, 2025, and 2026" },
    { env, sessionStore: new MentorSessionStore() },
  );
  assert.equal(multiProgSingleCollege.presentation?.kind, "historical_table");
  if (multiProgSingleCollege.presentation?.kind === "historical_table") {
    assert.ok(multiProgSingleCollege.presentation.rows.some((r) => Boolean(r.programmeLabel?.includes("CS"))));
    assert.ok(multiProgSingleCollege.presentation.rows.some((r) => Boolean(r.programmeLabel?.includes("CM"))));
  }

  const rawMissingRes = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t8-missing-bucket", language: "en", question: "Show ACGCET Karaikudi (5901) ME 2024 Round 1 BC historical cutoffs" },
    { env, sessionStore: new MentorSessionStore() },
  );
  assert.equal(rawMissingRes.presentation?.kind, "historical_table");
  if (rawMissingRes.presentation?.kind === "historical_table") {
    assert.ok(rawMissingRes.presentation.unknowns.every((u) => !/5901~ME|GENERAL_ACADEMIC/.test(u)), "Missing-record notices use student-friendly descriptions");
  }
});

test("P02-T8 comparison surfaces verified historical figures in primary factors and distinguishes Regular vs SS option labels", async () => {
  const histCmp = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t8-cmp-hist", language: "en", question: "Compare GCT Coimbatore (2005) and ACGCET Karaikudi (5901) for ME with 2024 Round 1 historical cutoffs" },
    { env, sessionStore: new MentorSessionStore() },
  );
  assert.equal(histCmp.presentation?.kind, "comparison_factors");
  if (histCmp.presentation?.kind === "comparison_factors") {
    assert.ok(histCmp.presentation.options.every((o) => o.label.includes("ME")), "Option headings include programme code");
    const histFactor = histCmp.presentation.factors.find((f) => f.factor === "Historical context");
    assert.ok(histFactor);
    assert.equal(histFactor.values[0]?.status, "verified");
    assert.match(histFactor.values[0]?.text ?? "", /186\.00/);
    assert.equal(histFactor.values[1]?.status, "verified");
    assert.match(histFactor.values[1]?.text ?? "", /179\.00/);
  }

  const regVsSs = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t8-reg-ss", language: "en", question: "Compare the 2026 General Round 1 BC cutoff for CSE at MIT Chromepet (code 4) — Regular (CS) versus Self-Supporting (CM)" },
    { env, sessionStore: new MentorSessionStore() },
  );
  assert.equal(regVsSs.presentation?.kind, "comparison_factors");
  if (regVsSs.presentation?.kind === "comparison_factors") {
    assert.notEqual(regVsSs.presentation.options[0]?.label, regVsSs.presentation.options[1]?.label, "Same-college Regular vs SS columns must have distinct labels");
    assert.match(regVsSs.presentation.options[0]?.label ?? "", /CS/);
    assert.match(regVsSs.presentation.options[1]?.label ?? "", /CM/);
    const histFactor = regVsSs.presentation.factors.find((f) => f.factor === "Historical context");
    assert.ok(histFactor?.values.every((v) => v.status === "verified"));
  }
});

test("P02-T8 clarification and fallback responses strip incompatible actions and stale presentations", async () => {
  const clar = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t8-unresolved-clar", language: "en", question: "What was the 2025 CSE cutoff for Silverleaf Engineering Academy in Coimbatore?" },
    { env, sessionStore: new MentorSessionStore() },
  );
  assert.equal(clar.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(clar.presentation, undefined);
  assert.equal(clar.suggestedActions?.some((a) => a.actionKind === "REQUEST_FILTER_VIEW" || a.actionKind === "OPEN_COLLEGE"), false);

  const fb = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t8-fallback-clean", language: "en", question: "Explain coding careers after engineering" },
    {
      env,
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: interpreterFor(() => interpretation({
        intent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
        branches: ["CS"],
        filters: { district: "Chennai" },
        mode: "GROUNDED_EXPLANATION",
      })),
      explanationProvider: {
        name: "gemini",
        async explain() { return { reply: "Guaranteed placement in Chennai CS!" }; },
      },
    },
  );
  assert.equal(fb.responseStatus, "FALLBACK");
  assert.equal(fb.presentation, undefined, "Fallback answers must never retain incompatible cards");
  assert.equal(fb.suggestedActions?.some((a) => a.actionKind === "REQUEST_FILTER_VIEW"), false, "Fallback omits speculative district filter buttons");
});

test("P02-T10 closes Biology-without-Maths eligibility, false entity/blocking hijacks, K06-K10 follow-ups, 7.5% comparison switches, and neutral 429 fallback", async () => {
  // 1. Biology without Maths triggers deterministic bio_no_math awareness even without literal "12th"
  for (const [lang, question] of [
    ["en", "I studied Biology without Mathematics. What courses can I explore in Tamil Nadu?"],
    ["ta", "நான் கணிதம் இல்லாமல் உயிரியல் படித்தேன்; தமிழ்நாட்டில் என்ன படிப்புகள் பார்க்கலாம்?"],
  ] as const) {
    const bio = await explainWithMentorAsync(
      { m9Mode: true, sessionId: `t10-bio-${lang}`, language: lang, question },
      { env, sessionStore: new MentorSessionStore() },
    );
    assert.equal(bio.presentation?.kind, "awareness_cards");
    assert.match(bio.reply, /Mathematics|கணிதம்/i);
  }

  // 2. Explicit city + TNEA code disambiguates CIT (2007), selective swap works, and "aided school" is not an unresolved college
  const seqA = new MentorSessionStore();
  const u02 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t10-seq-a", language: "en", question: "Coimbatore la CIT (2007) EEE-um Kumaraguru (2712) EEE-um 2025 Round 1 BC cutoff-oda compare pannunga" },
    { env, sessionStore: seqA },
  );
  assert.equal(u02.presentation?.kind, "comparison_factors");
  assert.match(u02.reply, /Coimbatore Institute of Technology.*2007/i);
  assert.doesNotMatch(u02.reply, /Chennai Institute of Technology.*1399/i);

  const u03 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t10-seq-a", language: "en", question: "Second college-ku mattum ECE-ku mathi 2024 Round 1 kaattunga" },
    { env, sessionStore: seqA },
  );
  assert.equal(u03.presentation?.kind, "comparison_factors");
  assert.match(u03.reply, /2007.*EE/i);
  assert.match(u03.reply, /2712.*EC/i);

  const u04 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t10-seq-a", language: "en", question: "Forget that comparison — if I am a First Graduate from an aided school, what fee concession applies in TNEA and how much exact hostel fee will I pay?" },
    { env, sessionStore: seqA },
  );
  assert.notEqual(u04.responseStatus, "CLARIFICATION_REQUIRED");
  assert.match(u04.reply, /First Graduate/i);
  assert.match(u04.reply, /hostel/i);

  // 3. Low-cutoff anxiety mentioning "top colleges" is NOT blocked by BLOCKED_REQUEST
  const u06 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t10-u06", language: "en", question: "My TNEA cutoff might be around 135 and I am worried I won't get CSE in top colleges. Should I drop a year, join any private college for CSE, or consider other branches or polytechnic/arts degrees?" },
    { env, sessionStore: new MentorSessionStore() },
  );
  assert.notEqual(u06.route, "BLOCKED_REQUEST");
  assert.match(u06.reply, /lower cutoff|TNEA|polytechnic|diploma/i);

  // 4. Scoped activeTopic preserves 7.5% expense coverage (K06) and tuition concessions vs scholarships (K07+K10)
  const j5Store = new MentorSessionStore();
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t10-j5", language: "ta", question: "நான் 6 முதல் 12 வரை அரசு பள்ளியில் படித்தேன். 7.5% ஒதுக்கீடு பற்றி விளக்குங்கள்." },
    { env, sessionStore: j5Store },
  );
  const j5t2 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t10-j5", language: "en", question: "What expenses are covered? Are hostel and mess both fully covered?" },
    { env, sessionStore: j5Store },
  );
  assert.notEqual(j5t2.route, "INSUFFICIENT_EVIDENCE");
  assert.match(j5t2.reply, /221|Section 7\.1|tuition|hostel/i);

  const j5t3 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t10-j5", language: "en", question: "What is the difference between tuition fee concessions and other scholarships?" },
    { env, sessionStore: j5Store },
  );
  assert.notEqual(j5t3.route, "INSUFFICIENT_EVIDENCE");
  assert.match(j5t3.reply, /First Graduate|Post-Matric|Pudhumai Penn/i);

  // 5. Active comparison 7.5% quota switch (both multi-college and same-college Regular vs SS)
  const j3Store = new MentorSessionStore();
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t10-j3", language: "en", question: "Compare GCT and ACGCET EEE historical cutoffs for 2025 OC Round 1." },
    { env, sessionStore: j3Store },
  );
  const j3t5 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t10-j3", language: "en", question: "Now show the same options under 7.5% government-school quota." },
    { env, sessionStore: j3Store },
  );
  assert.equal(j3t5.presentation?.kind, "comparison_factors");
  if (j3t5.presentation?.kind === "comparison_factors") {
    const hf = j3t5.presentation.factors.find((f) => /Historical/i.test(f.factor));
    assert.ok(hf?.values.every((v) => v.status === "verified" && /7\.5%/.test(v.text)));
  }

  const u09Store = new MentorSessionStore();
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t10-u09", language: "en", question: "Compare CIT Coimbatore (2007) Regular ECE versus Self-Supporting ECE — what is the difference in fees, syllabus, and 2026 Round 1 OC cutoffs?" },
    { env, sessionStore: u09Store },
  );
  const u10 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t10-u09", language: "en", question: "Show the same two CIT options under the 7.5% government school quota for 2025." },
    { env, sessionStore: u09Store },
  );
  assert.equal(u10.presentation?.kind, "comparison_factors");
  assert.match(u10.reply, /2007/);
  assert.doesNotMatch(u10.reply, /1399|Chennai Institute of Technology/i);

  // 6. Tamil choice-list count + backup-first strategy, clean U01 Tamil branch label, and compound U11 Nativity + 7.5%
  const j6t1 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t10-j6", language: "ta", question: "என்னுடைய choice list-ல் எத்தனை options சேர்க்கலாம்? Backup college first போடலாமா?" },
    { env, sessionStore: new MentorSessionStore() },
  );
  assert.notEqual(j6t1.responseStatus, "CLARIFICATION_REQUIRED");
  assert.match(j6t1.reply, /#1|Upward Movement|பேக்கப்/i);

  const u01 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t10-u01", language: "ta", question: "நான் கிராமப்புற அரசுப் பள்ளியில் படித்தேன்; Biomedical Engineering எடுத்தால் என்ன பாடங்கள் படிப்போம், மருத்துவமனை உபகரண நிறுவனங்களில் வேலை வாய்ப்பு எப்படி இருக்கும், இது TCE மதுரையில் உள்ளதா?" },
    { env, sessionStore: new MentorSessionStore() },
  );
  assert.doesNotMatch(u01.reply, /இந்தக் கல்லூரி–இதயத் துடிப்பைக் கண்காணிக்கும்/);

  const u11 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t10-u11", language: "ta", question: "நான் 8-ஆம் வகுப்பு முதல் 12-ஆம் வகுப்பு வரை தமிழ்நாட்டில் படித்தேன், ஆனால் 6 மற்றும் 7-ஆம் வகுப்பு வேறு மாநிலத்தில் படித்தேன்; எனக்கு TNEA Nativity Certificate தேவையா, 7.5% ஒதுக்கீடு கிடைக்குமா?" },
    { env, sessionStore: new MentorSessionStore() },
  );
  assert.match(u11.reply, /Nativity|இருப்பிடச் சான்றிதழ்/i);
  assert.match(u11.reply, /7\.5%/);

  // 7. Provider HTTP 429 fallback returns honest neutral recovery (never stale unrelated Civil/CSE copy)
  const fbStore = new MentorSessionStore();
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t10-fb", language: "en", question: "My family wants me to study Civil Engineering, but I am interested in Electronics." },
    { env, sessionStore: fbStore },
  );
  const fb429 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "t10-fb", language: "en", question: "Should I prioritize my preferred branch or a college closer to home?" },
    {
      env,
      sessionStore: fbStore,
      explanationProvider: { name: "gemini", async explain() { throw new Error("Gemini staging HTTP 429: rate_limit"); } },
    },
  );
  assert.equal(fb429.responseStatus, "FALLBACK");
  assert.equal(fb429.presentation, undefined);
  assert.doesNotMatch(fb429.reply, /Civil Engineering studies buildings|bridge or water system/i);
  assert.match(fb429.reply, /temporarily unavailable|try again/i);
});

test("P02-T10B generalizes multi-district historical scope, dataset-driven SS variants, compound branch+college synthesis, and LLM-first audit telemetry", async () => {
  // 1. Dataset-driven Regular vs Self-Supporting cross-branch comparison & 7.5% continuity
  const ssStore = new MentorSessionStore();
  const mitCmp = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "t10b-mit-au-im",
      language: "en",
      question: "Compare MIT Chromepet (4) Regular Automobile Engineering vs Self-Supporting IT — what is the difference in what we learn and 2025 Round 1 OC cutoffs?",
    },
    { env, sessionStore: ssStore },
  );
  assert.equal(mitCmp.presentation?.kind, "comparison_factors");
  assert.match(mitCmp.reply, /AUTOMOBILE ENGINEERING \(AU\)/);
  assert.match(mitCmp.reply, /INFORMATION TECHNOLOGY \(SS\) \(IM\)/);
  assert.doesNotMatch(mitCmp.reply, /IT \(not listed in governed offerings\)/i);
  assert.deepEqual(ssStore.m9Snapshot("t10b-mit-au-im")?.m9Search?.comparisonContext?.options.map((o) => o.branchCode), ["AU", "IM"]);

  const mitFollowUp = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "t10b-mit-au-im",
      language: "en",
      question: "Show the same two MIT options under the 7.5% government school quota for 2025.",
    },
    { env, sessionStore: ssStore },
  );
  assert.equal(mitFollowUp.presentation?.kind, "comparison_factors");
  assert.match(mitFollowUp.reply, /\(AU\)/);
  assert.match(mitFollowUp.reply, /\(IM\)/);
  assert.match(mitFollowUp.reply, /7\.5%/);

  // 2. Multi-district historical scope preserves ALL requested districts via Stage 1 adaptive plan
  const multiDistRes = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "t10b-multi-district",
      language: "ta",
      question: "தஞ்சாவூர் அல்லது திருச்சி மாவட்ட அரசு பொறியியல் கல்லூரிகளில் 2025 CSE முந்தைய ஒதுக்கீட்டுப் பதிவுகளைக் காட்டுங்கள்",
    },
    {
      env,
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: interpreterFor(() => ({
        activeTrack: "tnea",
        learnerStage: "deciding",
        primaryIntent: "HISTORICAL_ADMISSION_QUERY",
        secondaryIntents: [],
        requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: ["CS"] },
        publicFilters: {
          districts: ["Thanjavur", "Tiruchirappalli"],
          institutionType: "GOVERNMENT",
          branchCodes: ["CS"],
          years: [2025],
          quota: "GENERAL_ACADEMIC",
        },
        contextReference: "NONE",
        topicTransition: "CONTINUE",
        clarificationRequirement: { needed: false },
        requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
        responseComplexity: "MODERATE",
        recommendedResponseMode: "DIRECT_VERIFIED",
      })),
    },
  );
  assert.equal(multiDistRes.adaptiveTelemetry?.interpretation.invoked, true);
  assert.equal(multiDistRes.adaptiveTelemetry?.validatedIntent, "HISTORICAL_ADMISSION_QUERY");
  assert.deepEqual(multiDistRes.adaptiveTelemetry?.selectedTools, ["governed_historical_retrieval"]);
  assert.equal(multiDistRes.adaptiveTelemetry?.legacyOverrideDetected, false);
  assert.equal(multiDistRes.presentation?.kind, "historical_table");
  assert.match(multiDistRes.reply, /Thanjavur, Tiruchirappalli/);
  assert.match(multiDistRes.reply, /3464|3465|3011/);

  // 3. Compound branch + college availability passes BOTH discipline equivalence (FD -> FS) AND multi-branch overviews to grounded synthesis
  let capturedCompoundPayload: Record<string, unknown> | null = null;
  const compoundRes = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "t10b-compound-act",
      language: "ta",
      question: "Food Technology அல்லது Agricultural Engineering எடுத்தால் என்ன படிப்போம், வேலைவாய்ப்புகள் எப்படி இருக்கும், இது AC Tech (2)-யில் உள்ளதா?",
    },
    {
      env,
      sessionStore: new MentorSessionStore(),
      adaptiveInterpreter: interpreterFor(() => ({
        activeTrack: "tnea",
        learnerStage: "exploring",
        primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
        secondaryIntents: ["COLLEGE_OR_BRANCH_COMPARISON"],
        requestedEntities: { collegeCodes: ["2"], ambiguousCollegeAliases: [], branchCodes: ["FD", "AG"] },
        publicFilters: {},
        contextReference: "NONE",
        topicTransition: "CONTINUE",
        clarificationRequirement: { needed: false },
        requiredEvidenceTypes: ["BRANCH_CAREER_PROFILE", "INSTITUTIONAL_PROFILE"],
        responseComplexity: "COMPLEX_TRADEOFF",
        recommendedResponseMode: "GROUNDED_EXPLANATION",
      })),
      explanationProvider: {
        name: "mock",
        async explain({ payload }) {
          capturedCompoundPayload = payload as unknown as Record<string, unknown>;
          return {
            reply: "Food Technology (FD) உணவு பதப்படுத்துதல் மற்றும் தரக் கட்டுப்பாடு பற்றியது; Agricultural Engineering (AG) வேளாண் இயந்திரங்கள் மற்றும் நீர்ப்பாசனம் சார்ந்தது. AC Tech (2)-யில் FS (FOOD TECHNOLOGY SS) உள்ளது; AG பட்டியலில் இல்லை.",
          };
        },
      },
    },
  );
  assert.equal(compoundRes.adaptiveTelemetry?.interpretation.invoked, true);
  assert.equal(compoundRes.adaptiveTelemetry?.generation.invoked, true);
  const dirs = (capturedCompoundPayload?.directory_matches ?? []) as Array<{ college_code: string; matching_branches: string[] }>;
  const branches = (capturedCompoundPayload?.branch_overviews ?? []) as Array<{ code: string }>;
  assert.equal(dirs.some((d) => d.college_code === "2" && d.matching_branches.includes("FS")), true);
  assert.equal(branches.some((b) => b.code === "FD") && branches.some((b) => b.code === "AG"), true);

  // 4. Phase 3: Stage-1 interpreter timeout/failure degrades cleanly to governed deterministic tools without fabricating answers
  const failingInterp = {
    name: "failing-interp",
    model: "gemini-3.5-flash-lite",
    async interpret() {
      throw new Error("AbortError: timeout");
    },
  };
  let genCalledOnDegradedHist = false;
  const spyExpl = {
    name: "gemini",
    async explain() {
      genCalledOnDegradedHist = true;
      return { reply: "Speculative prose" };
    },
  };
  const degradedHist = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "t10b-degraded-multi-dist",
      language: "ta",
      question: "தஞ்சாவூர் அல்லது திருச்சி மாவட்ட அரசு பொறியியல் கல்லூரிகளில் 2025 CSE முந்தைய ஒதுக்கீட்டுப் பதிவுகளைக் காட்டுங்கள்",
    },
    { env, sessionStore: new MentorSessionStore(), adaptiveInterpreter: failingInterp, explanationProvider: spyExpl },
  );
  assert.equal(genCalledOnDegradedHist, false, "Multi-district historical query must not degrade to speculative LLM prose");
  assert.equal(degradedHist.presentation?.kind, "historical_table");
  assert.match(degradedHist.reply, /3011|3464|3465/);

  const degradedBio = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "t10b-degraded-bio",
      language: "ta",
      question: "நான் +2-ல் கணிதம் இல்லாமல் உயிரியல் படித்தேன்; என்னால் TNEA மூலம் B.E. சேர முடியுமா?",
    },
    { env, sessionStore: new MentorSessionStore(), adaptiveInterpreter: failingInterp, explanationProvider: spyExpl },
  );
  assert.equal(degradedBio.responseStatus, "REVIEWED_EDUCATIONAL");
  assert.equal(degradedBio.presentation?.kind, "awareness_cards");
});

test("P02-T10B Phase 4 remediation: cross-branch Reg/SS, Stage-1 transient retry, validator (Autonomous) masking, and compound procedural FAQ", async () => {
  const env = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

  // 1. Cross-branch Regular vs Self-Supporting on same college (CEG Regular CSE vs SS ECE) must resolve CS + EM, not CS + CM
  const failingInterp = {
    name: "failing-interp",
    model: "gemini-3.5-flash-lite",
    async interpret() {
      throw new Error("Gemini interpreter HTTP 503");
    },
  };
  const ceRegVsSs = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "p4-ceg-reg-ss",
      language: "en",
      question: "Compare CEG Guindy (1) Regular CSE vs Self-Supporting ECE — what is the difference in what we learn and 2025 Round 1 OC cutoffs?",
    },
    { env, sessionStore: new MentorSessionStore(), adaptiveInterpreter: failingInterp },
  );
  assert.equal(ceRegVsSs.presentation?.kind, "comparison_factors");
  if (ceRegVsSs.presentation?.kind === "comparison_factors") {
    assert.match(ceRegVsSs.presentation.options[0]?.label ?? "", /\bCS\s+\[Regular\]/i);
    assert.match(ceRegVsSs.presentation.options[1]?.label ?? "", /\bEM\s+\[Self-Supporting/i);
  }

  // Follow-up saying "same two CEG options under 7.5%" retains CS + EM even if Stage-1 returns UNSPECIFIED scope
  const sameTwoStore = new MentorSessionStore();
  const mockInterp = (json: unknown) => ({
    name: "mock-interp",
    model: "gemini-3.5-flash-lite",
    async interpret() {
      return { rawJson: json, model: "gemini-3.5-flash-lite", inputTokens: 100, outputTokens: 40, latencyMs: 10 };
    },
  });
  await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "p4-ceg-followup",
      language: "en",
      question: "Compare CEG Guindy (1) Regular CSE vs Self-Supporting ECE — what is the difference in what we learn and 2025 Round 1 OC cutoffs?",
    },
    {
      env,
      sessionStore: sameTwoStore,
      adaptiveInterpreter: mockInterp({
        activeTrack: "tnea",
        learnerStage: "deciding",
        primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
        secondaryIntents: [],
        requestedEntities: { collegeCodes: ["1"], ambiguousCollegeAliases: [], branchCodes: ["CS", "EC"] },
        publicFilters: { years: [2025], rounds: ["ROUND_1"] },
        contextReference: "NONE",
        comparisonContextScope: "NAMED_ACTIVE_OPTIONS",
        topicTransition: "CONTINUE",
        clarificationRequirement: { needed: false },
        requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
        responseComplexity: "COMPLEX_TRADEOFF",
        recommendedResponseMode: "DIRECT_VERIFIED",
      }),
    },
  );
  const ceg75Follow = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "p4-ceg-followup",
      language: "en",
      question: "Show the same two CEG options under the 7.5% government school quota for 2025.",
    },
    {
      env,
      sessionStore: sameTwoStore,
      adaptiveInterpreter: mockInterp({
        activeTrack: "tnea",
        learnerStage: "deciding",
        primaryIntent: "HISTORICAL_ADMISSION_QUERY",
        secondaryIntents: [],
        requestedEntities: { collegeCodes: ["1"], ambiguousCollegeAliases: [], branchCodes: [] },
        publicFilters: { quota: "GOVT_SCHOOL_7_5", years: [2025] },
        contextReference: "FOLLOW_UP_MODIFICATION",
        comparisonContextScope: "UNSPECIFIED",
        topicTransition: "CONTINUE",
        clarificationRequirement: { needed: false },
        requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
        responseComplexity: "DIRECT",
        recommendedResponseMode: "DIRECT_VERIFIED",
      }),
    },
  );
  assert.equal(ceg75Follow.presentation?.kind, "comparison_factors");
  if (ceg75Follow.presentation?.kind === "comparison_factors") {
    assert.match(ceg75Follow.presentation.options[0]?.label ?? "", /\bCS\s+\[Regular\]/i);
    assert.match(ceg75Follow.presentation.options[1]?.label ?? "", /\bEM\s+\[Self-Supporting/i);
  }

  // 2. Unresolved institution during Stage-1 failure must clarify instead of broadening into district cutoff rows
  const unresolvedFb = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "p4-unresolved-fb",
      language: "en",
      question: "Vellore la Cauvery Modern College of Technology ku 2025 Round 2 CSE cutoff enna?",
    },
    { env, sessionStore: new MentorSessionStore(), adaptiveInterpreter: failingInterp },
  );
  assert.equal(unresolvedFb.responseStatus, "CLARIFICATION_REQUIRED");
  assert.doesNotMatch(unresolvedFb.reply, /Kingston Engineering College|1520/);

  // 3. Stage-1 bounded transient retry recovers on attempt 2 cleanly within AdaptiveResourceGuard
  let interpCalls = 0;
  const retryInterp = {
    name: "flaky-interp",
    model: "gemini-3.5-flash-lite",
    async interpret() {
      interpCalls += 1;
      if (interpCalls === 1) throw new Error("Gemini interpreter HTTP 503");
      return {
        rawJson: {
          activeTrack: "tnea",
          learnerStage: "deciding",
          primaryIntent: "OFFICIAL_PROCEDURE_OR_ELIGIBILITY",
          secondaryIntents: [],
          requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
          publicFilters: {},
          comparisonContextScope: "NEW_TASK",
          contextReference: "NEW_QUESTION",
          requiredEvidenceTypes: ["OFFICIAL_KNOWLEDGE"],
          recommendedAction: "DIRECT_VERIFIED",
        },
        model: "gemini-3.5-flash-lite",
        inputTokens: 200,
        outputTokens: 60,
        latencyMs: 50,
      };
    },
  };
  const retriedRes = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: "p4-retry",
      language: "ta",
      question: "TNEA Round 1-ல் கிடைத்த சீட்டை Freeze (Confirm) செய்தபிறகு, Round 2-க்கு மாற முடியுமா? முதல் வருடக் கட்டணத்தை எங்கே செலுத்த வேண்டும்?",
    },
    { env, sessionStore: new MentorSessionStore(), adaptiveInterpreter: retryInterp },
  );
  assert.equal(interpCalls, 2);
  assert.equal(retriedRes.adaptiveTelemetry?.interpretation.attempts, 2);
  assert.equal(retriedRes.adaptiveTelemetry?.interpretation.succeeded, 1);
  assert.match(retriedRes.reply, /Accept & Join.*Accept & Upward/i);
  assert.match(retriedRes.reply, /TFC|கல்லூரியில் சேர்ந்து.*கட்டணம்/i);

  // 4. Validator strips verbatim "(Autonomous)" inside official governed college_name before AUTONOMY check,
  // while continuing to block ungrounded standalone autonomy claims.
  const { validateLlmReply, UnsafeModelOutputError } = await import("../../src/mentor/output-validator.ts");
  const bargainPayload = {
    language: "ta" as const,
    student_question: "Mechatronics or EIE in Bargur?",
    selected_offerings: [],
    directory_matches: [
      {
        college_code: "2603",
        college_name: "Government College of Engineering (Autonomous), Bargur",
        district: "Krishnagiri",
        institution_type: "GOVERNMENT",
        matching_branches: ["ME"],
      },
    ],
    branch_overviews: [],
    practical_facts: [],
    candidate_records: [],
    citations: [],
  };
  const safeAuto = validateLlmReply(
    "Government College of Engineering (Autonomous), Bargur - 2603 பட்டியலில் ME உள்ளது.",
    bargainPayload,
  );
  assert.ok(safeAuto.includes("2603"));
  assert.throws(
    () => validateLlmReply("Government College of Engineering (Autonomous), Bargur (2603) is an autonomous college.", bargainPayload),
    (err: unknown) => err instanceof UnsafeModelOutputError && err.category === "INSTITUTIONAL_STATUS",
  );

  // 5. Leading-zero TNEA college code ("0001") and variant modifier token ("SS") in branchCodes sanitize cleanly
  const { scrubSensitiveInputsForLlm, validateAndSanitizeInterpretation } = await import("../../src/mentor/adaptive-orchestration.ts");
  assert.equal(scrubSensitiveInputsForLlm("My TNEA cutoff might be around 135.").scrubbedText, "My TNEA [REDACTED_CUTOFF].");
  const normInterp = validateAndSanitizeInterpretation({
    activeTrack: "tnea",
    learnerStage: "deciding",
    primaryIntent: "COLLEGE_OR_BRANCH_COMPARISON",
    secondaryIntents: [],
    requestedEntities: { collegeCodes: ["0001"], ambiguousCollegeAliases: [], branchCodes: ["CS_SS", "EC_SS", "MH"] },
    publicFilters: {},
    contextReference: "NONE",
    comparisonContextScope: "NAMED_ACTIVE_OPTIONS",
    topicTransition: "NEW_TOPIC",
    clarificationRequirement: { needed: false },
    requiredEvidenceTypes: ["GOVERNED_HISTORICAL_DATA"],
    responseComplexity: "COMPLEX_TRADEOFF",
    recommendedResponseMode: "DIRECT_VERIFIED",
  }, "Compare CEG (1) Regular CSE vs Self-Supporting ECE and Mechatronics");
  assert.equal(normInterp.valid, true);
  assert.deepEqual(normInterp.sanitized.requestedEntities.collegeCodes, ["1"]);
  assert.deepEqual(normInterp.sanitized.requestedEntities.branchCodes, ["CS", "EC", "MZ"]);
});
