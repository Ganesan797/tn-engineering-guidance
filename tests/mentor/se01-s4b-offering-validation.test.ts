import test from "node:test";
import assert from "node:assert/strict";
import { HISTORICAL_OBSERVATIONS } from "../../src/m5/historical-data.ts";
import {
  formatGovernedHistoricalReply,
  retrieveGovernedHistoricalRecords,
  type GovernedHistoricalQuery,
} from "../../src/mentor/governed-admission-retrieval.ts";
import { explainWithMentorAsync } from "../../src/mentor/index.ts";

const MOCK_ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

test("S4B: an explicitly named college/programme absent from governed offerings is not described as missing history", async () => {
  const response = await explainWithMentorAsync({
    intent: "GENERAL_GUIDANCE",
    m9Mode: true,
    language: "en",
    question: "MIT Chromepet 2026 BC cutoff for Civil?",
  }, { env: MOCK_ENV });

  assert.match(response.reply, /Which governed programme/i);
  assert.match(response.reply, /not verified as an offering|not verified in the current governed programme records/i);
  assert.match(response.reply, /CS|ME|EC/);
  assert.doesNotMatch(response.reply, /no verified approved historical observation for the requested scope/i);
  assert.doesNotMatch(response.reply, /\b1\d{2}\.\d{2}\b/);
});

test("S4B: valid requested pairs remain retrievable beside unverified pairs in a multi-programme request", () => {
  const availableObservation = HISTORICAL_OBSERVATIONS.getAll().find((observation) => {
    if (HISTORICAL_OBSERVATIONS.isObservationHeld(observation) || HISTORICAL_OBSERVATIONS.isCollegeHeld(observation.collegeCode)) return false;
    return Boolean(HISTORICAL_OBSERVATIONS.getGovernedOffering(observation.collegeCode, observation.programmeCode));
  });
  assert.ok(availableObservation, "fixture needs one governed historical observation");
  const collegeOfferings = HISTORICAL_OBSERVATIONS.getAllGovernedOfferings()
    .filter((offering) => offering.collegeCode === availableObservation.collegeCode);
  const otherGovernedCode = HISTORICAL_OBSERVATIONS.getAllGovernedOfferings()
    .map((offering) => offering.programmeCode)
    .find((code) => !collegeOfferings.some((offering) => offering.programmeCode === code));
  assert.ok(otherGovernedCode, "fixture needs a globally governed programme not offered by this college");

  const query: GovernedHistoricalQuery = {
    collegeCodes: [availableObservation.collegeCode],
    programmeCodes: [availableObservation.programmeCode, otherGovernedCode],
    years: [availableObservation.year],
    unsupportedYears: [],
    rounds: [availableObservation.round],
    quota: availableObservation.quota,
    communities: [availableObservation.allottedCategory],
    communityExplicit: true,
    language: "en",
  };
  const result = retrieveGovernedHistoricalRecords(query);

  assert.ok(result.records.some((record) => record.collegeCode === availableObservation.collegeCode && record.programmeCode === availableObservation.programmeCode));
  assert.deepEqual(result.unverifiedCombinations?.map((item) => [item.collegeCode, item.programmeCode]), [[availableObservation.collegeCode, otherGovernedCode]]);
  assert.ok(formatGovernedHistoricalReply(result, query).includes("not verified as an offering"));
});

test("S4B: a governed offering with no observation remains distinct from an unverified offering", () => {
  const collegeCode = "4";
  const programmeCode = HISTORICAL_OBSERVATIONS.getAllGovernedOfferings()
    .find((offering) => offering.collegeCode === collegeCode)?.programmeCode;
  assert.ok(programmeCode, "fixture college must have a governed programme");
  const query: GovernedHistoricalQuery = {
    collegeCodes: [collegeCode],
    programmeCodes: [programmeCode],
    years: [2020],
    unsupportedYears: [],
    rounds: "ALL",
    quota: "GENERAL_ACADEMIC",
    communities: ["BC"],
    communityExplicit: true,
    language: "en",
  };
  const result = retrieveGovernedHistoricalRecords(query);
  assert.equal(result.status, "NO_HISTORICAL_DATA");
  assert.equal(result.unverifiedCombinations?.length, 0);
  assert.match(formatGovernedHistoricalReply(result, query), /verified approved historical observation/i);
  assert.doesNotMatch(formatGovernedHistoricalReply(result, query), /Which governed programme/i);
});
