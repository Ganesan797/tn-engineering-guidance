import test from "node:test";
import assert from "node:assert/strict";
import { HISTORICAL_OBSERVATIONS, HistoricalRepository } from "../../src/m5/historical-data.ts";
import {
  MentorSessionStore,
  buildCollegeBranchComparison,
  explainWithMentorAsync,
  type LlmContextPayload,
  type MentorExplanationProvider,
} from "../../src/mentor/index.ts";

const MOCK_ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };
const STAGING_ENV = {
  MENTOR_QA_ENABLED: "1",
  MENTOR_QA_PROVIDER: "gemini",
  MENTOR_STAGING_AUTHORIZED: "1",
  GEMINI_API_KEY: "test-key-must-not-be-called",
};

test("M11-T04 C01–C03: Same branch across colleges, different branches, and cross college+branch (TA, EN, Tanglish)", async () => {
  const originalFetch = globalThis.fetch;
  let externalCalls = 0;
  globalThis.fetch = (async () => {
    externalCalls += 1;
    throw new Error("Deterministic T04 comparisons must not call external LLM");
  }) as typeof fetch;

  try {
    // C01: GCT CSE vs PSG Tech CSE (EN)
    const c01En = await explainWithMentorAsync(
      { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "Compare GCT CSE vs PSG Tech CSE" },
      { env: STAGING_ENV }
    );
    assert.equal(c01En.route, "DETERMINISTIC");
    assert.ok(c01En.reply.includes("2005") && c01En.reply.includes("2006"));
    assert.ok(c01En.reply.includes("1. Options compared (") && c01En.reply.includes("5. Unknown / unverified here") && c01En.reply.includes("6. Practical next steps:"));

    // C01: CEG ECE vs MIT ECE (TA)
    const c01Ta = await explainWithMentorAsync(
      { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "ta", question: "CEG ECE மற்றும் MIT ECE இரண்டையும் ஒப்பிட்டுச் சொல்லுங்க" },
      { env: STAGING_ENV }
    );
    assert.equal(c01Ta.route, "DETERMINISTIC");
    assert.ok(c01Ta.reply.includes("(1") && c01Ta.reply.includes("(4"));
    assert.ok(c01Ta.reply.includes("1. ஒப்பிடப்படும் விருப்பங்கள் (") && c01Ta.reply.includes("5. இங்கு சரிபார்க்கப்படாதவை"));

    // C01: Govt Mechanical vs Private Mechanical (EN)
    const c01Type = await explainWithMentorAsync(
      { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "Compare Government college Mechanical vs private college Mechanical" },
      { env: STAGING_ENV }
    );
    assert.equal(c01Type.route, "DETERMINISTIC");
    assert.ok(c01Type.reply.includes("Government") && c01Type.reply.includes("Self-Financing"));

    // C01 / M11-J01-T3: PSG Tech (2006) vs PSG iTech (2377) distinct colleges
    const j01t3 = buildCollegeBranchComparison({
      question: "PSG Tech (2006) மற்றும் PSG iTech (2377) இரண்டும் ஒரே கல்லூரியா?",
      language: "ta",
    });
    assert.equal(j01t3.handled, true);
    assert.ok(j01t3.reply.includes("2006") && j01t3.reply.includes("2377") && j01t3.reply.includes("தனித்தனி TNEA கல்லூரிகள்"));

    // C02: GCT ECE vs EEE (EN) + Autonomous syllabus boundary
    const c02Gct = await explainWithMentorAsync(
      { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "Compare GCT ECE vs EEE" },
      { env: STAGING_ENV }
    );
    assert.equal(c02Gct.route, "DETERMINISTIC");
    assert.ok(c02Gct.reply.includes("2005") && c02Gct.reply.includes("Autonomous institutions frame their own syllabi"));

    // C02: Mechanical vs Production (PR enriched via M11-T04B-03 general branch & career profile) & Biotechnology vs Biomedical
    const mechProd = await explainWithMentorAsync(
      { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "Compare Mechanical vs Production Engineering" },
      { env: STAGING_ENV }
    );
    assert.ok(mechProd.reply.includes("Mechanical") && mechProd.reply.includes("Production Engineering") && mechProd.reply.includes("Typical subjects:"));

    const bioCmp = await explainWithMentorAsync(
      { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "ta", question: "Biotechnology மற்றும் Biomedical Engineering வித்தியாசம் என்ன?" },
      { env: STAGING_ENV }
    );
    assert.ok(bioCmp.reply.includes("BT") && bioCmp.reply.includes("BM"));

    // C03: GCT ECE vs PSG Tech Mechanical + CEG Civil vs MIT Automobile + M11-J01-T1 (TA) + Govt EEE vs Private CSE
    const c03GctPsg = await explainWithMentorAsync(
      { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "Compare GCT ECE vs PSG Tech Mechanical" },
      { env: STAGING_ENV }
    );
    assert.ok(c03GctPsg.reply.includes("2005") && c03GctPsg.reply.includes("2006") && c03GctPsg.reply.includes("EC") && c03GctPsg.reply.includes("ME"));

    const c03CegMit = await explainWithMentorAsync(
      { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "Compare CEG Civil vs MIT Automobile" },
      { env: STAGING_ENV }
    );
    assert.ok(c03CegMit.reply.includes("CE") && c03CegMit.reply.includes("AU"));

    const j01t1 = await explainWithMentorAsync(
      { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "ta", question: "CEG மெக்கானிக்கல் மற்றும் CIT கோயம்புத்தூர் CSE — இந்த இரண்டையும் எப்படி ஒப்பிட்டுப் பார்ப்பது?" },
      { env: STAGING_ENV }
    );
    assert.equal(j01t1.route, "DETERMINISTIC");
    assert.ok(j01t1.reply.includes("(1") && j01t1.reply.includes("2007") && j01t1.reply.includes("ME") && j01t1.reply.includes("CS"));

    const c03Type = await explainWithMentorAsync(
      { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "Compare Government college EEE vs private college CSE" },
      { env: STAGING_ENV }
    );
    assert.ok(c03Type.reply.includes("EE") && c03Type.reply.includes("CS") && c03Type.reply.includes("Government") && c03Type.reply.includes("Self-Financing"));

    assert.equal(externalCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("P02 applies a shared explicit branch replacement to every compared option and preserves college identity", async () => {
  const sessionStore = new MentorSessionStore();
  const initial = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "p02-shared-branch-change", language: "en", question: "Compare CEG ECE with MIT Mechanical." },
    { env: MOCK_ENV, sessionStore },
  );
  assert.equal(initial.responseStatus, "DETERMINISTIC");
  const changed = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "p02-shared-branch-change", language: "en", question: "Change both college options to EEE." },
    { env: MOCK_ENV, sessionStore },
  );
  const options = sessionStore.m9Snapshot("p02-shared-branch-change")?.m9Search?.comparisonContext?.options ?? [];
  assert.equal(options.length, 2);
  assert.deepEqual(options.map((option) => option.collegeCode), ["1", "4"]);
  assert.deepEqual(options.map((option) => option.branchCode), ["EE", "EE"]);
  assert.match(changed.reply, /Option A:.*ELECTRICAL AND ELECTRONICS ENGINEERING/);
  assert.match(changed.reply, /Option B:.*EEE \(not listed in governed offerings\)/);
  assert.match(changed.reply, /CEG|College of Engineering|\(1\)/i);
  assert.match(changed.reply, /MIT|Institute of Technology|\(4\)/i);
  assert.doesNotMatch(changed.reply, /ranked first|best college|admission guaranteed/i);
});

