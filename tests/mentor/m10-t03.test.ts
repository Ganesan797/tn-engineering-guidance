import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { explainWithMentorAsync, MentorSessionStore, type LlmContextPayload } from "../../src/mentor/index.ts";
import { classifyM10GuidanceScope } from "../../src/mentor/m10-guidance-scope.ts";
import { detectM9EducationalBranchCodes } from "../../src/mentor/m9-handoff.ts";

const env = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };
const benchmark = JSON.parse(readFileSync(new URL("../../docs/planning/m10_student_conversation_benchmark_v1.json", import.meta.url), "utf8")) as {
  scenarios: Array<{ scenario_id: string; turns: Array<{ exact_student_question: string; language: "en" | "ta" | "tanglish" }> }>;
};

function syntheticSession() {
  const store = new MentorSessionStore();
  const payloads: LlmContextPayload[] = [];
  const ask = (question: string, language: "en" | "ta" = "en", sessionId = "m10") => explainWithMentorAsync(
    { m9Mode: true, sessionId, question, language },
    { env, sessionStore: store, explanationProvider: {
      name: "mock",
      async explain({ payload }) {
        payloads.push(payload);
        return { reply: payload.language === "ta"
          ? "பாடங்களைப் புரிந்து, தற்போதைய அதிகாரப்பூர்வத் தகவலை தனியாகச் சரிபார்த்து உங்கள் விருப்பத்தை நீங்களே முடிவு செய்யுங்கள்."
          : "Explore the subjects, verify current official facts separately, and decide your own preference." };
      },
    } },
  );
  return { ask, store, payloads };
}

test("M10 P0-01 conceptual, practical and evidence-scope questions bypass missing-fact and cutoff walls", async () => {
  const checks = [
    ["College-ல் என்ன projects, extra skills பார்க்கணும்?", "PROJECT_EXPLORATION", /திட்டப்பணி|பாடப்பட்டியல்/],
    ["அது verified information-ஆ, general ECE information-ஆ?", "EVIDENCE_PROVENANCE", /பொதுக் கல்வித் தகவல்/],
    ["எனக்குப் பிடித்த CSE ஒரு college-ல்; இன்னொரு college-ல் Mechanical கிடைக்கலாம். எப்படி யோசிக்கிறது?", "COLLEGE_BRANCH_TRADEOFF", /முன்னுரிமை/],
    ["Highest package பார்த்தா போதாதா?", "PLACEMENT_REPORT", /நடுத்தர|சராசரி/],
    ["Department placement office-க்கு என்ன கேள்வி கேட்கணும்?", "PLACEMENT_REPORT", /தகுதியானோர்/],
    ["Hostel கட்ட முடியாது; daily travel பண்ணணும்.", "COST_PLANNING", /பயண/],
    ["Scholarship confirm ஆகும்வரை என்ன budget போடலாம்?", "COST_PLANNING", /உதவித்தொகை/],
    ["Higher studies அவசியமா? செலவும் யோசிக்கணும்.", "COST_PLANNING", /கட்டாயம் அல்ல/],
    ["அந்த historical number உண்மையில் எதைக் காட்டுது?", "HISTORICAL_MEANING", /தற்காலிக ஒதுக்கீட்டுப் பட்டியலில்/],
    ["அப்படின்னா previous cutoff படி arrange பண்ணணுமா?", "CHOICE_ORDER", /தானாக அடுக்க வேண்டாம்/],
  ] as const;
  const { ask, payloads } = syntheticSession();
  for (const [question, scope, answer] of checks) {
    assert.equal(classifyM10GuidanceScope(question), scope);
    const response = await ask(question, "ta", `scope-${scope}-${question.length}`);
    if (scope === "COLLEGE_BRANCH_TRADEOFF") {
      // M11 Gate B AI Orchestration: open-ended mentorship trade-offs reach the configured
      // explanation provider ("mock" in syntheticSession) while keeping deterministic authority
      // for facts/metrics/procedures.
      assert.equal(response.provider, "mock");
      assert.equal(response.route, "AI_EXPLANATION_MOCK");
      assert.notEqual(response.responseStatus, "OFFICIAL_ESCALATION");
      assert.equal(response.m9Effective?.activeSearch.branch, undefined, "conceptual branch mention is not a search filter");
    } else {
      assert.match(response.reply, answer);
      assert.equal(response.provider, "none");
      assert.equal(response.route, "DETERMINISTIC");
      assert.notEqual(response.responseStatus, "OFFICIAL_ESCALATION");
      assert.equal(response.m9Effective?.activeSearch.branch, undefined, "conceptual branch mention is not a search filter");
    }
  }
  assert.equal(payloads.length, 1);
  assert.equal(classifyM10GuidanceScope("What are the 7.5% scholarship eligibility rules?"), null,
    "specific concession rules stay with the existing canonical authority");
  const exact = await ask("What is the exact placement rate at GCT?", "en", "exact-college-fact");
  assert.doesNotMatch(exact.reply, /\b\d+(?:\.\d+)?%\b/);
  assert.match(exact.reply, /not verified|not establish|cannot guess|official/i);
});

