import test from "node:test";
import assert from "node:assert/strict";
import { COHORT_300_METADATA } from "../../src/m5/cohort-metadata.ts";
import { compareOffering } from "../../src/m5/comparison-engine.ts";
import {
  GATE_A_APPROVED_DATASETS,
  HISTORICAL_OBSERVATIONS,
  HistoricalRepository,
} from "../../src/m5/historical-data.ts";
import {
  buildM9DeterministicCollegePreview,
  buildM9DirectoryGrounding,
  detectM9Stage3Handoff,
  explainWithMentorAsync,
  extractExplicitVariantProgrammeCodes,
  formatGovernedHistoricalReply,
  retrieveGovernedHistoricalRecords,
} from "../../src/mentor/index.ts";

const STAGING_ENV = {
  MENTOR_QA_ENABLED: "1",
  MENTOR_QA_PROVIDER: "gemini",
  MENTOR_STAGING_AUTHORIZED: "1",
  GEMINI_API_KEY: "test-key-must-not-be-called",
};

test("M11-T03 Governed Dataset Audit Reconciliation: 73,228 raw / 71,930 governed, 300 colleges, 2,628 offerings, 3 years, 3 rounds, 2 quotas, 7 communities, 58 SS, 24 dual pairs", () => {
  const rawTotal = GATE_A_APPROVED_DATASETS.reduce((sum, spec) => sum + spec.recordCount, 0);
  const allObs = HISTORICAL_OBSERVATIONS.getAll();
  const offerings = HISTORICAL_OBSERVATIONS.getAllGovernedOfferings();

  assert.equal(rawTotal, 73228);
  assert.equal(allObs.length, 71930);
  assert.equal(HISTORICAL_OBSERVATIONS.getRejectedConflicts().length, 1298);
  assert.equal(Object.keys(COHORT_300_METADATA).length, 300);
  assert.equal(offerings.length, 2628);
  assert.deepEqual([...HISTORICAL_OBSERVATIONS.getAvailableYears()], [2026, 2025, 2024]);
  assert.equal(new Set(allObs.map((o) => o.quota)).size, 2);
  assert.equal(new Set(allObs.map((o) => o.allottedCategory)).size, 7);
  assert.equal(new Set(allObs.map((o) => o.round)).size, 3);
  assert.equal(offerings.filter((o) => /\(SS\)\s*$/i.test(o.programmeName)).length, 58);

  let dualPairs = 0;
  for (const code of Object.keys(COHORT_300_METADATA)) {
    dualPairs += HISTORICAL_OBSERVATIONS.getDualVariantOfferings(code).length;
  }
  assert.equal(dualPairs, 24);
});

