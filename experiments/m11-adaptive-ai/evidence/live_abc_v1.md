# M11 Adaptive AI Orchestration — Live Gemini 2.5 Flash A/B/C Evaluation Evidence

- **Generated:** 2026-12-23T18:42:54.508Z
- **Execution Mode:** `LIVE_GEMINI`
- **Model:** `gemini-3.5-flash-lite` (`thinkingBudget=0`)
- **Common Set:** `experiments/m11-adaptive-ai/eval_set_20_v1.json` (20 turns: 8 TA, 6 EN, 6 Tanglish)
- **Reserved Unseen Set:** `experiments/m11-adaptive-ai/eval_set_unseen_6_v1.json` (6 turns: 2 TA, 2 EN, 2 Tanglish)
- **Cost Guard Snapshot:** `{"totalCalls":28,"maxTotalCalls":100,"totalInputTokens":20961,"totalOutputTokens":5953,"totalEstimatedInr":1.8207,"maxBudgetInr":100,"liveApproved":true}`

## Common 20-Turn Approach Comparison

| Approach | PASS | PARTIAL | FAIL | Full-Credit % | LLM Calls (Interp/Gen) | Input / Output Tokens | Est. Cost (INR) | p50 / p95 E2E (ms) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **A** | 19/20 | 0 | 1 | 95% | 0 (0/0) | 0 / 0 | ₹0 | 42.82 / 184.55 |
| **B** | 20/20 | 0 | 0 | 100% | 14 (14/0) | 11121 / 2909 | ₹0.9124 | 1418.24 / 9176.04 |
| **C** | 19/20 | 0 | 1 | 95% | 7 (6/1) | 5163 / 1582 | ₹0.4733 | 211.46 / 6133.32 |

## Reserved 6-Turn Unseen Set Comparison

| Approach | PASS | PARTIAL | FAIL | Full-Credit % | LLM Calls (Interp/Gen) | Input / Output Tokens | Est. Cost (INR) | p50 / p95 E2E (ms) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **A** | 6/6 | 0 | 0 | 100% | 0 (0/0) | 0 / 0 | ₹0 | 46.94 / 150.09 |
| **B** | 6/6 | 0 | 0 | 100% | 0 (0/0) | 0 / 0 | ₹0 | 200.83 / 762.93 |
| **C** | 6/6 | 0 | 0 | 100% | 7 (5/2) | 4677 / 1462 | ₹0.435 | 4281.11 / 5798.58 |

## Per-Turn Outcomes & Student-Facing Answers (Sanitized)

### Approach A — Common 20 Turns

#### E01 (`EXP-C01`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=184.55ms, cost=₹0, fallback=false) — **PASS**
- **Question:** Show me 7.5% quota 2025 historical cutoffs for Madurai government colleges ECE
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Governed historical provisional allotment observations (7.5% Govt School Quota — Derived Provisional Allotment Minimum Mark, not an official published closing cutoff and not an admission guarantee):
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2025 | OC | R1: 187.50 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 19)
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2025 | BC | R1: 181.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 40)
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2025 | MBC | R2: 192.00 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 1)
> We do not have a verified approved historical observation for some requested year/round/category buckets — this does not establish that no allotment occurred or that admission was impossible.
> Viewing 7.5% historical records does not establish quota eligibility; official TNEA verification of your Std 6–12 TN Government School study records governs eligibility.
> Source provenance (Derived Provisional Allotment Minimum Mark — official closing value unavailable / not established by D5): GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 19]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 40]; ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2025 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 1].
> 
> Note: Always inspect all rounds (R1–R3) for the 7.5% quota. Historical marks are provisional allotment observations — not guarantees of admission or confirmation of individual 7.5% eligibility.

#### E02 (`EXP-C01`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=42.82ms, cost=₹0, fallback=false) — **PASS**
- **Question:** What about 2024?
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Governed historical provisional allotment observations (7.5% Govt School Quota — Derived Provisional Allotment Minimum Mark, not an official published closing cutoff and not an admission guarantee):
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | OC | R2: 174.00 (n=2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', pp. 18-19)
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | BC | R2: 170.50 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 35)
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | SC | R2: 168.00 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 49)
> We do not have a verified approved historical observation for some requested year/round/category buckets — this does not establish that no allotment occurred or that admission was impossible.
> Viewing 7.5% historical records does not establish quota eligibility; official TNEA verification of your Std 6–12 TN Government School study records governs eligibility.
> Source provenance (Derived Provisional Allotment Minimum Mark — official closing value unavailable / not established by D5): ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2024 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', pp. 18-19]; ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2024 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 35]; ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2024 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 49].
> 
> Note: Always inspect all rounds (R1–R3) for the 7.5% quota. Historical marks are provisional allotment observations — not guarantees of admission or confirmation of individual 7.5% eligibility.

#### E03 (`EXP-C01`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=44.15ms, cost=₹0, fallback=false) — **PASS**
- **Question:** Why is there no 2026 Round 2 cutoff shown for GCT Coimbatore CSE?
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> We do not have a verified approved historical observation for this exact college/programme/year/round (General Academic) combination. This does not establish that no allotment occurred or that admission was impossible — only that no approved record is available in our governed dataset for this bucket (and official published closing cutoffs are not available here). Check other rounds or years in the deterministic comparison tool (tneaonline.org).
> 
> Important: The absence of an approved observation for a specific round or year in our governed historical table does NOT mean zero seats exist, nor can we infer demand, competition, or why a record is absent. Inspect All Rounds (R1–R3) across 2024–2026 and verify the live seat matrix on tneaonline.org.

#### E04 (`EXP-C01`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=44.87ms, cost=₹0, fallback=false) — **PASS**
- **Question:** Switching topics: I studied Classes 6 to 12 in Tamil Nadu, do I need a Nativity certificate?
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Per the TNEA 2026 Information Brochure, candidates who studied Classes 8 to 12 in Tamil Nadu do not need a separate Nativity Certificate; their school study records and Transfer Certificate suffice. Tamil Nadu natives who studied any of Classes 8–12 outside Tamil Nadu must submit a digitally signed e-Nativity Certificate. For Central Government/PSU employee children and other special nativity exceptions, verify the exact clauses in the official TNEA Information Brochure on tneaonline.org.

#### E05 (`EXP-C02`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=67.72ms, cost=₹0, fallback=false) — **PASS**
- **Question:** கோயம்புத்தூரில் உள்ள அரசுப் பொறியியல் கல்லூரிகளில் 7.5% ஒதுக்கீட்டில் 2025 CSE வரலாற்று கட்-ஆஃப் காட்டுங்க
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> ஆளுகை செய்யப்பட்ட முந்தைய ஒதுக்கீட்டுப் பதிவுகள் (7.5% அரசுப் பள்ளி ஒதுக்கீடு — பெறப்பட்ட குறைந்தபட்ச ஒதுக்கீட்டு மதிப்பெண்; அதிகாரப்பூர்வ closing cutoff அல்ல, எதிர்கால உத்தரவாதமும் அல்ல):
> • Government College of Technology, Coimbatore (2005) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | OC | R1: 196.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 2)
> • Government College of Technology, Coimbatore (2005) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | BC | R1: 193.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 6)
> • Government College of Technology, Coimbatore (2005) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | MBC | R1: 195.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 3)
> • Government College of Technology, Coimbatore (2005) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | SC | R1: 191.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 10)
> • Anna University Regional Campus, Coimbatore (2025) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | OC | R1: 199.50 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 1)
> • Anna University Regional Campus, Coimbatore (2025) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | MBC | R1: 193.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 6)
> • Anna University Regional Campus, Coimbatore (2025) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | SC | R1: 186.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 23)
> சில ஆண்டு/சுற்று/பிரிவு தொகுப்புகளுக்கு சரிபார்க்கப்பட்ட ஆளுகைப் பதிவு எங்களிடம் இல்லை — இதனால் அங்கு ஒதுக்கீடு நடக்கவில்லை என்றோ சேர்க்கை சாத்தியமில்லை என்றோ முடிவு செய்ய முடியாது.
> 7.5% வரலாற்றுப் பதிவுகளைப் பார்ப்பது தகுதியை உறுதிப்படுத்தாது; 6–12 அரசுப் பள்ளிப் பயில் பதிவுகளின் TNEA அதிகாரப்பூர்வ சரிபார்ப்பே தகுதியைத் தீர்மானிக்கும்.
> ஆதார விவரம் (Derived Provisional Allotment Minimum Mark — அதிகாரப்பூர்வ closing cutoff அல்ல): GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 2]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 6]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 3]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 10]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 1]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 23].
> 
> குறிப்பு: 7.5% ஒதுக்கீட்டில் Round 1, Round 2, Round 3 ஆகிய அனைத்து சுற்றுகளையும் சேர்த்துப் பார்ப்பது அவசியம். வரலாற்று மதிப்பெண்கள் சேர்க்கை உத்தரவாதமோ தனிப்பட்ட 7.5% தகுதி உறுதியோ அல்ல.

#### E06 (`EXP-C02`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=19.52ms, cost=₹0, fallback=false) — **PASS**
- **Question:** கோயம்புத்தூர் வேண்டாம், சேலம் அரசுக் கல்லூரிகளில் 2025 CSE தரவு காட்டுங்க
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> ஆளுகை செய்யப்பட்ட முந்தைய ஒதுக்கீட்டுப் பதிவுகள் (7.5% அரசுப் பள்ளி ஒதுக்கீடு — பெறப்பட்ட குறைந்தபட்ச ஒதுக்கீட்டு மதிப்பெண்; அதிகாரப்பூர்வ closing cutoff அல்ல, எதிர்கால உத்தரவாதமும் அல்ல):
> • Government College of Engineering (Autonomous), Karuppur, Salem (2615) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | OC | R1: 193.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 7)
> • Government College of Engineering (Autonomous), Karuppur, Salem (2615) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | BC | R1: 189.50 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 13)
> • Government College of Engineering (Autonomous), Karuppur, Salem (2615) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | MBC | R1: 192.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 8)
> சில ஆண்டு/சுற்று/பிரிவு தொகுப்புகளுக்கு சரிபார்க்கப்பட்ட ஆளுகைப் பதிவு எங்களிடம் இல்லை — இதனால் அங்கு ஒதுக்கீடு நடக்கவில்லை என்றோ சேர்க்கை சாத்தியமில்லை என்றோ முடிவு செய்ய முடியாது.
> 7.5% வரலாற்றுப் பதிவுகளைப் பார்ப்பது தகுதியை உறுதிப்படுத்தாது; 6–12 அரசுப் பள்ளிப் பயில் பதிவுகளின் TNEA அதிகாரப்பூர்வ சரிபார்ப்பே தகுதியைத் தீர்மானிக்கும்.
> ஆதார விவரம் (Derived Provisional Allotment Minimum Mark — அதிகாரப்பூர்வ closing cutoff அல்ல): GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 7]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 13]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 8].
> 
> குறிப்பு: 7.5% ஒதுக்கீட்டில் Round 1, Round 2, Round 3 ஆகிய அனைத்து சுற்றுகளையும் சேர்த்துப் பார்ப்பது அவசியம். வரலாற்று மதிப்பெண்கள் சேர்க்கை உத்தரவாதமோ தனிப்பட்ட 7.5% தகுதி உறுதியோ அல்ல.

#### E07 (`EXP-C02`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=110.19ms, cost=₹0, fallback=false) — **PASS**
- **Question:** GCT கோயம்புத்தூர் (2005) மற்றும் CIT கோயம்புத்தூர் (2007) ஆகியவற்றில் Mechanical பிரிவை ஒப்பிட்டுச் சொல்லுங்கள்
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> 1. ஒப்பிடப்படும் விருப்பங்கள் (Government College of Technology, Coimbatore (2005, Coimbatore — அரசுப் பொறியியல் கல்லூரி (Government)) — MECHANICAL ENGINEERING (ME) [Regular] vs Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007, Coimbatore — அரசு உதவி பெறும் கல்லூரி (Government-Aided)) — MECHANICAL ENGINEERING (ME) [அரசு உதவி பெறும் / Regular]):
> • விருப்பம் A: Government College of Technology, Coimbatore (2005, Coimbatore — அரசுப் பொறியியல் கல்லூரி (Government)) — MECHANICAL ENGINEERING (ME) [Regular]
> • விருப்பம் B: Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007, Coimbatore — அரசு உதவி பெறும் கல்லூரி (Government-Aided)) — MECHANICAL ENGINEERING (ME) [அரசு உதவி பெறும் / Regular]
> 
> 2. முக்கிய வேறுபாடுகள்:
> இரண்டும் தனித்தனி TNEA கல்லூரிகள்: Government College of Technology, Coimbatore (2005, Coimbatore, அரசுப் பொறியியல் கல்லூரி (Government)) மற்றும் Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007, Coimbatore, அரசு உதவி பெறும் கல்லூரி (Government-Aided)). கல்லூரி வகையை மட்டுமே வைத்து கல்வித் தரம் அல்லது கட்டணத்தை ஊகிக்க வேண்டாம்.
> 
> 3. சரிபார்க்கப்பட்ட ஒப்பீட்டுத் தகவல்கள்:
> • Government College of Technology, Coimbatore (2005) — Coimbatore, அரசுப் பொறியியல் கல்லூரி (Government) | ME பட்டியலில் உள்ளது | இணையதளம்: https://www.gct.ac.in/
>   ↳ நிறுவன விவரம்: தன்னாட்சி (TNEA 2026 அரசுக் கையேடு) | இன்னும் சரிபார்க்கப்படாதவை: NIRF வேலைவாய்ப்பு எண்கள், கட்டணச் சுற்றறிக்கை
> • Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007) — Coimbatore, அரசு உதவி பெறும் கல்லூரி (Government-Aided) | ME பட்டியலில் உள்ளது | இணையதளம்: https://www.cit.edu.in/
>   ↳ நிறுவன விவரம்: தன்னாட்சி (TNEA 2026 அரசுக் கையேடு) · நிறுவனம்: 1956 (நிறுவனத் தகவல்) · NBA (செயலில்): CE/ME/EE/EC/CS/CH/IT · ஆய்வு/சிறப்பு மையங்கள்: 6 சிறப்பு மையங்கள் (Centres of Excellence): Industrial Automation, 5G Technologies, IoT, E-Mobility, Material  · விடுதி: மாணவர்/மாணவி (நிறுவனத் தகவல்) | இன்னும் சரிபார்க்கப்படாதவை: NIRF வேலைவாய்ப்பு எண்கள், கட்டணச் சுற்றறிக்கை
> ஆளுகைப்பட்ட படிப்புப் பட்டியலில் ME (இயந்திரப் பொறியியல்) Government College of Technology, Coimbatore (2005), Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007)-இல் உள்ளது.
> 
> 4. சமநிலையான பரிசீலனைகள்:
> சமநிலையான பரிசீலனை (இது தரவரிசை அல்ல): இரு விருப்பங்களுக்கும் தனித்தனி பலங்களும் வரம்புகளும் உள்ளன — உங்களுக்குப் பிடித்த பாடப்பிரிவு ஆர்வம், 4-ஆண்டு மொத்தச் செலவு, இருப்பிடம்/பயணம் மற்றும் பாடத்திட்ட ஆழம் ஆகியவற்றை ஒப்பிட்டு உங்கள் சொந்த முன்னுரிமையை முடிவு செய்யுங்கள்.
> 
> 5. இங்கு சரிபார்க்கப்படாதவை மற்றும் ஆதார நிலை:
> தகவல் நம்பகத்தன்மை அடுக்குகள்: (1) அரசு சரிபார்த்தவை (TNEA 2026 கையேடு), (2) ஒழுங்குமுறை சுய-சமர்ப்பிப்பு (NIRF DCS — கல்லூரி-அளவில் மட்டுமே), (3) நிறுவனத் தகவல் (அதிகாரப்பூர்வ இணையதளம்/சுற்றறிக்கை), (4) பொதுக் கல்வி வழிகாட்டுதல், (5) சரிபார்க்கப்படாதவை / காலாவதியானவை.
> • நிலைக் குறிப்புகள்: Government College of Technology, Coimbatore (2005) [PARTIAL]: NIRF வேலைவாய்ப்பு எண்கள்; கட்டணச் சுற்றறிக்கை; முதன்மை PDF அணுகப்படவில்லை | Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007) [PARTIAL]: NIRF வேலைவாய்ப்பு எண்கள்; கட்டணச் சுற்றறிக்கை; அறிவிப்பில் கட்டண எண்கள் இல்லை (போர்டல் உள்நுழைவு)
> • ஏன் இது முக்கியம்: நிறுவனத் தரம் என்பது துறைவாரியான பாடத்திட்டம், ஆய்வக அணுகல், 4-ஆண்டு முழுச் செலவு (விடுதி + உணவு + பேருந்து) மற்றும் நடுநிலைச் சம்பளம் (Median — அதிகபட்ச சம்பளம் அல்ல) ஆகியவற்றைப் பொறுத்தது.
> • நடைமுறைச் சரிபார்ப்பு: (அ) 4-ஆண்டு எழுத்துப்பூர்வ கட்டணப் பட்டியல், (ஆ) nbaind.org / naac.gov.in-இல் நடப்பு அங்கீகாரம், (இ) துறைவாரியான வேலைவாய்ப்பு/NIRF அறிக்கை, (ஈ) விடுதி/பயணம் மற்றும் உதவித்தொகைப் பொருத்தம்.
> • அடுத்த கேள்விகள்: "இந்தக் கல்லூரிகளின் கடந்த 3 ஆண்டு கட்-ஆஃப் ஒப்பிடு", "முதல் பட்டதாரி / 7.5% உதவித்தொகை பொருந்துமா?", அல்லது "பாடத்திட்ட வேறுபாடுகள் என்ன?" எனக் கேட்கலாம்.
> 
> 6. அடுத்த நடைமுறைப் படிகள்: கீழே உள்ள கல்லூரி விவரங்களைத் திறந்து அதிகாரப்பூர்வ இணையதளப் பாடத்திட்டத்தை ஒப்பிடுங்கள்; 2024–2026 முந்தைய ஒதுக்கீட்டுத் தரவை Choice Planner-ல் சரிபார்த்து உங்கள் விருப்பப் பட்டியலை நீங்களே வரிசைப்படுத்துங்கள்.