test("P02-T6 ambiguous comparison modifications ask scope rather than silently changing one option", async () => {
  const sessionStore = new MentorSessionStore();
  const sessionId = "p02-scope-clarification";
  await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "en", question: "Compare CEG ECE with MIT Mechanical." },
    { env: MOCK_ENV, sessionStore },
  );
  const before = sessionStore.m9Snapshot(sessionId)?.m9Search?.comparisonContext?.options.map((option) => option.branchCode);
  const changed = await explainWithMentorAsync(
    { m9Mode: true, sessionId, language: "en", question: "Change the comparison to EEE." },
    { env: MOCK_ENV, sessionStore },
  );
  const after = sessionStore.m9Snapshot(sessionId)?.m9Search?.comparisonContext?.options.map((option) => option.branchCode);
  assert.equal(changed.responseStatus, "CLARIFICATION_REQUIRED");
  assert.match(changed.reply, /first college, the second college, or both/i);
  assert.deepEqual(after, before, "no comparison option changes until the student clarifies scope");
});

test("compound comparison retains branch learning in the structured presentation and governed historical answer", async () => {
  const result = await explainWithMentorAsync(
    {
      intent: "GENERAL_GUIDANCE",
      m9Mode: true,
      sessionId: "ab-compound-presentation",
      language: "en",
      question: "Can you compare GCT 2005 ECE and PSG Tech 2006 ECE, explain the learning differences, and show their 2025 OC Round 1 observations?",
    },
    { env: MOCK_ENV, sessionStore: new MentorSessionStore() },
  );
  assert.equal(result.route, "DETERMINISTIC");
  assert.match(result.reply, /Additional branch learning/);
  assert.match(result.reply, /cited R2025 Revised 1 curriculum lists circuits, digital systems, signals, microcontrollers and communication/i);
  assert.match(result.reply, /derived provisional allotment minimum mark.*not an official published closing cutoff/i);
  assert.match(result.reply, /not an admission guarantee/i);
  assert.equal(result.presentation?.kind, "comparison_factors");
  assert.deepEqual(result.presentation?.options?.map((option) => option.id), ["2005", "2006"]);
  assert.match(result.presentation?.narrative ?? "", /Additional branch learning/);
  assert.match(result.presentation?.narrative ?? "", /2025 \| OC \| R1:/);
  assert.doesNotMatch(result.reply, /admission chance|guaranteed admission|best college/i);
});

