# Project technical handbook V1

**Baseline:** `origin/main` at `46be59ee99b800ae03e96b85db22c4ce8bfc3190`

**Last reviewed:** 2026-12-21 (DOC-04 operational extension; code baseline unchanged)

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
| Render | `VERIFIED_FROM_CODE` — `npm start` serves on `PORT` and `HOST`; production defaults to `0.0.0.0`. `GET /api/version` returns package version, resolved commit and environment; **no `/health` endpoint is defined**. | `OWNER_CONFIRMED` — the [M7 pilot decision](../planning/m7_student_validation_contract_v1.md) specified Render Free, Singapore, and a USD 0 pilot cost ceiling. `VERIFIED_FROM_LIVE_EVIDENCE` — [Project Status](../../PROJECT_STATUS.md) records `https://tn-guidance-pilot.onrender.com/`; this review did not poll it. `PENDING_VERIFICATION` — current live plan, region, SHA, access flags and billing. |
| Gemini | `VERIFIED_FROM_CODE` — optional Mentor provider; default model `gemini-3.5-flash-lite`, override by environment, 25 s timeout and process-local 200 requests/day default ([provider](../../src/mentor/gemini-staging-provider.ts), [policy](../../src/mentor/policy.ts)). Validator rejection and provider failure use bounded fallback. | `VERIFIED_FROM_LIVE_EVIDENCE` — dated M10 owner-only calls and tokens in [Project Status](../../PROJECT_STATUS.md). `PENDING_VERIFICATION` — current model availability, provider tier, quota, invoice and minors/privacy compliance. [2026-11-29 cost study](../planning/m8_provider_cost_and_capacity_v1.md) is a dated estimate, not a current price or bill. Other LLM work is experimental, not an active provider. |
| Azure Speech | `VERIFIED_FROM_CODE` — Fast Transcription, API `2025-10-15`, `ta-IN`/`en-IN`; region is configured and `centralindia` is a code fallback. Audio and raw transcript are not logged by the proxy. | `VERIFIED_FROM_CODE` — feature off by default; WAV body <=680 KB, 0.4–20.5 s, 15/min global, 8/session, 4 s cooldown, 4 h/month budget, 8 s upstream timeout. `PENDING_VERIFICATION` — live region, F0/paid plan, actual usage/cost and privacy terms. Code's 5 h F0 comment is a budgeting assumption, not verified account entitlement. |
| Upstash Redis | `VERIFIED_FROM_CODE` — optional REST-backed atomic monthly voice quota; 62-day key TTL, 3 s store timeout. Hosted/production voice fails closed without durable quota. Local development can use file-backed quota. | `PENDING_VERIFICATION` — whether provisioned in Render, region, plan, persistence and billing. No application conversation database is introduced by this quota store. |

### Service dashboards and recovery

Dashboard links below are provider entry points, **not evidence of access to the project owner's account**. Review only the intended project/resource; record the date, plan, region, usage and invoice without copying keys or student content into the repository.