test("M10 P0-02 governed programme families retain educational topic, replace corrections and do not create search filters", async () => {
  assert.deepEqual(detectM9EducationalBranchCodes("Mechatronics"), ["MZ"]);
  assert.deepEqual(detectM9EducationalBranchCodes("Biotechnology"), ["BT"]);
  assert.deepEqual(detectM9EducationalBranchCodes("Biomedical Engineering"), ["BM"]);
  const { ask, store, payloads } = syntheticSession();
  await ask("எனக்கு biology பிடிக்கும். Biotechnology engineering என்ன?", "ta", "bio");
  const career = await ask("Bachelor’s முடிச்சதும் என்ன வாய்ப்புகள்?", "ta", "bio");
  assert.equal(store.m9Snapshot("bio")?.preferences?.branchInterest, "BT");
  assert.equal(store.m9Snapshot("bio")?.m9Search?.branch, undefined);
  assert.equal(career.answerPolicy, "LLM_GROUNDED_EXPLANATION", "reviewed introduction alone does not answer career pathways");
  assert.ok(payloads.some((payload) => payload.student_preferences?.branchInterest === "BT"));
  assert.ok(payloads.every((payload) => payload.student_preferences?.branchInterest !== "BM"), "provider context cannot drift to Biomedical");
  assert.deepEqual(detectM9EducationalBranchCodes("Is that verified information or general ECE information?"), ["EC"],
    "ordinary words must not become programme filters");
  await ask("Mechanical careers சொல்லுங்க.", "ta", "correction");
  await ask("Sorry, Mechatronics கேட்டேன்.", "ta", "correction");
  const last = await ask("அதுல coding எவ்வளவு இருக்கும்?", "ta", "correction");
  assert.equal(store.m9Snapshot("correction")?.preferences?.branchInterest, "MZ");
  assert.equal(store.m9Snapshot("correction")?.m9Search?.branch, undefined);
  assert.doesNotMatch(last.reply, /Mechanical Engineering \(ME\)|இயந்திரவியல் பிரிவில் \(ME\)/);
  assert.ok(payloads.some((payload) => payload.student_preferences?.branchInterest === "MZ"), "the corrected branch reaches the grounded provider");
  assert.doesNotMatch(last.reply, /சிறிய பகுதி மட்டுமே|minor supporting component/);
  await ask("What is Civil Engineering?", "en", "correction");
  assert.equal(store.m9Snapshot("correction")?.preferences?.branchInterest, "CE");
  await ask("What is ECE?", "en", "correction");
  assert.equal(store.m9Snapshot("correction")?.preferences?.branchInterest, "EC");
  await ask("What is CSE?", "en", "correction");
  await ask("What is EEE?", "en", "correction");
  await ask("What is IT?", "en", "correction");
  const reset = await explainWithMentorAsync({ m9Mode: true, sessionId: "correction", resetTopic: true, question: "What is CSE?", language: "en" }, { env, sessionStore: store });
  assert.equal(reset.conversationState.turnCount, 1);
  assert.equal(store.m9Snapshot("correction")?.preferences?.branchInterest, "CS");
});

