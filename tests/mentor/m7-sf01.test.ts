import test from "node:test";
import assert from "node:assert/strict";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";
import { detectReviewedOffer, offeredReplyKind } from "../../src/mentor/offered-question.ts";

const env = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };
function harness(offer: string) {
  const store = new MentorSessionStore();
  let calls = 0;
  const ask = (question: string, language: "en" | "ta" = "en", resetTopic = false) =>
    explainWithMentorAsync({ m9Mode: true, sessionId: "sf01", question, language, resetTopic }, {
      env, sessionStore: store, explanationProvider: { name: "mock", async explain() { calls++; return { reply: offer }; } },
    });
  return { store, ask, calls: () => calls };
}

test("SF-01 documents offer resolves yes, ஆமா and seri through reviewed authority once", async () => {
  for (const [reply, language] of [["yes", "en"], ["ஆமா", "ta"], ["seri", "ta"]] as const) {
    const h = harness("Would you like to know which documents are needed to apply?");
    await h.ask("How do I apply?", language);
    assert.equal(h.store.pendingOffer("sf01")?.topic, "APPLICATION_DOCUMENTS");
    const answer = await h.ask(reply, language);
    assert.equal(answer.route, "CANONICAL_REVIEWED");
    assert.match(answer.reply, /Transfer Certificate|மாற்றுச் சான்றிதழ்|சான்றிதழ்/);
    assert.equal(h.calls(), 1, "acceptance uses existing reviewed answer, not Gemini");
    assert.equal(h.store.pendingOffer("sf01"), null);
    const again = await h.ask(reply, language);
    assert.equal(again.responseStatus, "CLARIFICATION_REQUIRED");
  }
});

test("SF-01 a second offered topic, decline and topic changes do not resurrect offers", async () => {
  const h = harness("Would you like to understand how choice ordering works?");
  await h.ask("What is counselling?");
  assert.equal(h.store.pendingOffer("sf01")?.topic, "CHOICE_ORDER");
  const choice = await h.ask("sure");
  assert.equal(choice.provider, "none");
  assert.equal(h.calls(), 1, "choice-order acceptance uses reviewed guidance");
  assert.match(choice.reply, /choice|preference|விருப்ப/i);
  assert.doesNotMatch(choice.reply, /which documents are needed/i);
  assert.equal(h.store.pendingOffer("sf01"), null);
  await h.ask("Another question");
  const declined = await h.ask("no thanks");
  assert.equal(declined.responseStatus, "CLARIFICATION_REQUIRED");
  assert.equal(h.store.pendingOffer("sf01"), null);
  await h.ask("Another question");
  await h.ask("What is ECE?");
  assert.equal(h.store.pendingOffer("sf01"), null);
});

test("SF-01 reset, expiry, bare assent and explicit correction clear pending topic", async () => {
  const h = harness("Would you like to know which documents are needed to apply?");
  const bare = await h.ask("yes");
  assert.equal(bare.responseStatus, "CLARIFICATION_REQUIRED");
  await h.ask("How do I apply?");
  const expired = h.store.pendingOffer("sf01")!;
  assert.equal(h.store.pendingOffer("sf01", expired.expiresAt + 1), null);
  h.store.setPendingOffer("sf01", { ...expired, expiresAt: Date.now() - 1 });
  assert.equal((await h.ask("yes")).responseStatus, "CLARIFICATION_REQUIRED");
  await h.ask("How do I apply?");
  await h.ask("Actually, tell me about EEE");
  assert.equal(h.store.pendingOffer("sf01"), null);
  await h.ask("How do I apply?");
  await h.ask("What is ECE?", "en", true);
  assert.equal(h.store.pendingOffer("sf01"), null);
  assert.equal(detectReviewedOffer("The document is available. Would you like to understand choice order?")?.topic, "CHOICE_ORDER");
  assert.equal(detectReviewedOffer("விருப்ப வரிசையைப் பற்றி அறிய விருப்பமா?")?.topic, "CHOICE_ORDER");
  for (const reply of ["yes please", "ஆம்", "sari"]) assert.equal(offeredReplyKind(reply), "ACCEPT");
  for (const reply of ["no thank you", "வேணாம்", "illa"]) assert.equal(offeredReplyKind(reply), "DECLINE");
});
