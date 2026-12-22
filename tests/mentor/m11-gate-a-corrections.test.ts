import test from "node:test";
import assert from "node:assert/strict";
import { compareOffering } from "../../src/m5/comparison-engine.ts";
import { HISTORICAL_OBSERVATIONS, HistoricalRepository } from "../../src/m5/historical-data.ts";
import {
  MentorSessionStore,
  buildM9DeterministicCollegePreview,
  buildM9DirectoryGrounding,
  detectM9Stage3Handoff,
  explainWithMentorAsync,
  formatGovernedHistoricalReply,
  getOfficialKnowledgeUnit,
  retrieveGovernedHistoricalRecords,
  type LlmContextPayload,
  type MentorExplanationProvider,
} from "../../src/mentor/index.ts";

const MOCK_ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

test("Gate A F01: Official knowledge accuracy for K06 (G.O. 221 Sec 7.1), K03 (7.5% verification), and K08 (Pudhumai Penn portal)", async () => {
  // F01-A: K06 exact expense categories (tuition, hostel, development) & hostel vs mess distinction
  const k06 = getOfficialKnowledgeUnit("K06");
  assert.ok(k06.clauseReference.includes("Section 7.1") && k06.clauseReference.includes("221"));
  assert.ok(k06.en.includes("tuition fee, hostel fee, and development fee"));
  assert.ok(k06.en.includes("distinguish hostel fees from mess expenses"));
  assert.ok(!/cover(?:s|age)\s+(?:for\s+)?tuition,\s*counselling/i.test(k06.en), "Must not claim counselling fee coverage");
  assert.ok(k06.ta.includes("கல்விக் கட்டணம்") && k06.ta.includes("விடுதிக் கட்டணம்") && k06.ta.includes("மேம்பாட்டுக் கட்டணம்"));
  assert.ok(k06.ta.includes("விடுதிக் கட்டணம் (Hostel Fee) வேறு, உணவுச் செலவு (Mess Expenses) வேறு"));

  // F01-B: K03 and router.ts remove unsupported EMIS, Headmaster, and district/CEO procedural claims
  const k03 = getOfficialKnowledgeUnit("K03");
  assert.ok(k03.en.includes("Class 6 to Class 12") && k03.en.includes("not independently verified here") && k03.en.includes("tneaonline.org"));
  assert.ok(k03.ta.includes("6 முதல் 12-ஆம் வகுப்பு") && k03.ta.includes("தனித்தனியே உறுதிப்படுத்தப்படவில்லை") && k03.ta.includes("tneaonline.org"));
  for (const forbidden of ["EMIS", "Headmaster", "CEO", "தலைமை ஆசிரியர்"]) {
    assert.ok(!k03.en.includes(forbidden) && !k03.ta.includes(forbidden), `K03 must not assert unsupported procedural claim: ${forbidden}`);
  }

  const router75 = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "Am I eligible for 7.5% govt school fee waiver?" },
    { env: MOCK_ENV }
  );
  assert.equal(router75.route, "INSUFFICIENT_EVIDENCE");
  for (const forbidden of ["EMIS", "Headmaster", "CEO"]) {
    assert.ok(!router75.reply.includes(forbidden), `router.ts must not assert unsupported procedural claim: ${forbidden}`);
  }
  assert.ok(router75.reply.includes("tneaonline.org"));

  // F01-C: K08 Pudhumai Penn retains official Social Welfare Dept reference and removes unsupported Nodal Officer / UMIS / direct portal claims
  const k08 = getOfficialKnowledgeUnit("K08");
  assert.equal(k08.sourceUrl, "https://www.tnsocialwelfare.tn.gov.in/");
  for (const forbidden of ["pudhumaipenn.tn.gov.in", "Nodal Officer", "UMIS", "ஒருங்கிணைப்பாளர்"]) {
    assert.ok(!k08.en.includes(forbidden) && !k08.ta.includes(forbidden), `K08 must not assert unsupported portal/workflow claim: ${forbidden}`);
  }
  assert.ok(k08.en.includes("require official verification") && k08.en.includes("tnsocialwelfare.tn.gov.in"));
  assert.ok(k08.ta.includes("உறுதிப்படுத்தப்படவில்லை") && k08.ta.includes("tnsocialwelfare.tn.gov.in"));
});

