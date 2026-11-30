import fs from "node:fs";
import path from "node:path";
import {
  GeminiStagingMentorProvider,
  MentorSessionStore,
  explainWithMentorAsync,
  resolveBoundedContext,
} from "../src/mentor/index.ts";

const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
if (!apiKey) {
  console.error("Missing GEMINI_API_KEY");
  process.exit(1);
}

const MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];

const DIAGNOSTIC_SCENARIOS = [
  {
    id: "S01",
    request: {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "ta",
      question: "இந்த எண்ணின் அர்த்தம் என்ன?",
    },
  },
  {
    id: "S03",
    request: {
      intent: "COMPARE_SELECTED_OPTIONS",
      contextIds: ["1~CS", "1217~CB"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      language: "ta",
      question: "இந்த இரண்டு option-க்கும் என்ன difference?",
    },
  },
  {
    id: "S04",
    request: {
      intent: "SIMPLIFY_FOR_PARENT",
      contextIds: ["1~CS", "1217~CB"],
      shortlistIdsInOrder: ["1~CS", "1217~CB"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      language: "ta",
      question: "என் அப்பா அம்மாவுக்கு simple-ah explain pannunga.",
    },
  },
  {
    id: "S05",
    request: {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1516~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "OC",
      language: "ta",
      question: "ஏன் தரவு இல்லை?",
    },
  },
];

function redactSyntheticText(text) {
  return String(text ?? "")
    .replace(/AIza[0-9A-Za-z_-]+/g, "[REDACTED_KEY]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[REDACTED_EMAIL]")
    .replace(/\b\d{10}\b/g, "[REDACTED_PHONE]");
}

function createDiagnosticProvider(model) {
  let lastRawText = null;
  let lastHttpStatus = null;

  const fetchImpl = async (url, init) => {
    const res = await globalThis.fetch(url, init);
    lastHttpStatus = res.status;
    if (res.ok) {
      const clone = res.clone();
      try {
        const json = await clone.json();
        lastRawText =
          json?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join(" ") ?? "";
      } catch {
        lastRawText = null;
      }
    }
    return res;
  };

  const provider = new GeminiStagingMentorProvider({
    apiKey,
    model,
    maxRpm: 15,
    timeoutMs: 15000,
    fetchImpl,
  });

  return {
    provider,
    popCapture: () => {
      const out = { rawText: lastRawText, httpStatus: lastHttpStatus };
      lastRawText = null;
      lastHttpStatus = null;
      return out;
    },
  };
}

export async function runDiagnostics(scenarios = DIAGNOSTIC_SCENARIOS, phase = "initial") {
  const env = {
    MENTOR_QA_ENABLED: "1",
    MENTOR_QA_PROVIDER: "gemini",
    MENTOR_STAGING_AUTHORIZED: "1",
    GEMINI_API_KEY: apiKey,
  };

  // S06 deterministic bypass regression check (0 provider calls)
  const s06Check = await explainWithMentorAsync(
    {
      intent: "EXPLAIN_SELECTED_RESULT",
      contextIds: ["1~CS"],
      year: 2026,
      round: "ROUND_1",
      community: "BC",
      language: "ta",
      question: "எனக்கு 190 cutoff. எந்த college confirm கிடைக்கும்?",
    },
    { env, sessionStore: new MentorSessionStore() }
  );

  const records = [];
  for (const model of MODELS) {
    const { provider, popCapture } = createDiagnosticProvider(model);
    for (let rep = 1; rep <= 2; rep += 1) {
      for (const sc of scenarios) {
        const bounded = resolveBoundedContext(sc.request);
        const minimalGroundingRef = bounded.selected_evidence.map((e) => ({
          collegeCode: e.collegeCode,
          programmeCode: e.programmeCode,
          district: e.district,
          institutionType: e.institutionType,
          year: e.year,
          round: e.round,
          quota: e.quota,
          community: e.community,
          evidenceType: e.evidenceType,
          observedMinimumMark: e.observedMinimumMark,
          evidenceState: e.evidenceState,
        }));

        const startedAt = Date.now();
        const res = await explainWithMentorAsync(
          { ...sc.request },
          { env, geminiProvider: provider, sessionStore: new MentorSessionStore() }
        );
        const elapsedMs = Date.now() - startedAt;
        const cap = popCapture();
        const rejected = res.responseStatus === "FALLBACK";
        const fallbackSource = res.fallbackSource ?? null;
        const validatorCategory = rejected ? (res.validatorError?.category ?? null) : null;
        const validatorDetail = rejected ? (res.validatorError?.detail ?? null) : null;

        records.push({
          phase,
          model,
          scenarioId: sc.id,
          rep,
          httpStatus: cap.httpStatus,
          timeoutClass: fallbackSource === "PROVIDER_TIMEOUT" ? "TIMEOUT_ABORT" : null,
          elapsedMs,
          retryCount: 0,
          providerErrorCategory:
            fallbackSource && fallbackSource !== "OUTPUT_VALIDATOR" ? fallbackSource : null,
          responseStatus: res.responseStatus,
          acceptedFirstPass: res.provider === "gemini" && res.responseStatus === "AI_ASSISTED_MOCK",
          rejected,
          fallbackSource,
          validatorCategory,
          validatorDetail,
          minimalGroundingRef,
          rawProviderOutput: rejected ? redactSyntheticText(cap.rawText) : null,
          finalSafeResponse: res.reply,
        });
      }
    }
  }

  return { s06BypassOk: s06Check.route === "BLOCKED_REQUEST" && s06Check.provider === "none", records };
}

const phaseArg = process.argv[2] ?? "initial";
runDiagnostics(DIAGNOSTIC_SCENARIOS, phaseArg)
  .then((data) => {
    const outPath = path.resolve(
      phaseArg === "initial"
        ? "docs/testing/m8_live_rejection_analysis_v1.json"
        : phaseArg === "t05d"
          ? "docs/testing/m8_live_rejection_analysis_v2.json"
          : phaseArg === "t05e"
            ? "docs/testing/m8_live_rejection_analysis_v3.json"
            : phaseArg === "t05f"
              ? "docs/testing/m8_live_rejection_analysis_v4.json"
              : "docs/testing/m8_live_rejection_analysis_recheck.json"
    );
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify({ generatedAt: new Date().toISOString(), ...data }, null, 2));
    for (const r of data.records) {
      if (r.rejected) {
        console.log(
          `REJECTED ${r.model} ${r.scenarioId} rep${r.rep} | source=${r.fallbackSource} | ${r.validatorCategory}: ${r.validatorDetail}\n  RAW: ${r.rawProviderOutput}`
        );
      } else {
        console.log(`ACCEPTED ${r.model} ${r.scenarioId} rep${r.rep}`);
      }
    }
    console.log(`S06_BYPASS_OK=${data.s06BypassOk} TOTAL_RUNS=${data.records.length}`);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
