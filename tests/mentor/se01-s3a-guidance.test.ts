import test from "node:test";
import assert from "node:assert/strict";
import { explainWithMentorAsync, MentorSessionStore, type AdaptiveInterpreterProvider, type MentorExplanationProvider } from "../../src/mentor/index.ts";
import { validateLlmReply } from "../../src/mentor/output-validator.ts";
import { MAX_GROUNDED_COMPARISON_EXPLANATION_LENGTH, type LlmContextPayload } from "../../src/mentor/types.ts";

const ENV = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };

function makeInterpreter(input: {
  intent?: "COLLEGE_OR_BRANCH_COMPARISON" | "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION" | "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION";
  collegeCodes?: readonly string[];
  branchCodes?: readonly string[];
  secondaryIntents?: readonly string[];
} = {}): AdaptiveInterpreterProvider {
  return {
    name: "se01-s3a-sanitized-interpreter",
    model: "recorded-synthetic",
    async interpret() {
      return {
        rawJson: {
          activeTrack: "tnea",
          learnerStage: "exploring",
          primaryIntent: input.intent ?? "COLLEGE_OR_BRANCH_COMPARISON",
          secondaryIntents: input.secondaryIntents ?? ["PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION"],
          requestedEntities: {
            collegeCodes: input.collegeCodes ?? ["2005", "2007"],
            ambiguousCollegeAliases: [],
            branchCodes: input.branchCodes ?? ["ME"],
          },
          publicFilters: { branchCodes: input.branchCodes ?? ["ME"] },
          contextReference: "NONE",
          comparisonContextScope: "NEW_COMPARISON",
          topicTransition: "CONTINUE",
          clarificationRequirement: { needed: false },
          requiredEvidenceTypes: ["INSTITUTIONAL_PROFILE", "BRANCH_CAREER_PROFILE", "AFFORDABILITY_SCHOLARSHIP"],
          responseComplexity: "COMPLEX_TRADEOFF",
          recommendedResponseMode: "GROUNDED_EXPLANATION",
        },
        model: "recorded-synthetic",
        inputTokens: 0,
        outputTokens: 0,
        latencyMs: 0,
      };
    },
  };
}

function provider(reply: string): MentorExplanationProvider {
  return { name: "mock", async explain() { return { reply }; } };
}

test("SE-01-S3A keeps the complete grounded college comparison explanation and presentation", async () => {
  const reply = [
    "Government College of Technology, Coimbatore (2005) is a Government institution; Coimbatore Institute of Technology (2007) is Government-Aided. That describes institution type, not the final cost for a particular student.",
    "Mechanical Engineering commonly includes mechanics, thermodynamics, manufacturing and design. These subjects can lead students to explore product design, production, maintenance, energy systems or higher study, depending on later projects and qualifications. Compare the course structure and practical work in each current programme document; this general branch description does not verify either college's labs, internships or outcomes.",
    "The verified historical directory does not provide the current annual tuition or hostel fee schedule for either college. At CIT, confirm whether the specific seat is Aided/Regular or Self-Supporting because those categories can have different fee schedules. At both colleges, ask for the current tuition, hostel and mess schedule, then check applicable concessions with the official office. A student's interests and total costs can be compared without ranking the colleges or predicting an outcome.",
  ].join("\n\n");
  assert.ok(reply.length > 900 && reply.length < 1800);
  const response = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: "se01-s3a-q06",
    language: "en",
    question: "Compare GCT (2005) and Coimbatore Institute of Technology (2007) for Mechanical learning, practical work and possible pathways. What should I check before deciding?",
  }, {
    env: ENV,
    sessionStore: new MentorSessionStore(),
    adaptiveInterpreter: makeInterpreter({ intent: "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION" }),
    explanationProvider: provider(reply),
  });
  assert.equal(response.validatorError, null, response.validatorError?.detail);
  assert.equal(response.answerPolicy, "LLM_GROUNDED_EXPLANATION");
  assert.ok(response.reply.length > 900, `expected full explanation; got ${response.reply.length} chars`);
  assert.match(response.reply, /Government College of Technology.*2005/);
  assert.match(response.reply, /Coimbatore Institute of Technology.*2007/);
  assert.match(response.reply, /does not provide the current annual tuition or hostel fee schedule/i);
  assert.match(response.reply, /check applicable concessions/i);
  assert.match(response.reply, /without ranking the colleges or predicting an outcome/i);
  assert.equal(response.presentation?.kind, "comparison_factors");
  if (response.presentation?.kind === "comparison_factors") {
    assert.equal(response.presentation.narrative ?? response.presentation.summary, response.reply);
  }
  const adversariallyLongReply = Array.from({ length: 70 }, () => "A student can compare subjects, practical activities and learning trade-offs using current reviewed guidance.").join(" ");
  const hardBounded = validateLlmReply(adversariallyLongReply, {
    intent: "EXPLAIN_SELECTED_RESULT",
    language: "en",
    student_question: "Compare learning and practical work.",
    selected_offerings: [],
    shortlist_order_immutable: [],
    truth_boundary: "Use only governed facts and reviewed general guidance.",
  } satisfies LlmContextPayload, [], [], Number.MAX_SAFE_INTEGER);
  assert.ok(hardBounded.length <= MAX_GROUNDED_COMPARISON_EXPLANATION_LENGTH);
  assert.match(hardBounded, /current reviewed guidance\.$/);
});