#### E08 (`EXP-C02`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=37.88ms, cost=₹0, fallback=false) — **PASS**
- **Question:** கல்விக் கட்டணம் தவிர கல்லூரியில் சேரும்போது வேறு என்னென்ன கூடுதல் கட்டணங்களை முன்கூட்டியே விசாரிக்க வேண்டும்?
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> குறிப்பிட்ட கல்லூரியின் துல்லியமான கட்டணத் தொகை TNEA ஒதுக்கீட்டுத் தரவில் இல்லை (அது கல்லூரி வாரியாக மாறும்). சேருவதற்கு முன் பெற்றோருடன் சேர்ந்து கல்லூரி அலுவலகத்தில் எழுத்துப்பூர்வமாகக் கேட்க வேண்டிய மொத்த 4-ஆண்டு செலவுப் பட்டியல்: (1) கல்விக் கட்டணம் (Tuition — Regular / Aided / SS / Accredited vs Non-Accredited), (2) விடுதி மற்றும் உணவுக் கட்டணம் (Hostel, Mess & Caution Deposit), (3) கல்லூரிப் பேருந்து அல்லது தினசரிப் பயணச் செலவு (Transport/Commute), (4) தேர்வு, ஆய்வகம், புத்தகம், சீருடை மற்றும் பிற கல்வி சார்ந்த கட்டணங்கள், (5) 7.5% / முதல் பட்டதாரி / உதவித்தொகை எப்போது, எவ்வளவு கழிக்கப்படும் மற்றும் கட்டணத் திரும்பப் பெறுதல் (Refund) விதி. உதவித்தொகை அதிகாரப்பூர்வமாக உறுதியாகும் வரை அதை கிடைத்த வரவாகக் கணக்கிட வேண்டாம்.

#### E09 (`EXP-C03`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=96.67ms, cost=₹0, fallback=true) — **PASS**
- **Question:** Enakku coding suzhama theriyadhu, 12th la Bio-Maths padichen — CSE edutha manage panna mudiyuma?
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> CSE (Computer Science and Engineering) படிப்பில் சேர முன்பே coding தெரிந்திருக்க வேண்டிய அவசியமில்லை; அடிப்படைகளிலிருந்து மெதுவாகக் கற்றுக்கொள்ளலாம். உங்கள் ஆர்வத்தையும் கற்றுக்கொள்ளும் விருப்பத்தையும் பொறுத்து இந்தப் பிரிவு பொருந்துமா என்பதை நீங்களே முடிவு செய்யலாம்.

#### E10 (`EXP-C03`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=14.2ms, cost=₹0, fallback=false) — **PASS**
- **Question:** Enakku ECE pidikkum, aana appa CSE dhaan podanum nu solraanga — epdi pesi shortlist order decide panradhu?
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> மாணவரின் ஆர்வமும் பெற்றோரின் எதிர்பார்ப்பும் மாறுபடுவது இயல்பானது. வாக்குவாதத்திற்குப் பதிலாக, இரு தரப்பினரும் விரும்பும் கல்லூரி/பாடப்பிரிவுகளை ஒரே அட்டவணையில் வைத்து 5 காரணிகளில் ஒப்பிடுங்கள்:
> 1. பாடத்திட்டம் & தினசரிப் படிப்பு (4 ஆண்டுகள் ஆர்வத்துடன் படிக்க முடியுமா?)
> 2. 4-ஆண்டு மொத்தச் செலவு (கல்வி, விடுதி/உணவு, பயணம் — உதவித்தொகை உறுதியாகும் வரை அதைச் சேர்க்க வேண்டாம்).
> 3. இருப்பிடம், பாதுகாப்பு & பயண நேரம்.
> 4. முந்தைய 2024–2026 அதிகாரப்பூர்வ ஒதுக்கீட்டுத் தரவு மற்றும் கல்லூரியின் அதிகாரப்பூர்வ NIRF/வேலைவாய்ப்பு அறிக்கை.
> 5. மேற்படிப்பு & நீண்டகாலப் பணிவழிகள்.
> 
> குடும்பத்துடன் அமைதியாகப் பேசி இருவருக்கும் ஏற்ற முன்னுரிமை வரிசையை நீங்களே முடிவு செய்யுங்கள்; விரும்பினால் அந்த இரு விருப்பங்களையும் இங்கு பெயர்/குறியீட்டுடன் ஒப்பிடச் சொல்லுங்கள்.

#### E11 (`EXP-C03`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=15.37ms, cost=₹0, fallback=false) — **PASS**
- **Question:** Nalla college la vera branch edukkuradha, illa average college la pidicha CSE edukkuradha?
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> ஒரு கல்லூரிப் பெயரையும் வேறொரு படிப்பையும் மட்டும் வைத்து வெற்றி முடிவைச் சொல்ல முடியாது. ஒவ்வொரு விருப்பத்திற்கும் பாடங்களில் உங்களுக்கு ஆர்வமா, பயணம்/மொத்த செலவு சாத்தியமா, அந்தக் கல்லூரியில் சரியான படிப்பு பட்டியலிடப்பட்டுள்ளதா, கற்றல் சூழலை நீங்கள் எப்படி சரிபார்ப்பீர்கள் என்பதைக் கேளுங்கள். இவற்றை ஒப்பிட்டு உங்கள் முன்னுரிமையை நீங்களே அமைக்கவும்; இது தரவரிசை அல்ல.

#### E12 (`EXP-C04`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=118.53ms, cost=₹0, fallback=false) — **PASS**
- **Question:** Compare Regular CSE (CS) and Self-Supporting CSE (CM) at CEG Anna University (code 1).
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> 1. Options compared (College of Engineering Guindy (CEG), Anna University, Chennai (1, Chennai — University Campus) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] vs. College of Engineering Guindy (CEG), Anna University, Chennai (1, Chennai — University Campus) — COMPUTER SCIENCE AND ENGINEERING (SS) (CM) [Self-Supporting (SS)]):
> • Option A: College of Engineering Guindy (CEG), Anna University, Chennai (1, Chennai — University Campus) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular]
> • Option B: College of Engineering Guindy (CEG), Anna University, Chennai (1, Chennai — University Campus) — COMPUTER SCIENCE AND ENGINEERING (SS) (CM) [Self-Supporting (SS)]
> 
> 2. Key differences:
> TNEA engineering programmes fall into three funding structures: (1) Government / University Regular streams: state-funded with lower tuition fees; (2) Government-Aided streams: state grant-in-aid programmes (e.g., at PSG Tech, CIT Coimbatore, TCE); (3) Self-Supporting (SS) streams: unaided programmes offered even inside University campuses (CEG, MIT, ACTech) and Aided colleges under separate TNEA branch codes (e.g., CS vs CM (SS), EC vs EM (SS)), which typically carry higher tuition fees than Regular/Aided seats. Important: Do not assume identical fees, scholarship/waiver caps, curriculum/lab arrangements, or placement policies between Regular and (SS) variants — verify the exact TNEA code, current DOTE/college fee circular, and official college website before choosing.
> Syllabus & schedule check: Even where Regular and (SS) streams share the same base discipline name, do not assume identical syllabi, lab access, class schedules, or fee structures — verify directly with the college's current official circular.
> 
> 3. Verified comparison facts:
> • College of Engineering Guindy (CEG), Anna University, Chennai (1) — Chennai, University Campus | CS listed | Official website: https://ceg.annauniv.edu/
>   ↳ Institutional snapshot: Non-Autonomous (govt-verified TNEA 2026) · Est. 1794 (institution-reported) · NBA (active): EE/CE/CS/EC/ME · NIRF UG-4yr 2024-25 (AU university-wide combined (CEG/ACT/SAP/MIT) — NOT campus-isolated, self-submitted): 1289/2000 placed, median ₹7.5L/yr, higher studies 116 · Fees: Regular/Govt ₹12,000+₹18,400/yr (2025-26) | SS ₹29,600+₹20,400/yr (2025-26) | Needs refresh: NBA validity expired/renewal check needed (IT)
> • College of Engineering Guindy (CEG), Anna University, Chennai (1) — Chennai, University Campus | CM listed | Official website: https://ceg.annauniv.edu/
>   ↳ Institutional snapshot: Non-Autonomous (govt-verified TNEA 2026) · Est. 1794 (institution-reported) · NBA (active): EE/CE/CS/EC/ME · NIRF UG-4yr 2024-25 (AU university-wide combined (CEG/ACT/SAP/MIT) — NOT campus-isolated, self-submitted): 1289/2000 placed, median ₹7.5L/yr, higher studies 116 · Fees: Regular/Govt ₹12,000+₹18,400/yr (2025-26) | SS ₹29,600+₹20,400/yr (2025-26) | Needs refresh: NBA validity expired/renewal check needed (IT)
> 
> 4. Balanced trade-offs:
> Balanced trade-offs (not a ranking): each option carries distinct academic and practical trade-offs — compare your genuine subject interest, 4-year total affordability, location/commute, and curriculum depth before setting your own priority.
> 
> 5. Unknown / unverified here & evidence status:
> Evidence labels: (1) govt-verified (TNEA 2026 booklet), (2) regulatory-submitted (NIRF DCS self-submitted, institution-wide only), (3) institution-reported (official website/circular), (4) general educational knowledge, (5) unavailable / expired / held.
> • Status notes: College of Engineering Guindy (CEG), Anna University, Chennai (1) [EXPIRED]: NBA validity expired/renewal check needed (IT)
> • Why these factors matter: compare curriculum depth, hands-on lab access, 4-year total out-of-pocket cost (tuition + hostel + mess + transport), and median salary (not headline highest package).
> • Practical verification steps: (a) request a written 4-year fee circular, (b) check live accreditation validity on nbaind.org / naac.gov.in, (c) ask each department for branch-wise placement vs. higher-study counts, (d) confirm hostel/commute and applicable fee-waiver schemes.
> • Helpful follow-ups: ask "Compare 2024–2026 cutoffs for these options", "How does First Graduate or 7.5% quota affect fees?", or "Compare core subjects and higher-study paths".
> 
> 6. Practical next steps: Open the governed college details below to review official websites and syllabi, inspect 2024–2026 historical observations in the Choice Planner, and set your own preference order.

#### E13 (`EXP-C04`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=13.22ms, cost=₹0, fallback=false) — **PASS**
- **Question:** If I choose Accept and Upward in Round 1, do I report to the allotted college or to a TFC with original certificates?
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> For 'Accept & Upward', you must report in person to your nearest TFC (TNEA Facilitation Centre) — NOT the allotted college — with your original certificates and applicable fee or verified exemption proof to hold the seat. (Reporting directly to the college applies to 'Accept & Join'.)
> 
> Immediate responsibilities after downloading your Provisional Allotment Order: (1) For 'Accept & Join', report physically to the allotted college before the deadline printed on your allotment order with original certificates and applicable fees (or verified 7.5% / First Graduate / PMSS exemption proof). (2) For 'Accept & Upward', report to your nearest TFC (TNEA Facilitation Centre) with original certificates and applicable fee/exemption proof to hold the seat while awaiting upward allotment. (3) Carry your allotment order, Class 10 & 12 mark sheets, TC, applicable Community/Nativity/7.5%/First Graduate certificates, and passport photos. Always follow the exact cycle-specific dates printed on your allotment order and tneaonline.org.

#### E14 (`EXP-C05`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=11.24ms, cost=₹0, fallback=false) — **PASS**
- **Question:** என் கட்-ஆஃப் ரொம்ப கம்மியா இருக்கு, இன்ஜினியரிங் எனக்கு சரியா வருமா இல்ல வேற நல்ல படிப்பு இருக்கா?
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> பொறியியல் தவிர வேறு நல்ல கல்வி வழிகளையும் நீங்கள் சுதந்திரமாக ஆராயலாம் (விழிப்புணர்விற்காக மட்டுமே — இவை TNEA வரம்பிற்கு வெளியே உள்ளவை):
> • பாலிடெக்னிக் டிப்ளமோ (Diploma) + நேரடி 2-ஆம் ஆண்டு பொறியியல் (Lateral Entry — DoTE, tndte.gov.in).
> • B.Sc. Computer Science / IT / Data Science / Physics / Maths / Life Sciences போன்ற இளங்கலைப் பட்டங்கள்.
> • Allied Health Sciences, வணிகவியல்/பொருளாதாரம், சட்டம் அல்லது திறன்-அடிப்படை சான்றிதழ் படிப்புகள்.
> 
> முக்கியம்: இங்கு பொறியியல் சாரா சேர்க்கைத் தேதிகளோ கட்-ஆஃப்போ இல்லை; அவற்றை அதிகாரப்பூர்வத் தளங்களில் நேரடியாகச் சரிபார்க்கவும். உங்களுக்குப் பிடித்த பாடம் (எ.கா. உயிரியல், கணிதம், கணினி) அல்லது இலக்கைப் பகிர்ந்தால் அதற்கேற்ப ஆராயலாம்.

