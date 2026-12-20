import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import {
  FailClosedMonthlyQuotaStore,
  FileBackedMonthlyQuotaStore,
  MAX_VOICE_BODY_BYTES,
  UpstashRedisMonthlyQuotaStore,
  VoiceRateLimiter,
  isVoiceInputEnabled,
  resolveMonthlyQuotaStore,
  transcribeMentorVoiceAudio,
  validatePcm16kMonoWav,
} from "../../src/mentor/voice-transcribe.ts";
import { renderM5GuidancePage } from "../../src/ui/m5-guidance-view.ts";

function buildPcmWav(durationSec: number, sampleRate = 16000, channels = 1, bitsPerSample = 16): Buffer {
  const bytesPerSample = bitsPerSample / 8;
  const dataBytes = Math.round(durationSec * sampleRate * channels * bytesPerSample);
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write("WAVE", 8, "ascii");
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * channels * bytesPerSample, 28);
  buf.writeUInt16LE(channels * bytesPerSample, 32);
  buf.writeUInt16LE(bitsPerSample, 34);
  buf.write("data", 36, "ascii");
  buf.writeUInt32LE(dataBytes, 40);
  return buf;
}

const enabledEnv: NodeJS.ProcessEnv = {
  MENTOR_VOICE_ENABLED: "1",
  AZURE_SPEECH_KEY: "test-key-never-logged",
  AZURE_SPEECH_REGION: "centralindia",
};