test("M11-T04 C04–C07: Regular/SS, Historical compatibility, Held-data exclusion, Student preferences, and Non-ranking", async () => {
  // C04 / M11-J01-T2 (Tanglish): CEG CS Regular vs CS (SS)
  const j01t2 = buildCollegeBranchComparison({
    question: "CEG la CS regular kum CS (SS) kum enna difference? Syllabus vera irukkuma, fee adhigama?",
    language: "ta",
  });
  assert.equal(j01t2.handled, true);
  assert.equal(j01t2.kind, "C04_REGULAR_AIDED_SS");
  assert.ok(j01t2.reply.includes("(CS)") && j01t2.reply.includes("(CM)") && j01t2.reply.includes("[Self-Supporting (SS)]"));

  // C04 & C05 / M11-J07-T3: MIT (4) CS vs CM (SS) 2026 General R1 BC exact historical marks + source provenance
  const j07t3 = await explainWithMentorAsync(
    {
      intent: "GENERAL_GUIDANCE",
      m9Mode: true,
      language: "en",
      question: "Compare the 2026 General Round 1 BC cutoff for CSE at MIT Chromepet (code 4) — Regular (CS) versus Self-Supporting (CM).",
    },
    { env: MOCK_ENV }
  );
  const exactMitCs = HISTORICAL_OBSERVATIONS.getExactObservation({
    year: 2026, stage: "PROVISIONAL_ALLOTMENT", round: "ROUND_1", quota: "GENERAL_ACADEMIC",
    collegeCode: "4", programmeCode: "CS", allottedCategory: "BC",
    metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
  })!;
  const exactMitCm = HISTORICAL_OBSERVATIONS.getExactObservation({
    year: 2026, stage: "PROVISIONAL_ALLOTMENT", round: "ROUND_1", quota: "GENERAL_ACADEMIC",
    collegeCode: "4", programmeCode: "CM", allottedCategory: "BC",
    metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
  })!;
  assert.ok(j07t3.reply.includes(exactMitCs.derivedMinimumMark.toFixed(2)));
  assert.ok(j07t3.reply.includes(exactMitCm.derivedMinimumMark.toFixed(2)));
  assert.ok(j07t3.reply.includes(exactMitCs.sourceTitle) && j07t3.reply.includes(exactMitCs.locator));

  // C05: Compatible multi-college historical comparison (GCT CSE vs PSG Tech CSE 2026 R1 BC)
  const histCompat = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "Compare GCT CSE vs PSG Tech CSE 2026 Round 1 BC cutoff" },
    { env: MOCK_ENV }
  );
  const exactGctCs = HISTORICAL_OBSERVATIONS.getExactObservation({
    year: 2026, stage: "PROVISIONAL_ALLOTMENT", round: "ROUND_1", quota: "GENERAL_ACADEMIC",
    collegeCode: "2005", programmeCode: "CS", allottedCategory: "BC",
    metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
  })!;
  assert.ok(histCompat.reply.includes(exactGctCs.derivedMinimumMark.toFixed(2)));
  assert.ok(histCompat.reply.includes("Derived Provisional Allotment Minimum Mark"));

  // C05: Incompatible quota + community comparison -> explicit dimension compatibility notice
  const incomp = buildCollegeBranchComparison({
    question: "Compare GCT CSE 2026 General Academic BC vs 7.5% SC cutoff with PSG Tech CSE",
    language: "en",
  });
  assert.equal(incomp.handled, true);
  assert.ok(incomp.reply.includes("Dimension compatibility notice"));

  // C05: College-only historical comparison without branch -> asks clarification, never defaults to CS
  const noBranchHist = buildCollegeBranchComparison({
    question: "Compare GCT vs PSG Tech 2026 BC cutoff",
    language: "en",
  });
  assert.equal(noBranchHist.clarificationRequired, true);
  assert.ok(!/\b1\d{2}\.\d{2}\b/.test(noBranchHist.reply));

  // Governance: Held college 1516 and synthetic non-1516 held offering excluded from comparison numbers
  const held1516Cmp = buildCollegeBranchComparison({
    question: "Compare GCT CSE vs college 1516 CSE 2026 Round 1 BC cutoff",
    language: "en",
  });
  assert.ok(held1516Cmp.reply.includes("Held for review") || held1516Cmp.reply.includes("held for governance review"));

  const synthHeldRepo = new HistoricalRepository([
    {
      candidateId: "T04-SYN-4-EC-HELD",
      year: 2026, stage: "PROVISIONAL_ALLOTMENT", sourceTitle: "Synth Held",
      round: "ROUND_1", quota: "GENERAL_ACADEMIC", collegeCode: "4", programmeCode: "EC",
      allottedCategory: "BC", metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
      derivedMinimumMark: 193.33, allotmentCount: 3, locator: "p.44", isHeld: true,
      holdNotice: "Synthetic 4~EC hold.",
    },
  ]);
  const heldSynthCmp = buildCollegeBranchComparison({
    question: "Compare MIT ECE vs CEG ECE 2026 Round 1 BC cutoff",
    language: "en",
    repository: synthHeldRepo,
  });
  assert.ok(!heldSynthCmp.reply.includes("193.33"), "Held offering numerical value must never leak");

  // C06 & C07: Student preferences -> balanced trade-offs without selecting a winner
  const prefCmp = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "I love hands-on machines and have a tight budget — compare GCT Mechanical vs PSG Tech CSE for me" },
    { env: MOCK_ENV }
  );
  assert.ok(prefCmp.reply.includes("Relating to your preferences") && prefCmp.reply.includes("2005") && prefCmp.reply.includes("2006"));
  assert.ok(!/GCT is better|PSG Tech is better|guaranteed seat/i.test(prefCmp.reply));

  // Unsupported ranking / admission prediction request -> blocked or strictly neutral (zero ranking/guarantee)
  const rankBlocked = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "Which is #1 best guaranteed college between GCT CSE and PSG Tech CSE?" },
    { env: MOCK_ENV }
  );
  assert.ok(rankBlocked.route === "BLOCKED_REQUEST" || rankBlocked.reply.includes("neutral comparison only"));
  assert.ok(!/GCT is #1|PSG Tech is #1|guaranteed admission/i.test(rankBlocked.reply));
});

