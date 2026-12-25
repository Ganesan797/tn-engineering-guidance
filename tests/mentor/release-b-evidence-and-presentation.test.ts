import test from "node:test";
import assert from "node:assert/strict";
import { lookupEvidenceRecord, listTrackPortalCards } from "../../src/mentor/evidence-registry.ts";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";

const env = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

test("Release B adaptive interpreter response retains its structured presentation", async () => {
  const adaptiveInterpreter = {
    name: "release-b-test-interpreter", model: "test-model",
    async interpret() {
      return { model: this.model, inputTokens: 10, outputTokens: 10, latencyMs: 1, rawJson: {
        activeTrack: "tn_awareness", learnerStage: "zero_knowledge", primaryIntent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
        secondaryIntents: [], requestedEntities: { collegeCodes: [], ambiguousCollegeAliases: [], branchCodes: [] },
        publicFilters: {}, contextReference: "NONE", topicTransition: "CONTINUE", clarificationRequirement: { needed: false },
        requiredEvidenceTypes: [], responseComplexity: "DIRECT", recommendedResponseMode: "DIRECT_VERIFIED",
      } };
    },
  };
  const response = await explainWithMentorAsync({ m9Mode: true, sessionId: "release-b-adaptive-presentation", language: "en", question: "12th Bio-Maths mudichiten, enna padikkalam?" }, { env, sessionStore: new MentorSessionStore(), adaptiveInterpreter });
  assert.equal(response.presentation?.kind, "awareness_cards");
});

test("Release B evidence wrapper preserves governed verification, gaps and holds", () => {
  assert.equal(lookupEvidenceRecord("tnea", "2005", "institution_type").status, "verified");
  assert.equal(lookupEvidenceRecord("tnea", "2005", "official_website").officialUrl?.startsWith("https://"), true);
  assert.equal(lookupEvidenceRecord("tnea", "2005", "fee_schedule").status, "unknown");
  assert.equal(lookupEvidenceRecord("tnea", "1516", "offering_status").status, "held");
  assert.equal(lookupEvidenceRecord("tnea", "1122", "accreditation_naac").status, "reported");
  assert.equal(lookupEvidenceRecord("tnea", "2718", "fee_schedule").status, "expired");
  const portals = listTrackPortalCards("tn_awareness", "bio");
  for (const id of ["tnea", "tnmedical", "tnau", "14417", "seven_point_five"]) assert.ok(portals.some((item) => item.entityId === id), id);
  assert.ok(portals.every((item) => !item.officialUrl || item.officialUrl.startsWith("https://")));
});

test("Release B historical chain has compact, sourced rows and keeps legacy reply", async () => {
  const sessionStore = new MentorSessionStore();
  const questions = [
    "Show me 2024, 2025 and 2026 Mechanical historical cutoffs for GCT Coimbatore (2005) under OC",
    "What about ECE in the same college?", "Same info under 7.5% quota",
  ];
  for (const question of questions) {
    const result = await explainWithMentorAsync({ m9Mode: true, sessionId: "release-b-history", language: "en", question }, { env, sessionStore });
    assert.equal(result.presentation?.kind, "historical_table");
    if (result.presentation?.kind !== "historical_table") continue;
    assert.match(result.reply, /Governed historical provisional allotment observations/);
    assert.match(result.presentation.subjectLabel, /2005/);
    assert.ok(result.presentation.rows.every((row) => !row.collegeLabel && !/Document|GENERAL ACADEMIC|pp\./i.test(row.value)));
    assert.ok(result.presentation.sources.length > 0);
    assert.ok(result.presentation.sources.every((source) => source.title && source.locator));
    assert.doesNotMatch(JSON.stringify(result.presentation), /student@example\.com|9876543210|185\.5/);
  }
});

test("Release B comparison and affordability use compact evidence factors", async () => {
  const sessionStore = new MentorSessionStore();
  const compare = await explainWithMentorAsync({ m9Mode: true, sessionId: "release-b-compare", language: "en", question: "Compare GCT 2005 and PSG Tech 2006 for ECE" }, { env, sessionStore });
  assert.equal(compare.presentation?.kind, "comparison_factors");
  if (compare.presentation?.kind !== "comparison_factors") return;
  assert.deepEqual(compare.presentation.options.map((option) => option.id), ["2005", "2006"]);
  assert.ok(compare.presentation.factors.some((factor) => factor.factor === "Fee schedule" && factor.values.every((value) => value.status === "unknown")));
  assert.ok(compare.presentation.options.every((option) => option.officialUrl?.startsWith("https://")));
  const fees = await explainWithMentorAsync({ m9Mode: true, sessionId: "release-b-compare", language: "en", question: "Which one is more affordable?" }, { env, sessionStore });
  assert.equal(fees.presentation?.kind, "comparison_factors");
  if (fees.presentation?.kind === "comparison_factors") {
    assert.equal(fees.presentation.factors[0]?.factor, "Institution type");
    assert.ok(fees.presentation.factors.some((factor) => factor.factor === "Fee-relief schemes"));
    assert.match(fees.presentation.summary, /exact current fees are unavailable/i);
  }
});

test("Release B awareness cards retain track scope and verified portal links", async () => {
  for (const [question, track] of [
    ["I finished 12th Bio-Maths, where should I start for engineering?", "tnea"],
    ["12th Bio-Maths mudichiten, enna padikkalam?", "tn_awareness"],
    ["12th Commerce mudichiten, engineering illama vera enna good options irukku?", "tn_awareness"],
  ] as const) {
    const result = await explainWithMentorAsync({ m9Mode: true, sessionId: question, language: "en", question }, { env, sessionStore: new MentorSessionStore() });
    assert.equal(result.presentation?.kind, "awareness_cards");
    assert.equal(result.presentation?.track, track);
    if (result.presentation?.kind === "awareness_cards") {
      assert.ok(result.presentation.cards.some((card) => card.id === "14417"));
      assert.ok(result.presentation.cards.every((card) => !card.officialUrl || card.officialUrl.startsWith("https://")));
      assert.match(result.presentation.caveat ?? "", /TNEA Engineering only/i);
    }
  }
});
