import test from "node:test";
import assert from "node:assert/strict";
import { COHORT_300_METADATA } from "../../src/m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS } from "../../src/m5/historical-data.ts";
import { APPROVED_BRANCH_COPY, isReleasedBranchCopy } from "../../src/m4/branch-copy.ts";
import {
  buildM9DirectoryGrounding,
  detectM9NamedCollegeCodes,
  detectM9Stage3Handoff,
  hasAmbiguousM9CollegeMention,
} from "../../src/mentor/m9-handoff.ts";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";
import { selectM9AnswerPolicy } from "../../src/mentor/m9-answer-policy.ts";

const matrix = [
  { code: "2005", alias: "GCT", type: "GOVERNMENT", branches: ["CS", "EC", "EE", "ME", "EI", "IB"] },
  { code: "1", alias: "CEG", type: "UNIVERSITY", branches: ["CS", "EC", "EE", "ME", "GI"] },
  { code: "4", alias: "MIT", type: "UNIVERSITY", branches: ["AE", "EC", "EI", "RA"] },
  { code: "2006", alias: "PSGCT", type: "AIDED", branches: ["EC", "EE", "ME", "TX", "IY"] },
  { code: "2007", alias: "CIT Coimbatore", type: "AIDED", branches: ["CS", "CH", "ME"] },
  { code: "1112", alias: "RMD", type: "SFC", branches: ["CS", "CU", "EC", "EE"] },
] as const;

async function ask(question: string, language: "en" | "ta" = "en") {
  let calls = 0;
  const result = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: "gq04-generic-" + question + "-" + language,
    question,
    language,
  }, {
    env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" },
    sessionStore: new MentorSessionStore(),
    explanationProvider: {
      name: "gemini",
      async explain() {
        calls += 1;
        return { reply: "Unsupported college has excellent placements and a guaranteed opportunity." };
      },
    },
  });
  return { result, calls };
}

test("GQ-04 generic identity and exact programme grounding span governed institution types and programme families", () => {
  for (const institution of matrix) {
    const meta = COHORT_300_METADATA[institution.code];
    assert.ok(meta, "expected governed institution " + institution.code);
    assert.equal(meta.type, institution.type);
    for (const programmeCode of institution.branches) {
      const offering = HISTORICAL_OBSERVATIONS.getGovernedOffering(institution.code, programmeCode);
      assert.ok(offering, "expected governed pair " + institution.code + "~" + programmeCode);
      const question = "Does " + institution.alias + " offer " + offering.programmeName + "?";
      const named = detectM9NamedCollegeCodes(question);
      assert.ok(named.includes(institution.code), question + " resolves its governed institution");
      const signal = detectM9Stage3Handoff(question);
      assert.equal(signal.branch, programmeCode, question + " resolves the exact governed programme");
      const grounding = buildM9DirectoryGrounding({ signal, question, language: "en" });
      const exact = grounding.directoryMatches.find((entry) => entry.college_code === institution.code);
      assert.ok(exact, question + " returns the exact governed directory entry");
      assert.ok(exact.matching_branches.includes(programmeCode));
    }
  }

  assert.deepEqual(detectM9NamedCollegeCodes("Aalim Muhammed Salegh College of Engineering"), ["1101"]);
  assert.deepEqual(detectM9NamedCollegeCodes("Does PSG Tech offer CSE?"), ["2006"]);
  assert.deepEqual(detectM9NamedCollegeCodes("Compare PSG Tech and CIT Coimbatore"), ["2006", "2007"]);
  assert.equal(hasAmbiguousM9CollegeMention("Does PSG offer CSE?"), true);
  assert.deepEqual(detectM9NamedCollegeCodes("Does an unknown institute offer CSE?"), []);
});

test("GQ-04 reviewed policy requires coverage for every explicitly requested branch", () => {
  const common = {
    intent: "EDUCATIONAL_EXPLORATION" as const,
    question: "Compare ECE and EEE",
    hasReviewedBranchContent: true,
    hasGovernedDirectoryMatch: false,
    hasNamedCollege: false,
    hasExplicitDirectoryRequest: false,
    hasExplicitReviewedBranchQuestion: true,
    hasGovernedDirectoryAction: false,
  };
  assert.equal(selectM9AnswerPolicy({ ...common, requestedBranchCodes: ["EC", "EE"], reviewedBranchCodes: ["EC", "EE"] }), "REVIEWED_EDUCATIONAL");
  assert.equal(selectM9AnswerPolicy({ ...common, requestedBranchCodes: ["EC", "EE"], reviewedBranchCodes: ["EC"] }), "UNKNOWN_VERIFICATION_REQUIRED");

  const releasedCodes = new Set(APPROVED_BRANCH_COPY.filter(isReleasedBranchCopy).map((profile) => profile.id));
  assert.equal(releasedCodes.has("CS"), true);
  assert.equal(releasedCodes.has("IB"), false, "Industrial Bio Technology is a governed offering without released reviewed curriculum copy");
});