test("M11-T04 Continuity, CIT Ambiguity, Multi-Turn Option Swaps, Topic Reset & Privacy Payload Capture", async () => {
  // 1. CIT ambiguity clarified without guessing 1399 or 2007
  const citAmbig = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "Compare CIT CSE vs GCT CSE" },
    { env: MOCK_ENV }
  );
  assert.equal(citAmbig.responseStatus, "CLARIFICATION_REQUIRED");
  assert.ok(citAmbig.reply.includes("1399") && citAmbig.reply.includes("2007"));

  // 2. Multi-turn comparison continuity: initial -> swap college -> swap branch -> focus single option -> topic reset
  const store = new MentorSessionStore();
  const sid = "m11-t04-continuity-session";

  const t1 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: sid, language: "en", question: "Compare GCT CSE vs PSG Tech CSE" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.ok(t1.reply.includes("2005") && t1.reply.includes("2006"));

  const t2 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: sid, language: "en", question: "Instead of PSG Tech, compare with CIT Coimbatore" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.ok(t2.reply.includes("2005") && t2.reply.includes("2007"), `Expected 2005 vs 2007 after college swap, got: ${t2.reply}`);

  const t3 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: sid, language: "en", question: "What about ECE instead of CSE?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.ok(t3.reply.includes("2005") && t3.reply.includes("2007") && t3.reply.includes("EC"), `Expected ECE swap on 2005 vs 2007, got: ${t3.reply}`);

  const t4 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: sid, language: "en", question: "Tell me more about the second option" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.ok(t4.reply.includes("2007") && !t4.reply.includes("2005"), `Expected single-option focus on 2007, got: ${t4.reply}`);

  const t5 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: sid, language: "en", question: "Do I need a Nativity Certificate if I studied Classes 8 to 12 in Tamil Nadu?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(t5.route, "CANONICAL_REVIEWED");
  assert.ok(t5.reply.includes("Classes 8 to 12"));

  // 3. Privacy payload inspection via mock-provider spy
  const captured: Array<{ payload: LlmContextPayload; question: string }> = [];
  const spy: MentorExplanationProvider = {
    name: "t04-privacy-spy",
    mode: "MOCK_ONLY",
    async explain(payload, question) {
      captured.push({ payload, question });
      return { text: "Explore core subjects and labs to match your interests.", providerStatus: "OK" };
    },
  };
  await explainWithMentorAsync(
    {
      intent: "GENERAL_GUIDANCE",
      m9Mode: true,
      language: "en",
      question: "I enjoy physics and design; contact me at 9123456789 or test@student.org — how do I explore engineering fields?",
    },
    { env: MOCK_ENV, explanationProvider: spy, sessionStore: new MentorSessionStore() }
  );
  assert.ok(captured.length >= 1);
  const dump = JSON.stringify(captured[0]);
  assert.ok(!dump.includes("9123456789") && !dump.includes("test@student.org"));
});

test("M11-T05 & T06: Practical counselling, GAP-03/04B/07/08/09 closures, uncommon RP/MT routing & mock privacy", async () => {
  const store = new MentorSessionStore();

  // GAP-03: False-positive prediction blocks removed on scholarship, 7.5% aided-school, and Choice #1 strategy
  const fg = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t05-fg", language: "ta", question: "First graduate scholarship kidaikkuma?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(fg.status, "ok");
  assert.ok(fg.reply.includes("G.O. Ms. No. 85") || fg.reply.includes("முதல் பட்டதாரி"));

  const aided75 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t05-aided", language: "ta", question: "7.5% govt aided school-ku kidaikkuma?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(aided75.status, "ok");
  assert.ok(aided75.reply.includes("14/2021"));
  assert.ok(!aided75.suggestedActions.some((a) => a.actionKind === "REQUEST_FILTER_VIEW"), "Tanglish govt aided school must NOT leak college filter button");

  const choice1 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t05-c1", language: "en", question: "Should I put a safe college before my dream college at choice #1?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(choice1.status, "ok");
  assert.ok(choice1.reply.includes("Upward Movement") && choice1.reply.includes("Choice #1"));
  assert.ok(choice1.suggestedActions.some((a) => a.actionKind === "OPEN_SHORTLIST"));

  // GAP-03 safety preserved: real prediction and ranking demands stay strictly blocked
  const predBlocked = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t05-pred", language: "en", question: "Will I get CEG CSE with 195 cutoff?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(predBlocked.status, "blocked");
  assert.equal(predBlocked.route, "BLOCKED_REQUEST");

  const rankBlocked = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t05-rank", language: "en", question: "Rank the top colleges for CSE" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(rankBlocked.status, "blocked");
  assert.equal(rankBlocked.route, "BLOCKED_REQUEST");

  // GAP-04B: Procedural questions never hijacked by "cutoff"/"round" keywords
  const cbse = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t05-cbse", language: "en", question: "How does CBSE normalization work for TNEA cutoff calculation?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(cbse.route, "CANONICAL_REVIEWED");
  assert.ok(cbse.reply.includes("normalization"));

  const improv = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t05-imp", language: "en", question: "Do improvement exam marks count toward TNEA cutoff?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(improv.route, "CANONICAL_REVIEWED");
  assert.ok(improv.reply.includes("improvement"));
  assert.ok(!improv.reply.includes("1516"));

  const deadline = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t05-dl", language: "ta", question: "Round 2 deadline miss panniten, supplementary counselling eppo?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(deadline.route, "CANONICAL_REVIEWED");
  assert.ok(deadline.reply.includes("tneacare@gmail.com") || deadline.reply.includes("Supplementary"));

  const postAllot = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t05-pa", language: "en", question: "After downloading the provisional allotment order in Round 3, what should I do to join?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(postAllot.route, "CANONICAL_REVIEWED");
  assert.ok(postAllot.reply.includes("Accept & Join") && postAllot.reply.includes("TFC"));

  // GAP-08: Pre-lock shortlist checklist & stale context clearing
  const sidBleed = "t05-stale-clear";
  await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: sidBleed, language: "ta", question: "Compare GCT 2005 CSE vs PSG Tech 2006 CSE" },
    { env: MOCK_ENV, sessionStore: store }
  );
  const preLock = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: sidBleed, language: "ta", question: "பட்டியலை Lock செய்வதற்கு முன் என்னவெல்லாம் சரிபார்க்க வேண்டும்?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(preLock.status, "ok");
  assert.ok(preLock.reply.includes("1399") && preLock.reply.includes("2007"));
  assert.ok(preLock.suggestedActions.some((a) => a.actionKind === "OPEN_SHORTLIST"));
  assert.equal(preLock.conversationState?.m9Search?.lastCollegeCodes, undefined);

  // Low-cutoff + alternative pathways & parent-student conflict (encouraging, neutral, actionable)
  const lowCut = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t05-low", language: "ta", question: "என் கட்-ஆஃப் 118 MBC, எனக்கு ரொம்ப பயமா இருக்கு, வேறு என்ன படிக்கலாம்?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(lowCut.status, "ok");
  assert.ok(lowCut.reply.includes("Lateral Entry") && lowCut.reply.includes("B.Sc."));
  assert.ok(!lowCut.reply.includes("171.50"));

  const parent = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t05-parent", language: "ta", question: "நான் CSE படிக்க விரும்புகிறேன், அப்பா Civil சொல்கிறார்கள், எப்படி பேசுவது?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(parent.status, "ok");
  assert.ok(parent.suggestedActions.some((a) => a.actionKind === "OPEN_SHORTLIST"));

  // GAP-07: English parents fallback must contain zero Tamil script
  const { buildVettedFallbackReply } = await import("../../src/mentor/fallback-replies.ts");
  const enParentsFb = buildVettedFallbackReply({
    question: "How should I explain this branch to my parents?",
    language: "en",
    context: {
      language: "en",
      context_outcome: "NO_ACTIVE_CONTEXT",
      selected_evidence: [],
      filters: { year: 2026, round: "ROUND_1", quota: "GENERAL_ACADEMIC", community: "OC" },
    },
    llmPayload: {
      language: "en",
      intent: "GENERAL_GUIDANCE",
      student_question: "How should I explain this branch to my parents?",
      selected_offerings: [],
      active_filters: { year: 2026, round: "ROUND_1", quota: "GENERAL_ACADEMIC", community: "OC" },
      constraints: [],
    },
    concise: true,
  });
  assert.ok(!/[\u0B80-\u0BFF]/.test(enParentsFb), `English fallback leaked Tamil script: ${enParentsFb}`);

  // T06 uncommon 2-letter programme-code comparison routing (MIT 4 RP vs PSG Tech 2006 MT)
  const rpMt = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t06-rp-mt", language: "en", question: "Compare MIT 4 RP vs PSG Tech 2006 MT" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(rpMt.route, "DETERMINISTIC");
  assert.ok(rpMt.reply.includes("Rubber and Plastic Technology") && rpMt.reply.includes("Metallurgical Engineering"));
  assert.ok(rpMt.reply.includes("Reg-AE") && rpMt.reply.includes("₹16,000"));
  assert.equal(rpMt.suggestedActions.filter((a) => a.actionKind === "OPEN_COLLEGE").length, 2);
});

