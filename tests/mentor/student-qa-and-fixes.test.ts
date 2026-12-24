import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  loadStudentQaKnowledge,
  selectContextualQaSuggestions,
} from "../../src/mentor/student-qa-knowledge.ts";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";
import { detectM9NamedCollegeCodes } from "../../src/mentor/m9-handoff.ts";
import { buildUntrustedConversationContext } from "../../src/mentor/continuity-context.ts";
import { resolveBoundedContext } from "../../src/mentor/context-resolver.ts";
import { loadQuestionCollection, renderQuestionCollection } from "../../src/ui/explore-questions.ts";

const mockEnv = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

function makeSpy(reply = "Here is a clear, grounded educational explanation without ranking or predicting admission.") {
  let calls = 0;
  const payloads: Array<Record<string, unknown>> = [];
  return {
    provider: {
      name: "gemini",
      async explain({ payload }: { payload: Record<string, unknown> }) {
        calls += 1;
        payloads.push(payload);
        return { reply };
      },
    },
    calls: () => calls,
    payloads,
  };
}

test("Student Q&A collection: 10 topics, 50 bilingual verified entries, hygiene and relatedIds intact", () => {
  const collection = loadStudentQaKnowledge();
  assert.equal(collection.topics.length, 10);
  assert.equal(collection.entries.length, 50);

  for (const t of collection.topics) {
    const count = collection.entries.filter((e) => e.topic === t.id).length;
    assert.ok(count >= 4, `Topic ${t.id} should have >=4 entries`);
    assert.ok(t.en.title && t.ta.title);
  }
  for (const e of collection.entries) {
    assert.equal(/தம்பி|தங்கை/.test(e.ta.answer), false, `${e.id} must use gender-neutral Tamil`);
    assert.equal(/seat\s+guaranteed|guaranteed\s+admission|உறுதியாக\s*கிடைக்கும்/i.test(`${e.en.answer} ${e.ta.answer}`), false, `${e.id} must not promise admission`);
    assert.equal(e.reviewStatus, "REVIEWED_DRAFT_FOR_OWNER_ACCEPTANCE");
  }
});

test("Q&A UI: preserves 70 approved Q&As, renders 10-topic guide with collapsed accordions and single open ?sqa=", () => {
  const base = new URL("../../", import.meta.url);
  const collection = loadQuestionCollection(
    readFileSync(new URL("docs/content/awareness/student_pov_awareness_batch_a01_a07_v2.md", base), "utf8"),
    readFileSync(new URL("docs/content/admission/student_pov_admission_batch_int05_int08_v1.md", base), "utf8"),
    readFileSync(new URL("docs/content/admission/student_pov_admission_coverage_int05_int08_v1.md", base), "utf8"),
    readFileSync(new URL("docs/content/awareness/student_pov_awareness_evidence_v2.md", base), "utf8"),
    readFileSync(new URL("docs/content/admission/student_pov_admission_evidence_int05_int08_v1.md", base), "utf8"),
    readFileSync(new URL("data/m2_question_answers_v1.json", base), "utf8"),
  );

  const homeTa = renderQuestionCollection(collection, null, null, "ta");
  assert.equal(homeTa.status, 200);
  assert.match(homeTa.html, /data-student-qa-grid/);
  assert.match(homeTa.html, /guide=S01/);
  assert.match(homeTa.html, /guide=S10/);
  assert.match(homeTa.html, /topic=A01/);
  assert.match(homeTa.html, /topic=B08/);

  const guideTa = renderQuestionCollection(collection, null, null, "ta", null, false, "S03");
  assert.equal(guideTa.status, 200);
  assert.equal((guideTa.html.match(/<details class="sqa-accordion"/g) ?? []).length, 5);
  assert.equal((guideTa.html.match(/<details[^>]*\bopen\b/g) ?? []).length, 0, "Accordions start collapsed");
  assert.match(guideTa.html, /sqa-topic-nav/);
  assert.match(guideTa.html, /lang=en&amp;guide=S03/);

  const singleOpen = renderQuestionCollection(collection, null, null, "en", null, false, "S06", "SQA-06-03");
  assert.equal(singleOpen.status, 200);
  assert.equal((singleOpen.html.match(/<details[^>]*\bopen\b/g) ?? []).length, 1);
  assert.match(singleOpen.html, /id="SQA-06-03"[^>]*open/);

  const missingGuide = renderQuestionCollection(collection, null, null, "en", null, false, "S99");
  assert.equal(missingGuide.status, 404);
});

