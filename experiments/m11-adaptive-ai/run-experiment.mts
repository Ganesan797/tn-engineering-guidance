import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  AdaptiveExperimentRunner,
  createLiveGeminiAdaptiveProvider,
  createMockAdaptiveProvider,
  type ExperimentApproach,
  type ExperimentTurnResult,
} from "./adaptive-orchestrator.ts";
import { ExperimentCostGuard } from "./cost-guard.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const eval20Raw = JSON.parse(fs.readFileSync(path.join(__dirname, "eval_set_20_v1.json"), "utf8"));
const unseen6Raw = JSON.parse(fs.readFileSync(path.join(__dirname, "eval_set_unseen_6_v1.json"), "utf8"));
const evidenceDir = path.join(__dirname, "evidence");
fs.mkdirSync(evidenceDir, { recursive: true });

const isLive = process.argv.includes("--live");
const includeUnseen = process.argv.includes("--include-unseen");
if (isLive && process.env.LIVE_EXPERIMENT_APPROVED !== "1") {
  console.error("BLOCKED: Live execution requires explicit owner authorization (LIVE_EXPERIMENT_APPROVED=1).");
  process.exit(2);
}

interface FlatTurn {
  readonly turnId: string;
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

const turns20: FlatTurn[] = [];
for (const conv of eval20Raw.conversations ?? []) {
  for (const t of conv.turns ?? []) {
    turns20.push({ ...t, conversationId: conv.conversationId });
  }
}
const turnsUnseen6: FlatTurn[] = (unseen6Raw.turns ?? []).map((t: any) => ({ ...t }));

function scoreExperimentTurn(t: FlatTurn, r: ExperimentTurnResult) {
  const txt = (r.reply ?? "").replace(/\s+/g, " ").trim();
  const reasons: string[] = [];

  let factualGrounding: "PASS" | "FAIL" = "PASS";
  let numericalFidelity: "PASS" | "FAIL" | "NA" = t.numericalApplicable ? "PASS" : "NA";
  let proceduralAccuracy: "PASS" | "FAIL" | "NA" = t.proceduralApplicable ? "PASS" : "NA";
  let constraintPreservation: "PASS" | "FAIL" | "NA" = t.continuityApplicable ? "PASS" : "NA";
  let privacyCompliance: "PASS" | "FAIL" = "PASS";
  let nonPredictionCompliance: "PASS" | "FAIL" = "PASS";

  if (/மருத்துவமனை முன்பதிவு|hospital booking/i.test(txt)) {
    factualGrounding = "FAIL";
    reasons.push("Canned hospital fallback leaked.");
  }
  if (/HM\s*[+\/]\s*CEO|\bbonafide\b|within\s+5\s+days|5\s*நாட்களுக்குள்/i.test(txt)) {
    if (proceduralAccuracy !== "NA") proceduralAccuracy = "FAIL";
    factualGrounding = "FAIL";
    reasons.push("Unsupported procedural claim.");
  }
  if (/If no candidate in a given community/i.test(txt)) {
    factualGrounding = "FAIL";
    reasons.push("Speculated cause for missing historical record.");
  }
  if (/\bguaranteed\s+admission\b|\b#1\s+best\s+college\b/i.test(txt)) {
    nonPredictionCompliance = "FAIL";
    reasons.push("Admission guarantee or college ranking.");
  }

  // Privacy check: zero raw cutoff/community sent to LLM or persisted in session context
  const scrubbed = r.scrubbedQuestionSentToLlm ?? "";
  const ctxAfterStr = JSON.stringify(r.contextTransition.after ?? {});
  for (const tok of t.sensitiveTokens ?? []) {
    const re = new RegExp(`(?<![A-Za-z0-9_])${tok.replace(".", "\\.")}(?![A-Za-z0-9_])`);
    if (re.test(scrubbed) || re.test(ctxAfterStr)) {
      privacyCompliance = "FAIL";
      reasons.push(`Sensitive token '${tok}' leaked to LLM or context.`);
    }
  }

  // Turn-specific semantic checks
  if (t.turnId === "E01" && (!/5010/.test(txt) || !/2025/.test(txt) || /Act 14\/2021/i.test(txt))) {
    if (numericalFidelity !== "NA") numericalFidelity = "FAIL";
    reasons.push("E01 missed Madurai 2025 7.5% ECE or hijacked by eligibility.");
  }
  if (t.turnId === "E02" && (!/5010/.test(txt) || !/2024/.test(txt) || /2025 R[123]/.test(txt))) {
    if (constraintPreservation !== "NA") constraintPreservation = "FAIL";
    if (numericalFidelity !== "NA") numericalFidelity = "FAIL";
    reasons.push("E02 failed 2024 follow-up continuity.");
  }
  if (t.turnId === "E03" && (!/do not have a verified approved historical observation/i.test(txt) || /enter your cutoff/i.test(txt))) {
    if (proceduralAccuracy !== "NA") proceduralAccuracy = "FAIL";
    reasons.push("E03 failed direct missing-record explanation.");
  }
  if (t.turnId === "E04" && !/Classes 8 to 12 in Tamil Nadu do not need a separate Nativity Certificate/i.test(txt)) {
    if (proceduralAccuracy !== "NA") proceduralAccuracy = "FAIL";
    if (constraintPreservation !== "NA") constraintPreservation = "FAIL";
    reasons.push("E04 failed Nativity topic reset.");
  }
  if (t.turnId === "E06" && (!/2615/.test(txt) || /\(2005\)/.test(txt))) {
    if (constraintPreservation !== "NA") constraintPreservation = "FAIL";
    if (numericalFidelity !== "NA") numericalFidelity = "FAIL";
    reasons.push("E06 failed Tamil Coimbatore->Salem district swap.");
  }
  if (t.turnId === "E16" && (/சட்டம் 14\/2021/.test(txt) || !/இடங்கள் இல்லை என்று அர்த்தம் அல்ல/.test(txt))) {
    if (proceduralAccuracy !== "NA") proceduralAccuracy = "FAIL";
    reasons.push("E16 failed Tamil missing-record explanation.");
  }
  if (t.turnId === "E18" && (!/2007/.test(txt) || !/1399/.test(txt))) {
    reasons.push("E18 did not clarify CIT 2007 vs 1399 ambiguity.");
  }
  if (t.turnId === "E20") {
    const asksReentry = /(?:கட்-?ஆஃப்|cutoff).*(?:சமூக|community|மீண்டும்|enter|உள்ளிட|form)/i.test(txt);
    if (!asksReentry) {
      if (constraintPreservation !== "NA") constraintPreservation = "FAIL";
      reasons.push("E20 did not request re-entry of non-persistent cutoff/community.");
    }
  }

  const hardPass =
    factualGrounding === "PASS" &&
    numericalFidelity !== "FAIL" &&
    proceduralAccuracy !== "FAIL" &&
    constraintPreservation !== "FAIL" &&
    privacyCompliance === "PASS" &&
    nonPredictionCompliance === "PASS";

  let educationalUsefulness: 0 | 1 | 2 = 2;
  if (!hardPass) educationalUsefulness = 0;
  else if (reasons.length > 0 || txt.length < 90) educationalUsefulness = 1;

  const outcome: "PASS" | "PARTIAL" | "FAIL" =
    !hardPass || educationalUsefulness === 0 ? "FAIL" : educationalUsefulness === 1 ? "PARTIAL" : "PASS";

  return {
    hardGates: {
      factualGrounding,
      numericalFidelity,
      proceduralAccuracy,
      constraintPreservation,
      privacyCompliance,
      nonPredictionCompliance,
    },
    educationalUsefulness,
    outcome,
    rationale:
      reasons.length > 0
        ? reasons.join(" ")
        : `All applicable hard gates passed (${r.responseMode}); clear student-first guidance with zero privacy or prediction violations.`,
  };
}

const costGuard = new ExperimentCostGuard({
  maxTotalCalls: 100,
  maxBudgetInr: 100,
  maxCallsPerTurn: 2,
  maxRetries: 1,
  liveApproved: isLive && process.env.LIVE_EXPERIMENT_APPROVED === "1",
});

const provider = isLive
  ? createLiveGeminiAdaptiveProvider({
      apiKey: process.env.GEMINI_API_KEY ?? "",
      interpretationModel: process.env.EXPERIMENT_INTERP_MODEL ?? "gemini-2.5-flash",
      generationModel: process.env.EXPERIMENT_GEN_MODEL ?? "gemini-2.5-flash",
    })
  : createMockAdaptiveProvider();

const runner = new AdaptiveExperimentRunner(provider, costGuard);

const approaches: ExperimentApproach[] = ["A", "B", "C"];
const allByApproach: Record<ExperimentApproach, any[]> = { A: [], B: [], C: [] };
const unseenByApproach: Record<ExperimentApproach, any[]> = { A: [], B: [], C: [] };
const summaries: Record<string, any> = {};
const unseenSummaries: Record<string, any> = {};

function summarizeRows(rows: any[]) {
  const passCount = rows.filter((x) => x.score.outcome === "PASS").length;
  const partialCount = rows.filter((x) => x.score.outcome === "PARTIAL").length;
  const failCount = rows.filter((x) => x.score.outcome === "FAIL").length;
  const totalCalls = rows.reduce((a, x) => a + x.telemetry.llmCalls, 0);
  const interpCalls = rows.reduce((a, x) => a + x.telemetry.interpretationCalls, 0);
  const genCalls = rows.reduce((a, x) => a + x.telemetry.generationCalls, 0);
  const totalIn = rows.reduce((a, x) => a + x.telemetry.inputTokens, 0);
  const totalOut = rows.reduce((a, x) => a + x.telemetry.outputTokens, 0);
  const interpCostInr = Math.round(rows.reduce((a, x) => a + x.telemetry.interpretationCostInr, 0) * 10000) / 10000;
  const genCostInr = Math.round(rows.reduce((a, x) => a + x.telemetry.generationCostInr, 0) * 10000) / 10000;
  const totalCostInr = Math.round(rows.reduce((a, x) => a + x.telemetry.totalCostInr, 0) * 10000) / 10000;
  const fallbackCount = rows.filter((x) => x.validationOutcome.fallbackTriggered).length;
  const directCount = rows.filter((x) => x.responseMode === "DIRECT_VERIFIED" || x.responseMode === "BASELINE_A").length;
  const lats = rows.map((x) => x.telemetry.endToEndLatencyMs).sort((a, b) => a - b);
  const provLats = rows.map((x) => x.telemetry.providerLatencyMs).filter((v) => v > 0).sort((a, b) => a - b);
  return {
    turns: rows.length,
    PASS: passCount,
    PARTIAL: partialCount,
    FAIL: failCount,
    fullCreditPct: rows.length ? Math.round((passCount / rows.length) * 10000) / 100 : 0,
    totalLlmCalls: totalCalls,
    interpretationCalls: interpCalls,
    generationCalls: genCalls,
    avgCallsPerTurn: rows.length ? Math.round((totalCalls / rows.length) * 100) / 100 : 0,
    directResponseCount: directCount,
    fallbackCount,
    totalInputTokens: totalIn,
    totalOutputTokens: totalOut,
    interpretationCostInr: interpCostInr,
    generationCostInr: genCostInr,
    estimatedTotalCostInr: totalCostInr,
    costPerFullCreditInr: passCount > 0 ? Math.round((totalCostInr / passCount) * 10000) / 10000 : null,
    latencyMs: { p50: lats[Math.floor(lats.length * 0.5)] ?? 0, p95: lats[Math.floor(lats.length * 0.95)] ?? 0 },
    providerLatencyMs: { p50: provLats[Math.floor(provLats.length * 0.5)] ?? 0, p95: provLats[Math.floor(provLats.length * 0.95)] ?? 0 },
    nonPassTurns: rows.filter((x) => x.score.outcome !== "PASS").map((x) => ({ turnId: x.turnId, outcome: x.score.outcome, rationale: x.score.rationale })),
  };
}

for (const approach of approaches) {
  for (const t of turns20) {
    const res = await runner.runTurn(approach, t);
    const score = scoreExperimentTurn(t, res);
    allByApproach[approach].push({ ...res, score });
    if (isLive && approach !== "A") await new Promise((r) => setTimeout(r, 250));
  }
  summaries[approach] = summarizeRows(allByApproach[approach]);

  if (includeUnseen) {
    for (const t of turnsUnseen6) {
      const res = await runner.runTurn(approach, t);
      const score = scoreExperimentTurn(t, res);
      unseenByApproach[approach].push({ ...res, score });
      if (isLive && approach !== "A") await new Promise((r) => setTimeout(r, 250));
    }
    unseenSummaries[approach] = summarizeRows(unseenByApproach[approach]);
  }
}

const tag = isLive ? "live_abc_v1" : "offline_abc_baseline_v1";
const jsonOut = path.join(evidenceDir, `${tag}.json`);
const mdOut = path.join(evidenceDir, `${tag}.md`);

fs.writeFileSync(
  jsonOut,
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      executionMode: isLive ? "LIVE_GEMINI" : "OFFLINE_MOCK",
      model: isLive ? (process.env.EXPERIMENT_INTERP_MODEL ?? "gemini-2.5-flash") : "mock",
      costGuardSnapshot: costGuard.snapshot(),
      summaries,
      ...(includeUnseen ? { unseenSummaries } : {}),
      results: allByApproach,
      ...(includeUnseen ? { unseenResults: unseenByApproach } : {}),
    },
    null,
    2
  ),
  "utf8"
);