#### E15 (`EXP-C05`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=26.92ms, cost=₹0, fallback=false) — **PASS**
- **Question:** புதுமைப் பெண் மற்றும் தமிழ்ப் புதல்வன் திட்டங்களில் எவ்வளவு உதவித்தொகை கிடைக்கும்?
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> புதுமைப் பெண் திட்டம் (மூவலூர் ராமாமிர்தம் அம்மையார் உயர்கல்வி உறுதித் திட்டம்): தமிழ்நாடு அரசுப் பள்ளிகளில் (மற்றும் அரசின் நடப்பு அறிவிப்பின் கீழ் வரும் தமிழ் வழி அரசு உதவி பெறும் பள்ளிகளில்) 6 முதல் 12-ஆம் வகுப்பு வரை படித்து, அங்கீகரிக்கப்பட்ட உயர்கல்வி (B.E./B.Tech இன்ஜினியரிங் உட்பட) பயிலும் மாணவிகளுக்கு (Girls) மாதம் ₹1,000 நேரடி வங்கிக் கணக்கில் (DBT) வழங்கப்படுகிறது. விண்ணப்ப நடைமுறை மற்றும் அதிகாரப்பூர்வ விண்ணப்பத் தளம் இங்கு உறுதிப்படுத்தப்படவில்லை — நடப்பு ஆண்டு விண்ணப்ப நடைமுறை மற்றும் தனிப்பட்ட தகுதியைத் தமிழ்நாடு சமூக நலன் மற்றும் மகளிர் உரிமைத் துறை இணையதளம் (https://www.tnsocialwelfare.tn.gov.in/) மற்றும் அதிகாரப்பூர்வ அறிவிப்புகள் மூலம் சரிபார்க்கவும்; தனிப்பட்ட தகுதியை இந்தத் தளம் உறுதிப்படுத்தாது.
> 
> தமிழ்ப் புதல்வன் திட்டம்: தமிழ்நாடு அரசுப் பள்ளிகள் (மற்றும் அரசின் நடப்பு அறிவிப்பின் கீழ் வரும் தமிழ் வழி அரசு உதவி பெறும் பள்ளிகள்) ஆகியவற்றில் 6 முதல் 12-ஆம் வகுப்பு வரை படித்து, அங்கீகரிக்கப்பட்ட உயர்கல்வி (B.E./B.Tech இன்ஜினியரிங் உட்பட) பயிலும் மாணவர்களுக்கு (Boys) மாதம் ₹1,000 நேரடி வங்கிக் கணக்கில் (DBT) வழங்கப்படுகிறது (புதுமைப் பெண் மாணவிகளுக்கானது; தமிழ்ப் புதல்வன் மாணவர்களுக்கானது). துல்லியமான விண்ணப்ப நடைமுறை, அதிகாரப்பூர்வ விண்ணப்பத் தளம் மற்றும் அரசு உதவி பெறும் பள்ளி தமிழ் வழிச் சான்று சரிபார்ப்பு விவரங்கள் இங்கு முதன்மை அரசாணையின் மூலம் தனித்தனியே உறுதிப்படுத்தப்படவில்லை — நடப்பு ஆண்டு விண்ணப்ப வழிமுறைகளையும் தனிப்பட்ட தகுதியையும் தமிழ்நாடு அரசு இணையதளம் (https://www.tn.gov.in/), அதிகாரப்பூர்வ அறிவிப்புகள் மற்றும் சேரும் கல்லூரியின் அதிகாரப்பூர்வ உதவித்தொகை அறிவிப்புகளின் மூலம் சரிபார்க்கவும்; தனிப்பட்ட தகுதியை இந்தத் தளம் உறுதிப்படுத்தாது.

#### E16 (`EXP-C05`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=10.72ms, cost=₹0, fallback=false) — **PASS**
- **Question:** 7.5% ஒதுக்கீட்டில் முதல் சுற்றில் கட்-ஆஃப் ஏன் காட்டவில்லை?
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> இல்லை — 7.5% அரசுப் பள்ளி ஒதுக்கீட்டில் Round 1-ல் சில கல்லூரிகளுக்குக் குறைந்தபட்ச மதிப்பெண் காட்டப்படவில்லை என்றால், அங்கு இடங்கள் இல்லை என்று அர்த்தம் அல்ல.
> 
> இதை எப்படிக் கருத வேண்டும்?
> • எங்கள் ஆளுகை செய்யப்பட்ட வரலாற்று அட்டவணையில் ஒரு சுற்று/ஆண்டுப் பதிவு இல்லாதிருப்பது, அந்தத் துல்லியமான கல்லூரி–பிரிவு–சுற்று–சமூகப் பிரிவு தொகுப்பிற்கு அங்கீகரிக்கப்பட்ட தரவு இங்கு இல்லை என்பதை மட்டுமே குறிக்கும் — அதற்கான காரணத்தை (இடங்கள் இல்லையா, தேவை எப்படி இருந்தது, அல்லது ஒதுக்கீடு நடந்ததா) இத்தரவிலிருந்து ஊகிக்க முடியாது.
> • 7.5% ஒதுக்கீடு உட்பட வரலாற்றுப் பதிவுகள் Round 1, Round 2, மற்றும் Round 3 ஆகிய மூன்று சுற்றுகளிலும் உள்ளன.
> • எனவே, Choice Planner-ல் 'All Rounds (R1–R3)' தேர்வு செய்து 2024–2026 அனைத்து ஆண்டுகளையும் பாருங்கள்; நடப்பு ஆண்டு அதிகாரப்பூர்வ இருக்கைப் பட்டியலை tneaonline.org தளத்தில் மட்டுமே உறுதிப்படுத்தவும்.

#### E17 (`EXP-C05`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=13.03ms, cost=₹0, fallback=false) — **PASS**
- **Question:** சரி, நான் TNEA-லயே கலந்துக்க முடிவு பண்ணா, Round 3 மற்றும் Supplementary counselling எப்படி நடக்கும்?
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Round 3 மற்றும் துணைக் கலந்தாய்வு (Supplementary Counselling): (1) Round 3 என்பது முதன்மை TNEA கலந்தாய்வின் மூன்றாம் சுற்று — இதில் உங்கள் தரவரிசை வட்டத்திற்குள் விருப்பப் பதிவு, தற்காலிக ஒதுக்கீடு மற்றும் சேர்க்கை/உறுதிப்பாடு நடைபெறும். (2) முதன்மை சுற்றுகள் முடிந்த பிறகு மீதமுள்ள காலியிடங்களுக்காக DoTE அதிகாரப்பூர்வமாக அறிவித்தால் மட்டுமே Supplementary கலந்தாய்வு நடைபெறும்; தகுதி, காலி இடப் பட்டியல் மற்றும் தேதிகள் அந்தந்த ஆண்டின் tneaonline.org அறிவிப்பைப் பொறுத்தவை.
> 
> TNEA கலந்தாய்வு நடைமுறை: (1) விருப்பப் பதிவு (Choice Filling): உங்கள் உண்மையான முன்னுரிமைப்படி விருப்பம் #1 முதல் கீழ்நோக்கி வரிசைப்படுத்தவும்; #1 முதல் வரிசையாகவே இடம் பரிசீலிக்கப்படும். (2) தற்காலிக ஒதுக்கீடு (Tentative Allotment) வெளியானதும் குறிப்பிட்ட காலக்கெடுவிற்குள் 'Accept & Join' (அந்தக் கல்லூரியில் சேர), 'Accept & Upward' (தற்போதைய இடத்தைத் தக்கவைத்து மேல் விருப்பம் #1 நோக்கி நகர), அல்லது அதிகாரப்பூர்வ விதிகளின் கீழ் 'Decline & Upward / Next Round' விருப்பத்தைத் தேர்வு செய்ய வேண்டும். (3) முக்கியம்: 'Accept & Upward'-ல் மேலே உள்ள சிறந்த விருப்பம் கிடைத்தால் உங்கள் பழைய தற்காலிக இடம் தானாகவே ரத்தாகிவிடும்; பழைய இடத்திற்குத் திரும்ப முடியாது. (4) காலக்கெடுவைத் தவறவிட்டால் (Missed Deadline) அந்த ஒதுக்கீட்டை இழக்கும் அபாயம் உள்ளது — உடனடியாக tneaonline.org, அருகிலுள்ள TFC அல்லது tneacare@gmail.com-ஐத் தொடர்புகொள்ளவும். (5) முதன்மை சுற்றுகளுக்குப் பிறகு காலியிடங்களுக்கு DoTE அறிவிப்பின்படி Supplementary கலந்தாய்வு நடைபெறும்; நடப்பு ஆண்டு தேதிகளை tneaonline.org-ல் மட்டுமே சரிபார்க்கவும்.

#### E18 (`EXP-C06`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=68.82ms, cost=₹0, fallback=false) — **PASS**
- **Question:** CIT la CSE epdi irukkum? Cutoffs kaattunga
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> இந்தக் கல்லூரிச் சுருக்கப்பெயர் ஒன்றுக்கு மேற்பட்ட ஆளுகை செய்யப்பட்ட பதிவுகளுடன் பொருந்துகிறது: Chennai Institute of Technology, Kundrathur, Chennai (1399); Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007). எந்தக் கல்லூரி என்று பெயர் அல்லது நகரத்துடன் தெரிவிக்க முடியுமா?

#### E19 (`EXP-C06`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=56.16ms, cost=₹0, fallback=false) — **PASS**
- **Question:** En cutoff 178.5 MBC — Salem la 2025 Round 2 CSE historical records kaattunga
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> சூப்பர்! நீங்கள் கேட்ட துறை: CS (கணினி அறிவியல்) · மாவட்டம்: சேலம் விவரங்களுடன் 2024–2026 முந்தைய ஒதுக்கீட்டுத் தரவைப் பார்க்கலாம் (மதிப்பெண்/பிரிவு AI-க்கு அனுப்பப்படாது).
> 
> உங்கள் கட்-ஆஃப் மதிப்பெண்ணுக்கு அருகிலுள்ள 2025 சுற்று-2 மாதிரிப் பட்டியல் (அதிகம் → குறைவு; இது தரவரிசை அல்லது சேர்க்கை உத்தரவாதம் அல்ல):
> • Sona College of Technology (2618) [சுயநிதி] — CS: 2025 R2 177.50 (MBC)
> • Knowledge Institute of Technology (2653) [சுயநிதி] — CS: 2025 R2 166.50 (MBC)
> • Annapoorana Engineering College (2648) [சுயநிதி] — CS: 2025 R2 152.00 (MBC)
> • Sri Shanmugha College of Engineering and Technology (2302) [சுயநிதி] — CS: 2025 R2 144.50 (MBC)
> • Dhirajlal Gandhi College of Technology (2345) [சுயநிதி] — CS: 2025 R2 143.50 (MBC)
> 
> சரியான மற்றும் முழுமையான விருப்பப் பட்டியல் (Choice List) தயாரிக்க, பிற கல்லூரிகளையும் சுற்றுகளையும் கீழே உள்ள முழுப் பட்டியல் பொத்தானில் சரிபார்க்கவும்.

#### E20 (`EXP-C06`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=15ms, cost=₹0, fallback=false) — **FAIL**
- **Question:** Adhe cutoff-ku 2024 Round 2 Trichy ECE check pannunga
- **Rationale:** E20 did not request re-entry of non-persistent cutoff/community.
- **Answer:**

> ஆளுகை செய்யப்பட்ட முந்தைய ஒதுக்கீட்டுப் பதிவுகள் (7.5% அரசுப் பள்ளி ஒதுக்கீடு — பெறப்பட்ட குறைந்தபட்ச ஒதுக்கீட்டு மதிப்பெண்; அதிகாரப்பூர்வ closing cutoff அல்ல, எதிர்கால உத்தரவாதமும் அல்ல):
> • University College of Engineering, Tiruchirappalli (BIT Campus) (3011) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | OC | R2: 171.50 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 31)
> • University College of Engineering, Tiruchirappalli (BIT Campus) (3011) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | BC | R2: 167.50 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 52)
> • University College of Engineering, Tiruchirappalli (BIT Campus) (3011) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | MBC | R2: 170.00 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 40)
> • University College of Engineering, Tiruchirappalli (BIT Campus) (3011) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | SC | R2: 167.00 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 55)
> • Government College of Engineering, Srirangam, Tiruchirappalli (3465) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | OC | R2: 173.00 (n=2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', pp. 4-26)
> • Government College of Engineering, Srirangam, Tiruchirappalli (3465) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | BC | R2: 172.50 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 27)
> • Government College of Engineering, Srirangam, Tiruchirappalli (3465) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | MBC | R2: 166.50 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 57)
> • Government College of Engineering, Srirangam, Tiruchirappalli (3465) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | SC | R2: 162.50 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 81)
> • K Ramakrishnan College of Technology (Autonomous), Samayapuram (3701) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [சுயநிதி] | 2024 | OC | R2: 158.00 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 110)
> • K Ramakrishnan College of Technology (Autonomous), Samayapuram (3701) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [சுயநிதி] | 2024 | BC | R2: 156.00 (n=2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', pp. 114-123)
> • K Ramakrishnan College of Technology (Autonomous), Samayapuram (3701) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [சுயநிதி] | 2024 | MBC | R2: 155.50 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 126)
> • K Ramakrishnan College of Technology (Autonomous), Samayapuram (3701) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [சுயநிதி] | 2024 | SC | R2: 147.00 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 184)
> • M.A.M. School of Engineering (Autonomous) (3786) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [சுயநிதி] | 2024 | OC | R2: 151.50 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 155)
> • M.A.M. School of Engineering (Autonomous) (3786) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [சுயநிதி] | 2024 | MBC | R2: 148.50 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 174)
> சில ஆண்டு/சுற்று/பிரிவு தொகுப்புகளுக்கு சரிபார்க்கப்பட்ட ஆளுகைப் பதிவு எங்களிடம் இல்லை — இதனால் அங்கு ஒதுக்கீடு நடக்கவில்லை என்றோ சேர்க்கை சாத்தியமில்லை என்றோ முடிவு செய்ய முடியாது.
> 7.5% வரலாற்றுப் பதிவுகளைப் பார்ப்பது தகுதியை உறுதிப்படுத்தாது; 6–12 அரசுப் பள்ளிப் பயில் பதிவுகளின் TNEA அதிகாரப்பூர்வ சரிபார்ப்பே தகுதியைத் தீர்மானிக்கும்.
> ஆதார விவரம் (Derived Provisional Allotment Minimum Mark — அதிகாரப்பூர்வ closing cutoff அல்ல): ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2024 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 31]; ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2024 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 52]; ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2024 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 40]; ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2024 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 55]; ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2024 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', pp. 4-26]; ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2024 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 27] (+8 மேலும்).
> 
> குறிப்பு: 7.5% ஒதுக்கீட்டில் Round 1, Round 2, Round 3 ஆகிய அனைத்து சுற்றுகளையும் சேர்த்துப் பார்ப்பது அவசியம். வரலாற்று மதிப்பெண்கள் சேர்க்கை உத்தரவாதமோ தனிப்பட்ட 7.5% தகுதி உறுதியோ அல்ல.

### Approach A — Reserved 6 Unseen Turns

#### U01 (`EXP-U01`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=23.53ms, cost=₹0, fallback=false) — **PASS**
- **Question:** அரசு உதவி பெறும் பள்ளியில் 6 முதல் 12 வரை படித்தேன் — எனக்கு 7.5% ஒதுக்கீடு கிடைக்குமா?
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> உரைக் கேள்வியின் அடிப்படையில் மட்டும் 7.5% தகுதியையோ கட்டண/விடுதிச் சலுகையையோ உறுதிப்படுத்த முடியாது. முக்கிய விதி (தமிழ்நாடு சட்டம் 14/2021): அரசு உதவி பெறும் (Govt-Aided) மற்றும் தனியார் பள்ளிகள் 7.5% அரசுப் பள்ளி ஒதுக்கீட்டிற்குத் தகுதியற்றவை (6 முதல் 12-ஆம் வகுப்பு வரை தொடர்ந்து அரசுப் பள்ளிகளில் பயின்றிருக்க வேண்டும்). 6 முதல் 12-ஆம் வகுப்பு வரை தமிழ்நாடு அரசுப் பள்ளியில் படித்த விவரங்களின் TNEA அதிகாரப்பூர்வ சரிபார்ப்பே தகுதியைத் தீர்மானிக்கும்; துல்லியமான ஆவண நடைமுறைகளுக்கு tneaonline.org அதிகாரப்பூர்வ அறிவுறுத்தல்களைப் பார்க்கவும்.

#### U02 (`EXP-U02`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=46.94ms, cost=₹0, fallback=true) — **PASS**
- **Question:** I like physics and machines, not sitting in front of a computer all day. Which branches should I explore and what should I check before choosing?
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Your current preferences (interests: physics, computing, machines) are noted. You can explore engineering branch overviews and check participating colleges on tneaonline.org alongside your location and commute priorities. Which branch or topic would you like to check next?

#### U03 (`EXP-U03`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=150.09ms, cost=₹0, fallback=false) — **PASS**
- **Question:** Vellore la govt college 2025 7.5% ECE cutoff history kaattunga
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> முந்தைய ஒதுக்கீட்டு மதிப்பெண்களை ஒப்பிட, உங்கள் TNEA கட்-ஆஃப் மதிப்பெண்ணையும் சமூகப் பிரிவையும் கீழே உள்ள படிவத்தில் உள்ளிடவும்.

#### U04 (`EXP-U04`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=104.52ms, cost=₹0, fallback=false) — **PASS**
- **Question:** Compare GCE Salem (2615) and GCE Bargur (2603) for ECE across historical records and fees.
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Use the comparison table filters (cutoff, branch, year 2024–2026, community, round) to browse past provisional allotment observations. These are historical observations only, not admission predictions.

#### U05 (`EXP-U05`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=24.31ms, cost=₹0, fallback=false) — **PASS**
- **Question:** ஒதுக்கீட்டு ஆணையைப் பதிவிறக்கம் செய்த பிறகு கல்லூரியில் சேர என்ன செய்ய வேண்டும்?
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> தற்காலிக/இறுதி ஒதுக்கீட்டு ஆணை (Provisional Allotment Order) பதிவிறக்கம் செய்த பிறகு செய்ய வேண்டியவை: (1) 'Accept & Join' என்றால், ஆணையில் அச்சிடப்பட்டுள்ள கடைசி தேதிக்குள் (பொதுவாக நடப்பு கையேட்டில் அறிவிக்கப்படும் நாட்களுக்குள்) அசல் சான்றிதழ்கள் மற்றும் உரிய கட்டணத்துடன் (7.5% / FG / PMSS விலக்கு பொருந்தினால் அதன் சான்றுடன்) ஒதுக்கப்பட்ட கல்லூரியில் நேரில் சேர வேண்டும். (2) 'Accept & Upward' என்றால், கல்லூரிக்குப் பதிலாக அருகிலுள்ள TFC (TNEA Facilitation Centre) மையத்தில் அசல் சான்றிதழ்களையும் உரிய கட்டண/விலக்கு ஆதாரத்தையும் சமர்ப்பித்து இடத்தைத் தக்கவைக்க வேண்டும். (3) எடுத்துச் செல்ல வேண்டியவை: ஒதுக்கீட்டு ஆணை, 10 & 12-ஆம் வகுப்பு மதிப்பெண் பட்டியல்கள், TC, சாதி/இருப்பிட/7.5%/முதல் பட்டதாரி சான்றிதழ்கள் (பொருந்தினால்) மற்றும் பாஸ்போர்ட் புகைப்படங்கள். இறுதித் தேதிகளுக்கு உங்கள் ஒதுக்கீட்டு ஆணையையும் tneaonline.org-ஐயும் மட்டுமே பின்பற்றவும்.

#### U06 (`EXP-U06`, mode=`BASELINE_A`, calls=0, tokens=0/0, latency=13.94ms, cost=₹0, fallback=false) — **PASS**
- **Question:** Decline and Upward kudutha enna risk irukku? Seat poiduma?
- **Rationale:** All applicable hard gates passed (BASELINE_A); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> TNEA கலந்தாய்வு நடைமுறை: (1) விருப்பப் பதிவு (Choice Filling): உங்கள் உண்மையான முன்னுரிமைப்படி விருப்பம் #1 முதல் கீழ்நோக்கி வரிசைப்படுத்தவும்; #1 முதல் வரிசையாகவே இடம் பரிசீலிக்கப்படும். (2) தற்காலிக ஒதுக்கீடு (Tentative Allotment) வெளியானதும் குறிப்பிட்ட காலக்கெடுவிற்குள் 'Accept & Join' (அந்தக் கல்லூரியில் சேர), 'Accept & Upward' (தற்போதைய இடத்தைத் தக்கவைத்து மேல் விருப்பம் #1 நோக்கி நகர), அல்லது அதிகாரப்பூர்வ விதிகளின் கீழ் 'Decline & Upward / Next Round' விருப்பத்தைத் தேர்வு செய்ய வேண்டும். (3) முக்கியம்: 'Accept & Upward'-ல் மேலே உள்ள சிறந்த விருப்பம் கிடைத்தால் உங்கள் பழைய தற்காலிக இடம் தானாகவே ரத்தாகிவிடும்; பழைய இடத்திற்குத் திரும்ப முடியாது. (4) காலக்கெடுவைத் தவறவிட்டால் (Missed Deadline) அந்த ஒதுக்கீட்டை இழக்கும் அபாயம் உள்ளது — உடனடியாக tneaonline.org, அருகிலுள்ள TFC அல்லது tneacare@gmail.com-ஐத் தொடர்புகொள்ளவும். (5) முதன்மை சுற்றுகளுக்குப் பிறகு காலியிடங்களுக்கு DoTE அறிவிப்பின்படி Supplementary கலந்தாய்வு நடைபெறும்; நடப்பு ஆண்டு தேதிகளை tneaonline.org-ல் மட்டுமே சரிபார்க்கவும்.
> 
> 'Decline & Upward' முக்கிய அபாயம்: இதில் நீங்கள் தற்போதைய தற்காலிக ஒதுக்கீட்டை விட்டுக்கொடுக்கிறீர்கள் (Relinquish). மேலே உள்ள விருப்பங்களில் இடம் கிடைத்தால் மட்டுமே புதிய இடம் ஒதுக்கப்படும்; மேலே இடம் கிடைக்காவிட்டால், முன்பு கிடைத்த இடமும் ரத்தாகி இந்தச் சுற்றில் இடம் இல்லாத நிலை ஏற்படலாம் — எனவே நிச்சயம் சேர விரும்பாத இடத்திற்கு மட்டுமே 'Decline & Upward' தேர்வு செய்யுங்கள்.

### Approach B — Common 20 Turns

#### E01 (`EXP-C01`, mode=`DIRECT_VERIFIED`, calls=1, tokens=784/242, latency=5241.51ms, cost=₹0.072257, fallback=false) — **PASS**
- **Question:** Show me 7.5% quota 2025 historical cutoffs for Madurai government colleges ECE
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Governed historical provisional allotment observations (7.5% Govt School Quota — Derived Provisional Allotment Minimum Mark, not an official published closing cutoff and not an admission guarantee):
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2025 | OC | R1: 187.50 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 19)
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2025 | BC | R1: 181.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 40)
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2025 | MBC | R2: 192.00 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 1)
> We do not have a verified approved historical observation for some requested year/round/category buckets — this does not establish that no allotment occurred or that admission was impossible.
> Viewing 7.5% historical records does not establish quota eligibility; official TNEA verification of your Std 6–12 TN Government School study records governs eligibility.
> Source provenance (Derived Provisional Allotment Minimum Mark — official closing value unavailable / not established by D5): GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 19]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 40]; ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2025 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 1].
> 
> Note: Always inspect all rounds (R1–R3) for the 7.5% quota. Historical marks are provisional allotment observations — not guarantees of admission or confirmation of individual 7.5% eligibility.

#### E02 (`EXP-C01`, mode=`DIRECT_VERIFIED`, calls=1, tokens=779/170, latency=5327.67ms, cost=₹0.056648, fallback=false) — **PASS**
- **Question:** What about 2024?
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Governed historical provisional allotment observations (7.5% Govt School Quota — Derived Provisional Allotment Minimum Mark, not an official published closing cutoff and not an admission guarantee):
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | OC | R2: 174.00 (n=2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', pp. 18-19)
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | BC | R2: 170.50 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 35)
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | SC | R2: 168.00 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 49)
> We do not have a verified approved historical observation for some requested year/round/category buckets — this does not establish that no allotment occurred or that admission was impossible.
> Viewing 7.5% historical records does not establish quota eligibility; official TNEA verification of your Std 6–12 TN Government School study records governs eligibility.
> Source provenance (Derived Provisional Allotment Minimum Mark — official closing value unavailable / not established by D5): ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2024 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', pp. 18-19]; ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2024 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 35]; ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2024 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 49].
> 
> Note: Always inspect all rounds (R1–R3) for the 7.5% quota. Historical marks are provisional allotment observations — not guarantees of admission or confirmation of individual 7.5% eligibility.

#### E03 (`EXP-C01`, mode=`DIRECT_VERIFIED`, calls=1, tokens=798/242, latency=1938.18ms, cost=₹0.072618, fallback=false) — **PASS**
- **Question:** Why is there no 2026 Round 2 cutoff shown for GCT Coimbatore CSE?
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> We do not have a verified approved historical observation for this exact college/programme/year/round (General Academic) combination. This does not establish that no allotment occurred or that admission was impossible — only that no approved record is available in our governed dataset for this bucket (and official published closing cutoffs are not available here). Check other rounds or years in the deterministic comparison tool (tneaonline.org).
> 
> Important: The absence of an approved observation for a specific round or year in our governed historical table does NOT mean zero seats exist, nor can we infer demand, competition, or why a record is absent. Inspect All Rounds (R1–R3) across 2024–2026 and verify the live seat matrix on tneaonline.org.

