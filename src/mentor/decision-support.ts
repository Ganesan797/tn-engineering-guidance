import { getApprovedCollegeFields } from "../m4/approved-college-fields.ts";
import { COHORT_300_METADATA } from "../m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";
import { getGovernedInstitutionalProfile } from "../m5/institutional-profiles-wave1.ts";
import { isClaimActiveForDisplay } from "../m5/institutional-validation.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import { buildTrackBGroundedContext, detectTrackBPathwayDomainIds } from "./evidence-registry.ts";
import { completeRequestedOfficialKnowledge, extractRequestedKnowledgeUnitIds } from "./official-tnea-knowledge.ts";
import { formatM9BranchLabel, detectM9ExplicitCollegeCodes } from "./m9-handoff.ts";
import type {
  MentorComparisonOptionState,
  MentorSiteAction,
  MentorStructuredPresentation,
} from "./types.ts";

export interface DecisionSupportResult {
  readonly handled: boolean;
  readonly kind: "BUDGET_BREAKDOWN" | "TRACK_B_COMPARISON" | "TNEA_DECISION_REVIEW";
  readonly reply: string;
  readonly presentation?: MentorStructuredPresentation;
  readonly actions: readonly MentorSiteAction[];
  readonly evidenceCategories: readonly ("VERIFIED" | "GENERAL_GUIDANCE" | "UNKNOWN")[];
  readonly suppressStaleSearch?: boolean;
}