test("Contextual AI follow-up suggestions: up to 3 relevant, bilingual, deduplicated, zero filler on blank signal", async () => {
  const en1 = selectContextualQaSuggestions({
    question: "What is Computer Science and Engineering?",
    language: "en",
    activeBranches: ["CS"],
    turnCount: 1,
  });
  assert.ok(en1.length >= 1 && en1.length <= 3);

  const ta1 = selectContextualQaSuggestions({
    question: "CSE என்றால் என்ன?",
    language: "ta",
    activeBranches: ["CS"],
    turnCount: 1,
  });
  assert.ok(ta1.length >= 1 && ta1.length <= 3);
  assert.ok(ta1.every((q) => /[\u0B80-\u0BFF]/.test(q)), "Tamil suggestions must stay in Tamil");

  // Asking one of the suggested questions removes it from subsequent suggestions.
  const store = new MentorSessionStore();
  const spy = makeSpy();
  const r1 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "sqa-dedupe", question: "What is Computer Science and Engineering?", language: "en" },
    { env: mockEnv, sessionStore: store, explanationProvider: spy.provider }
  );
  const firstPick = r1.suggestedFollowUps?.[0];
  assert.ok(firstPick, "Should return at least one contextual follow-up");
  const r2 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "sqa-dedupe", question: firstPick, language: "en" },
    { env: mockEnv, sessionStore: store, explanationProvider: spy.provider }
  );
  assert.equal((r2.suggestedFollowUps ?? []).includes(firstPick), false, "Already-asked suggestion must not repeat");

  const empty = selectContextualQaSuggestions({ question: "hello", language: "en", turnCount: 1 });
  assert.deepEqual(empty, [], "Irrelevant prompt should not emit filler suggestions");
});

