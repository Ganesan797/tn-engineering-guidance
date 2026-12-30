import { retrieveGovernedHistoricalRecords } from '../../src/mentor/governed-admission-retrieval.ts';
import { validateLlmReply, UnsafeModelOutputError } from '../../src/mentor/output-validator.ts';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {explainWithMentorAsync, MentorSessionStore, createGeminiAdaptiveInterpreter} from '../../src/mentor/index.ts';
import {AdaptiveResourceGuard} from '../../src/mentor/adaptive-orchestration.ts';
import {GeminiStagingMentorProvider} from '../../src/mentor/gemini-staging-provider.ts';
const capturePath = process.env.SE01_S5_PRIVATE_CAPTURE;
const cap = capturePath ? JSON.parse(fs.readFileSync(capturePath, 'utf8')) : null;
const targets = new Set(['V02','V08','V05','V07','V09','Q08','R02','V10']);
const baseline = '78bbbcd02491581f02b2afa6efceef87773f621b';
const model = 'gemini-3.5-flash-lite';
const env = {MENTOR_QA_ENABLED:'1',MENTOR_QA_PROVIDER:'gemini',MENTOR_STAGING_AUTHORIZED:'1',MENTOR_STAGING_MODEL:model,GEMINI_API_KEY:'offline-fixture'};

test('S5 baseline replay uses captured provider responses and real Mentor session sequences', {
  skip: !cap && 'Set SE01_S5_PRIVATE_CAPTURE to the private capture path',
}, async (t) => {
  assert.equal(cap.version.commit, baseline);
  const store = new MentorSessionStore();
  const resourceGuard = new AdaptiveResourceGuard();
  const seen = new Set();
  for (const set of [cap.original16, cap.priorDefects15, cap.freshUnseen12]) {
    const relevant = new Set(set.filter(turn => targets.has(turn.id)).map(turn => turn.journey));
    for (const turn of set) {
      if (!relevant.has(turn.journey)) continue;
      await t.test(turn.id, async () => {
        const calls = { stage1: 0, stage3: 0 };
        const fetchImpl = async (_url, init) => {
          const request = JSON.parse(String(init.body));
          const stage = request.generationConfig?.responseMimeType === 'application/json' ? 'stage1' : 'stage3';
          const fixture = turn.rawProviderOutputs[stage][calls[stage]++];
          if (!fixture) return new Response('{}', { status: 503 });
          return Response.json({
            candidates: [{ content: { parts: [{ text: fixture.rawText }] }, finishReason: fixture.finishReason }],
            usageMetadata: fixture.usageMetadata,
          }, { status: fixture.httpStatus });
        };
        const options = {
          env,
          sessionStore: store,
          resourceGuard,
          adaptiveInterpreter: createGeminiAdaptiveInterpreter({ apiKey: 'offline-fixture', model, fetchImpl }),
          geminiProvider: new GeminiStagingMentorProvider({ apiKey: 'offline-fixture', model, fetchImpl }),
        };
        const actual = await explainWithMentorAsync({
          activePage: 'shortlist', m9Mode: true, sessionId: 's5-' + turn.set + '-' + turn.journey,
          language: turn.startLang, question: turn.question, resetTopic: false,
        }, options);
        if (targets.has(turn.id)) seen.add(turn.id);
        // Compare booleans so assertion output cannot print private replies or state.
        for (const key of ['reply', 'presentation', 'suggestedActions', 'conversationState', 'validatorError']) {
          assert.ok(JSON.stringify(actual[key]) === JSON.stringify(turn.res[key]), key + ' differs from baseline');
        }
        assert.equal(calls.stage1, turn.rawProviderOutputs.stage1.length);
        assert.equal(calls.stage3, turn.rawProviderOutputs.stage3.length);
      });
    }
  }
  assert.deepEqual([...seen].sort(), [...targets].sort());
});

test('S5 historical control keeps quota, programme, year and round independent', () => {
  const query = {
    collegeCodes: ['2709'], programmeCodes: ['EC', 'EE', 'BT'], years: [2024],
    unsupportedYears: [], rounds: ['ROUND_2'], quota: 'GENERAL_ACADEMIC',
    communities: ['BC'], communityExplicit: true, language: 'en',
  };
  const general = retrieveGovernedHistoricalRecords(query);
  assert.deepEqual(general.records.map(row => [row.programmeCode, row.derivedMinimumMark]), [['EE', 172.5]]);
  assert.deepEqual(general.missingCombinations, ['2709~EC 2024 GENERAL_ACADEMIC BC']);
  assert.deepEqual(general.unverifiedCombinations?.map(pair => pair.programmeCode), ['BT']);
  const quota = retrieveGovernedHistoricalRecords({ ...query, quota: 'GOVT_SCHOOL_7_5' });
  assert.ok(quota.records.some(row => row.programmeCode === 'EC' && row.derivedMinimumMark === 178));
});

test('S5 explanation control retains useful multilingual advice and rejects unsupported guarantees', () => {
  for (const [language, question, advice] of [
    ['en', 'How can I compare study options?', 'Read the syllabus and compare the practical projects.'],
    ['ta', 'படிப்புகளை எப்படி ஒப்பிடுவது?', 'பாடத்திட்டத்தைப் படித்து செய்முறைப் பயிற்சிகளை ஒப்பிடுங்கள்.'],
    ['en', 'Course options epdi compare panrathu?', 'Compare the subjects and ask what students build in their projects.'],
  ]) {
    const payload = { language, student_question: question, selected_offerings: [], directory_matches: [], retrieved_knowledge: [] };
    assert.equal(validateLlmReply(advice, payload), advice);
  }
  assert.throws(() => validateLlmReply('College 9999 guarantees admission at cutoff 200.', {
    language: 'en', student_question: 'Compare options', selected_offerings: [], directory_matches: [], retrieved_knowledge: [],
  }), UnsafeModelOutputError);
});