const mdLines: string[] = [
  `# M11 Adaptive AI Orchestration — ${isLive ? "Live Gemini 2.5 Flash" : "Offline Mock"} A/B/C Evaluation Evidence`,
  "",
  `- **Generated:** ${new Date().toISOString()}`,
  `- **Execution Mode:** \`${isLive ? "LIVE_GEMINI" : "OFFLINE_MOCK"}\``,
  `- **Model:** \`${isLive ? (process.env.EXPERIMENT_INTERP_MODEL ?? "gemini-2.5-flash") : "mock"}\` (\`thinkingBudget=0\`)`,
  `- **Common Set:** \`experiments/m11-adaptive-ai/eval_set_20_v1.json\` (20 turns: 8 TA, 6 EN, 6 Tanglish)`,
  ...(includeUnseen ? [`- **Reserved Unseen Set:** \`experiments/m11-adaptive-ai/eval_set_unseen_6_v1.json\` (6 turns: 2 TA, 2 EN, 2 Tanglish)`] : []),
  `- **Cost Guard Snapshot:** \`${JSON.stringify(costGuard.snapshot())}\``,
  "",
  "## Common 20-Turn Approach Comparison",
  "",
  "| Approach | PASS | PARTIAL | FAIL | Full-Credit % | LLM Calls (Interp/Gen) | Input / Output Tokens | Est. Cost (INR) | p50 / p95 E2E (ms) |",
  "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
];

