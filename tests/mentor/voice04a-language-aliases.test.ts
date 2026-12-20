import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeMentorLanguageInput,
  toNormalizedMentorText,
} from "../../src/mentor/tamil-language-aliases.ts";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";
import {
  detectM9NamedCollegeCodes,
  detectM9Stage3Handoff,
  hasAmbiguousM9CollegeMention,
} from "../../src/mentor/m9-handoff.ts";

const mockEnv = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

function extractDigitSequences(text: string): string[] {
  return text.match(/\d+(?:\.\d+)?/g) ?? [];
}

test("VOICE-04A: Deterministic normalizer preserves original text, numbers, codes, and context-sensitive guards", () => {
  // 1. Numeric & code integrity across representative inputs
  const numericInputs = [
    "எ கட் ஆஃப் 185.5 பி சி கம்யூனிட்டி, சென்னைல சி எஸ் சி கவர்மெண்ட் காலேஜ்ஸ் கிடைக்குமா?",
    "172.25 கட் ஆஃப் எம்பிசி க்கு கோயம்புத்தூர்ல இசிஇஆர் இட் இப்புள் இ காலேஜஸ் காட்டுங்க.",
    "7.5% கவர்மெண்ட் ஸ்கூல் பாட்டால 164.5 cut off க்கு எந்த ரவுண்டுல வரலா?",
    "கோடு 1399 சிஐடி சென்னைக்கும் கோடு 2007 சிஐடி கோயம்புத்தூருக்கும் என்ன வித்தியாசம்?",
    "என் கம்யூனிட்டி ரங்க் 8500 கட் ஆஃப் 168.75 எஸ் சி கேடகரில சிஇஜி கோட் 1 அல்லது எம்ஐடி கோட் 4ல பார்க்கலாமா?",
    "IFET காலேஜ் கோட் 1408 எந்த டிஸ்ட்ரிக்ட்ல இருக்கு? அங்க ஏடி அண்ட் சிஎஸ்பிஎஸ் இருக்கா?",
  ];
  for (const input of numericInputs) {
    const res = normalizeMentorLanguageInput(input);
    assert.equal(res.original, input, "Original student input must never be mutated");
    assert.deepEqual(
      extractDigitSequences(res.normalized),
      extractDigitSequences(input),
      `Numeric sequences must never be altered: ${input}`
    );
  }

  // 2. BC vs PC guard
  const bcYes = normalizeMentorLanguageInput("என் கட் ஆஃப் 185.5 பி சி கம்யூனிட்டி");
  assert.match(bcYes.normalized, /\bBC\b/);
  const pcNo = normalizeMentorLanguageInput("கல்லூரிக்கு புது லேப்டாப் அல்லது பிசி வாங்கணுமா?");
  assert.doesNotMatch(pcNo.normalized, /\bBC\b/, "PC hardware context must NOT map பிசி to BC");

  // 3. CSE vs CSC (e-Sevai) guard
  const cseYes = normalizeMentorLanguageInput("சிஎஸ்சி எடுத்தா கோடிங் தெரியாம மேனேஜ் பண்ண முடியுமா?");
  assert.match(cseYes.normalized, /\bCSE\b/);
  const cscNo = normalizeMentorLanguageInput("இ-சேவை சிஎஸ்சி மையம் போய் ஆதார் எடுக்கணுமா?");
  assert.doesNotMatch(cscNo.normalized, /\bCSE\b/, "e-Sevai CSC context must NOT map சிஎஸ்சி to CSE");

  // 4. ECE vs colloquial Tamil "easy" (ஈசியா) guard
  const eceYes = normalizeMentorLanguageInput("ஈ சி க்கும் ட்ரிபிள் இ க்கும் என்ன டிஃபரென்ஸ்?");
  assert.match(eceYes.normalized, /\bECE\b/);
  assert.match(eceYes.normalized, /\bEEE\b/);
  const easyNo = normalizeMentorLanguageInput("இன்ஜினியரிங் படிக்க ஈசியா இருக்குமா?");
  assert.doesNotMatch(easyNo.normalized, /\bECE\b/, "Colloquial ஈசியா (easy) must NOT map to ECE");

  // 5. Government school vs government college preservation
  const schoolNorm = toNormalizedMentorText("7.5% கவர்மெண்ட் ஸ்கூல் கோட்டா 164.5 கட் ஆஃப்");
  assert.match(schoolNorm, /government school/i);
  const schoolSignal = detectM9Stage3Handoff("7.5% கவர்மெண்ட் ஸ்கூல் கோட்டா 164.5 கட் ஆஃப்");
  assert.equal(schoolSignal.type, null, "Government school must NOT leak GOVERNMENT college type");
  assert.equal(schoolSignal.quota, "GOVT_SCHOOL_7_5");

  // 6. Confusable phonetic mishears must NEVER be silently aliased
  const misheard = normalizeMentorLanguageInput("ஜேசிடி மற்றும் பிஎஸ்சி டெக் மற்றும் Chemist 88");
  assert.doesNotMatch(misheard.normalized, /\bGCT\b|\bPSG\b|\bChemistry\b|\bSC\b/);
  assert.deepEqual(detectM9NamedCollegeCodes("ஜேசிடி கோயம்புத்தூர் பற்றி சொல்லுங்க."), []);
});

