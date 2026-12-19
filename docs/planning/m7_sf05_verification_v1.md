# M7 Wave 2 — SF-05 Verification & Closure Record V1

**Status:** `OWNER_ACCEPTED` (`ACCEPT_WITH_DOCUMENTED_LIMITATIONS`, 2026-12-19; SF-05 implementation **frozen** at accepted candidate `1de566e1e458060bd20452fc2eca58d8ab7b8da1` on `feat/m7-sf05-orientation-video`; main integration conditionally authorized pending full integration verification).
**Accepted Implementation SHA:** `1de566e1e458060bd20452fc2eca58d8ab7b8da1` (branch `feat/m7-sf05-orientation-video`, branched from accepted `SF-04` handover `9049c3cfc36f4c7e3e632f10ced2ee404e7973c4`).
**Execution Owner:** `Antigravity` (with owner review & approval of `Sulafat` narration, animation clips, simplified homepage card design, and final `OWNER_ACCEPTED` decision).
**Website Recording Baseline:** `9049c3cfc36f4c7e3e632f10ced2ee404e7973c4` (`SF-01..SF-04` preserved unchanged).
**Boundaries:** No deployment, no public publication (`PUBLICATION = NOT_AUTHORIZED`), no automatic student validation acceptance, and **SF-06 remains `PLANNED / NOT_AUTHORIZED`** without separate authorization.

---

## 1. Delivered Scope & Frozen Design

- **Orientation Video (`data/assets/tn-guidance-orientation-master.mp4`):**
  - Clean master MP4, **`94.47 s`** (`2,834` frames), **`1920×1080` (`16:9`)**, **`30/1 FPS`**, H.264 High@L4.1 `yuv420p`, AAC `48 kHz` stereo `180 kbps`, `faststart`, **`23,717,635` B (`22.62 MiB`)**.
  - **Approved Tamil narration (`N01`–`N10`, `87.86 s`):** Generated with Gemini `gemini-3.8-flash-tts` / voice `Sulafat` on Google AI Studio Free Tier (`$0.00` actual cost); two-pass EBU R128 loudness normalized (`max_volume: -4.0 dB`, `mean_volume: -19.0 dB`, `0` clipping).
  - **Original animation audio completely removed:** All Gemini animations (`A00`, `A02`) stripped with `-an`; `silencedetect (-55 dB)` confirmed pure digital silence between every narration segment; zero background music.
  - **Continuity correction applied:** `A01` (`170137.mp4`) was MD5-identical (`DCAECED2C9FFFA16BD188EED2DE0BE0B`) to Clip B of `A02` (`B_C.mp4`) and was excluded from the edit so the outdoor water-pump/engineering scene never repeats.
    - `S01` (`A00`) → `S02` (`A00` tail → authentic desktop + `390px` mobile homepage showcase) → `S03` (`A02` Clip B `0.00–9.88s`) → `S04` (`V01` live homepage scroll `1.53–6.43s`) → `S05` (`V02` ECE branch exploration) → `S06` (`V03` cutoff `90/85/80 → 172.5/200` + cautions) → `S07` (`V04` `Coimbatore` + `Government` → `GCT 2005` + explicit note distinguishing branch filtering) → `S08` (`V05` counselling) → `S09` (`V06` offline reviewed/deterministic Mentor + persistent bilingual disclosure `விளக்கத்திற்கான மாதிரி உரையாடல் / Illustrative offline demonstration — not live AI output.`) → `S10` (`A02` Clip C `10.38–20.03s` → warm cream closing title).
  - **Separate Tamil review copy & manifests:** Preserved outside Git in the local SF-05 workspace (`tn-guidance-orientation-tamil-review.mp4`, `subtitles-ta/en.srt`, `final-timeline.json`, `production-manifest.json`, `verification-report.md`).
