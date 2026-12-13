import test from "node:test";
import assert from "node:assert/strict";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";

async function ask(question: string, language: "en" | "ta" = "en") {
  let calls = 0;
  const response = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: `m9-practical-${language}-${question}`,
    question,
    language,
  }, {
    env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" },
    sessionStore: new MentorSessionStore(),
    explanationProvider: {
      name: "gemini",
      async explain() {
        calls += 1;
        return { reply: "This college has excellent placements, many recruiters, and low fees." };
      },
    },
  });
  return { response, calls };
}

test("GQ-04B fee guidance separates four governed institution types from unknown amounts", async () => {
  const cases = [
    ["What fees should I check at GCT for ECE?", "Government"],
    ["What fees should I check at CEG for ECE?", "UNIVERSITY"],
    ["What fees should I check at PSG Tech for ECE?", "AIDED"],
    ["What fees should I check at RMD for ECE?", "SFC"],
  ] as const;
  for (const [question, expectedType] of cases) {
    const { response, calls } = await ask(question);
    assert.equal(calls, 0);
    assert.equal(response.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED");
    assert.ok(response.evidenceCategories?.includes("VERIFIED"));
    assert.ok(response.evidenceCategories?.includes("GENERAL_GUIDANCE"));
    assert.ok(response.evidenceCategories?.includes("UNKNOWN"));
    assert.match(response.reply, new RegExp(expectedType, "i"));
    assert.match(response.reply, /Don’t infer fees from college type/i);
    assert.match(response.reply, /tuition.*hostel.*transport/i);
    assert.match(response.reply, /DOTE\/TNEA fee notice/i);
    assert.match(response.reply, /Government.*University.*Aided.*Self-Financing/i);
    assert.ok(response.reply.length <= 900, "validated practical guidance must not be truncated");
    assert.doesNotMatch(response.reply, /₹\s?\d|Rs\.?\s?\d|\b\d+(?:\.\d+)?\s*(?:LPA|lakhs?)\b/i);
  }
});

test("GQ-04B reviewed concession guidance retains canonical rules without claiming college-specific awards", async () => {
  const { response, calls } = await ask("What does the First Graduate concession cover at GCT?");
  assert.equal(calls, 0);
  assert.equal(response.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED");
  assert.ok(response.evidenceCategories?.includes("VERIFIED"));
  assert.ok(response.evidenceCategories?.includes("UNKNOWN"));
  assert.match(response.reply, /First Graduate/i);
  assert.match(response.reply, /TNEA 2026 Brochure|tneaonline.org/i);
  assert.doesNotMatch(response.reply, /GCT.*(?:awards|guarantees|provides).*(?:concession|scholarship)/i);
});

test("GQ-04B placement answers give a useful report-reading guide without outcomes or predictions", async () => {
  const { response, calls } = await ask("What placement opportunities are there at PSG Tech for ECE?");
  assert.equal(calls, 0);
  assert.equal(response.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED");
  assert.ok(response.evidenceCategories?.includes("GENERAL_GUIDANCE"));
  assert.ok(response.evidenceCategories?.includes("UNKNOWN"));
  assert.match(response.reply, /not college outcomes/i);
  assert.match(response.reply, /eligible\/placed counts/i);
  assert.match(response.reply, /college-wide and branch figures are not interchangeable/i);
  assert.match(response.reply, /official college placement report/i);
  assert.ok(response.reply.length <= 900, "validated practical guidance must not be truncated");
  assert.doesNotMatch(response.reply, /\d+\s?%|₹|Rs\.?\s?\d|excellent placements|many recruiters/i);
});

test("GQ-04B governed college comparisons report only directory attributes and neutral factors", async () => {
  const { response, calls } = await ask("Compare GCT and PSG Tech for ECE fees and placements");
  assert.equal(calls, 0);
  assert.equal(response.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED");
  assert.ok(response.evidenceCategories?.includes("VERIFIED"));
  assert.ok(response.evidenceCategories?.includes("GENERAL_GUIDANCE"));
  assert.ok(response.evidenceCategories?.includes("UNKNOWN"));
  assert.match(response.reply, /Government College of Technology.*Coimbatore.*GOVERNMENT/i);
  assert.match(response.reply, /PSG College of Technology.*Coimbatore.*AIDED/i);
  assert.match(response.reply, /not a ranking/i);
  assert.match(response.reply, /not interchangeable|not branch results/i);
  assert.ok(response.reply.length <= 900, "validated practical guidance must not be truncated");
  assert.doesNotMatch(response.reply, /(?:GCT|PSG).*(?:best|better|top|higher placement)/i);
});

test("GQ-04B Tamil and Tanglish keep the same unknown boundary and concise next checks", async () => {
  const tamil = await ask("GCT-ல் ECE-க்கு கல்விக் கட்டணம் மற்றும் வேலைவாய்ப்பு விவரங்கள் என்ன?", "ta");
  assert.equal(tamil.calls, 0);
  assert.ok(tamil.response.evidenceCategories?.includes("VERIFIED"));
  assert.ok(tamil.response.evidenceCategories?.includes("GENERAL_GUIDANCE"));
  assert.ok(tamil.response.evidenceCategories?.includes("UNKNOWN"));
  assert.match(tamil.response.reply, /கட்டணம்|சரிபார்க்க/);
  assert.doesNotMatch(tamil.response.reply, /₹\s?\d|Rs\.?\s?\d|\d+\s?%/i);

  const tanglish = await ask("GCT la fees evlo and placements epdi for ECE?", "ta");
  assert.equal(tanglish.calls, 0);
  assert.ok(tanglish.response.evidenceCategories?.includes("UNKNOWN"));
  assert.match(tanglish.response.reply, /கல்லூரி|நிறுவனம்/);
  assert.doesNotMatch(tanglish.response.reply, /₹\s?\d|Rs\.?\s?\d|\d+\s?%|excellent placements/i);
});

test("GQ-04B unknown institution is useful but does not invent a record or invoke Gemini", async () => {
  const { response, calls } = await ask("Compare the fees and placement report at Unknown College");
  assert.equal(calls, 0);
  assert.equal(response.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED");
  assert.deepEqual(response.evidenceCategories, ["GENERAL_GUIDANCE", "UNKNOWN"]);
  assert.match(response.reply, /can’t confirm an exact governed record/i);
  assert.match(response.reply, /official fee schedule/i);
  assert.doesNotMatch(response.reply, /Unknown College.*(?:offers|has).*programme/i);
});
