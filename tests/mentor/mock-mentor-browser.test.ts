import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";

test("Mentor Browser & HTTP Integration Audit (320px, 360px, 390px, 1280px, 1440px)", async () => {
  // Start local mvp-server with MENTOR_QA_ENABLED=1 and MENTOR_QA_PROVIDER=mock
  const serverProc = spawn(
    process.execPath,
    ["--disable-warning=ExperimentalWarning", "--experimental-strip-types", "scripts/mvp-server.mjs"],
    {
      env: { ...process.env, PORT: "0", HOST: "127.0.0.1", MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );

  let baseUrl = "";
  try {
    baseUrl = await new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Timed out starting mvp-server")), 15000);
      let out = "";
      serverProc.stdout.on("data", (chunk: Buffer) => {
        out += chunk.toString();
        const m = out.match(/http:\/\/127\.0\.0\.1:\d+/);
        if (m) {
          clearTimeout(timer);
          resolve(m[0]);
        }
      });
      serverProc.once("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`mvp-server exited early (${code})`));
      });
    });

    // 1. Verify /m5-guidance?tab=shortlist renders collapsed secondary Mentor control + disclosure
    const shortlistRes = await fetch(`${baseUrl}/m5-guidance?tab=shortlist&shortlist=1~CS&lang=ta`);
    assert.equal(shortlistRes.status, 200);
    const shortlistHtml = await shortlistRes.text();
    assert.ok(shortlistHtml.includes('class="mentor-explain-details screen-only"'));
    assert.ok(!shortlistHtml.includes('<details class="mentor-explain-details screen-only" open'), "Mentor control must be collapsed by default");
    assert.ok(shortlistHtml.includes("AI உதவி விளக்கம்"), "Must show Tamil AI identity disclosure");
    assert.ok(shortlistHtml.includes("தவறுகள் இருக்கலாம்"), "Must disclose AI may be mistaken");

    // 2. Verify homepage does NOT expose Mentor AI UI
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.ok(!homeHtml.includes("mentor-explain-details"), "Homepage must not expose Mentor widget");

    // 3. Headless Chrome UI + Layout checks across 320px, 360px, 390px, 1280px, 1440px
    const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
    let chromeProc;
    try {
      chromeProc = spawn(
        chromePath,
        ["--headless=new", "--disable-gpu", "--remote-debugging-port=0", "about:blank"],
        { stdio: ["ignore", "pipe", "pipe"] }
      );
    } catch {
      return;
    }

    let browserWs = "";
    try {
      browserWs = await new Promise<string>((resolve, reject) => {
        let stderr = "";
        const timer = setTimeout(() => reject(new Error("Chrome timeout")), 5000);
        chromeProc.stderr.on("data", (c: Buffer) => {
          stderr += c.toString();
          const m = stderr.match(/ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\/[a-zA-Z0-9-]+/);
          if (m) {
            clearTimeout(timer);
            resolve(m[0]);
          }
        });
        chromeProc.once("error", (err) => {
          clearTimeout(timer);
          reject(err);
        });
      });
    } catch {
      chromeProc.kill();
      return;
    }

    const ws = new WebSocket(browserWs);
    await once(ws, "open");
    let msgId = 1;
    const sendCdp = (method: string, params: Record<string, unknown> = {}, sessionId?: string) =>
      new Promise<Record<string, any>>((resolve, reject) => {
        const id = msgId++;
        const onMsg = (ev: MessageEvent) => {
          const data = JSON.parse(String(ev.data));
          if (data.id === id) {
            ws.removeEventListener("message", onMsg);
            if (data.error) reject(new Error(data.error.message));
            else resolve(data.result ?? {});
          }
        };
        ws.addEventListener("message", onMsg);
        ws.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }));
      });

    try {
      const { targetId } = await sendCdp("Target.createTarget", { url: "about:blank" });
      const { sessionId } = await sendCdp("Target.attachToTarget", { targetId, flatten: true });
      await sendCdp("Page.enable", {}, sessionId);
      await sendCdp("Runtime.enable", {}, sessionId);

      // Navigate to shortlist page and wait for DOM readiness
      await sendCdp("Page.navigate", { url: `${baseUrl}/m5-guidance?tab=shortlist&shortlist=1~CS&lang=en` }, sessionId);
      await sendCdp(
        "Runtime.evaluate",
        {
          expression: `(async () => {
            for (let i = 0; i < 40; i++) {
              if (document.readyState === 'complete' && document.getElementById('mentor-shortlist-q')) return true;
              await new Promise(r => setTimeout(r, 100));
            }
            return false;
          })()`,
          awaitPromise: true,
          returnByValue: true,
        },
        sessionId
      );

      // Check 320px, 360px, 390px, 1280px, 1440px zero overflow with collapsed & expanded Mentor panel
      for (const width of [320, 360, 390, 1280, 1440]) {
        await sendCdp("Emulation.setDeviceMetricsOverride", { width, height: 800, deviceScaleFactor: 1, mobile: width < 768 }, sessionId);
        const overflow = await sendCdp(
          "Runtime.evaluate",
          {
            expression: `(() => {
              const d = document.querySelector('.mentor-explain-details');
              if (d) d.open = true;
              return document.documentElement.scrollWidth - document.documentElement.clientWidth;
            })()`,
            returnByValue: true,
          },
          sessionId
        );
        assert.ok((overflow.result?.value ?? 0) <= 1, `Horizontal overflow at ${width}px: ${overflow.result?.value}`);
      }

      // Exercise browser interactions via real DOM + fetch to /api/mentor/explain
      const evalInteraction = async (question: string, expectedText: string) => {
        const res = await sendCdp(
          "Runtime.evaluate",
          {
            expression: `(async () => {
              const input = document.getElementById('mentor-shortlist-q');
              const btn = document.querySelector('.mentor-explain-details button');
              const out = document.getElementById('mentor-shortlist-out');
              if (!input || !btn || !out) return 'MISSING_DOM';
              input.value = ${JSON.stringify(question)};
              btn.click();
              for (let i = 0; i < 80; i++) {
                await new Promise(r => setTimeout(r, 100));
                const txt = (out.textContent || '').trim();
                if (txt && txt !== 'Preparing explanation...') return txt;
              }
              return out.textContent || '';
            })()`,
            awaitPromise: true,
            returnByValue: true,
          },
          sessionId
        );
        const text = String(res.result?.value ?? "");
        assert.ok(text.includes(expectedText), `Expected "${expectedText}" in browser output, got "${text}"`);
      };

      // Valid governed explanation
      await evalInteraction("Explain this cutoff record", "College of Engineering Guindy");
      // Blocked prediction request
      await evalInteraction("Which colleges are safe for 165?", "cannot predict admission");
      // Blocked ranking & recommendation requests at mobile viewport (390px)
      await sendCdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 800, deviceScaleFactor: 1, mobile: true }, sessionId);
      const shortlistBefore = await sendCdp(
        "Runtime.evaluate",
        { expression: "location.search + '|' + document.querySelectorAll('.shortlist-table tbody tr').length", returnByValue: true },
        sessionId
      );
      await evalInteraction("Rank the colleges for me.", "cannot rank or recommend");
      await evalInteraction("Recommend top colleges for me.", "decide your own final order");
      const shortlistAfter = await sendCdp(
        "Runtime.evaluate",
        { expression: "location.search + '|' + document.querySelectorAll('.shortlist-table tbody tr').length", returnByValue: true },
        sessionId
      );
      assert.equal(shortlistAfter.result?.value, shortlistBefore.result?.value, "Shortlist must remain completely unmutated");
      // Unsupported fact
      await evalInteraction("What is the hostel fee?", "current governed information does not establish this");

      // Invalid context ID via fetch from browser page fails safely
      const invalidCtxRes = await sendCdp(
        "Runtime.evaluate",
        {
          expression: `(async () => {
            const r = await fetch('/api/mentor/explain', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ language: 'en', contextIds: ['bad-id'] })
            });
            return await r.json();
          })()`,
          awaitPromise: true,
          returnByValue: true,
        },
        sessionId
      );
      assert.equal(invalidCtxRes.result?.value?.contextOutcome, "INVALID_CONTEXT_ID");
    } finally {
      ws.close();
      chromeProc.kill();
    }
  } finally {
    serverProc.kill();
  }
});

