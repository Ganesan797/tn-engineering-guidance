import { createServer } from "node:http";
import { readFileSync, createReadStream, statSync } from "node:fs";
import { timingSafeEqual } from "node:crypto";

// Suppress Node's ExperimentalWarning for Type Stripping when launched directly via --experimental-strip-types
const originalEmitWarning = process.emitWarning.bind(process);
process.emitWarning = (warning, ...args) => {
  const type = typeof args[0] === "string" ? args[0] : (args[0]?.type ?? warning?.name);
  if (type === "ExperimentalWarning" || String(warning).includes("Type Stripping is an experimental feature")) {
    return;
  }
  return originalEmitWarning(warning, ...args);
};

const { renderGovernedPilot } = await import("../src/ui/m4-governed-pilot.ts");
const { renderM4Exploration } = await import("../src/ui/m4-exploration.ts");
const { renderM5GuidancePage } = await import("../src/ui/m5-guidance-view.ts");
const { CHECK_COPY } = await import("../src/ui/journey-copy.ts");
const { loadApprovedDirectory } = await import("../src/m4/approved-directory-preview.mjs");

const { createPilotRuntime } = await import("../src/application/pilot-runtime.ts");
const { DEMO_SCENARIO_NAMES, demoScenario } = await import("../src/demo/scenarios.ts");
const {
  guidanceRequestFromFormValues,
  renderStudentGuidancePage,
  submitStudentGuidanceForm,
} = await import("../src/ui/student-guidance.ts");
const { entryStateFromUrl } = await import("../src/student-entry/routing.ts");
const { renderStudentEntryPage, renderReferenceGuidancePage, routeHomeQuestion } = await import("../src/ui/student-entry.ts");
const { blankReferenceRequest } = await import("../src/ui/reference-request.ts");
const { parseAwarenessPack, applyApprovedTamilStudentCopy } = await import("../src/student-semantics/awareness.ts");
const { answerJourneyQuestion, editJourneyAnswer, EMPTY_JOURNEY, nextJourneyQuestion, parseJourneyState, retryUnknown } = await import("../src/m2/journey.ts");
const { parsePresentationSources } = await import("../src/student-semantics/provenance.ts");
const { renderM2Journey } = await import("../src/ui/m2-journey.ts");
const { loadQuestionCollection, renderQuestionCollection } = await import("../src/ui/explore-questions.ts");
const {
  AdaptiveResourceGuard,
  createGeminiAdaptiveInterpreter,
  explainWithMentorAsync,
  MAX_MENTOR_BODY_BYTES,
  validateMentorRequestPayload,
} = await import("../src/mentor/index.ts");
const { isVoiceInputEnabled, MAX_VOICE_BODY_BYTES, transcribeMentorVoiceAudio } = await import("../src/mentor/voice-transcribe.ts");
const { discoverM9Fields } = await import("../src/mentor/m9-discovery.ts");
const {
  defaultSystemBSessionStore,
  resolveMentorEngine,
  runSystemBMentorTurn,
} = await import("../src/mentor/system-b/engine-adapter.ts");

const mentorEngineConfig = resolveMentorEngine(process.env);

// Adaptive interpretation is available only to the existing owner-only M9 Gemini route.
// The same in-process guard is shared across interpreter and answer-generation dispatches.
const m9AdaptiveResourceGuard = new AdaptiveResourceGuard();
const m9AdaptiveInterpreter =
  process.env.M9_OWNER_ENABLED === "1" &&
  process.env.MENTOR_QA_ENABLED === "1" &&
  Boolean((process.env.MENTOR_OWNER_QA_SECRET ?? "").trim()) &&
  !isM9OpenPreview() &&
  process.env.MENTOR_STAGING_AUTHORIZED === "1" &&
  process.env.MENTOR_QA_PROVIDER === "gemini" &&
  Boolean((process.env.GEMINI_API_KEY ?? "").trim())
    ? createGeminiAdaptiveInterpreter({
        apiKey: process.env.GEMINI_API_KEY.trim(),
        model: process.env.MENTOR_STAGING_MODEL?.trim() || "gemini-3.5-flash-lite",
      })
    : undefined;

const root = new URL("../", import.meta.url);
const pkgJson = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));