- **Simplified Homepage Integration (`src/ui/student-entry.ts`, frozen per owner design review):**
  - **Desktop (`≥ 900px`):** Responsive two-column grid directly below the hero heading (`minmax(0, 1.06fr) minmax(0, 0.94fr)`): left column holds the `16:9` orientation video card with optimized poster (`data/assets/orientation-poster.jpg`, `81,957` B, `1280×720` from `A00` `t=5.2s`), crisp teal play button, and concise single-line title (`அறிமுகக் காணொளி` / `Quick orientation video`); right column holds existing Step 1 and Step 2 entry cards stacked cleanly.
  - **Mobile / Tablet (`< 900px`):** Single-column layout: hero → `16:9` video card → Step 1 & Step 2 immediately below. Duration pill and homepage transcript drawer were **removed** per owner design review and remain absent.
  - **Playback & Bandwidth:** `preload="none"`, `playsinline`, zero autoplay, native controls & fullscreen restored on Play (and kept intact when JS is disabled), selectable Tamil & English WebVTT subtitles (`default` matches active UI language), **`mp4RequestsOnLoad: 0`** at all tested viewports.
- **Accessible Bilingual Text Alternative (without restoring the homepage drawer):**
  - Served directly as allowlisted static UTF-8 text assets: `/assets/transcript-ta.txt` (`4,473` B) and `/assets/transcript-en.txt` (`1,667` B), alongside selectable WebVTT captions `/assets/subtitles-ta.vtt` (`4,495` B) and `/assets/subtitles-en.vtt` (`1,840` B), keeping the frozen homepage card clean.
- **Server Byte-Range Streaming (`scripts/mvp-server.mjs`):**
  - Allowlisted static routes for poster, VTT subtitles, and bilingual transcripts.
  - Streaming HTTP `Accept-Ranges: bytes` / `206 Partial Content` (and `416` on invalid ranges) via `createReadStream` for `/assets/tn-guidance-orientation-master.mp4` (`GET`/`HEAD`).

---

## 2. Verification Summary

- **Strict TypeScript Check (`npm.cmd run typecheck`):** **`PASS`** (`0` errors).
- **Full Serial Offline Regression Suite (`node --test --test-concurrency=1` across all 58 suites in `package.json`, covering `SF-01` through `SF-05`):** **`540 / 540 PASS`** (`0` failed, `0` cancelled, `0` skipped, `240,380 ms`).
  - Includes new [tests/ui/m7-sf05-orientation-video.test.ts](../../tests/ui/m7-sf05-orientation-video.test.ts) (`2/2 PASS`): verifies simplified homepage card (`preload="none"`, `playsinline`, `controls`, no `autoplay`, no transcript drawer, no duration pill, `ta`/`en` tracks) and live HTTP `206`/`416`/poster/VTT/transcript endpoints.
- **Responsive Headless Chrome Checks (`360px`, `390px`, `768px`, `1440px` TA + `1440px` EN):**
  - `overflowX: false` at all 4 viewports.
  - `mp4RequestsOnLoad: 0` at all 4 viewports (only `80 KB` poster loaded on homepage entry).
  - Page height delta vs pre-SF-05 baseline: `360px`: `1836 -> 2047` (`+211px`), `390px`: `1726 -> 1954` (`+228px`), `768px`: `1387 -> 1938` (`+551px`), `1440px`: `1181 -> 1305` (`+124px`).
  - Desktop `1440px` shows Hero + Video + Step 1 + Step 2 + AI Guidance above the fold; mobile `390px` shows Hero + Video + Step 1 & CTA above the fold.
- **Video & Audio Integrity (`FFprobe` / `FFmpeg`):**
  - Full-stream decode: `0` errors on master & review MP4s; `0` black segments.
  - All 10 `N01`–`N10` narration WAVs verified by listening before assembly; assembled track verified via `-55 dB` silence-boundary detection and `volumedetect`.
- **Factual & Privacy Verification:**
  - `172.5 / 200` cutoff exact; `GCT (2005)` & `www.gct.ac.in` from governed 2026 TNEA record; explicit `Coimbatore`+`Government` vs branch-filtering caption in `S07`; honest offline-demo disclosure throughout `S09` (non-AI badges preserved); zero credentials, login forms, localhost URLs, or real student data.

