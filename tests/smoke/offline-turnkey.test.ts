import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { HISTORICAL_OBSERVATIONS } from "../../src/m5/historical-data.ts";

test("Milestone M9 Task 5.1 & 5.2: Manifest-driven years & 100% turnkey offline functionality at $0 cost (MENTOR_QA_ENABLED=0)", async () => {
  // Task 5.1: Dynamic manifest-driven years & coverage
  const years = HISTORICAL_OBSERVATIONS.getAvailableYears();
  assert.deepEqual(years, [2026, 2025, 2024], "Cycle manifest must load 2026, 2025, 2024 dynamically");
  const cov2026 = HISTORICAL_OBSERVATIONS.getYearCoverageSummary(2026);
  assert.equal(cov2026.collegeCount, 300);
  assert.equal(cov2026.offeringCount, 2627);
  assert.equal(cov2026.totalOfferings, 2628);

  // Task 5.2: Full server offline resilience with MENTOR_QA_ENABLED=0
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

    // 1. Home page
    const home = await fetch(`${baseUrl}/`);
    assert.equal(home.status, 200);

    // 2. Cutoff calculator (/personal)
    const personal = await fetch(`${baseUrl}/personal`);
    assert.equal(personal.status, 200);

    // 3. Governed 300-college directory (/colleges)
    const colleges = await fetch(`${baseUrl}/colleges`);
    assert.equal(colleges.status, 200);

    // 4. Search & Comparison with F-07 multi-year pill (/m5-guidance POST)
    const comp = await fetch(`${baseUrl}/m5-guidance`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "tab=comparison&lang=en&cutoff=195&community=OC&community_selected=1&round=ROUND_1&year=2026&searched=1&q=CEG",
    });
    assert.equal(comp.status, 200);
    const compHtml = await comp.text();
    assert.ok(compHtml.includes('class="multiyear-trend-pill"'), "Comparison must work offline with F-07 pill");

    // 5. Shortlist + M8 Choice Order Auditor + Task 3.1 Print Worksheet + CSV/Text Export
    const shortlist = await fetch(`${baseUrl}/m5-guidance?tab=shortlist&lang=ta&shortlist=1399~CS,1~CS`);
    assert.equal(shortlist.status, 200);
    const shortlistHtml = await shortlist.text();
    assert.ok(shortlistHtml.includes('class="choice-auditor-panel screen-only"'), "M8 Auditor must work offline");
    assert.ok(shortlistHtml.includes("☐"), "Task 3.1 printable tick-box must work offline");
    assert.ok(!shortlistHtml.includes("mentor-explain-details"), "AI widget must stay hidden when MENTOR_QA_ENABLED=0");

    // 6. Counselling guidance
    const counselling = await fetch(`${baseUrl}/m5-guidance?tab=counselling&lang=ta`);
    assert.equal(counselling.status, 200);

    // 7. Mentor API cleanly returns disabled offline notice
    const mentorApi = await fetch(`${baseUrl}/api/mentor/explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "What is TNEA?", language: "en" }),
    });
    assert.equal(mentorApi.status, 200);
    const mentorJson = (await mentorApi.json()) as { status: string; provider: string };
    assert.equal(mentorJson.status, "disabled");
    assert.equal(mentorJson.provider, "none");
  } finally {
    serverProc.kill();
  }
});
