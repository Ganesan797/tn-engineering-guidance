import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";

const endpoint = "/api/mentor/explain";
const question = { m9Mode: true, intent: "GENERAL_GUIDANCE", language: "ta", activePage: "guidance", question: "TNEA கலந்தாய்வு என்றால் என்ன?" };

async function withServer(env: Record<string, string>, run: (base: string) => Promise<void>) {
  const child = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", "--experimental-strip-types", "scripts/mvp-server.mjs"], {
    env: { ...process.env, PORT: "0", HOST: "127.0.0.1", MENTOR_QA_PROVIDER: "mock", MENTOR_QA_ENABLED: "1", ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });
  try {
    const base = await new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Server start timeout")), 15000);
      child.stdout.on("data", (data: Buffer) => {
        const match = data.toString().match(/http:\/\/127\.0\.0\.1:\d+/);
        if (match) { clearTimeout(timer); resolve(match[0]); }
      });
      child.on("exit", (code) => { clearTimeout(timer); reject(new Error(`Server exited: ${code}`)); });
    });
    await run(base);
  } finally {
    child.kill();
  }
}

test("M9-01 owner gate, Tamil/English panel, query-token rejection, and normal Mentor isolation", async () => {
  const secret = "m9-test-owner-secret";
  await withServer({ M9_OWNER_ENABLED: "1", MENTOR_OWNER_QA_SECRET: secret }, async (base) => {
    const unauthorized = await fetch(`${base}/m5-guidance?tab=ai&lang=ta`);
    assert.equal(unauthorized.status, 403);
    const queryToken = await fetch(`${base}/m5-guidance?tab=ai&qa_token=${secret}`);
    assert.equal(queryToken.status, 403);
    const oldLogin = await fetch(`${base}/m5-guidance?tab=shortlist&qa_token=${secret}`);
    const oldCookie = (oldLogin.headers.get("set-cookie") ?? "").match(/mentor_qa_auth=[^;]+/)?.[0] ?? "";
    assert.ok(oldCookie);
    assert.equal((await fetch(`${base}/m5-guidance?tab=ai`, { headers: { Cookie: oldCookie } })).status, 403);

    assert.equal((await fetch(`${base}/internal/m9-auth`)).status, 200);
    const badLogin = await fetch(`${base}/internal/m9-auth`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ owner_token: "wrong-key" }), redirect: "manual" });
    assert.equal(badLogin.status, 403);
    assert.match(await badLogin.text(), /Invalid owner access key/);
    const login = await fetch(`${base}/internal/m9-auth`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ owner_token: ` ${secret} ` }), redirect: "manual" });
    assert.equal(login.status, 303);
    assert.equal(login.headers.get("location"), "/m5-guidance?tab=ai&lang=ta");
    const m9Cookie = (login.headers.get("set-cookie") ?? "").match(/m9_owner_auth=[^;]+/)?.[0] ?? "";
    assert.ok(m9Cookie);
    assert.equal((await fetch(`${base}/m5-guidance?tab=ai`, { headers: { Cookie: m9Cookie } })).status, 200);

    for (const [lang, label] of [["ta", "AI வழிகாட்டல்"], ["en", "AI Guidance"]] as const) {
      const page = await fetch(`${base}/m5-guidance?tab=ai&lang=${lang}`, { headers: { "x-mentor-qa-token": secret } });
      assert.equal(page.status, 200);
      const html = await page.text();
      assert.ok(html.includes(label));
      assert.ok(html.includes('id="mentor-ai-q"'));
      assert.ok(html.includes('class="mentor-explain-details screen-only m9-chat" open'));
      assert.ok(html.includes('name="lang"') || html.includes("site-language"));
    }

    const post = (url: string, headers: Record<string, string> = {}) => fetch(`${base}${url}`, {
      method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(question),
    });
    assert.equal((await post(endpoint)).status, 401);
    assert.equal((await post(`${endpoint}?qa_token=${secret}`)).status, 403);
    const allowed = await post(endpoint, { "x-mentor-qa-token": secret });
    assert.equal(allowed.status, 200);
    const body = await allowed.json() as { status: string; reply: string };
    assert.equal(body.status, "ok");
    assert.ok(body.reply.length > 0);
    assert.equal((await post(endpoint, { Cookie: m9Cookie })).status, 200);
    const personalized = await fetch(`${base}${endpoint}`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: m9Cookie }, body: JSON.stringify({ ...question, question: "I enjoy mathematics and design", language: "en" }) });
    const sessionCookie = (personalized.headers.get("set-cookie") ?? "").match(/mentor_sid=[^;]+/)?.[0] ?? "";
    const cookies = `${m9Cookie}; ${sessionCookie}`;
    const state = await fetch(`${base}${endpoint}`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: cookies }, body: JSON.stringify({ m9Mode: true, m9StateOnly: true }) });
    const snapshot = await state.json() as { session: { preferences: { interests: string }; turnCount: number } };
    assert.match(snapshot.session.preferences.interests, /mathematics/);
    assert.equal(snapshot.session.turnCount, 1);
    await fetch(`${base}${endpoint}`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: cookies }, body: JSON.stringify({ m9Mode: true, resetTopic: true }) });
    const cleared = await fetch(`${base}${endpoint}`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: cookies }, body: JSON.stringify({ m9Mode: true, m9StateOnly: true }) });
    assert.equal((await cleared.json() as { session: unknown }).session, null);

    const normal = await fetch(`${base}/m5-guidance?tab=shortlist&lang=ta`);
    assert.equal(normal.status, 200);
    assert.ok(!(await normal.text()).includes('id="mentor-ai-q"'));
  });
});