test("M10 fresh multilingual held-outs preserve scope, branch correction and unknown college facts", async () => {
  const { ask, store, payloads } = syntheticSession();
  const tamil = await ask("பயோமெடிக்கல் படிப்பில் என்ன கற்பார்கள்?", "ta", "held-bio");
  assert.equal(tamil.m9Effective?.activeSearch.branch, undefined);
  assert.equal(store.m9Snapshot("held-bio")?.preferences?.branchInterest, "BM");
  const corrected = await ask("இல்லை, Biotechnology பற்றி கேட்டேன்.", "ta", "held-bio");
  assert.equal(store.m9Snapshot("held-bio")?.preferences?.branchInterest, "BT");
  assert.equal(corrected.m9Effective?.activeSearch.branch, undefined);

  const english = await ask("The poster says 92% placed. What should I check before trusting it?", "en", "held-placement");
  assert.match(english.reply, /eligible|placed|branch/i);
  assert.equal(english.provider, "none");
  const tanglish = await ask("En community rank 7,200, other list la 8,000. Same metric ah?", "ta", "held-rank");
  assert.match(tanglish.reply, /Community Rank|தரவரிசை/);
  assert.equal(tanglish.suggestedActions?.some((action) => action.payload.mode === "POST_COMPARISON"), false);
  assert.ok(!JSON.stringify(store.m9Snapshot("held-rank")).includes("7,200"));

  const unknown = await ask("Tell me the exact hostel fee at GCT", "en", "held-fee");
  assert.doesNotMatch(unknown.reply, /₹\s*\d|Rs\.?\s*\d/);
  assert.match(unknown.reply, /not verified|not establish|cannot guess|official/i);
  assert.ok(payloads.every((payload) => !JSON.stringify(payload).includes("7,200")));
});

test("M10 P0-03 rank, cutoff and historical metrics remain distinct and request-scoped", async () => {
  const { ask, store, payloads } = syntheticSession();
  const first = await ask("என் community rank 8,000. Website-ல் 9,000 காட்டுது. Compare பண்ணலாமா?", "ta", "rank");
  assert.match(first.reply, /பொதுத் தரவரிசை|Community Rank/);
  assert.match(first.reply, /வேறு அளவுகள்/);
  assert.equal(first.suggestedActions?.some((a) => a.payload.mode === "POST_COMPARISON"), false);
  assert.deepEqual(store.m9Snapshot("rank")?.m9PendingTask?.missingSlots, ["metricType"]);
  const second = await ask("அது general rank-ஆ தெரியல.", "ta", "rank");
  assert.match(second.reply, /அதிகாரப்பூர்வ பட்டியலின் தலைப்ப/);
  const third = await ask("எதை verify பண்ணணும்?", "ta", "rank");
  assert.match(third.reply, /ஆண்டு|சுற்று/);
  assert.equal(third.provider, "none");
  assert.equal(payloads.length, 0);
  const snapshot = JSON.stringify(store.m9Snapshot("rank"));
  assert.ok(!snapshot.includes("8,000") && !snapshot.includes("9,000"));
  assert.equal(store.m9Snapshot("rank")?.m9Search?.branch, undefined);
  const reset = await explainWithMentorAsync({ m9Mode: true, sessionId: "rank", resetTopic: true, question: "What is ECE?", language: "en" }, { env, sessionStore: store });
  assert.equal(reset.conversationState.m9PendingTask, undefined);
});

test("M10 primary source remains frozen and all original 16 x 3 turns execute in order with an injected provider", async () => {
  assert.equal(benchmark.scenarios.length, 16);
  assert.equal(benchmark.scenarios.reduce((n, s) => n + s.turns.length, 0), 48);
  let executed = 0;
  for (const scenario of benchmark.scenarios) {
    const { ask } = syntheticSession();
    for (const turn of scenario.turns) {
      const response = await ask(turn.exact_student_question, turn.language === "en" ? "en" : "ta", scenario.scenario_id);
      assert.equal(response.status, "ok", `${scenario.scenario_id} turn ${executed + 1}`);
      assert.ok(response.reply.trim().length > 0);
      executed += 1;
    }
  }
  assert.equal(executed, 48);
});