test("M11-T03 Multi-Year, Multi-Round, Quota/Category Isolation, Exact Dual-Variant Retrieval & Unsupported Year Fail-Closed", () => {
  // 1. Exact fixture verification for GCT (2005) CS across 2024, 2025, 2026 (ALL rounds, General Academic, BC)
  const gctQuery = {
    collegeCodes: ["2005"],
    programmeCodes: ["CS"],
    years: [2024, 2025, 2026],
    unsupportedYears: [],
    rounds: "ALL" as const,
    quota: "GENERAL_ACADEMIC" as const,
    communities: ["BC" as const],
    communityExplicit: true,
    language: "en" as const,
  };
  const gctRes = retrieveGovernedHistoricalRecords(gctQuery);
  assert.equal(gctRes.status, "AVAILABLE");
  assert.ok(gctRes.records.length >= 3, "Expected multi-year records across 2024–2026");

  // Every returned record must match exact authoritative repository fixture 100%
  for (const rec of gctRes.records) {
    const exact = HISTORICAL_OBSERVATIONS.getExactObservation({
      year: rec.year,
      stage: "PROVISIONAL_ALLOTMENT",
      round: rec.round,
      quota: rec.quota,
      collegeCode: rec.collegeCode,
      programmeCode: rec.programmeCode,
      allottedCategory: rec.community,
      metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
    });
    assert.ok(exact, `Missing exact fixture for ${rec.collegeCode}~${rec.programmeCode} ${rec.year} ${rec.round}`);
    assert.equal(rec.derivedMinimumMark, exact!.derivedMinimumMark);
    assert.equal(rec.allotmentCount, exact!.allotmentCount);
    assert.equal(rec.locator, exact!.locator);
    assert.equal(rec.quota, "GENERAL_ACADEMIC");
    assert.equal(rec.community, "BC");
  }

  // 2. MIT (4) Regular CS vs Self-Supporting CM (SS) exact dual-variant retrieval (2026 R1 BC)
  const mitRes = retrieveGovernedHistoricalRecords({
    collegeCodes: ["4"],
    programmeCodes: ["CS", "CM"],
    years: [2026],
    unsupportedYears: [],
    rounds: ["ROUND_1"],
    quota: "GENERAL_ACADEMIC",
    communities: ["BC"],
    communityExplicit: true,
    language: "en",
  });
  assert.equal(mitRes.status, "AVAILABLE");
  const csRec = mitRes.records.find((r) => r.programmeCode === "CS");
  const cmRec = mitRes.records.find((r) => r.programmeCode === "CM");
  assert.ok(csRec && cmRec, "Both MIT CS (Regular) and CM (SS) must be retrieved");
  assert.equal(csRec!.programmeVariant, "REGULAR");
  assert.equal(cmRec!.programmeVariant, "SELF_SUPPORTING");
  assert.notEqual(csRec!.derivedMinimumMark, cmRec!.derivedMinimumMark);

  // 3. Ambiguous variant detection on dual-variant college (MIT CSE without specifying Regular vs SS)
  const ambig = extractExplicitVariantProgrammeCodes("MIT CSE 2026 BC cutoff", "4", "CS");
  assert.equal(ambig.ambiguousVariant, true);
  assert.deepEqual(ambig.codes.sort(), ["CM", "CS"]);

  // 4. Unsupported future year (2027) fails closed with zero fabricated records
  const futureRes = retrieveGovernedHistoricalRecords({
    collegeCodes: ["1"],
    programmeCodes: ["CS"],
    years: [],
    unsupportedYears: [2027],
    rounds: "ALL",
    quota: "GENERAL_ACADEMIC",
    communities: ["OC"],
    communityExplicit: true,
    language: "en",
  });
  assert.equal(futureRes.status, "UNSUPPORTED_YEAR");
  assert.equal(futureRes.records.length, 0);
  assert.equal(futureRes.exactGroundedNumbers.length, 0);
});

test("M11-T03 GAP-04A General Held-Data Governance: blocks college 1516 AND any non-1516 held offering across retrieval, preview, and Gemini grounding", () => {
  // 1. College 1516 blocked in governed retrieval
  const held1516 = retrieveGovernedHistoricalRecords({
    collegeCodes: ["1516"],
    programmeCodes: ["CS"],
    years: [2024, 2025, 2026],
    unsupportedYears: [],
    rounds: "ALL",
    quota: "GENERAL_ACADEMIC",
    communities: ["BC"],
    communityExplicit: true,
    language: "en",
  });
  assert.equal(held1516.status, "HELD_NEEDS_REVIEW");
  assert.equal(held1516.records.length, 0);
  assert.equal(held1516.exactGroundedNumbers.length, 0);
  assert.equal(held1516.heldNotices.length, 1);

  // 2. College 1516 excluded from deterministic preview and Gemini directory grounding
  const sig1516 = detectM9Stage3Handoff("Vellore Government college 1516 CSE 180 BC");
  const preview = buildM9DeterministicCollegePreview(sig1516, "en");
  assert.ok(!preview.directoryMatches.some((m) => m.college_code === "1516"), "1516 must never appear in preview matches");
  assert.ok(!preview.lines.some((l) => l.includes("(1516)")), "1516 must never appear in preview lines");

  const grounding = buildM9DirectoryGrounding({
    signal: sig1516,
    question: "Tell me about college 1516 Vellore",
    language: "en",
  });
  assert.ok(!grounding.directoryMatches.some((m) => m.college_code === "1516"), "1516 must never enter Gemini grounding");

  // 3. General held-data test: non-1516 held offering in a custom HistoricalRepository is ALSO blocked
  const syntheticHeldRepo = new HistoricalRepository([
    {
      candidateId: "SYN-HELD-2005-CS",
      year: 2026,
      stage: "PROVISIONAL_ALLOTMENT",
      sourceTitle: "Synthetic Held Fixture",
      round: "ROUND_1",
      quota: "GENERAL_ACADEMIC",
      collegeCode: "2005",
      programmeCode: "CS",
      allottedCategory: "BC",
      metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
      derivedMinimumMark: 195.5,
      allotmentCount: 10,
      locator: "synthetic-held",
      isHeld: true,
      holdNotice: "Synthetic non-1516 governance hold.",
    },
  ]);
  assert.equal(syntheticHeldRepo.isOfferingHeld("2005", "CS"), true);
  const cmpHeld = compareOffering(
    {
      studentCutoff: 196,
      year: 2026,
      stage: "PROVISIONAL_ALLOTMENT",
      round: "ROUND_1",
      quota: "GENERAL_ACADEMIC",
      community: "BC",
      collegeCode: "2005",
      programmeCode: "CS",
      metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
    },
    syntheticHeldRepo
  );
  assert.equal(cmpHeld.status, "HELD_NEEDS_REVIEW");
  assert.equal(cmpHeld.historicalMin, null);

  const retHeld = retrieveGovernedHistoricalRecords(
    {
      collegeCodes: ["2005"],
      programmeCodes: ["CS"],
      years: [2026],
      unsupportedYears: [],
      rounds: ["ROUND_1"],
      quota: "GENERAL_ACADEMIC",
      communities: ["BC"],
      communityExplicit: true,
      language: "en",
    },
    syntheticHeldRepo
  );
  assert.equal(retHeld.status, "HELD_NEEDS_REVIEW");
  assert.equal(retHeld.records.length, 0);
  assert.equal(retHeld.exactGroundedNumbers.length, 0);
});