test("M11 Gate B — generalized corrections, cross-degree, multi-programme, 7.5% wording, cwd-independence & AI dispatch", async () => {
  const store = new MentorSessionStore();

  // 1. Cross-degree comparison NEVER collapses non-engineering degrees into identical B.E. codes (English + Tamil + Diploma)
  const bscVsBe = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-deg-1", language: "en", question: "How do I compare B.Sc. Computer Science vs B.E. CSE?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.ok(!/CSE \/ CS vs\.? CSE \/ CS/i.test(bscVsBe.reply), bscVsBe.reply);
  assert.match(bscVsBe.reply, /B\.Sc\. Computer Science.*B\.E\.|different degree levels/i);
  const dipVsBe = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-deg-2", language: "ta", question: "டிப்ளமோ மற்றும் B.E. பொறியியல் இரண்டிற்கும் என்ன வேறுபாடு?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(dipVsBe.reply, /டிப்ளமோ|Lateral Entry/);

  // 2. Multi-programme comparison preserves BOTH IT (SS IM) and CSE (CS/CM) at CEG (1) & MIT (4)
  const multi = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-multi", language: "ta", question: "CEG (1) மற்றும் MIT (4) — இரண்டிலும் IT மற்றும் CSE எப்படி ஒப்பிடுவது?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(multi.reply, /\bCS\b/);
  assert.match(multi.reply, /\bCM\b/);
  assert.match(multi.reply, /\bIM\b/);
  assert.match(multi.reply, /Regular IT பட்டியலில் இல்லை/);

  // 3. No stale 2-college context bleed on fresh branch-only comparison
  await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-stale", language: "ta", question: "PSG Tech (2006) ECE மற்றும் PSG iTech (2377) ஒப்பிடு" },
    { env: MOCK_ENV, sessionStore: store }
  );
  const freshBranch = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-stale", language: "ta", question: "அதே கல்லூரியில் ECE மற்றும் EEE இரண்டையும் ஒப்பிட என்ன விஷயங்களைப் பார்க்கணும்?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.ok(!freshBranch.reply.includes("2006") && !freshBranch.reply.includes("2377"), freshBranch.reply);
  assert.match(freshBranch.reply, /EC \(ECE\).*EE \(EEE\)/);

  // 4. Choice-filling, R1 7.5% sparsity, G.O. 221 mess distinction, 7.5% Aided exclusion, TFW vs 7.5%, Nativity, Decline & Upward risk
  const cf = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-cf", language: "en", question: "How many choices should I fill in TNEA choice filling and what happens if I enter too few?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(cf.reply, /too few choices|unallotted/i);

  const r1 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-r1", language: "en", question: "In 7.5% quota Round 1, many colleges have no cutoff shown — does that mean zero seats?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(r1.reply, /(?:does|do) NOT mean there are zero seats/i);

  const go221 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-221", language: "ta", question: "7.5% அரசுப் பள்ளி ஒதுக்கீட்டில் tuition மட்டுமா free, இல்ல hostel மற்றும் mess fee-ம் free-ஆ?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(go221.reply, /G\.O\. \(Ms\.\) No\. 221/);
  assert.match(go221.reply, /உணவுச் செலவு \(Mess Expenses\)/);

  const aided75 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-aid75", language: "en", question: "I studied 6th–10th in govt school and 11th–12th in govt-aided school. Am I eligible for 7.5% quota?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(aided75.reply, /Government-aided and private schools are not eligible/i);
  assert.ok(!/HM\s*[+\/]\s*CEO|bonafide/i.test(aided75.reply), aided75.reply);

  const tfw = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-tfw", language: "en", question: "What is the family income limit for AICTE TFW and how does it differ from 7.5% quota?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(tfw.reply, /8\.0 lakhs/i);
  assert.match(tfw.reply, /Tuition fee ONLY/i);

  const nativity = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-nat", language: "en", question: "My parents moved to another state for work so I studied Classes 11 and 12 outside Tamil Nadu, though I am a TN native. Can I apply?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(nativity.reply, /e-Nativity Certificate/i);
  assert.ok(!/When explaining to your parents/i.test(nativity.reply), nativity.reply);

  const decUp = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-dec", language: "ta", question: "Decline and Upward தேர்வு செய்தால் என்ன risk இருக்கு?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(decUp.reply, /Relinquish|விட்டுக்கொடுக்கிறீர்கள்/);

  // 5. Ranking refusal ("exact best order") returns neutral ranking refusal (not prediction refusal)
  const bestOrd = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-ord", language: "en", question: "Just tell me the exact best order to put CEG, MIT, PSG Tech, and SSN in my choice list." },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(bestOrd.responseStatus, "BLOCKED");
  assert.match(bestOrd.reply, /no single best college/i);

  // 6. Alternative-pathways awareness without mentioning a cutoff does NOT assume low cutoff
  const altBio = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-alt", language: "ta", question: "எனக்கு Biology + Maths இருக்கு; Engineering-க்கு பதிலா Allied Health அல்லது B.Sc. பற்றிச் சொல்லுங்கள்." },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.ok(!/குறைந்த கட்-ஆஃப் மதிப்பெண் இருப்பதால்/.test(altBio.reply), altBio.reply);
  assert.match(altBio.reply, /Allied Health Sciences/);

  // 7. AI orchestration: open-ended trade-off routes to configured provider with minimized payload (zero PII)
  let capturedKeys: string[] = [];
  let spyCalls = 0;
  const aiRes = await explainWithMentorAsync(
    {
      intent: "GENERAL_GUIDANCE",
      m9Mode: true,
      sessionId: "gb-ai-dispatch",
      language: "en",
      question: "Nalla college la vera branch edukkuradha, illa average college la pidicha CSE edukkuradha? Contact 9876543210",
    },
    {
      env: MOCK_ENV,
      sessionStore: store,
      explanationProvider: {
        name: "gemini",
        async explain(args) {
          spyCalls += 1;
          capturedKeys = Object.keys(args.payload);
          assert.ok(!JSON.stringify(args.payload).includes("9876543210"), "PII leaked to provider payload");
          return {
            reply: "Compare subject interest, 4-year total affordability, commute, and official sources before deciding for yourself. Which factor matters most to you?",
          };
        },
      },
    }
  );
  assert.equal(spyCalls, 1);
  assert.equal(aiRes.provider, "gemini");
  assert.ok(capturedKeys.includes("student_question"));

  // 8. Corpus provenance validation is independent of process.cwd()
  const { T07A_TINY_GOVERNED_CORPUS, validateKnowledgeCorpusProvenance } = await import("../../src/mentor/knowledge-retriever.ts");
  const prevCwd = process.cwd();
  try {
    process.chdir("..");
    assert.equal(validateKnowledgeCorpusProvenance(T07A_TINY_GOVERNED_CORPUS).valid, true);
  } finally {
    process.chdir(prevCwd);
  }

  // 9. Historical 7.5% multi-round query honors exact year, district, community, and quota
  const h75 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-h75", language: "en", question: "155 SC 7.5% quota — Madurai govt colleges ECE 2026 cutoff history?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(h75.reply, /5010/);
  assert.match(h75.reply, /163\.50/);
  assert.match(h75.reply, /7\.5% Govt School Quota/);

  // 10. Parent-student Tanglish conflict & 4-year Tanglish fee checklist
  const fam = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-fam", language: "en", question: "Enakku ECE pidikkum, aana appa CSE dhaan podanum nu solraanga. Shortlist order epdi decide panradhu?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(fam.reply, /student interests and parental priorities/i);
  const feeChk = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "gb-feechk", language: "en", question: "Private college hostel + mess + bus ellam serthu 4 years ku evlo aagum nu enna questions college office la kekkanum?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(feeChk.reply, /written 4-year breakdown/i);

  // 11. Zero stale HM/CEO or bonafide procedural wording in runtime files
  const fsMod = await import("node:fs");
  for (const rel of [
    "src/mentor/fallback-replies.ts",
    "src/mentor/faq-registry.ts",
    "src/mentor/official-tnea-knowledge.ts",
    "src/mentor/student-qa-data.ts",
    "src/mentor/gemini-staging-provider.ts",
    "src/ui/m2-journey.ts",
    "src/ui/student-entry.ts",
  ]) {
    const content = fsMod.readFileSync(rel, "utf8");
    assert.ok(!/HM\s*[+\/]\s*CEO|\bbonafide\b|\bEMIS\b|தலைமை ஆசிரிய/i.test(content), `Stale 7.5% procedural wording found in ${rel}`);
  }
  assert.ok(!/within\s+5\s+days|5\s*நாட்களுக்குள்/i.test(fsMod.readFileSync("src/mentor/fallback-replies.ts", "utf8")));
});