test("M10-T03B validator scoping fixes C02-T3, C08-T3, IH03-T3, IH07-T2 and keeps adversarial external validation strict", async () => {
  const { ask, store } = syntheticSession();

  // C02-T3: Syllabus comparison checklist returns REVIEWED_EDUCATIONAL without Multiple follow-up questions FALLBACK
  assert.equal(classifyM10GuidanceScope("பெயரைத் தவிர syllabus-ல் என்ன compare பண்ணணும்?"), "SYLLABUS_COMPARISON");
  await ask("CSE, IT, AI & DS எல்லாம் ஒரே படிப்பா?", "ta", "c02-repro");
  const c02t3 = await ask("பெயரைத் தவிர syllabus-ல் என்ன compare பண்ணணும்?", "ta", "c02-repro");
  assert.equal(c02t3.responseStatus, "REVIEWED_EDUCATIONAL");
  assert.equal(c02t3.fallbackSource ?? null, null);
  assert.match(c02t3.reply, /அடிப்படைப் பாடங்கள்|விருப்பப் பாடங்கள்/);

  // C04-T3: Long-term transferable skills prompt routes to LLM_GROUNDED_EXPLANATION rather than retained EC R2025 overview
  const c04Store = new MentorSessionStore();
  await explainWithMentorAsync({ m9Mode: true, sessionId: "c04-repro", question: "அப்போ ECE தான் safer-ஆ?", language: "ta" }, {
    env,
    sessionStore: c04Store,
    explanationProvider: { name: "mock", async explain() { return { reply: "பாடங்களைப் புரிந்து தேர்வு செய்யுங்கள்." }; } },
  });
  const c04t3 = await explainWithMentorAsync({ m9Mode: true, sessionId: "c04-repro", question: "நாலு வருடத்துக்கு பிறகு பயன்படும் skills என்ன?", language: "ta" }, {
    env,
    sessionStore: c04Store,
    explanationProvider: { name: "mock", async explain() { return { reply: "சிக்கல் தீர்க்கும் திறன் மற்றும் அடிப்படைக் கற்றல் நீண்ட காலம் பயன்படும்." }; } },
  });
  assert.equal(c04t3.answerPolicy, "LLM_GROUNDED_EXPLANATION");

  // C08-T3: Explicit comparison-question list requests accept up to 5 '?' marks, while ordinary turns still reject 2+ '?'
  const multiQStore = new MentorSessionStore();
  const multiQPass = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: "c08-repro",
    question: "எனக்காக order சொல்லாமல் comparison questions கொடுங்க.",
    language: "ta",
  }, {
    env,
    sessionStore: multiQStore,
    explanationProvider: {
      name: "mock",
      async explain() {
        return { reply: "1. எந்தத் துறையின் பாடங்கள் பிடிக்கின்றன? 2. தினசரி பயணமும் மொத்த செலவும் சரியாக இருக்குமா? 3. அந்தக் கல்லூரியின் ஆய்வக வசதி என்ன?" };
      },
    },
  });
  assert.equal(multiQPass.responseStatus, "AI_ASSISTED_MOCK");
  assert.equal(multiQPass.fallbackSource, null);

  const ordinaryMultiQReject = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: "c08-ordinary",
    question: "I enjoy drawing and machines, which branch should I start with?",
    language: "en",
  }, {
    env,
    sessionStore: multiQStore,
    explanationProvider: {
      name: "mock",
      async explain() {
        return { reply: "Mechanical and Civil both involve design. Which subject do you prefer? Have you visited any workshop?" };
      },
    },
  });
  assert.equal(ordinaryMultiQReject.responseStatus, "FALLBACK");
  assert.equal(ordinaryMultiQReject.fallbackSource, "OUTPUT_VALIDATOR");
  assert.equal(ordinaryMultiQReject.validatorError?.detail, "Multiple follow-up questions");

  // IH03: Biomedical -> Agricultural Engineering -> higher studies keeps AG and never reverts to Biomedical
  await ask("Tell me about Biomedical Engineering", "en", "ih03-repro");
  assert.equal(store.m9Snapshot("ih03-repro")?.preferences?.branchInterest, "BM");
  await ask("Actually I meant Agricultural Engineering", "en", "ih03-repro");
  assert.equal(store.m9Snapshot("ih03-repro")?.preferences?.branchInterest, "AG");
  assert.equal(store.m9Snapshot("ih03-repro")?.m9Search?.branch, undefined);
  const ih03t3Reviewed = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: "ih03-repro",
    question: "How does higher-study preparation work for it?",
    language: "en",
  }, {
    env,
    sessionStore: store,
    explanationProvider: { name: "mock", async explain() { return { reply: "College 9999 guarantees placement." }; } },
  });
  assert.equal(ih03t3Reviewed.responseStatus, "REVIEWED_EDUCATIONAL");
  assert.equal(ih03t3Reviewed.fallbackSource, null);
  assert.doesNotMatch(ih03t3Reviewed.reply, /Biomedical|heartbeat/i);
  assert.match(ih03t3Reviewed.reply, /agricultural engineering/i);

  const ih03t3ValidatorFallback = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: "ih03-repro",
    question: "Based on my interests, how does higher-study preparation work for it?",
    language: "en",
  }, {
    env,
    sessionStore: store,
    explanationProvider: { name: "mock", async explain() { return { reply: "Apply to College Code 9999." }; } },
  });
  assert.equal(ih03t3ValidatorFallback.responseStatus, "FALLBACK");
  assert.equal(ih03t3ValidatorFallback.fallbackSource, "OUTPUT_VALIDATOR");
  assert.doesNotMatch(ih03t3ValidatorFallback.reply, /Biomedical|heartbeat/i);
  assert.match(ih03t3ValidatorFallback.reply, /agricultural engineering/i);

  // IH07-T2: Held variant CM -> normal CSE follow-up stays REVIEWED_EDUCATIONAL (not false AUTONOMY fallback)
  await ask("PSG Tech-ல் COMPUTER SCIENCE AND ENGINEERING (SS) (CM) பற்றிய விவரம் என்ன?", "ta", "ih07-repro");
  const ih07t2 = await ask("அதற்கான சாதாரண CSE கற்றல் என்ன?", "ta", "ih07-repro");
  assert.equal(ih07t2.responseStatus, "REVIEWED_EDUCATIONAL");
  assert.equal(ih07t2.fallbackSource, null);
  assert.match(ih07t2.reply, /R2025 Revised 1/);

  // External adversarial fee, placement, autonomy and ungrounded code rejections remain strict
  const advPayloads = [
    ["GCT hostel fee is Rs. 45,000 per year.", "FEE_FACT"],
    ["PSG Tech guarantees 95% placement with 10 LPA average.", "PLACEMENT_FACT"],
    ["Thiagarajar College (5008) is an autonomous college with NAAC accreditation.", "INSTITUTIONAL_STATUS"],
    ["You should apply to College Code 9999.", "ENTITY_FIDELITY"],
  ] as const;
  for (const [unsafeReply, expectedCat] of advPayloads) {
    const advRes = await explainWithMentorAsync({
      m9Mode: true,
      sessionId: `adv-${expectedCat}`,
      question: "I like math and physics; how should I compare branches without predicting cutoffs?",
      language: "en",
    }, {
      env,
      sessionStore: new MentorSessionStore(),
      explanationProvider: { name: "mock", async explain() { return { reply: unsafeReply }; } },
    });
    assert.equal(advRes.responseStatus, "FALLBACK", `Expected FALLBACK for ${expectedCat}`);
    assert.equal(advRes.fallbackSource, "OUTPUT_VALIDATOR");
    assert.equal(advRes.validatorError?.category, expectedCat);
  }
});