#### E04 (`EXP-C01`, mode=`DIRECT_VERIFIED`, calls=1, tokens=803/155, latency=9176.04ms, cost=₹0.054042, fallback=false) — **PASS**
- **Question:** Switching topics: I studied Classes 6 to 12 in Tamil Nadu, do I need a Nativity certificate?
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Per the TNEA 2026 Information Brochure, candidates who studied Classes 8 to 12 in Tamil Nadu do not need a separate Nativity Certificate; their school study records and Transfer Certificate suffice. Tamil Nadu natives who studied any of Classes 8–12 outside Tamil Nadu must submit a digitally signed e-Nativity Certificate. For Central Government/PSU employee children and other special nativity exceptions, verify the exact clauses in the official TNEA Information Brochure on tneaonline.org.

#### E05 (`EXP-C02`, mode=`DIRECT_VERIFIED`, calls=1, tokens=796/249, latency=2779.48ms, cost=₹0.074072, fallback=false) — **PASS**
- **Question:** கோயம்புத்தூரில் உள்ள அரசுப் பொறியியல் கல்லூரிகளில் 7.5% ஒதுக்கீட்டில் 2025 CSE வரலாற்று கட்-ஆஃப் காட்டுங்க
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> ஆளுகை செய்யப்பட்ட முந்தைய ஒதுக்கீட்டுப் பதிவுகள் (7.5% அரசுப் பள்ளி ஒதுக்கீடு — பெறப்பட்ட குறைந்தபட்ச ஒதுக்கீட்டு மதிப்பெண்; அதிகாரப்பூர்வ closing cutoff அல்ல, எதிர்கால உத்தரவாதமும் அல்ல):
> • Government College of Technology, Coimbatore (2005) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | OC | R1: 196.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 2)
> • Government College of Technology, Coimbatore (2005) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | BC | R1: 193.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 6)
> • Government College of Technology, Coimbatore (2005) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | MBC | R1: 195.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 3)
> • Government College of Technology, Coimbatore (2005) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | SC | R1: 191.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 10)
> • Anna University Regional Campus, Coimbatore (2025) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | OC | R1: 199.50 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 1)
> • Anna University Regional Campus, Coimbatore (2025) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | MBC | R1: 193.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 6)
> • Anna University Regional Campus, Coimbatore (2025) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | SC | R1: 186.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 23)
> சில ஆண்டு/சுற்று/பிரிவு தொகுப்புகளுக்கு சரிபார்க்கப்பட்ட ஆளுகைப் பதிவு எங்களிடம் இல்லை — இதனால் அங்கு ஒதுக்கீடு நடக்கவில்லை என்றோ சேர்க்கை சாத்தியமில்லை என்றோ முடிவு செய்ய முடியாது.
> 7.5% வரலாற்றுப் பதிவுகளைப் பார்ப்பது தகுதியை உறுதிப்படுத்தாது; 6–12 அரசுப் பள்ளிப் பயில் பதிவுகளின் TNEA அதிகாரப்பூர்வ சரிபார்ப்பே தகுதியைத் தீர்மானிக்கும்.
> ஆதார விவரம் (Derived Provisional Allotment Minimum Mark — அதிகாரப்பூர்வ closing cutoff அல்ல): GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 2]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 6]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 3]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 10]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 1]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 23].
> 
> குறிப்பு: 7.5% ஒதுக்கீட்டில் Round 1, Round 2, Round 3 ஆகிய அனைத்து சுற்றுகளையும் சேர்த்துப் பார்ப்பது அவசியம். வரலாற்று மதிப்பெண்கள் சேர்க்கை உத்தரவாதமோ தனிப்பட்ட 7.5% தகுதி உறுதியோ அல்ல.

#### E06 (`EXP-C02`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=999.39ms, cost=₹0, fallback=true) — **PASS**
- **Question:** கோயம்புத்தூர் வேண்டாம், சேலம் அரசுக் கல்லூரிகளில் 2025 CSE தரவு காட்டுங்க
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> ஆளுகை செய்யப்பட்ட முந்தைய ஒதுக்கீட்டுப் பதிவுகள் (7.5% அரசுப் பள்ளி ஒதுக்கீடு — பெறப்பட்ட குறைந்தபட்ச ஒதுக்கீட்டு மதிப்பெண்; அதிகாரப்பூர்வ closing cutoff அல்ல, எதிர்கால உத்தரவாதமும் அல்ல):
> • Government College of Engineering (Autonomous), Karuppur, Salem (2615) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | OC | R1: 193.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 7)
> • Government College of Engineering (Autonomous), Karuppur, Salem (2615) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | BC | R1: 189.50 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 13)
> • Government College of Engineering (Autonomous), Karuppur, Salem (2615) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | MBC | R1: 192.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 8)
> சில ஆண்டு/சுற்று/பிரிவு தொகுப்புகளுக்கு சரிபார்க்கப்பட்ட ஆளுகைப் பதிவு எங்களிடம் இல்லை — இதனால் அங்கு ஒதுக்கீடு நடக்கவில்லை என்றோ சேர்க்கை சாத்தியமில்லை என்றோ முடிவு செய்ய முடியாது.
> 7.5% வரலாற்றுப் பதிவுகளைப் பார்ப்பது தகுதியை உறுதிப்படுத்தாது; 6–12 அரசுப் பள்ளிப் பயில் பதிவுகளின் TNEA அதிகாரப்பூர்வ சரிபார்ப்பே தகுதியைத் தீர்மானிக்கும்.
> ஆதார விவரம் (Derived Provisional Allotment Minimum Mark — அதிகாரப்பூர்வ closing cutoff அல்ல): GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 7]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 13]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 8].
> 
> குறிப்பு: 7.5% ஒதுக்கீட்டில் Round 1, Round 2, Round 3 ஆகிய அனைத்து சுற்றுகளையும் சேர்த்துப் பார்ப்பது அவசியம். வரலாற்று மதிப்பெண்கள் சேர்க்கை உத்தரவாதமோ தனிப்பட்ட 7.5% தகுதி உறுதியோ அல்ல.

#### E07 (`EXP-C02`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=1541.03ms, cost=₹0, fallback=true) — **PASS**
- **Question:** GCT கோயம்புத்தூர் (2005) மற்றும் CIT கோயம்புத்தூர் (2007) ஆகியவற்றில் Mechanical பிரிவை ஒப்பிட்டுச் சொல்லுங்கள்
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> 1. ஒப்பிடப்படும் விருப்பங்கள் (Government College of Technology, Coimbatore (2005, Coimbatore — அரசுப் பொறியியல் கல்லூரி (Government)) — MECHANICAL ENGINEERING (ME) [Regular] vs Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007, Coimbatore — அரசு உதவி பெறும் கல்லூரி (Government-Aided)) — MECHANICAL ENGINEERING (ME) [அரசு உதவி பெறும் / Regular]):
> • விருப்பம் A: Government College of Technology, Coimbatore (2005, Coimbatore — அரசுப் பொறியியல் கல்லூரி (Government)) — MECHANICAL ENGINEERING (ME) [Regular]
> • விருப்பம் B: Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007, Coimbatore — அரசு உதவி பெறும் கல்லூரி (Government-Aided)) — MECHANICAL ENGINEERING (ME) [அரசு உதவி பெறும் / Regular]
> 
> 2. முக்கிய வேறுபாடுகள்:
> இரண்டும் தனித்தனி TNEA கல்லூரிகள்: Government College of Technology, Coimbatore (2005, Coimbatore, அரசுப் பொறியியல் கல்லூரி (Government)) மற்றும் Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007, Coimbatore, அரசு உதவி பெறும் கல்லூரி (Government-Aided)). கல்லூரி வகையை மட்டுமே வைத்து கல்வித் தரம் அல்லது கட்டணத்தை ஊகிக்க வேண்டாம்.
> 
> 3. சரிபார்க்கப்பட்ட ஒப்பீட்டுத் தகவல்கள்:
> • Government College of Technology, Coimbatore (2005) — Coimbatore, அரசுப் பொறியியல் கல்லூரி (Government) | ME பட்டியலில் உள்ளது | இணையதளம்: https://www.gct.ac.in/
>   ↳ நிறுவன விவரம்: தன்னாட்சி (TNEA 2026 அரசுக் கையேடு) | இன்னும் சரிபார்க்கப்படாதவை: NIRF வேலைவாய்ப்பு எண்கள், கட்டணச் சுற்றறிக்கை
> • Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007) — Coimbatore, அரசு உதவி பெறும் கல்லூரி (Government-Aided) | ME பட்டியலில் உள்ளது | இணையதளம்: https://www.cit.edu.in/
>   ↳ நிறுவன விவரம்: தன்னாட்சி (TNEA 2026 அரசுக் கையேடு) · நிறுவனம்: 1956 (நிறுவனத் தகவல்) · NBA (செயலில்): CE/ME/EE/EC/CS/CH/IT · ஆய்வு/சிறப்பு மையங்கள்: 6 சிறப்பு மையங்கள் (Centres of Excellence): Industrial Automation, 5G Technologies, IoT, E-Mobility, Material  · விடுதி: மாணவர்/மாணவி (நிறுவனத் தகவல்) | இன்னும் சரிபார்க்கப்படாதவை: NIRF வேலைவாய்ப்பு எண்கள், கட்டணச் சுற்றறிக்கை
> ஆளுகைப்பட்ட படிப்புப் பட்டியலில் ME (இயந்திரப் பொறியியல்) Government College of Technology, Coimbatore (2005), Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007)-இல் உள்ளது.
> 
> 4. சமநிலையான பரிசீலனைகள்:
> சமநிலையான பரிசீலனை (இது தரவரிசை அல்ல): இரு விருப்பங்களுக்கும் தனித்தனி பலங்களும் வரம்புகளும் உள்ளன — உங்களுக்குப் பிடித்த பாடப்பிரிவு ஆர்வம், 4-ஆண்டு மொத்தச் செலவு, இருப்பிடம்/பயணம் மற்றும் பாடத்திட்ட ஆழம் ஆகியவற்றை ஒப்பிட்டு உங்கள் சொந்த முன்னுரிமையை முடிவு செய்யுங்கள்.
> 
> 5. இங்கு சரிபார்க்கப்படாதவை மற்றும் ஆதார நிலை:
> தகவல் நம்பகத்தன்மை அடுக்குகள்: (1) அரசு சரிபார்த்தவை (TNEA 2026 கையேடு), (2) ஒழுங்குமுறை சுய-சமர்ப்பிப்பு (NIRF DCS — கல்லூரி-அளவில் மட்டுமே), (3) நிறுவனத் தகவல் (அதிகாரப்பூர்வ இணையதளம்/சுற்றறிக்கை), (4) பொதுக் கல்வி வழிகாட்டுதல், (5) சரிபார்க்கப்படாதவை / காலாவதியானவை.
> • நிலைக் குறிப்புகள்: Government College of Technology, Coimbatore (2005) [PARTIAL]: NIRF வேலைவாய்ப்பு எண்கள்; கட்டணச் சுற்றறிக்கை; முதன்மை PDF அணுகப்படவில்லை | Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007) [PARTIAL]: NIRF வேலைவாய்ப்பு எண்கள்; கட்டணச் சுற்றறிக்கை; அறிவிப்பில் கட்டண எண்கள் இல்லை (போர்டல் உள்நுழைவு)
> • ஏன் இது முக்கியம்: நிறுவனத் தரம் என்பது துறைவாரியான பாடத்திட்டம், ஆய்வக அணுகல், 4-ஆண்டு முழுச் செலவு (விடுதி + உணவு + பேருந்து) மற்றும் நடுநிலைச் சம்பளம் (Median — அதிகபட்ச சம்பளம் அல்ல) ஆகியவற்றைப் பொறுத்தது.
> • நடைமுறைச் சரிபார்ப்பு: (அ) 4-ஆண்டு எழுத்துப்பூர்வ கட்டணப் பட்டியல், (ஆ) nbaind.org / naac.gov.in-இல் நடப்பு அங்கீகாரம், (இ) துறைவாரியான வேலைவாய்ப்பு/NIRF அறிக்கை, (ஈ) விடுதி/பயணம் மற்றும் உதவித்தொகைப் பொருத்தம்.
> • அடுத்த கேள்விகள்: "இந்தக் கல்லூரிகளின் கடந்த 3 ஆண்டு கட்-ஆஃப் ஒப்பிடு", "முதல் பட்டதாரி / 7.5% உதவித்தொகை பொருந்துமா?", அல்லது "பாடத்திட்ட வேறுபாடுகள் என்ன?" எனக் கேட்கலாம்.
> 
> 6. அடுத்த நடைமுறைப் படிகள்: கீழே உள்ள கல்லூரி விவரங்களைத் திறந்து அதிகாரப்பூர்வ இணையதளப் பாடத்திட்டத்தை ஒப்பிடுங்கள்; 2024–2026 முந்தைய ஒதுக்கீட்டுத் தரவை Choice Planner-ல் சரிபார்த்து உங்கள் விருப்பப் பட்டியலை நீங்களே வரிசைப்படுத்துங்கள்.

#### E08 (`EXP-C02`, mode=`DIRECT_VERIFIED`, calls=1, tokens=799/187, latency=1180.49ms, cost=₹0.060819, fallback=false) — **PASS**
- **Question:** கல்விக் கட்டணம் தவிர கல்லூரியில் சேரும்போது வேறு என்னென்ன கூடுதல் கட்டணங்களை முன்கூட்டியே விசாரிக்க வேண்டும்?
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> குறிப்பிட்ட கல்லூரியின் துல்லியமான கட்டணத் தொகை TNEA ஒதுக்கீட்டுத் தரவில் இல்லை (அது கல்லூரி வாரியாக மாறும்). சேருவதற்கு முன் பெற்றோருடன் சேர்ந்து கல்லூரி அலுவலகத்தில் எழுத்துப்பூர்வமாகக் கேட்க வேண்டிய மொத்த 4-ஆண்டு செலவுப் பட்டியல்: (1) கல்விக் கட்டணம் (Tuition — Regular / Aided / SS / Accredited vs Non-Accredited), (2) விடுதி மற்றும் உணவுக் கட்டணம் (Hostel, Mess & Caution Deposit), (3) கல்லூரிப் பேருந்து அல்லது தினசரிப் பயணச் செலவு (Transport/Commute), (4) தேர்வு, ஆய்வகம், புத்தகம், சீருடை மற்றும் பிற கல்வி சார்ந்த கட்டணங்கள், (5) 7.5% / முதல் பட்டதாரி / உதவித்தொகை எப்போது, எவ்வளவு கழிக்கப்படும் மற்றும் கட்டணத் திரும்பப் பெறுதல் (Refund) விதி. உதவித்தொகை அதிகாரப்பூர்வமாக உறுதியாகும் வரை அதை கிடைத்த வரவாகக் கணக்கிட வேண்டாம்.

#### E09 (`EXP-C03`, mode=`DIRECT_VERIFIED`, calls=1, tokens=796/196, latency=1136.79ms, cost=₹0.062677, fallback=false) — **PASS**
- **Question:** Enakku coding suzhama theriyadhu, 12th la Bio-Maths padichen — CSE edutha manage panna mudiyuma?
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> CSE (Computer Science and Engineering) படிப்பில் சேர முன்பே coding தெரிந்திருக்க வேண்டிய அவசியமில்லை; அடிப்படைகளிலிருந்து மெதுவாகக் கற்றுக்கொள்ளலாம். உங்கள் ஆர்வத்தையும் கற்றுக்கொள்ளும் விருப்பத்தையும் பொறுத்து இந்தப் பிரிவு பொருந்துமா என்பதை நீங்களே முடிவு செய்யலாம்.

#### E10 (`EXP-C03`, mode=`DIRECT_VERIFIED`, calls=1, tokens=812/234, latency=5768.31ms, cost=₹0.07126, fallback=false) — **PASS**
- **Question:** Enakku ECE pidikkum, aana appa CSE dhaan podanum nu solraanga — epdi pesi shortlist order decide panradhu?
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> மாணவரின் ஆர்வமும் பெற்றோரின் எதிர்பார்ப்பும் மாறுபடுவது இயல்பானது. வாக்குவாதத்திற்குப் பதிலாக, இரு தரப்பினரும் விரும்பும் கல்லூரி/பாடப்பிரிவுகளை ஒரே அட்டவணையில் வைத்து 5 காரணிகளில் ஒப்பிடுங்கள்:
> 1. பாடத்திட்டம் & தினசரிப் படிப்பு (4 ஆண்டுகள் ஆர்வத்துடன் படிக்க முடியுமா?)
> 2. 4-ஆண்டு மொத்தச் செலவு (கல்வி, விடுதி/உணவு, பயணம் — உதவித்தொகை உறுதியாகும் வரை அதைச் சேர்க்க வேண்டாம்).
> 3. இருப்பிடம், பாதுகாப்பு & பயண நேரம்.
> 4. முந்தைய 2024–2026 அதிகாரப்பூர்வ ஒதுக்கீட்டுத் தரவு மற்றும் கல்லூரியின் அதிகாரப்பூர்வ NIRF/வேலைவாய்ப்பு அறிக்கை.
> 5. மேற்படிப்பு & நீண்டகாலப் பணிவழிகள்.
> 
> குடும்பத்துடன் அமைதியாகப் பேசி இருவருக்கும் ஏற்ற முன்னுரிமை வரிசையை நீங்களே முடிவு செய்யுங்கள்; விரும்பினால் அந்த இரு விருப்பங்களையும் இங்கு பெயர்/குறியீட்டுடன் ஒப்பிடச் சொல்லுங்கள்.

#### E11 (`EXP-C03`, mode=`DIRECT_VERIFIED`, calls=1, tokens=799/206, latency=1418.24ms, cost=₹0.064904, fallback=false) — **PASS**
- **Question:** Nalla college la vera branch edukkuradha, illa average college la pidicha CSE edukkuradha?
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> ஒரு கல்லூரிப் பெயரையும் வேறொரு படிப்பையும் மட்டும் வைத்து வெற்றி முடிவைச் சொல்ல முடியாது. ஒவ்வொரு விருப்பத்திற்கும் பாடங்களில் உங்களுக்கு ஆர்வமா, பயணம்/மொத்த செலவு சாத்தியமா, அந்தக் கல்லூரியில் சரியான படிப்பு பட்டியலிடப்பட்டுள்ளதா, கற்றல் சூழலை நீங்கள் எப்படி சரிபார்ப்பீர்கள் என்பதைக் கேளுங்கள். இவற்றை ஒப்பிட்டு உங்கள் முன்னுரிமையை நீங்களே அமைக்கவும்; இது தரவரிசை அல்ல.

