import test from "node:test";
import assert from "node:assert/strict";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";
import { detectM9Stage3Handoff, buildM9DirectoryGrounding } from "../../src/mentor/m9-handoff.ts";
import { resolveM9EffectiveRequest } from "../../src/mentor/m9-request-resolver.ts";
import { HISTORICAL_OBSERVATIONS } from "../../src/m5/historical-data.ts";

const mockEnv = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

test("GQ: CBE is a governed alias and sends the exact local POST comparison action", async () => {
  const store = new MentorSessionStore();
  let providerCalls = 0;
  const response = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: "gq-cbe",
    question: "My cut off 195, BC, any colleges in Cbe CSE.",
    language: "en",
  }, {
    env: mockEnv,
    sessionStore: store,
    explanationProvider: { name: "capture", async explain() { providerCalls += 1; return { reply: "Should not run" }; } },
  });
  assert.equal(response.m9Effective?.intent, "HISTORICAL_COMPARISON");
  assert.equal(response.m9Effective?.activeSearch.district, "Coimbatore");
  assert.equal(response.m9Effective?.activeSearch.branch, "CS");
  assert.equal(response.route, "DETERMINISTIC");
  assert.equal(response.provider, "none");
  assert.equal(providerCalls, 0);
  const post = response.suggestedActions?.find((action) => action.payload.mode === "POST_COMPARISON");
  assert.deepEqual(post?.payload, { mode: "POST_COMPARISON", cutoff: "195", community: "BC", district: "Coimbatore", branch: "CS" });
  const stripMetaTimestamps = (value: unknown): string =>
    JSON.stringify(value, (key, val) => (/^(?:updatedAt|expiresAt|createdAt|lastActivityAt|timestamp)$/.test(key) ? undefined : val));
  const stored = stripMetaTimestamps(store.m9Snapshot("gq-cbe"));
  assert.doesNotMatch(stored, /195|BC/);
  assert.doesNotMatch(stored, /cutoff|community/i);
  assert.doesNotMatch(stripMetaTimestamps(response.conversationState), /195|BC|cutoff|community/i);
  assert.match(response.reply, /deterministic comparison/);
});

