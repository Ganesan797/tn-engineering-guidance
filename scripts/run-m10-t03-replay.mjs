import { readFileSync } from "node:fs";
import { explainWithMentorAsync, MentorSessionStore } from "../src/mentor/index.ts";

const benchmark = JSON.parse(readFileSync(new URL("../docs/planning/m10_student_conversation_benchmark_v1.json", import.meta.url), "utf8"));
const baseline = JSON.parse(readFileSync(new URL("../review-evidence/m10-t02/baseline-results.json", import.meta.url), "utf8"));
const baselineByTurn = new Map(baseline.primary_scenarios.flatMap((scenario) =>
  scenario.turns.map((turn) => [`${scenario.scenario_id}-T${turn.turn_number}`, turn])));
const rows = [];
for (const scenario of benchmark.scenarios) {
  const sessionStore = new MentorSessionStore();
  let providerCalls = 0;
  const provider = {
    name: "mock",
    async explain({ payload }) {
      providerCalls++;
      return { reply: payload.language === "ta"
        ? "பாடங்களைப் புரிந்து, தற்போதைய அதிகாரப்பூர்வத் தகவலை தனியாகச் சரிபார்த்து உங்கள் விருப்பத்தை நீங்களே முடிவு செய்யுங்கள்."
        : "Explore the subjects, verify current official facts separately, and decide your own preference." };
    },
  };
  for (const turn of scenario.turns) {
    const id = `${scenario.scenario_id}-T${turn.turn_number}`;
    const before = baselineByTurn.get(id);
    if (!before || before.exact_student_question !== turn.exact_student_question) {
      throw new Error(`T02 trace and frozen benchmark differ at ${id}`);
    }
    const callsBefore = providerCalls;
    const after = await explainWithMentorAsync({
      m9Mode: true,
      sessionId: scenario.scenario_id,
      question: turn.exact_student_question,
      language: turn.language === "en" ? "en" : "ta",
    }, {
      env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" },
      sessionStore,
      explanationProvider: provider,
    });
    const snapshot = sessionStore.m9Snapshot(scenario.scenario_id);
    rows.push({
      id,
      baseline: {
        route: before.route,
        responseStatus: before.responseStatus,
        explanationSource: before.explanationSource,
        geminiCall: before.geminiCall,
        intent: before.m9Effective?.intent ?? null,
        branchInterest: before.m9Effective?.educationalInterests?.branchInterest ?? null,
      },
      candidate: {
        route: after.route,
        responseStatus: after.responseStatus,
        answerPolicy: after.answerPolicy ?? null,
        explanationSource: after.explanationSource,
        injectedProviderCall: providerCalls > callsBefore,
        intent: after.m9Effective?.intent ?? null,
        branchInterest: snapshot?.preferences?.branchInterest ?? null,
        pendingSlots: snapshot?.m9PendingTask?.missingSlots ?? [],
        activeSearch: after.m9Effective?.activeSearch ?? {},
        actionKinds: after.suggestedActions?.map((action) => action.actionKind) ?? [],
        replyChanged: after.reply !== before.reply,
        replyLength: after.reply.length,
      },
    });
  }
}
if (rows.length !== 48) throw new Error(`Expected 48 turns, got ${rows.length}`);
process.stdout.write(`${JSON.stringify({
  benchmarkId: benchmark.benchmark_id,
  benchmarkSha: baseline.benchmark_sha,
  productBaselineSha: baseline.product_baseline_sha,
  method: "T02 live Gemini trace compared with T03 synthetic injected-provider replay; response-quality scores are not comparable",
  turns: rows,
}, null, 2)}\n`);