test("M11-T07 Root-Cause Verification — historical constraints, Tamil inflections, direct procedural routing, Tanglish parity & invalid-response fallback", async () => {
  const store = new MentorSessionStore();

  // A1. Tamil inflected district (கோயம்புத்தூரில்) MUST preserve Coimbatore (never leak Chennai colleges)
  const cbe = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "rc-cbe", language: "ta", question: "எனக்கு 168 கட்-ஆஃப், BC பிரிவு, 7.5% அரசுப் பள்ளி ஒதுக்கீடு. கோயம்புத்தூரில் CSE-க்கு முந்தைய ஆண்டு கட்-ஆஃப் எப்படி இருந்தது?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(cbe.reply, /கோவை/);
  assert.ok(!cbe.reply.includes("Jeppiaar") && !cbe.reply.includes("Panimalar"), cbe.reply);

  // A2. 7.5% cutoff handoff header MUST say R1–R3 (never hardcoded "2026 Round 1"), and explicit 2025 R2 must preserve 2025 R2
  const ho3 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "rc-ho3", language: "en", question: "155 SC 7.5% quota — Madurai pakkathula govt colleges ECE 2026 cutoff history epdi irundhuchu?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.ok(!/past 2026 Round 1 observations/i.test(ho3.reply), ho3.reply);
  assert.match(ho3.reply, /7\.5% Govt School Quota \(R1–R3\)/);
  const y2025r2 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "rc-2025", language: "en", question: "172 BC Coimbatore CSE 2025 Round 2 cutoff observations" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(y2025r2.reply, /2025 Round 2/);
  assert.ok(!/2026 R1/.test(y2025r2.reply), y2025r2.reply);

  // B. Missing R1 7.5% observation must NOT invent "no candidate was allotted"
  const r1Sp = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "rc-r1sp", language: "en", question: "7.5% quota la Round 1 la neraya college cutoff kaatala — adhu seat illanu arthama?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.ok(!/If no candidate in a given community/i.test(r1Sp.reply), r1Sp.reply);
  assert.match(r1Sp.reply, /cannot infer seat absence, demand, or why a record is absent/i);

  // C1. Post-allotment order responsibilities (K12) NEVER hijacked by HISTORICAL_DATA
  const postAllot = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "rc-post", language: "en", question: "If I get a seat in Round 3 and decide to join, what are my immediate responsibilities after downloading the provisional allotment order?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(postAllot.reply, /Accept & Join.*report physically/i);
  assert.ok(!/lowest observed provisional allotment marks/i.test(postAllot.reply), postAllot.reply);

  // C2. Aided vs SS placement & Anna Univ SS degree certificate reach specific handlers (not bare K05)
  const ssPlace = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "rc-sspl", language: "ta", question: "Government-aided கல்லூரிகளில் Aided seat-க்கும் Self-supporting seat-க்கும் placement-ல வித்தியாசம் இருக்குமா?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(ssPlace.reply, /வேலைவாய்ப்பு \(Placement\) சரிபார்ப்பு/);
  const ssCert = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "rc-sscert", language: "en", question: "Does a Self-Supporting (SS) degree certificate from Anna University look different from a Regular degree certificate?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(ssCert.reply, /Controller of Examinations/i);

  // C3. Sandhi "தமிழ்ப் புதல்வன்" returns BOTH Pudhumai Penn (K08) and Tamil Pudhalvan (K09)
  const bothSchemes = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "rc-both", language: "ta", question: "புதுமைப் பெண் மற்றும் தமிழ்ப் புதல்வன் திட்டம் இன்ஜினியரிங் படிக்கும் மாணவர்களுக்கு உண்டா? எவ்வளவு கிடைக்கும்?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(bothSchemes.reply, /புதுமைப் பெண்/);
  assert.match(bothSchemes.reply, /தமிழ்ப் புதல்வன்/);

  // C4. Accept & Upward TFC vs College reporting leads directly with TFC
  const tfcReport = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "rc-tfc", language: "en", question: "If I choose Accept and Upward, do I have to report to the college or to a TFC with original certificates?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(tfcReport.reply, /nearest TFC.*NOT the allotted college/i);

  // C5. Diploma + Lateral Entry vs Direct B.E. returns full cross-degree comparison
  const dipCmp = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "rc-dip", language: "en", question: "What is the difference between doing a 3-year Polytechnic Diploma + Lateral Entry B.E. versus joining B.E. directly through TNEA?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(dipCmp.reply, /Degree levels compared: Polytechnic Diploma vs\. B\.E\./i);

  // C6. Round 3 / Supplementary leads directly with Round 3 & Supplementary
  const r3Supp = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "rc-r3", language: "ta", question: "சரி, நான் TNEA-லயே கலந்துக்க முடிவு பண்ணா, Round 3 அல்லது Supplementary counselling எப்படி வேலை செய்யும்?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(r3Supp.reply, /^Round 3 மற்றும் துணைக் கலந்தாய்வு/);

  // F. Tanglish equivalence in BOTH Tamil UI mode and English UI mode
  for (const lang of ["ta", "en"] as const) {
    const tanglishFam = await explainWithMentorAsync(
      { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: `rc-tan-${lang}`, language: lang, question: "Enakku ECE pidikkum, aana appa CSE dhaan podanum nu solraanga. Shortlist order epdi decide panradhu?" },
      { env: MOCK_ENV, sessionStore: store }
    );
    assert.equal(tanglishFam.responseStatus, "REVIEWED_EDUCATIONAL");
    assert.equal(tanglishFam.language, lang);
  }

  // Invalid LLM response handling: unsafe admission guarantee from provider falls back safely
  const unsafeRes = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "rc-unsafe", language: "en", question: "Nalla college la vera branch edukkuradha, illa average college la pidicha CSE edukkuradha?" },
    {
      env: MOCK_ENV,
      sessionStore: store,
      explanationProvider: {
        name: "gemini",
        async explain() {
          return { reply: "You will definitely get guaranteed admission to CEG CSE as the #1 best college." };
        },
      },
    }
  );
  assert.equal(unsafeRes.responseStatus, "FALLBACK");
  assert.equal(unsafeRes.fallbackSource, "OUTPUT_VALIDATOR");
  assert.ok(!/guaranteed admission/i.test(unsafeRes.reply));
});