test("GQ: clarified historical task resumes safely and requires private re-entry", async () => {
  const store = new MentorSessionStore();
  const first = await explainWithMentorAsync({ m9Mode: true, sessionId: "gq-pending", question: "195 BC CSE colleges in Zzyzx", language: "en" }, { env: mockEnv, sessionStore: store });
  assert.equal(first.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(first.m9Effective?.intent, "CLARIFICATION");
  const pendingBefore = store.m9Snapshot("gq-pending")?.m9PendingTask;
  assert.equal(pendingBefore?.intent, "HISTORICAL_COMPARISON");
  assert.deepEqual(pendingBefore?.missingSlots, ["district", "cutoff", "community"]);
  const stripMetaTs = (value: unknown): string =>
    JSON.stringify(value, (key, val) => (/^(?:updatedAt|expiresAt|createdAt|lastActivityAt|timestamp)$/.test(key) ? undefined : val));
  assert.doesNotMatch(stripMetaTs(store.m9Snapshot("gq-pending")), /195|BC|Zzyzx/i);

  const resumed = await explainWithMentorAsync({ m9Mode: true, sessionId: "gq-pending", question: "Coimbatore", language: "en" }, { env: mockEnv, sessionStore: store });
  assert.equal(resumed.m9Effective?.intent, "HISTORICAL_COMPARISON");
  assert.equal(resumed.m9Effective?.activeSearch.district, "Coimbatore");
  assert.match(resumed.reply, /aren’t retained|aren't retained/i);
  const resumeAction = resumed.suggestedActions?.find((action) => action.payload.mode === "POST_COMPARISON");
  assert.equal(resumeAction?.payload.district, "Coimbatore");
  assert.equal(resumeAction?.payload.branch, "CS");
  assert.equal(resumeAction?.payload.cutoff, undefined);
  assert.equal(resumeAction?.payload.community, undefined);
  assert.equal(store.m9Snapshot("gq-pending")?.m9PendingTask?.missingSlots.includes("cutoff"), true);
  // Slot names are intentionally retained; student-entered values are not.
  assert.doesNotMatch(stripMetaTs(resumed.conversationState), /195|185|\bBC\b/i);

  const reentered = await explainWithMentorAsync({ m9Mode: true, sessionId: "gq-pending", question: "185 BC", language: "en" }, { env: mockEnv, sessionStore: store });
  assert.equal(reentered.m9Effective?.intent, "HISTORICAL_COMPARISON");
  assert.equal(reentered.m9Effective?.activeSearch.branch, "CS");
  assert.equal(store.m9Snapshot("gq-pending")?.m9PendingTask, null);
  assert.doesNotMatch(stripMetaTs(store.m9Snapshot("gq-pending")), /185|BC/);
  assert.equal(reentered.suggestedActions?.find((action) => action.payload.mode === "POST_COMPARISON")?.payload.community, "BC");
});

test("GQ: named GCT programme identity is resolved before its concise educational explanation", async () => {
  const exact = HISTORICAL_OBSERVATIONS.getGovernedOffering("2005", "EI");
  assert.ok(exact, "GCT 2005 must be checked against the governed offering catalogue");
  const signal = detectM9Stage3Handoff("How about electronics and instrumentation in GCT Coimbatore?");
  assert.equal(signal.explicitCollegeCodes[0], "2005");
  assert.equal(signal.branch, exact.programmeCode);

  const response = await explainWithMentorAsync({ m9Mode: true, sessionId: "gq-gct-ei", question: "How about electronics and instrumentation in GCT Coimbatore?", language: "en" }, { env: mockEnv, sessionStore: new MentorSessionStore() });
  assert.equal(response.m9Effective?.intent, "COLLEGE_EVIDENCE");
  assert.equal(response.m9Effective?.activeSearch.branch, "EI");
  assert.match(response.reply, /Government College of Technology.*2005/);
  assert.match(response.reply, /ELECTRONICS AND INSTRUMENTATION ENGINEERING/);
  assert.match(response.reply, /sensor|instrumentation/i);
  assert.doesNotMatch(response.reply, /placement rate|fee amount|guaranteed job/i);
  assert.equal(response.suggestedActions?.[0]?.actionKind, "OPEN_COLLEGE");
  assert.equal(response.suggestedActions?.[0]?.canonicalIds.collegeCode, "2005");
  assert.equal(response.explanationSource, "REVIEWED_EDUCATIONAL");
  assert.equal(response.answerPolicy, "REVIEWED_EDUCATIONAL");
  assert.equal(response.route, "DETERMINISTIC");
});

test("GQ: named lab and fee questions report evidence gaps without comparing colleges by quality", async () => {
  const store = new MentorSessionStore();
  const response = await explainWithMentorAsync({ m9Mode: true, sessionId: "gq-labs", question: "Compare GCT vs CEG Mechanical laboratories and fees", language: "en" }, { env: mockEnv, sessionStore: store });
  assert.equal(response.m9Effective?.intent, "COLLEGE_EVIDENCE");
  assert.equal(response.m9Effective?.activeSearch.branch, "ME");
  assert.deepEqual(response.suggestedActions?.filter((action) => action.actionKind === "OPEN_COLLEGE").map((action) => action.canonicalIds.collegeCode), ["1", "2005"]);
  assert.match(response.reply, /college-specific lab.*unverified/i);
  assert.match(response.reply, /college-specific fee amounts are not verified|college-specific fees are unverified/i);
  assert.doesNotMatch(response.reply, /better college|higher quality|ranked/i);
});

test("GQ: academic branch comparison includes instrumentation without a college jump", () => {
  const question = "What is the difference between ECE EEE and Instrumentation?";
  const signal = detectM9Stage3Handoff(question);
  const grounding = buildM9DirectoryGrounding({ signal, question, language: "en" });
  assert.deepEqual(grounding.directoryMatches, []);
  assert.ok(grounding.branchOverviews.some((item) => item.code === "EC"));
  assert.ok(grounding.branchOverviews.some((item) => item.code === "EE"));
  assert.ok(grounding.branchOverviews.some((item) => item.code === "IC"));
  const resolved = resolveM9EffectiveRequest({ question, language: "en" });
  assert.equal(resolved.intent, "EDUCATIONAL_EXPLORATION");
  assert.equal(Object.keys(resolved.activeSearch).length, 0);
});

test("GQ: Tamil and Tanglish negation clear Government instead of restoring it in the answer", async () => {
  for (const [id, question, language] of [
    ["ta", "கோவையில் அரசு கல்லூரி வேண்டாம். மதுரை கல்லூரிகள் காட்டு", "ta"],
    ["tanglish", "kovai govt vendam; madurai cse colleges", "en"],
  ] as const) {
    const store = new MentorSessionStore();
    const seeded = await explainWithMentorAsync({ m9Mode: true, sessionId: `${id}-seed`, question: "government colleges in Kovai CSE", language: "en" }, { env: mockEnv, sessionStore: store });
    assert.equal(seeded.m9Effective?.activeSearch.institutionType, "GOVERNMENT");
    const response = await explainWithMentorAsync({ m9Mode: true, sessionId: `${id}-seed`, question, language }, { env: mockEnv, sessionStore: store });
    assert.equal(response.m9Effective?.activeSearch.district, "Madurai");
    assert.equal(response.m9Effective?.activeSearch.institutionType, undefined);
    const action = response.suggestedActions?.find((item) => item.payload.mode === "COLLEGES_GET");
    assert.equal(action?.payload.type, undefined);
    assert.doesNotMatch(response.reply, /Matching public\/government colleges|அரசு மற்றும் பல்கலைக்கழகப் பொறியியல் கல்லூரிகளில்/);
  }
});

test("GQ: interests do not become directory constraints; reset and AI-off stay safe", async () => {
  const store = new MentorSessionStore();
  const career = await explainWithMentorAsync({ m9Mode: true, sessionId: "gq-career", question: "I like machines and mathematics. What will engineers do?", language: "en" }, { env: mockEnv, sessionStore: store });
  assert.equal(career.m9Effective?.intent, "EDUCATIONAL_EXPLORATION");
  assert.deepEqual(career.m9Effective?.activeSearch, {});
  assert.equal(store.m9Snapshot("gq-career")?.m9Search?.branch, undefined);
  const disabled = await explainWithMentorAsync({ m9Mode: true, sessionId: "gq-off", question: "What is mechanical engineering?", language: "en" }, { env: { MENTOR_QA_ENABLED: "0" }, sessionStore: store });
  assert.equal(disabled.status, "disabled");
  const reset = await explainWithMentorAsync({ m9Mode: true, sessionId: "gq-pending", resetTopic: true, question: "I enjoy design", language: "en" }, { env: mockEnv, sessionStore: store });
  assert.equal(reset.conversationState?.turnCount, 1);
  assert.equal(reset.conversationState?.m9PendingTask, undefined);
});

test("GQ: pending-task expiry drops the task from restored session state", () => {
  const store = new MentorSessionStore();
  const now = 1_800_000_000_000;
  const state = store.restoreState({ m9Mode: true, sessionId: "gq-expiry", nextTopicId: "GENERAL_ENGINEERING_AWARENESS", currentWorkspaceRevision: "gq", now });
  store.saveTurn("gq-expiry", {
    ...state,
    m9Search: { district: "Coimbatore", branch: "CS" },
    m9PendingTask: { intent: "HISTORICAL_COMPARISON", activeSearch: { district: "Coimbatore", branch: "CS" }, missingSlots: ["cutoff", "community"], expiresAt: now + 5_000 },
  }, now);
  assert.equal(store.m9Snapshot("gq-expiry", now + 4_999)?.m9PendingTask?.intent, "HISTORICAL_COMPARISON");
  assert.equal(store.m9Snapshot("gq-expiry", now + 5_001)?.m9PendingTask, null);
  const expired = store.restoreState({ m9Mode: true, sessionId: "gq-expiry", nextTopicId: "GENERAL_ENGINEERING_AWARENESS", currentWorkspaceRevision: "gq", now: now + 5_001 });
  assert.equal(expired.m9PendingTask, undefined);
});

test("GQ: Chennai government queries list CEG, ACTech, MIT with deterministic in-chat preview and 0 Gemini calls", async () => {
  const store = new MentorSessionStore();
  let providerCalls = 0;
  const spy = { name: "capture", async explain() { providerCalls += 1; return { reply: "Should not run" }; } };

  const cutoffReply = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "gq-chn-cutoff", question: "197 BC Chennai govt colleges", language: "en" },
    { env: mockEnv, sessionStore: store, explanationProvider: spy }
  );
  assert.equal(providerCalls, 0);
  assert.equal(cutoffReply.route, "DETERMINISTIC");
  assert.match(cutoffReply.reply, /College of Engineering Guindy.*\(1\)/);
  assert.match(cutoffReply.reply, /Alagappa College of Technology.*\(2\)/);
  assert.match(cutoffReply.reply, /Madras Institute of Technology.*\(4\)/);
  assert.match(cutoffReply.reply, /2026 R1 min/);
  assert.doesNotMatch(cutoffReply.reply, /\b(?:qualify|secure|best options)\b/i);

  const dirReply = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "gq-chn-dir", question: "சென்னை அரசு பொறியியல் கல்லூரிகள் என்ன?", language: "ta" },
    { env: mockEnv, sessionStore: store, explanationProvider: spy }
  );
  assert.equal(providerCalls, 0);
  assert.equal(dirReply.responseStatus, "DETERMINISTIC");
  assert.match(dirReply.reply, /\(1\)/);
  assert.match(dirReply.reply, /\(2\)/);
  assert.match(dirReply.reply, /\(4\)/);

  const maduraiGovt = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "gq-mdu-govt", question: "175 BC Madurai govt colleges", language: "en" },
    { env: mockEnv, sessionStore: store, explanationProvider: spy }
  );
  assert.equal(providerCalls, 0);
  assert.match(maduraiGovt.reply, /\(5010\)/, "Madurai govt query must include AURC Madurai (5010)");

  const cbeGovt = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "gq-cbe-govt", question: "Coimbatore government colleges", language: "en" },
    { env: mockEnv, sessionStore: store, explanationProvider: spy }
  );
  assert.equal(providerCalls, 0);
  assert.match(cbeGovt.reply, /\(2005\)/, "Coimbatore govt query must include GCT (2005)");
  assert.match(cbeGovt.reply, /\(2025\)/, "Coimbatore govt query must include AURC Coimbatore (2025)");

  const trichyEngGovt = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "gq-try-eng-govt", question: "Trichy government engineering colleges", language: "en" },
    { env: mockEnv, sessionStore: store, explanationProvider: spy }
  );
  assert.equal(providerCalls, 0);
  assert.equal(trichyEngGovt.route, "DETERMINISTIC");
  assert.match(trichyEngGovt.reply, /\(3465\)/, "Trichy government engineering colleges must include GCE Srirangam (3465)");
  assert.match(trichyEngGovt.reply, /\(3011\)/, "Trichy government engineering colleges must include UCE BIT (3011)");

  const maduraiEngGovt = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "gq-mdu-eng-govt", question: "Madurai government engineering colleges", language: "en" },
    { env: mockEnv, sessionStore: store, explanationProvider: spy }
  );
  assert.equal(providerCalls, 0);
  assert.equal(maduraiEngGovt.route, "DETERMINISTIC");
  assert.match(maduraiEngGovt.reply, /\(5010\)/, "Madurai government engineering colleges must include AURC Madurai (5010)");
});