function resolveDeployedGitCommit() {
  const envCommit =
    process.env.RENDER_GIT_COMMIT ||
    process.env.GIT_COMMIT ||
    process.env.COMMIT_SHA ||
    process.env.SOURCE_VERSION;
  if (envCommit && /^[0-9a-f]{7,40}$/i.test(envCommit.trim())) {
    return { sha: envCommit.trim(), source: process.env.RENDER_GIT_COMMIT ? "RENDER_GIT_COMMIT" : "ENV_GIT_COMMIT" };
  }
  try {
    const headRaw = readFileSync(new URL(".git/HEAD", root), "utf8").trim();
    if (/^[0-9a-f]{40}$/i.test(headRaw)) {
      return { sha: headRaw, source: "GIT_HEAD_DETACHED" };
    }
    const refMatch = headRaw.match(/^ref:\s*(.+)$/);
    if (refMatch) {
      const refPath = refMatch[1].trim();
      try {
        const refSha = readFileSync(new URL(`.git/${refPath}`, root), "utf8").trim();
        if (/^[0-9a-f]{40}$/i.test(refSha)) {
          return { sha: refSha, source: "GIT_REF_HEAD" };
        }
      } catch {
        const packed = readFileSync(new URL(".git/packed-refs", root), "utf8");
        for (const line of packed.split(/\r?\n/)) {
          if (!line || line.startsWith("#") || line.startsWith("^")) continue;
          const [sha, ref] = line.trim().split(/\s+/);
          if (ref === refPath && /^[0-9a-f]{40}$/i.test(sha)) {
            return { sha, source: "GIT_PACKED_REF" };
          }
        }
      }
    }
  } catch {
    // Fallback below if .git directory is absent
  }
  return { sha: "UNKNOWN", source: "UNAVAILABLE" };
}
// Explicitly enabled local review only; invalid approval bytes fail closed.
const publicDirectory = loadApprovedDirectory();
const ownerDirectory = process.env.M4_OWNER_REVIEW === "1" ? publicDirectory : null;
const awareness = applyApprovedTamilStudentCopy(parseAwarenessPack(
  readFileSync(new URL("data/m1_awareness_content_pack_v1.json", root), "utf8"),
  readFileSync(new URL("docs/content/m1/m1_awareness_content_pack_v1.md", root), "utf8"),
  readFileSync(new URL("data/sources.csv", root), "utf8"),
), readFileSync(new URL("docs/content/m1/m1_tamil_student_copy_v1.md", root), "utf8"));
const presentation = { sources: parsePresentationSources(readFileSync(new URL("data/sources.csv", root), "utf8")) };
// General guidance remains empty until a reviewed selection is explicitly configured.
const runtime = createPilotRuntime({
  sources_csv: readFileSync(new URL("data/sources.csv", root), "utf8"),
  colleges_csv: readFileSync(new URL("data/colleges.csv", root), "utf8"),
  programmes_csv: readFileSync(new URL("data/programmes.csv", root), "utf8"),
});
const reviewedAdmissionBatch = readFileSync(new URL("docs/content/admission/student_pov_admission_batch_int05_int08_v1.md", root), "utf8");
const reviewedAwarenessBatch = readFileSync(new URL("docs/content/awareness/student_pov_awareness_batch_a01_a07_v2.md", root), "utf8");
const questions = loadQuestionCollection(reviewedAwarenessBatch, reviewedAdmissionBatch,
  readFileSync(new URL("docs/content/admission/student_pov_admission_coverage_int05_int08_v1.md", root), "utf8"),
  readFileSync(new URL("docs/content/awareness/student_pov_awareness_evidence_v2.md", root), "utf8"),
  readFileSync(new URL("docs/content/admission/student_pov_admission_evidence_int05_int08_v1.md", root), "utf8"),
  readFileSync(new URL("data/m2_question_answers_v1.json", root), "utf8"));

function scenarioName(url) {
  const value = url.searchParams.get("scenario") ?? "eligible";
  return DEMO_SCENARIO_NAMES.includes(value) ? value : "eligible";
}

function withDemoNavigation(page) {
  const links = DEMO_SCENARIO_NAMES.map(
    (name) => `<a href="/demo?scenario=${name}">${name.replaceAll("-", " ")}</a>`,
  ).join(" · ");
  return page.replace(
    "<h1>TN Engineering Guidance</h1>",
    `<h1>TN Engineering Guidance</h1><p><strong>DEVELOPMENT DEMO — synthetic student profiles, not real student information.</strong></p><nav aria-label="Demo scenarios"><strong>Reproducible scenarios:</strong> ${links}</nav><p><a href="/">Return to student entry</a></p>`,
  ).replace('action="/guidance"', 'action="/demo/guidance"');
}

class PayloadTooLargeError extends Error {
  constructor() {
    super("Request is too large");
    this.name = "PayloadTooLargeError";
  }
}

const MAX_DRAIN_OVERAGE_BYTES = 65536;

function readBoundedBody(request, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let exceeded = false;
    let settled = false;

    const finishReject = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    const finishResolve = (text) => {
      if (settled) return;
      settled = true;
      resolve(text);
    };

    request.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        if (!exceeded) {
          exceeded = true;
          chunks.length = 0;
        }
        if (total > maxBytes + MAX_DRAIN_OVERAGE_BYTES) {
          request.pause();
          finishReject(new PayloadTooLargeError());
        }
        return;
      }
      chunks.push(chunk);
    });

    request.on("end", () => {
      if (exceeded) {
        finishReject(new PayloadTooLargeError());
        return;
      }
      finishResolve(Buffer.concat(chunks).toString("utf8"));
    });

    request.on("error", (err) => finishReject(err));
  });
}

function readBoundedBuffer(request, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    let exceeded = false;
    const finishReject = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };
    const finishResolve = (buf) => {
      if (settled) return;
      settled = true;
      resolve(buf);
    };
    const contentLengthHeader = request.headers["content-length"];
    if (contentLengthHeader !== undefined) {
      const declaredLength = Number(contentLengthHeader);
      if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
        finishReject(new PayloadTooLargeError());
        request.resume();
        return;
      }
    }
    request.on("data", (chunk) => {
      if (exceeded) return;
      size += chunk.length;
      if (size > maxBytes) {
        exceeded = true;
        finishReject(new PayloadTooLargeError());
        request.resume();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      if (exceeded) {
        finishReject(new PayloadTooLargeError());
        return;
      }
      finishResolve(Buffer.concat(chunks));
    });
    request.on("error", (err) => finishReject(err));
  });
}

function send(response, status, html, extraHeaders = {}) {
  if (response.headersSent) return;
  response.writeHead(status, {
    "content-type": "text/html; charset=utf-8",
    "x-robots-tag": "noindex, nofollow",
    ...extraHeaders,
  });
  response.end(html);
}

