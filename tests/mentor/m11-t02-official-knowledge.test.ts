import test from "node:test";
import assert from "node:assert/strict";
import {
  OFFICIAL_TNEA_KNOWLEDGE,
  T07A_TINY_GOVERNED_CORPUS,
  explainWithMentorAsync,
  getOfficialKnowledgeText,
  getOfficialKnowledgeUnit,
  matchCanonicalFaq,
  resolveBoundedContext,
  retrieveGovernedKnowledge,
  validateKnowledgeCorpusProvenance,
  type OfficialKnowledgeId,
} from "../../src/mentor/index.ts";

const MOCK_ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };
const STAGING_ENV = {
  MENTOR_QA_ENABLED: "1",
  MENTOR_QA_PROVIDER: "gemini",
  MENTOR_STAGING_AUTHORIZED: "1",
  GEMINI_API_KEY: "test-key-must-not-be-called",
};

const EXPECTED_IDS: readonly OfficialKnowledgeId[] = [
  "K01",
  "K02",
  "K03",
  "K04",
  "K05",
  "K06",
  "K07",
  "K08",
  "K09",
  "K10",
  "K11",
  "K12",
];

test("M11-T02 Catalog Integrity: K01–K12 complete bilingual metadata, valid source IDs, and corpus provenance", () => {
  assert.equal(OFFICIAL_TNEA_KNOWLEDGE.length, 12);
  assert.deepEqual(
    OFFICIAL_TNEA_KNOWLEDGE.map((u) => u.knowledgeId),
    EXPECTED_IDS
  );

  for (const id of EXPECTED_IDS) {
    const unit = getOfficialKnowledgeUnit(id);
    assert.ok(unit.topic.trim().length > 5, `${id}: topic missing`);
    assert.ok(unit.intent.trim().length > 5, `${id}: intent missing`);
    assert.ok(unit.ta.trim().length > 60, `${id}: Tamil content too short`);
    assert.ok(unit.en.trim().length > 60, `${id}: English content too short`);
    assert.ok(/^SRC-\d{2}$/.test(unit.sourceId), `${id}: invalid sourceId ${unit.sourceId}`);
    assert.ok(unit.sourceUrl.startsWith("https://"), `${id}: invalid sourceUrl`);
    assert.ok(unit.issuingAuthority.trim().length > 3, `${id}: issuingAuthority missing`);
    assert.ok(unit.applicableYear.trim().length > 3, `${id}: applicableYear missing`);
    assert.ok(unit.clauseReference.trim().length > 5, `${id}: clauseReference missing`);
    assert.ok(unit.supportedClaims.length >= 2, `${id}: supportedClaims must list at least 2 claims`);
    assert.ok(unit.eligibilityConditions.length >= 1, `${id}: eligibilityConditions missing`);
    assert.ok(unit.exceptionsAndLimitations.length >= 1, `${id}: exceptionsAndLimitations missing`);
    assert.equal(unit.reviewStatus, "REVIEWED_FOR_M11_T02");
    assert.ok(unit.queryAliases.length >= 3, `${id}: queryAliases missing`);

    // Must not guarantee admission or fabricate college-specific rupee totals
    const combined = `${unit.ta} ${unit.en}`.toLowerCase();
    assert.ok(!/100%\s*guaranteed|guaranteed\s+seat|sure\s+admission/.test(combined), `${id}: guarantee phrasing found`);
    assert.equal(getOfficialKnowledgeText(id, "ta"), unit.ta);
    assert.equal(getOfficialKnowledgeText(id, "en"), unit.en);
  }

  // Provenance check across entire T07A + M11-T02 governed corpus
  const check = validateKnowledgeCorpusProvenance(T07A_TINY_GOVERNED_CORPUS);
  assert.equal(check.valid, true, `Corpus provenance failed: ${check.errors.join("; ")}`);
  for (const id of EXPECTED_IDS) {
    const corpusItem = T07A_TINY_GOVERNED_CORPUS.find((i) => i.knowledgeId === `m11-t02-${id.toLowerCase()}-2026`);
    assert.ok(corpusItem, `Missing governed corpus item for ${id}`);
    assert.equal(corpusItem?.governanceState, "APPROVED");
    assert.equal(corpusItem?.yearClassification, "YEAR_SCOPED");
    assert.equal(corpusItem?.effectiveYear, 2026);
  }
});