test("Gate A F02: No implicit CS default when programme is omitted across colleges, languages, and transitions", async () => {
  // 1. GCT (2005) without programme -> neutral clarification, zero CS cutoff numbers
  const gctNoProg = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "What was the 2026 BC cutoff for GCT Coimbatore?" },
    { env: MOCK_ENV }
  );
  assert.equal(gctNoProg.route, "DETERMINISTIC");
  assert.ok(gctNoProg.reply.includes("Which governed programme"), "Must ask for programme clarification");
  assert.ok(!/\b1\d{2}\.\d{2}\b/.test(gctNoProg.reply), "Must not output CS cutoff figures as college-wide cutoff");

  // 2. Another college without programme (PSG Tech 2006 EN, CEG 1 TA, MIT 4 Tanglish)
  for (const tc of [
    { q: "PSG Tech 2025-2026 OC cutoff?", lang: "en" as const, code: "2006" },
    { q: "CEG (1) 2026 BC கட்-ஆஃப் என்ன?", lang: "ta" as const, code: "1" },
    { q: "MIT Chromepet 2026 BC cutoff evlo?", lang: "ta" as const, code: "4" },
  ]) {
    const res = await explainWithMentorAsync(
      { intent: "GENERAL_GUIDANCE", m9Mode: true, language: tc.lang, question: tc.q },
      { env: MOCK_ENV }
    );
    assert.equal(res.route, "DETERMINISTIC");
    assert.ok(res.reply.includes(tc.code), `Must list available programmes for college ${tc.code}`);
    assert.ok(!/\b1\d{2}\.\d{2}\b/.test(res.reply), `Must not silently default to CS cutoff for ${tc.q}`);
  }

  // 3. Explicit CS request succeeds with exact governed figure
  const gctCs = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "GCT Coimbatore 2026 Round 1 BC cutoff for CSE?" },
    { env: MOCK_ENV }
  );
  const exactGctCs = HISTORICAL_OBSERVATIONS.getExactObservation({
    year: 2026, stage: "PROVISIONAL_ALLOTMENT", round: "ROUND_1", quota: "GENERAL_ACADEMIC",
    collegeCode: "2005", programmeCode: "CS", allottedCategory: "BC",
    metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
  })!;
  assert.ok(gctCs.reply.includes(exactGctCs.derivedMinimumMark.toFixed(2)));

  // 4. Explicit non-CS request (Mechanical ME) succeeds with exact ME figure
  const gctMe = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "GCT Coimbatore 2026 Round 1 BC cutoff for Mechanical?" },
    { env: MOCK_ENV }
  );
  const exactGctMe = HISTORICAL_OBSERVATIONS.getExactObservation({
    year: 2026, stage: "PROVISIONAL_ALLOTMENT", round: "ROUND_1", quota: "GENERAL_ACADEMIC",
    collegeCode: "2005", programmeCode: "ME", allottedCategory: "BC",
    metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
  })!;
  assert.ok(gctMe.reply.includes(exactGctMe.derivedMinimumMark.toFixed(2)));
  assert.ok(!gctMe.reply.includes(exactGctCs.derivedMinimumMark.toFixed(2)));

  // 5. College change to a college that does NOT offer previous branch (MIT does not offer Civil CE) -> asks clarification, never defaults to CS
  const mitCivil = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "MIT Chromepet 2026 BC cutoff for Civil?" },
    { env: MOCK_ENV }
  );
  assert.ok(mitCivil.reply.includes("Which governed programme") && !/\b1\d{2}\.\d{2}\b/.test(mitCivil.reply));

  // 6. Ambiguous Regular/SS on MIT CSE -> lists both CS [Regular] and CM [Self-Supporting (SS)] separately
  const mitCse = await explainWithMentorAsync(
    { intent: "GENERAL_GUIDANCE", m9Mode: true, language: "en", question: "MIT Chromepet 2026 Round 1 BC cutoff for CSE?" },
    { env: MOCK_ENV }
  );
  assert.ok(mitCse.reply.includes("[Regular]") && mitCse.reply.includes("[Self-Supporting (SS)]"));
});