test("VOICE-04A: CIT disambiguation preserved and 16 unseen Tamil/Tanglish/mixed questions behave safely", async () => {
  // Ambiguous CIT in Tamil script must still trigger ambiguity detection (1399 vs 2007)
  assert.equal(hasAmbiguousM9CollegeMention("சிஐடி பற்றி சொல்லுங்க."), true);
  const citAmbig = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-cit-ambig", question: "சிஐடி பற்றி சொல்லுங்க.", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  assert.match(citAmbig.reply, /1399/);
  assert.match(citAmbig.reply, /2007/);

  // 16 unseen realistic questions (natural Tamil, typed Tanglish, mixed transcripts, guards, follow-up)
  // U01: MBC + 175 cutoff + Coimbatore + ECE
  const u01 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u01", question: "எம்பிசி பிரிவுக்கு 175 கட் ஆஃப் கோவைல இசிஇ கல்லூரிகள் காட்டுங்க.", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  const u01Post = (u01.suggestedActions ?? []).find((a) => a.payload?.mode === "POST_COMPARISON");
  assert.equal(u01Post?.payload?.cutoff, "175");
  assert.equal(u01Post?.payload?.community, "MBC");
  assert.equal(u01Post?.payload?.branch, "EC");
  assert.equal(u01Post?.payload?.district, "Coimbatore");

  // U02: CEG code 1 + Computer Science
  const u02 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u02", question: "சிஇஜி கோட் 1ல கம்ப்யூட்டர் சயின்ஸ் இருக்கா?", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  assert.ok((u02.suggestedActions ?? []).some((a) => a.actionKind === "OPEN_COLLEGE" && a.canonicalIds.collegeCode === "1"));

  // U03: MIT code 4 + Mechanical
  const u03 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u03", question: "எம்ஐடி கோட் 4ல மெக்கானிக்கல் பற்றி சொல்லுங்க.", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  assert.ok((u03.suggestedActions ?? []).some((a) => a.actionKind === "OPEN_COLLEGE" && a.canonicalIds.collegeCode === "4"));

  // U04: GCT Coimbatore + EEE
  const u04 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u04", question: "ஜிசிடி கோயம்புத்தூர்ல ட்ரிபிள் இ இருக்கா?", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  assert.ok((u04.suggestedActions ?? []).some((a) => a.actionKind === "OPEN_COLLEGE" && a.canonicalIds.collegeCode === "2005"));

  // U05: Explicit both CIT 1399 & 2007 comparison
  const u05 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u05", question: "கோடு 1399 சிஐடி சென்னை மற்றும் கோடு 2007 சிஐடி கோயம்புத்தூர் ஒப்பிடுங்க.", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  const u05Codes = (u05.suggestedActions ?? []).map((a) => a.canonicalIds.collegeCode).filter(Boolean);
  assert.ok(u05Codes.includes("1399") && u05Codes.includes("2007"));

  // U06: BC vs PC negative guard in Mentor
  const u06 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u06", question: "கல்லூரிக்கு புது லேப்டாப் அல்லது பிசி வாங்கணுமா?", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  assert.equal((u06.suggestedActions ?? []).some((a) => a.payload?.community === "BC"), false);

  // U07: ECE vs colloquial "easy" negative guard in Mentor
  const u07 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u07", question: "இன்ஜினியரிங் படிக்க ஈசியா இருக்குமா?", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  assert.equal(u07.m9Effective?.activeSearch?.branch, undefined);

  // U08: CSE vs e-Sevai CSC negative guard in Mentor
  const u08 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u08", question: "இ-சேவை சிஎஸ்சி மையம் போய் வருமான சான்றிதழ் வாங்கணுமா?", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  assert.equal(u08.m9Effective?.activeSearch?.branch, undefined);

  // U09: 7.5% government school quota must NOT set GOVERNMENT college type
  const u09 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u09", question: "கவர்மெண்ட் ஸ்கூல் 6 முதல் 12 வரை படிச்சேன், 7.5% ஒதுக்கீடு கிடைக்குமா?", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  assert.equal(u09.m9Effective?.activeSearch?.institutionType, undefined);

  // U10: Biotechnology vs Biomedical in Tamil script
  const u10 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u10", question: "பயோ டெக்னாலஜி மற்றும் பயோ மெடிக்கல் வித்தியாசம் என்ன?", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  assert.equal(u10.m9Effective?.intent, "EDUCATIONAL_EXPLORATION");

  // U11: CSBS + coding in Tamil script
  const u11 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u11", question: "சிஎஸ்பிஎஸ் எடுத்தா கோடிங் எவ்வளவு இருக்கும்?", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  assert.equal(u11.m9Effective?.intent, "EDUCATIONAL_EXPLORATION");

  // U12: Upward movement in Tamil speech script
  const u12 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u12", question: "அப்வாட் மொமெண்ட் கொடுத்தா சீட் போகுமா?", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  assert.equal(u12.m9Effective?.intent, "EDUCATIONAL_EXPLORATION");

  // U13: Autonomous vs Affiliated syllabus in Tamil speech script
  const u13 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u13", question: "அட்டானமஸ் காலேஜ் மற்றும் அஃபிலியேட்டட் காலேஜ் சிலபஸ் வேறுபடுமா?", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  assert.ok(u13.reply.length > 20);

  // U14: Multi-turn follow-up Mechanical -> Mechatronics (preserves original Tamil text in history!)
  const followStore = new MentorSessionStore();
  await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u14", question: "மெக்கானிக்கல் பற்றி சொல்லுங்க.", language: "ta" },
    { env: mockEnv, sessionStore: followStore }
  );
  const originalT2 = "இல்ல மெக்கட்ரானிக்ஸ் கேட்டேன், அதுல கோடிங் எவ்வளவு இருக்கும்?";
  const u14t2 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u14", question: originalT2, language: "ta" },
    { env: mockEnv, sessionStore: followStore }
  );
  assert.equal(u14t2.m9Effective?.intent, "EDUCATIONAL_EXPLORATION");
  assert.equal(normalizeMentorLanguageInput(originalT2).original, originalT2, "Original student text must remain untouched");
  const lastStudentTurn = (u14t2.conversationState?.recentTurns ?? []).filter((t) => t.role === "student").at(-1);
  assert.ok(lastStudentTurn && !/Mechatronics|coding/i.test(lastStudentTurn.text), "Conversation state privacy minimization preserved");

  // U15: Unseen Tamil-script college search (Chennai + government + CSE)
  const u15 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u15", question: "சென்னைல சிஎஸ்இ கவர்மெண்ட் காலேஜஸ் காட்டுங்க.", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  assert.equal(u15.m9Effective?.activeSearch?.district, "Chennai");
  assert.equal(u15.m9Effective?.activeSearch?.branch, "CS");
  assert.equal(u15.m9Effective?.activeSearch?.institutionType, "GOVERNMENT");

  // U16: Misheard college acronym must NOT silently resolve to GCT (2005)
  const u16 = await explainWithMentorAsync(
    { m9Mode: true, sessionId: "v4a-u16", question: "ஜேசிடி கோயம்புத்தூர் பற்றி சொல்லுங்க.", language: "ta" },
    { env: mockEnv, sessionStore: new MentorSessionStore() }
  );
  assert.equal((u16.suggestedActions ?? []).some((a) => a.actionKind === "OPEN_COLLEGE" && a.canonicalIds.collegeCode === "2005"), false);
});
