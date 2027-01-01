# Render Deployment — System B Owner-Only Pilot

- **Existing Render Service URL:** `https://tn-guidance-pilot.onrender.com/`
- **GitHub Repository / Branch:** `Ganesan797/tn-engineering-guidance` (`main`)
- **Last Verified Rollback Commit (System A / Release C):** `1084d5dc98881154f3ec852e372b4dadc44aea1a`
- **Previous System A Experimental Reference:** `0a2f2fb4b613509cf74e0d4c71d58f64b5770d2f`
- **Hosting Tier:** Existing Render service only (no new preview services or plan upgrades).

## 1. Build & Start Commands

- **Build command:** `npm ci`
- **Start command:** `npm start` (executes `node --disable-warning=ExperimentalWarning --experimental-strip-types scripts/mvp-server.mjs`)
- **Node version:** `>=22.6.0` (configured in `package.json` `engines`).

## 2. Environment Variable Names (No Secret Values!)

| Variable | Owner-Pilot Value | Purpose |
| :--- | :--- | :--- |
| `MENTOR_ENGINE` | `system_b` | Activates integrated System B runtime (`system_a` rolls back immediately; invalid fails closed `503`). |
| `M9_OWNER_ENABLED` | `1` | Enables owner-only AI Guidance route. |
| `M9_PUBLIC_PREVIEW_ENABLED` | `0` | Keeps public student & NGO AI access **disabled**. |
| `MENTOR_QA_ENABLED` | `1` | Enables authenticated Mentor QA endpoints. |
| `MENTOR_OWNER_QA_SECRET` | *(secret set in Render dashboard)* | Owner sign-in secret for `/internal/m9-auth` (never commit or paste in chat). |
| `MENTOR_STAGING_AUTHORIZED` | `1` | Authorizes live external provider calls on this owner-only service. |
| `MENTOR_QA_PROVIDER` | `gemini` | Selects live Gemini provider (no silent mock fallback). |
| `MENTOR_STAGING_MODEL` | `gemini-3.5-flash-lite` | Configured Gemini model. |
| `GEMINI_API_KEY` | *(secret set in Render dashboard)* | Server-side Gemini API credential. |
| `NODE_ENV` | `production` | Enables `Secure` cookie flag on HTTPS. |

## 3. Authentication & Access Controls

- Public pages (`/`, `/colleges`, `/m5-guidance` without `tab=ai`) remain read-only student exploration without AI access.
- `/m5-guidance?tab=ai` returns `HTTP 403` without owner cookie.
- `POST /api/mentor/explain` returns `HTTP 401` without owner authentication.
- Query-string tokens (`?qa_token=...`) are explicitly rejected (`HTTP 403`).
- Owner signs in at `/internal/m9-auth` using `MENTOR_OWNER_QA_SECRET`, receiving an `HttpOnly; SameSite=Strict; Secure` cookie (`m9_owner_auth`, 30-minute TTL).

## 4. Verification Procedure

1. **Version & Engine Check:**
   `GET https://tn-guidance-pilot.onrender.com/api/version`
   Confirm `commit` matches deployed `main` SHA and `mentorEngine` equals `"system_b"`.
2. **Access Control Check:**
   - `GET /m5-guidance?tab=ai` (no cookie) → expect `403`.
   - `POST /api/mentor/explain` (no cookie) → expect `401`.
3. **Owner Sign-In & Live Gemini Check:**
   - Visit `https://tn-guidance-pilot.onrender.com/internal/m9-auth`, sign in with owner secret.
   - Ask a simple Tamil or English question on `/m5-guidance?tab=ai`.
   - Confirm badge shows live AI (`AI-assisted grounded explanation`), NOT fallback or mock.
   - Confirm a follow-up question retains session context and `Reset Topic` clears it cleanly.
4. **Regional / Provider Check:**
   - If Gemini returns a region/network/quota error from Render Singapore, do NOT circumvent restrictions or substitute mock output. Switch `MENTOR_ENGINE=system_a` (or roll back to `1084d5dc98881154f3ec852e372b4dadc44aea1a`) and record the exact provider error code.

## 5. Rollback Procedure

- **Fast Engine Rollback (zero rebuild delay beyond restart):**
  In Render Dashboard → Environment → set `MENTOR_ENGINE=system_a` (or remove `MENTOR_ENGINE`, since empty defaults safely to `system_a`) → Save & Restart.
- **Full Commit Rollback:**
  In Render Dashboard → Events / Deploys → redeploy commit `1084d5dc98881154f3ec852e372b4dadc44aea1a`, or revert the release commit on `main`.

## 6. Troubleshooting

| Symptom | Likely Cause | Action |
| :--- | :--- | :--- |
| `mentorEngine: "invalid"` / `503 BLOCKED` | Typo in `MENTOR_ENGINE` | Set exactly `system_b` or `system_a`. |
| `503 PROVIDER_UNAVAILABLE` | Missing `GEMINI_API_KEY`, `MENTOR_STAGING_AUTHORIZED!=1`, or `MENTOR_QA_PROVIDER!=gemini` | Verify dashboard env vars (never log values). |
| `HTTP 429` from Render edge | Free-tier / burst rate limit on automated probing | Wait briefly and test interactively in mobile browser. |
| Regional Gemini failure from Render | Provider geo-availability restriction | Restore `MENTOR_ENGINE=system_a` and evaluate supported hosting regions separately. |
| Owner login `403` | Secret mismatch or expired 30-min cookie | Re-enter `MENTOR_OWNER_QA_SECRET` at `/internal/m9-auth`. |
