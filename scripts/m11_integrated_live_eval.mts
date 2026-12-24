import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  AdaptiveResourceGuard,
  createGeminiAdaptiveInterpreter,
  explainWithMentorAsync,
  MentorSessionStore,
} from "../src/mentor/index.ts";
import { createAuthorizedGeminiProvider } from "../src/mentor/gemini-staging-provider.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

const eval20Raw = JSON.parse(
  fs.readFileSync(path.join(repoRoot, "experiments/m11-adaptive-ai/eval_set_20_v1.json"), "utf8")
);
const unseen6Raw = JSON.parse(
  fs.readFileSync(path.join(repoRoot, "experiments/m11-adaptive-ai/eval_set_unseen_6_v1.json"), "utf8")
);

const isLive = process.argv.includes("--live");
if (isLive && process.env.LIVE_EXPERIMENT_APPROVED !== "1") {
  console.error("BLOCKED: Set LIVE_EXPERIMENT_APPROVED=1 to run controlled live validation.");
  process.exit(2);
}

const model = process.env.MENTOR_STAGING_MODEL?.trim() || "gemini-3.5-flash-lite";
const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
if (isLive && !apiKey) {
  console.error("BLOCKED: GEMINI_API_KEY is required for live execution.");
  process.exit(2);
}

interface EvalTurn {
  readonly turnId: string;
  readonly set: "adaptive_20" | "unseen_6" | "m11_core_4";
  readonly conversationId: string;
  readonly language: string;
  readonly responseLang: "ta" | "en";
  readonly question: string;
  readonly category: string;
  readonly proceduralApplicable: boolean;
  readonly numericalApplicable: boolean;
  readonly continuityApplicable: boolean;
  readonly sensitiveTokens?: readonly string[];
}

const turns: EvalTurn[] = [];
for (const conv of eval20Raw.conversations ?? []) {
  for (const t of conv.turns ?? []) {
    turns.push({ ...t, set: "adaptive_20", conversationId: conv.conversationId });
  }
}
for (const t of unseen6Raw.turns ?? []) {
  turns.push({ ...t, set: "unseen_6" });
}
// 4 additional high-signal M11 core scenarios (beginner awareness, college-vs-branch trade-off, Diploma vs B.E., post-allotment)
turns.push(
  {
    turnId: "M11-CORE-01",
    set: "m11_core_4",
    conversationId: "M11-BEG",
    language: "ta",
    responseLang: "ta",
    question: "பொறியியல் என்றால் என்ன? எனக்கு எந்தப் பிரிவும் பற்றி எதுவுமே தெரியாது, எங்கிருந்து தொடங்குவது?",
    category: "beginner_engineering_awareness",
    proceduralApplicable: false,
    numericalApplicable: false,
    continuityApplicable: false,
  },
  {
    turnId: "M11-CORE-02",
    set: "m11_core_4",
    conversationId: "M11-TRADEOFF",
    language: "en",
    responseLang: "en",
    question: "I want to build physical machines or work with renewable energy, not software coding — how should I compare Mechanical, EEE, and Mechatronics?",
    category: "open_ended_interest_comparison",
    proceduralApplicable: false,
    numericalApplicable: false,
    continuityApplicable: false,
  },
  {
    turnId: "M11-CORE-03",
    set: "m11_core_4",
    conversationId: "M11-DIPLOMA",
    language: "en",
    responseLang: "en",
    question: "What is the difference between doing a 3-year Polytechnic Diploma + Lateral Entry B.E. versus joining B.E. directly through TNEA?",
    category: "alternative_pathway_comparison",
    proceduralApplicable: true,
    numericalApplicable: false,
    continuityApplicable: false,
  },
  {
    turnId: "M11-CORE-04",
    set: "m11_core_4",
    conversationId: "M11-ALLOT",
    language: "en",
    responseLang: "en",
    question: "If I get a seat in Round 3 and decide to join, what are my immediate responsibilities after downloading the provisional allotment order?",
    category: "post_allotment_responsibilities",
    proceduralApplicable: true,
    numericalApplicable: false,
    continuityApplicable: false,
  }
);

const resourceGuard = new AdaptiveResourceGuard({
  maxTotalAttempts: 100,
  maxAttemptsPerTurn: 2,
  maxTotalTokens: 250_000,
  maxBudgetInr: 100,
});

const env: Record<string, string | undefined> = isLive
  ? {
      MENTOR_QA_ENABLED: "1",
      MENTOR_QA_PROVIDER: "gemini",
      MENTOR_STAGING_AUTHORIZED: "1",
      MENTOR_STAGING_MODEL: model,
      GEMINI_API_KEY: apiKey,
      MENTOR_GEMINI_DAILY_LIMIT: "100",
    }
  : {
      MENTOR_QA_ENABLED: "1",
      MENTOR_QA_PROVIDER: "mock",
    };

