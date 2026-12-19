import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { renderStudentEntryPage } from "../../src/ui/student-entry.ts";
import { parseAwarenessPack, applyApprovedTamilStudentCopy } from "../../src/student-semantics/awareness.ts";

const root = new URL("../../", import.meta.url);
const awareness = applyApprovedTamilStudentCopy(
  parseAwarenessPack(
    readFileSync(new URL("data/m1_awareness_content_pack_v1.json", root), "utf8"),
    readFileSync(new URL("docs/content/m1/m1_awareness_content_pack_v1.md", root), "utf8"),
    readFileSync(new URL("data/sources.csv", root), "utf8"),
  ),
  readFileSync(new URL("docs/content/m1/m1_tamil_student_copy_v1.md", root), "utf8"),
);

test("SF-05: Simplified homepage orientation video card keeps optional playback, tracks, and no drawer/duration clutter", () => {
  const taHtml = renderStudentEntryPage({ route: "home", language: "ta" }, awareness);
  const enHtml = renderStudentEntryPage({ route: "home", language: "en" }, awareness);

  for (const [lang, html] of [["ta", taHtml], ["en", enHtml]] as const) {
    assert.match(html, /id="orientation-video"/, `${lang} video element present`);
    assert.match(html, /preload="none"/, `${lang} avoids upfront video download`);
    assert.match(html, /playsinline/, `${lang} supports inline mobile playback`);
    assert.match(html, /controls/, `${lang} includes native controls fallback`);
    assert.doesNotMatch(html, /\bautoplay\b/i, `${lang} never autoplays`);
    assert.match(html, /poster="\/assets\/orientation-poster\.jpg"/, `${lang} poster configured`);
    assert.match(html, /id="orientation-caption"/, `${lang} inline caption bar below video`);
    assert.match(html, /pagehide/, `${lang} pauses video cleanly on navigation/language switch`);
    assert.doesNotMatch(html, /class="home-transcript"/, `${lang} transcript drawer removed per owner review`);
    assert.doesNotMatch(html, /class="home-video-duration"/, `${lang} duration pill removed per owner review`);
    assert.match(html, /home-overview-grid/, `${lang} responsive two-column overview layout`);
  }
  // Tamil mode serves Tamil master + Tamil-synced captions (ta default)
  assert.match(taHtml, /data-video-lang="ta"/);
  assert.match(taHtml, /src="\/assets\/tn-guidance-orientation-master\.mp4"/);
  assert.match(taHtml, /src="\/assets\/subtitles-ta\.vtt"[^>]*srclang="ta"[^>]*default/);
  assert.match(taHtml, /src="\/assets\/subtitles-en\.vtt"[^>]*srclang="en"(?![^>]*default)/);
  assert.match(taHtml, /அறிமுகக் காணொளி/);

  // English mode serves English master + English-synced captions (en default)
  assert.match(enHtml, /data-video-lang="en"/);
  assert.match(enHtml, /src="\/assets\/tn-guidance-orientation-en-master\.mp4"/);
  assert.match(enHtml, /src="\/assets\/subtitles-en-video-en\.vtt"[^>]*srclang="en"[^>]*default/);
  assert.match(enHtml, /src="\/assets\/subtitles-en-video-ta\.vtt"[^>]*srclang="ta"(?![^>]*default)/);
  assert.match(enHtml, /Quick orientation video/);
});

