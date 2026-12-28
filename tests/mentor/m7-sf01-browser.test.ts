import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { renderM5GuidancePage } from "../../src/ui/m5-guidance-view.ts";
import { explainWithMentorAsync, MentorSessionStore } from "../../src/mentor/index.ts";

test("SF-01 real browser continues an offered question on mobile and desktop", async (t) => {
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const previousEnabled = process.env.MENTOR_QA_ENABLED;
  process.env.MENTOR_QA_ENABLED = "1";
  const chromeProfile = mkdtempSync(join(tmpdir(), "tn-guidance-sf01-chrome-"));
  const store = new MentorSessionStore();
  let providerCalls = 0;
  let lastRoute = "";
  const server = createServer(async (req, res) => {
    if (req.method === "GET") {
      const url = new URL(req.url ?? "/", "http://localhost");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(renderM5GuidancePage(url.searchParams, { m9OwnerAccess: true }));
      return;
    }
    try {
      let raw = "";
      for await (const chunk of req) raw += String(chunk);
      const body = JSON.parse(raw);
      const language = body.language === "ta" ? "ta" : "en";
      if (body.m9Mode && body.m9StateOnly) {
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ status: "ok", session: store.m9Snapshot("sf01-browser-" + language) }));
        return;
      }
      const result = await explainWithMentorAsync({ ...body, sessionId: `sf01-browser-${language}` }, {
        env: { MENTOR_QA_ENABLED: "1", MENTOR_QA_PROVIDER: "mock" },
        sessionStore: store,
        explanationProvider: {
          name: "mock",
          async explain() {
            providerCalls++;
            return { reply: language === "ta"
              ? "விண்ணப்பிக்கத் தேவையான ஆவணங்களை அறிய விருப்பமா?"
              : "Would you like to know which documents are needed to apply?" };
          },
        },
      });
      lastRoute = `${result.route}/${result.responseStatus}/${result.provider}/${result.explanationSource}`;
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(result));
    } catch (error) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "error", reply: String(error) }));
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const chrome = spawn(chromePath, ["--headless=new", "--disable-gpu", `--user-data-dir=${chromeProfile}`, "--remote-debugging-port=0", "about:blank"], { stdio: ["ignore", "pipe", "pipe"] });
  let ws: WebSocket | undefined;
  t.after(async () => {
    ws?.close();
    if (chrome.exitCode === null && chrome.signalCode === null) {
      const closed = once(chrome, "close");
      chrome.kill();
      await closed;
    }
    server.closeAllConnections();
    server.close();
    rmSync(chromeProfile, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 });
    if (previousEnabled === undefined) delete process.env.MENTOR_QA_ENABLED;
    else process.env.MENTOR_QA_ENABLED = previousEnabled;
  });
  const wsUrl = await new Promise<string>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Chrome unavailable")), 25000);
    chrome.stderr.on("data", (chunk: Buffer) => {
      const match = String(chunk).match(/ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\/[a-zA-Z0-9-]+/);
      if (match) { clearTimeout(timeout); resolve(match[0]); }
    });
    chrome.once("error", reject);
  });
  ws = new WebSocket(wsUrl);
  await once(ws, "open");
  let nextId = 1;
  const cdp = (method: string, params: Record<string, unknown> = {}, sessionId?: string) => new Promise<any>((resolve, reject) => {
    const id = nextId++;
    const listener = (event: MessageEvent) => {
      const data = JSON.parse(String(event.data));
      if (data.id !== id) return;
      ws.removeEventListener("message", listener);
      if (data.error) reject(new Error(data.error.message)); else resolve(data.result ?? {});
    };
    ws.addEventListener("message", listener);
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
  const { targetId } = await cdp("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp("Target.attachToTarget", { targetId, flatten: true });
  await cdp("Page.enable", {}, sessionId);
  await cdp("Runtime.enable", {}, sessionId);
  for (const [language, width, affirmative] of [["en", 1440, "yes"], ["ta", 360, "ஆமா"], ["ta", 390, "seri"]] as const) {
    await cdp("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 }, sessionId);
    await cdp("Page.navigate", { url: `http://127.0.0.1:${address.port}/m5-guidance?tab=ai&lang=${language}` }, sessionId);
    const evaluate = async (expression: string) => (await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId)).result?.value;
    assert.equal(await evaluate(`(async () => { for(let i=0;i<80;i++){if(document.getElementById('mentor-ai-q'))return true;await new Promise(r=>setTimeout(r,100));}return false;})()`), true);
    const ask = async (question: string) => evaluate(`(async () => {
      const q=document.getElementById('mentor-ai-q'), b=document.getElementById('mentor-ai-submit');
      q.value=${JSON.stringify(question)}; b.click();
      for(let i=0;i<300;i++){await new Promise(r=>setTimeout(r,100));if(!window.__mentorPending_ai && document.querySelector('#mentor-ai-out .mentor-msg-bot'))return document.getElementById('mentor-ai-out').textContent;}
      return 'TIMEOUT:'+document.getElementById('mentor-ai-out').textContent;
    })()`);
    const offer = await ask("How do I apply?");
    assert.match(offer, /documents|ஆவண/);
    assert.equal(store.pendingOffer(`sf01-browser-${language}`)?.topic, "APPLICATION_DOCUMENTS", `route=${lastRoute}; offer=${offer}`);
    const answer = await ask(affirmative);
    assert.match(answer, /Transfer Certificate|சான்றிதழ்/);
    assert.doesNotMatch(answer, /TIMEOUT/);
    const metrics = await evaluate(`({overflow:document.documentElement.scrollWidth-innerWidth,url:location.href,turns:document.querySelectorAll('#mentor-ai-thread .mentor-msg-bot').length,badge:document.querySelector('#mentor-ai-out .mentor-msg-tag')?.textContent})`);
    assert.ok(metrics.overflow <= 1, `${width}px overflow: ${metrics.overflow}`);
    assert.ok(metrics.turns >= 1, "first turn remains in the visible conversation");
    assert.doesNotMatch(metrics.url, /yes|seri|ஆமா|cutoff|community/i);
    assert.match(metrics.badge, /Reviewed|சரிபார்க்கப்பட்ட/);
  }
  assert.equal(providerCalls, 3, "acceptance never calls the provider again");
});