test("M9-01 stays closed without a configured non-empty owner secret", async () => {
  await withServer({ M9_OWNER_ENABLED: "1", MENTOR_OWNER_QA_SECRET: "" }, async (base) => {
    assert.equal((await fetch(`${base}/m5-guidance?tab=ai`)).status, 403);
    const response = await fetch(`${base}${endpoint}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(question) });
    assert.equal(response.status, 403);
  });
});

test("M9-01 owner chat is usable at 360px, 390px and 1440px in Chrome", async (t) => {
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  if (!existsSync(chromePath)) { t.skip("Chrome unavailable"); return; }
  const secret = "m9-browser-owner-secret";
  await withServer({ M9_OWNER_ENABLED: "1", MENTOR_OWNER_QA_SECRET: secret }, async (base) => {
    const chrome = spawn(chromePath, ["--headless=new", "--disable-gpu", "--remote-debugging-port=0", "about:blank"], { stdio: ["ignore", "pipe", "pipe"] });
    try {
      const browserUrl = await new Promise<string>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("Chrome start timeout")), 10000);
        chrome.stderr.on("data", (chunk: Buffer) => {
          const match = chunk.toString().match(/ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\/[a-zA-Z0-9-]+/);
          if (match) { clearTimeout(timer); resolve(match[0]); }
        });
        chrome.once("error", reject);
      });
      const ws = new WebSocket(browserUrl);
      await once(ws, "open");
      let nextId = 0;
      const send = (method: string, params: Record<string, unknown> = {}, sessionId?: string) => new Promise<Record<string, any>>((resolve, reject) => {
        const id = ++nextId;
        const onMessage = (event: MessageEvent) => {
          const data = JSON.parse(String(event.data));
          if (data.id !== id) return;
          ws.removeEventListener("message", onMessage);
          if (data.error) reject(new Error(data.error.message)); else resolve(data.result ?? {});
        };
        ws.addEventListener("message", onMessage);
        ws.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }));
      });
      try {
        const { targetId } = await send("Target.createTarget", { url: "about:blank" });
        const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
        await send("Network.enable", {}, sessionId);
        await send("Network.setExtraHTTPHeaders", { headers: { "x-mentor-qa-token": secret } }, sessionId);
        await send("Page.enable", {}, sessionId);
        await send("Runtime.enable", {}, sessionId);
        await send("Page.navigate", { url: `${base}/m5-guidance?tab=ai&lang=ta` }, sessionId);
        await send("Runtime.evaluate", { expression: "(async()=>{for(let i=0;i<50;i++){if(document.getElementById('mentor-ai-q'))return true;await new Promise(r=>setTimeout(r,100));}return false})()", awaitPromise: true, returnByValue: true }, sessionId);
        const discovery = await send("Runtime.evaluate", { expression: "(async()=>{document.getElementById('mentor-ai-q').value='எனக்கு மின்னணு சுற்றுகள் பிடிக்கும்';document.getElementById('mentor-ai-submit').click();for(let i=0;i<100;i++){if(document.querySelectorAll('.m9-discovery-card').length>=2)return [...document.querySelectorAll('.m9-discovery-card h3')].map(x=>x.textContent);await new Promise(r=>setTimeout(r,100));}return []})()", awaitPromise: true, returnByValue: true }, sessionId);
        assert.ok(discovery.result?.value?.length >= 2, "Governed field cards should appear after the synthetic Tamil interest");
        for (const width of [360, 390, 1440]) {
          await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 }, sessionId);
          const result = await send("Runtime.evaluate", { expression: "(()=>{const q=document.getElementById('mentor-ai-q'),b=document.getElementById('mentor-ai-submit'),cards=[...document.querySelectorAll('.m9-discovery-card')];return {overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,input:q?.getBoundingClientRect().width,button:b?.getBoundingClientRect().width,open:document.querySelector('.m9-chat')?.open,cardOverflow:cards.some(c=>c.scrollWidth>c.clientWidth+1),links:cards.every(c=>c.querySelectorAll('a').length===3)}})()", returnByValue: true }, sessionId);
          const value = result.result?.value;
          assert.ok(value?.open, `M9 chat closed at ${width}px`);
          assert.ok(value.overflow <= 1, `Horizontal overflow at ${width}px: ${value.overflow}`);
          assert.ok(value.input >= 100 && value.button >= 44, `Chat controls inaccessible at ${width}px`);
          assert.equal(value.cardOverflow, false, `Discovery card overflow at ${width}px`);
          assert.equal(value.links, true, `Discovery navigation missing at ${width}px`);
        }
      } finally { ws.close(); }
    } finally { chrome.kill(); }
  });
});

test("M9 open pilot preview on Render removes key prompt while retaining query-token rejection and override", async () => {
  await withServer(
    {
      M9_OWNER_ENABLED: "1",
      MENTOR_QA_ENABLED: "1",
      MENTOR_OWNER_QA_SECRET: "ignored-during-open-preview",
      RENDER: "true",
    },
    async (base) => {
      const homeTa = await (await fetch(`${base}/?lang=ta`)).text();
      assert.ok(homeTa.includes('href="/m5-guidance?tab=ai&lang=ta"'));
      assert.ok(homeTa.includes("சோதனை முன்னோட்டம்"));
      assert.ok(!homeTa.includes("உரிமையாளர் சோதனை · முன்னோட்டம்"));

      const homeEn = await (await fetch(`${base}/?lang=en`)).text();
      assert.ok(homeEn.includes('href="/m5-guidance?tab=ai&lang=en"'));
      assert.ok(homeEn.includes("Pilot preview"));

      const authRedirect = await fetch(`${base}/internal/m9-auth?lang=en`, { redirect: "manual" });
      assert.equal(authRedirect.status, 303);
      assert.equal(authRedirect.headers.get("location"), "/m5-guidance?tab=ai&lang=en");

      const aiPage = await fetch(`${base}/m5-guidance?tab=ai&lang=en`);
      assert.equal(aiPage.status, 200);
      assert.ok((await aiPage.text()).includes('id="mentor-ai-q"'));

      const postM9 = await fetch(`${base}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(question),
      });
      assert.equal(postM9.status, 200);
      const postBody = (await postM9.json()) as { status: string; reply: string };
      assert.equal(postBody.status, "ok");
      assert.ok(postBody.reply.length > 0);

      assert.equal((await fetch(`${base}/m5-guidance?tab=ai&qa_token=secret`)).status, 403);
    }
  );

  await withServer(
    {
      M9_OWNER_ENABLED: "1",
      MENTOR_QA_ENABLED: "1",
      MENTOR_OWNER_QA_SECRET: "lock-it-again",
      RENDER: "true",
      M9_PUBLIC_PREVIEW_ENABLED: "0",
    },
    async (base) => {
      assert.equal((await fetch(`${base}/m5-guidance?tab=ai&lang=en`)).status, 403);
      assert.equal(
        (await fetch(`${base}${endpoint}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(question),
        })).status,
        401
      );
      const lockedHome = await (await fetch(`${base}/?lang=en`)).text();
      assert.ok(lockedHome.includes('href="/internal/m9-auth"'));
    }
  );
});