test("SE-01-S3A preserves all Tamil comparison obligations rather than chopping the final checklist", async () => {
  const reply = [
    "GCT (2005) அரசு கல்லூரி; CIT (2007) அரசு உதவி பெறும் கல்லூரி. இது கல்லூரி வகையை மட்டும் காட்டுகிறது; உங்கள் இறுதி செலவைத் தீர்மானிக்காது.",
    "மெக்கானிக்கல் பிரிவில் இயந்திரவியல், வெப்பவியல், உற்பத்தி மற்றும் வடிவமைப்பு போன்ற பாடங்களைப் படிக்கலாம். பாடத்திட்டமும் நடைமுறைப் பணிகளும் எந்தக் கல்லூரியில் எப்படி உள்ளன என்பதை அந்த ஆண்டின் அதிகாரப்பூர்வ பாடத்திட்டத்தில் தனியாகச் சரிபார்க்க வேண்டும்; இந்தப் பொதுவான விளக்கம் குறிப்பிட்ட ஆய்வகம், பயிற்சி வாய்ப்பு அல்லது வேலை முடிவை உறுதிப்படுத்தாது.",
    "சரிபார்க்க வேண்டியவை: (1) CIT-இல் உங்கள் இருக்கை Aided/Regular அல்லது Self-Supporting வகையா, அதற்கான தற்போதைய கல்விக் கட்டணம் என்ன; (2) இரு கல்லூரிகளிலும் விடுதி மற்றும் உணவுக் கட்டணம் எவ்வளவு; (3) உங்களுக்குப் பொருந்தக்கூடிய அரசு கட்டணச் சலுகை அல்லது உதவித்தொகைக்கு என்ன தகுதி மற்றும் விண்ணப்ப ஆவணங்கள் தேவை. சரியான தொகையை இங்கு உள்ள வரலாற்றுத் தரவிலிருந்து உறுதிப்படுத்த முடியாது; கல்லூரியின் தற்போதைய அதிகாரப்பூர்வக் கட்டண அட்டவணையையும் உதவித்தொகை அலுவலகத்தையும் பாருங்கள்.",
  ].join("\n\n");
  assert.ok(reply.length > 900 && reply.length < 1800);
  const response = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: "se01-s3a-q08",
    language: "ta",
    question: "இந்த இரண்டு கல்லூரிகளிலும் மெக்கானிக்கல் படிப்பு, கட்டணம், விடுதி மற்றும் உதவித்தொகை பற்றி என்னென்ன சரிபார்க்க வேண்டும்?",
  }, {
    env: ENV,
    sessionStore: new MentorSessionStore(),
    adaptiveInterpreter: makeInterpreter({ secondaryIntents: ["SCHOLARSHIP_OR_AFFORDABILITY"] }),
    explanationProvider: provider(reply),
  });
  assert.equal(response.validatorError, null, response.validatorError?.detail);
  assert.ok(response.reply.length > 900, `expected complete Tamil explanation; got ${response.reply.length} chars`);
  assert.match(response.reply, /Aided\/Regular.*Self-Supporting/s);
  assert.match(response.reply, /விடுதி.*உணவு/s);
  assert.match(response.reply, /உதவித்தொகை|சலுகை/);
  assert.match(response.reply, /https:\/\/www\.gct\.ac\.in/);
  assert.match(response.reply, /https:\/\/www\.cit\.edu\.in/);
  assert.match(response.reply, /₹1,000/);
  assert.equal(response.presentation?.kind, "comparison_factors");
});