test("GQ: cutoff preview picks colleges around student cutoff strictly High to Low with choice-list disclaimer", async () => {
  const store = new MentorSessionStore();
  let providerCalls = 0;
  const spy = { name: "capture", async explain() { providerCalls += 1; return { reply: "Should not run" }; } };

  const chennai185Ta = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "gq-chn-185-ta", question: "185 BC, chennai, CSE", language: "ta" },
    { env: mockEnv, sessionStore: store, explanationProvider: spy }
  );
  assert.equal(providerCalls, 0);
  assert.equal(chennai185Ta.route, "DETERMINISTIC");
  const marksChennaiTa = [...chennai185Ta.reply.matchAll(/2026 R1 (\d+\.\d+)/g)].map((m) => Number(m[1]));
  assert.deepEqual(marksChennaiTa, [189.0, 178.0, 174.5, 172.0, 171.5]);
  assert.match(chennai185Ta.reply, /அதிகம் → குறைவு/);
  assert.match(chennai185Ta.reply, /முழுப் பட்டியல்/);

  const cbe185En = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "gq-cbe-185-en", question: "185 BC, coimbatore, CSE", language: "en" },
    { env: mockEnv, sessionStore: store, explanationProvider: spy }
  );
  assert.equal(providerCalls, 0);
  assert.equal(cbe185En.route, "DETERMINISTIC");
  const marksCbeEn = [...cbe185En.reply.matchAll(/2026 R1 min (\d+\.\d+)/g)].map((m) => Number(m[1]));
  assert.deepEqual(marksCbeEn, [189.5, 187.0, 181.5, 179.0, 175.5]);
  assert.match(cbe185En.reply, /high to low/i);
  assert.match(cbe185En.reply, /full deterministic comparison list/i);
});