test("Gate A F03: Exact sourceTitle + page locator provenance preserved & missing-record wording never implies no allotment occurred", () => {
  // F03-A: Exact sourceTitle and locator preserved in student-facing output
  const q = {
    collegeCodes: ["4"],
    programmeCodes: ["CS"],
    years: [2026],
    unsupportedYears: [],
    rounds: ["ROUND_1" as const],
    quota: "GENERAL_ACADEMIC" as const,
    communities: ["BC" as const],
    communityExplicit: true,
    language: "en" as const,
  };
  const ret = retrieveGovernedHistoricalRecords(q);
  assert.equal(ret.status, "AVAILABLE");
  const exact = HISTORICAL_OBSERVATIONS.getExactObservation({
    year: 2026, stage: "PROVISIONAL_ALLOTMENT", round: "ROUND_1", quota: "GENERAL_ACADEMIC",
    collegeCode: "4", programmeCode: "CS", allottedCategory: "BC",
    metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
  })!;
  const rendered = formatGovernedHistoricalReply(ret, q);
  assert.ok(rendered.includes(exact.sourceTitle), `Rendered reply must preserve exact sourceTitle: ${exact.sourceTitle}`);
  assert.ok(rendered.includes(exact.locator), `Rendered reply must preserve exact locator: ${exact.locator}`);
  assert.ok(rendered.includes("Derived Provisional Allotment Minimum Mark"));
  assert.ok(rendered.includes("official closing value unavailable"));

  // F03-B: Missing-record wording (EN + TA) never implies no allotment occurred
  for (const lang of ["en", "ta"] as const) {
    const missing = formatGovernedHistoricalReply(
      {
        status: "NO_HISTORICAL_DATA",
        records: [],
        heldNotices: [],
        missingCombinations: ["1~CS 2026 GOVT_SCHOOL_7_5 ST"],
        unsupportedYears: [],
        exactGroundedNumbers: [],
      },
      { ...q, language: lang }
    );
    assert.ok(!/no allotment was recorded/i.test(missing), "Must not imply no allotment occurred");
    assert.ok(!/ஒதுக்கீடு பதிவாகாமல்/i.test(missing), "Tamil must not imply no allotment occurred");
    if (lang === "en") {
      assert.ok(missing.includes("does not establish that no allotment occurred"));
    } else {
      assert.ok(missing.includes("இதனால் அங்கு ஒதுக்கீடு நடக்கவில்லை என்றோ"));
    }
  }
});

