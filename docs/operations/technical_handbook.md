# Project technical handbook V1

**Baseline:** `origin/main` at `46be59ee99b800ae03e96b85db22c4ce8bfc3190`

**Last reviewed:** 2026-12-20

**Scope:** operational inventory of the repository, not a deployment approval. For current decisions use [Project Status](../../PROJECT_STATUS.md) and the [execution plan](../planning/current_execution_plan.md). The frozen [mission](../product/product_mission.md), [student journey](../product/student_journey_v1.md) and [architecture records](../architecture/) retain their own authority.

**Evidence labels:** `VERIFIED_FROM_CODE` means inspected at the baseline SHA; `VERIFIED_FROM_LIVE_EVIDENCE` means a dated observation recorded in the repository, not a fresh provider check; `OWNER_CONFIRMED` means an explicit owner decision; `PENDING_VERIFICATION` means current external configuration or outcome was not established here; `FUTURE_PLANNED` is not implemented or authorized.

## 1. System and data flow

`VERIFIED_FROM_CODE` — A single Node HTTP server, [mvp-server.mjs](../../scripts/mvp-server.mjs), serves the Tamil/English site and handles form and API requests. The [site shell](../../src/ui/site-shell.ts), [student entry](../../src/ui/student-entry.ts) and [M5 guidance view](../../src/ui/m5-guidance-view.ts) render student routes. Deterministic eligibility and cutoff rules in [rules.ts](../../src/domain/rules.ts) remain the admission authority; [pilot-runtime.ts](../../src/application/pilot-runtime.ts) connects them to governed data. [M4 directory loading](../../src/m4/approved-directory-preview.mjs), [historical repository](../../src/m5/historical-data.ts), [comparison engine](../../src/m5/comparison-engine.ts) and [shortlist](../../src/m5/shortlist.ts) provide discovery, evidence comparison and manual ordering. Missing or held evidence must remain unknown.

`VERIFIED_FROM_CODE` — Mentor `POST /api/mentor/explain` enters [index.ts](../../src/mentor/index.ts). Its [request resolver](../../src/mentor/m9-request-resolver.ts), [router](../../src/mentor/router.ts), [answer policy](../../src/mentor/m9-answer-policy.ts), [canonical FAQ](../../src/mentor/faq-registry.ts), [retriever](../../src/mentor/knowledge-retriever.ts), [output validator](../../src/mentor/output-validator.ts) and [action validator](../../src/mentor/action-validator.ts) select governed/reviewed answers, permitted Gemini explanation, clarification or fallback. The retriever uses governed local material; [Track A RAG](../../experiments/track-a-rag/) is a separate experiment, not a vector service in this runtime. [Session store](../../src/mentor/session-store.ts) retains bounded conversation context. Sensitive admission inputs remain request-scoped and use POST handoffs, not persisted Mentor state.

`VERIFIED_FROM_CODE` — Optional voice input goes from browser audio to `POST /api/mentor/transcribe`, through [voice-transcribe.ts](../../src/mentor/voice-transcribe.ts) and Azure Speech; the transcript can then enter the normal Mentor request. Hosted voice quota checks use Upstash REST when configured. The Gemini path sends only permitted, minimized context through [gemini-staging-provider.ts](../../src/mentor/gemini-staging-provider.ts). These external calls are feature-gated; the deterministic site remains usable without them. Server telemetry records route/status/latency categories, not raw questions or audio ([server logging](../../scripts/mvp-server.mjs)).

## 2. Stack and repository map

`VERIFIED_FROM_CODE` — Node.js `>=22.6.0`, native ESM HTTP and fetch, TypeScript stripped at runtime, no application framework, TypeScript `7.0.2` as the only declared development dependency ([package.json](../../package.json)). Browser checks are part of repository tests, with environment-specific browser availability.

```text
src/          domain rules; application/API; M2 journey; M4 directory;
              M5 comparison/shortlist; Mentor; server-rendered UI
scripts/      HTTP entry point and bounded verification/capture scripts
data/         governed CSV/JSON inputs, reference rules, media assets
docs/         frozen product/architecture, active planning, content,
              historical research, and this operations handbook
tests/        domain, ingestion, UI, Mentor, scenario and smoke checks
experiments/  isolated research, including Track A RAG and M5 candidates
review-evidence/  dated review/browser artifacts
package.json, package-lock.json, tsconfig.json, .gitignore,
PROJECT_STATUS.md, README.md, PLAN_V1.md  project controls/config
```