test("M11-T02 Benchmark Re-Evaluation: GAP-01 (Nativity 8-12, Documents, Upward Movement), GAP-06 (Aided/SS), GAP-07 (7.5% G.O. 221, FG+PMSS, Pudhumai/Pudhalvan)", async () => {
  const originalFetch = globalThis.fetch;
  let externalCalls = 0;
  globalThis.fetch = (async () => {
    externalCalls += 1;
    throw new Error("Official deterministic knowledge paths must not call external LLM");
  }) as typeof fetch;

  try {
    // 1. M11-J05-T3 — Nativity Classes 8-12 rule (GAP-01 P0 fix)
    const j05t3 = await explainWithMentorAsync(
      {
        intent: "GENERAL_GUIDANCE",
        m9Mode: true,
        language: "ta",
        question: "8-ல இருந்து 12 வரைக்கும் தமிழ்நாட்டுல படிச்சவங்களுக்கு Nativity Certificate தேவையா?",
      },
      { env: STAGING_ENV }
    );
    assert.equal(j05t3.route, "CANONICAL_REVIEWED");
    assert.equal(j05t3.provider, "none");
    assert.ok(j05t3.reply.includes("8-ஆம் வகுப்பு முதல் 12-ஆம் வகுப்பு வரை"), "Must cite Classes 8–12 TN rule");
    assert.ok(j05t3.reply.includes("தேவையில்லை"), "Must state separate Nativity Certificate is not required");
    assert.ok(j05t3.reply.includes("e-Nativity"), "Must mention e-Nativity exception for outside-TN study");
    assert.ok(!j05t3.reply.includes("6 முதல் 12"), "Must NOT confuse Nativity 8–12 rule with 7.5% 6–12 rule");

    // 2. M11-J05-T5 — Required Documents Checklist (GAP-01)
    const j05t5 = await explainWithMentorAsync(
      {
        intent: "GENERAL_GUIDANCE",
        m9Mode: true,
        language: "ta",
        question: "TNEA ஆன்லைன் விண்ணப்பத்திற்கும் சான்றிதழ் சரிபார்ப்பிற்கும் என்னென்ன சான்றிதழ்கள் தயாராக வைத்திருக்க வேண்டும்?",
      },
      { env: STAGING_ENV }
    );
    assert.equal(j05t5.route, "CANONICAL_REVIEWED");
    assert.ok(j05t5.reply.includes("10-ஆம் வகுப்பு") && j05t5.reply.includes("மாற்றுச் சான்றிதழ்"));
    assert.ok(j05t5.reply.includes("8 முதல் 12-ஆம் வகுப்பு வரை தமிழ்நாட்டில் படித்தவர்களுக்குத் தேவையில்லை"));

    // 3. M11-J03-T2 — Upward Movement old-seat cancellation (GAP-01 / K04)
    const j03t2 = await explainWithMentorAsync(
      {
        intent: "GENERAL_GUIDANCE",
        m9Mode: true,
        language: "ta",
        question: "Accept and Upward கொடுத்தால் பழைய seat போகுமா, இல்லை இருக்குமா?",
      },
      { env: STAGING_ENV }
    );
    assert.equal(j03t2.route, "CANONICAL_REVIEWED");
    assert.ok(j03t2.reply.includes("ரத்து செய்யப்படும்") && j03t2.reply.includes("தக்கவைக்கப்படும்"));

    // 4. M11-J04-T1 — 7.5% G.O. 221 financial assistance (GAP-07 / K03 + K06)
    const j04t1 = await explainWithMentorAsync(
      {
        intent: "GENERAL_GUIDANCE",
        m9Mode: true,
        language: "ta",
        question: "7.5% அரசுப் பள்ளி ஒதுக்கீட்டில் சேர்ந்தால் tuition fee, hostel, mess எல்லாம் அரசே கட்டுமா?",
      },
      { env: STAGING_ENV }
    );
    assert.equal(j04t1.route, "CANONICAL_REVIEWED");
    assert.ok(j04t1.reply.includes("14/2021") && j04t1.reply.includes("221"));
    assert.ok(j04t1.reply.includes("மேம்பாட்டுக் கட்டணம்") && j04t1.reply.includes("விடுதிக் கட்டணம் (Hostel Fee) வேறு"));

    // 5. M11-J04-T3 — First Graduate + Post-Matric compatibility (GAP-07 / K07 + K10)
    const j04t3 = await explainWithMentorAsync(
      {
        intent: "GENERAL_GUIDANCE",
        m9Mode: true,
        language: "ta",
        question: "First Graduate fee concession-உம் Post-Matric scholarship-உம் இரண்டும் ஒரே நேரத்தில் கிடைக்குமா?",
      },
      { env: STAGING_ENV }
    );
    assert.equal(j04t3.route, "CANONICAL_REVIEWED");
    assert.ok(j04t3.reply.includes("85") && j04t3.reply.includes("Post Matric"));
    assert.ok(j04t3.reply.includes("இரட்டைச் சலுகை"));

    // 6. M11-J07-T5 — Regular / Aided vs Self-Supporting (SS) (GAP-06 knowledge / K05)
    const j07t5 = await explainWithMentorAsync(
      {
        intent: "GENERAL_GUIDANCE",
        m9Mode: true,
        language: "ta",
        question: "Aided seat-க்கும் Self-supporting seat-க்கும் என்ன வித்தியாசம்? டிகிரி வேறயா?",
      },
      { env: STAGING_ENV }
    );
    assert.equal(j07t5.route, "CANONICAL_REVIEWED");
    assert.ok(j07t5.reply.includes("(SS)") && j07t5.reply.includes("கல்விக் கட்டணம்"));
    assert.ok(j07t5.reply.includes("TNEA குறியீ"));

    // 7. Pudhumai Penn (K08) & Tamil Pudhalvan (K09) — verified scheme facts while preserving M10 INSUFFICIENT_EVIDENCE contract
    const pudhumaiOnly = await explainWithMentorAsync(
      {
        intent: "GENERAL_GUIDANCE",
        m9Mode: true,
        language: "en",
        question: "Does Pudhumai Penn apply to engineering students?",
      },
      { env: STAGING_ENV }
    );
    assert.equal(pudhumaiOnly.route, "INSUFFICIENT_EVIDENCE");
    assert.ok(pudhumaiOnly.reply.includes("Rs. 1,000 per month") && pudhumaiOnly.reply.includes("girl students"));
    assert.ok(pudhumaiOnly.reply.includes("tnsocialwelfare.tn.gov.in") && pudhumaiOnly.reply.includes("require official verification"));
    assert.ok(!pudhumaiOnly.reply.includes("pudhumaipenn.tn.gov.in") && !pudhumaiOnly.reply.includes("Nodal Officer") && !pudhumaiOnly.reply.includes("UMIS"));
    assert.ok(!pudhumaiOnly.reply.includes("Tamil Pudhalvan is a separate"));

    const pudhalvanOnly = await explainWithMentorAsync(
      {
        intent: "GENERAL_GUIDANCE",
        m9Mode: true,
        language: "ta",
        question: "தமிழ் புதல்வன் திட்டம் பொறியியல் மாணவர்களுக்கு பொருந்துமா?",
      },
      { env: STAGING_ENV }
    );
    assert.equal(pudhalvanOnly.route, "INSUFFICIENT_EVIDENCE");
    assert.ok(pudhalvanOnly.reply.includes("₹1,000") && pudhalvanOnly.reply.includes("மாணவர்களுக்கு"));
    assert.ok(pudhalvanOnly.reply.includes("tn.gov.in") && pudhalvanOnly.reply.includes("உறுதிப்படுத்தப்படவில்லை"));
    assert.ok(!pudhalvanOnly.reply.includes("UMIS") && !pudhalvanOnly.reply.includes("Nodal Officer"));

    assert.equal(externalCalls, 0, "Zero external LLM calls expected for deterministic K01–K12 paths");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("M11-T02 Unseen Generalization: bilingual variants, exceptions, K02/K11/K12, and future-year fail-closed scoping", async () => {
  // 1. Unseen English Nativity negative case (outside-TN study -> e-Nativity)
  const natEn = matchCanonicalFaq(
    "I am a TN native who studied Class 9 and 10 in Bengaluru, do I need a Nativity Certificate?",
    "en"
  );
  assert.equal(natEn?.id, "NATIVITY_ELIGIBILITY");
  assert.ok(natEn?.answer.includes("Classes 8 to 12") && natEn?.answer.includes("e-Nativity"));

  // 2. Unseen K02 CBSE normalization & improvement marks (EN + TA)
  const cbseEn = matchCanonicalFaq("How does CBSE normalization work for TNEA cutoff and are improvement exam marks counted?", "en");
  assert.equal(cbseEn?.id, "BOARD_NORMALIZATION_ELIGIBILITY");
  assert.ok(cbseEn?.answer.includes("normalization") && cbseEn?.answer.includes("not counted"));

  const impTa = matchCanonicalFaq("இம்ப்ரூவ்மென்ட் தேர்வு மதிப்பெண் TNEA கட்-ஆஃப்க்கு சேருமா?", "ta");
  assert.equal(impTa?.id, "BOARD_NORMALIZATION_ELIGIBILITY");
  assert.ok(impTa?.answer.includes("எடுத்துக்கொள்ளப்படாது"));

  // 3. Unseen K11 Total Education Affordability Checklist (EN + TA)
  const affEn = await explainWithMentorAsync(
    {
      intent: "GENERAL_GUIDANCE",
      m9Mode: true,
      language: "en",
      question: "Besides tuition fee, what extra charges should parents check before joining?",
    },
    { env: MOCK_ENV }
  );
  assert.equal(affEn.route, "CANONICAL_REVIEWED");
  assert.ok(affEn.reply.includes("written 4-year breakdown") && affEn.reply.includes("refund policy"));

  const affTa = matchCanonicalFaq("கல்விக் கட்டணம் தவிர என்னென்ன கூடுதல் கட்டணங்கள் சேரும் முன் கேட்க வேண்டும்?", "ta");
  assert.equal(affTa?.id, "TOTAL_AFFORDABILITY_CHECKLIST");
  assert.ok(affTa?.answer.includes("4-ஆண்டு"));

  // 4. Unseen K12 Post-Allotment Responsibilities (EN + TA)
  const postEn = matchCanonicalFaq("What should I do after downloading provisional allotment order?", "en");
  assert.equal(postEn?.id, "POST_ALLOTMENT_RESPONSIBILITIES");
  assert.ok(postEn?.answer.includes("Accept & Join") && postEn?.answer.includes("Accept & Upward") && postEn?.answer.includes("TFC"));

  const postTa = matchCanonicalFaq("ஒதுக்கீட்டு ஆணை வந்த பிறகு அடுத்து என்ன செய்ய வேண்டும்?", "ta");
  assert.equal(postTa?.id, "POST_ALLOTMENT_RESPONSIBILITIES");
  assert.ok(postTa?.answer.includes("Accept & Join") && postTa?.answer.includes("TFC"));

  // 5. Year-scoping & future-cycle fail-closed check (2026 retrieved, 2027 excluded)
  const ctx2026 = resolveBoundedContext({
    intent: "GENERAL_GUIDANCE",
    year: 2026,
    language: "en",
  });
  const ret2026 = retrieveGovernedKnowledge(
    { question: "state board vs cbse", year: 2026, language: "en", boundedContext: ctx2026 },
    T07A_TINY_GOVERNED_CORPUS
  );
  assert.equal(ret2026.status, "RETRIEVED");
  assert.equal(ret2026.items[0]?.knowledgeId, "m11-t02-k02-2026");

  const ret2027 = retrieveGovernedKnowledge(
    { question: "state board vs cbse", year: 2027, language: "en", boundedContext: ctx2026 },
    T07A_TINY_GOVERNED_CORPUS
  );
  assert.equal(ret2027.status, "NO_GOVERNED_KNOWLEDGE", "2026 year-scoped official knowledge must fail closed for 2027");
});
