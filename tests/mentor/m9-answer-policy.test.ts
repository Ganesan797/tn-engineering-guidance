import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";
import { selectM9AnswerPolicy } from "../../src/mentor/m9-answer-policy.ts";
import { renderM5GuidancePage } from "../../src/ui/m5-guidance-view.ts";

const benchmark = JSON.parse(fs.readFileSync("review-evidence/m9-guidance-quality/benchmark_v1.json", "utf8"));

test("GQ-04: benchmark selects reviewed/governed answers before provider dispatch", async () => {
  const observed: Array<{ id: string; calls: number; policy?: string; source?: string; route: string; response: Awaited<ReturnType<typeof explainWithMentorAsync>> }> = [];
  for (const c of benchmark.cases) {
    let calls = 0;
    const explanationProvider = { name: "gemini", async explain({ payload }: { payload: { student_question: string } }) { calls++; return { reply: payload.student_question.includes("What will engineers do") ? "Engineers use science and mathematics to design, build, test and improve systems and products. You can explore how different branches apply those ideas." : "Students can compare the reviewed branch guide and explore the verified directory." }; } };
    const response = await explainWithMentorAsync({
      m9Mode: true, sessionId: `gq04-${c.id}`, question: c.local_test_input, language: c.language === "ta" ? "ta" : "en",
    }, { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, sessionStore: new MentorSessionStore(), explanationProvider });
    observed.push({ id: c.id, calls, policy: response.answerPolicy, source: response.explanationSource, route: response.route, response });
  }
  assert.equal(observed.length, 15);
  assert.equal(observed.reduce((n, x) => n + x.calls, 0), 1);
  assert.equal(observed.find((x) => x.id === "GQ08")?.calls, 1, "The broad preference-aware engineering question retains grounded Gemini reasoning");
  assert.equal(observed.find((x) => x.id === "GQ08")?.policy, "LLM_GROUNDED_EXPLANATION");
  assert.match(observed.find((x) => x.id === "GQ08")?.response.reply ?? "", /design, build, test/i);
  assert.doesNotMatch(observed.find((x) => x.id === "GQ08")?.response.reply ?? "", /college code|cutoff|placement/i);
  assert.ok(observed.every((x) => ["GOVERNED_DETERMINISTIC", "REVIEWED_EDUCATIONAL", "CLARIFICATION", "LLM_GROUNDED_EXPLANATION", "UNKNOWN_VERIFICATION_REQUIRED"].includes(x.policy ?? "")));
  assert.equal(observed.find((x) => x.id === "GQ03")?.source, "REVIEWED_EDUCATIONAL");
  assert.equal(observed.find((x) => x.id === "GQ10")?.source, "REVIEWED_EDUCATIONAL");
  const branchCompare = observed.find((x) => x.id === "GQ10")!.response.reply;
  assert.match(branchCompare, /ECE studies circuits|ECE/);
  assert.match(branchCompare, /EEE brings together|EEE/);
  assert.equal((branchCompare.match(/Think about how information sent by a phone/g) ?? []).length, 1, "The concise comparison avoids repeating the same branch lead");
  assert.ok(branchCompare.length < 700, "Reviewed comparison stays concise and progressive");
  assert.equal(observed.find((x) => x.id === "GQ11")?.policy, "UNKNOWN_VERIFICATION_REQUIRED");
  assert.equal(observed.find((x) => x.id === "GQ12")?.policy, "CLARIFICATION");
  for (const id of ["GQ02", "GQ04", "GQ06", "GQ07", "GQ13", "GQ15"]) {
    const entry = observed.find((x) => x.id === id)!;
    assert.equal(entry.policy, "GOVERNED_DETERMINISTIC");
    assert.ok(entry.response.suggestedActions?.some((a) => a.actionKind === "REQUEST_FILTER_VIEW"), `${id} keeps its governed browse action`);
    assert.equal(entry.source, "DETERMINISTIC");
  }
  assert.equal(observed.find((x) => x.id === "GQ03")?.response.suggestedActions?.[0]?.actionKind, "OPEN_COLLEGE");
  assert.equal(observed.find((x) => x.id === "GQ11")?.source, "DETERMINISTIC");
  assert.equal(observed.find((x) => x.id === "GQ12")?.source, "DETERMINISTIC");
  assert.equal(observed.find((x) => x.id === "GQ05")?.policy, "CLARIFICATION", "An isolated filter correction without prior filter state must not invent a browse action");
});