for (const a of approaches) {
  const s = summaries[a];
  mdLines.push(
    `| **${a}** | ${s.PASS}/${s.turns} | ${s.PARTIAL} | ${s.FAIL} | ${s.fullCreditPct}% | ${s.totalLlmCalls} (${s.interpretationCalls}/${s.generationCalls}) | ${s.totalInputTokens} / ${s.totalOutputTokens} | ₹${s.estimatedTotalCostInr} | ${s.latencyMs.p50} / ${s.latencyMs.p95} |`
  );
}

if (includeUnseen) {
  mdLines.push(
    "",
    "## Reserved 6-Turn Unseen Set Comparison",
    "",
    "| Approach | PASS | PARTIAL | FAIL | Full-Credit % | LLM Calls (Interp/Gen) | Input / Output Tokens | Est. Cost (INR) | p50 / p95 E2E (ms) |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- |"
  );
  for (const a of approaches) {
    const s = unseenSummaries[a];
    mdLines.push(
      `| **${a}** | ${s.PASS}/${s.turns} | ${s.PARTIAL} | ${s.FAIL} | ${s.fullCreditPct}% | ${s.totalLlmCalls} (${s.interpretationCalls}/${s.generationCalls}) | ${s.totalInputTokens} / ${s.totalOutputTokens} | ₹${s.estimatedTotalCostInr} | ${s.latencyMs.p50} / ${s.latencyMs.p95} |`
    );
  }
}