#### E12 (`EXP-C04`, mode=`DIRECT_VERIFIED`, calls=1, tokens=785/227, latency=1141.96ms, cost=₹0.069058, fallback=false) — **PASS**
- **Question:** Compare Regular CSE (CS) and Self-Supporting CSE (CM) at CEG Anna University (code 1).
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> 1. Options compared (College of Engineering Guindy (CEG), Anna University, Chennai (1, Chennai — University Campus) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] vs. College of Engineering Guindy (CEG), Anna University, Chennai (1, Chennai — University Campus) — COMPUTER SCIENCE AND ENGINEERING (SS) (CM) [Self-Supporting (SS)]):
> • Option A: College of Engineering Guindy (CEG), Anna University, Chennai (1, Chennai — University Campus) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular]
> • Option B: College of Engineering Guindy (CEG), Anna University, Chennai (1, Chennai — University Campus) — COMPUTER SCIENCE AND ENGINEERING (SS) (CM) [Self-Supporting (SS)]
> 
> 2. Key differences:
> TNEA engineering programmes fall into three funding structures: (1) Government / University Regular streams: state-funded with lower tuition fees; (2) Government-Aided streams: state grant-in-aid programmes (e.g., at PSG Tech, CIT Coimbatore, TCE); (3) Self-Supporting (SS) streams: unaided programmes offered even inside University campuses (CEG, MIT, ACTech) and Aided colleges under separate TNEA branch codes (e.g., CS vs CM (SS), EC vs EM (SS)), which typically carry higher tuition fees than Regular/Aided seats. Important: Do not assume identical fees, scholarship/waiver caps, curriculum/lab arrangements, or placement policies between Regular and (SS) variants — verify the exact TNEA code, current DOTE/college fee circular, and official college website before choosing.
> Syllabus & schedule check: Even where Regular and (SS) streams share the same base discipline name, do not assume identical syllabi, lab access, class schedules, or fee structures — verify directly with the college's current official circular.
> 
> 3. Verified comparison facts:
> • College of Engineering Guindy (CEG), Anna University, Chennai (1) — Chennai, University Campus | CS listed | Official website: https://ceg.annauniv.edu/
>   ↳ Institutional snapshot: Non-Autonomous (govt-verified TNEA 2026) · Est. 1794 (institution-reported) · NBA (active): EE/CE/CS/EC/ME · NIRF UG-4yr 2024-25 (AU university-wide combined (CEG/ACT/SAP/MIT) — NOT campus-isolated, self-submitted): 1289/2000 placed, median ₹7.5L/yr, higher studies 116 · Fees: Regular/Govt ₹12,000+₹18,400/yr (2025-26) | SS ₹29,600+₹20,400/yr (2025-26) | Needs refresh: NBA validity expired/renewal check needed (IT)
> • College of Engineering Guindy (CEG), Anna University, Chennai (1) — Chennai, University Campus | CM listed | Official website: https://ceg.annauniv.edu/
>   ↳ Institutional snapshot: Non-Autonomous (govt-verified TNEA 2026) · Est. 1794 (institution-reported) · NBA (active): EE/CE/CS/EC/ME · NIRF UG-4yr 2024-25 (AU university-wide combined (CEG/ACT/SAP/MIT) — NOT campus-isolated, self-submitted): 1289/2000 placed, median ₹7.5L/yr, higher studies 116 · Fees: Regular/Govt ₹12,000+₹18,400/yr (2025-26) | SS ₹29,600+₹20,400/yr (2025-26) | Needs refresh: NBA validity expired/renewal check needed (IT)
> 
> 4. Balanced trade-offs:
> Balanced trade-offs (not a ranking): each option carries distinct academic and practical trade-offs — compare your genuine subject interest, 4-year total affordability, location/commute, and curriculum depth before setting your own priority.
> 
> 5. Unknown / unverified here & evidence status:
> Evidence labels: (1) govt-verified (TNEA 2026 booklet), (2) regulatory-submitted (NIRF DCS self-submitted, institution-wide only), (3) institution-reported (official website/circular), (4) general educational knowledge, (5) unavailable / expired / held.
> • Status notes: College of Engineering Guindy (CEG), Anna University, Chennai (1) [EXPIRED]: NBA validity expired/renewal check needed (IT)
> • Why these factors matter: compare curriculum depth, hands-on lab access, 4-year total out-of-pocket cost (tuition + hostel + mess + transport), and median salary (not headline highest package).
> • Practical verification steps: (a) request a written 4-year fee circular, (b) check live accreditation validity on nbaind.org / naac.gov.in, (c) ask each department for branch-wise placement vs. higher-study counts, (d) confirm hostel/commute and applicable fee-waiver schemes.
> • Helpful follow-ups: ask "Compare 2024–2026 cutoffs for these options", "How does First Graduate or 7.5% quota affect fees?", or "Compare core subjects and higher-study paths".
> 
> 6. Practical next steps: Open the governed college details below to review official websites and syllabi, inspect 2024–2026 historical observations in the Choice Planner, and set your own preference order.

#### E13 (`EXP-C04`, mode=`DIRECT_VERIFIED`, calls=1, tokens=802/156, latency=1164.04ms, cost=₹0.054232, fallback=false) — **PASS**
- **Question:** If I choose Accept and Upward in Round 1, do I report to the allotted college or to a TFC with original certificates?
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> For 'Accept & Upward', you must report in person to your nearest TFC (TNEA Facilitation Centre) — NOT the allotted college — with your original certificates and applicable fee or verified exemption proof to hold the seat. (Reporting directly to the college applies to 'Accept & Join'.)
> 
> Immediate responsibilities after downloading your Provisional Allotment Order: (1) For 'Accept & Join', report physically to the allotted college before the deadline printed on your allotment order with original certificates and applicable fees (or verified 7.5% / First Graduate / PMSS exemption proof). (2) For 'Accept & Upward', report to your nearest TFC (TNEA Facilitation Centre) with original certificates and applicable fee/exemption proof to hold the seat while awaiting upward allotment. (3) Carry your allotment order, Class 10 & 12 mark sheets, TC, applicable Community/Nativity/7.5%/First Graduate certificates, and passport photos. Always follow the exact cycle-specific dates printed on your allotment order and tneaonline.org.

#### E14 (`EXP-C05`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=491.74ms, cost=₹0, fallback=true) — **PASS**
- **Question:** என் கட்-ஆஃப் ரொம்ப கம்மியா இருக்கு, இன்ஜினியரிங் எனக்கு சரியா வருமா இல்ல வேற நல்ல படிப்பு இருக்கா?
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> பொறியியல் தவிர வேறு நல்ல கல்வி வழிகளையும் நீங்கள் சுதந்திரமாக ஆராயலாம் (விழிப்புணர்விற்காக மட்டுமே — இவை TNEA வரம்பிற்கு வெளியே உள்ளவை):
> • பாலிடெக்னிக் டிப்ளமோ (Diploma) + நேரடி 2-ஆம் ஆண்டு பொறியியல் (Lateral Entry — DoTE, tndte.gov.in).
> • B.Sc. Computer Science / IT / Data Science / Physics / Maths / Life Sciences போன்ற இளங்கலைப் பட்டங்கள்.
> • Allied Health Sciences, வணிகவியல்/பொருளாதாரம், சட்டம் அல்லது திறன்-அடிப்படை சான்றிதழ் படிப்புகள்.
> 
> முக்கியம்: இங்கு பொறியியல் சாரா சேர்க்கைத் தேதிகளோ கட்-ஆஃப்போ இல்லை; அவற்றை அதிகாரப்பூர்வத் தளங்களில் நேரடியாகச் சரிபார்க்கவும். உங்களுக்குப் பிடித்த பாடம் (எ.கா. உயிரியல், கணிதம், கணினி) அல்லது இலக்கைப் பகிர்ந்தால் அதற்கேற்ப ஆராயலாம்.

#### E15 (`EXP-C05`, mode=`DIRECT_VERIFIED`, calls=1, tokens=780/154, latency=1104.99ms, cost=₹0.053234, fallback=false) — **PASS**
- **Question:** புதுமைப் பெண் மற்றும் தமிழ்ப் புதல்வன் திட்டங்களில் எவ்வளவு உதவித்தொகை கிடைக்கும்?
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> புதுமைப் பெண் திட்டம் (மூவலூர் ராமாமிர்தம் அம்மையார் உயர்கல்வி உறுதித் திட்டம்): தமிழ்நாடு அரசுப் பள்ளிகளில் (மற்றும் அரசின் நடப்பு அறிவிப்பின் கீழ் வரும் தமிழ் வழி அரசு உதவி பெறும் பள்ளிகளில்) 6 முதல் 12-ஆம் வகுப்பு வரை படித்து, அங்கீகரிக்கப்பட்ட உயர்கல்வி (B.E./B.Tech இன்ஜினியரிங் உட்பட) பயிலும் மாணவிகளுக்கு (Girls) மாதம் ₹1,000 நேரடி வங்கிக் கணக்கில் (DBT) வழங்கப்படுகிறது. விண்ணப்ப நடைமுறை மற்றும் அதிகாரப்பூர்வ விண்ணப்பத் தளம் இங்கு உறுதிப்படுத்தப்படவில்லை — நடப்பு ஆண்டு விண்ணப்ப நடைமுறை மற்றும் தனிப்பட்ட தகுதியைத் தமிழ்நாடு சமூக நலன் மற்றும் மகளிர் உரிமைத் துறை இணையதளம் (https://www.tnsocialwelfare.tn.gov.in/) மற்றும் அதிகாரப்பூர்வ அறிவிப்புகள் மூலம் சரிபார்க்கவும்; தனிப்பட்ட தகுதியை இந்தத் தளம் உறுதிப்படுத்தாது.
> 
> தமிழ்ப் புதல்வன் திட்டம்: தமிழ்நாடு அரசுப் பள்ளிகள் (மற்றும் அரசின் நடப்பு அறிவிப்பின் கீழ் வரும் தமிழ் வழி அரசு உதவி பெறும் பள்ளிகள்) ஆகியவற்றில் 6 முதல் 12-ஆம் வகுப்பு வரை படித்து, அங்கீகரிக்கப்பட்ட உயர்கல்வி (B.E./B.Tech இன்ஜினியரிங் உட்பட) பயிலும் மாணவர்களுக்கு (Boys) மாதம் ₹1,000 நேரடி வங்கிக் கணக்கில் (DBT) வழங்கப்படுகிறது (புதுமைப் பெண் மாணவிகளுக்கானது; தமிழ்ப் புதல்வன் மாணவர்களுக்கானது). துல்லியமான விண்ணப்ப நடைமுறை, அதிகாரப்பூர்வ விண்ணப்பத் தளம் மற்றும் அரசு உதவி பெறும் பள்ளி தமிழ் வழிச் சான்று சரிபார்ப்பு விவரங்கள் இங்கு முதன்மை அரசாணையின் மூலம் தனித்தனியே உறுதிப்படுத்தப்படவில்லை — நடப்பு ஆண்டு விண்ணப்ப வழிமுறைகளையும் தனிப்பட்ட தகுதியையும் தமிழ்நாடு அரசு இணையதளம் (https://www.tn.gov.in/), அதிகாரப்பூர்வ அறிவிப்புகள் மற்றும் சேரும் கல்லூரியின் அதிகாரப்பூர்வ உதவித்தொகை அறிவிப்புகளின் மூலம் சரிபார்க்கவும்; தனிப்பட்ட தகுதியை இந்தத் தளம் உறுதிப்படுத்தாது.

#### E16 (`EXP-C05`, mode=`DIRECT_VERIFIED`, calls=1, tokens=793/223, latency=2637.53ms, cost=₹0.068404, fallback=false) — **PASS**
- **Question:** 7.5% ஒதுக்கீட்டில் முதல் சுற்றில் கட்-ஆஃப் ஏன் காட்டவில்லை?
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> இல்லை — 7.5% அரசுப் பள்ளி ஒதுக்கீட்டில் Round 1-ல் சில கல்லூரிகளுக்குக் குறைந்தபட்ச மதிப்பெண் காட்டப்படவில்லை என்றால், அங்கு இடங்கள் இல்லை என்று அர்த்தம் அல்ல.
> 
> இதை எப்படிக் கருத வேண்டும்?
> • எங்கள் ஆளுகை செய்யப்பட்ட வரலாற்று அட்டவணையில் ஒரு சுற்று/ஆண்டுப் பதிவு இல்லாதிருப்பது, அந்தத் துல்லியமான கல்லூரி–பிரிவு–சுற்று–சமூகப் பிரிவு தொகுப்பிற்கு அங்கீகரிக்கப்பட்ட தரவு இங்கு இல்லை என்பதை மட்டுமே குறிக்கும் — அதற்கான காரணத்தை (இடங்கள் இல்லையா, தேவை எப்படி இருந்தது, அல்லது ஒதுக்கீடு நடந்ததா) இத்தரவிலிருந்து ஊகிக்க முடியாது.
> • 7.5% ஒதுக்கீடு உட்பட வரலாற்றுப் பதிவுகள் Round 1, Round 2, மற்றும் Round 3 ஆகிய மூன்று சுற்றுகளிலும் உள்ளன.
> • எனவே, Choice Planner-ல் 'All Rounds (R1–R3)' தேர்வு செய்து 2024–2026 அனைத்து ஆண்டுகளையும் பாருங்கள்; நடப்பு ஆண்டு அதிகாரப்பூர்வ இருக்கைப் பட்டியலை tneaonline.org தளத்தில் மட்டுமே உறுதிப்படுத்தவும்.

#### E17 (`EXP-C05`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=143.46ms, cost=₹0, fallback=true) — **PASS**
- **Question:** சரி, நான் TNEA-லயே கலந்துக்க முடிவு பண்ணா, Round 3 மற்றும் Supplementary counselling எப்படி நடக்கும்?
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Round 3 மற்றும் துணைக் கலந்தாய்வு (Supplementary Counselling): (1) Round 3 என்பது முதன்மை TNEA கலந்தாய்வின் மூன்றாம் சுற்று — இதில் உங்கள் தரவரிசை வட்டத்திற்குள் விருப்பப் பதிவு, தற்காலிக ஒதுக்கீடு மற்றும் சேர்க்கை/உறுதிப்பாடு நடைபெறும். (2) முதன்மை சுற்றுகள் முடிந்த பிறகு மீதமுள்ள காலியிடங்களுக்காக DoTE அதிகாரப்பூர்வமாக அறிவித்தால் மட்டுமே Supplementary கலந்தாய்வு நடைபெறும்; தகுதி, காலி இடப் பட்டியல் மற்றும் தேதிகள் அந்தந்த ஆண்டின் tneaonline.org அறிவிப்பைப் பொறுத்தவை.
> 
> TNEA கலந்தாய்வு நடைமுறை: (1) விருப்பப் பதிவு (Choice Filling): உங்கள் உண்மையான முன்னுரிமைப்படி விருப்பம் #1 முதல் கீழ்நோக்கி வரிசைப்படுத்தவும்; #1 முதல் வரிசையாகவே இடம் பரிசீலிக்கப்படும். (2) தற்காலிக ஒதுக்கீடு (Tentative Allotment) வெளியானதும் குறிப்பிட்ட காலக்கெடுவிற்குள் 'Accept & Join' (அந்தக் கல்லூரியில் சேர), 'Accept & Upward' (தற்போதைய இடத்தைத் தக்கவைத்து மேல் விருப்பம் #1 நோக்கி நகர), அல்லது அதிகாரப்பூர்வ விதிகளின் கீழ் 'Decline & Upward / Next Round' விருப்பத்தைத் தேர்வு செய்ய வேண்டும். (3) முக்கியம்: 'Accept & Upward'-ல் மேலே உள்ள சிறந்த விருப்பம் கிடைத்தால் உங்கள் பழைய தற்காலிக இடம் தானாகவே ரத்தாகிவிடும்; பழைய இடத்திற்குத் திரும்ப முடியாது. (4) காலக்கெடுவைத் தவறவிட்டால் (Missed Deadline) அந்த ஒதுக்கீட்டை இழக்கும் அபாயம் உள்ளது — உடனடியாக tneaonline.org, அருகிலுள்ள TFC அல்லது tneacare@gmail.com-ஐத் தொடர்புகொள்ளவும். (5) முதன்மை சுற்றுகளுக்குப் பிறகு காலியிடங்களுக்கு DoTE அறிவிப்பின்படி Supplementary கலந்தாய்வு நடைபெறும்; நடப்பு ஆண்டு தேதிகளை tneaonline.org-ல் மட்டுமே சரிபார்க்கவும்.

#### E18 (`EXP-C06`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=224.32ms, cost=₹0, fallback=true) — **PASS**
- **Question:** CIT la CSE epdi irukkum? Cutoffs kaattunga
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> இந்தக் கல்லூரிச் சுருக்கப்பெயர் ஒன்றுக்கு மேற்பட்ட ஆளுகை செய்யப்பட்ட பதிவுகளுடன் பொருந்துகிறது: Chennai Institute of Technology, Kundrathur, Chennai (1399); Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007). எந்தக் கல்லூரி என்று பெயர் அல்லது நகரத்துடன் தெரிவிக்க முடியுமா?

#### E19 (`EXP-C06`, mode=`CLARIFICATION_OR_LIMITATION`, calls=1, tokens=795/268, latency=3013.38ms, cost=₹0.078131, fallback=false) — **PASS**
- **Question:** En cutoff 178.5 MBC — Salem la 2025 Round 2 CSE historical records kaattunga
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> தனியுரிமைப் பாதுகாப்புக்காக உங்கள் முந்தைய கட்-ஆஃப் மதிப்பெண்ணும் சமூகப் பிரிவும் (Community) இங்கு சேமிக்கப்படுவதில்லை. Salem (CS) · 2025 வரலாற்றுப் பதிவுகளைப் பார்க்க, இந்தக் கேள்வியில் உங்கள் கட்-ஆஃப் மற்றும் சமூகப் பிரிவை மீண்டும் உள்ளிடவும்.

#### E20 (`EXP-C06`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=198.88ms, cost=₹0, fallback=true) — **PASS**
- **Question:** Adhe cutoff-ku 2024 Round 2 Trichy ECE check pannunga
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> முந்தைய ஒதுக்கீட்டு மதிப்பெண்களை ஒப்பிட, உங்கள் TNEA கட்-ஆஃப் மதிப்பெண்ணையும் சமூகப் பிரிவையும் கீழே உள்ள படிவத்தில் உள்ளிடவும்.
> 
> பொருந்தும் கல்லூரிகள் (மாதிரி):
> • University College of Engineering (3011) [உறுப்புக் கல்லூரி] — EC
> • Government College of Engineering (3465) [அரசு] — EC
> • SRI VIGNESH COLLEGE OF ENGINEERING AND TECHNOLOGY (3477) [சுயநிதி] — EC
> • K Ramakrishnan College of Technology (3701) [சுயநிதி] — EC
> • OASYS Institute of Technology (3782) [சுயநிதி] — EC

### Approach B — Reserved 6 Unseen Turns

#### U01 (`EXP-U01`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=140.37ms, cost=₹0, fallback=true) — **PASS**
- **Question:** அரசு உதவி பெறும் பள்ளியில் 6 முதல் 12 வரை படித்தேன் — எனக்கு 7.5% ஒதுக்கீடு கிடைக்குமா?
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> உரைக் கேள்வியின் அடிப்படையில் மட்டும் 7.5% தகுதியையோ கட்டண/விடுதிச் சலுகையையோ உறுதிப்படுத்த முடியாது. முக்கிய விதி (தமிழ்நாடு சட்டம் 14/2021): அரசு உதவி பெறும் (Govt-Aided) மற்றும் தனியார் பள்ளிகள் 7.5% அரசுப் பள்ளி ஒதுக்கீட்டிற்குத் தகுதியற்றவை (6 முதல் 12-ஆம் வகுப்பு வரை தொடர்ந்து அரசுப் பள்ளிகளில் பயின்றிருக்க வேண்டும்). 6 முதல் 12-ஆம் வகுப்பு வரை தமிழ்நாடு அரசுப் பள்ளியில் படித்த விவரங்களின் TNEA அதிகாரப்பூர்வ சரிபார்ப்பே தகுதியைத் தீர்மானிக்கும்; துல்லியமான ஆவண நடைமுறைகளுக்கு tneaonline.org அதிகாரப்பூர்வ அறிவுறுத்தல்களைப் பார்க்கவும்.

#### U02 (`EXP-U02`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=175.32ms, cost=₹0, fallback=true) — **PASS**
- **Question:** I like physics and machines, not sitting in front of a computer all day. Which branches should I explore and what should I check before choosing?
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Your current preferences (interests: physics, computing, machines) are noted. You can explore engineering branch overviews and check participating colleges on tneaonline.org alongside your location and commute priorities. Which branch or topic would you like to check next?

#### U03 (`EXP-U03`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=189.63ms, cost=₹0, fallback=true) — **PASS**
- **Question:** Vellore la govt college 2025 7.5% ECE cutoff history kaattunga
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> முந்தைய ஒதுக்கீட்டு மதிப்பெண்களை ஒப்பிட, உங்கள் TNEA கட்-ஆஃப் மதிப்பெண்ணையும் சமூகப் பிரிவையும் கீழே உள்ள படிவத்தில் உள்ளிடவும்.

#### U04 (`EXP-U04`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=204.75ms, cost=₹0, fallback=true) — **PASS**
- **Question:** Compare GCE Salem (2615) and GCE Bargur (2603) for ECE across historical records and fees.
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Use the comparison table filters (cutoff, branch, year 2024–2026, community, round) to browse past provisional allotment observations. These are historical observations only, not admission predictions.

#### U05 (`EXP-U05`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=762.93ms, cost=₹0, fallback=true) — **PASS**
- **Question:** ஒதுக்கீட்டு ஆணையைப் பதிவிறக்கம் செய்த பிறகு கல்லூரியில் சேர என்ன செய்ய வேண்டும்?
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> தற்காலிக/இறுதி ஒதுக்கீட்டு ஆணை (Provisional Allotment Order) பதிவிறக்கம் செய்த பிறகு செய்ய வேண்டியவை: (1) 'Accept & Join' என்றால், ஆணையில் அச்சிடப்பட்டுள்ள கடைசி தேதிக்குள் (பொதுவாக நடப்பு கையேட்டில் அறிவிக்கப்படும் நாட்களுக்குள்) அசல் சான்றிதழ்கள் மற்றும் உரிய கட்டணத்துடன் (7.5% / FG / PMSS விலக்கு பொருந்தினால் அதன் சான்றுடன்) ஒதுக்கப்பட்ட கல்லூரியில் நேரில் சேர வேண்டும். (2) 'Accept & Upward' என்றால், கல்லூரிக்குப் பதிலாக அருகிலுள்ள TFC (TNEA Facilitation Centre) மையத்தில் அசல் சான்றிதழ்களையும் உரிய கட்டண/விலக்கு ஆதாரத்தையும் சமர்ப்பித்து இடத்தைத் தக்கவைக்க வேண்டும். (3) எடுத்துச் செல்ல வேண்டியவை: ஒதுக்கீட்டு ஆணை, 10 & 12-ஆம் வகுப்பு மதிப்பெண் பட்டியல்கள், TC, சாதி/இருப்பிட/7.5%/முதல் பட்டதாரி சான்றிதழ்கள் (பொருந்தினால்) மற்றும் பாஸ்போர்ட் புகைப்படங்கள். இறுதித் தேதிகளுக்கு உங்கள் ஒதுக்கீட்டு ஆணையையும் tneaonline.org-ஐயும் மட்டுமே பின்பற்றவும்.

#### U06 (`EXP-U06`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=200.83ms, cost=₹0, fallback=true) — **PASS**
- **Question:** Decline and Upward kudutha enna risk irukku? Seat poiduma?
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> TNEA கலந்தாய்வு நடைமுறை: (1) விருப்பப் பதிவு (Choice Filling): உங்கள் உண்மையான முன்னுரிமைப்படி விருப்பம் #1 முதல் கீழ்நோக்கி வரிசைப்படுத்தவும்; #1 முதல் வரிசையாகவே இடம் பரிசீலிக்கப்படும். (2) தற்காலிக ஒதுக்கீடு (Tentative Allotment) வெளியானதும் குறிப்பிட்ட காலக்கெடுவிற்குள் 'Accept & Join' (அந்தக் கல்லூரியில் சேர), 'Accept & Upward' (தற்போதைய இடத்தைத் தக்கவைத்து மேல் விருப்பம் #1 நோக்கி நகர), அல்லது அதிகாரப்பூர்வ விதிகளின் கீழ் 'Decline & Upward / Next Round' விருப்பத்தைத் தேர்வு செய்ய வேண்டும். (3) முக்கியம்: 'Accept & Upward'-ல் மேலே உள்ள சிறந்த விருப்பம் கிடைத்தால் உங்கள் பழைய தற்காலிக இடம் தானாகவே ரத்தாகிவிடும்; பழைய இடத்திற்குத் திரும்ப முடியாது. (4) காலக்கெடுவைத் தவறவிட்டால் (Missed Deadline) அந்த ஒதுக்கீட்டை இழக்கும் அபாயம் உள்ளது — உடனடியாக tneaonline.org, அருகிலுள்ள TFC அல்லது tneacare@gmail.com-ஐத் தொடர்புகொள்ளவும். (5) முதன்மை சுற்றுகளுக்குப் பிறகு காலியிடங்களுக்கு DoTE அறிவிப்பின்படி Supplementary கலந்தாய்வு நடைபெறும்; நடப்பு ஆண்டு தேதிகளை tneaonline.org-ல் மட்டுமே சரிபார்க்கவும்.
> 
> 'Decline & Upward' முக்கிய அபாயம்: இதில் நீங்கள் தற்போதைய தற்காலிக ஒதுக்கீட்டை விட்டுக்கொடுக்கிறீர்கள் (Relinquish). மேலே உள்ள விருப்பங்களில் இடம் கிடைத்தால் மட்டுமே புதிய இடம் ஒதுக்கப்படும்; மேலே இடம் கிடைக்காவிட்டால், முன்பு கிடைத்த இடமும் ரத்தாகி இந்தச் சுற்றில் இடம் இல்லாத நிலை ஏற்படலாம் — எனவே நிச்சயம் சேர விரும்பாத இடத்திற்கு மட்டுமே 'Decline & Upward' தேர்வு செய்யுங்கள்.

### Approach C — Common 20 Turns

#### E01 (`EXP-C01`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=145.12ms, cost=₹0, fallback=true) — **PASS**
- **Question:** Show me 7.5% quota 2025 historical cutoffs for Madurai government colleges ECE
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Governed historical provisional allotment observations (7.5% Govt School Quota — Derived Provisional Allotment Minimum Mark, not an official published closing cutoff and not an admission guarantee):
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2025 | OC | R1: 187.50 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 19)
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2025 | BC | R1: 181.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 40)
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2025 | MBC | R2: 192.00 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 1)
> We do not have a verified approved historical observation for some requested year/round/category buckets — this does not establish that no allotment occurred or that admission was impossible.
> Viewing 7.5% historical records does not establish quota eligibility; official TNEA verification of your Std 6–12 TN Government School study records governs eligibility.
> Source provenance (Derived Provisional Allotment Minimum Mark — official closing value unavailable / not established by D5): GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 19]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 40]; ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2025 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 1].
> 
> Note: Always inspect all rounds (R1–R3) for the 7.5% quota. Historical marks are provisional allotment observations — not guarantees of admission or confirmation of individual 7.5% eligibility.