test("SE-01-S3A U11 guidance stays on the asked fields and rejects personal family assumptions", async () => {
  const response = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: "se01-s3a-u11",
    language: "en",
    question: "I am curious about aircraft maintenance, flight systems and space propulsion. What subjects and practical learning should I explore, and what career directions can follow?",
  }, {
    env: ENV,
    sessionStore: new MentorSessionStore(),
    adaptiveInterpreter: makeInterpreter({
      intent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION",
      collegeCodes: [],
      branchCodes: [],
      secondaryIntents: ["COLLEGE_OR_BRANCH_COMPARISON"],
    }),
    explanationProvider: provider("Aircraft maintenance, Aerospace Engineering and Aeronautical Engineering can involve different combinations of mechanics, propulsion, materials, flight systems and practical maintenance work. Compare the current course subjects and qualifications required for each route, and ask a teacher which official programme pages describe the relevant training. Possible work directions should be checked against current qualification and licensing requirements."),
  });
  assert.doesNotMatch(response.reply, /your parents|family expectations|pressuring you/i);
  assert.match(response.reply, /aircraft|flight|propulsion/i);
  assert.match(response.reply, /curricul|teacher|programme|program/i);
  assert.equal(response.validatorError?.category ?? null, null);
  assert.throws(() => validateLlmReply(
    "Balancing personal curiosity with family expectations can feel tricky. You can explore this together with your family.",
    { student_question: "I am curious about aircraft maintenance and space propulsion." } as never,
  ), /assumed unprovided personal family context/);
  const rejected = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: "se01-s3a-u11-rejected-claim",
    language: "en",
    question: "I am curious about aircraft maintenance, flight systems and space propulsion. What subjects and practical learning should I explore, and what career directions can follow?",
  }, {
    env: ENV,
    sessionStore: new MentorSessionStore(),
    adaptiveInterpreter: makeInterpreter({ intent: "OPEN_ENDED_CAREER_OR_BRANCH_EXPLORATION", collegeCodes: [], branchCodes: [] }),
    explanationProvider: provider("Balancing personal curiosity with family expectations can feel tricky, but looking at how aircraft maintenance, flight systems and space propulsion work can help. You can explore this together with your family by trying a small paper design and asking a teacher about the relevant subjects."),
  });
  assert.doesNotMatch(rejected.reply, /family expectations|together with your family|parents are pressuring/i);
  assert.match(rejected.reply, /aircraft|flight|propulsion|subjects|explore/i);
});

test("SE-01-S3A provider failure retains governed comparison identities and unknown fee limits", async () => {
  const response = await explainWithMentorAsync({
    m9Mode: true,
    sessionId: "se01-s3a-fallback",
    language: "en",
    question: "Compare GCT (2005) and Coimbatore Institute of Technology (2007) for Mechanical study and affordability; include what is not known.",
  }, {
    env: ENV,
    sessionStore: new MentorSessionStore(),
    adaptiveInterpreter: makeInterpreter({ intent: "PERSONAL_TRADEOFF_OR_COUNSELLING_DECISION" }),
    explanationProvider: {
      name: "mock",
      async explain() { throw new Error("synthetic provider unavailable"); },
    },
  });
  assert.equal(response.responseStatus, "FALLBACK");
  assert.equal(response.explanationSource, "DETERMINISTIC");
  assert.equal(response.provider, "none");
  assert.match(response.reply, /2005/);
  assert.match(response.reply, /2007/);
  assert.match(response.reply, /fee|cost|கட்டண|செலவு/i);
  assert.ok(response.reply.length <= MAX_GROUNDED_COMPARISON_EXPLANATION_LENGTH, `fallback exceeded its explicit bound: ${response.reply.length}`);
  assert.equal(response.presentation?.kind, "comparison_factors");
  assert.ok(response.suggestedActions.every((action) => action.actionKind !== "REQUEST_FILTER_VIEW" || action.payload.mode === "POST_COMPARISON"));
});