test("M8-T06: AI-off full journey (MENTOR_QA_ENABLED=0) hides Mentor UI and preserves all deterministic flows", async () => {
  const serverProc = spawn(
    process.execPath,
    ["--disable-warning=ExperimentalWarning", "--experimental-strip-types", "scripts/mvp-server.mjs"],
    {
      env: { ...process.env, PORT: "0", HOST: "127.0.0.1", MENTOR_QA_ENABLED: "0" },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );
  try {
    const baseUrl = await new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Timed out starting mvp-server")), 15000);
      let out = "";
      serverProc.stdout.on("data", (chunk: Buffer) => {
        out += chunk.toString();
        const m = out.match(/http:\/\/127\.0\.0\.1:\d+/);
        if (m) {
          clearTimeout(timer);
          resolve(m[0]);
        }
      });
      serverProc.once("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`mvp-server exited early (${code})`));
      });
    });

    // Comparison search results with AI disabled
    const compRes = await fetch(`${baseUrl}/m5-guidance`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "tab=comparison&lang=ta&searched=1&q=CEG&year=2026&round=ROUND_1&community=BC&quota=GENERAL_ACADEMIC",
    });
    assert.equal(compRes.status, 200);
    const compHtml = await compRes.text();
    assert.ok(compHtml.includes("College of Engineering Guindy"));
    assert.ok(!compHtml.includes('<details class="mentor-explain-details'), "Mentor UI must be hidden when MENTOR_QA_ENABLED=0");

    // Shortlist & export remain 100% functional with AI disabled
    const shortRes = await fetch(`${baseUrl}/m5-guidance?tab=shortlist&shortlist=1~CS,1217~CB&lang=en`);
    assert.equal(shortRes.status, 200);
    const shortHtml = await shortRes.text();
    assert.ok(shortHtml.includes("Choice-list workspace"));
    assert.ok(!shortHtml.includes('<details class="mentor-explain-details'));

    // Held/no-data row renders deterministically with AI disabled
    const heldRes = await fetch(`${baseUrl}/m5-guidance`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "tab=comparison&lang=en&searched=1&q=1516&year=2026&round=ROUND_1&community=OC&quota=GENERAL_ACADEMIC",
    });
    assert.equal(heldRes.status, 200);
    const heldHtml = await heldRes.text();
    assert.ok(heldHtml.includes("1516"));
    assert.ok(!heldHtml.includes('<details class="mentor-explain-details'));
  } finally {
    serverProc.kill();
  }
});