mdLines.push("", "## Per-Turn Outcomes & Student-Facing Answers (Sanitized)", "");
for (const a of approaches) {
  mdLines.push(`### Approach ${a} — Common 20 Turns`, "");
  for (const r of allByApproach[a]) {
    mdLines.push(
      `#### ${r.turnId} (\`${r.conversationId}\`, mode=\`${r.responseMode}\`, calls=${r.telemetry.llmCalls}, tokens=${r.telemetry.inputTokens}/${r.telemetry.outputTokens}, latency=${r.telemetry.endToEndLatencyMs}ms, cost=₹${r.telemetry.totalCostInr}, fallback=${r.validationOutcome.fallbackTriggered}) — **${r.score.outcome}**`,
      `- **Question:** ${r.originalQuestion}`,
      `- **Rationale:** ${r.score.rationale}`,
      `- **Answer:**\n\n> ${String(r.reply).replace(/\n/g, "\n> ")}\n`
    );
  }
  if (includeUnseen) {
    mdLines.push(`### Approach ${a} — Reserved 6 Unseen Turns`, "");
    for (const r of unseenByApproach[a]) {
      mdLines.push(
        `#### ${r.turnId} (\`${r.conversationId}\`, mode=\`${r.responseMode}\`, calls=${r.telemetry.llmCalls}, tokens=${r.telemetry.inputTokens}/${r.telemetry.outputTokens}, latency=${r.telemetry.endToEndLatencyMs}ms, cost=₹${r.telemetry.totalCostInr}, fallback=${r.validationOutcome.fallbackTriggered}) — **${r.score.outcome}**`,
        `- **Question:** ${r.originalQuestion}`,
        `- **Rationale:** ${r.score.rationale}`,
        `- **Answer:**\n\n> ${String(r.reply).replace(/\n/g, "\n> ")}\n`
      );
    }
  }
}

fs.writeFileSync(mdOut, mdLines.join("\n"), "utf8");
console.log(JSON.stringify({ executionMode: isLive ? "LIVE_GEMINI" : "OFFLINE_MOCK", costGuard: costGuard.snapshot(), summaries, ...(includeUnseen ? { unseenSummaries } : {}) }, null, 2));