| Service and dashboard | Configuration, monitoring, expected cost | Failure and first recovery step |
| --- | --- | --- |
| [GitHub repository](https://github.com/Ganesan797/tn-engineering-guidance) / [billing](https://github.com/settings/billing) | `PENDING_VERIFICATION` — account plan, repository visibility, collaborators, branch rules and any metered products. This app has no GitHub runtime secret. Inspect repository Settings, security and [billing usage](https://docs.github.com/en/billing/how-tos/products/estimate-spending). Expected recurring charge **unknown**; no repository Actions workflow was found at baseline. | If push/review fails, check permissions, branch rules and GitHub status; keep local commits and do not bypass review. |
| [Render dashboard](https://dashboard.render.com/) | `OWNER_CONFIRMED` historical pilot: Free/Singapore/USD 0 ceiling; **current** plan, region and invoice `PENDING_VERIFICATION`. Review service Settings/Environment (`HOST`, `PORT`, `NODE_ENV`, `RENDER`, `M9_OWNER_ENABLED`, `M9_PUBLIC_PREVIEW_ENABLED`, Mentor/voice flags), Deploys, Logs, [Metrics](https://render.com/docs/service-metrics) and workspace Billing for compute/free-instance hours, outbound bandwidth and build minutes. | If unavailable, compare deployment state/logs, `/api/version`, resource usage and recent configuration. Redeploy or roll back only through an approved release action. |
| [Google AI Studio](https://aistudio.google.com/) | `VERIFIED_FROM_CODE` — `GEMINI_API_KEY`, provider/model flags; `gemini-3.5-flash-lite` default, 15 requests/min and 200/day **per process**, 25 s timeout. Current account tier, model quota, bill and expected recurring cost `PENDING_VERIFICATION`. In AI Studio check project **Dashboard → Usage, Rate limit and Billing** for requests, tokens, errors, RPM/TPM/RPD, charges and any configured project spend cap ([Google dashboard guide](https://aistudio.google.com/docs/get-started), [cost controls](https://blog.google/innovation-and-ai/technology/developers-tools/more-control-over-gemini-api-costs/)). | For 429/error, inspect the model's active project limits and server fallback status; avoid repeated calls. Keep deterministic guidance available. Do not assume the in-process limiter controls the provider bill. |
| [Azure portal](https://portal.azure.com/) | `VERIFIED_FROM_CODE` — `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`, `MENTOR_VOICE_ENABLED`; 4 h/month app reservation, 15/min, 8/session, 4 s cooldown and 8 s timeout. Actual Speech resource region, F0/paid tier, allowance, charges and recurring cost `PENDING_VERIFICATION`. In the Speech resource open **Monitoring → Metrics** and inspect `AudioSecondsFastTranscribed` (or the applicable transcription metric), errors and throttling; use **Cost Management → Cost analysis** for charges ([metric definitions](https://learn.microsoft.com/azure/azure-monitor/reference/supported-metrics/microsoft-cognitiveservices-accounts-metrics)). | For voice failures, inspect `voice_status`, HTTP status and latency in Render logs, then resource health, metrics, quota and key/region configuration. Text input remains available. |
| [Upstash console](https://console.upstash.com/) | `VERIFIED_FROM_CODE` — `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` support atomic voice quota; hosted voice fails closed if durable quota is unavailable. Current database, region, plan, command/storage limits and recurring cost `PENDING_VERIFICATION`. Open database **Usage/Metrics** for requests, data size, latency and current-month cost; review billing and budget if applicable ([metrics](https://upstash.com/docs/redis/howto/metrics-and-charts), [billing](https://upstash.com/docs/redis/overall/billing)). | If REST/quota store fails, voice returns `VOICE_QUOTA_UNAVAILABLE`; check database status, REST configuration and limits. Do not switch hosted voice to an in-memory/file quota as a workaround. |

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

**How to account for usage.** Render Metrics/Billing show hosting use, not Gemini or Speech charges. Google AI Studio shows API requests/tokens and billing; compare its totals with sanitized `provider_status`, `latency_ms` and token metadata where recorded. Azure Speech Metrics show transcribed seconds; divide by 3,600 for audio hours and compare with Azure Cost analysis. Upstash Usage shows Redis commands/storage/cost. For the app's **voice reservation**, inspect only the current-month `tn-guidance:voice:quota:v1:YYYY-MM` counter in the authorized Upstash console: it stores milliseconds reserved before the Azure call; remaining app allowance is `14,400 − reserved_ms/1,000` seconds, floored at zero. It is **not** Azure's billable-audio meter, and failed upstream calls may still consume the app reservation ([quota code](../../src/mentor/voice-transcribe.ts)). No owner-facing remaining-quota dashboard is implemented.

**Limit versus money.** The Gemini 15/min and 200/day guards are per Node process; the voice 14,400 s/month guard is persistent only with a working hosted Upstash store. Provider RPM/TPM/RPD and account-tier limits are separate and `PENDING_VERIFICATION`. A configured Google project spend cap or Upstash database budget may bound their respective provider spend, but neither setting is evidenced for this account. Azure [budget alerts](https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/tutorial-acm-create-budgets) notify; they do **not** stop consumption. Render and GitHub billing alerts or estimates should not be treated as hard caps without checking account settings. `FUTURE_PLANNED` — persistent **LLM** usage management through Upstash; the implemented Upstash integration is for **voice only**. No change to provider tier or billing is authorized by this handbook.

### Reusable operating checks

| Frequency | Owner check | Record or escalation |
| --- | --- | --- |
| Weekly | Open the pilot homepage and `/api/version`; compare its SHA with the approved deployment. Check a normal deterministic route. Review Render Deploys/Logs/Metrics for availability, 5xx, latency, CPU/memory and bandwidth. | Record date, observed SHA, route results and abnormal status counts. A version response alone does not prove provider health. |
| Weekly | Review Gemini Usage/Rate limit, Azure Speech seconds/errors and Upstash requests/storage/voice counter. Confirm expected access flags and that text fallback works when AI or voice is off. | Compare with the previous check; investigate spikes, 429s or exhausted quota before further testing. Do not store student prompts or credentials. |
| Monthly | Reconcile Render, Google AI Studio, Azure, Upstash and GitHub invoices/usage with approved budgets; check any alerts and remaining quota. Review credential owners, restricted access, last rotation and incident reports. | Record actual charges by provider, billing period and unresolved exceptions; do not infer cost from application request counts. |
| Monthly | Verify the last approved Git SHA and rollback route, source/data backup location, reviewer access and recovery instructions. Check whether annual TNEA sources need review under the [annual update runbook](annual_update_runbook.md). | Mark backup and rollback readiness `VERIFIED` only after a permitted test or direct account evidence; keep unknowns pending. |

### First-level troubleshooting

| Symptom | Check in order | Safe immediate response |
| --- | --- | --- |
| Website unavailable | Render service events/deploy status, logs, compute/bandwidth, then homepage and `/api/version`; compare approved SHA. | Preserve evidence and use the approved rollback path if the new release is implicated. Do not change access or deploy unreviewed code. |
| Mentor not responding | Confirm deterministic pages work; inspect `MENTOR_QA_ENABLED`, access gate, `POST /api/mentor/explain` status, `provider_status`, validator result and latency. | Use governed/non-AI guidance and record whether failure is auth, provider, validation or timeout; do not send student data in a diagnostic prompt. |
| Voice unavailable | Inspect `POST /api/mentor/transcribe` error code: `VOICE_DISABLED`, `UNAUTHORIZED`, `VOICE_QUOTA_UNAVAILABLE`, `VOICE_QUOTA_REACHED`, rate limit or upstream error. Check Azure and Upstash dashboards. | Continue with text input. Restore only the intended feature flag, valid quota store or provider configuration through authorized operations. |
| Azure or Gemini HTTP 429 | Compare time of event with provider rate-limit dashboard, project/resource tier and app limiter; respect `Retry-After` when supplied. | Pause retries, allow cooldown or quota renewal, and use fallback. A 429 does not justify buying a higher plan automatically. |
| Upstash connection failure | Check database status/region, REST URL and token presence (never print values), request/latency metrics and Render network errors. | Hosted voice must remain fail-closed; text Mentor and deterministic browsing continue. |
| Wrong deployed version | Compare `/api/version` `commit` and `commitSource` with approved SHA and Render Deploys source commit; check environment SHA override names. | Hold release acceptance; redeploy the approved commit only through the authorized workflow. |
| Quota exhausted | Separate app Gemini per-process limit, provider Gemini limit, app voice reservation, Azure tier limit and Upstash plan/budget. | Record which limit fired, expected reset and fallback; do not delete quota keys or raise a spending limit without an owner decision. |

### Owner account-verification checklist

`PENDING_VERIFICATION` — The project owner must inspect the actual dashboards and record: (1) GitHub plan, repository visibility/collaborators, branch rules, Actions status, billing and recovery access; (2) Render service plan/region, linked branch, auto-deploy policy, live SHA, Environment variable **names and enabled/disabled states**, logs, usage, billing and rollback option; (3) Gemini project/key association, model, tier, RPM/TPM/RPD, usage, invoice, project spend cap and minors/provider terms; (4) Azure Speech resource region/tier, Fast Transcription usage, quotas, charges, alerts and data-handling terms; (5) Upstash database region/plan, current-month commands/storage/cost, voice quota key, budget and recovery access. Confirm which person receives alerts and can rotate each secret. Record conclusions without credential values.

**Access check:** inspect `M9_PUBLIC_PREVIEW_ENABLED`, `M9_OWNER_ENABLED`, `MENTOR_QA_ENABLED`, `MENTOR_QA_PROVIDER`, `MENTOR_STAGING_AUTHORIZED` and the owner-secret presence in Render. Test the intended restricted boundary from a signed-out browser under the appropriate authorization; do not infer it from `noindex, nofollow`, an invite-only URL or a status statement. The code can open M9 preview by default on Render when both M9 and Mentor flags are enabled (see [access logic](../../scripts/mvp-server.mjs)); the live setting is unverified. `noindex, nofollow` is a crawler instruction, **not authentication**.

## 6. Security, risks and maintenance ownership

`VERIFIED_FROM_CODE` — The server bounds Mentor JSON, voice audio and owner sign-in bodies. `/internal/m9-auth` uses an HttpOnly cookie and rejects query tokens; the older Mentor QA path still accepts a query token when its secret is configured. [Historical data](../../src/m5/historical-data.ts) validates approved dataset hashes; [comparison](../../src/m5/comparison-engine.ts) and Mentor validators must continue to fail closed on unsupported evidence. Keep student marks/community out of GET URLs, persistent Mentor state and provider payloads. Rotate `MENTOR_OWNER_QA_SECRET`, `GEMINI_API_KEY`, `AZURE_SPEECH_KEY` and `UPSTASH_REDIS_REST_TOKEN` through service secret settings and revoke old values; rotation schedule and proof are `PENDING_VERIFICATION`.

`OWNER_CONFIRMED` — [Project Status](../../PROJECT_STATUS.md) keeps publication and real-student Gemini use unauthorized, OneDrive privacy exposure open, and SF-06 integrated validation pending. `FUTURE_PLANNED` — automated monitoring, backup/restore drill and public-scale media hosting need separate decisions; the [annual TNEA runbook](annual_update_runbook.md) now documents the manual update process. The owner maintains source/authorization decisions; the implementation maintainer updates governed data and tests; the deployment operator verifies live flags, quotas, bills, version and rollback. A named operator, service account inventory and current provider agreements are `PENDING_VERIFICATION`.

The most immediate operational risks are the unverified Render preview/access settings, process-local Gemini quota, current provider/minors terms, unpublished live plan and cost details, no repository CI workflow, and lack of an evidenced automated health/rollback process. Resolve these through current account/configuration evidence before changing access or hosting; the handbook itself does not approve such changes.