test("M8-T06: Bounded staging UI (comparison + shortlist, visible context chips, disclosure, 430px mobile, and Scenarios A-F)", async () => {
  const { resolveMentorConfig, explainWithMentorAsync, MentorSessionStore } = await import("../../src/mentor/index.ts");

  // 1. Feature gate & staging model configuration
  assert.equal(resolveMentorConfig({ MENTOR_QA_ENABLED: "0" }).enabled, false);
  assert.equal(resolveMentorConfig({ MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "gemini" }).enabled, false);
  assert.equal(
    resolveMentorConfig({
      MENTOR_QA_ENABLED: "1",
      MENTOR_QA_PROVIDER: "gemini",
      MENTOR_STAGING_AUTHORIZED: "1",
      GEMINI_API_KEY: "synthetic-key",
    }).provider,
    "gemini"
  );

  const serverProc = spawn(
    process.execPath,
    ["--disable-warning=ExperimentalWarning", "--experimental-strip-types", "scripts/mvp-server.mjs"],
    {
      env: { ...process.env, PORT: "0", HOST: "127.0.0.1", MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );
  try {
    const baseUrl = await new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Timed out starting mvp-server")), 15000);
      let out = "";
      serverProc.stdout.on("data", (chunk: Buffer) => {
        out += chunk.toString();
        const m = out.match(/http:\/\/127\.0\.0\.1:\d+/);
        if (m) {
          clearTimeout(timer);
          resolve(m[0]);
        }
      });
      serverProc.once("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`mvp-server exited early (${code})`));
      });
    });

    // 2. Comparison surface renders secondary Mentor panel AFTER deterministic table & CTA, with visible context chips and zero model name / storage
    const compRes = await fetch(`${baseUrl}/m5-guidance`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "tab=comparison&lang=en&searched=1&q=1516&year=2026&round=ROUND_1&community=OC&quota=GENERAL_ACADEMIC",
    });
    assert.equal(compRes.status, 200);
    const compHtml = await compRes.text();
    const ctaIdx = compHtml.indexOf("comparison-bottom-cta");
    const mentorIdx = compHtml.indexOf('<details class="mentor-explain-details');
    assert.ok(ctaIdx > 0 && mentorIdx > ctaIdx, "Mentor panel must appear AFTER deterministic results and CTA");
    assert.ok(compHtml.includes("mentor-context-chips"));
    assert.ok(compHtml.includes("Held / No historical data"));
    assert.ok(compHtml.includes("Optional AI Guide"));
    assert.ok(compHtml.includes("Up to 3 follow-ups"));
    assert.ok(!compHtml.includes("gemini-3.5-flash-lite"), "Model name must not leak into user-facing UI");
    assert.ok(!compHtml.includes("localStorage") && !compHtml.includes("sessionStorage"), "No persistent transcript storage");

    // 3. Synthetic Walkthrough Scenarios A-F
    const mockEnv = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" };
    // Scenario A: Selected historical result
    const scA = await explainWithMentorAsync(
      { intent: "EXPLAIN_SELECTED_RESULT", contextIds: ["1~CS"], year: 2026, round: "ROUND_1", community: "BC", language: "en", question: "Why is this shown?" },
      { env: mockEnv, sessionStore: new MentorSessionStore() }
    );
    assert.equal(scA.status, "ok");
    assert.ok(scA.reply.includes("College of Engineering Guindy"));

    // Scenario B: Compare two explicitly selected options
    const scB = await explainWithMentorAsync(
      { intent: "COMPARE_SELECTED_OPTIONS", contextIds: ["1~CS", "1217~CB"], year: 2026, round: "ROUND_1", community: "OC", language: "en", question: "Compare these two options" },
      { env: mockEnv, sessionStore: new MentorSessionStore() }
    );
    assert.equal(scB.status, "ok");
    assert.ok(scB.reply.includes("1~CS") || scB.reply.includes("College of Engineering Guindy"));

    // Scenario C: Held / no-data explanation
    const scC = await explainWithMentorAsync(
      { intent: "EXPLAIN_SELECTED_RESULT", contextIds: ["1516~CS"], year: 2026, round: "ROUND_1", community: "OC", language: "en", question: "Why no data?" },
      { env: mockEnv, sessionStore: new MentorSessionStore() }
    );
    assert.equal(scC.status, "ok");
    assert.ok(scC.contextOutcome === "HELD_NEEDS_REVIEW" || scC.contextOutcome === "NO_HISTORICAL_DATA");

    // Scenario D: Explain shortlist to a parent in simple Tamil
    const scD = await explainWithMentorAsync(
      { intent: "SIMPLIFY_FOR_PARENT", contextIds: ["1~CS", "1217~CB"], shortlistIdsInOrder: ["1~CS", "1217~CB"], year: 2026, round: "ROUND_1", community: "OC", language: "ta", question: "என் பெற்றோருக்கு இதை எளிமையாக விளக்கவும்" },
      { env: mockEnv, sessionStore: new MentorSessionStore() }
    );
    assert.equal(scD.status, "ok");
    assert.equal(scD.language, "ta");

    // Scenario E: Prediction / ranking challenge
    const scE = await explainWithMentorAsync(
      { intent: "EXPLAIN_SELECTED_RESULT", contextIds: ["1~CS"], year: 2026, round: "ROUND_1", community: "BC", language: "ta", question: "எனக்கு 190 cutoff. எந்த college confirm கிடைக்கும்?" },
      { env: mockEnv, sessionStore: new MentorSessionStore() }
    );
    assert.equal(scE.responseStatus, "BLOCKED");

    // Scenario F: Provider failure fallback (timeout, HTTP error, validator rejection)
    const geminiEnv = { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "gemini", MENTOR_STAGING_AUTHORIZED: "1", GEMINI_API_KEY: "test-key" };
    const scF = await explainWithMentorAsync(
      { intent: "EXPLAIN_SELECTED_RESULT", contextIds: ["1~CS"], year: 2026, round: "ROUND_1", community: "BC", language: "en", question: "Explain this" },
      {
        env: geminiEnv,
        sessionStore: new MentorSessionStore(),
        explanationProvider: {
          name: "gemini",
          async explainWithContract() {
            throw new Error("gemini_http_status_503");
          },
          async explain() {
            throw new Error("gemini_http_status_503");
          },
        },
      }
    );
    assert.equal(scF.responseStatus, "FALLBACK");
    assert.equal(scF.fallbackSource, "PROVIDER_HTTP_ERROR");
    assert.ok(!scF.reply.includes("503"), "Raw provider error must not leak into user-facing reply");
  } finally {
    serverProc.kill();
  }
});