interface ParsedCostItem {
  readonly labelTa: string;
  readonly labelEn: string;
  readonly annualInr: number;
  readonly fourYearInr: number;
  readonly source: "SUPPLIED" | "VERIFIED";
  readonly periodNoteTa: string;
  readonly periodNoteEn: string;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

function parseRupeeToken(rawNum: string, rawUnit?: string): number | null {
  const num = Number(rawNum.replace(/,/g, ""));
  if (!Number.isFinite(num) || num <= 0 || num > 10_000_000) return null;
  if (rawUnit && /lakh/i.test(rawUnit)) return Math.round(num * 100_000);
  if (num < 100) return null; // avoid mistaking years/percentages for rupee costs
  return Math.round(num);
}

export function isExplicitBudgetBreakdownQuery(question: string): boolean {
  const q = question.toLowerCase();
  const hasFeeOrBudgetTopic =
    /\b(?:tuition|hostel|mess|bus|transport|budget|fees?|cost|expense|subtotal|4[- ]?year)\b|கட்டணம்|விடுதி|செலவு|பட்ஜெட்/i.test(q);
  if (!hasFeeOrBudgetTopic) return false;
  const hasNumericAmount =
    /(?:₹|rs\.?|inr)\s*[\d,]+(?:\.\d+)?(?:\s*lakhs?)?/i.test(question) ||
    /\b[\d,]+(?:\.\d+)?\s*(?:lakhs?|\/\s*(?:yr|year|month|mo|sem|semester)|per\s+(?:year|annum|month|semester))\b/i.test(q);
  const asksBreakdown =
    /\b(?:known\s+cost|subtotal|4[- ]?year\s+(?:cost|total|estimate)|annual\s+(?:cost|budget)|how\s+should\s+i\s+budget|what\s+stays\s+unknown|calculate\s+(?:my\s+)?budget)\b/i.test(
      q
    );
  return hasNumericAmount || asksBreakdown || /4[-– ]ஆண்டு\s*(?:மொத்தச்?\s*)?செலவு|மொத்தச்\s*செலவு/i.test(q);
}

function extractExplicitCostItems(question: string): {
  readonly items: ParsedCostItem[];
  readonly budgetCeilingAnnual: number | null;
} {
  const items: ParsedCostItem[] = [];
  let budgetCeilingAnnual: number | null = null;
  const seenKeys = new Set<string>();

  const specs: readonly {
    key: string;
    labelTa: string;
    labelEn: string;
    re: RegExp;
    isBudget?: boolean;
  }[] = [
    {
      key: "budget",
      labelTa: "குடும்ப வருடாந்திர வரம்பு",
      labelEn: "Stated budget limit",
      re: /(?:family\s+budget|annual\s+budget|budget(?:\s+limit|\s+is|\s+cap)?)\D{0,24}(?:(?:₹|rs\.?|inr)\s*)?(\d[\d,]*(?:\.\d+)?)\s*(lakhs?)?(?:\s*(?:\/|per)\s*(year|yr|annum|month|mo|semester|sem|4\s*years?))?/i,
      isBudget: true,
    },
    {
      key: "tuition",
      labelTa: "வழங்கப்பட்ட கல்விக் கட்டணம்",
      labelEn: "Supplied tuition fee",
      re: /(?:tuition(?:\s+fee)?|college\s+fee)\D{0,28}(?:(?:₹|rs\.?|inr)\s*)?(\d[\d,]*(?:\.\d+)?)\s*(lakhs?)?(?:\s*(?:\/|per)\s*(year|yr|annum|month|mo|semester|sem|4\s*years?))?/i,
    },
    {
      key: "hostel_mess",
      labelTa: "வழங்கப்பட்ட விடுதி & உணவு",
      labelEn: "Supplied hostel & mess",
      re: /(?:hostel\s*(?:\+|and|&)\s*mess)\D{0,24}(?:(?:₹|rs\.?|inr)\s*)?(\d[\d,]*(?:\.\d+)?)\s*(lakhs?)?(?:\s*(?:\/|per)\s*(year|yr|annum|month|mo|semester|sem|4\s*years?))?/i,
    },
    {
      key: "hostel",
      labelTa: "வழங்கப்பட்ட விடுதிக் கட்டணம்",
      labelEn: "Supplied hostel fee",
      re: /(?<!(?:no|not\s+know|unknown)\s+)(?:hostel(?:\s+fee)?)\D{0,24}(?:(?:₹|rs\.?|inr)\s*)?(\d[\d,]*(?:\.\d+)?)\s*(lakhs?)?(?:\s*(?:\/|per)\s*(year|yr|annum|month|mo|semester|sem|4\s*years?))?/i,
    },
    {
      key: "mess",
      labelTa: "வழங்கப்பட்ட உணவுச் செலவு",
      labelEn: "Supplied mess expense",
      re: /(?:mess(?:\s+fee|\s+expense)?|food)\D{0,24}(?:(?:₹|rs\.?|inr)\s*)?(\d[\d,]*(?:\.\d+)?)\s*(lakhs?)?(?:\s*(?:\/|per)\s*(year|yr|annum|month|mo|semester|sem|4\s*years?))?/i,
    },
    {
      key: "transport",
      labelTa: "வழங்கப்பட்ட பேருந்து / பயணச் செலவு",
      labelEn: "Supplied transport / bus fee",
      re: /(?:bus|transport(?:ation)?|travel)\D{0,24}(?:(?:₹|rs\.?|inr)\s*)?(\d[\d,]*(?:\.\d+)?)\s*(lakhs?)?(?:\s*(?:\/|per)\s*(year|yr|annum|month|mo|semester|sem|4\s*years?))?/i,
    },
  ];

  for (const spec of specs) {
    const m = question.match(spec.re);
    if (!m) continue;
    const rawAmt = parseRupeeToken(m[1]!, m[2]);
    if (!rawAmt) continue;
    const periodRaw = (m[3] ?? "year").toLowerCase();
    let annual = rawAmt;
    let fourYear = rawAmt * 4;
    let periodNoteTa = "ஆண்டுக்கு (வழங்கப்பட்ட மதிப்பு × 4 ஆண்டுகள்)";
    let periodNoteEn = "per year (supplied amount × 4 years)";
    if (/month|mo\b/.test(periodRaw)) {
      annual = rawAmt * 12;
      fourYear = rawAmt * 48;
      periodNoteTa = "மாதத்திற்கு (× 12 ஆண்டுக்கு / × 48 நான்கு ஆண்டுகளுக்கு)";
      periodNoteEn = "per month (× 12 annual / × 48 for 4 years)";
    } else if (/sem/.test(periodRaw)) {
      annual = rawAmt * 2;
      fourYear = rawAmt * 8;
      periodNoteTa = "ஒரு செமஸ்டருக்கு (× 2 ஆண்டுக்கு / × 8 நான்கு ஆண்டுகளுக்கு)";
      periodNoteEn = "per semester (× 2 annual / × 8 for 4 years)";
    } else if (/4\s*year/.test(periodRaw)) {
      annual = Math.round(rawAmt / 4);
      fourYear = rawAmt;
      periodNoteTa = "4 ஆண்டு மொத்தமாக வழங்கப்பட்டது";
      periodNoteEn = "supplied as 4-year total";
    }
    if (spec.isBudget) {
      budgetCeilingAnnual = annual;
      continue;
    }
    if (seenKeys.has(spec.key)) continue;
    seenKeys.add(spec.key);
    if (spec.key === "hostel_mess") {
      seenKeys.add("hostel");
      seenKeys.add("mess");
    }
    items.push({
      labelTa: spec.labelTa,
      labelEn: spec.labelEn,
      annualInr: annual,
      fourYearInr: fourYear,
      source: "SUPPLIED",
      periodNoteTa,
      periodNoteEn,
    });
  }

  return { items, budgetCeilingAnnual };
}

/**
 * Deterministic student budget & affordability breakdown (C-T6 / C05).
 * Computes annual and 4-year totals ONLY over explicitly supplied or verified
 * governed fee items; never substitutes ₹0 for unknown hostel/mess/bus/exam items
 * and never assumes scholarship eligibility.
 */
export function buildStudentBudgetBreakdown(input: {
  readonly question: string;
  readonly language: SupportedLanguage;
  readonly collegeCodes?: readonly string[];
  readonly priorComparisonOptions?: readonly MentorComparisonOptionState[];
}): DecisionSupportResult | null {
  const { question, language } = input;
  if (!isExplicitBudgetBreakdownQuery(question)) return null;
  const ta = language === "ta";

  const { items: suppliedItems, budgetCeilingAnnual } = extractExplicitCostItems(question);
  const allItems: ParsedCostItem[] = [...suppliedItems];

  const targetColleges = [...new Set(input.collegeCodes?.length ? input.collegeCodes
    : (input.priorComparisonOptions ?? []).flatMap((option) => option.collegeCode ? [option.collegeCode] : []))]
    .filter((code) => COHORT_300_METADATA[code] && !HISTORICAL_OBSERVATIONS.isCollegeHeld(code));

  const todayIso = new Date().toISOString().slice(0, 10);
  const collegeVerificationNotes: string[] = [];
  for (const cCode of targetColleges.slice(0, 3)) {
    const meta = COHORT_300_METADATA[cCode]!;
    const prof = getGovernedInstitutionalProfile(cCode);
    const activeFees = (prof?.feeStructures ?? []).filter(
      (f) => f.value !== null && isClaimActiveForDisplay(f, todayIso)
    );
    const site = getApprovedCollegeFields(cCode)?.officialWebsite?.href;
    if (activeFees.length > 0 && suppliedItems.length === 0) {
      const f = activeFees[0]!;
      const rec = f.value;
      if (rec?.tuitionInr && rec.tuitionInr > 0) {
        allItems.push({
          labelTa: `${meta.name} (${cCode}) சரிபார்க்கப்பட்ட கல்விக் கட்டணம்`,
          labelEn: `${meta.name} (${cCode}) verified annual tuition`,
          annualInr: rec.tuitionInr,
          fourYearInr: rec.tuitionInr * 4,
          source: "VERIFIED",
          periodNoteTa: `${rec.academicYear} (${rec.fundingVariant})`,
          periodNoteEn: `${rec.academicYear} (${rec.fundingVariant})`,
        });
      }
      if (rec?.hostelFeeInr && rec.hostelFeeInr > 0) {
        allItems.push({
          labelTa: `${meta.name} (${cCode}) சரிபார்க்கப்பட்ட விடுதிக் கட்டணம்`,
          labelEn: `${meta.name} (${cCode}) verified annual hostel fee`,
          annualInr: rec.hostelFeeInr,
          fourYearInr: rec.hostelFeeInr * 4,
          source: "VERIFIED",
          periodNoteTa: `${rec.academicYear} (${rec.fundingVariant})`,
          periodNoteEn: `${rec.academicYear} (${rec.fundingVariant})`,
        });
      }
      if (rec?.messExpenseInr && rec.messExpenseInr > 0) {
        allItems.push({
          labelTa: `${meta.name} (${cCode}) சரிபார்க்கப்பட்ட உணவுச் செலவு`,
          labelEn: `${meta.name} (${cCode}) verified annual mess expense`,
          annualInr: rec.messExpenseInr,
          fourYearInr: rec.messExpenseInr * 4,
          source: "VERIFIED",
          periodNoteTa: `${rec.academicYear} (${rec.fundingVariant})`,
          periodNoteEn: `${rec.academicYear} (${rec.fundingVariant})`,
        });
      }
    }
    collegeVerificationNotes.push(
      site
        ? `${meta.name} (${cCode}): ${site}`
        : `${meta.name} (${cCode}): ${ta ? "இணையதளம் சரிபார்க்கவும்" : "verify on official college notice"}`
    );
  }

  const hasTuition = allItems.some((i) => /tuition|கல்விக் கட்டணம்/i.test(`${i.labelEn} ${i.labelTa}`));
  const hasHostel = allItems.some((i) => /hostel|விடுதி/i.test(`${i.labelEn} ${i.labelTa}`));
  const hasMess = allItems.some((i) => /mess|உணவு/i.test(`${i.labelEn} ${i.labelTa}`));
  const hasTransport = allItems.some((i) => /transport|bus|பேருந்து/i.test(`${i.labelEn} ${i.labelTa}`));

  const missingList = [
    ...(!hasTuition ? [ta ? "கல்விக் கட்டணம் (Regular / SS / Aided வாரியாக)" : "Annual tuition (verify Regular vs. Self-Supporting / Aided variant)"] : []),
    ...(!hasHostel ? [ta ? "விடுதிக் கட்டணம் (Hostel)" : "Hostel accommodation charges"] : []),
    ...(!hasMess ? [ta ? "உணவுச் செலவு (Mess — விடுதியிலிருந்து தனி)" : "Mess / food expenses (separate from tuition & hostel fee)"] : []),
    ...(!hasTransport ? [ta ? "பேருந்து / பயணச் செலவு" : "Bus / daily transport charges"] : []),
    ta ? "தேர்வு, புத்தகம், ஆய்வக மற்றும் caution deposit கட்டணங்கள்" : "Exam, books, lab, and refundable caution deposit charges",
  ];

  const knownAnnual = allItems.reduce((sum, i) => sum + i.annualInr, 0);
  const knownFourYear = allItems.reduce((sum, i) => sum + i.fourYearInr, 0);

  const schemeNotes: string[] = [];
  if (/\bfirst\s+graduate\b|முதல்\s*பட்டதாரி/i.test(question)) {
    schemeNotes.push(
      ta
        ? "முதல் பட்டதாரி சலுகை (அரசாணை 85, TNEA 2026 கையேடு ப. 11–12): தகுதியான குடும்பத்தின் முதல் பட்டதாரிக்குக் கல்விக் கட்டணம் (Tuition fee) மட்டுமே பொருந்தக்கூடிய வரம்பிற்குள் தள்ளுபடியாகும் (HQ Deputy Tahsildar e-Certificate அவசியம்) — விடுதி, உணவு, பேருந்து மற்றும் பிற கட்டணங்கள் இதில் அடங்காது; தகுதி தானாக உறுதியாகாது."
        : "First Graduate Concession (G.O. Ms. No. 85, TNEA 2026 Brochure pp. 11–12): covers applicable tuition fees only (requires verified HQ Deputy Tahsildar e-Certificate and single-beneficiary condition); it does NOT cover hostel, mess, bus, or special/exam fees, and eligibility is not assumed automatically."
    );
  }
  if (/7\.5|govt\.?\s*school|government\s*school|அரசுப்?\s*பள்ளி/i.test(question) || schemeNotes.length === 0) {
    schemeNotes.push(
      ta
        ? "திட்ட நிபந்தனைகள் (அதிகாரப்பூர்வ சரிபார்ப்பிற்கு உட்பட்டது): 7.5% அரசுப் பள்ளி ஒதுக்கீடு (சட்டம் 14/2021, அரசாணை 221) சரிபார்க்கப்பட்ட சேர்க்கைக்குக் கல்வி, விடுதி மற்றும் மேம்பாட்டுக் கட்டணத்தை உள்ளடக்கும் (உணவுச் செலவைத் தனி சரிபார்ப்பின்றி இலவசம் எனக் கருதாதீர்கள்); புதுமைப் பெண் / தமிழ் புதல்வன் மாதம் ₹1,000 உதவி நிபந்தனைக்குட்பட்டது."
        : "Conditional scheme rules (requires official verification): First Graduate applies to eligible tuition only; 7.5% Govt School quota (Act 14/2021, G.O. 221) covers tuition, hostel, and development fees for verified allotted Classes 6–12 TN Govt school students (verify mess separately); Pudhumai Penn / Tamil Pudhalvan ₹1,000/month requires scheme verification."
    );
  }

  const lines: string[] = [];
  if (allItems.length > 0) {
    lines.push(
      ta
        ? "1. உறுதிப்படுத்தப்பட்ட / நீங்கள் வழங்கிய செலவு விவரங்கள் (தெரியாதவற்றை ₹0 எனக் கருதவில்லை):"
        : "1. Known cost breakdown from supplied / verified figures (unknown items are NOT counted as ₹0):"
    );
    for (const item of allItems) {
      lines.push(
        `• ${ta ? item.labelTa : item.labelEn}: ${formatInr(item.annualInr)} / ${ta ? "ஆண்டு" : "year"} → ${formatInr(item.fourYearInr)} (4-${ta ? "ஆண்டு" : "year"} — ${ta ? item.periodNoteTa : item.periodNoteEn})`
      );
    }
    lines.push(
      ta
        ? `• தெரிந்த செலவுகளின் கூட்டல் மட்டுமே (Known Subtotal): ${formatInr(knownAnnual)} / ஆண்டு (${formatInr(knownFourYear)} — 4 ஆண்டுகளுக்கு; இது முழுச் செலவு அல்ல).`
        : `• Known cost subtotal only: ${formatInr(knownAnnual)} / year (${formatInr(knownFourYear)} over 4 years) — this is NOT the full 4-year cost because unverified items remain missing.`
    );
  } else {
    lines.push(
      ta
        ? "1. மொத்தக் கட்டணச் செலவு இங்கு முழுமையாகத் தெரியவில்லை: TNEA ஒதுக்கீட்டுத் தரவில் கல்லூரி-குறிப்பிட்ட நடப்பு கல்வி, விடுதி, உணவு மற்றும் பேருந்து கட்டணங்கள் இல்லை."
        : "1. Complete fee schedule not established here: governed TNEA cutoff records do not contain college-specific annual tuition, hostel, mess, or transport charges."
    );
  }

  if (budgetCeilingAnnual !== null && allItems.length > 0) {
    const gap = budgetCeilingAnnual - knownAnnual;
    lines.push(
      ta
        ? gap >= 0
          ? `2. பட்ஜெட் ஒப்பீடு: உங்கள் ஆண்டு வரம்பு ${formatInr(budgetCeilingAnnual)}; தெரிந்த செலவுகள் மட்டும் ${formatInr(knownAnnual)} (${formatInr(gap)} மீதம் தெரிந்தவரை, ஆனால் கீழே உள்ள தெரியாத செலவுகள் சேர்ந்தால் வரம்பை மிஞ்சக்கூடும்).`
          : `2. பட்ஜெட் ஒப்பீடு: தெரிந்த செலவுகள் மட்டும் (${formatInr(knownAnnual)}/ஆண்டு) உங்கள் வரம்பான ${formatInr(budgetCeilingAnnual)}-ஐ விட ${formatInr(Math.abs(gap))} அதிகம்.`
        : gap >= 0
          ? `2. Budget check: Against your stated ${formatInr(budgetCeilingAnnual)}/year budget, known items alone are ${formatInr(knownAnnual)}/year (${formatInr(gap)} before unknown expenses — adding hostel, mess, or bus fees could still exceed your budget).`
          : `2. Budget check: Known items alone (${formatInr(knownAnnual)}/year) already exceed your stated ${formatInr(budgetCeilingAnnual)}/year budget by ${formatInr(Math.abs(gap))}/year before unknown costs.`
    );
  }

  lines.push(
    ta
      ? `${budgetCeilingAnnual !== null && allItems.length > 0 ? "3" : "2"}. இன்னும் தெரியாத / சரிபார்க்க வேண்டிய செலவுகள் (தெரியாதவற்றை ஊகிக்கவில்லை):\n• ${missingList.join("\n• ")}`
      : `${budgetCeilingAnnual !== null && allItems.length > 0 ? "3" : "2"}. Unknown items still requiring official verification (never assumed ₹0):\n• ${missingList.join("\n• ")}`
  );

  lines.push(
    ta
      ? `${budgetCeilingAnnual !== null && allItems.length > 0 ? "4" : "3"}. உதவித்தொகை & கட்டணச் சலுகைகள்:\n• ${schemeNotes.join("\n• ")}`
      : `${budgetCeilingAnnual !== null && allItems.length > 0 ? "4" : "3"}. Fee concessions & scholarships:\n• ${schemeNotes.join("\n• ")}`
  );

  if (collegeVerificationNotes.length > 0) {
    lines.push(
      ta
        ? `அதிகாரப்பூர்வக் கல்லூரிச் சரிபார்ப்பு: ${collegeVerificationNotes.join(" | ")}`
        : `Verify exact fee circulars at: ${collegeVerificationNotes.join(" | ")}`
    );
  }

  const actions: MentorSiteAction[] = [
    {
      actionKind: "OPEN_OFFICIAL_SOURCE",
      canonicalIds: { guideSlug: "tnea-portal" },
      payload: { url: "https://www.tneaonline.org/" },
      displayLabel: ta ? "அதிகாரப்பூர்வ TNEA தளம் (tneaonline.org) ↗" : "Official TNEA portal (tneaonline.org) ↗",
      requiresConfirmation: false,
      validationResult: "VALID",
    },
  ];

  const requestedAssistance = extractRequestedKnowledgeUnitIds(question).filter((id) =>
    id === "K08" || id === "K09" || id === "K10"
  );
  const breakdown = lines.join("\n\n");
  const reply = completeRequestedOfficialKnowledge(breakdown, requestedAssistance, language);
  if (reply !== breakdown) lines.push(...reply.slice(breakdown.length).trim().split("\n\n"));

  const presentation: MentorStructuredPresentation = {
    kind: "guided_explanation",
    track: "tnea",
    title: ta ? "செலவு மற்றும் பட்ஜெட் சரிபார்ப்பு" : "Budget & Affordability Breakdown",
    summary:
      allItems.length > 0
        ? ta
          ? `தெரிந்த கட்டணங்களின் கூட்டல்: ${formatInr(knownAnnual)}/ஆண்டு (${formatInr(knownFourYear)} — 4 ஆண்டுகளுக்கு); மீதமுள்ள தெரியாத செலவுகள் தனியாகக் காட்டப்பட்டுள்ளன.`
          : `Known-cost subtotal: ${formatInr(knownAnnual)}/year (${formatInr(knownFourYear)} over 4 years); unverified costs remain excluded until confirmed.`
        : ta
          ? "கல்லூரி-குறிப்பிட்ட நடப்புக் கட்டணங்கள் உறுதிப்படுத்தப்படவில்லை; சரிபார்க்க வேண்டிய கூறுகள் கீழே உள்ளன."
          : "Exact college-specific fees are unverified here; check each cost bucket before deciding.",
    points: lines,
    unknowns: missingList,
    caveat: ta
      ? "இது கணக்கியல் வழிகாட்டுதல் மட்டுமே — முழுக் கட்டணத் தொகை, சலுகைத் தகுதி அல்லது கல்லூரி ஏற்பு குறித்து எதுவும் தானாக உறுதிப்படுத்தப்படவில்லை."
      : "Deterministic arithmetic on known inputs only — never counts unverified costs as ₹0 and never predicts concession eligibility or placement outcomes.",
    nextStep: ta
      ? "சேரும் கல்லூரியின் நடப்பு கல்விக் கட்டணம், விடுதி, உணவு மற்றும் பேருந்து அட்டவணைகளை எழுத்துப்பூர்வமாகச் சரிபார்க்கவும்."
      : "Check the college's current written fee circular covering tuition, seat variant (Regular vs. SS/Aided), hostel, mess, and bus charges.",
    sources: [
      {
        title: ta ? "TNEA 2026 தகவல் கையேடு (ப. 11–12 & பிரிவு 7.1)" : "TNEA 2026 Information Brochure (pp. 11–12 & Sec. 7.1)",
        authority: "DoTE Tamil Nadu",
        cycle: "2026",
        url: "https://www.tneaonline.org/",
      },
    ],
  };

  return {
    handled: true,
    kind: "BUDGET_BREAKDOWN",
    reply,
    presentation,
    actions,
    evidenceCategories: ["VERIFIED", "UNKNOWN"],
  };
}

interface TrackBPathwayDef {
  readonly id: string;
  readonly portalId: string;
  readonly titleEn: string;
  readonly titleTa: string;
  readonly portalName: string;
  readonly portalUrl: string;
  readonly focusEn: string;
  readonly focusTa: string;
  readonly skillsDirectionsEn: string;
  readonly skillsDirectionsTa: string;
  readonly checkEn: string;
  readonly checkTa: string;
}

const TRACK_B_PATHWAYS: readonly TrackBPathwayDef[] = [
  {
    id: "AGRICULTURE",
    portalId: "tnau",
    titleEn: "Agriculture & Allied Sciences (TNAU)",
    titleTa: "வேளாண்மை & தோட்டக்கலை (B.Sc. Agriculture / Horticulture — TNAU)",
    portalName: "TNAU Admissions",
    portalUrl: "https://tnau.ucanapply.com/",
    focusEn: "Focuses on crop production, soil science, plant genetics, entomology, irrigation management, and field/farm trials.",
    focusTa: "பயிர் அறிவியல், மண் வளம், தாவரப் பாதுகாப்பு, நீர்ப்பாசனம் மற்றும் பண்ணை களப் பயிற்சிகள் ஆகியவற்றை மையமாகக் கொண்டது.",
    skillsDirectionsEn: "Broad directions: agronomy, agri-input/seed science, food & supply chains, research (M.Sc.), or public agri services (no fixed job/salary guarantee).",
    skillsDirectionsTa: "பரவலான வழிகள்: வேளாண் ஆய்வு, விதை/உரத் தொழில்நுட்பம், உணவுச் சங்கிலி, M.Sc. மேற்படிப்பு அல்லது அரசு வேளாண் தேர்வுகள்.",
    checkEn: "Verify Class 12 Biology/Science eligibility group, current application dates, and fee circulars on tnau.ucanapply.com.",
    checkTa: "தற்போதைய +2 பாடத் தகுதி, விண்ணப்பத் தேதிகள் மற்றும் கட்டண விவரங்களை tnau.ucanapply.com-ல் சரிபார்க்கவும்.",
  },
  {
    id: "MEDICAL_ALLIED",
    portalId: "tnmedical",
    titleEn: "Medical, Paramedical & Allied Health Sciences (TN Medical Selection)",
    titleTa: "மருத்துவம், துணை மருத்துவம் & Allied Health Sciences (TN Medical Selection)",
    portalName: "TN Medical Selection",
    portalUrl: "https://tnmedicalselection.org/",
    focusEn: "Covers patient care, clinical diagnostics, hospital technology (nursing, medical lab/imaging, optometry, OT/anesthesia, therapy, or NEET-governed medical/dental courses).",
    focusTa: "நோயாளி பராமரிப்பு, மருத்துவப் பரிசோதனை (Lab/Imaging), பார்வையியல், செவிலியர் பயிற்சி மற்றும் (NEET-க்குட்பட்ட) மருத்துவப் படிப்புகள் அடங்கும்.",
    skillsDirectionsEn: "Broad directions: hospital clinical care, diagnostic laboratories, rehabilitation, public health, or postgraduate specialization.",
    skillsDirectionsTa: "பரவலான வழிகள்: மருத்துவமனை சேவை, பரிசோதனை ஆய்வகங்கள், மறுவாழ்வுப் பயிற்சி, பொது சுகாதாரம் மற்றும் மேற்படிப்பு.",
    checkEn: "Confirm whether your chosen course requires NEET or HSC merit and check current-cycle prospectus & fees on tnmedicalselection.org.",
    checkTa: "தேர்ந்தெடுக்கும் படிப்புக்கு NEET தேவையா அல்லது +2 மதிப்பெண் அடிப்படையா, தேதிகள் மற்றும் கட்டணத்தை tnmedicalselection.org-ல் சரிபார்க்கவும்.",
  },
  {
    id: "LAW",
    portalId: "tndalu",
    titleEn: "Law Degrees (TNDALU — 5-Year Integrated / 3-Year LL.B.)",
    titleTa: "சட்டப் படிப்புகள் (TNDALU — 5 ஆண்டு ஒருங்கிணைந்த / 3 ஆண்டு LL.B.)",
    portalName: "TNDALU",
    portalUrl: "https://www.tndalu.ac.in/",
    focusEn: "Focuses on constitutional law, contracts, criminal/civil procedure, legal reading/writing, and moot court advocacy (integrated with Arts/Commerce after Class 12).",
    focusTa: "அரசியலமைப்பு, ஒப்பந்தங்கள், உரிமையியல்/குற்றவியல் நடைமுறைச் சட்டம், சட்ட ஆவண வரைவு மற்றும் வாதத் திறன் (Moot Court) ஆகியவற்றைக் கற்பிக்கிறது.",
    skillsDirectionsEn: "Broad directions: advocacy/litigation, corporate legal compliance, judicial services exams, or LL.M. / public policy.",
    skillsDirectionsTa: "பரவலான வழிகள்: வழக்கறிஞர் பணி, நிறுவன சட்ட இணக்கம் (Compliance), நீதித்துறைத் தேர்வுகள் அல்லது LL.M. மேற்படிப்பு.",
    checkEn: "Verify current SOEL/affiliated admission criteria, marks calculation, application dates, and fees on tndalu.ac.in.",
    checkTa: "தற்போதைய தகுதி, விண்ணப்பத் தேதிகள், இடங்கள் மற்றும் கட்டண விவரங்களை tndalu.ac.in-ல் சரிபார்க்கவும்.",
  },
  {
    id: "COMMERCE_PRO",
    portalId: "tngasa",
    titleEn: "Commerce + Professional Accounting (B.Com. / CA / CMA / CS)",
    titleTa: "வணிகவியல் & தொழில்முறைக் கணக்கியல் (B.Com. + CA / CMA / CS)",
    portalName: "TNGASA Admissions",
    portalUrl: "https://admissionportal.tngasa.in/",
    focusEn: "Combines university Commerce study (accounting, taxation, finance, economics) with staged statutory examinations in audit, cost accounting, or corporate governance.",
    focusTa: "கணக்கியல், வரிவிதிப்பு, நிதியியல் மற்றும் பொருளாதாரம் ஆகியவற்றோடு தணிக்கை (CA), செலவுக் கணக்கியல் (CMA) அல்லது நிறுவனச் செயலாளர் (CS) தேர்வுப் பயிற்சியை இணைக்கிறது.",
    skillsDirectionsEn: "Broad directions: accounting/taxation practice, audit & finance roles, banking/compliance, or MBA/M.Com.",
    skillsDirectionsTa: "பரவலான வழிகள்: கணக்கு மற்றும் வரி ஆலோசனை, தணிக்கை, நிதி மேலாண்மை, வங்கிப் பணி அல்லது MBA/M.Com.",
    checkEn: "Verify B.Com. college applications on TNGASA (admissionportal.tngasa.in) and check current CA/CMA/CS exam schedules directly with ICAI/ICMAI/ICSI.",
    checkTa: "B.Com. சேர்க்கையை TNGASA (admissionportal.tngasa.in)-லும், CA/CMA/CS தேர்வுத் தேதிகள் மற்றும் கட்டணத்தை அதிகாரப்பூர்வ நிறுவனத் தளங்களிலும் சரிபார்க்கவும்.",
  },
  {
    id: "ARTS_SCIENCE",
    portalId: "tngasa",
    titleEn: "Arts & Science Degrees (TNGASA — B.Sc. / B.Com. / B.A. / BBA / BCA)",
    titleTa: "கலை & அறிவியல் பட்டங்கள் (TNGASA — B.Sc. / B.Com. / B.A. / BBA / BCA)",
    portalName: "TNGASA",
    portalUrl: "https://admissionportal.tngasa.in/",
    focusEn: "Develops deep subject focus (physics, chemistry, life sciences, mathematics, computer applications, commerce, humanities) with practical laboratory or analytical coursework.",
    focusTa: "இயற்பியல், வேதியியல், உயிரியல், கணிதம், கணினி பயன்பாடு (BCA) அல்லது வணிகவியலில் ஆழமான துறைக் கல்வியையும் ஆய்வக/பகுப்பாய்வுப் பயிற்சியையும் வழங்குகிறது.",
    skillsDirectionsEn: "Broad directions: postgraduate degrees (M.Sc. / MCA / MBA), teaching/research, software/data roles, or competitive exams.",
    skillsDirectionsTa: "பரவலான வழிகள்: M.Sc. / MCA / MBA மேற்படிப்பு, ஆசிரியர்/ஆராய்ச்சிப் பணி, மென்பொருள்/தரவுத் துறைகள் அல்லது போட்டித் தேர்வுகள்.",
    checkEn: "Verify university/college stream eligibility, current application window, and semester fees on admissionportal.tngasa.in.",
    checkTa: "தற்போதைய பாடத் தகுதி, விண்ணப்பக் கால அட்டவணை மற்றும் கட்டணத்தை admissionportal.tngasa.in-ல் சரிபார்க்கவும்.",
  },
  {
    id: "POLYTECHNIC",
    portalId: "tnpoly",
    titleEn: "Polytechnic Diploma (TN DoTE)",
    titleTa: "பாலிடெக்னிக் டிப்ளமோ (Tamil Nadu DoTE)",
    portalName: "TN Polytechnic (DoTE)",
    portalUrl: "https://www.tnpoly.in/",
    focusEn: "Hands-on engineering & technical training emphasizing workshop practice, machinery operation, lab testing, and applied troubleshooting; graduates can also explore separate DoTE Lateral Entry into Year 2 B.E./B.Tech.",
    focusTa: "பட்டறைப் பயிற்சி (Workshop), இயந்திர செயல்பாடு, ஆய்வகப் பரிசோதனை மற்றும் நடைமுறைத் தொழில்நுட்பத்தில் கவனம் செலுத்துகிறது; பின்னர் தனி DoTE Lateral Entry வழியாக 2-ஆம் ஆண்டு B.E./B.Tech.-க்கு விண்ணப்பிக்கும் வாய்ப்பும் உள்ளது.",
    skillsDirectionsEn: "Broad directions: technician/supervisory roles in manufacturing/infra/maintenance, or later Year-2 B.E. Lateral Entry.",
    skillsDirectionsTa: "பரவலான வழிகள்: தொழில்நுட்ப/மேற்பார்வைப் பணிகள் அல்லது பின்னர் B.E. இரண்டாம் ஆண்டு (Lateral Entry) தொடர்ச்சி.",
    checkEn: "Verify 10th vs. 12th entry stream, current admission start dates, and Government vs. Self-Financing fee notices on tnpoly.in / tndte.gov.in.",
    checkTa: "10-ஆம்/12-ஆம் வகுப்பு நுழைவு நிலை, நடப்பு விண்ணப்பத் தேதிகள் மற்றும் அரசு/தனியார் கட்டணத்தை tnpoly.in / tndte.gov.in-ல் சரிபார்க்கவும்.",
  },
  {
    id: "ITI_SKILL",
    portalId: "skills",
    titleEn: "Government ITI & Skill Training Courses",
    titleTa: "அரசு தொழிற்பயிற்சி நிலையம் (ITI) & திறன் பயிற்சிகள்",
    portalName: "TN Employment & Training / Skill",
    portalUrl: "https://skilltraining.tn.gov.in/",
    focusEn: "Short-cycle, intensive trade-skill training (electrical, fitter, CNC machining, welding, refrigeration/AC, electronics mechanic, CAD/IT trades) focused directly on shop-floor readiness.",
    focusTa: "குறுகிய கால நடைமுறைத் தொழிற்பயிற்சி (மின்சாரப் பணியாளர், ஃபிட்டர், CNC, வெல்டிங், AC/குளிர்பதனப் பயிற்சி, எலக்ட்ரானிக்ஸ் மெக்கானிக்) — நேரடி தொழில்நுட்பத் திறன்களை உருவாக்குகிறது.",
    skillsDirectionsEn: "Broad directions: certified trade technician roles, industrial apprenticeships (NAPS), or self-employment/service trades.",
    skillsDirectionsTa: "பரவலான வழிகள்: சான்றிதழ் பெற்ற தொழில்நுட்பப் பணிகள், தொழிற்சாலை பயிற்சி (Apprenticeship) அல்லது சுயதொழில்.",
    checkEn: "Verify current-year trade lists, age/class eligibility, admission dates, and stipend/fee notices on skilltraining.tn.gov.in and naanmudhalvan.tn.gov.in (helpline 14417).",
    checkTa: "நடப்புத் தொழிற்பிரிவுகள், தகுதி, விண்ணப்பத் தேதிகள் மற்றும் உதவித்தொகை/கட்டண விவரங்களை skilltraining.tn.gov.in மற்றும் naanmudhalvan.tn.gov.in-ல் சரிபார்க்கவும் (உதவி எண்: 14417).",
  },
];

function resolveTrackBPathwayIds(question: string, retained: readonly string[] = []): readonly string[] {
  const explicit = detectTrackBPathwayDomainIds(question);
  return explicit.length > 0 ? explicit : retained;
}

/**
 * Deterministic bounded Track-B cross-stream comparison & verification checklist (C-T6 / C07).
 * Never invents 2026 admission dates, non-TNEA cutoffs, seat counts, or college fees;
 * surfaces governed official portal routes and a student-owned next-step checklist.
 */
export function buildTrackBPathwayComparison(input: {
  readonly question: string;
  readonly language: SupportedLanguage;
  readonly requireExplicitDecisionCue?: boolean;
  readonly retainedPathwayIds?: readonly string[];
  readonly resolvedPathwayIds?: readonly string[];
}): DecisionSupportResult | null {
  const q = input.question;
  // Avoid hijacking explicit TNEA Lateral Entry diploma boundary questions or B.Sc CS vs B.E. CSE (handled by cross-degree compare)
  if (
    /\b(?:lateral\s+entry|through\s+tnea|join\s+tnea)\b/i.test(q) &&
    !/\biti\b|skilltraining/i.test(q)
  ) {
    return null;
  }
  if (
    (/\bb\.?\s*e\.?\b|\bb\.?\s*tech\.?\b|\bcse\b/i.test(q) && !/\b(?:illama|without\s+engineering|venam|vendam|வேண்டாம்)\b/i.test(q)) &&
    !/\b(?:tnau|allied\s+health|paramedical|tndalu|\biti\b)\b/i.test(q)
  ) {
    return null;
  }
  if (detectM9ExplicitCollegeCodes(q).length >= 2) {
    return null;
  }
  const pathwayIds = input.resolvedPathwayIds ?? resolveTrackBPathwayIds(q, input.retainedPathwayIds);
  const matched = TRACK_B_PATHWAYS.filter((pathway) => pathwayIds.includes(pathway.id));
  const hasExplicitDecisionCue =
    /\b(?:compare|versus|vs\.?|difference|differ|checklist|before\s+applying|start\s+dates?|dates?|fees?|budget|scholarships?|next\s+steps?|practical\s+lab)\b|ஒப்பி|வித்தியாசம்|வேறுபாடு|முன்\s*சரிபார்க்க|அடுத்த\s*படி|தேதி|கட்டணம்|உதவித்தொகை/i.test(
      q
    );
  const asksComparisonOrDecisionChecklist = input.requireExplicitDecisionCue
    ? matched.length >= 1 && hasExplicitDecisionCue
    : matched.length >= 2 || (matched.length >= 1 && hasExplicitDecisionCue);
  if (!asksComparisonOrDecisionChecklist) return null;

  const ta = input.language === "ta";
  const selected = matched;
  const trackBGround = buildTrackBGroundedContext(q, input.language, {
    resolvedPathwayIds: pathwayIds,
    excludeEngineering: /\b(?:without\s+engineering|engineering\s+(?:venam|vendaam|vendam|illa|illama)|non[- ]engineering)\b|பொறியியல்\s*(?:வேண்டாம்|இல்லாமல்)/i.test(q),
  });

  const pathwayBlocks = selected.map((p, idx) =>
    ta
      ? `${idx + 1}. ${p.titleTa}\n• கற்றல் & திறன்கள்: ${p.focusTa}\n• பரவலான வழிகள்: ${p.skillsDirectionsTa.replace(/^பரவலான வழிகள்:\s*/, "")}\n• சரிபார்க்க வேண்டிய தளம்: ${p.checkTa} (${p.portalUrl})`
      : `${idx + 1}. ${p.titleEn}\n• Focus & skills: ${p.focusEn}\n• Broad directions: ${p.skillsDirectionsEn.replace(/^Broad directions:\s*/i, "")}\n• Official check: ${p.checkEn} (${p.portalUrl})`
  );

  const asksBudgetOrScholarship =
    /\b(?:budget|tight|fees?|cost|scholarship|concession|free|stipend)\b|கட்டணம்|செலவு|உதவித்தொகை/i.test(q);
  const schemeNote = asksBudgetOrScholarship
    ? ta
      ? "உதவித்தொகை & செலவுக் குறிப்பு: கட்டணம் கல்லூரி மற்றும் இட வகையைப் பொறுத்து மாறுபடும்; எந்த உதவித்தொகையும் தானாகக் கிடைக்காது. தகுதி மற்றும் நிபந்தனைகளைப் புதுமைப் பெண், தமிழ் புதல்வன் (மாதம் ₹1,000), Post-Matric / அரசாணை சார்ந்த அறிவிப்புகள் மற்றும் Naan Mudhalvan (naanmudhalvan.tn.gov.in) வழியாக அதிகாரப்பூர்வமாகச் சரிபார்க்கவும்."
      : "Cost & scholarship note: Fees vary by institution and seat category, and no concession is automatic. Check current eligibility rules for Pudhumai Penn, Tamil Pudhalvan (₹1,000/month), Post-Matric scholarships, and Naan Mudhalvan (naanmudhalvan.tn.gov.in) before planning your budget."
    : "";

  const unknownBoundary = ta
    ? "இங்கு சரிபார்க்கப்படாதவை (ஊகிக்கப்படாதவை): 2026 நடப்பு விண்ணப்பத் தொடக்கத் தேதிகள், தனிப்பட்ட கட்-ஆஃப் / மதிப்பெண் வரம்புகள், காலியிட எண்ணிக்கை மற்றும் கல்லூரி-குறிப்பிட்ட கட்டணங்கள் — இவற்றை மேலே உள்ள அதிகாரப்பூர்வத் தளங்களில் நேரடியாகச் சரிபார்க்கவும்."
    : "Unavailable here (never invented): Current-cycle application start dates, exact entrance/NEET/mark cutoffs, seat counts, institution rankings, and specific college fees — confirm these directly on the official portals listed.";

  const checklist = ta
    ? "அடுத்த நடைமுறைச் சரிபார்ப்புப் பட்டியல் (இறுதி முடிவு உங்களுடையதே):\n1. மேலே உள்ள அதிகாரப்பூர்வத் தளங்களில் நடப்பு ஆண்டு அறிவிப்பு & விண்ணப்பத் தேதிகளைச் சரிபார்க்கவும்.\n2. +2 பாடத் தகுதி / NEET அல்லது தகுதித் தேர்வு நிபந்தனைகளை உறுதிப்படுத்தவும்.\n3. சான்றிதழ்களை (10th/12th மதிப்பெண் பட்டியல், TC, Community, தேவைப்பட்டால் வருமான/இருப்பிடச் சான்றிதழ்) தயாராக வைத்திருக்கவும்.\n4. கல்லூரி கட்டணம், விடுதி/பயணம் மற்றும் உதவித்தொகைத் தகுதியைத் தனித்தனியே ஒப்பிடுங்கள் (உதவி எண்: 14417)."
    : "Next-step verification checklist (your choice remains strictly yours):\n1. Check official admission schedules & application windows on the governed portal(s) above.\n2. Confirm Class 12 subject rules and whether any entrance/merit test (e.g., NEET) applies.\n3. Prepare original documents early (Class 10/12 marksheets, TC, Community/Income/Nativity if applicable).\n4. Verify college-specific fees, hostel/commute costs, and scholarship terms separately (helpline: 14417).";

  const reply = [...pathwayBlocks, schemeNote, unknownBoundary, checklist].filter(Boolean).join("\n\n");

  const actions: MentorSiteAction[] = [...new Map(selected.map((p) => [p.portalId, p])).values()].slice(0, 3).map((p) => ({
    actionKind: "OPEN_OFFICIAL_SOURCE" as const,
    canonicalIds: { guideSlug: "tnea-portal" },
    payload: { url: p.portalUrl },
    displayLabel: `${p.portalName} ↗`,
    requiresConfirmation: false,
    validationResult: "VALID" as const,
  }));

  return {
    handled: true,
    kind: "TRACK_B_COMPARISON",
    reply,
    presentation: { ...trackBGround.presentation, narrative: reply },
    actions,
    evidenceCategories: ["VERIFIED", "GENERAL_GUIDANCE", "UNKNOWN"],
    suppressStaleSearch: true,
  };
}

export function buildTrackBScholarshipOrPlanGuidance(input: {
  readonly question: string;
  readonly language: SupportedLanguage;
  readonly subjectEligibilityContext?: "BIO_NO_MATH" | "MATHS_SCIENCE" | "COMMERCE_ARTS" | "DIPLOMA_ITI";
  readonly retainedPathwayIds?: readonly string[];
  readonly resolvedPathwayIds?: readonly string[];
}): DecisionSupportResult | null {
  const q = input.question.trim();
  const asksScholarshipOrBudget =
    /\b(?:budget|low\s+income|income\s+kammi|family\s+budget|scholarship|concession|stipend|government\s+(?:college|institution)|govt\.?\s+(?:college|institution)|free|affordable|fees?)\b|குடும்ப\s*பட்ஜெட்|பட்ஜெட்\s*குறைவு|குறைந்த\s*செலவு|அரசு\s*கல்லூரி|உதவித்தொகை|சலுகை/i.test(q);
  const asksStepByStepPlan =
    /\b(?:step[- ]?by[- ]?step|checklist|action\s+plan|application\s+plan|how\s+to\s+(?:explore|apply)|apply\s+(?:for\s+these|through)|official\s+(?:portals?|sites?)|verify\s+eligibility)\b|படிப்படியாக|எப்படி\s*(?:விண்ணப்பி|தெரிஞ்சுக்க|அறிந்து|சரிபார்க்க)|அதிகாரப்பூர்வ\s*தள/i.test(q);
  if (!asksScholarshipOrBudget && !asksStepByStepPlan) return null;

  const ta = input.language === "ta";
  const ctx = input.subjectEligibilityContext;
  const excludeEngineering =
    ctx === "BIO_NO_MATH" ||
    ctx === "COMMERCE_ARTS" ||
    /\b(?:without\s+engineering|engineering\s+(?:venam|vendaam|vendam|illa|illama)|non[- ]engineering)\b|பொறியியல்\s*(?:வேண்டாம்|இல்லாமல்)/i.test(q);

  const activeDomainIds = input.resolvedPathwayIds ?? resolveTrackBPathwayIds(q, input.retainedPathwayIds);
  const explicitDomainPortals = activeDomainIds
    .map((id) => TRACK_B_PATHWAYS.find((p) => p.id === id))
    .filter((p): p is TrackBPathwayDef => Boolean(p))
    .filter((p, idx, arr) => arr.findIndex((x) => x.portalId === p.portalId) === idx)
    .map((p) => ({
      id: p.portalId,
      name: p.portalId === "tnmedical"
        ? "TN Medical Selection (Allied Health / Paramedical / Medical)"
        : p.portalId === "tnau"
          ? "TNAU Admissions (B.Sc. Agriculture / Horticulture)"
          : p.titleEn,
      url: p.portalUrl,
      checkTa: p.checkTa,
      checkEn: p.checkEn,
    }));

  const defaultPortalSet =
    ctx === "BIO_NO_MATH"
      ? [
          { id: "tnmedical", name: "TN Medical Selection (Allied Health / Paramedical / Medical)", url: "https://tnmedicalselection.org/", checkTa: "அரசு மருத்துவம், செவிலியர், Allied Health & Paramedical இடங்கள் மற்றும் NEET / +2 தகுதியைச் சரிபார்க்கவும்.", checkEn: "Check government Medical, Nursing, Allied Health & Paramedical seats and NEET vs. Class 12 merit eligibility." },
          { id: "tnau", name: "TNAU Admissions (B.Sc. Agriculture / Horticulture)", url: "https://tnau.ucanapply.com/", checkTa: "அரசு வேளாண் பல்கலைக்கழகப் படிப்புகள், +2 பாடத் தகுதி & கட்டண அறிவிப்புகளைச் சரிபார்க்கவும்.", checkEn: "Check TNAU government agriculture/horticulture seats, Class 12 subject rules, and fee notices." },
          { id: "tngasa", name: "TNGASA (TN Govt Arts & Science Colleges — B.Sc. Life Sciences)", url: "https://admissionportal.tngasa.in/", checkTa: "தமிழ்நாடு அரசு கலை மற்றும் அறிவியல் கல்லூரிகளில் B.Sc. Life Sciences / Botany / Zoology / Microbiology விண்ணப்பம் & கட்டணத்தைச் சரிபார்க்கவும்.", checkEn: "Check Tamil Nadu Government Arts & Science colleges for B.Sc. Life Sciences / Botany / Zoology / Microbiology admissions and nominal fees." },
          { id: "naanmudhalvan", name: "Naan Mudhalvan & 14417 Helpline", url: "https://naanmudhalvan.tn.gov.in/", checkTa: "இலவச வழிகாட்டல், திறன் பயிற்சிகள் மற்றும் 14417 உதவி எண்ணைப் பயன்படுத்தவும்.", checkEn: "Use Naan Mudhalvan career resources and Tamil Nadu's free 14417 student helpline." },
        ]
      : ctx === "COMMERCE_ARTS"
        ? [
            { id: "tngasa", name: "TNGASA (TN Govt Arts & Science — B.Com. / BBA / B.A.)", url: "https://admissionportal.tngasa.in/", checkTa: "தமிழ்நாடு அரசு கலை மற்றும் அறிவியல் கல்லூரிகளில் B.Com., BBA, B.A. விண்ணப்பத் தேதிகள் & கட்டணத்தைச் சரிபார்க்கவும்.", checkEn: "Check Tamil Nadu Government Arts & Science colleges for B.Com., BBA, and B.A. application windows and fees." },
            { id: "tndalu", name: "TNDALU (5-Year Integrated / 3-Year Law)", url: "https://www.tndalu.ac.in/", checkTa: "அரசு சட்டக் கல்லூரிகள், 5-ஆண்டு ஒருங்கிணைந்த சட்டப் படிப்பு தகுதி & கட்டணங்களைச் சரிபார்க்கவும்.", checkEn: "Check Government Law Colleges, 5-year integrated LL.B. merit rules, and fee circulars." },
            { id: "skills", name: "TN Skill Training & Naan Mudhalvan", url: "https://naanmudhalvan.tn.gov.in/", checkTa: "திறன் பயிற்சிகள், கணக்கியல்/நிதி வழிகாட்டல் மற்றும் 14417 உதவி எண்ணைப் பயன்படுத்தவும்.", checkEn: "Check skill/career resources on Naan Mudhalvan and Tamil Nadu's 14417 helpline." },
          ]
        : ctx === "DIPLOMA_ITI"
          ? [
              { id: "tnpoly", name: "TN Polytechnic Diploma (DoTE)", url: "https://www.tnpoly.in/", checkTa: "அரசு பாலிடெக்னிக் சேர்க்கை, கட்டண அறிவிப்பு மற்றும் டிப்ளமோ படிப்புகளைச் சரிபார்க்கவும்.", checkEn: "Check TN Government Polytechnic diploma admissions and fee circulars." },
              { id: "skills", name: "TN Govt ITI & Skill Training", url: "https://skilltraining.tn.gov.in/", checkTa: "அரசு ITI தொழிற்பயிற்சி மற்றும் உதவித்தொகை விவரங்களைச் சரிபார்க்கவும்.", checkEn: "Check Government ITI trade admissions and stipend/fee notices." },
              { id: "tnea", name: "Engineering / TNEA Lateral Entry Info", url: "https://www.tneaonline.org/", checkTa: "டிப்ளமோ முடித்தபின் 2-ஆம் ஆண்டு B.E./B.Tech. Lateral Entry தகுதி & கலந்தாய்வு விதிகளை DoTE/TNEA தளத்தில் சரிபார்க்கவும்.", checkEn: "Verify Diploma-to-B.E./B.Tech. Direct Second-Year Lateral Entry admission rules through DoTE / TNEA portals." },
              { id: "naanmudhalvan", name: "Naan Mudhalvan & 14417 Helpline", url: "https://naanmudhalvan.tn.gov.in/", checkTa: "மாநில வழிகாட்டல் மற்றும் 14417 உதவி எண்ணைப் பயன்படுத்தவும்.", checkEn: "Use Naan Mudhalvan and the free 14417 student helpline." },
            ]
          : [
              { id: "tngasa", name: "TNGASA (TN Govt Arts & Science Colleges)", url: "https://admissionportal.tngasa.in/", checkTa: "அரசு கலை & அறிவியல் கல்லூரிகளின் விண்ணப்பம் மற்றும் கட்டணத்தைச் சரிபார்க்கவும்.", checkEn: "Check TN Government Arts & Science admissions and fee notices." },
              { id: "tnpoly", name: "TN Polytechnic Diploma (DoTE)", url: "https://www.tnpoly.in/", checkTa: "அரசு பாலிடெக்னிக் சேர்க்கை & கட்டண அறிவிப்புகளைச் சரிபார்க்கவும்.", checkEn: "Check TN Government Polytechnic diploma admissions and fee notices." },
              { id: "skills", name: "TN Govt ITI & Skill Training", url: "https://skilltraining.tn.gov.in/", checkTa: "அரசு ITI தொழிற்பயிற்சி மற்றும் உதவித்தொகை விவரங்களைச் சரிபார்க்கவும்.", checkEn: "Check Government ITI trade admissions and stipend/fee notices." },
              { id: "naanmudhalvan", name: "Naan Mudhalvan & 14417 Helpline", url: "https://naanmudhalvan.tn.gov.in/", checkTa: "மாநில வழிகாட்டல் மற்றும் 14417 உதவி எண்ணைப் பயன்படுத்தவும்.", checkEn: "Use Naan Mudhalvan and the free 14417 student helpline." },
            ];

  const portalSet =
    explicitDomainPortals.length > 0
      ? [
          ...explicitDomainPortals,
          { id: "naanmudhalvan", name: "Naan Mudhalvan & 14417 Helpline", url: "https://naanmudhalvan.tn.gov.in/", checkTa: "இலவச வழிகாட்டல், திறன் பயிற்சிகள் மற்றும் 14417 உதவி எண்ணைப் பயன்படுத்தவும்.", checkEn: "Use Naan Mudhalvan career resources and Tamil Nadu's free 14417 student helpline." },
        ]
      : defaultPortalSet;

  const blocks: string[] = [];
  if (asksScholarshipOrBudget) {
    blocks.push(
      ta
        ? `1. குறைந்த செலவு அரசு கல்வி நிறுவனங்கள் (${excludeEngineering ? "TNEA பொறியியல் அல்லாத உங்கள் பாடப்பிரிவுக்குப் பொருந்தும் தளங்கள்" : "அதிகாரப்பூர்வ தளங்கள்"}):\n${portalSet.map((p) => `• ${p.name}: ${p.checkTa} (${p.url})`).join("\n")}`
        : `1. Government institutions with lower statutory fees (${excludeEngineering ? "applicable to your non-TNEA stream — TNEA Engineering is excluded" : "verified portals"}):\n${portalSet.map((p) => `• ${p.name}: ${p.checkEn} (${p.url})`).join("\n")}`
    );
    blocks.push(
      ta
        ? "2. சரிபார்க்க வேண்டிய தமிழ்நாடு அரசு உதவித்தொகைத் திட்டங்கள் (எந்தத் திட்டமும் தானாகக் கிடைக்காது; தகுதி நிபந்தனைகளை அதிகாரப்பூர்வமாக உறுதிப்படுத்தவும்):\n• புதுமைப் பெண் (Pudhumai Penn) & தமிழ் புதல்வன் (Tamil Pudhalvan): தமிழ்நாடு அரசுப் பள்ளிகளில் 6–12 படித்த தகுதியுடைய மாணவ/மாணவிகளுக்கு உயர்கல்விப் படிப்புக்கு மாதம் ₹1,000 உதவித்தொகை (அரசு அறிவிப்பு மற்றும் சரிபார்ப்புக்கு உட்பட்டது).\n• Post-Matric & BC / MBC / DNC / SC / ST / Minority உதவித்தொகைகள்: குடும்ப வருமான வரம்பு, சாதி/வருமானச் சான்றிதழ் மற்றும் கல்லூரி வகைக்கு ஏற்ப மாநில நலத்துறை அறிவிப்புகளில் சரிபார்க்கவும்.\n• முதல் பட்டதாரி (First Graduate) சலுகை: குறிப்பிட்ட தொழிற்கல்விப் படிப்புகளுக்கு மட்டுமே பொருந்தும்; நீங்கள் தேர்ந்தெடுக்கும் படிப்புக்குப் பொருந்துமா என்பதை அதிகாரப்பூர்வத் தளத்தில் சரிபார்க்கவும்.\n• கூடுதல் வழிகாட்டலுக்கு தமிழ்நாடு அரசின் இலவச 14417 உதவி எண்ணையும் Naan Mudhalvan (https://naanmudhalvan.tn.gov.in/) தளத்தையும் அணுகலாம்."
        : "2. Tamil Nadu Government scholarship schemes to verify (no scheme applies automatically — confirm current eligibility rules officially):\n• Pudhumai Penn & Tamil Pudhalvan: ₹1,000/month higher-education assistance for eligible students who studied Classes 6–12 in Tamil Nadu Government schools (subject to official scheme terms and verification).\n• Post-Matric & BC / MBC / DNC / SC / ST / Minority scholarships: Verify family income ceiling, community/income certificate requirements, and course coverage on official TN Welfare department / college notices.\n• First Graduate concession: Applies only to specified professional courses under government orders — confirm whether your chosen course qualifies on its official admission portal.\n• Free official guidance: Call Tamil Nadu's 14417 student helpline or check Naan Mudhalvan (https://naanmudhalvan.tn.gov.in/)."
    );
  }
  if (asksStepByStepPlan) {
    blocks.push(
      ta
        ? `${asksScholarshipOrBudget ? "3" : "1"}. அதிகாரப்பூர்வத் தளங்களில் ஆராய்ந்து விண்ணப்பிக்கும் படிப்படியான திட்டம்:\n• படி 1 — பாடத் தகுதி & நுழைவுத் தேர்வு சரிபார்ப்பு: தேர்ந்தெடுக்கும் படிப்புக்கு +2 மதிப்பெண் அடிப்படையா அல்லது NEET போன்ற நுழைவுத் தேர்வு தேவையா என்பதைக் கீழே உள்ள அதிகாரப்பூர்வத் தளங்களில் உறுதிப்படுத்தவும்.\n• படி 2 — சான்றிதழ்களை முன்கூட்டியே தயார் செய்தல்: 10th & 12th மதிப்பெண் பட்டியல், TC, Community, Income (வருமானம்), Nativity மற்றும் (தேவைப்பட்டால்) 6–12 அரசுப் பள்ளிப் பயில்வுச் சான்றிதழ்.\n• படி 3 — அதிகாரப்பூர்வத் தளங்களில் மட்டும் விண்ணப்பித்தல்:\n${portalSet.map((p) => `  - ${p.name}: ${p.url}`).join("\n")}\n• படி 4 — மொத்தச் செலவு & உதவித்தொகை ஒப்பீடு: கல்லூரி கட்டணம், விடுதி, உணவு, பயணம் மற்றும் புதுமைப் பெண் / தமிழ் புதல்வன் / Post-Matric தகுதியைத் தனித்தனியே சரிபார்த்து உங்கள் இறுதி முடிவை நீங்களே எடுங்கள் (உதவி எண்: 14417).`
        : `${asksScholarshipOrBudget ? "3" : "1"}. Step-by-step plan to explore and apply through verified official portals:\n• Step 1 — Confirm subject & entrance rules: Verify whether each chosen course uses Class 12 marks or an entrance test (such as NEET) directly on its official portal.\n• Step 2 — Prepare original documents early: Class 10 & 12 marksheets, Transfer Certificate (TC), Community certificate, Income certificate, Nativity certificate (if required), and Class 6–12 Government School study records (verify official format as applicable).\n• Step 3 — Apply only through the verified official portals:\n${portalSet.map((p) => `  - ${p.name}: ${p.url}`).join("\n")}\n• Step 4 — Compare total cost & scholarships before deciding: Check tuition, hostel, mess, commute, and Pudhumai Penn / Tamil Pudhalvan / Post-Matric eligibility separately (free helpline: 14417).`
    );
  }
  blocks.push(
    ta
      ? "இங்கு சரிபார்க்கப்படாதவை (ஊகிக்கப்படாதவை): 2026 நடப்பு விண்ணப்பத் தொடக்கத் தேதிகள், தனிப்பட்ட கட்-ஆஃப் மதிப்பெண்கள் மற்றும் கல்லூரி-குறிப்பிட்ட கட்டணங்கள் — இவற்றை மேலே உள்ள அதிகாரப்பூர்வத் தளங்களில் நேரடியாகச் சரிபார்க்கவும்."
      : "Unavailable here (never invented): Current-cycle application start dates, exact entrance/mark cutoffs, seat counts, and college-specific fees — confirm these directly on the verified official portals above."
  );

  const stateSchemes = extractRequestedKnowledgeUnitIds(q).filter((id) => id === "K08" || id === "K09");
  const reply = completeRequestedOfficialKnowledge(blocks.join("\n\n"), stateSchemes, input.language);
  const presentation: MentorStructuredPresentation = {
    kind: "awareness_cards",
    narrative: reply,
    track: "tn_awareness",
    title: ta ? "பொருந்தும் அதிகாரப்பூர்வ தமிழ்நாடு தளங்கள் & உதவித்தொகை வழிகாட்டி" : "Applicable Official TN Portals & Next Steps",
    summary: ta
      ? "உங்கள் பாடப்பிரிவுக்குப் பொருந்தும் அதிகாரப்பூர்வத் தளங்களையும் உதவித்தொகை சரிபார்ப்புகளையும் கீழே பாருங்கள்."
      : "Use the verified official portals below that apply to your stream and check current scholarship and application rules.",
    caveat: ta
      ? "ஆழமான சரிபார்க்கப்பட்ட கட்-ஆஃப் தேடல் TNEA பொறியியலுக்கு மட்டுமே; பிற படிப்புகளின் தேதிகள், தகுதி மற்றும் கட்டணத்தை அதிகாரப்பூர்வ தளங்களில் சரிபார்க்கவும்."
      : "Deep verified cutoff lookup is for TNEA Engineering only; verify dates, eligibility, and fees for other tracks on their official portals.",
    nextStep: ta
      ? "கீழே உள்ள அதிகாரப்பூர்வத் தளங்களைத் திறந்து நடப்பு ஆண்டு அறிவிப்பைச் சரிபார்க்கவும் (இலவச உதவி எண்: 14417)."
      : "Open the verified official portals below to check current-cycle notices (free helpline: 14417).",
    sources: portalSet.map((p) => ({
      title: p.name,
      authority: "Official Tamil Nadu admissions / education portal",
      cycle: "Current cycle: verify on portal",
      url: p.url,
    })),
    cards: portalSet.map((p) => ({
      id: p.id,
      title: p.name,
      subtitle: ta ? p.checkTa : p.checkEn,
      officialUrl: p.url,
      accessBadge: p.id === "naanmudhalvan" ? "Helpline / Scheme" as const : "Official portal" as const,
    })),
  };

  const actions: MentorSiteAction[] = portalSet.slice(0, 3).map((p) => ({
    actionKind: "OPEN_OFFICIAL_SOURCE" as const,
    canonicalIds: { guideSlug: "tnea-portal" },
    payload: { url: p.url },
    displayLabel: `${p.name.split("(")[0].trim()} ↗`,
    requiresConfirmation: false,
    validationResult: "VALID" as const,
  }));

  return {
    handled: true,
    kind: "TRACK_B_COMPARISON",
    reply,
    presentation,
    actions,
    evidenceCategories: ["VERIFIED", "GENERAL_GUIDANCE", "UNKNOWN"],
    suppressStaleSearch: true,
  };
}

/**
 * Unified Track-B Composer: fulfills BOTH comparison and scholarship/checklist
 * obligations when requested together instead of allowing generic checklists to
 * preempt requested cross-stream comparisons.
 */
export function composeTrackBGuidance(input: {
  readonly question: string;
  readonly language: SupportedLanguage;
  readonly subjectEligibilityContext?: "BIO_NO_MATH" | "MATHS_SCIENCE" | "COMMERCE_ARTS" | "DIPLOMA_ITI";
  readonly retainedPathwayIds?: readonly string[];
  readonly resolvedPathwayIds?: readonly string[];
  readonly requireExplicitDecisionCue?: boolean;
}): DecisionSupportResult | null {
  const resolvedPathwayIds = input.resolvedPathwayIds ?? resolveTrackBPathwayIds(input.question, input.retainedPathwayIds);
  const cmpRes = buildTrackBPathwayComparison({
    question: input.question,
    language: input.language,
    resolvedPathwayIds,
    requireExplicitDecisionCue: input.requireExplicitDecisionCue,
  });
  const planRes = buildTrackBScholarshipOrPlanGuidance({
    question: input.question,
    language: input.language,
    subjectEligibilityContext: input.subjectEligibilityContext,
    resolvedPathwayIds,
  });
  if (cmpRes && planRes) {
    // Merge comparison insights with portal/scholarship blocks cleanly without duplicating checklist headers
    const asksCompare =
      /\b(?:compare|versus|vs\.?|difference|differ|scope|career)\b|ஒப்பி|வித்தியாசம்|வேறுபாடு/i.test(input.question);
    const mergedReply = asksCompare
      ? `${cmpRes.reply}\n\n${planRes.reply}`
      : planRes.reply;
    const mergedCardsMap = new Map<string, { id: string; title: string; subtitle: string; officialUrl?: string; accessBadge: "Deep lookup live" | "Official portal" | "Helpline / Scheme" }>();
    for (const pres of [cmpRes.presentation, planRes.presentation]) {
      if (pres?.kind === "awareness_cards") {
        for (const c of pres.cards) {
          if (!mergedCardsMap.has(c.id)) mergedCardsMap.set(c.id, c);
        }
      }
    }
    const mergedSourcesMap = new Map<string, { title: string; authority: string; cycle?: string; url?: string }>();
    for (const pres of [cmpRes.presentation, planRes.presentation]) {
      if (pres?.kind === "awareness_cards") {
        for (const s of pres.sources) {
          const k = s.url ?? s.title;
          if (!mergedSourcesMap.has(k)) {
            mergedSourcesMap.set(k, {
              title: s.title,
              authority: s.authority ?? "Official Tamil Nadu admissions / education portal",
              ...(s.cycle ? { cycle: s.cycle } : {}),
              ...(s.url ? { url: s.url } : {}),
            });
          }
        }
      }
    }
    const mergedActionsMap = new Map<string, MentorSiteAction>();
    for (const a of [...cmpRes.actions, ...planRes.actions]) {
      const k = typeof a.payload.url === "string" && a.payload.url ? a.payload.url : a.displayLabel;
      if (!mergedActionsMap.has(k)) mergedActionsMap.set(k, a);
    }
    const basePres =
      planRes.presentation?.kind === "awareness_cards"
        ? planRes.presentation
        : cmpRes.presentation?.kind === "awareness_cards"
          ? cmpRes.presentation
          : undefined;
    return {
      handled: true,
      kind: "TRACK_B_COMPARISON",
      reply: mergedReply,
      ...(basePres
        ? {
            presentation: {
              ...basePres,
              narrative: mergedReply,
              cards: [...mergedCardsMap.values()],
              sources: [...mergedSourcesMap.values()],
            },
          }
        : {}),
      actions: [...mergedActionsMap.values()].slice(0, 4),
      evidenceCategories: ["VERIFIED", "GENERAL_GUIDANCE", "UNKNOWN"],
      suppressStaleSearch: true,
    };
  }
  return planRes ?? cmpRes;
}

export function isExplicitTneaDecisionRequest(question: string): boolean {
  return /\b(?:review\b.*(?:choices?|options?|shortlist)|open\b.*(?:shortlist|choice\s*planner)|step[- ]by[- ]step.*(?:choice|shortlist|decide)|organize\b.*(?:choices?|shortlist)|decide\s+my\s+own\s+order|(?:prepare|build|make|create|plan)\b.*(?:shortlist|choice\s*list)|shortlist\s+(?:epdi|eppadi|how))\b|விருப்பப்?\s*பட்டியல(?:்|ை).*(?:திற|பார்|வரிசை|தயார்|அமை|ஒழுங்குபடுத்த)|shortlist.*(?:தயார்|எப்படி|ஒழுங்குபடுத்த|வரிசைப்படுத்து)|என்\s*விருப்பங்களை/i.test(
    question
  );
}

/**
 * Deterministic TNEA decision-support summary & student-controlled shortlist trigger (C-T6 / C06).
 * Preserves full manual inclusion/order ownership; never recommends or ranks options.
 */
export function buildTneaDecisionReview(input: {
  readonly question: string;
  readonly language: SupportedLanguage;
  readonly comparisonOptions?: readonly MentorComparisonOptionState[];
  readonly shortlistIdsInOrder?: readonly string[];
  readonly forceFromValidatedIntent?: boolean;
}): DecisionSupportResult | null {
  if (!input.forceFromValidatedIntent && !isExplicitTneaDecisionRequest(input.question)) return null;
  const ta = input.language === "ta";
  const cmpOpts = input.comparisonOptions ?? [];
  const shortlist = input.shortlistIdsInOrder ?? [];

  const optionLines: string[] = [];
  const actions: MentorSiteAction[] = [
    {
      actionKind: "OPEN_SHORTLIST",
      canonicalIds: {},
      payload: { section: "shortlist" },
      displayLabel: ta ? "எனது விருப்பப் பட்டியலைத் திறக்கவும் →" : "Open My Shortlist / Choice Planner →",
      requiresConfirmation: false,
      validationResult: "VALID",
    },
  ];

  const seenColleges = new Set<string>();
  for (const [idx, opt] of cmpOpts.entries()) {
    const letter = String.fromCharCode(65 + idx);
    const meta = opt.collegeCode ? COHORT_300_METADATA[opt.collegeCode] : undefined;
    const off = opt.collegeCode && opt.branchCode
      ? HISTORICAL_OBSERVATIONS.getGovernedOffering(opt.collegeCode, opt.branchCode)
      : undefined;
    const collegeLabel = meta ? `${meta.name} (${meta.code}, ${meta.district})` : opt.collegeCode ?? (ta ? "தேர்ந்தெடுத்த கல்லூரி" : "Selected college");
    const progLabel = off
      ? `${off.programmeName} (${off.programmeCode})`
      : opt.branchCode
        ? formatM9BranchLabel(opt.branchCode, input.language)
        : (ta ? "பிரிவை உறுதிப்படுத்தவும்" : "Specify branch");
    optionLines.push(
      ta
        ? `• விருப்பம் ${letter}: ${collegeLabel} — ${progLabel}`
        : `• Option ${letter}: ${collegeLabel} — ${progLabel}`
    );
    if (opt.collegeCode && COHORT_300_METADATA[opt.collegeCode] && !seenColleges.has(opt.collegeCode) && actions.length < 4) {
      seenColleges.add(opt.collegeCode);
      actions.push({
        actionKind: "OPEN_COLLEGE",
        canonicalIds: { collegeCode: opt.collegeCode },
        payload: { collegeCode: opt.collegeCode },
        displayLabel: `${meta?.name.split(",")[0] ?? opt.collegeCode} (${opt.collegeCode})`,
        requiresConfirmation: false,
        validationResult: "VALID",
      });
    }
  }

  for (const slId of shortlist.slice(0, 5)) {
    const [cCode, bCode] = slId.split("~");
    if (!cCode || !bCode) continue;
    const meta = COHORT_300_METADATA[cCode];
    const off = HISTORICAL_OBSERVATIONS.getGovernedOffering(cCode, bCode);
    const line = `• ${meta ? `${meta.name} (${cCode})` : cCode} — ${off ? `${off.programmeName} (${bCode})` : bCode}`;
    if (!optionLines.some((l) => l.includes(cCode) && l.includes(bCode))) {
      optionLines.push(line);
    }
  }

  const lines: string[] = [];
  if (optionLines.length > 0) {
    lines.push(
      ta
        ? `1. உங்கள் தற்போதைய விருப்பங்கள் (${optionLines.length} — இது தரவரிசை அல்ல):\n${optionLines.join("\n")}`
        : `1. Options currently in focus (${optionLines.length} — presented neutrally, not ranked):\n${optionLines.join("\n")}`
    );
  } else {
    lines.push(
      ta
        ? "1. இப்போது ஒப்பிடப்பட்ட அல்லது சேர்க்கப்பட்ட விருப்பங்கள் இல்லை; கல்லூரிகள் அல்லது விருப்பப் பட்டியல் பக்கத்தில் உங்கள் விருப்பங்களை நீங்களே சேர்த்து வரிசைப்படுத்தலாம்."
        : "1. No compared or shortlisted options are active yet — open your shortlist / choice planner to add and order colleges manually."
    );
  }

  lines.push(
    ta
      ? "2. வரிசைப்படுத்தும் முன் நீங்களே சரிபார்க்க வேண்டிய 4 படிகள்:\n• பாடத்திட்டம் & ஆர்வம்: முதலில் நீங்கள் உண்மையில் படிக்க விரும்பும் கல்லூரி–பிரிவை மேலே வைக்கவும் (பாதுகாப்புக் கல்லூரியை முதலில் வைத்துவிடாதீர்கள்).\n• 2024–2026 முந்தைய ஒதுக்கீட்டுத் தரவு & பிரிவு வகை (Regular vs Self-Supporting): பிரிவுக் குறியீடுகள் (CS vs CM, EC vs EM) சரியாக உள்ளதா எனப் பார்க்கவும்.\n• 4-ஆண்டு மொத்தச் செலவு: கல்வி, விடுதி, உணவு, பயணம் மற்றும் பொருந்தக்கூடிய சலுகைகளைக் கல்லூரித் தளத்தில் உறுதிப்படுத்தவும்.\n• இறுதி உரிமை: விருப்பப் பட்டியலில் சேர்ப்பது, நீக்குவது மற்றும் முன்னுரிமை வரிசைப்படுத்துவது முழுமையாக உங்களுடையதே."
      : "2. Four checks before setting your own preference order:\n• Genuine preference first: place options you most prefer above backup choices so Upward Movement works in your favour.\n• Exact programme & variant identity: double-check 4-digit college codes and Regular vs. Self-Supporting (SS) codes (e.g., CS vs. CM, EC vs. EM).\n• Verified vs. unknown costs: confirm current tuition, hostel, mess, commute, and statutory concession eligibility on official college notices.\n• Student-owned decision: only you decide what to add, remove, or reorder — use the shortlist tool below."
  );

  const presentation: MentorStructuredPresentation = {
    kind: "guided_explanation",
    track: "tnea",
    title: ta ? "மாணவர் கட்டுப்பாட்டு விருப்பப் பட்டியல் சரிபார்ப்பு" : "Student-Controlled Choice Review",
    summary: ta
      ? "இறுதி விருப்பப் பட்டியலும் வரிசையும் முழுமையாக உங்களுடையது; கீழே உள்ள கருவிகளைத் திறந்து நீங்களே ஒழுங்கமைக்கலாம்."
      : "You stay in full control of inclusion and choice order — open your shortlist/choice planner below to organize your list.",
    points: lines,
    unknowns: [
      ta
        ? "நடப்பு ஆண்டு கட்டணங்கள், விடுதிச் செலவு மற்றும் துறைப் பாடத்திட்டங்களை அதிகாரப்பூர்வக் கல்லூரித் தளத்தில் சரிபார்க்கவும்."
        : "Verify current-year fees, hostel charges, and department syllabi directly on official college portals.",
    ],
    caveat: ta
      ? "எந்தக் கல்லூரியையும் பாதுகாப்பானது/சிறந்தது என வரிசைப்படுத்தவோ சேர்க்கை உறுதி சொல்லவோ மாட்டோம்."
      : "Options are never ranked, auto-reordered, or labeled as safe/dream predictions.",
    nextStep: ta
      ? "கீழே உள்ள 'எனது விருப்பப் பட்டியலைத் திறக்கவும்' பொத்தானை அழுத்தி உங்கள் வரிசையை நீங்களே அமைக்கவும்."
      : "Click 'Open My Shortlist / Choice Planner' below to review and arrange your own order.",
    sources: [
      {
        title: ta ? "அதிகாரப்பூர்வ TNEA தளம் (tneaonline.org)" : "Official TNEA Portal (tneaonline.org)",
        authority: "DoTE Tamil Nadu",
        cycle: "2026",
        url: "https://www.tneaonline.org/",
      },
    ],
  };

  return {
    handled: true,
    kind: "TNEA_DECISION_REVIEW",
    reply: lines.join("\n\n"),
    presentation,
    actions,
    evidenceCategories: ["VERIFIED", "GENERAL_GUIDANCE", "UNKNOWN"],
  };
}