Key year-dependent inputs include [admission year constant](../../src/domain/constants.ts), [eligibility rules](../../data/eligibility_rules.csv), [2026 reference](../../data/reference/tnea_2026_eligibility.csv), [college/programme inputs](../../data/colleges.csv), [source register](../../data/sources.csv), [governed M4 loader](../../src/m4/approved-directory-preview.mjs) and [M5 historical manifest loader](../../src/m5/historical-data.ts). Annual updates require a new official-source review, identity/route/round reconciliation, held-record decisions, bilingual copy review and regression checks; changing the year constant alone is insufficient.

## 3. Infrastructure inventory

| Service | Purpose and observed integration | Plan, limit, cost and operational status |
| --- | --- | --- |
| GitHub | `VERIFIED_FROM_CODE` — Git remote and review history; this baseline has no `.github/workflows` directory. | `PENDING_VERIFICATION` — hosted branch protection, CI, backup and recovery settings. Git commits/tags are the source rollback units. |
| Render | `VERIFIED_FROM_CODE` — `npm start` serves on `PORT` and `HOST`; production defaults to `0.0.0.0`. `GET /api/version` returns package version, resolved commit and environment; **no `/health` endpoint is defined**. | `VERIFIED_FROM_LIVE_EVIDENCE` — [Project Status](../../PROJECT_STATUS.md) records a restricted pilot at `https://tn-guidance-pilot.onrender.com/`; this review did not poll it. `PENDING_VERIFICATION` — live plan, region, current SHA, access flags, logs and billing. Older status paragraphs are dated snapshots. |
| Gemini | `VERIFIED_FROM_CODE` — optional Mentor provider; default model `gemini-3.5-flash-lite`, override by environment, 25 s timeout and process-local 200 requests/day default ([provider](../../src/mentor/gemini-staging-provider.ts), [policy](../../src/mentor/policy.ts)). Validator rejection and provider failure use bounded fallback. | `VERIFIED_FROM_LIVE_EVIDENCE` — dated M10 owner-only calls and tokens in [Project Status](../../PROJECT_STATUS.md). `PENDING_VERIFICATION` — current model availability, provider tier, quota, invoice and minors/privacy compliance. [2026-11-29 cost study](../planning/m8_provider_cost_and_capacity_v1.md) is a dated estimate, not a current price or bill. Other LLM work is experimental, not an active provider. |
| Azure Speech | `VERIFIED_FROM_CODE` — Fast Transcription, API `2025-10-15`, `ta-IN`/`en-IN`; region is configured and `centralindia` is a code fallback. Audio and raw transcript are not logged by the proxy. | `VERIFIED_FROM_CODE` — feature off by default; WAV body <=680 KB, 0.4–20.5 s, 15/min global, 8/session, 4 s cooldown, 4 h/month budget, 8 s upstream timeout. `PENDING_VERIFICATION` — live region, F0/paid plan, actual usage/cost and privacy terms. Code's 5 h F0 comment is a budgeting assumption, not verified account entitlement. |
| Upstash Redis | `VERIFIED_FROM_CODE` — optional REST-backed atomic monthly voice quota; 62-day key TTL, 3 s store timeout. Hosted/production voice fails closed without durable quota. Local development can use file-backed quota. | `PENDING_VERIFICATION` — whether provisioned in Render, region, plan, persistence and billing. No application conversation database is introduced by this quota store. |

## 4. Environment variables (names only)

`VERIFIED_FROM_CODE` — Names used by the server/provider paths; values and secrets are intentionally omitted.