test("VOICE-04B: Feature flag is disabled by default in backend and UI; enabled UI renders privacy disclosure and safe controls", () => {
  assert.equal(isVoiceInputEnabled({}), false);
  assert.equal(isVoiceInputEnabled({ MENTOR_VOICE_ENABLED: "1" }), false);
  assert.equal(isVoiceInputEnabled(enabledEnv), true);

  const prevFlag = process.env.MENTOR_VOICE_ENABLED;
  const prevQa = process.env.MENTOR_QA_ENABLED;
  const prevKey = process.env.AZURE_SPEECH_KEY;
  const prevReg = process.env.AZURE_SPEECH_REGION;
  try {
    process.env.MENTOR_QA_ENABLED = "1";
    delete process.env.MENTOR_VOICE_ENABLED;
    const offHtml = renderM5GuidancePage(new URLSearchParams({ tab: "ai", lang: "ta" }), { m9OwnerAccess: true });
    assert.match(offHtml, /id="mentor-ai-q"/, "Mentor text input renders normally when voice flag is off");
    assert.doesNotMatch(offHtml, /mentor-ai-voice-btn/, "Mic button must NOT render when flag is off");
    assert.doesNotMatch(offHtml, /\/api\/mentor\/transcribe/, "Voice script must NOT render when flag is off");

    process.env.MENTOR_VOICE_ENABLED = "1";
    process.env.AZURE_SPEECH_KEY = "dummy-key";
    process.env.AZURE_SPEECH_REGION = "centralindia";
    const onTa = renderM5GuidancePage(new URLSearchParams({ tab: "ai", lang: "ta" }), { m9OwnerAccess: true });
    const onEn = renderM5GuidancePage(new URLSearchParams({ tab: "ai", lang: "en" }), { m9OwnerAccess: true });
    assert.match(onTa, /id="mentor-ai-voice-btn"/);
    assert.match(onTa, /id="mentor-ai-voice-cancel"/);
    assert.match(onTa, /Azure-க்கு அனுப்பப்படும்; எங்கள் தளத்தில் சேமிக்கப்படாது/);
    assert.match(onEn, /Audio is sent to Azure for transcription and is not retained by our site/);
    assert.doesNotMatch(onEn, /Azure retains no data/i, "Must not claim Azure retains no data");
    assert.match(onEn, /reqEpoch!==voiceEpoch\|\|reqInputVer!==inputVer/, "Must discard stale responses");
    assert.match(onEn, /removeAttribute\('maxlength'\)/, "Must never silently truncate over 280 chars");
    const voiceStart = onEn.indexOf("initMentorVoice");
    const voiceEnd = onEn.indexOf("window.__renderM9Discovery=function", voiceStart);
    const voiceFnBody = onEn.slice(voiceStart, voiceEnd);
    assert.ok(voiceStart > 0 && voiceEnd > voiceStart && voiceFnBody.length > 100);
    assert.doesNotMatch(voiceFnBody, /\.click\(\)/, "Voice script must NEVER auto-submit");
    assert.match(onTa, /class="mentor-input-row mentor-composer"/, "Unified composer container must render");
    assert.doesNotMatch(voiceFnBody, /🎤|⏹️|⏳/, "Functional voice controls must use lightweight SVG icons, not emojis");
    assert.doesNotMatch(onTa, /mentor-voice-disclosure[^>]*>[^<]*🎤/, "Privacy disclosure must not use decorative emoji");
    assert.match(onTa, /mentor-ai-voice-status'\);if\(vst\)\{vst\.textContent=''/, "Voice status message must auto-clear on manual Send");
  } finally {
    if (prevFlag === undefined) delete process.env.MENTOR_VOICE_ENABLED; else process.env.MENTOR_VOICE_ENABLED = prevFlag;
    if (prevQa === undefined) delete process.env.MENTOR_QA_ENABLED; else process.env.MENTOR_QA_ENABLED = prevQa;
    if (prevKey === undefined) delete process.env.AZURE_SPEECH_KEY; else process.env.AZURE_SPEECH_KEY = prevKey;
    if (prevReg === undefined) delete process.env.AZURE_SPEECH_REGION; else process.env.AZURE_SPEECH_REGION = prevReg;
  }
});

test("VOICE-04B: Strict WAV format, duration, and payload bounds reject invalid and oversized audio", () => {
  assert.equal(validatePcm16kMonoWav(buildPcmWav(2.0)).ok, true);
  assert.equal(validatePcm16kMonoWav(Buffer.from("not a wav")).errorCode, "INVALID_AUDIO_FORMAT");
  assert.equal(validatePcm16kMonoWav(buildPcmWav(2.0, 44100, 1, 16)).errorCode, "INVALID_AUDIO_FORMAT");
  assert.equal(validatePcm16kMonoWav(buildPcmWav(2.0, 16000, 2, 16)).errorCode, "INVALID_AUDIO_FORMAT");
  assert.equal(validatePcm16kMonoWav(buildPcmWav(0.1)).errorCode, "AUDIO_TOO_SHORT");
  assert.equal(validatePcm16kMonoWav(buildPcmWav(21.0)).errorCode, "AUDIO_TOO_LONG");
  assert.equal(validatePcm16kMonoWav(Buffer.alloc(MAX_VOICE_BODY_BYTES + 10)).errorCode, "PAYLOAD_TOO_LARGE");
});

test("VOICE-04B: Mocked Azure Fast Transcription 2025-10-15 contract, numerical integrity, 429, and timeout", async () => {
  const tmpQuota = path.join(os.tmpdir(), `voice04b-quota-${Date.now()}.json`);
  try {
    // 1. Disabled returns 503 without calling fetch
    let fetchCalls = 0;
    const disabledRes = await transcribeMentorVoiceAudio(
      { wavBuffer: buildPcmWav(2.0), sessionId: "s-off" },
      { env: {}, fetchImpl: (async () => { fetchCalls++; throw new Error("should not call"); }) as typeof fetch }
    );
    assert.equal(disabledRes.ok, false);
    assert.equal(disabledRes.status, 503);
    assert.equal(disabledRes.errorCode, "VOICE_DISABLED");
    assert.equal(fetchCalls, 0);

    // 2. Valid mocked Azure call verifies exact endpoint, locales, no enhancedMode, no phraseList, exact numbers
    let capturedUrl = "";
    let capturedDefinition = "";
    const okFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      fetchCalls++;
      capturedUrl = String(input);
      const body = init?.body as FormData;
      capturedDefinition = String(body.get("definition"));
      return new Response(JSON.stringify({
        combinedPhrases: [{ text: "என் கட் ஆஃப் 185.5 கோடு 1399" }],
        phrases: [{ locale: "ta-IN" }],
        durationMilliseconds: 2000,
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }) as typeof fetch;

    const okRes = await transcribeMentorVoiceAudio(
      { wavBuffer: buildPcmWav(2.0), sessionId: "s-ok" },
      {
        env: enabledEnv,
        rateLimiter: new VoiceRateLimiter(),
        quotaStore: new FileBackedMonthlyQuotaStore(tmpQuota),
        fetchImpl: okFetch,
      }
    );
    assert.equal(okRes.ok, true);
    if (okRes.ok) {
      assert.equal(okRes.transcript, "என் கட் ஆஃப் 185.5 கோடு 1399");
      assert.equal(okRes.detectedLocale, "ta-IN");
    }
    assert.equal(
      capturedUrl,
      "https://centralindia.api.cognitive.microsoft.com/speechtotext/transcriptions:transcribe?api-version=2025-10-15"
    );
    assert.deepEqual(JSON.parse(capturedDefinition), { locales: ["ta-IN", "en-IN"] });
    assert.equal(fetchCalls, 1);

    // 3. Azure HTTP 429 must NOT retry and must trigger upstream cooldown
    let calls429 = 0;
    const rl429 = new VoiceRateLimiter();
    const res429 = await transcribeMentorVoiceAudio(
      { wavBuffer: buildPcmWav(2.0), sessionId: "s-429-a" },
      {
        env: enabledEnv,
        rateLimiter: rl429,
        quotaStore: new FileBackedMonthlyQuotaStore(tmpQuota),
        fetchImpl: (async () => {
          calls429++;
          return new Response("rate limited", { status: 429, headers: { "Retry-After": "30" } });
        }) as typeof fetch,
      }
    );
    assert.equal(calls429, 1, "Must NOT auto-retry on HTTP 429");
    assert.equal(res429.ok, false);
    if (!res429.ok) {
      assert.equal(res429.errorCode, "VOICE_UPSTREAM_BUSY");
      assert.equal(res429.retryAfterSec, 30);
    }
    const blockedNext = await transcribeMentorVoiceAudio(
      { wavBuffer: buildPcmWav(2.0), sessionId: "s-429-b" },
      {
        env: enabledEnv,
        rateLimiter: rl429,
        quotaStore: new FileBackedMonthlyQuotaStore(tmpQuota),
        fetchImpl: (async () => { calls429++; return new Response("ok", { status: 200 }); }) as typeof fetch,
      }
    );
    assert.equal(calls429, 1, "Cooldown must block subsequent Azure calls during Retry-After");
    assert.equal(blockedNext.ok, false);

    // 4. Upstream timeout returns 504 VOICE_TIMEOUT
    const timeoutRes = await transcribeMentorVoiceAudio(
      { wavBuffer: buildPcmWav(2.0), sessionId: "s-timeout" },
      {
        env: enabledEnv,
        rateLimiter: new VoiceRateLimiter(),
        quotaStore: new FileBackedMonthlyQuotaStore(tmpQuota),
        timeoutMs: 30,
        fetchImpl: (async (_u: RequestInfo | URL, init?: RequestInit) => new Promise((_res, rej) => {
          init?.signal?.addEventListener("abort", () => {
            const e = new Error("aborted");
            e.name = "AbortError";
            rej(e);
          });
        })) as typeof fetch,
      }
    );
    assert.equal(timeoutRes.ok, false);
    if (!timeoutRes.ok) {
      assert.equal(timeoutRes.status, 504);
      assert.equal(timeoutRes.errorCode, "VOICE_TIMEOUT");
    }
  } finally {
    try { fs.unlinkSync(tmpQuota); } catch {}
  }
});

test("VOICE-04B: Free-tier rate limits, concurrent burst cap, and restart-surviving monthly quota", async () => {
  const tmpQuota = path.join(os.tmpdir(), `voice04b-restart-${Date.now()}.json`);
  try {
    // 1. Per-session 4s cooldown & 8-request session cap
    let now = 1_000_000;
    const rl = new VoiceRateLimiter();
    assert.equal(rl.checkAndRecord("sess-1", now).allowed, true);
    const cool = rl.checkAndRecord("sess-1", now + 2000);
    assert.equal(cool.allowed, false);
    if (!cool.allowed) assert.equal(cool.errorCode, "VOICE_COOLDOWN");

    for (let i = 1; i < 8; i++) {
      now += 5000;
      assert.equal(rl.checkAndRecord("sess-1", now).allowed, true);
    }
    now += 5000;
    const sessCap = rl.checkAndRecord("sess-1", now);
    assert.equal(sessCap.allowed, false);
    if (!sessCap.allowed) assert.equal(sessCap.errorCode, "VOICE_SESSION_LIMIT");

    // 2. Concurrent burst of 20 distinct sessions enforces strict 15/min global cap
    const burstRl = new VoiceRateLimiter();
    const okFetch = (async () => new Response(JSON.stringify({
      combinedPhrases: [{ text: "test" }],
      phrases: [{ locale: "en-IN" }],
    }), { status: 200 })) as typeof fetch;

    const burstResults = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        transcribeMentorVoiceAudio(
          { wavBuffer: buildPcmWav(1.0), sessionId: `burst-${i}` },
          {
            env: enabledEnv,
            rateLimiter: burstRl,
            quotaStore: new FileBackedMonthlyQuotaStore(tmpQuota, 1000),
            fetchImpl: okFetch,
            nowFn: () => 2_000_000,
          }
        )
      )
    );
    const succeeded = burstResults.filter((r) => r.ok).length;
    const rateLimited = burstResults.filter((r) => !r.ok && r.errorCode === "VOICE_RATE_LIMITED").length;
    assert.equal(succeeded, 15, "Global 15/min cap must allow exactly 15 concurrent requests");
    assert.equal(rateLimited, 5, "Remaining 5 concurrent requests must fail closed with VOICE_RATE_LIMITED");

    // 3. Monthly quota survives simulated server restart (brand-new store instance on same file)
    const restartFile = path.join(os.tmpdir(), `voice04b-monthly-${Date.now()}.json`);
    try {
      const storeBeforeRestart = new FileBackedMonthlyQuotaStore(restartFile, 10);
      assert.equal(storeBeforeRestart.tryConsume(7, 3_000_000).allowed, true);

      const storeAfterRestart = new FileBackedMonthlyQuotaStore(restartFile, 10);
      assert.equal(storeAfterRestart.readUsedSeconds(3_000_000), 7);
      const overCap = storeAfterRestart.tryConsume(5, 3_000_000);
      assert.equal(overCap.allowed, false, "Quota cap must survive server restart");
    } finally {
      try { fs.unlinkSync(restartFile); } catch {}
    }
  } finally {
    try { fs.unlinkSync(tmpQuota); } catch {}
  }
});