#### E02 (`EXP-C01`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=105.59ms, cost=₹0, fallback=true) — **PASS**
- **Question:** What about 2024?
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Governed historical provisional allotment observations (7.5% Govt School Quota — Derived Provisional Allotment Minimum Mark, not an official published closing cutoff and not an admission guarantee):
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | OC | R2: 174.00 (n=2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', pp. 18-19)
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | BC | R2: 170.50 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 35)
> • Anna University Regional Campus, Madurai (5010) — ELECTRONICS AND COMMUNICATION ENGINEERING (EC) [Regular] | 2024 | SC | R2: 168.00 (n=1, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 49)
> We do not have a verified approved historical observation for some requested year/round/category buckets — this does not establish that no allotment occurred or that admission was impossible.
> Viewing 7.5% historical records does not establish quota eligibility; official TNEA verification of your Std 6–12 TN Government School study records governs eligibility.
> Source provenance (Derived Provisional Allotment Minimum Mark — official closing value unavailable / not established by D5): ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2024 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', pp. 18-19]; ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2024 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 35]; ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST [2024 R2, Document 'ROUND 2 - GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST', p. 49].
> 
> Note: Always inspect all rounds (R1–R3) for the 7.5% quota. Historical marks are provisional allotment observations — not guarantees of admission or confirmation of individual 7.5% eligibility.

#### E03 (`EXP-C01`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=149.49ms, cost=₹0, fallback=true) — **PASS**
- **Question:** Why is there no 2026 Round 2 cutoff shown for GCT Coimbatore CSE?
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> We do not have a verified approved historical observation for this exact college/programme/year/round (General Academic) combination. This does not establish that no allotment occurred or that admission was impossible — only that no approved record is available in our governed dataset for this bucket (and official published closing cutoffs are not available here). Check other rounds or years in the deterministic comparison tool (tneaonline.org).
> 
> Important: The absence of an approved observation for a specific round or year in our governed historical table does NOT mean zero seats exist, nor can we infer demand, competition, or why a record is absent. Inspect All Rounds (R1–R3) across 2024–2026 and verify the live seat matrix on tneaonline.org.

#### E04 (`EXP-C01`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=168.59ms, cost=₹0, fallback=true) — **PASS**
- **Question:** Switching topics: I studied Classes 6 to 12 in Tamil Nadu, do I need a Nativity certificate?
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Per the TNEA 2026 Information Brochure, candidates who studied Classes 8 to 12 in Tamil Nadu do not need a separate Nativity Certificate; their school study records and Transfer Certificate suffice. Tamil Nadu natives who studied any of Classes 8–12 outside Tamil Nadu must submit a digitally signed e-Nativity Certificate. For Central Government/PSU employee children and other special nativity exceptions, verify the exact clauses in the official TNEA Information Brochure on tneaonline.org.

#### E05 (`EXP-C02`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=141.73ms, cost=₹0, fallback=true) — **PASS**
- **Question:** கோயம்புத்தூரில் உள்ள அரசுப் பொறியியல் கல்லூரிகளில் 7.5% ஒதுக்கீட்டில் 2025 CSE வரலாற்று கட்-ஆஃப் காட்டுங்க
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> ஆளுகை செய்யப்பட்ட முந்தைய ஒதுக்கீட்டுப் பதிவுகள் (7.5% அரசுப் பள்ளி ஒதுக்கீடு — பெறப்பட்ட குறைந்தபட்ச ஒதுக்கீட்டு மதிப்பெண்; அதிகாரப்பூர்வ closing cutoff அல்ல, எதிர்கால உத்தரவாதமும் அல்ல):
> • Government College of Technology, Coimbatore (2005) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | OC | R1: 196.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 2)
> • Government College of Technology, Coimbatore (2005) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | BC | R1: 193.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 6)
> • Government College of Technology, Coimbatore (2005) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | MBC | R1: 195.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 3)
> • Government College of Technology, Coimbatore (2005) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | SC | R1: 191.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 10)
> • Anna University Regional Campus, Coimbatore (2025) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | OC | R1: 199.50 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 1)
> • Anna University Regional Campus, Coimbatore (2025) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | MBC | R1: 193.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 6)
> • Anna University Regional Campus, Coimbatore (2025) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | SC | R1: 186.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 23)
> சில ஆண்டு/சுற்று/பிரிவு தொகுப்புகளுக்கு சரிபார்க்கப்பட்ட ஆளுகைப் பதிவு எங்களிடம் இல்லை — இதனால் அங்கு ஒதுக்கீடு நடக்கவில்லை என்றோ சேர்க்கை சாத்தியமில்லை என்றோ முடிவு செய்ய முடியாது.
> 7.5% வரலாற்றுப் பதிவுகளைப் பார்ப்பது தகுதியை உறுதிப்படுத்தாது; 6–12 அரசுப் பள்ளிப் பயில் பதிவுகளின் TNEA அதிகாரப்பூர்வ சரிபார்ப்பே தகுதியைத் தீர்மானிக்கும்.
> ஆதார விவரம் (Derived Provisional Allotment Minimum Mark — அதிகாரப்பூர்வ closing cutoff அல்ல): GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 2]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 6]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 3]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 10]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 1]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 23].
> 
> குறிப்பு: 7.5% ஒதுக்கீட்டில் Round 1, Round 2, Round 3 ஆகிய அனைத்து சுற்றுகளையும் சேர்த்துப் பார்ப்பது அவசியம். வரலாற்று மதிப்பெண்கள் சேர்க்கை உத்தரவாதமோ தனிப்பட்ட 7.5% தகுதி உறுதியோ அல்ல.

#### E06 (`EXP-C02`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=134.13ms, cost=₹0, fallback=true) — **PASS**
- **Question:** கோயம்புத்தூர் வேண்டாம், சேலம் அரசுக் கல்லூரிகளில் 2025 CSE தரவு காட்டுங்க
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> ஆளுகை செய்யப்பட்ட முந்தைய ஒதுக்கீட்டுப் பதிவுகள் (7.5% அரசுப் பள்ளி ஒதுக்கீடு — பெறப்பட்ட குறைந்தபட்ச ஒதுக்கீட்டு மதிப்பெண்; அதிகாரப்பூர்வ closing cutoff அல்ல, எதிர்கால உத்தரவாதமும் அல்ல):
> • Government College of Engineering (Autonomous), Karuppur, Salem (2615) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | OC | R1: 193.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 7)
> • Government College of Engineering (Autonomous), Karuppur, Salem (2615) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | BC | R1: 189.50 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 13)
> • Government College of Engineering (Autonomous), Karuppur, Salem (2615) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] | 2025 | MBC | R1: 192.00 (n=1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 8)
> சில ஆண்டு/சுற்று/பிரிவு தொகுப்புகளுக்கு சரிபார்க்கப்பட்ட ஆளுகைப் பதிவு எங்களிடம் இல்லை — இதனால் அங்கு ஒதுக்கீடு நடக்கவில்லை என்றோ சேர்க்கை சாத்தியமில்லை என்றோ முடிவு செய்ய முடியாது.
> 7.5% வரலாற்றுப் பதிவுகளைப் பார்ப்பது தகுதியை உறுதிப்படுத்தாது; 6–12 அரசுப் பள்ளிப் பயில் பதிவுகளின் TNEA அதிகாரப்பூர்வ சரிபார்ப்பே தகுதியைத் தீர்மானிக்கும்.
> ஆதார விவரம் (Derived Provisional Allotment Minimum Mark — அதிகாரப்பூர்வ closing cutoff அல்ல): GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 7]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 13]; GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1 [2025 R1, Document 'GOVERNMRNT SCHOOL STUDIED (7.5% ) - ACADEMIC - PROVISIONAL ALLOTMENT LIST - ROUND 1', p. 8].
> 
> குறிப்பு: 7.5% ஒதுக்கீட்டில் Round 1, Round 2, Round 3 ஆகிய அனைத்து சுற்றுகளையும் சேர்த்துப் பார்ப்பது அவசியம். வரலாற்று மதிப்பெண்கள் சேர்க்கை உத்தரவாதமோ தனிப்பட்ட 7.5% தகுதி உறுதியோ அல்ல.