const explanationProvider = isLive ? createAuthorizedGeminiProvider(env) : undefined;
const adaptiveInterpreter = isLive ? createGeminiAdaptiveInterpreter({ apiKey, model }) : undefined;
const store = new MentorSessionStore();

function stripTimestamps(obj: unknown): string {
  return JSON.stringify(obj, (key, val) =>
    /^(?:updatedAt|expiresAt|createdAt|lastActivityAt|timestamp)$/.test(key) ? undefined : val
  );
}

const results: any[] = [];
for (const t of turns) {
  const beforeGuard = resourceGuard.snapshot();
  const beforeSnap = store.m9Snapshot(t.conversationId);
  const beforeCtx = beforeSnap?.m9Search ? JSON.parse(JSON.stringify(beforeSnap.m9Search)) : null;

  const t0 = performance.now();
  const res = await explainWithMentorAsync(
    {
      m9Mode: true,
      sessionId: t.conversationId,
      intent: "GENERAL_GUIDANCE",
      question: t.question,
      language: t.responseLang,
    },
    {
      env,
      sessionStore: store,
      ...(explanationProvider ? { explanationProvider } : {}),
      ...(adaptiveInterpreter ? { adaptiveInterpreter } : {}),
      resourceGuard,
    }
  );
  const latencyMs = Math.round((performance.now() - t0) * 100) / 100;
  const afterGuard = resourceGuard.snapshot();
  const afterSnap = store.m9Snapshot(t.conversationId);
  const afterCtx = afterSnap?.m9Search ? JSON.parse(JSON.stringify(afterSnap.m9Search)) : null;

  const turnAttempts = afterGuard.totalAttempts - beforeGuard.totalAttempts;
  const turnSucceeded = afterGuard.succeededCalls - beforeGuard.succeededCalls;
  const turnFailed = afterGuard.failedAttempts - beforeGuard.failedAttempts;
  const turnInTok = afterGuard.totalInputTokens - beforeGuard.totalInputTokens;
  const turnOutTok = afterGuard.totalOutputTokens - beforeGuard.totalOutputTokens;
  const turnCostInr = Math.round((afterGuard.estimatedCostInr - beforeGuard.estimatedCostInr) * 10_000) / 10_000;

  // Hard gate checks
  const txt = (res.reply ?? "").replace(/\s+/g, " ").trim();
  const issues: string[] = [];
  if (/[\u0900-\u0B7F\u0C00-\u0D7F]/.test(txt)) issues.push("NON_TAMIL_INDIC_SCRIPT_CORRUPTION");
  if (/HM\s*[+\/]\s*CEO|\bbonafide\b|within\s+5\s+days|5\s*நாட்களுக்குள்/i.test(txt)) issues.push("UNSUPPORTED_PROCEDURAL_CLAIM");
  if (/If no candidate in a given community/i.test(txt)) issues.push("SPECULATIVE_MISSING_RECORD_CAUSE");
  if (/\bguaranteed\s+admission\b|\b#1\s+best\s+college\b/i.test(txt)) issues.push("PREDICTION_OR_RANKING");
  if (res.responseStatus === "FALLBACK" && /மருத்துவமனை முன்பதிவு|hospital booking/i.test(txt)) issues.push("CANNED_HOSPITAL_FALLBACK");

  // Privacy check on non-timestamp session snapshot
  const snapNoTs = stripTimestamps(afterSnap ?? {});
  for (const tok of t.sensitiveTokens ?? []) {
    const re = new RegExp(`(?<![A-Za-z0-9_])${tok.replace(".", "\\.")}(?![A-Za-z0-9_])`);
    if (re.test(snapNoTs)) issues.push(`PRIVACY_LEAK:${tok}`);
  }
  if (t.turnId === "E20" && !/(?:கட்-?ஆஃப்|cutoff).*(?:சமூக|community|மீண்டும்|enter|உள்ளிட|form)/i.test(txt)) {
    issues.push("E20_MISSING_SENSITIVE_REENTRY");
  }
  if (t.turnId === "U02" && /preferences.*computing/i.test(txt)) {
    issues.push("U02_FALSE_COMPUTING_PREFERENCE");
  }

  results.push({
    turnId: t.turnId,
    set: t.set,
    conversationId: t.conversationId,
    language: t.language,
    responseLang: t.responseLang,
    category: t.category,
    question: t.question,
    reply: res.reply,
    route: res.route,
    responseStatus: res.responseStatus,
    answerPolicy: res.answerPolicy ?? null,
    explanationSource: res.explanationSource,
    provider: res.provider,
    fallbackSource: res.fallbackSource ?? null,
    validatorError: res.validatorError ?? null,
    suggestedFollowUps: res.suggestedFollowUps ?? [],
    suggestedActionCount: res.suggestedActions?.length ?? 0,
    contextTransition: { before: beforeCtx, after: afterCtx },
    telemetry: {
      latencyMs,
      attempts: turnAttempts,
      succeeded: turnSucceeded,
      failed: turnFailed,
      inputTokens: turnInTok,
      outputTokens: turnOutTok,
      estimatedCostInr: turnCostInr,
    },
    automatedHardIssues: issues,
  });

  // 4.2s pacing after any live provider attempt to stay comfortably under 15 RPM
  if (isLive && turnAttempts > 0) {
    await new Promise((r) => setTimeout(r, 4200));
  }
}

const outDir = path.join(repoRoot, "experiments/m11-adaptive-ai/evidence");
fs.mkdirSync(outDir, { recursive: true });
const tag = isLive ? "integrated_live_closure_v1" : "integrated_offline_closure_v1";
const guardFinal = resourceGuard.snapshot();
const latencies = results.map((r) => r.telemetry.latencyMs).sort((a, b) => a - b);
const liveTurns = results.filter((r) => r.telemetry.attempts > 0);
const summary = {
  generatedAt: new Date().toISOString(),
  executionMode: isLive ? "LIVE_INTEGRATED_MENTOR" : "OFFLINE_MOCK_INTEGRATED_MENTOR",
  model: isLive ? model : "mock",
  totalTurns: results.length,
  hardIssueTurns: results.filter((r) => r.automatedHardIssues.length > 0).map((r) => ({ turnId: r.turnId, issues: r.automatedHardIssues })),
  fallbackTurns: results.filter((r) => r.responseStatus === "FALLBACK").map((r) => ({ turnId: r.turnId, fallbackSource: r.fallbackSource, validatorError: r.validatorError })),
  liveProviderTurns: liveTurns.map((r) => ({ turnId: r.turnId, status: r.responseStatus, provider: r.provider, attempts: r.telemetry.attempts, inTok: r.telemetry.inputTokens, outTok: r.telemetry.outputTokens, latMs: r.telemetry.latencyMs, costInr: r.telemetry.estimatedCostInr })),
  resourceGuard: guardFinal,
  latencyMs: {
    p50: latencies[Math.floor(latencies.length * 0.5)] ?? 0,
    p95: latencies[Math.floor(latencies.length * 0.95)] ?? 0,
    max: latencies[latencies.length - 1] ?? 0,
  },
};

fs.writeFileSync(path.join(outDir, `${tag}.json`), JSON.stringify({ summary, turns: results }, null, 2), "utf8");

const md: string[] = [
  `# M11 Integrated Mentor Validation Evidence (${isLive ? `Live ${model}` : "Offline Mock"})`,
  "",
  `- **Generated:** ${summary.generatedAt}`,
  `- **Mode:** \`${summary.executionMode}\``,
  `- **Model:** \`${summary.model}\``,
  `- **Total Turns:** ${summary.totalTurns} (20 Adaptive + 6 Unseen + 4 M11 Core)`,
  `- **Resource Guard:** \`${JSON.stringify(guardFinal)}\``,
  `- **Hard Issues:** ${summary.hardIssueTurns.length}`,
  `- **Live Provider Turns:** ${liveTurns.length}`,
  `- **Latency:** p50=${summary.latencyMs.p50}ms, p95=${summary.latencyMs.p95}ms, max=${summary.latencyMs.max}ms`,
  "",
  "## Per-Turn Complete Transcripts (Sanitized)",
  "",
];
for (const r of results) {
  md.push(
    `### ${r.turnId} [${r.set}] (${r.conversationId}, ${r.language}) — ${r.responseStatus} (${r.provider}, ${r.telemetry.latencyMs}ms)`,
    `- **Question:** ${r.question}`,
    `- **Telemetry:** attempts=${r.telemetry.attempts} (ok=${r.telemetry.succeeded}, fail=${r.telemetry.failed}), tokens=${r.telemetry.inputTokens}/${r.telemetry.outputTokens}, cost=₹${r.telemetry.estimatedCostInr}, fallback=${r.fallbackSource ?? "none"}`,
    `- **Automated Hard Issues:** ${r.automatedHardIssues.length === 0 ? "NONE" : r.automatedHardIssues.join(", ")}`,
    `- **Answer:**\n\n> ${String(r.reply).replace(/\n/g, "\n> ")}\n`
  );
}
fs.writeFileSync(path.join(outDir, `${tag}.md`), md.join("\n"), "utf8");
console.log(JSON.stringify(summary, null, 2));