function sendPayloadTooLarge(response, language) {
  const isEn = language === "en";
  const title = isEn ? "Request Too Large" : "கோரிக்கை அளவு அதிகமாக உள்ளது";
  const body = isEn
    ? "The submitted request exceeds the allowed size limit. Please return and submit standard form values."
    : "சமர்ப்பிக்கப்பட்ட கோரிக்கை அனுமதிக்கப்பட்ட அளவை விட அதிகமாக உள்ளது. தயவுசெய்து மீண்டும் சென்று சாதாரண படிவத் தகவல்களை மட்டும் சமர்ப்பிக்கவும்.";
  const backLabel = isEn ? "Return to Home" : "முகப்புப் பக்கத்திற்குத் திரும்பு";
  const backHref = isEn ? "/?lang=en" : "/";
  send(
    response,
    413,
    `<!doctype html><html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head><body><main><h1>${title}</h1><p>${body}</p><p><a href="${backHref}">${backLabel}</a></p></main></body></html>`,
    { connection: "close" },
  );
}

function constantTimeEqual(a, b) {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function isM9OpenPreview() {
  if (process.env.M9_OWNER_ENABLED !== "1" || process.env.MENTOR_QA_ENABLED !== "1") return false;
  const flag = (process.env.M9_PUBLIC_PREVIEW_ENABLED ?? "").trim();
  if (flag === "1") return true;
  if (flag === "0") return false;
  // Open on Render pilot deployment for invited peer testing unless explicitly locked via M9_PUBLIC_PREVIEW_ENABLED=0
  return process.env.RENDER === "true";
}

function checkOwnerQaAccess(request, url) {
  if (isM9OpenPreview()) return { authorized: true, setCookie: null };
  const secret = (process.env.MENTOR_OWNER_QA_SECRET ?? "").trim();
  if (!secret) return { authorized: true, setCookie: null };
  const headerToken = String(request.headers["x-mentor-qa-token"] ?? "").trim();
  const authHeader = String(request.headers.authorization ?? "").trim();
  const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const queryToken = (url.searchParams.get("qa_token") ?? "").trim();
  const cookieHeader = String(request.headers.cookie ?? "");
  const cookieMatch = cookieHeader.match(/(?:^|;\s*)mentor_qa_auth=([^;]+)/);
  const cookieToken = cookieMatch ? decodeURIComponent(cookieMatch[1]) : "";

  if (
    (headerToken && constantTimeEqual(headerToken, secret)) ||
    (bearerToken && constantTimeEqual(bearerToken, secret)) ||
    (cookieToken && constantTimeEqual(cookieToken, secret))
  ) {
    return { authorized: true, setCookie: null };
  }
  if (queryToken && constantTimeEqual(queryToken, secret)) {
    return {
      authorized: true,
      setCookie: `mentor_qa_auth=${encodeURIComponent(secret)}; HttpOnly; SameSite=Lax; Path=/`,
    };
  }
  return { authorized: false, setCookie: null };
}

function checkM9OwnerAccess(request, url) {
  if (process.env.M9_OWNER_ENABLED !== "1" || process.env.MENTOR_QA_ENABLED !== "1") return false;
  if (url.searchParams.has("qa_token")) return false;
  if (isM9OpenPreview()) return true;
  if (!(process.env.MENTOR_OWNER_QA_SECRET ?? "").trim()) return false;
  const secret = process.env.MENTOR_OWNER_QA_SECRET.trim();
  const headerToken = String(request.headers["x-mentor-qa-token"] ?? "").trim();
  const cookieMatch = String(request.headers.cookie ?? "").match(/(?:^|;\s*)m9_owner_auth=([^;]+)/);
  let cookieToken = "";
  try { cookieToken = cookieMatch ? decodeURIComponent(cookieMatch[1]) : ""; } catch { return false; }
  return Boolean((headerToken && constantTimeEqual(headerToken, secret)) || (cookieToken && constantTimeEqual(cookieToken, secret)));
}

const server = createServer(async (request, response) => {
  let language = "ta";
  try {
  const url = new URL(request.url ?? "/", "http://localhost");
  language = url.searchParams.get("lang") === "en" ? "en" : "ta";
  const entry = entryStateFromUrl(url);
  if (url.pathname === "/internal/m9-auth") {
    const authLang = url.searchParams.get("lang") === "en" ? "en" : "ta";
    if (url.searchParams.has("qa_token")) { send(response, 403, '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Access denied</title><main style="max-width:30rem;margin:4rem auto;font:1rem system-ui;padding:1rem"><h1>Access denied</h1><p>Query tokens are not accepted. Use the <a href="/internal/m9-auth">owner sign-in form</a>.</p></main></html>'); return; }
    if (isM9OpenPreview()) {
      response.writeHead(303, { Location: `/m5-guidance?tab=ai&lang=${authLang}`, "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" });
      response.end();
      return;
    }
    const available = process.env.M9_OWNER_ENABLED === "1" && process.env.MENTOR_QA_ENABLED === "1" && Boolean((process.env.MENTOR_OWNER_QA_SECRET ?? "").trim());
    if (!available) {
      if (request.method === "GET") {
        response.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" });
        response.end('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AI Guidance — Restricted Pilot</title><main style="max-width:30rem;margin:4rem auto;font:1rem system-ui;padding:1rem"><h1>AI Guidance (Restricted Pilot)</h1><p>AI Guidance is currently restricted to owner testing and is not enabled on this session.</p><p><a href="/">Back to Home</a></p></main></html>');
        return;
      }
      send(response, 404, '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Not found</title><main style="max-width:30rem;margin:4rem auto;font:1rem system-ui;padding:1rem"><h1>Not found</h1></main></html>'); return;
    }
    if (request.method === "GET") {
      response.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" });
      response.end(`<!doctype html><html lang="${authLang}"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Owner AI Guidance</title><main style="max-width:30rem;margin:4rem auto;font:1rem system-ui;padding:1rem"><h1>Owner AI Guidance access</h1><form method="post" action="/internal/m9-auth"><input type="hidden" name="lang" value="${authLang}"><label for="owner-token">Owner access key</label><input id="owner-token" name="owner_token" type="password" required autocomplete="off" style="display:block;width:100%;min-height:44px;margin:.7rem 0"><button type="submit" style="min-height:44px;padding:0 16px">Continue</button></form></main></html>`);
      return;
    }
    if (request.method === "POST") {
      const values = new URLSearchParams(await readBoundedBody(request, 1024));
      const supplied = (values.get("owner_token") ?? "").trim();
      const redirectLang = values.get("lang") === "en" ? "en" : "ta";
      if (!supplied || !constantTimeEqual(supplied, process.env.MENTOR_OWNER_QA_SECRET.trim())) {
        send(response, 403, `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Access denied</title><main style="max-width:30rem;margin:4rem auto;font:1rem system-ui;padding:1rem"><h1>Access denied</h1><p>Invalid owner access key. Please check for typos and try again.</p><p><a href="/internal/m9-auth?lang=${redirectLang}" style="display:inline-block;min-height:44px;line-height:44px">Try again</a></p></main></html>`);
        return;
      }
      const secure = process.env.NODE_ENV === "production" || request.headers["x-forwarded-proto"] === "https" ? "; Secure" : "";
      response.writeHead(303, { Location: `/m5-guidance?tab=ai&lang=${redirectLang}`, "Cache-Control": "no-store", "Set-Cookie": `m9_owner_auth=${encodeURIComponent(supplied)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=1800${secure}`, "X-Robots-Tag": "noindex, nofollow" });
      response.end();
      return;
    }
    send(response, 405, "Method not allowed"); return;
  }
  if (request.method === "GET" && url.pathname === "/api/version") {
    const resolved = resolveDeployedGitCommit();
    const payload = JSON.stringify({
      version: pkgJson.version || "0.1.0",
      commit: resolved.sha,
      commitSource: resolved.source,
      environment: process.env.RENDER ? "production" : (process.env.NODE_ENV || "local"),
      mentorEngine: mentorEngineConfig.ok ? mentorEngineConfig.engine : "invalid",
      mode: "FINAL_PRE_M7_SIMULATED_AUDIT_CORRECTIONS",
    });
    response.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate",
      "x-robots-tag": "noindex, nofollow",
    });
    response.end(payload);
    return;
  }
  const staticAssets = {
    "/assets/tnea-hero.jpg": { file: "tnea-hero.jpg", type: "image/jpeg" },
    "/assets/tnea-hero-portrait.jpg": { file: "tnea-hero-portrait.jpg", type: "image/jpeg" },
    "/assets/orientation-poster.jpg": { file: "orientation-poster.jpg", type: "image/jpeg" },
    "/assets/subtitles-ta.vtt": { file: "subtitles-ta.vtt", type: "text/vtt; charset=utf-8" },
    "/assets/subtitles-en.vtt": { file: "subtitles-en.vtt", type: "text/vtt; charset=utf-8" },
    "/assets/subtitles-en-video-ta.vtt": { file: "subtitles-en-video-ta.vtt", type: "text/vtt; charset=utf-8" },
    "/assets/subtitles-en-video-en.vtt": { file: "subtitles-en-video-en.vtt", type: "text/vtt; charset=utf-8" },
    "/assets/transcript-ta.txt": { file: "transcript-ta.txt", type: "text/plain; charset=utf-8" },
    "/assets/transcript-en.txt": { file: "transcript-en.txt", type: "text/plain; charset=utf-8" },
    "/assets/transcript-en-video-ta.txt": { file: "transcript-en-video-ta.txt", type: "text/plain; charset=utf-8" },
    "/assets/transcript-en-video-en.txt": { file: "transcript-en-video-en.txt", type: "text/plain; charset=utf-8" },
  };
  if (request.method === "GET" && Object.prototype.hasOwnProperty.call(staticAssets, url.pathname)) {
    const meta = staticAssets[url.pathname];
    const assetPath = new URL(`data/assets/${meta.file}`, root);
    try {
      const data = readFileSync(assetPath);
      response.writeHead(200, {
        "Content-Type": meta.type,
        "Content-Length": data.byteLength,
        "Cache-Control": "public, max-age=604800, immutable",
      });
      response.end(data);
      return;
    } catch {
      send(response, 404, "<!doctype html><title>Not found</title><h1>Asset not found</h1>");
      return;
    }
  }
  const orientationVideos = {
    "/assets/tn-guidance-orientation-master.mp4": "data/assets/tn-guidance-orientation-master.mp4",
    "/assets/tn-guidance-orientation-en-master.mp4": "data/assets/tn-guidance-orientation-en-master.mp4",
  };
  if ((request.method === "GET" || request.method === "HEAD") && Object.prototype.hasOwnProperty.call(orientationVideos, url.pathname)) {
    const videoPath = new URL(orientationVideos[url.pathname], root);
    try {
      const size = statSync(videoPath).size;
      const rangeHeader = String(request.headers.range ?? "");
      if (rangeHeader) {
        const match = rangeHeader.match(/^bytes=(\d*)-(\d*)$/);
        if (!match) {
          response.writeHead(416, { "Content-Range": `bytes */${size}` });
          response.end();
          return;
        }
        const start = match[1] ? Number(match[1]) : 0;
        const end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= size) {
          response.writeHead(416, { "Content-Range": `bytes */${size}` });
          response.end();
          return;
        }
        const chunkLength = end - start + 1;
        response.writeHead(206, {
          "Content-Type": "video/mp4",
          "Accept-Ranges": "bytes",
          "Content-Range": `bytes ${start}-${end}/${size}`,
          "Content-Length": chunkLength,
          "Cache-Control": "public, max-age=604800",
        });
        if (request.method === "HEAD") { response.end(); return; }
        createReadStream(videoPath, { start, end }).pipe(response);
        return;
      }
      response.writeHead(200, {
        "Content-Type": "video/mp4",
        "Accept-Ranges": "bytes",
        "Content-Length": size,
        "Cache-Control": "public, max-age=604800",
      });
      if (request.method === "HEAD") { response.end(); return; }
      createReadStream(videoPath).pipe(response);
      return;
    } catch {
      send(response, 404, "<!doctype html><title>Not found</title><h1>Video not found</h1>");
      return;
    }
  }
  if (request.method === "GET" && url.pathname === "/journey/questions") {
    const page = renderQuestionCollection(questions, url.searchParams.get("id"), url.searchParams.get("evidence"), language, url.searchParams.get("topic"), url.searchParams.get("review") === "1", url.searchParams.get("guide"), url.searchParams.get("sqa"));
    send(response, page.status, page.html);
    return;
  }
  // Milestone M5 Internal Review Preview (Isolated from public /colleges route)
  if (url.pathname === "/m5-guidance") {
    const m9OwnerAccess = checkM9OwnerAccess(request, url);
    if (url.searchParams.get("tab") === "ai" && !m9OwnerAccess) {
      send(response, 403, "<!doctype html><title>Access denied</title><h1>Owner access required</h1>");
      return;
    }
    if (request.method === "POST") {
      const body = await readBoundedBody(request, 8192);
      const values = new URLSearchParams(body);
      const rawCutoff = values.get("cutoff");
      const studentCutoff = rawCutoff !== null && rawCutoff.trim() !== "" ? Number(rawCutoff) : null;
      const quota = values.get("quota") === "GOVT_SCHOOL_7_5" ? "GOVT_SCHOOL_7_5" : "GENERAL_ACADEMIC";
      const rawCommunity = values.get("community");
      const communitySelected = values.get("community_selected") === "1" || (rawCommunity !== null && rawCommunity.trim() !== "");
      const community = rawCommunity || "OC";
      const rawRound = values.get("round");
      const roundExplicit = values.get("round_explicit") === "1";
      const round = rawRound === "ALL"
        ? "ALL"
        : roundExplicit && rawRound && ["ROUND_1", "ROUND_2", "ROUND_3"].includes(rawRound)
        ? rawRound
        : studentCutoff !== null
        ? (studentCutoff >= 179.0 ? "ROUND_1" : studentCutoff >= 145.0 ? "ROUND_2" : "ROUND_3")
        : rawRound && ["ROUND_1", "ROUND_2", "ROUND_3"].includes(rawRound)
        ? rawRound
        : (quota === "GOVT_SCHOOL_7_5" ? "ROUND_1" : "ROUND_2");
      const rawYear = values.get("year");
      const year = rawYear === "2024" ? 2024 : rawYear === "2025" ? 2025 : 2026;

      // Non-sensitive directory filtering parameters from POST body
      const effectiveParams = new URLSearchParams(url.searchParams);
      for (const key of ["q", "type", "district", "college", "branch", "tab", "lang", "shortlist", "round", "round_explicit", "year", "only_available", "sort", "page", "searched", "edit_search"]) {
        const val = values.get(key);
        if (val !== null) effectiveParams.set(key, val);
      }

      send(response, 200, renderM5GuidancePage(effectiveParams, { studentCutoff, quota, community, round, communitySelected, year, roundExplicit, m9OwnerAccess }));
      return;
    }
    if (request.method === "GET") {
      // Sensitive student cutoff and community are NEVER read from GET query params
      const qaAccess = checkOwnerQaAccess(request, url);
      if (qaAccess.setCookie) {
        response.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "X-Robots-Tag": "noindex, nofollow",
          "Set-Cookie": qaAccess.setCookie,
        });
        response.end(renderM5GuidancePage(url.searchParams, { m9OwnerAccess }));
        return;
      }
      send(response, 200, renderM5GuidancePage(url.searchParams, { m9OwnerAccess }));
      return;
    }
  }
  if (request.method === "POST" && url.pathname === "/api/mentor/transcribe") {
    if (!isVoiceInputEnabled(process.env)) {
      response.writeHead(503, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      });
      response.end(JSON.stringify({ ok: false, errorCode: "VOICE_DISABLED" }));
      return;
    }
    const qaAccess = checkOwnerQaAccess(request, url);
    if (!qaAccess.authorized && !checkM9OwnerAccess(request, url)) {
      response.writeHead(401, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      });
      response.end(JSON.stringify({ ok: false, errorCode: "UNAUTHORIZED" }));
      return;
    }
    let wavBuffer;
    try {
      wavBuffer = await readBoundedBuffer(request, MAX_VOICE_BODY_BYTES);
    } catch (err) {
      if (err instanceof PayloadTooLargeError) {
        response.writeHead(413, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
        });
        response.end(JSON.stringify({ ok: false, errorCode: "PAYLOAD_TOO_LARGE" }));
        return;
      }
      throw err;
    }
    const cookieHeader = String(request.headers.cookie ?? "");
    const cookieMatch = cookieHeader.match(/(?:^|;\s*)mentor_sid=([A-Za-z0-9_-]{8,64})/);
    const serverSessionId =
      cookieMatch?.[1] ?? `ms_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

    const voiceResult = await transcribeMentorVoiceAudio({
      wavBuffer,
      sessionId: serverSessionId,
    });
    console.log(
      `voice_status=${voiceResult.ok ? "ok" : voiceResult.errorCode} duration_ms=${voiceResult.ok ? voiceResult.durationMs : 0} latency_ms=${voiceResult.latencyMs} http_status=${voiceResult.status}`
    );
    const headers = {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Set-Cookie": `mentor_sid=${serverSessionId}; HttpOnly; SameSite=Lax; Path=/api/mentor`,
      "X-Robots-Tag": "noindex, nofollow",
    };
    if (!voiceResult.ok && voiceResult.retryAfterSec) {
      headers["Retry-After"] = String(voiceResult.retryAfterSec);
    }
    response.writeHead(voiceResult.status, headers);
    response.end(JSON.stringify(voiceResult));
    return;
  }
  if (request.method === "POST" && url.pathname === "/api/mentor/explain") {
    const qaAccess = checkOwnerQaAccess(request, url);
    if (!qaAccess.authorized && !checkM9OwnerAccess(request, url)) {
      response.writeHead(401, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      });
      response.end(
        JSON.stringify({
          status: "error",
          responseStatus: "BLOCKED",
          mentorMode: "MOCK_ONLY",
          reply: "Owner QA authentication required.",
        })
      );
      return;
    }
    let body = "";
    try {
      body = await readBoundedBody(request, MAX_MENTOR_BODY_BYTES);
    } catch (err) {
      if (err instanceof PayloadTooLargeError) {
        response.writeHead(413, { "Content-Type": "application/json; charset=utf-8", "X-Robots-Tag": "noindex, nofollow" });
        response.end(JSON.stringify({ status: "error", mentorMode: "MOCK_ONLY", reply: "Request payload too large." }));
        return;
      }
      throw err;
    }
    let parsed;
    try {
      parsed = JSON.parse(body);
    } catch {
      response.writeHead(400, { "Content-Type": "application/json; charset=utf-8", "X-Robots-Tag": "noindex, nofollow" });
      response.end(JSON.stringify({ status: "error", mentorMode: "MOCK_ONLY", reply: "Invalid JSON payload." }));
      return;
    }
    const validation = validateMentorRequestPayload(parsed);
    if (!validation.ok || !validation.value) {
      response.writeHead(400, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      });
      response.end(
        JSON.stringify({
          status: "error",
          responseStatus: "BLOCKED",
          mentorMode: "MOCK_ONLY",
          reply: validation.error ?? "Invalid mentor request.",
        })
      );
      return;
    }
    if (validation.value.m9Mode && !checkM9OwnerAccess(request, url)) {
      response.writeHead(403, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      response.end(JSON.stringify({ status: "error", responseStatus: "BLOCKED", reply: "Owner access required." }));
      return;
    }

    // Server-owned session identity: HttpOnly mentor_sid cookie is authoritative;
    // client request body sessionId is NEVER trusted or allowed to override it.
    const cookieHeader = String(request.headers.cookie ?? "");
    const cookieMatch = cookieHeader.match(/(?:^|;\s*)mentor_sid=([A-Za-z0-9_-]{8,64})/);
    const serverSessionId =
      cookieMatch?.[1] ?? `ms_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

    const sanitizedRequest = {
      ...validation.value,
      sessionId: validation.value.m9Mode ? `m9_${serverSessionId}` : serverSessionId,
    };
    if (!mentorEngineConfig.ok) {
      response.writeHead(503, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      });
      response.end(JSON.stringify({
        status: "error",
        responseStatus: "BLOCKED",
        reply: mentorEngineConfig.error ?? "Invalid MENTOR_ENGINE configuration.",
      }));
      return;
    }
    if (validation.value.m9Mode && mentorEngineConfig.engine === "system_b") {
      if (validation.value.m9StateOnly) {
        const sbState = defaultSystemBSessionStore.get(sanitizedRequest.sessionId);
        response.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        response.end(JSON.stringify({
          status: "ok",
          engine: "system_b",
          session: {
            turnCount: sbState.turnCount,
            activeTrack: sbState.activeTrack,
            selectedCollegeCodes: sbState.selectedCollegeCodes,
            selectedBranchCodes: sbState.selectedBranchCodes,
            searchState: sbState.searchState,
          },
          discovery: null,
        }));
        return;
      }
      if (validation.value.resetTopic && !validation.value.question) {
        defaultSystemBSessionStore.clear(sanitizedRequest.sessionId);
        response.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        response.end(JSON.stringify({ status: "ok", engine: "system_b", reply: "", reset: true }));
        return;
      }
      let sbResult;
      try {
        sbResult = await runSystemBMentorTurn(sanitizedRequest, {
          sessionStore: defaultSystemBSessionStore,
        });
      } catch {
        response.writeHead(503, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
        });
        response.end(JSON.stringify({
          status: "error",
          engine: "system_b",
          responseStatus: "FALLBACK",
          fallbackSource: "PROVIDER_UNAVAILABLE",
          reply:
            sanitizedRequest.language === "ta"
              ? "தற்போது AI விளக்கம் கிடைக்கவில்லை. கீழே உள்ள அதிகாரப்பூர்வத் தரவைப் பார்க்கவும்."
              : "AI explanation is temporarily unavailable. Please refer to the governed data directly.",
        }));
        return;
      }
      console.log(
        `mentor_engine=system_b mentor_status=${sbResult.responseStatus} validation_result=${sbResult.validationResult} provider=${sbResult.provider} attempts=${sbResult.telemetry.totalProviderAttempts} tools=${sbResult.telemetry.totalToolCalls} tokens=${sbResult.telemetry.totalInputTokens + sbResult.telemetry.totalOutputTokens} cost_inr=${sbResult.telemetry.totalCostInr.toFixed(4)} latency_ms=${sbResult.latencyMs}`
      );
      const sbHttpStatus = sbResult.fallbackSource === "PROVIDER_UNAVAILABLE" ? 503 : sbResult.status === "error" ? 400 : 200;
      response.writeHead(sbHttpStatus, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Set-Cookie": `mentor_sid=${serverSessionId}; HttpOnly; SameSite=Lax; Path=/api/mentor`,
        "X-Robots-Tag": "noindex, nofollow",
      });
      response.end(JSON.stringify(sbResult));
      return;
    }
    if (validation.value.m9Mode && validation.value.m9StateOnly) {
      const { defaultMentorSessionStore } = await import("../src/mentor/index.ts");
      const session = defaultMentorSessionStore.m9Snapshot(sanitizedRequest.sessionId);
      response.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      response.end(JSON.stringify({
        status: "ok",
        session,
        discovery: session ? discoverM9Fields(session.preferences, "", sanitizedRequest.language ?? "ta") : null,
      }));
      return;
    }
    if (validation.value.m9Mode && validation.value.resetTopic && !validation.value.question) {
      const { defaultMentorSessionStore } = await import("../src/mentor/index.ts");
      defaultMentorSessionStore.clearSession(sanitizedRequest.sessionId);
      response.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      response.end(JSON.stringify({ status: "ok", reply: "", reset: true }));
      return;
    }

    let result;
    try {
      result = await explainWithMentorAsync(sanitizedRequest, {
        ...(sanitizedRequest.m9Mode && m9AdaptiveInterpreter
          ? { adaptiveInterpreter: m9AdaptiveInterpreter, resourceGuard: m9AdaptiveResourceGuard }
          : {}),
        onEvent: (ev) => {
          console.log(
            `mentor_route=${ev.mentor_route} mentor_status=${ev.mentor_status} mentor_mode=${ev.mentor_mode} provider=${ev.provider ?? "none"} response_status=${ev.response_status ?? "na"} validation_result=${ev.validation_result ?? "na"} retrieval_status=${ev.retrieval_status ?? "NOT_USED"} fallback_source=${ev.fallback_source ?? "none"} validator_category=${ev.validator_category ?? "none"} provider_status=${ev.provider_status ?? "na"} latency_ms=${ev.latency_ms ?? 0}`
          );
        },
      });
    } catch {
      response.writeHead(503, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      });
      response.end(
        JSON.stringify({
          status: "error",
          responseStatus: "FALLBACK",
          mentorMode: "MOCK_ONLY",
          reply:
            sanitizedRequest.language === "ta"
              ? "தற்போது விளக்கம் கிடைக்கவில்லை. கீழே உள்ள அதிகாரப்பூர்வத் தரவைப் பார்க்கவும்."
              : "Explanation is temporarily unavailable. Please refer to the governed data directly.",
        })
      );
      return;
    }
    const httpStatus = result.status === "error" ? 400 : 200;
    response.writeHead(httpStatus, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Set-Cookie": `mentor_sid=${serverSessionId}; HttpOnly; SameSite=Lax; Path=/api/mentor`,
      "X-Robots-Tag": "noindex, nofollow",
    });
    response.end(JSON.stringify({
      ...result,
      ...(validation.value.m9Mode && result.status === "ok" && result.conversationState
        ? { discovery: discoverM9Fields(result.conversationState.preferences ?? {}, sanitizedRequest.question ?? "", result.language) }
        : {}),
    }));
    return;
  }
  // Local, opt-in owner review only; no request parameter supplies approvals.
  if (request.method === "GET" && url.pathname === "/ask") {
    const dest = routeHomeQuestion(url.searchParams.get("q") ?? "", language);
    response.writeHead(302, { Location: dest, "Cache-Control": "no-store" });
    response.end();
    return;
  }
  if (request.method === "GET" && url.pathname === "/colleges" && publicDirectory) {
    send(response, 200, renderGovernedPilot(url.searchParams, undefined, publicDirectory, undefined, "/colleges", { fromAi: url.searchParams.get("from") === "ai", m9Enabled: checkM9OwnerAccess(request, url) }));
    return;
  }
  if (request.method === "GET" && url.pathname === "/internal/m4-pilot" && ownerDirectory) { send(response, 200, renderGovernedPilot(url.searchParams, undefined, ownerDirectory, undefined, "/internal/m4-pilot")); return; }
  if (request.method === "GET" && url.pathname === "/journey") {
    const step = url.searchParams.get("step");
    if (step === "explore") { send(response, 200, renderM4Exploration(url.searchParams)); return; }
    const page = step === "study" || step === "compare" || step === "route" || step === "prepare" || step === "check" ? step : "awareness";
    send(response, 200, renderM2Journey(page, awareness, reviewedAdmissionBatch, reviewedAwarenessBatch, runtime, EMPTY_JOURNEY, undefined, presentation, language, { ownerPreview: ownerDirectory !== null, review: url.searchParams.get("review") === "1" }));
    return;
  }
  if (request.method === "POST" && url.pathname === "/journey") {
    let validatedState = null;
    try {
      const body = await readBoundedBody(request, 4096);
      const values = new URLSearchParams(body);
      const state = parseJourneyState(values.get("state") ?? "");
      validatedState = state;
      const reviewMode = url.searchParams.get("review") === "1";
      const navigate = values.get("navigate");
      if (navigate === "awareness" || navigate === "study" || navigate === "compare" || navigate === "route" || navigate === "prepare" || navigate === "check") {
        send(response, 200, renderM2Journey(navigate, awareness, reviewedAdmissionBatch, reviewedAwarenessBatch, runtime, state, undefined, presentation, language, { ownerPreview: ownerDirectory !== null, review: reviewMode }));
        return;
      }
      const next = values.has("edit") ? editJourneyAnswer(state, values.get("edit"))
        : values.get("retry") === "1" ? retryUnknown(state)
        : answerJourneyQuestion(state, values.get("unknown") === "1" ? "unknown" : values.get("answer") ?? "");
      send(response, 200, renderM2Journey("check", awareness, reviewedAdmissionBatch, reviewedAwarenessBatch, runtime, next, undefined, presentation, language, { ownerPreview: ownerDirectory !== null, review: reviewMode }));
    } catch (err) {
      if (err instanceof PayloadTooLargeError) {
        sendPayloadTooLarge(response, language);
        return;
      }
      const field = validatedState ? nextJourneyQuestion(validatedState) : null;
      const copyIndex = language === "en" ? 1 : 0;
      const instruction = field === "improvement_year" ? CHECK_COPY.yearError[copyIndex]
        : ["maths", "physics", "chemistry"].includes(field) ? CHECK_COPY.markError[copyIndex]
        : CHECK_COPY.choiceError[copyIndex];
      send(response, 400, renderM2Journey("check", awareness, reviewedAdmissionBatch, reviewedAwarenessBatch, runtime, validatedState ?? EMPTY_JOURNEY,
        validatedState ? `${instruction} ${CHECK_COPY.errorHelp[copyIndex]}`
          : CHECK_COPY.lostAnswers[copyIndex], presentation, language, { ownerPreview: ownerDirectory !== null, review: url.searchParams.get("review") === "1" }));
    }
    return;
  }
  if (request.method === "GET" && entry !== null) {
    send(response, 200, renderStudentEntryPage(entry, awareness, undefined, {
      section: url.searchParams.get("section") ?? undefined,
      review: url.searchParams.get("review") === "1",
      ownerPreview: ownerDirectory !== null,
      openAiPreview: isM9OpenPreview(),
    }));
    return;
  }
  if (request.method === "GET" && url.pathname === "/personal/reference") {
    const snapshot = runtime.snapshots.snapshots()[0];
    const form = blankReferenceRequest({ snapshot_id: snapshot.snapshot_id, snapshot_stage: snapshot.stage });
    send(response, 200, renderReferenceGuidancePage({ form, response: null }, language));
    return;
  }
  if (request.method === "GET" && url.pathname === "/demo") {
    const form = demoScenario(scenarioName(url));
    send(response, 200, withDemoNavigation(renderStudentGuidancePage({ form, response: null })));
    return;
  }
  if (request.method === "POST" && url.pathname === "/personal") {
    const body = await readBoundedBody(request, 8192);
    const values = Object.fromEntries(new URLSearchParams(body));
    const lang = url.searchParams.get("lang") === "en" ? "en" : "ta";
    const postEntry = { route: "personal", language: lang };
    send(response, 200, renderStudentEntryPage(postEntry, awareness, undefined, {
      maths: values.maths ?? undefined,
      physics: values.physics ?? undefined,
      chemistry: values.chemistry ?? undefined,
      review: url.searchParams.get("review") === "1",
      ownerPreview: ownerDirectory !== null,
      openAiPreview: isM9OpenPreview(),
    }));
    return;
  }
  if (request.method === "POST" && (url.pathname === "/guidance" || url.pathname === "/demo/guidance")) {
    const body = await readBoundedBody(request, 8192);
    const values = Object.fromEntries(new URLSearchParams(body));
    const snapshot = runtime.snapshots.snapshots()[0];
    const template = blankReferenceRequest({ snapshot_id: snapshot.snapshot_id, snapshot_stage: snapshot.stage });
    const form = guidanceRequestFromFormValues(values, template);
    const state = submitStudentGuidanceForm(form, runtime);
    send(response, 200, url.pathname === "/demo/guidance"
      ? withDemoNavigation(renderStudentGuidancePage(state))
      : renderReferenceGuidancePage(state, language));
    return;
  }
  send(response, 404, "<!doctype html><title>Not found</title><h1>Not found</h1>");
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      sendPayloadTooLarge(response, language);
      return;
    }
    send(response, 500, "<!doctype html><title>Error</title><h1>Unable to process request</h1>");
  }
});

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? (process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1");
server.listen(port, host, () => {
  const programmes = runtime.registry.programmes();
  const addr = server.address();
  const actualPort = typeof addr === "object" && addr ? addr.port : port;
  console.log(`TN Engineering Guidance MVP: http://127.0.0.1:${actualPort}`);
  console.log(`Loaded ${runtime.registry.colleges().length} colleges, ${programmes.length} programmes, ${programmes.filter(({ branch_id }) => branch_id !== null).length} canonical mappings.`);
  console.log("Seat snapshot contains no published vacancy facts; vacancy remains UNKNOWN_OR_UNPUBLISHED.");
});