test("SF-05: Server serves both Tamil and English orientation videos with HTTP 206 byte ranges, poster, VTT subtitles, and transcripts", async () => {
  const server = spawn(
    process.execPath,
    ["--disable-warning=ExperimentalWarning", "--experimental-strip-types", "scripts/mvp-server.mjs"],
    {
      cwd: root,
      env: { ...process.env, PORT: "0", HOST: "127.0.0.1", MENTOR_QA_ENABLED: "0", M9_OWNER_ENABLED: "0" },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  try {
    const port = await new Promise<number>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("MVP server startup timeout")), 15000);
      let buf = "";
      server.stdout.on("data", (d) => {
        buf += d.toString();
        const m = buf.match(/http:\/\/127\.0\.0\.1:(\d+)/);
        if (m) {
          clearTimeout(t);
          resolve(Number(m[1]));
        }
      });
      server.once("exit", (code) => {
        clearTimeout(t);
        reject(new Error(`Server exited early with code ${code}`));
      });
    });

    const base = `http://127.0.0.1:${port}`;
    const rangeRes = await fetch(`${base}/assets/tn-guidance-orientation-master.mp4`, {
      headers: { Range: "bytes=0-1023" },
    });
    assert.equal(rangeRes.status, 206);
    assert.equal(rangeRes.headers.get("accept-ranges"), "bytes");
    assert.match(String(rangeRes.headers.get("content-range")), /^bytes 0-1023\/\d+$/);
    assert.equal(rangeRes.headers.get("content-type"), "video/mp4");
    assert.equal((await rangeRes.arrayBuffer()).byteLength, 1024);

    const invalidRangeRes = await fetch(`${base}/assets/tn-guidance-orientation-master.mp4`, {
      headers: { Range: "bytes=999999999-9999999999" },
    });
    assert.equal(invalidRangeRes.status, 416);

    const poster = await fetch(`${base}/assets/orientation-poster.jpg`);
    assert.equal(poster.status, 200);
    assert.equal(poster.headers.get("content-type"), "image/jpeg");

    const vttTa = await fetch(`${base}/assets/subtitles-ta.vtt`);
    assert.equal(vttTa.status, 200);
    assert.match(await vttTa.text(), /^WEBVTT/);

    const vttEn = await fetch(`${base}/assets/subtitles-en.vtt`);
    assert.equal(vttEn.status, 200);
    assert.match(await vttEn.text(), /^WEBVTT/);

    const trTa = await fetch(`${base}/assets/transcript-ta.txt`);
    assert.equal(trTa.status, 200);
    assert.match(await trTa.text(), /தமிழ்நாடு பொறியியல் வழிகாட்டி/);

    const trEn = await fetch(`${base}/assets/transcript-en.txt`);
    assert.equal(trEn.status, 200);
    assert.match(await trEn.text(), /TN Engineering Guidance/);

    // English orientation video + English-synced bilingual captions & transcripts
    const enRangeRes = await fetch(`${base}/assets/tn-guidance-orientation-en-master.mp4`, {
      headers: { Range: "bytes=0-1023" },
    });
    assert.equal(enRangeRes.status, 206);
    assert.equal(enRangeRes.headers.get("accept-ranges"), "bytes");
    assert.match(String(enRangeRes.headers.get("content-range")), /^bytes 0-1023\/\d+$/);
    assert.equal(enRangeRes.headers.get("content-type"), "video/mp4");
    assert.equal((await enRangeRes.arrayBuffer()).byteLength, 1024);

    const enInvalidRangeRes = await fetch(`${base}/assets/tn-guidance-orientation-en-master.mp4`, {
      headers: { Range: "bytes=999999999-9999999999" },
    });
    assert.equal(enInvalidRangeRes.status, 416);

    const enVttEn = await fetch(`${base}/assets/subtitles-en-video-en.vtt`);
    assert.equal(enVttEn.status, 200);
    assert.match(await enVttEn.text(), /^WEBVTT/);

    const enVttTa = await fetch(`${base}/assets/subtitles-en-video-ta.vtt`);
    assert.equal(enVttTa.status, 200);
    assert.match(await enVttTa.text(), /^WEBVTT/);

    const enTrEn = await fetch(`${base}/assets/transcript-en-video-en.txt`);
    assert.equal(enTrEn.status, 200);
    assert.match(await enTrEn.text(), /Finished Class 12 and wondering what comes next\?/);

    const enTrTa = await fetch(`${base}/assets/transcript-en-video-ta.txt`);
    assert.equal(enTrTa.status, 200);
    assert.match(await enTrTa.text(), /பன்னிரண்டாம் வகுப்பு முடித்துவிட்டு/);
  } finally {
    server.kill();
  }
});