| Area | Names |
| --- | --- |
| HTTP / version | `HOST`, `PORT`, `NODE_ENV`, `RENDER`, `RENDER_GIT_COMMIT`, `GIT_COMMIT`, `COMMIT_SHA`, `SOURCE_VERSION` |
| Mentor / access | `MENTOR_QA_ENABLED`, `MENTOR_QA_PROVIDER`, `MENTOR_STAGING_AUTHORIZED`, `M9_OWNER_ENABLED`, `M9_PUBLIC_PREVIEW_ENABLED`, `MENTOR_OWNER_QA_SECRET` |
| Gemini | `GEMINI_API_KEY`, `MENTOR_STAGING_MODEL`, `MENTOR_GEMINI_MODEL`, `MENTOR_GEMINI_DAILY_LIMIT` |
| Voice / quota | `MENTOR_VOICE_ENABLED`, `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`, `MENTOR_VOICE_REQUIRE_DURABLE_QUOTA`, `MENTOR_VOICE_QUOTA_FILE`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` |

`VERIFIED_FROM_CODE` — [server access logic](../../scripts/mvp-server.mjs) has a critical distinction: `/internal/m9-auth` rejects query tokens, but `M9_PUBLIC_PREVIEW_ENABLED=1` opens the M9 preview; when the flag is unset on Render, code also opens it if `M9_OWNER_ENABLED=1` and `MENTOR_QA_ENABLED=1`. The older Mentor QA path still accepts a query token when its secret is configured. `PENDING_VERIFICATION` — live Render flag values and the actual exposure boundary; the status document's “owner-only” description cannot establish that configuration by itself. Public/real-student AI authorization remains separate.

## 5. Run, verify, monitor and recover

`VERIFIED_FROM_CODE` — From repository root with supported Node and installed dependencies:

```text
npm ci
npm run typecheck
npm test
npm start
```

The full test command is specified in [package.json](../../package.json); it includes smoke tests that expect a normal Git checkout. For a local check, open `/` and `GET /api/version`. `GET /api/version` is a version check, **not a health or dependency check**. `PENDING_VERIFICATION` — a live external health monitor, alert routing, automated deployment pipeline and rollback runbook were not evidenced at this SHA.

`VERIFIED_FROM_CODE` — The server resolves the deployed SHA from `RENDER_GIT_COMMIT` first, then `GIT_COMMIT`/`COMMIT_SHA`/`SOURCE_VERSION`, then local Git metadata. Before an authorized release, compare that response with the approved Git SHA and run the release gates. For rollback, select the last approved Git commit and redeploy through the authorized Render workflow, then recheck `/api/version` and student routes; exact dashboard controls and database restore steps are `PENDING_VERIFICATION`. Preserve the current deployment until the owner authorizes a change.

`VERIFIED_FROM_CODE` — Mentor logs include route, response/provider status, validation category and latency, without raw student text ([server](../../scripts/mvp-server.mjs)); Gemini response metadata exposes input/output token counts ([provider](../../src/mentor/gemini-staging-provider.ts)). Gemini's daily limiter is in process memory, so it resets on restart and is not an account-wide billing cap. Voice has a separate durable monthly quota when Upstash is configured; hosted failure to reach the quota store blocks transcription. Monitor provider dashboards for actual consumption, errors and bills; repository records alone do not establish current account totals. Do not place raw transcripts, applicant data or secrets into logs, tickets or OneDrive scratch.

## 6. Security, risks and maintenance ownership

`VERIFIED_FROM_CODE` — The server bounds Mentor JSON, voice audio and owner sign-in bodies; owner sign-in uses an HttpOnly cookie and no query token. [Historical data](../../src/m5/historical-data.ts) validates approved dataset hashes; [comparison](../../src/m5/comparison-engine.ts) and Mentor validators must continue to fail closed on unsupported evidence. Keep student marks/community out of GET URLs, persistent Mentor state and provider payloads. Rotate `MENTOR_OWNER_QA_SECRET`, `GEMINI_API_KEY`, `AZURE_SPEECH_KEY` and `UPSTASH_REDIS_REST_TOKEN` through service secret settings and revoke old values; rotation schedule and proof are `PENDING_VERIFICATION`.

`OWNER_CONFIRMED` — [Project Status](../../PROJECT_STATUS.md) keeps publication and real-student Gemini use unauthorized, OneDrive privacy exposure open, and SF-06 integrated validation pending. `FUTURE_PLANNED` — formal monitoring, backup/restore drill, annual TNEA update runbook and public-scale media hosting need separate decisions. The owner maintains source/authorization decisions; the implementation maintainer updates governed data and tests; the deployment operator verifies live flags, quotas, bills, version and rollback. A named operator, service account inventory and current provider agreements are `PENDING_VERIFICATION`.

The most immediate operational risks are the unverified Render preview/access settings, process-local Gemini quota, current provider/minors terms, unpublished live plan and cost details, no repository CI workflow, and lack of an evidenced automated health/rollback process. Resolve these through current account/configuration evidence before changing access or hosting; the handbook itself does not approve such changes.