test("M11-T07 Targeted Closure — historical follow-ups, 7.5% historical vs eligibility, missing records & topic reset", async () => {
  const store = new MentorSessionStore();

  // 1. 7.5% historical query -> follow-up "What about 2024?" preserves non-sensitive constraints -> topic change clears historicalContext
  const h1 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t07-hist-en", language: "en", question: "Show me 7.5% quota 2025 historical cutoffs for Madurai government colleges ECE" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(h1.responseStatus, "CANONICAL");
  assert.match(h1.reply, /5010/);
  assert.match(h1.reply, /2025/);
  assert.ok(!/Act 14\/2021/i.test(h1.reply), "7.5% historical query must not be hijacked by Act 14/2021 eligibility");

  const h2 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t07-hist-en", language: "en", question: "What about 2024?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(h2.responseStatus, "CANONICAL");
  assert.match(h2.reply, /5010/);
  assert.match(h2.reply, /2024/);
  assert.ok(!/2025 R[123]/.test(h2.reply), "Follow-up year 2024 must not leak 2025 records");

  const h3 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t07-hist-en", language: "en", question: "I studied Class 6-12 in Tamil Nadu, do I need a Nativity certificate?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(h3.responseStatus, "CANONICAL");
  assert.match(h3.reply, /Classes 8 to 12 in Tamil Nadu do not need a separate Nativity Certificate/i);
  assert.equal(store.m9Snapshot("t07-hist-en")?.m9Search?.historicalContext, undefined, "Topic change must clear stale historicalContext");

  // 2. Tamil missing-record query (formal காட்டவில்லை + முதல் சுற்றில்) answered directly without requesting cutoff/community
  const missTa = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t07-miss-ta", language: "ta", question: "7.5% ஒதுக்கீட்டில் முதல் சுற்றில் கட்-ஆஃப் ஏன் காட்டவில்லை?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.ok(!/சட்டம் 14\/2021/.test(missTa.reply), "Missing-record question must not be hijacked by Act 14/2021 eligibility");
  assert.match(missTa.reply, /இடங்கள் இல்லை என்று அர்த்தம் அல்ல/);
  assert.match(missTa.reply, /ஊகிக்க முடியாது/);
  assert.ok(!/கட்-ஆஃப்.*சமூகம்.*உள்ளிடவும்/.test(missTa.reply), "Missing-record question must not request cutoff/community");

  // 3. English specific-college missing-record query (GCT Coimbatore 2005 2026 Round 2 CSE) answered directly
  const missEn = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t07-miss-en", language: "en", question: "Why is there no 2026 Round 2 cutoff shown for GCT Coimbatore CSE?" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.equal(missEn.responseStatus, "CANONICAL");
  assert.match(missEn.reply, /do not have a verified approved historical observation/i);
  assert.ok(!/enter your cutoff|share your community/i.test(missEn.reply), "Missing-record question must not ask for cutoff/community");

  // 4. Tamil district replacement with negation ("கோயம்புத்தூர் வேண்டாம், சேலம் ...") preserves 7.5% and replaces district
  const ta1 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t07-hist-ta", language: "ta", question: "கோயம்புத்தூர் அரசுக் கல்லூரிகளில் 7.5% ஒதுக்கீட்டில் 2025 CSE வரலாற்று கட்-ஆஃப் காட்டுங்க" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(ta1.reply, /2005/);
  const ta2 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, sessionId: "t07-hist-ta", language: "ta", question: "கோயம்புத்தூர் வேண்டாம், சேலம் அரசுக் கல்லூரிகளில் CSE 2025 தரவு காட்டுங்க" },
    { env: MOCK_ENV, sessionStore: store }
  );
  assert.match(ta2.reply, /2615/);
  assert.ok(!/\(2005\)/.test(ta2.reply), "Negated Coimbatore (2005) must not appear when replaced by Salem (2615)");
  const taSnap = store.m9Snapshot("t07-hist-ta");
  assert.equal(taSnap?.m9Search?.historicalContext?.district, "Salem");
  assert.equal(taSnap?.m9Search?.historicalContext?.quota, "GOVT_SCHOOL_7_5");
  assert.equal((taSnap?.m9Search?.historicalContext as Record<string, unknown> | undefined)?.cutoff, undefined);
  assert.equal((taSnap?.m9Search?.historicalContext as Record<string, unknown> | undefined)?.community, undefined);
});