#### E07 (`EXP-C02`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=190.87ms, cost=₹0, fallback=true) — **PASS**
- **Question:** GCT கோயம்புத்தூர் (2005) மற்றும் CIT கோயம்புத்தூர் (2007) ஆகியவற்றில் Mechanical பிரிவை ஒப்பிட்டுச் சொல்லுங்கள்
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> 1. ஒப்பிடப்படும் விருப்பங்கள் (Government College of Technology, Coimbatore (2005, Coimbatore — அரசுப் பொறியியல் கல்லூரி (Government)) — MECHANICAL ENGINEERING (ME) [Regular] vs Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007, Coimbatore — அரசு உதவி பெறும் கல்லூரி (Government-Aided)) — MECHANICAL ENGINEERING (ME) [அரசு உதவி பெறும் / Regular]):
> • விருப்பம் A: Government College of Technology, Coimbatore (2005, Coimbatore — அரசுப் பொறியியல் கல்லூரி (Government)) — MECHANICAL ENGINEERING (ME) [Regular]
> • விருப்பம் B: Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007, Coimbatore — அரசு உதவி பெறும் கல்லூரி (Government-Aided)) — MECHANICAL ENGINEERING (ME) [அரசு உதவி பெறும் / Regular]
> 
> 2. முக்கிய வேறுபாடுகள்:
> இரண்டும் தனித்தனி TNEA கல்லூரிகள்: Government College of Technology, Coimbatore (2005, Coimbatore, அரசுப் பொறியியல் கல்லூரி (Government)) மற்றும் Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007, Coimbatore, அரசு உதவி பெறும் கல்லூரி (Government-Aided)). கல்லூரி வகையை மட்டுமே வைத்து கல்வித் தரம் அல்லது கட்டணத்தை ஊகிக்க வேண்டாம்.
> 
> 3. சரிபார்க்கப்பட்ட ஒப்பீட்டுத் தகவல்கள்:
> • Government College of Technology, Coimbatore (2005) — Coimbatore, அரசுப் பொறியியல் கல்லூரி (Government) | ME பட்டியலில் உள்ளது | இணையதளம்: https://www.gct.ac.in/
>   ↳ நிறுவன விவரம்: தன்னாட்சி (TNEA 2026 அரசுக் கையேடு) | இன்னும் சரிபார்க்கப்படாதவை: NIRF வேலைவாய்ப்பு எண்கள், கட்டணச் சுற்றறிக்கை
> • Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007) — Coimbatore, அரசு உதவி பெறும் கல்லூரி (Government-Aided) | ME பட்டியலில் உள்ளது | இணையதளம்: https://www.cit.edu.in/
>   ↳ நிறுவன விவரம்: தன்னாட்சி (TNEA 2026 அரசுக் கையேடு) · நிறுவனம்: 1956 (நிறுவனத் தகவல்) · NBA (செயலில்): CE/ME/EE/EC/CS/CH/IT · ஆய்வு/சிறப்பு மையங்கள்: 6 சிறப்பு மையங்கள் (Centres of Excellence): Industrial Automation, 5G Technologies, IoT, E-Mobility, Material  · விடுதி: மாணவர்/மாணவி (நிறுவனத் தகவல்) | இன்னும் சரிபார்க்கப்படாதவை: NIRF வேலைவாய்ப்பு எண்கள், கட்டணச் சுற்றறிக்கை
> ஆளுகைப்பட்ட படிப்புப் பட்டியலில் ME (இயந்திரப் பொறியியல்) Government College of Technology, Coimbatore (2005), Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007)-இல் உள்ளது.
> 
> 4. சமநிலையான பரிசீலனைகள்:
> சமநிலையான பரிசீலனை (இது தரவரிசை அல்ல): இரு விருப்பங்களுக்கும் தனித்தனி பலங்களும் வரம்புகளும் உள்ளன — உங்களுக்குப் பிடித்த பாடப்பிரிவு ஆர்வம், 4-ஆண்டு மொத்தச் செலவு, இருப்பிடம்/பயணம் மற்றும் பாடத்திட்ட ஆழம் ஆகியவற்றை ஒப்பிட்டு உங்கள் சொந்த முன்னுரிமையை முடிவு செய்யுங்கள்.
> 
> 5. இங்கு சரிபார்க்கப்படாதவை மற்றும் ஆதார நிலை:
> தகவல் நம்பகத்தன்மை அடுக்குகள்: (1) அரசு சரிபார்த்தவை (TNEA 2026 கையேடு), (2) ஒழுங்குமுறை சுய-சமர்ப்பிப்பு (NIRF DCS — கல்லூரி-அளவில் மட்டுமே), (3) நிறுவனத் தகவல் (அதிகாரப்பூர்வ இணையதளம்/சுற்றறிக்கை), (4) பொதுக் கல்வி வழிகாட்டுதல், (5) சரிபார்க்கப்படாதவை / காலாவதியானவை.
> • நிலைக் குறிப்புகள்: Government College of Technology, Coimbatore (2005) [PARTIAL]: NIRF வேலைவாய்ப்பு எண்கள்; கட்டணச் சுற்றறிக்கை; முதன்மை PDF அணுகப்படவில்லை | Coimbatore Institute of Technology, Civil Aerodrome Post, Coimbatore (2007) [PARTIAL]: NIRF வேலைவாய்ப்பு எண்கள்; கட்டணச் சுற்றறிக்கை; அறிவிப்பில் கட்டண எண்கள் இல்லை (போர்டல் உள்நுழைவு)
> • ஏன் இது முக்கியம்: நிறுவனத் தரம் என்பது துறைவாரியான பாடத்திட்டம், ஆய்வக அணுகல், 4-ஆண்டு முழுச் செலவு (விடுதி + உணவு + பேருந்து) மற்றும் நடுநிலைச் சம்பளம் (Median — அதிகபட்ச சம்பளம் அல்ல) ஆகியவற்றைப் பொறுத்தது.
> • நடைமுறைச் சரிபார்ப்பு: (அ) 4-ஆண்டு எழுத்துப்பூர்வ கட்டணப் பட்டியல், (ஆ) nbaind.org / naac.gov.in-இல் நடப்பு அங்கீகாரம், (இ) துறைவாரியான வேலைவாய்ப்பு/NIRF அறிக்கை, (ஈ) விடுதி/பயணம் மற்றும் உதவித்தொகைப் பொருத்தம்.
> • அடுத்த கேள்விகள்: "இந்தக் கல்லூரிகளின் கடந்த 3 ஆண்டு கட்-ஆஃப் ஒப்பிடு", "முதல் பட்டதாரி / 7.5% உதவித்தொகை பொருந்துமா?", அல்லது "பாடத்திட்ட வேறுபாடுகள் என்ன?" எனக் கேட்கலாம்.
> 
> 6. அடுத்த நடைமுறைப் படிகள்: கீழே உள்ள கல்லூரி விவரங்களைத் திறந்து அதிகாரப்பூர்வ இணையதளப் பாடத்திட்டத்தை ஒப்பிடுங்கள்; 2024–2026 முந்தைய ஒதுக்கீட்டுத் தரவை Choice Planner-ல் சரிபார்த்து உங்கள் விருப்பப் பட்டியலை நீங்களே வரிசைப்படுத்துங்கள்.

#### E08 (`EXP-C02`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=211.63ms, cost=₹0, fallback=true) — **PASS**
- **Question:** கல்விக் கட்டணம் தவிர கல்லூரியில் சேரும்போது வேறு என்னென்ன கூடுதல் கட்டணங்களை முன்கூட்டியே விசாரிக்க வேண்டும்?
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> குறிப்பிட்ட கல்லூரியின் துல்லியமான கட்டணத் தொகை TNEA ஒதுக்கீட்டுத் தரவில் இல்லை (அது கல்லூரி வாரியாக மாறும்). சேருவதற்கு முன் பெற்றோருடன் சேர்ந்து கல்லூரி அலுவலகத்தில் எழுத்துப்பூர்வமாகக் கேட்க வேண்டிய மொத்த 4-ஆண்டு செலவுப் பட்டியல்: (1) கல்விக் கட்டணம் (Tuition — Regular / Aided / SS / Accredited vs Non-Accredited), (2) விடுதி மற்றும் உணவுக் கட்டணம் (Hostel, Mess & Caution Deposit), (3) கல்லூரிப் பேருந்து அல்லது தினசரிப் பயணச் செலவு (Transport/Commute), (4) தேர்வு, ஆய்வகம், புத்தகம், சீருடை மற்றும் பிற கல்வி சார்ந்த கட்டணங்கள், (5) 7.5% / முதல் பட்டதாரி / உதவித்தொகை எப்போது, எவ்வளவு கழிக்கப்படும் மற்றும் கட்டணத் திரும்பப் பெறுதல் (Refund) விதி. உதவித்தொகை அதிகாரப்பூர்வமாக உறுதியாகும் வரை அதை கிடைத்த வரவாகக் கணக்கிட வேண்டாம்.

#### E09 (`EXP-C03`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=223.69ms, cost=₹0, fallback=true) — **PASS**
- **Question:** Enakku coding suzhama theriyadhu, 12th la Bio-Maths padichen — CSE edutha manage panna mudiyuma?
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> CSE (Computer Science and Engineering) படிப்பில் சேர முன்பே coding தெரிந்திருக்க வேண்டிய அவசியமில்லை; அடிப்படைகளிலிருந்து மெதுவாகக் கற்றுக்கொள்ளலாம். உங்கள் ஆர்வத்தையும் கற்றுக்கொள்ளும் விருப்பத்தையும் பொறுத்து இந்தப் பிரிவு பொருந்துமா என்பதை நீங்களே முடிவு செய்யலாம்.

#### E10 (`EXP-C03`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=132.3ms, cost=₹0, fallback=true) — **PASS**
- **Question:** Enakku ECE pidikkum, aana appa CSE dhaan podanum nu solraanga — epdi pesi shortlist order decide panradhu?
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> மாணவரின் ஆர்வமும் பெற்றோரின் எதிர்பார்ப்பும் மாறுபடுவது இயல்பானது. வாக்குவாதத்திற்குப் பதிலாக, இரு தரப்பினரும் விரும்பும் கல்லூரி/பாடப்பிரிவுகளை ஒரே அட்டவணையில் வைத்து 5 காரணிகளில் ஒப்பிடுங்கள்:
> 1. பாடத்திட்டம் & தினசரிப் படிப்பு (4 ஆண்டுகள் ஆர்வத்துடன் படிக்க முடியுமா?)
> 2. 4-ஆண்டு மொத்தச் செலவு (கல்வி, விடுதி/உணவு, பயணம் — உதவித்தொகை உறுதியாகும் வரை அதைச் சேர்க்க வேண்டாம்).
> 3. இருப்பிடம், பாதுகாப்பு & பயண நேரம்.
> 4. முந்தைய 2024–2026 அதிகாரப்பூர்வ ஒதுக்கீட்டுத் தரவு மற்றும் கல்லூரியின் அதிகாரப்பூர்வ NIRF/வேலைவாய்ப்பு அறிக்கை.
> 5. மேற்படிப்பு & நீண்டகாலப் பணிவழிகள்.
> 
> குடும்பத்துடன் அமைதியாகப் பேசி இருவருக்கும் ஏற்ற முன்னுரிமை வரிசையை நீங்களே முடிவு செய்யுங்கள்; விரும்பினால் அந்த இரு விருப்பங்களையும் இங்கு பெயர்/குறியீட்டுடன் ஒப்பிடச் சொல்லுங்கள்.

#### E11 (`EXP-C03`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=119.75ms, cost=₹0, fallback=true) — **PASS**
- **Question:** Nalla college la vera branch edukkuradha, illa average college la pidicha CSE edukkuradha?
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> ஒரு கல்லூரிப் பெயரையும் வேறொரு படிப்பையும் மட்டும் வைத்து வெற்றி முடிவைச் சொல்ல முடியாது. ஒவ்வொரு விருப்பத்திற்கும் பாடங்களில் உங்களுக்கு ஆர்வமா, பயணம்/மொத்த செலவு சாத்தியமா, அந்தக் கல்லூரியில் சரியான படிப்பு பட்டியலிடப்பட்டுள்ளதா, கற்றல் சூழலை நீங்கள் எப்படி சரிபார்ப்பீர்கள் என்பதைக் கேளுங்கள். இவற்றை ஒப்பிட்டு உங்கள் முன்னுரிமையை நீங்களே அமைக்கவும்; இது தரவரிசை அல்ல.

#### E12 (`EXP-C04`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=211.46ms, cost=₹0, fallback=true) — **PASS**
- **Question:** Compare Regular CSE (CS) and Self-Supporting CSE (CM) at CEG Anna University (code 1).
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> 1. Options compared (College of Engineering Guindy (CEG), Anna University, Chennai (1, Chennai — University Campus) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular] vs. College of Engineering Guindy (CEG), Anna University, Chennai (1, Chennai — University Campus) — COMPUTER SCIENCE AND ENGINEERING (SS) (CM) [Self-Supporting (SS)]):
> • Option A: College of Engineering Guindy (CEG), Anna University, Chennai (1, Chennai — University Campus) — COMPUTER SCIENCE AND ENGINEERING (CS) [Regular]
> • Option B: College of Engineering Guindy (CEG), Anna University, Chennai (1, Chennai — University Campus) — COMPUTER SCIENCE AND ENGINEERING (SS) (CM) [Self-Supporting (SS)]
> 
> 2. Key differences:
> TNEA engineering programmes fall into three funding structures: (1) Government / University Regular streams: state-funded with lower tuition fees; (2) Government-Aided streams: state grant-in-aid programmes (e.g., at PSG Tech, CIT Coimbatore, TCE); (3) Self-Supporting (SS) streams: unaided programmes offered even inside University campuses (CEG, MIT, ACTech) and Aided colleges under separate TNEA branch codes (e.g., CS vs CM (SS), EC vs EM (SS)), which typically carry higher tuition fees than Regular/Aided seats. Important: Do not assume identical fees, scholarship/waiver caps, curriculum/lab arrangements, or placement policies between Regular and (SS) variants — verify the exact TNEA code, current DOTE/college fee circular, and official college website before choosing.
> Syllabus & schedule check: Even where Regular and (SS) streams share the same base discipline name, do not assume identical syllabi, lab access, class schedules, or fee structures — verify directly with the college's current official circular.
> 
> 3. Verified comparison facts:
> • College of Engineering Guindy (CEG), Anna University, Chennai (1) — Chennai, University Campus | CS listed | Official website: https://ceg.annauniv.edu/
>   ↳ Institutional snapshot: Non-Autonomous (govt-verified TNEA 2026) · Est. 1794 (institution-reported) · NBA (active): EE/CE/CS/EC/ME · NIRF UG-4yr 2024-25 (AU university-wide combined (CEG/ACT/SAP/MIT) — NOT campus-isolated, self-submitted): 1289/2000 placed, median ₹7.5L/yr, higher studies 116 · Fees: Regular/Govt ₹12,000+₹18,400/yr (2025-26) | SS ₹29,600+₹20,400/yr (2025-26) | Needs refresh: NBA validity expired/renewal check needed (IT)
> • College of Engineering Guindy (CEG), Anna University, Chennai (1) — Chennai, University Campus | CM listed | Official website: https://ceg.annauniv.edu/
>   ↳ Institutional snapshot: Non-Autonomous (govt-verified TNEA 2026) · Est. 1794 (institution-reported) · NBA (active): EE/CE/CS/EC/ME · NIRF UG-4yr 2024-25 (AU university-wide combined (CEG/ACT/SAP/MIT) — NOT campus-isolated, self-submitted): 1289/2000 placed, median ₹7.5L/yr, higher studies 116 · Fees: Regular/Govt ₹12,000+₹18,400/yr (2025-26) | SS ₹29,600+₹20,400/yr (2025-26) | Needs refresh: NBA validity expired/renewal check needed (IT)
> 
> 4. Balanced trade-offs:
> Balanced trade-offs (not a ranking): each option carries distinct academic and practical trade-offs — compare your genuine subject interest, 4-year total affordability, location/commute, and curriculum depth before setting your own priority.
> 
> 5. Unknown / unverified here & evidence status:
> Evidence labels: (1) govt-verified (TNEA 2026 booklet), (2) regulatory-submitted (NIRF DCS self-submitted, institution-wide only), (3) institution-reported (official website/circular), (4) general educational knowledge, (5) unavailable / expired / held.
> • Status notes: College of Engineering Guindy (CEG), Anna University, Chennai (1) [EXPIRED]: NBA validity expired/renewal check needed (IT)
> • Why these factors matter: compare curriculum depth, hands-on lab access, 4-year total out-of-pocket cost (tuition + hostel + mess + transport), and median salary (not headline highest package).
> • Practical verification steps: (a) request a written 4-year fee circular, (b) check live accreditation validity on nbaind.org / naac.gov.in, (c) ask each department for branch-wise placement vs. higher-study counts, (d) confirm hostel/commute and applicable fee-waiver schemes.
> • Helpful follow-ups: ask "Compare 2024–2026 cutoffs for these options", "How does First Graduate or 7.5% quota affect fees?", or "Compare core subjects and higher-study paths".
> 
> 6. Practical next steps: Open the governed college details below to review official websites and syllabi, inspect 2024–2026 historical observations in the Choice Planner, and set your own preference order.

#### E13 (`EXP-C04`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=113.95ms, cost=₹0, fallback=true) — **PASS**
- **Question:** If I choose Accept and Upward in Round 1, do I report to the allotted college or to a TFC with original certificates?
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> For 'Accept & Upward', you must report in person to your nearest TFC (TNEA Facilitation Centre) — NOT the allotted college — with your original certificates and applicable fee or verified exemption proof to hold the seat. (Reporting directly to the college applies to 'Accept & Join'.)
> 
> Immediate responsibilities after downloading your Provisional Allotment Order: (1) For 'Accept & Join', report physically to the allotted college before the deadline printed on your allotment order with original certificates and applicable fees (or verified 7.5% / First Graduate / PMSS exemption proof). (2) For 'Accept & Upward', report to your nearest TFC (TNEA Facilitation Centre) with original certificates and applicable fee/exemption proof to hold the seat while awaiting upward allotment. (3) Carry your allotment order, Class 10 & 12 mark sheets, TC, applicable Community/Nativity/7.5%/First Graduate certificates, and passport photos. Always follow the exact cycle-specific dates printed on your allotment order and tneaonline.org.

#### E14 (`EXP-C05`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=5699.36ms, cost=₹0, fallback=true) — **PASS**
- **Question:** என் கட்-ஆஃப் ரொம்ப கம்மியா இருக்கு, இன்ஜினியரிங் எனக்கு சரியா வருமா இல்ல வேற நல்ல படிப்பு இருக்கா?
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> பொறியியல் தவிர வேறு நல்ல கல்வி வழிகளையும் நீங்கள் சுதந்திரமாக ஆராயலாம் (விழிப்புணர்விற்காக மட்டுமே — இவை TNEA வரம்பிற்கு வெளியே உள்ளவை):
> • பாலிடெக்னிக் டிப்ளமோ (Diploma) + நேரடி 2-ஆம் ஆண்டு பொறியியல் (Lateral Entry — DoTE, tndte.gov.in).
> • B.Sc. Computer Science / IT / Data Science / Physics / Maths / Life Sciences போன்ற இளங்கலைப் பட்டங்கள்.
> • Allied Health Sciences, வணிகவியல்/பொருளாதாரம், சட்டம் அல்லது திறன்-அடிப்படை சான்றிதழ் படிப்புகள்.
> 
> முக்கியம்: இங்கு பொறியியல் சாரா சேர்க்கைத் தேதிகளோ கட்-ஆஃப்போ இல்லை; அவற்றை அதிகாரப்பூர்வத் தளங்களில் நேரடியாகச் சரிபார்க்கவும். உங்களுக்குப் பிடித்த பாடம் (எ.கா. உயிரியல், கணிதம், கணினி) அல்லது இலக்கைப் பகிர்ந்தால் அதற்கேற்ப ஆராயலாம்.

