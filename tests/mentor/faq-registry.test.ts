import test from "node:test";
import assert from "node:assert/strict";
import { explainWithMentor, explainWithMentorAsync } from "../../src/mentor/index.ts";

const ENABLED_MOCK_ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };
const STAGING_ENV = {
  MENTOR_QA_ENABLED: "1",
  MENTOR_QA_PROVIDER: "gemini",
  MENTOR_STAGING_AUTHORIZED: "1",
  GEMINI_API_KEY: "test-staging-key",
};

test("Task 2.2 Canonical FAQ Registry: routes recurring questions at $0 API cost without calling Gemini", async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = (async () => {
    fetchCalls += 1;
    throw new Error("FAQ must never call external LLM");
  }) as typeof fetch;

  try {
    const faqCases: Array<{ q: string; lang: "ta" | "en"; mustInclude: string }> = [
      { q: "Upward Movement எனக்கு உதவுமா?", lang: "ta", mustInclude: "Upward Movement" },
      { q: "How does Upward Movement work?", lang: "en", mustInclude: "Choice #1" },
      { q: "7.5% திட்டத்தில் என்னென்ன சலுகைகள் உண்டு?", lang: "ta", mustInclude: "14/2021" },
      { q: "What does 7.5% quota cover?", lang: "en", mustInclude: "Act No. 14 of 2021" },
      { q: "CSE, IT மற்றும் AI&DS என்ன வித்தியாசம்?", lang: "ta", mustInclude: "AI&DS" },
      { q: "What is the difference between CSE, IT, and AI&DS?", lang: "en", mustInclude: "data science" },
      { q: "First Graduate certificate rules என்ன?", lang: "ta", mustInclude: "முதல் பட்டதாரி" },
      { q: "What are First Graduate certificate rules?", lang: "en", mustInclude: "First Graduate Certificate" },
      { q: "TNEA counsellingக்கு தேவையான ஆவணங்கள் என்ன?", lang: "ta", mustInclude: "10-ஆம் வகுப்பு" },
      { q: "What are the required documents for TNEA counselling?", lang: "en", mustInclude: "Transfer Certificate" },
      { q: "AICTE TFW மற்றும் PMSS திட்டம் என்ன?", lang: "ta", mustInclude: "₹8 லட்சத்திற்குக் கீழ்" },
      { q: "How do AICTE TFW and PMSS work?", lang: "en", mustInclude: "Rs. 8.0 lakhs" },
      { q: "TFC-ல Accept & Upward கட்டணம் கட்டணுமா?", lang: "ta", mustInclude: "Accept & Upward" },
      { q: "Do I pay fees at TFC for Accept and Upward?", lang: "en", mustInclude: "TFC" },
    ];

    for (const tc of faqCases) {
      const syncRes = explainWithMentor({ question: tc.q, language: tc.lang }, { env: ENABLED_MOCK_ENV });
      assert.equal(syncRes.route, "CANONICAL_REVIEWED", `Sync FAQ failed for: ${tc.q}`);
      assert.equal(syncRes.provider, "none");
      assert.ok(syncRes.reply.includes(tc.mustInclude), `Expected "${tc.mustInclude}" in FAQ reply for: ${tc.q}`);

      const asyncRes = await explainWithMentorAsync({ question: tc.q, language: tc.lang }, { env: STAGING_ENV });
      assert.equal(asyncRes.route, "CANONICAL_REVIEWED", `Async FAQ must bypass Gemini for: ${tc.q}`);
      assert.equal(asyncRes.provider, "none");
    }

    assert.equal(fetchCalls, 0, "Canonical FAQ registry must make 0 external API calls");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