test("GQ-04 selects generic reviewed content only for covered branch questions", async () => {
  const study = await ask("What will I study in Mechanical Engineering?");
  assert.equal(study.calls, 0);
  assert.equal(study.result.answerPolicy, "REVIEWED_EDUCATIONAL");
  assert.equal(study.result.explanationSource, "REVIEWED_EDUCATIONAL");
  assert.match(study.result.reply, /mechanics|heat transfer|machine design/i);

  const career = await ask("What career paths can I explore after ECE?");
  assert.equal(career.calls, 0);
  assert.equal(career.result.answerPolicy, "REVIEWED_EDUCATIONAL");
  assert.match(career.result.reply, /exploration directions|areas to investigate|higher study/i);

  const comparison = await ask("What is the difference between ECE and EEE?");
  assert.equal(comparison.calls, 0);
  assert.equal(comparison.result.answerPolicy, "REVIEWED_EDUCATIONAL");
  assert.match(comparison.result.reply, /ECE.*EEE|EEE.*ECE/i);

  const incomplete = await ask("What will I study in Industrial Bio Technology?");
  assert.equal(incomplete.result.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED");
  assert.notEqual(incomplete.result.explanationSource, "REVIEWED_EDUCATIONAL");
  assert.equal(incomplete.calls, 0, "lack of reviewed curriculum is an evidence gap, not an invitation to invent");
});

test("GQ-04 separates directory facts from institution-specific curriculum and unsupported attributes", async () => {
  const offer = await ask("Does GCT offer Electronics and Instrumentation Engineering?");
  assert.equal(offer.result.answerPolicy, "GOVERNED_DETERMINISTIC");
  assert.equal(offer.result.explanationSource, "DETERMINISTIC");
  assert.equal(offer.calls, 0);
  assert.match(offer.result.reply, /2005.*ELECTRONICS AND INSTRUMENTATION ENGINEERING/i);

  const namedCurriculum = await ask("What subjects will I study in GCT CSE?");
  assert.equal(namedCurriculum.result.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED");
  assert.match(namedCurriculum.result.reply, /General branch guidance.*not a verified syllabus for this college/i);
  assert.match(namedCurriculum.result.reply, /check this college’s current syllabus/i);
  assert.match(namedCurriculum.result.reply, /computer fundamentals|programming languages/i, "reviewed branch learning remains useful alongside the unknown college syllabus");
  assert.equal(namedCurriculum.calls, 0);

  const unreviewedPair = await ask("What will I study in RMD Computer Science and Business Systems?");
  assert.equal(unreviewedPair.result.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED");
  assert.match(unreviewedPair.result.reply, /doesn’t have reviewed curriculum details|don’t have reviewed curriculum details/i);
  assert.match(unreviewedPair.result.reply, /COMPUTER SCIENCE AND ENGINEERING AND BUSSINESS SYSTEMS/i);
  assert.doesNotMatch(unreviewedPair.result.reply, /CSE \(Computer Science and Engineering\).*study/i);
  assert.equal(unreviewedPair.calls, 0);

  const attributes = await ask("What labs, fees, internships and placements are available at GCT for CSE?");
  assert.equal(attributes.result.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED");
  assert.match(attributes.result.reply, /Current college-specific fee amounts are not verified here/i);
  assert.equal(attributes.calls, 0);
  assert.doesNotMatch(attributes.result.reply, /excellent placements|guaranteed opportunity/i);
});

test("GQ-04 clarifies college ambiguity and keeps college comparisons neutral", async () => {
  const ambiguous = await ask("Does PSG offer CSE?");
  assert.equal(ambiguous.result.answerPolicy, "CLARIFICATION");
  assert.equal(ambiguous.calls, 0);
  assert.match(ambiguous.result.reply, /matches more than one governed record/i);
  assert.doesNotMatch(ambiguous.result.reply, /lists COMPUTER SCIENCE AND ENGINEERING/i);

  const comparison = await ask("Compare GCT and CEG");
  assert.equal(comparison.result.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED");
  assert.equal(comparison.calls, 0);
  assert.match(comparison.result.reply, /Governed directory/i);
  assert.doesNotMatch(comparison.result.reply, /GCT is (?:best|better)|CEG is (?:best|better)|placement rate/i);

  const unknown = await ask("Does Unlisted Institute offer Mechanical Engineering?");
  assert.equal(unknown.result.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED");
  assert.equal(unknown.calls, 0);
  assert.doesNotMatch(unknown.result.reply, /excellent placements|guaranteed opportunity/i);

  const unsupportedPair = await ask("Does GCT offer Artificial Intelligence and Data Science?");
  assert.equal(unsupportedPair.result.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED");
  assert.equal(unsupportedPair.calls, 0);
  assert.match(unsupportedPair.result.reply, /can’t verify this exact college|cannot verify this exact college/i);
  assert.doesNotMatch(unsupportedPair.result.reply, /GCT.*lists.*AI & DS/i);

  const noBranch = await ask("What will I study in Aalim Muhammed Salegh College of Engineering?");
  assert.equal(noBranch.result.answerPolicy, "UNKNOWN_VERIFICATION_REQUIRED");
  assert.equal(noBranch.calls, 0);
  assert.match(noBranch.result.reply, /Which branch would you like to explore/i);
  assert.doesNotMatch(noBranch.result.reply, /CSE|Computer Science/i);
});

test("GQ-04 retains deterministic admission evidence and Tamil/Tanglish follow-ups", async () => {
  const historical = await ask("My cutoff is 185 BC. Compare GCT CSE historical observations.");
  assert.equal(historical.result.answerPolicy, "GOVERNED_DETERMINISTIC");
  assert.equal(historical.result.explanationSource, "DETERMINISTIC");
  assert.equal(historical.calls, 0);
  assert.ok(historical.result.suggestedActions?.some((action) => action.actionKind === "REQUEST_FILTER_VIEW"));

  const tamil = await ask("GCT-ல் மின்னணு மற்றும் கருவியியல் பாடம் உள்ளதா?", "ta");
  assert.equal(tamil.result.answerPolicy, "GOVERNED_DETERMINISTIC");
  assert.equal(tamil.result.explanationSource, "DETERMINISTIC");
  assert.match(tamil.result.reply, /மின்னணு மற்றும் கருவியியல்|பட்டியலில்|படிப்ப/i);
  assert.match(tamil.result.reply, /இந்தக் கல்லூரியின் சரிபார்க்கப்பட்ட பாடத்திட்டம் அல்ல/i);
  assert.equal(tamil.calls, 0);

  const tanglish = await ask("GCT la EI irukka?", "ta");
  assert.equal(tanglish.calls, 0);
  assert.equal(tanglish.result.answerPolicy, "GOVERNED_DETERMINISTIC");
  assert.equal(tanglish.result.explanationSource, "DETERMINISTIC");

  const store = new MentorSessionStore();
  const followupProvider = { name: "gemini", async explain() { throw new Error("reviewed context should avoid provider dispatch"); } };
  const first = await explainWithMentorAsync({ m9Mode: true, sessionId: "gq04-languages", question: "What will I study in ECE?", language: "en" }, { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, sessionStore: store, explanationProvider: followupProvider });
  const tamilFollowup = await explainWithMentorAsync({ m9Mode: true, sessionId: "gq04-languages", question: "அதில் வேலை வாய்ப்புகள் என்ன?", language: "ta" }, { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, sessionStore: store, explanationProvider: followupProvider });
  const tanglishFollowup = await explainWithMentorAsync({ m9Mode: true, sessionId: "gq04-languages", question: "Adhula career paths enna?", language: "ta" }, { env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" }, sessionStore: store, explanationProvider: followupProvider });
  assert.equal(first.answerPolicy, "REVIEWED_EDUCATIONAL");
  assert.equal(tamilFollowup.answerPolicy, "REVIEWED_EDUCATIONAL");
  assert.equal(tanglishFollowup.answerPolicy, "REVIEWED_EDUCATIONAL");
  assert.equal(tamilFollowup.explanationSource, "REVIEWED_EDUCATIONAL");
  assert.equal(tanglishFollowup.explanationSource, "REVIEWED_EDUCATIONAL");
  assert.equal(tamilFollowup.conversationState?.preferences.branchInterest, "EC");
  assert.equal(tanglishFollowup.conversationState?.preferences.branchInterest, "EC");
});