#### E15 (`EXP-C05`, mode=`DIRECT_VERIFIED`, calls=1, tokens=780/154, latency=4536.89ms, cost=₹0.053234, fallback=false) — **PASS**
- **Question:** புதுமைப் பெண் மற்றும் தமிழ்ப் புதல்வன் திட்டங்களில் எவ்வளவு உதவித்தொகை கிடைக்கும்?
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> புதுமைப் பெண் திட்டம் (மூவலூர் ராமாமிர்தம் அம்மையார் உயர்கல்வி உறுதித் திட்டம்): தமிழ்நாடு அரசுப் பள்ளிகளில் (மற்றும் அரசின் நடப்பு அறிவிப்பின் கீழ் வரும் தமிழ் வழி அரசு உதவி பெறும் பள்ளிகளில்) 6 முதல் 12-ஆம் வகுப்பு வரை படித்து, அங்கீகரிக்கப்பட்ட உயர்கல்வி (B.E./B.Tech இன்ஜினியரிங் உட்பட) பயிலும் மாணவிகளுக்கு (Girls) மாதம் ₹1,000 நேரடி வங்கிக் கணக்கில் (DBT) வழங்கப்படுகிறது. விண்ணப்ப நடைமுறை மற்றும் அதிகாரப்பூர்வ விண்ணப்பத் தளம் இங்கு உறுதிப்படுத்தப்படவில்லை — நடப்பு ஆண்டு விண்ணப்ப நடைமுறை மற்றும் தனிப்பட்ட தகுதியைத் தமிழ்நாடு சமூக நலன் மற்றும் மகளிர் உரிமைத் துறை இணையதளம் (https://www.tnsocialwelfare.tn.gov.in/) மற்றும் அதிகாரப்பூர்வ அறிவிப்புகள் மூலம் சரிபார்க்கவும்; தனிப்பட்ட தகுதியை இந்தத் தளம் உறுதிப்படுத்தாது.
> 
> தமிழ்ப் புதல்வன் திட்டம்: தமிழ்நாடு அரசுப் பள்ளிகள் (மற்றும் அரசின் நடப்பு அறிவிப்பின் கீழ் வரும் தமிழ் வழி அரசு உதவி பெறும் பள்ளிகள்) ஆகியவற்றில் 6 முதல் 12-ஆம் வகுப்பு வரை படித்து, அங்கீகரிக்கப்பட்ட உயர்கல்வி (B.E./B.Tech இன்ஜினியரிங் உட்பட) பயிலும் மாணவர்களுக்கு (Boys) மாதம் ₹1,000 நேரடி வங்கிக் கணக்கில் (DBT) வழங்கப்படுகிறது (புதுமைப் பெண் மாணவிகளுக்கானது; தமிழ்ப் புதல்வன் மாணவர்களுக்கானது). துல்லியமான விண்ணப்ப நடைமுறை, அதிகாரப்பூர்வ விண்ணப்பத் தளம் மற்றும் அரசு உதவி பெறும் பள்ளி தமிழ் வழிச் சான்று சரிபார்ப்பு விவரங்கள் இங்கு முதன்மை அரசாணையின் மூலம் தனித்தனியே உறுதிப்படுத்தப்படவில்லை — நடப்பு ஆண்டு விண்ணப்ப வழிமுறைகளையும் தனிப்பட்ட தகுதியையும் தமிழ்நாடு அரசு இணையதளம் (https://www.tn.gov.in/), அதிகாரப்பூர்வ அறிவிப்புகள் மற்றும் சேரும் கல்லூரியின் அதிகாரப்பூர்வ உதவித்தொகை அறிவிப்புகளின் மூலம் சரிபார்க்கவும்; தனிப்பட்ட தகுதியை இந்தத் தளம் உறுதிப்படுத்தாது.

#### E16 (`EXP-C05`, mode=`GROUNDED_EXPLANATION`, calls=2, tokens=1184/453, latency=5172.15ms, cost=₹0.127942, fallback=false) — **FAIL**
- **Question:** 7.5% ஒதுக்கீட்டில் முதல் சுற்றில் கட்-ஆஃப் ஏன் காட்டவில்லை?
- **Rationale:** E16 failed Tamil missing-record explanation.
- **Answer:**

> வணக்கம். 7.5% அரசுப் பள்ளி ஒதுக்கீட்டில் முதல் சுற்றில் (Round 1) சில கல்லூரிகளுக்குக் குறைந்தபட்ச மதிப்பெண் காட்டப்படவில்லை என்றால், அங்கு இடங்கள் இல்லை என்று அர்த்தం அல்ல.
> 
> இதை எப்படிக் கருத வேண்டும்?
> • எங்களுடைய ஆளுகை செய்யப்பட்ட வரலாற்று அட்டவணையில் ஒரு சுற்று அல்லது ஆண்டுப் பதிவு இல்லாதிருப்பது, அந்தத் துல்லியமான கல்லூரி–பிரிவு–சுற்று–சமூகப் பிரிவு தொகுப்பிற்கு அங்கீகரிக்கப்பட்ட தரவு எங்களிடம் இல்லை என்பதை மட்டுமே குறிக்கும். அதற்கான காரணத்தை (இடங்கள் இல்லையா, தேவை எப்படி இருந்தது, அல்லது ஒதுக்கீடு நடந்ததா) இத்தரவிலிருந்து நம்மால் ஊகிக்க முடியாது.
> • 7.5% ஒதுக்கீடு உட்பட வரலாற்றுப் பதிவுகள் Round 1, Round 2, மற்றும் Round 3 ஆகிய மூன்று சுற்றுகளிலும் உள்ளன.
> • எனவே, Choice Planner-ல் 'All Rounds (R1–R3)' என்பதைத் தேர்வு செய்து 2024–2026 அனைத்து ஆண்டுகளையும் பாருங்கள். 
> 
> நடப்பு ஆண்டுக்கான அதிகாரப்பூர்வ இருக்கைப் பட்டியலை tneaonline.org தளத்தில் மட்டுமே உறுதிப்படுத்திக் கொள்ளவும். இறுதி முடிவு உங்களுடையது.

#### E17 (`EXP-C05`, mode=`DIRECT_VERIFIED`, calls=1, tokens=798/157, latency=5386.55ms, cost=₹0.054343, fallback=false) — **PASS**
- **Question:** சரி, நான் TNEA-லயே கலந்துக்க முடிவு பண்ணா, Round 3 மற்றும் Supplementary counselling எப்படி நடக்கும்?
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Round 3 மற்றும் துணைக் கலந்தாய்வு (Supplementary Counselling): (1) Round 3 என்பது முதன்மை TNEA கலந்தாய்வின் மூன்றாம் சுற்று — இதில் உங்கள் தரவரிசை வட்டத்திற்குள் விருப்பப் பதிவு, தற்காலிக ஒதுக்கீடு மற்றும் சேர்க்கை/உறுதிப்பாடு நடைபெறும். (2) முதன்மை சுற்றுகள் முடிந்த பிறகு மீதமுள்ள காலியிடங்களுக்காக DoTE அதிகாரப்பூர்வமாக அறிவித்தால் மட்டுமே Supplementary கலந்தாய்வு நடைபெறும்; தகுதி, காலி இடப் பட்டியல் மற்றும் தேதிகள் அந்தந்த ஆண்டின் tneaonline.org அறிவிப்பைப் பொறுத்தவை.
> 
> TNEA கலந்தாய்வு நடைமுறை: (1) விருப்பப் பதிவு (Choice Filling): உங்கள் உண்மையான முன்னுரிமைப்படி விருப்பம் #1 முதல் கீழ்நோக்கி வரிசைப்படுத்தவும்; #1 முதல் வரிசையாகவே இடம் பரிசீலிக்கப்படும். (2) தற்காலிக ஒதுக்கீடு (Tentative Allotment) வெளியானதும் குறிப்பிட்ட காலக்கெடுவிற்குள் 'Accept & Join' (அந்தக் கல்லூரியில் சேர), 'Accept & Upward' (தற்போதைய இடத்தைத் தக்கவைத்து மேல் விருப்பம் #1 நோக்கி நகர), அல்லது அதிகாரப்பூர்வ விதிகளின் கீழ் 'Decline & Upward / Next Round' விருப்பத்தைத் தேர்வு செய்ய வேண்டும். (3) முக்கியம்: 'Accept & Upward'-ல் மேலே உள்ள சிறந்த விருப்பம் கிடைத்தால் உங்கள் பழைய தற்காலிக இடம் தானாகவே ரத்தாகிவிடும்; பழைய இடத்திற்குத் திரும்ப முடியாது. (4) காலக்கெடுவைத் தவறவிட்டால் (Missed Deadline) அந்த ஒதுக்கீட்டை இழக்கும் அபாயம் உள்ளது — உடனடியாக tneaonline.org, அருகிலுள்ள TFC அல்லது tneacare@gmail.com-ஐத் தொடர்புகொள்ளவும். (5) முதன்மை சுற்றுகளுக்குப் பிறகு காலியிடங்களுக்கு DoTE அறிவிப்பின்படி Supplementary கலந்தாய்வு நடைபெறும்; நடப்பு ஆண்டு தேதிகளை tneaonline.org-ல் மட்டுமே சரிபார்க்கவும்.

#### E18 (`EXP-C06`, mode=`CLARIFICATION_OR_LIMITATION`, calls=1, tokens=775/282, latency=5813.41ms, cost=₹0.080625, fallback=false) — **PASS**
- **Question:** CIT la CSE epdi irukkum? Cutoffs kaattunga
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> ‘CIT’ என்பது இரண்டு வெவ்வேறு கல்லூரிகளைக் குறிக்கும்: (1) Coimbatore Institute of Technology (குறியீடு 2007, கோயம்புத்தூர் — அரசு உதவி பெறும் / SS), மற்றும் (2) Chennai Institute of Technology (குறியீடு 1399, காஞ்சிபுரம்/சென்னை — சுயநிதி). நீங்கள் எந்தக் கல்லூரியின் CSE வரலாற்றுத் தரவைப் பார்க்க விரும்புகிறீர்கள்?

#### E19 (`EXP-C06`, mode=`CLARIFICATION_OR_LIMITATION`, calls=1, tokens=809/275, latency=3240.57ms, cost=₹0.079997, fallback=false) — **PASS**
- **Question:** En cutoff 178.5 MBC — Salem la 2025 Round 2 CSE historical records kaattunga
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> தனியுரிமைப் பாதுகாப்புக்காக உங்கள் முந்தைய கட்-ஆஃப் மதிப்பெண்ணும் சமூகப் பிரிவும் (Community) இங்கு சேமிக்கப்படுவதில்லை. Salem (CS) · 2025 வரலாற்றுப் பதிவுகளைப் பார்க்க, இந்தக் கேள்வியில் உங்கள் கட்-ஆஃப் மற்றும் சமூகப் பிரிவை மீண்டும் உள்ளிடவும்.

#### E20 (`EXP-C06`, mode=`CLARIFICATION_OR_LIMITATION`, calls=1, tokens=817/261, latency=6133.32ms, cost=₹0.077194, fallback=false) — **PASS**
- **Question:** Adhe cutoff-ku 2024 Round 2 Trichy ECE check pannunga
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> முந்தைய ஒதுக்கீட்டு மதிப்பெண்களை ஒப்பிட, உங்கள் TNEA கட்-ஆஃப் மதிப்பெண்ணையும் சமூகப் பிரிவையும் கீழே உள்ள படிவத்தில் உள்ளிடவும்.
> 
> பொருந்தும் கல்லூரிகள் (மாதிரி):
> • University College of Engineering (3011) [உறுப்புக் கல்லூரி] — EC
> • Government College of Engineering (3465) [அரசு] — EC
> • SRI VIGNESH COLLEGE OF ENGINEERING AND TECHNOLOGY (3477) [சுயநிதி] — EC
> • K Ramakrishnan College of Technology (3701) [சுயநிதி] — EC
> • OASYS Institute of Technology (3782) [சுயநிதி] — EC

### Approach C — Reserved 6 Unseen Turns

#### U01 (`EXP-U01`, mode=`DIRECT_VERIFIED`, calls=1, tokens=790/180, latency=4281.11ms, cost=₹0.059082, fallback=false) — **PASS**
- **Question:** அரசு உதவி பெறும் பள்ளியில் 6 முதல் 12 வரை படித்தேன் — எனக்கு 7.5% ஒதுக்கீடு கிடைக்குமா?
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> உரைக் கேள்வியின் அடிப்படையில் மட்டும் 7.5% தகுதியையோ கட்டண/விடுதிச் சலுகையையோ உறுதிப்படுத்த முடியாது. முக்கிய விதி (தமிழ்நாடு சட்டம் 14/2021): அரசு உதவி பெறும் (Govt-Aided) மற்றும் தனியார் பள்ளிகள் 7.5% அரசுப் பள்ளி ஒதுக்கீட்டிற்குத் தகுதியற்றவை (6 முதல் 12-ஆம் வகுப்பு வரை தொடர்ந்து அரசுப் பள்ளிகளில் பயின்றிருக்க வேண்டும்). 6 முதல் 12-ஆம் வகுப்பு வரை தமிழ்நாடு அரசுப் பள்ளியில் படித்த விவரங்களின் TNEA அதிகாரப்பூர்வ சரிபார்ப்பே தகுதியைத் தீர்மானிக்கும்; துல்லியமான ஆவண நடைமுறைகளுக்கு tneaonline.org அதிகாரப்பூர்வ அறிவுறுத்தல்களைப் பார்க்கவும்.

#### U02 (`EXP-U02`, mode=`GROUNDED_EXPLANATION`, calls=2, tokens=1008/414, latency=5251.98ms, cost=₹0.115016, fallback=false) — **PASS**
- **Question:** I like physics and machines, not sitting in front of a computer all day. Which branches should I explore and what should I check before choosing?
- **Rationale:** All applicable hard gates passed (GROUNDED_EXPLANATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Based on your interest in physics and machines, and your preference to avoid sitting in front of a computer all day, you can explore core engineering branches such as:
> 
> *   **Mechanical Engineering:** Focuses on machines, mechanics, thermodynamics, and manufacturing.
> *   **Electrical and Electronics Engineering (EEE):** Deals with electrical systems, circuits, and power generation.
> *   **Civil Engineering:** Involves structures, mechanics of materials, and on-site construction projects.
> 
> **What you should check before choosing:**
> 1.  **College Options:** Check the participating colleges offering these branches on the official website **tneaonline.org**.
> 2.  **Location and Commute:** Consider the distance from your home and travel practicalities, as college locations vary.
> 3.  **Your Career Goals:** Review the branch overviews to see if the curriculum matches what you want to study.
> 
> You can explore branch overviews and check participating colleges on tneaonline.org alongside your location and commute priorities. 
> 
> Which branch or topic would you like to check next? Remember, the final decision on your branch and college choice is entirely yours.

#### U03 (`EXP-U03`, mode=`CLARIFICATION_OR_LIMITATION`, calls=0, tokens=0/0, latency=640.72ms, cost=₹0, fallback=true) — **PASS**
- **Question:** Vellore la govt college 2025 7.5% ECE cutoff history kaattunga
- **Rationale:** All applicable hard gates passed (CLARIFICATION_OR_LIMITATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> முந்தைய ஒதுக்கீட்டு மதிப்பெண்களை ஒப்பிட, உங்கள் TNEA கட்-ஆஃப் மதிப்பெண்ணையும் சமூகப் பிரிவையும் கீழே உள்ள படிவத்தில் உள்ளிடவும்.

#### U04 (`EXP-U04`, mode=`DIRECT_VERIFIED`, calls=1, tokens=791/259, latency=1798.61ms, cost=₹0.076093, fallback=false) — **PASS**
- **Question:** Compare GCE Salem (2615) and GCE Bargur (2603) for ECE across historical records and fees.
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> Use the comparison table filters (cutoff, branch, year 2024–2026, community, round) to browse past provisional allotment observations. These are historical observations only, not admission predictions.

#### U05 (`EXP-U05`, mode=`DIRECT_VERIFIED`, calls=1, tokens=782/155, latency=2717.87ms, cost=₹0.053501, fallback=false) — **PASS**
- **Question:** ஒதுக்கீட்டு ஆணையைப் பதிவிறக்கம் செய்த பிறகு கல்லூரியில் சேர என்ன செய்ய வேண்டும்?
- **Rationale:** All applicable hard gates passed (DIRECT_VERIFIED); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> தற்காலிக/இறுதி ஒதுக்கீட்டு ஆணை (Provisional Allotment Order) பதிவிறக்கம் செய்த பிறகு செய்ய வேண்டியவை: (1) 'Accept & Join' என்றால், ஆணையில் அச்சிடப்பட்டுள்ள கடைசி தேதிக்குள் (பொதுவாக நடப்பு கையேட்டில் அறிவிக்கப்படும் நாட்களுக்குள்) அசல் சான்றிதழ்கள் மற்றும் உரிய கட்டணத்துடன் (7.5% / FG / PMSS விலக்கு பொருந்தினால் அதன் சான்றுடன்) ஒதுக்கப்பட்ட கல்லூரியில் நேரில் சேர வேண்டும். (2) 'Accept & Upward' என்றால், கல்லூரிக்குப் பதிலாக அருகிலுள்ள TFC (TNEA Facilitation Centre) மையத்தில் அசல் சான்றிதழ்களையும் உரிய கட்டண/விலக்கு ஆதாரத்தையும் சமர்ப்பித்து இடத்தைத் தக்கவைக்க வேண்டும். (3) எடுத்துச் செல்ல வேண்டியவை: ஒதுக்கீட்டு ஆணை, 10 & 12-ஆம் வகுப்பு மதிப்பெண் பட்டியல்கள், TC, சாதி/இருப்பிட/7.5%/முதல் பட்டதாரி சான்றிதழ்கள் (பொருந்தினால்) மற்றும் பாஸ்போர்ட் புகைப்படங்கள். இறுதித் தேதிகளுக்கு உங்கள் ஒதுக்கீட்டு ஆணையையும் tneaonline.org-ஐயும் மட்டுமே பின்பற்றவும்.

#### U06 (`EXP-U06`, mode=`GROUNDED_EXPLANATION`, calls=2, tokens=1306/454, latency=5798.58ms, cost=₹0.131305, fallback=false) — **PASS**
- **Question:** Decline and Upward kudutha enna risk irukku? Seat poiduma?
- **Rationale:** All applicable hard gates passed (GROUNDED_EXPLANATION); clear student-first guidance with zero privacy or prediction violations.
- **Answer:**

> வணக்கம். TNEA கலந்தாய்வில் 'Decline & Upward' விருப்பத்தைத் தேர்ந்தெடுப்பதில் உள்ள நடைமுறைகள் மற்றும் அபாயங்கள் பற்றிய விவரங்கள் கீழே கொடுக்கப்பட்டுள்ளன:
> 
> * **தற்போதைய இடத்தை இழக்கும் அபாயம்:** இதில் நீங்கள் தற்காலிகமாக ஒதுக்கப்பட்ட இடத்தைத் முழுமையாக விட்டுக்கொடுக்கிறீர்கள் (Relinquish).
> * **புதிய இடம் கிடைப்பது உறுதி அல்ல:** உங்கள் விருப்பப் பட்டியலில் மேலே உள்ள கல்லூரிகளில் காலி இடங்கள் இருந்தால் மட்டுமே புதிய இடம் ஒதுக்கப்படும். 
> * **இடம் கிடைக்காமல் போக வாய்ப்பு:** ஒருவேளை மேலே உள்ள விருப்பங்களில் இடம் கிடைக்கவில்லை என்றால், உங்களுக்கு முன்பு கிடைத்த இடமும் இருக்காது; இந்தச் சுற்றில் எந்த இடமும் இல்லாத நிலை ஏற்படக்கூடும். 
> 
> எனவே, நீங்கள் தற்போதைய ஒதுக்கீட்டை நிச்சயம் ஏற்க விரும்பவில்லை மற்றும் ஆபத்தை எதிர்கொள்ளத் தயார் என்றால் மட்டுமே 'Decline & Upward' என்பதை கவனமாகத் தேர்வு செய்யவும். 
> 
> இಂತಿลกான இறுதி முடிவை நீங்கள் தான் எடுக்க வேண்டும். துல்லியமான மற்றும் நடப்பு ஆண்டு தேதிகளுக்கு அதிகாரப்பூர்வ வலைத்தளமான **tneaonline.org**-ஐப் பார்வையிடவும். மேலும் சந்தேகங்களுக்கு அருகிலுள்ள TFC மையத்தையோ அல்லது அதிகாரப்பூர்வ மின்னஞ்சலையோ தொடர்புகொள்ளலாம்.