---

## 3. Media Storage, Provenance & Distribution-Rights Limitations

- **Media Storage & Deployment Compatibility:**
  - `data/assets/` total: **`24,499,874` B (`23.36 MiB`)**, including `tn-guidance-orientation-master.mp4` (`22.62 MiB`, well under GitHub's `100 MB` file limit). Existing `.git` directory was `21.54 MiB` before commit (~`44 MiB` total).
  - Self-contained local & Render pilot serving via `createReadStream` HTTP `206` Range streaming requires zero external hosting services during the pilot. External CDN/object storage should be evaluated prior to high-traffic public launch to reduce Git/origin bandwidth.
- **Media Provenance:**
  - Animations (`A00`, `A02`): Owner-supplied Gemini-generated video; standard bottom-right Gemini sparkle watermark **preserved untouched**.
  - Narration (`N01`–`N10`): Gemini API `gemini-3.8-flash-tts` (`Sulafat`) via Google AI Studio Free Tier (`$0.00`).
  - Website footage/screenshots (`V01`–`V06`): Original captures of the TN Engineering Guidance pilot (`9049c3cfc36f4c7e3e632f10ced2ee404e7973c4`) using synthetic inputs.
  - Typography: Google Fonts (`Noto Sans Tamil`, `Mukta Malar`, `Plus Jakarta Sans`, SIL OFL).
  - Background music / SFX: None.
- **Documented Limitations (Retained):**
  1. **Gemini media distribution rights:** Verify applicable Gemini / Google AI Studio Free Tier terms for public/external educational distribution before any public publication (`PUBLICATION = NOT_AUTHORIZED`).
  2. **Physical-device playback testing:** End-to-end human playback on physical Android/iOS phones (including mobile Safari inline video, fullscreen, and WebVTT subtitle toggling on `360–390px` screens) has **not** yet been performed — retained for owner review / **SF-06**.
  3. **Offline Mentor demo disclosure:** `S09` shows authorized `MOCK_ONLY` / reviewed deterministic responses, not live Gemini output (disclosed on screen and in transcripts).
  4. **Pre-existing tablet header wrap:** At `768px`, the shared navigation header from `site-shell.ts` wraps links vertically (pre-existing, out of scope for SF-05).
  5. **Large binary in Git:** `22.62 MiB` master MP4 is stored in `data/assets/` for pilot self-containment; revisit external object storage/CDN before public scale.
  6. **Carried-forward SF-06 gates:** SF-02 live URL check/student revalidation, SF-03/SF-04 manual owner walkthroughs, SF-04 live Gemini latency/`22s` timeout check, SF-05 physical-device video/VTT playback & media rights review, and Wave 2 student revalidation remain under **SF-06**.

## 4. Owner Acceptance Record (2026-12-19)

- **Owner Decision:** `OWNER_ACCEPTED` (`ACCEPT_WITH_DOCUMENTED_LIMITATIONS`)
- **Accepted Implementation SHA:** `1de566e1e458060bd20452fc2eca58d8ab7b8da1` (frozen; no further refinements)
- **Engineering Acceptance Basis:** `FULL_REGRESSION = 540/540 PASS`, `TYPECHECK = PASS`, responsive homepage verification (`360/390/768/1440px`, `0` overflow, `0` MP4 requests on load), optional playback & accessibility (`preload="none"`, `ta`/`en` WebVTT, allowlisted `/assets/transcript-ta|en.txt` without drawer clutter), and `MEDIA_STORAGE = PASS_FOR_PILOT`.
- **Main Integration:** Conditionally authorized via clean fast-forward from `1272fd0ed3af0182a6d7c168ac75dfb7c508a7b7` after full integration verification passes.
- **Explicit Restrictions:** No deployment, no public publication, no automatic student validation acceptance, and **SF-06 remains `PLANNED / NOT_AUTHORIZED`**.