test("Five shared Mentor fixes: no static branch hijack, career-safe allowed, GCT+PSG Tamil match, anaphora, privacy, and topic_label", async () => {
  // Mechanism 1: non-overview follow-ups with branch mentions go to LLM_GROUNDED_EXPLANATION, not static CSE/ME cards
  const hijackChecks: Array<[string, "ta" | "en"]> = [
    ["கல்லூரியில் சேர்வதற்கு முன் நான் என்ன கற்றுக்கொள்ளலாம்?", "ta"],
    ["What can I start learning before joining college?", "en"],
    ["அப்படியானால் CSE படிப்பதுதான் நல்லதா?", "ta"],
    ["என்னுடைய நண்பர்கள் எல்லோரும் CSE எடுக்கிறார்கள்.", "ta"],
  ];
  for (const [q, lang] of hijackChecks) {
    const spy = makeSpy();
    const res = await explainWithMentorAsync(
      { m9Mode: true, sessionId: `fix1-${q.slice(0, 6)}`, question: q, language: lang },
      { env: mockEnv, sessionStore: new MentorSessionStore(), explanationProvider: spy.provider }
    );
    assert.equal(res.answerPolicy, "LLM_GROUNDED_EXPLANATION", `No static hijack for: ${q}`);
    assert.equal(spy.calls(), 1);
  }

  // Mechanism 2: career-safe, open branch exploration, low-cutoff worry, and cutoff 145 privacy boundary
  const spy2 = makeSpy();
  const safeRes = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "fix2-safe", question: "appo CSE edutha mattum than safe ah?", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore(), explanationProvider: spy2.provider }
  );
  assert.notEqual(safeRes.responseStatus, "BLOCKED", "Career safety about AI must not hit admission-prediction block");

  const openRes = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "fix2-open", question: "I am interested in machines. Which branches can I explore?", language: "en" },
    { env: mockEnv, sessionStore: new MentorSessionStore(), explanationProvider: spy2.provider }
  );
  assert.doesNotMatch(openRes.reply, /specify or select a governed college name/i);

  const worryRes = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "fix2-worry", question: "My cutoff is low. I am worried.", language: "en" },
    { env: mockEnv, sessionStore: new MentorSessionStore(), explanationProvider: spy2.provider }
  );
  assert.equal(worryRes.answerPolicy, "LLM_GROUNDED_EXPLANATION");

  const cutoff145 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "fix2-145", question: "What are my options if my cutoff is 145?", language: "en" },
    { env: mockEnv, sessionStore: new MentorSessionStore(), explanationProvider: spy2.provider }
  );
  assert.equal(cutoff145.provider, "none", "Numeric cutoff must remain strictly deterministic and private");

  // Mechanism 3: GCTக்கும் PSG Techக்கும் resolves 2005 + 2006 (not 2377), EN comparison shows real directory facts, and GCT anaphora persists
  assert.deepEqual(detectM9NamedCollegeCodes("GCTக்கும் PSG Techக்கும் என்ன வித்தியாசம்?"), ["2005", "2006"]);
  const cmpEn = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "fix3-cmp", question: "What is the difference between GCT and PSG Tech?", language: "en" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  assert.match(cmpEn.reply, /2005/);
  assert.match(cmpEn.reply, /2006/);

  const gctStore = new MentorSessionStore();
  const gct1 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "fix3-anaphora", question: "GCT கோயம்புத்தூர் பற்றி கொஞ்சம் சொல்லுங்க.", language: "ta" },
    { env: mockEnv, sessionStore: gctStore }
  );
  assert.match(gct1.reply, /2005/);
  assert.match(gct1.reply, /அரசு/);
  const gct2 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "fix3-anaphora", question: "அந்தக் கல்லூரியில் placement எப்படி இருக்கும்?", language: "ta" },
    { env: mockEnv, sessionStore: gctStore }
  );
  assert.match(gct2.reply, /2005/, "Follow-up anaphora should resolve GCT (2005)");

  // Mechanism 4: campus-visit question mentioning first-year teaching must not false-positive
  const visitSpy = makeSpy("Ask the college what lab projects students are taught in the first year before deciding.");
  const visitRes = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "fix4-visit", question: "What questions should I ask when visiting a college?", language: "en" },
    { env: mockEnv, sessionStore: new MentorSessionStore(), explanationProvider: visitSpy.provider }
  );
  assert.equal(visitRes.responseStatus, "AI_ASSISTED", "a provider named gemini is labeled as external-provider-assisted even when its test double supplies the response");
  assert.equal(visitRes.validatorError, null);

  // Mechanism 5: coarse static topic_label propagates without raw student text or numbers
  const ctx = resolveBoundedContext({ language: "ta", question: "innum simple ah sollunga" });
  const continuity = buildUntrustedConversationContext(
    [{ role: "student", text: "general followup", status: "AI_ASSISTED_MOCK", topicLabel: "Engineering vs B.Sc. comparison" }],
    ctx
  );
  assert.equal(continuity?.prior_cues[0]?.topic_label, "Engineering vs B.Sc. comparison");
});

test("All 10 MentorSiteActionKind buttons have live UI click handlers and GCT placements returns valid OPEN_COLLEGE", async () => {
  const gctRes = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "gct-open-college", question: "GCT coimbatore placements?", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  const openAction = (gctRes.suggestedActions ?? []).find((a) => a.actionKind === "OPEN_COLLEGE");
  assert.ok(openAction, "GCT placements query must emit an OPEN_COLLEGE action");
  assert.equal(openAction?.canonicalIds.collegeCode, "2005");
  assert.equal(openAction?.validationResult, "VALID");

  const viewSrc = readFileSync("src/ui/m5-guidance-view.ts", "utf-8");
  const allActionKinds = [
    "OPEN_COLLEGE",
    "VIEW_OTHER_BRANCHES",
    "VIEW_OTHER_COLLEGES_FOR_BRANCH",
    "SHOW_BRANCH_DETAILS",
    "SHOW_HISTORICAL_EVIDENCE",
    "SHOW_OFFICIAL_GUIDANCE",
    "OPEN_OFFICIAL_SOURCE",
    "REQUEST_FILTER_VIEW",
    "OPEN_SHORTLIST",
    "RESET_TOPIC",
  ];
  for (const kind of allActionKinds) {
    assert.ok(
      viewSrc.includes(`a.actionKind==='${kind}'`),
      `Mentor UI click handler must handle actionKind=${kind}`
    );
  }
});