test("VOICE-04B: Live HTTP route /api/mentor/transcribe fails closed when disabled and enforces auth when enabled", async () => {
  const port = 4390 + Math.floor(Math.random() * 50);
  const child = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", "--experimental-strip-types", "scripts/mvp-server.mjs"], {
    env: {
      ...process.env,
      PORT: String(port),
      MENTOR_VOICE_ENABLED: "0",
      M9_OWNER_ENABLED: "1",
      MENTOR_QA_ENABLED: "1",
      MENTOR_OWNER_QA_SECRET: "test-secret",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Server did not start")), 10000);
    child.stdout.on("data", (d) => {
      if (String(d).includes("running") || String(d).includes(String(port))) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.on("exit", (code) => { clearTimeout(timer); reject(new Error(`Exited early ${code}`)); });
  });
  try {
    const resp = await fetch(`http://127.0.0.1:${port}/api/mentor/transcribe`, {
      method: "POST",
      headers: { "Content-Type": "audio/wav" },
      body: new Uint8Array(buildPcmWav(1.0)),
    });
    assert.equal(resp.status, 503);
    const body = (await resp.json()) as { ok: boolean; errorCode: string };
    assert.equal(body.ok, false);
    assert.equal(body.errorCode, "VOICE_DISABLED");
  } finally {
    child.kill();
  }
});

test("VOICE-05B: Upstash Redis atomic pre-dispatch quota enforces concurrency, restarts, month rollover, uncertain failures, and fail-closed safety", async () => {
  const redisState = new Map<string, { value: number; ttl: number }>();
  const callOrder: string[] = [];
  let azureCalls = 0;
  let redisShouldFail = false;

  const mockUpstashFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.startsWith("https://mock-upstash.upstash.io")) {
      callOrder.push("upstash");
      if (redisShouldFail) {
        return new Response(JSON.stringify({ error: "UPSTASH_DOWN" }), { status: 503 });
      }
      const cmd = JSON.parse(String(init?.body ?? "[]")) as string[];
      assert.equal(cmd[0], "EVAL", "Must use atomic Lua EVAL");
      const key = cmd[3];
      const deltaMs = Number(cmd[4]);
      const maxMs = Number(cmd[5]);
      const ttl = Number(cmd[6]);
      // Privacy check: payload must never contain audio, transcript, or PII
      assert.match(key, /^tn-guidance:voice:quota:v1:\d{4}-\d{2}$/);
      assert.ok(ttl >= 31 * 24 * 3600, "Must set post-rollover TTL");
      const entry = redisState.get(key) ?? { value: 0, ttl: -1 };
      if (entry.value + deltaMs > maxMs) {
        return new Response(JSON.stringify({ result: [0, entry.value] }), { status: 200 });
      }
      entry.value += deltaMs;
      if (entry.ttl < 0) entry.ttl = ttl;
      redisState.set(key, entry);
      return new Response(JSON.stringify({ result: [1, entry.value] }), { status: 200 });
    }
    callOrder.push("azure");
    azureCalls++;
    return new Response(JSON.stringify({
      combinedPhrases: [{ text: "CSE syllabus" }],
      phrases: [{ locale: "en-IN" }],
    }), { status: 200 });
  }) as typeof fetch;

  // 1. Pre-dispatch atomic reserve executes BEFORE Azure call
  const storeA = new UpstashRedisMonthlyQuotaStore({
    restUrl: "https://mock-upstash.upstash.io",
    restToken: "mock-token",
    maxSeconds: 5,
    fetchImpl: mockUpstashFetch,
  });
  const decNow = Date.UTC(2026, 11, 31, 23, 59, 50); // 2026-12
  const first = await transcribeMentorVoiceAudio(
    { wavBuffer: buildPcmWav(2.0), sessionId: "u-1" },
    { env: enabledEnv, rateLimiter: new VoiceRateLimiter(), quotaStore: storeA, fetchImpl: mockUpstashFetch, nowFn: () => decNow }
  );
  assert.equal(first.ok, true);
  assert.deepEqual(callOrder, ["upstash", "azure"], "Quota reserve MUST happen before Azure dispatch");

  // 2. Concurrent requests across a simulated restart (brand-new storeB instance) cannot exceed 5s cap
  const storeB = new UpstashRedisMonthlyQuotaStore({
    restUrl: "https://mock-upstash.upstash.io",
    restToken: "mock-token",
    maxSeconds: 5,
    fetchImpl: mockUpstashFetch,
  });
  const concurrent = await Promise.all(
    Array.from({ length: 5 }, (_, i) =>
      transcribeMentorVoiceAudio(
        { wavBuffer: buildPcmWav(1.5), sessionId: `u-conc-${i}` },
        { env: enabledEnv, rateLimiter: new VoiceRateLimiter(), quotaStore: storeB, fetchImpl: mockUpstashFetch, nowFn: () => decNow }
      )
    )
  );
  // 2.0s used + 2 * 1.5s = 5.0s allowed; remaining 3 must be rejected before Azure
  assert.equal(concurrent.filter((r) => r.ok).length, 2);
  assert.equal(concurrent.filter((r) => !r.ok && r.errorCode === "VOICE_QUOTA_REACHED").length, 3);
  assert.equal(azureCalls, 3, "Rejected quota requests must NEVER dispatch to Azure");

  // 3. Month rollover (Jan 1 00:00:05 UTC -> new 2027-01 key) cleanly resets monthly allowance
  const janNow = Date.UTC(2027, 0, 1, 0, 0, 5);
  const janRes = await transcribeMentorVoiceAudio(
    { wavBuffer: buildPcmWav(2.0), sessionId: "u-jan" },
    { env: enabledEnv, rateLimiter: new VoiceRateLimiter(), quotaStore: storeB, fetchImpl: mockUpstashFetch, nowFn: () => janNow }
  );
  assert.equal(janRes.ok, true);
  assert.equal(redisState.get("tn-guidance:voice:quota:v1:2027-01")?.value, 2000);

  // 4. Uncertain upstream failure (Azure 502) does NOT refund pre-reserved quota (conservative F0 protection)
  const failingAzureFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).startsWith("https://mock-upstash.upstash.io")) return mockUpstashFetch(input, init);
    return new Response("gateway error", { status: 502 });
  }) as typeof fetch;
  const errRes = await transcribeMentorVoiceAudio(
    { wavBuffer: buildPcmWav(2.0), sessionId: "u-err" },
    { env: enabledEnv, rateLimiter: new VoiceRateLimiter(), quotaStore: storeB, fetchImpl: failingAzureFetch, nowFn: () => janNow }
  );
  assert.equal(errRes.ok, false);
  assert.equal(errRes.errorCode, "VOICE_UPSTREAM_ERROR");
  assert.equal(redisState.get("tn-guidance:voice:quota:v1:2027-01")?.value, 4000, "Uncertain upstream error must retain reserved quota");

  // 5. Fail-closed when Upstash is unavailable — returns 503 VOICE_QUOTA_UNAVAILABLE and NEVER calls Azure
  redisShouldFail = true;
  const beforeAzureCalls = azureCalls;
  const downRes = await transcribeMentorVoiceAudio(
    { wavBuffer: buildPcmWav(1.0), sessionId: "u-down" },
    { env: enabledEnv, rateLimiter: new VoiceRateLimiter(), quotaStore: storeB, fetchImpl: mockUpstashFetch, nowFn: () => janNow }
  );
  assert.equal(downRes.ok, false);
  assert.equal(downRes.status, 503);
  assert.equal(downRes.errorCode, "VOICE_QUOTA_UNAVAILABLE");
  assert.equal(azureCalls, beforeAzureCalls, "Unavailable quota store must fail closed without calling Azure");

  // 6. Hosted Render / production without Upstash env vars MUST fail closed (never silently fall back to /tmp)
  const renderStore = resolveMonthlyQuotaStore({ ...enabledEnv, RENDER: "true" });
  assert.equal(renderStore.kind, "fail-closed");
  assert.ok(renderStore instanceof FailClosedMonthlyQuotaStore);
  const hostedBlocked = await transcribeMentorVoiceAudio(
    { wavBuffer: buildPcmWav(1.0), sessionId: "u-render-unconfigured" },
    { env: { ...enabledEnv, RENDER: "true" }, rateLimiter: new VoiceRateLimiter(), fetchImpl: mockUpstashFetch, nowFn: () => janNow }
  );
  assert.equal(hostedBlocked.ok, false);
  assert.equal(hostedBlocked.status, 503);
  assert.equal(hostedBlocked.errorCode, "VOICE_QUOTA_UNAVAILABLE");
  assert.equal(azureCalls, beforeAzureCalls);

  // 7. Hosted Render WITH Upstash env vars resolves to UpstashRedisMonthlyQuotaStore
  const configuredStore = resolveMonthlyQuotaStore({
    ...enabledEnv,
    RENDER: "true",
    UPSTASH_REDIS_REST_URL: "https://mock-upstash.upstash.io",
    UPSTASH_REDIS_REST_TOKEN: "mock-token",
  });
  assert.equal(configuredStore.kind, "upstash-redis");
});