test("GQ-04: reviewed educational answers are honestly labelled and leave contextual nuance to Gemini", async () => {
  let calls = 0;
  const provider = { name: "gemini", async explain() { calls++; return { reply: "Mechanical Engineering includes thermodynamics, fluids, manufacturing and machine design." }; } };
  const reviewed = await explainWithMentorAsync({ m9Mode: true, sessionId: "gq04-reviewed", question: "What do Mechanical Engineering students study?", language: "en" }, { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, sessionStore: new MentorSessionStore(), explanationProvider: provider });
  assert.equal(calls, 0);
  assert.equal(reviewed.answerPolicy, "REVIEWED_EDUCATIONAL");
  assert.equal(reviewed.explanationSource, "REVIEWED_EDUCATIONAL");
  assert.equal(reviewed.provider, "none");
  assert.match(reviewed.reply, /(?:mechanics|heat transfer|machine design)/i);
  assert.match(reviewed.reply, /cited curriculum|college.*syllabus/i);

  const personalized = selectM9AnswerPolicy({ intent: "EDUCATIONAL_EXPLORATION", question: "Based on my interests and strengths, help me compare ECE and EEE", hasReviewedBranchContent: true, hasGovernedDirectoryMatch: false, hasNamedCollege: false, hasExplicitDirectoryRequest: false, hasExplicitReviewedBranchQuestion: true, hasGovernedDirectoryAction: false });
  assert.equal(personalized, "LLM_GROUNDED_EXPLANATION");
  const enhanced = await explainWithMentorAsync({ m9Mode: true, sessionId: "gq04-personalized", question: "Based on my interests and strengths, help me compare ECE and EEE", language: "en" }, { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, sessionStore: new MentorSessionStore(), explanationProvider: provider });
  assert.equal(calls, 1);
  assert.equal(enhanced.answerPolicy, "LLM_GROUNDED_EXPLANATION");
  assert.equal(enhanced.explanationSource, "EXTERNAL_PROVIDER");
});

test("GQ-04: unsupported named-college facts never invoke Gemini", async () => {
  let calls = 0;
  const result = await explainWithMentorAsync({ m9Mode: true, sessionId: "gq04-unknown", question: "What labs and fees does GCT Mechanical have?", language: "en" }, { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, sessionStore: new MentorSessionStore(), explanationProvider: { name: "gemini", async explain() { calls++; return { reply: "unverified" }; } } });
  assert.equal(calls, 0);
  assert.equal(result.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED");
  assert.equal(result.provider, "none");
  assert.match(result.reply, /don’t have verified college-specific lab, fee|don't have verified college-specific lab, fee/i);
});

test("GQ-04: reviewed educational source is labelled as reviewed in both languages", () => {
  const previousEnabled = process.env.MENTOR_QA_ENABLED;
  const previousProvider = process.env.MENTOR_QA_PROVIDER;
  process.env.MENTOR_QA_ENABLED = "1";
  process.env.MENTOR_QA_PROVIDER = "mock";
  try {
    const html = renderM5GuidancePage(new URLSearchParams({ lang: "en", tab: "ai" }), { m9OwnerAccess: true });
    const htmlTa = renderM5GuidancePage(new URLSearchParams({ lang: "ta", tab: "ai" }), { m9OwnerAccess: true });
    assert.match(html, /Reviewed educational explanation \(not AI\)/);
    assert.match(htmlTa, /சரிபார்க்கப்பட்ட கல்வி விளக்கம் \(AI அல்ல\)/);
    assert.match(html, /explanationSource==='REVIEWED_EDUCATIONAL'/);
  } finally {
    if (previousEnabled === undefined) delete process.env.MENTOR_QA_ENABLED;
    else process.env.MENTOR_QA_ENABLED = previousEnabled;
    if (previousProvider === undefined) delete process.env.MENTOR_QA_PROVIDER;
    else process.env.MENTOR_QA_PROVIDER = previousProvider;
  }
});