test("M11-T03 T01 Benchmark Regression Traceability & Unseen Generalization (0 external LLM calls)", async () => {
  const originalFetch = globalThis.fetch;
  let externalCalls = 0;
  globalThis.fetch = (async () => {
    externalCalls += 1;
    throw new Error("Deterministic governed admission retrieval must not call external LLM");
  }) as typeof fetch;

  try {
    // 1. M11-J02-T1 — 7.5% Coimbatore CSE 168 BC (ALL rounds R1-R3, no R1-only truncation)
    const j02t1 = await explainWithMentorAsync(
      {
        intent: "GENERAL_GUIDANCE",
        m9Mode: true,
        language: "ta",
        question: "எனக்கு 168 கட்-ஆஃப், BC பிரிவு, 7.5% அரசுப் பள்ளி ஒதுக்கீடு. கோயம்புத்தூரில் CSE-க்கு முந்தைய ஆண்டு கட்-ஆஃப் எப்படி இருந்தது?",
      },
      { env: STAGING_ENV }
    );
    assert.equal(j02t1.route, "DETERMINISTIC");
    assert.equal(j02t1.provider, "none");
    assert.ok(j02t1.reply.includes("7.5%") && j02t1.reply.includes("R1–R3"), "Must expose 7.5% R1–R3 multi-round observations");

    // 2. M11-J02-T3 — GCT Coimbatore (2005) CSE 2024–2026 multi-year governed retrieval
    const j02t3 = await explainWithMentorAsync(
      {
        intent: "GENERAL_GUIDANCE",
        m9Mode: true,
        language: "ta",
        question: "GCT கோயம்புத்தூர் (2005) CSE-க்கு 2024 முதல் 2026 வரை கட்-ஆஃப் மாற்றம் எப்படி உள்ளது?",
      },
      { env: STAGING_ENV }
    );
    assert.equal(j02t3.route, "DETERMINISTIC");
    assert.equal(j02t3.provider, "none");
    assert.ok(j02t3.reply.includes("2005") && j02t3.reply.includes("2024") && j02t3.reply.includes("2025") && j02t3.reply.includes("2026"));

    // 3. M11-J05-T4 — Improvement exam rule (T02 K02 preserved + zero held 1516 leakage)
    const j05t4 = await explainWithMentorAsync(
      {
        intent: "GENERAL_GUIDANCE",
        m9Mode: true,
        language: "en",
        question: "If I write an improvement exam in Class 12, will TNEA consider my improved marks for cutoff?",
      },
      { env: STAGING_ENV }
    );
    assert.equal(j05t4.route, "CANONICAL_REVIEWED");
    assert.ok(j05t4.reply.includes("not counted") && !j05t4.reply.includes("1516"));

    // 4. M11-J07-T3 — MIT (4) Regular CS vs Self-Supporting CM (SS) 2026 General R1 BC
    const j07t3 = await explainWithMentorAsync(
      {
        intent: "GENERAL_GUIDANCE",
        m9Mode: true,
        language: "en",
        question: "Compare the 2026 General Round 1 BC cutoff for CSE at MIT Chromepet (code 4) — Regular (CS) versus Self-Supporting (CM).",
      },
      { env: STAGING_ENV }
    );
    assert.equal(j07t3.route, "DETERMINISTIC");
    assert.equal(j07t3.provider, "none");
    const exactMitCs = HISTORICAL_OBSERVATIONS.getExactObservation({
      year: 2026,
      stage: "PROVISIONAL_ALLOTMENT",
      round: "ROUND_1",
      quota: "GENERAL_ACADEMIC",
      collegeCode: "4",
      programmeCode: "CS",
      allottedCategory: "BC",
      metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
    })!;
    const exactMitCm = HISTORICAL_OBSERVATIONS.getExactObservation({
      year: 2026,
      stage: "PROVISIONAL_ALLOTMENT",
      round: "ROUND_1",
      quota: "GENERAL_ACADEMIC",
      collegeCode: "4",
      programmeCode: "CM",
      allottedCategory: "BC",
      metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
    })!;
    assert.ok(j07t3.reply.includes(exactMitCs.derivedMinimumMark.toFixed(2)), "Must match exact MIT CS 2026 R1 BC mark");
    assert.ok(j07t3.reply.includes(exactMitCm.derivedMinimumMark.toFixed(2)), "Must match exact MIT CM (SS) 2026 R1 BC mark");
    assert.ok(j07t3.reply.includes("[Regular]") && j07t3.reply.includes("[Self-Supporting (SS)]"));

    // 5. Unseen direct held college query (1516) -> HELD_NEEDS_REVIEW, zero numbers
    const direct1516 = await explainWithMentorAsync(
      {
        intent: "GENERAL_GUIDANCE",
        m9Mode: true,
        language: "en",
        question: "What was the 2026 BC cutoff for college 1516 CSE?",
      },
      { env: STAGING_ENV }
    );
    assert.equal(direct1516.route, "DETERMINISTIC");
    assert.ok(direct1516.reply.includes("Held for review") && !/\b1\d{2}\.\d{2}\b/.test(direct1516.reply));

    // 6. Unseen unsupported 2027 future-year query -> fails closed honestly
    const future2027 = await explainWithMentorAsync(
      {
        intent: "GENERAL_GUIDANCE",
        m9Mode: true,
        language: "ta",
        question: "CEG CSE-க்கு 2027 BC கட்-ஆஃப் என்ன?",
      },
      { env: STAGING_ENV }
    );
    assert.equal(future2027.route, "DETERMINISTIC");
    assert.ok(future2027.reply.includes("2027") && future2027.reply.includes("வெளியிடப்படவில்லை"));

    // 7. Unseen procedural question containing "Round 1" stays on T02 CANONICAL_REVIEWED
    const procRound = await explainWithMentorAsync(
      {
        intent: "GENERAL_GUIDANCE",
        m9Mode: true,
        language: "en",
        question: "How does Upward Movement work in Round 1?",
      },
      { env: STAGING_ENV }
    );
    assert.equal(procRound.route, "CANONICAL_REVIEWED");
    assert.ok(procRound.reply.includes("Choice #1"));

    // 8. Format helper renders explicit missing-data honesty without claiming admission is impossible
    const missingReply = formatGovernedHistoricalReply(
      {
        status: "NO_HISTORICAL_DATA",
        records: [],
        heldNotices: [],
        missingCombinations: ["1~CS 2026 GOVT_SCHOOL_7_5 ST"],
        unsupportedYears: [],
        exactGroundedNumbers: [],
      },
      {
        collegeCodes: ["1"],
        programmeCodes: ["CS"],
        years: [2026],
        unsupportedYears: [],
        rounds: ["ROUND_3"],
        quota: "GOVT_SCHOOL_7_5",
        communities: ["ST"],
        communityExplicit: true,
        language: "en",
      }
    );
    assert.ok(missingReply.includes("does not establish that no allotment occurred or that admission was impossible"));

    assert.equal(externalCalls, 0, "Zero external LLM calls expected across all deterministic T03 paths");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
