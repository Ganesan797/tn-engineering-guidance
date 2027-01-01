import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import test from "node:test";
import { resolveMentorEngine, runSystemBMentorTurn } from "../../src/mentor/system-b/engine-adapter.ts";

async function startServer(extraEnv) {
  const srv = spawn(
    process.execPath,
    ["--import", "./scripts/offline-provider-guard.mjs", "--disable-warning=ExperimentalWarning", "--experimental-strip-types", "scripts/mvp-server.mjs"],
    {
      env: {
        ...process.env,
        PORT: "0",
        HOST: "127.0.0.1",
        MENTOR_QA_ENABLED: "1",
        M9_OWNER_ENABLED: "1",
        M9_PUBLIC_PREVIEW_ENABLED: "0",
        MENTOR_OWNER_QA_SECRET: "test-owner-secret-12345",
        MENTOR_STAGING_AUTHORIZED: "",
        MENTOR_QA_PROVIDER: "none",
        GEMINI_API_KEY: "",
        ...extraEnv,
      },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  const baseUrl = await new Promise((resolve, reject) => {
    let out = "";
    const timer = setTimeout(() => { srv.kill(); reject(new Error("Server start timeout")); }, 15_000);
    srv.stdout.on("data", (c) => {
      out += c.toString();
      const m = out.match(/http:\/\/127\.0\.0\.1:\d+/);
      if (m) { clearTimeout(timer); resolve(m[0]); }
    });
    srv.on("error", (err) => { clearTimeout(timer); reject(err); });
  });
  return { srv, baseUrl };
}

test("SB-PROD-1: resolveMentorEngine defaults safely to system_a, accepts system_b, and rejects invalid values", () => {
  assert.deepEqual(resolveMentorEngine({}), { ok: true, engine: "system_a", raw: "", error: null });
  assert.deepEqual(resolveMentorEngine({ MENTOR_ENGINE: "system_a" }), { ok: true, engine: "system_a", raw: "system_a", error: null });
  assert.deepEqual(resolveMentorEngine({ MENTOR_ENGINE: "SYSTEM_B" }), { ok: true, engine: "system_b", raw: "system_b", error: null });
  const bad = resolveMentorEngine({ MENTOR_ENGINE: "unknown_engine" });
  assert.equal(bad.ok, false);
  assert.equal(bad.engine, null);
});

test("SB-PROD-2: System B refuses silent mock fallback when Gemini is not authorized/configured", async () => {
  const res = await runSystemBMentorTurn(
    { sessionId: "no-gemini-test", question: "What is ECE?", language: "en" },
    { env: { MENTOR_STAGING_AUTHORIZED: "", MENTOR_QA_PROVIDER: "gemini", GEMINI_API_KEY: "" } },
  );
  assert.equal(res.status, "error");
  assert.equal(res.fallbackSource, "PROVIDER_UNAVAILABLE");
  assert.equal(res.provider, "none");
  assert.match(res.reply, /unavailable|not enabled/i);
});

test("SB-PROD-3: HTTP server enforces owner auth, exposes mentorEngine, and fails honestly under MENTOR_ENGINE=system_b without Gemini", async () => {
  const { srv, baseUrl } = await startServer({ MENTOR_ENGINE: "system_b" });
  try {
    const ver = await (await fetch(`${baseUrl}/api/version`)).json();
    assert.equal(ver.mentorEngine, "system_b");

    // Unauthenticated requests strictly rejected
    const unauthPage = await fetch(`${baseUrl}/m5-guidance?tab=ai&lang=en`);
    assert.equal(unauthPage.status, 403);
    const unauthApi = await fetch(`${baseUrl}/api/mentor/explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "Hello", m9Mode: true }),
    });
    assert.equal(unauthApi.status, 401);

    // Owner login sets HttpOnly cookie
    const login = await fetch(`${baseUrl}/internal/m9-auth`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "owner_token=test-owner-secret-12345&lang=en",
      redirect: "manual",
    });
    assert.equal(login.status, 303);
    const cookie = (login.headers.get("set-cookie") ?? "").split(";")[0];
    assert.ok(cookie.startsWith("m9_owner_auth="));

    // Authenticated reset works cleanly
    const reset = await fetch(`${baseUrl}/api/mentor/explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ m9Mode: true, resetTopic: true, language: "en" }),
    });
    assert.equal(reset.status, 200);
    const resetJson = await reset.json();
    assert.equal(resetJson.engine, "system_b");
    assert.equal(resetJson.reset, true);

    // Authenticated question without Gemini returns 503 PROVIDER_UNAVAILABLE (NO silent mock!)
    const explain = await fetch(`${baseUrl}/api/mentor/explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ m9Mode: true, question: "Explain Mechanical Engineering", language: "en" }),
    });
    assert.equal(explain.status, 503);
    const expJson = await explain.json();
    assert.equal(expJson.fallbackSource, "PROVIDER_UNAVAILABLE");
    assert.equal(expJson.engine, "system_b");
  } finally {
    srv.kill();
  }
});

test("SB-PROD-4: HTTP server preserves system_a mode and fails closed on invalid MENTOR_ENGINE", async () => {
  const { srv: srvA, baseUrl: urlA } = await startServer({ MENTOR_ENGINE: "system_a" });
  try {
    const verA = await (await fetch(`${urlA}/api/version`)).json();
    assert.equal(verA.mentorEngine, "system_a");
  } finally {
    srvA.kill();
  }

  const { srv: srvBad, baseUrl: urlBad } = await startServer({ MENTOR_ENGINE: "bogus" });
  try {
    const verBad = await (await fetch(`${urlBad}/api/version`)).json();
    assert.equal(verBad.mentorEngine, "invalid");
    const login = await fetch(`${urlBad}/internal/m9-auth`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "owner_token=test-owner-secret-12345&lang=en",
      redirect: "manual",
    });
    const cookie = (login.headers.get("set-cookie") ?? "").split(";")[0];
    const explain = await fetch(`${urlBad}/api/mentor/explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ m9Mode: true, question: "Hello", language: "en" }),
    });
    assert.equal(explain.status, 503);
    const body = await explain.json();
    assert.equal(body.responseStatus, "BLOCKED");
  } finally {
    srvBad.kill();
  }
});