test("Gate A Bounded Gaps: Synthetic non-1516 college-level & offering-level held probes across all integration paths + mock-provider privacy capture", async () => {
  // 1. Offering-level hold (4~EC held, 4~CS approved) + college-level hold (2005 all held)
  const synthRepo = new HistoricalRepository([
    {
      candidateId: "SYN-2005-HELD",
      year: 2026, stage: "PROVISIONAL_ALLOTMENT", sourceTitle: "Synth Held College",
      round: "ROUND_1", quota: "GENERAL_ACADEMIC", collegeCode: "2005", programmeCode: "CS",
      allottedCategory: "BC", metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
      derivedMinimumMark: 194.25, allotmentCount: 5, locator: "p.99", isHeld: true,
      holdNotice: "College 2005 synthetic governance hold.",
    },
    {
      candidateId: "SYN-4-EC-HELD",
      year: 2026, stage: "PROVISIONAL_ALLOTMENT", sourceTitle: "Synth Held Offering",
      round: "ROUND_1", quota: "GENERAL_ACADEMIC", collegeCode: "4", programmeCode: "EC",
      allottedCategory: "BC", metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
      derivedMinimumMark: 191.75, allotmentCount: 4, locator: "p.101", isHeld: true,
      holdNotice: "Offering 4~EC synthetic governance hold.",
    },
    {
      candidateId: "SYN-4-CS-OK",
      year: 2026, stage: "PROVISIONAL_ALLOTMENT", sourceTitle: "Synth Approved Offering",
      round: "ROUND_1", quota: "GENERAL_ACADEMIC", collegeCode: "4", programmeCode: "CS",
      allottedCategory: "BC", metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK",
      derivedMinimumMark: 198.0, allotmentCount: 12, locator: "p.100", isHeld: false, holdNotice: null,
    },
  ]);

  assert.equal(synthRepo.isCollegeHeld("2005"), true);
  assert.equal(synthRepo.isCollegeHeld("4"), false);
  assert.equal(synthRepo.isOfferingHeld("4", "EC"), true);
  assert.equal(synthRepo.isOfferingHeld("4", "CS"), false);

  // compareOffering blocks offering-level hold while allowing non-held sibling
  assert.equal(compareOffering({ studentCutoff: 192, year: 2026, stage: "PROVISIONAL_ALLOTMENT", round: "ROUND_1", quota: "GENERAL_ACADEMIC", community: "BC", collegeCode: "4", programmeCode: "EC", metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK" }, synthRepo).status, "HELD_NEEDS_REVIEW");
  assert.equal(compareOffering({ studentCutoff: 199, year: 2026, stage: "PROVISIONAL_ALLOTMENT", round: "ROUND_1", quota: "GENERAL_ACADEMIC", community: "BC", collegeCode: "4", programmeCode: "CS", metricType: "DERIVED_PROVISIONAL_ALLOTMENT_MINIMUM_MARK" }, synthRepo).status, "AVAILABLE");

  // Offering-level hold notice identifies specific programme (not misleading college-wide hold)
  const offHoldRet = retrieveGovernedHistoricalRecords(
    { collegeCodes: ["4"], programmeCodes: ["EC"], years: [2026], unsupportedYears: [], rounds: ["ROUND_1"], quota: "GENERAL_ACADEMIC", communities: ["BC"], communityExplicit: true, language: "en" },
    synthRepo
  );
  assert.equal(offHoldRet.status, "HELD_NEEDS_REVIEW");
  assert.equal(offHoldRet.exactGroundedNumbers.length, 0);
  const offHoldText = formatGovernedHistoricalReply(offHoldRet, { collegeCodes: ["4"], programmeCodes: ["EC"], years: [2026], unsupportedYears: [], rounds: ["ROUND_1"], quota: "GENERAL_ACADEMIC", communities: ["BC"], communityExplicit: true, language: "en" });
  assert.ok(offHoldText.includes("4") && offHoldText.includes("EC") && offHoldText.includes("specific programme offering"));
  assert.ok(!offHoldText.includes("191.75"));

  // Preview and Directory Grounding exclude held college 2005 and held offering 4~EC
  const sigEc = detectM9Stage3Handoff("Chennai ECE 190 BC");
  const prevEc = buildM9DeterministicCollegePreview(sigEc, "en", synthRepo);
  assert.ok(!prevEc.directoryMatches.some((m) => m.college_code === "2005"), "Held college 2005 must not appear in preview");
  assert.ok(!prevEc.directoryMatches.some((m) => m.college_code === "4"), "Held offering 4~EC must not appear in ECE preview");
  assert.ok(!prevEc.groundedNumbers.includes(194.25) && !prevEc.groundedNumbers.includes(191.75));

  const dirGrounding = buildM9DirectoryGrounding({
    signal: detectM9Stage3Handoff("Tell me about MIT Chromepet and GCT"),
    question: "Tell me about MIT Chromepet and GCT",
    language: "en",
    repository: synthRepo,
  });
  assert.ok(!dirGrounding.directoryMatches.some((m) => m.college_code === "2005"), "Held college 2005 must not enter Gemini grounding");
  const mitMatch = dirGrounding.directoryMatches.find((m) => m.college_code === "4");
  assert.ok(mitMatch && !mitMatch.matching_branches.includes("EC"), "Held offering 4~EC must not enter Gemini grounding");

  // 2. Mock-provider payload capture for mixed admission + educational question with synthetic PII/marks
  const capturedPayloads: Array<{ payload: LlmContextPayload; question: string }> = [];
  const spyProvider: MentorExplanationProvider = {
    name: "mock-privacy-spy",
    mode: "MOCK_ONLY",
    async explain(payload, question) {
      capturedPayloads.push({ payload, question });
      return {
        text: "Mechanical and Electronics engineering focus on different core fundamentals. Explore both syllabi to see which fits your curiosity.",
        providerStatus: "OK",
      };
    },
  };

  await explainWithMentorAsync(
    {
      intent: "GENERAL_GUIDANCE",
      m9Mode: true,
      language: "en",
      question: "I like robotics and electronics; call me at 9876543210 or student@example.com — which branch explores embedded systems?",
    },
    { env: MOCK_ENV, explanationProvider: spyProvider, sessionStore: new MentorSessionStore() }
  );

  assert.ok(capturedPayloads.length >= 1, "Spy provider must capture outbound payload for open educational question");
  const serialized = JSON.stringify(capturedPayloads[0]);
  assert.ok(!serialized.includes("9876543210"), "Phone number must be redacted before provider dispatch");
  assert.ok(!serialized.includes("student@example.com"), "Email must be redacted before provider dispatch");
  assert.ok(!("studentCutoff" in capturedPayloads[0]!.payload), "Raw studentCutoff must never be part of LlmContextPayload");
});
