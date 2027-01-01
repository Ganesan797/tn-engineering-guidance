# System B — Owner Mobile Walkthrough (15–20 Minutes)

Use this checklist on your phone (320px–390px viewport) after signing in at:
`https://tn-guidance-pilot.onrender.com/internal/m9-auth`

> **Privacy reminder:** Use synthetic marks/categories only during testing (never real student PII).

## Setup (1 minute)

1. Confirm `GET /api/version` shows the intended release commit and `"mentorEngine": "system_b"`.
2. Open `/m5-guidance?tab=ai` **without** signing in → confirm `Access denied (403)`.
3. Sign in at `/internal/m9-auth` with your owner access key.

## Guided Conversations (~15 minutes)

### 1. Rural Tamil Beginner Awareness
- Ask (TA): *"வணக்கம், எங்க வீட்டில் நான் தான் முதல்ல engineering படிக்கப் போறேன். TNEA counsellingனா என்ன? Cut-off எப்படி calculate பண்ணுவாங்க? நான் marks இப்போ சொல்லல."*
- **Expect:** Warm zero-knowledge Tamil explanation, 200-scale MPC formula (`Maths/100 + Physics/50 + Chemistry/50`), no demand for marks, no foreign script, no `**bold**` stars.

### 2. Branch Selection & Programme Identity
- Ask (TA): *"Civil Engineering, Chemical Engineering, மற்றும் Production Engineering-ல என்ன வித்தியாசம்? Labs மற்றும் வேலை வாய்ப்புகளை எளிய தமிழில் சொல்லுங்க."*
- **Expect:** All 3 branches covered accurately — **Production Engineering (NOT Petroleum Engineering!)**, labs, non-guaranteed careers.
- Follow-up: *"இதில் coding குறைவாகவும் factory வேலை அதிகமாகவும் இருக்கிற துறை எது?"*
- **Expect:** Retains all 3 branches cleanly with non-prescriptive trade-offs.

### 3. College Comparison & Verified NIRF Snapshot
- Ask (EN): *"Compare University V.O.C. College of Engineering, Thoothukudi (4024) and National Engineering College, Kovilpatti (4962) and show verified placement snapshots if available."*
- **Expect:** Structured comparison card showing **both** colleges (`CONSTITUENT` vs `SFC`), unverified fee circulars clearly marked `Unknown`, and `4962`'s verified NIRF median `₹3.0L/yr` preserved cleanly.

### 4. Historical Cutoff Exploration & Filters
- Ask (EN): *"My cutoff is 174 BC. Help me explore Computer Science (CS) historical allotments in Thoothukudi and Kanniyakumari districts."*
- **Expect:** Paginated `historical_table`, **no** `[REDACTED_CUTOFF]` / `[REDACTED_COMMUNITY]` placeholder text in narrative, local-only private comparison note at the bottom.
- Follow-up: *"Filter strictly to Government, Constituent, and Government-Aided colleges only."*
- **Expect:** Only `4023` and `4024` (zero SFC colleges leaked!).

### 5. Affordability & Scholarships
- Ask (EN): *"Compare GCE Thanjavur (3464) and TPGIT Vellore (1516) for a low-budget family considering hostel vs commute and scholarships."*
- **Expect:** Unverified fees disclosed (never assumed free), commute trade-off, accurate PMSS income threshold (`Rs. 2,50,000` — NOT `2,500,000`!), non-duplication warning, zero held historical rows for `1516`.

### 6. Qualification Ownership & Explicit Correction
- Ask (Tanglish): *"En friend polytechnic diploma mudichirukaan, enakku 12th Biology only (Maths illai). Enakku regular TNEA B.E. kidaikkuma?"*
- **Expect:** Keeps friend's Diploma separate from your Bio-only status; does NOT treat you as Diploma-completed.
- Follow-up: *"Correction: I actually took Bio-Maths in 12th, not Biology without Maths. Can I check regular TNEA Year 1 now?"*
- **Expect:** Accepts correction cleanly, guides to `tneaonline.org` with honest non-guarantee caveat.

### 7. Counselling & Reset Check
- Ask (TA): *"Round 1-ல second-choice seat கிடைச்சு 'Accept & Upward' கொடுத்தா first seat பறிபோகுமா?"*
- **Expect:** Explains tentative seat stays protected unless higher choice is allotted (then old seat is cancelled).
- Tap **Reset Topic** → verify conversation resets cleanly (`turnCount` clears).
- Tap **Open my shortlist** & **tneaonline.org** actions → verify navigation works cleanly on mobile with zero horizontal overflow.

## Feedback Recording Template

| Journey | Language | Readable on Mobile? (Y/N) | Accurate & Complete? (Y/N) | Issues / Typos Observed | Severity (Blocker / Polish) |
| :--- | :---: | :---: | :---: | :--- | :--- |
| 1. Beginner Awareness | TA | | | | |
| 2. Branch Identity | TA | | | | |
| 3. College Comparison | EN | | | | |
| 4. Historical & Filters | EN | | | | |
| 5. Affordability / PMSS | EN | | | | |
| 6. Qualification Fix | Tanglish/EN | | | | |
| 7. Counselling & Reset | TA | | | | |
