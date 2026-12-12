import { COHORT_300_METADATA } from "../m5/cohort-metadata.ts";
import { HISTORICAL_OBSERVATIONS } from "../m5/historical-data.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import type { CommunityCategory } from "../m5/types.ts";
import type { MentorSiteAction, StudentPreferenceContext } from "./types.ts";

export interface M9Stage3HandoffSignal {
  readonly cutoff: string | null;
  readonly community: CommunityCategory | null;
  readonly districts: readonly string[];
  readonly type: "GOVERNMENT" | "AIDED" | "SFC" | "UNIVERSITY" | null;
  readonly branch: string | null;
  readonly isCutoffOrCommunityQuery: boolean;
  readonly isCollegeFilterQuery: boolean;
}

const VALID_DISTRICTS = new Set(
  Object.values(COHORT_300_METADATA)
    .map((m) => m.district.trim())
    .filter(Boolean)
);

const VALID_BRANCHES = new Set(
  HISTORICAL_OBSERVATIONS.getAllGovernedOfferings().map((o) => o.programmeCode.toUpperCase())
);

const DISTRICT_PATTERNS: readonly { district: string; taLabel: string; pattern: RegExp }[] = [
  { district: "Chennai", taLabel: "சென்னை", pattern: /\bchennai\b|சென்னை/i },
  { district: "Coimbatore", taLabel: "கோவை", pattern: /\bcoimbatore\b|கோவை|கோயம்புத்தூர்/i },
  { district: "Madurai", taLabel: "மதுரை", pattern: /\bmadurai\b|மதுரை/i },
  { district: "Tiruchirappalli", taLabel: "திருச்சி", pattern: /\b(?:tiruchirappalli|trichy)\b|திருச்சி/i },
  { district: "Salem", taLabel: "சேலம்", pattern: /\bsalem\b|சேலம்/i },
  { district: "Erode", taLabel: "ஈரோடு", pattern: /\berode\b|ஈரோடு/i },
  { district: "Vellore", taLabel: "வேலூர்", pattern: /\bvellore\b|வேலூர்/i },
  { district: "Thanjavur", taLabel: "தஞ்சாவூர்", pattern: /\bthanjavur\b|தஞ்சாவூர்/i },
  { district: "Tirunelveli", taLabel: "திருநெல்வேலி", pattern: /\btirunelveli\b|திருநெல்வேலி/i },
  { district: "Kanchipuram", taLabel: "காஞ்சிபுரம்", pattern: /\bkanchipuram\b|காஞ்சிபுரம்/i },
  { district: "Chengalpattu", taLabel: "செங்கல்பட்டு", pattern: /\bchengalpattu\b|செங்கல்பட்டு/i },
  { district: "Dindigul", taLabel: "திண்டுக்கல்", pattern: /\bdindigul\b|திண்டுக்கல்/i },
  { district: "Namakkal", taLabel: "நாமக்கல்", pattern: /\bnamakkal\b|நாமக்கல்/i },
  { district: "Villupuram", taLabel: "விழுப்புரம்", pattern: /\bvillupuram\b|விழுப்புரம்/i },
  { district: "Thoothukudi", taLabel: "தூத்துக்குடி", pattern: /\bthoothukudi\b|தூத்துக்குடி/i },
  { district: "Krishnagiri", taLabel: "கிருஷ்ணகிரி", pattern: /\bkrishnagiri\b|கிருஷ்ணகிரி/i },
  { district: "Tiruvannamalai", taLabel: "திருவண்ணாமலை", pattern: /\btiruvannamalai\b|திருவண்ணாமலை/i },
  { district: "Cuddalore", taLabel: "கடலூர்", pattern: /\bcuddalore\b|கடலூர்/i },
  { district: "Virudhunagar", taLabel: "விருதுநகர்", pattern: /\bvirudhunagar\b|விருதுநகர்/i },
  { district: "Kanniyakumari", taLabel: "கன்னியாகுமரி", pattern: /\b(?:kanniyakumari|kanyakumari)\b|கன்னியாகுமரி/i },
];

const DISTRICT_TA_MAP = new Map(DISTRICT_PATTERNS.map((d) => [d.district, d.taLabel]));

const BRANCH_RULES: readonly { code: string; taLabel: string; enLabel: string; pattern: RegExp }[] = [
  { code: "CS", taLabel: "CS (கணினி அறிவியல்)", enLabel: "CSE / CS", pattern: /\b(?:CSE|Computer\s+Science)\b|\bCS\b|கம்ப்யூட்டர்\s*சயின்ஸ்|கணினி\s*அறிவியல்/i },
  { code: "AD", taLabel: "AD (AI & DS)", enLabel: "AI & DS", pattern: /\b(?:AI\s*&?\s*DS|AIDS|Artificial\s+Intelligence)\b|செயற்கை\s*நுண்ணறிவு/i },
  { code: "EC", taLabel: "EC (ECE)", enLabel: "ECE", pattern: /\b(?:ECE|Electronics\s+and\s+Communication)\b|\bEC\b|எலக்ட்ரானிக்ஸ்/i },
  { code: "EE", taLabel: "EE (EEE)", enLabel: "EEE", pattern: /\b(?:EEE|Electrical\s+and\s+Electronics)\b|\bEE\b/i },
  { code: "ME", taLabel: "ME (இயந்திரப் பொறியியல்)", enLabel: "Mechanical (ME)", pattern: /\b(?:mech|mechanical(?:\s+engineering)?)\b|மெக்கானிக்கல்|இயந்திரப்\s*பொறியியல்/i },
  { code: "ME", taLabel: "ME (இயந்திரப் பொறியியல்)", enLabel: "Mechanical (ME)", pattern: /\bME\b/ },
  { code: "CE", taLabel: "CE (கட்டுமானப் பொறியியல்)", enLabel: "Civil (CE)", pattern: /\bcivil(?:\s+engineering)?\b|சிவில்|கட்டுமானப்\s*பொறியியல்/i },
  { code: "CE", taLabel: "CE (கட்டுமானப் பொறியியல்)", enLabel: "Civil (CE)", pattern: /\bCE\b/ },
  { code: "IT", taLabel: "IT (தகவல் தொழில்நுட்பம்)", enLabel: "IT", pattern: /\binformation\s+technology\b|தகவல்\s*தொழில்நுட்ப/i },
  { code: "IT", taLabel: "IT (தகவல் தொழில்நுட்பம்)", enLabel: "IT", pattern: /\bIT\b/ },
  { code: "AU", taLabel: "AU (வாகனப் பொறியியல்)", enLabel: "Automobile (AU)", pattern: /\bautomobile(?:\s+engineering)?\b|வாகனப்\s*பொறியியல்/i },
  { code: "BM", taLabel: "BM (உயிர்மருத்துவம்)", enLabel: "Biomedical (BM)", pattern: /\bbiomedical(?:\s+engineering)?\b|உயிர்மருத்துவ/i },
  { code: "CH", taLabel: "CH (வேதிப் பொறியியல்)", enLabel: "Chemical (CH)", pattern: /\bchemical(?:\s+engineering)?\b|வேதிப்\s*பொறியியல்/i },
  { code: "BT", taLabel: "BT (உயிரித் தொழில்நுட்பம்)", enLabel: "Biotech (BT)", pattern: /\bbiotechnology\b|உயிரித்\s*தொழில்நுட்ப/i },
  { code: "FD", taLabel: "FD (உணவுத் தொழில்நுட்பம்)", enLabel: "Food Tech (FD)", pattern: /\bfood\s+technology\b|உணவுத்\s*தொழில்நுட்ப/i },
];

function extractCutoff(question: string): string | null {
  const re = /(?:^|[\s,;(])((?:200(?:\.0{1,2})?|1\d{2}(?:\.\d{1,2})?|[789]\d(?:\.\d{1,2})?))(?![\d.])/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(question)) !== null) {
    const token = match[1];
    const after = question.slice(match.index + match[0].length);
    if (/^\s*%/.test(after) || /^(?:th|st|nd|rd)\b/i.test(after)) continue;
    const val = Number(token);
    if (Number.isFinite(val) && val >= 70 && val <= 200) {
      return token;
    }
  }
  return null;
}

function extractCommunity(question: string, hasCutoff: boolean): CommunityCategory | null {
  const upperMatch = question.match(/\b(OC|BC|BCM|MBC|SC|SCA|ST)\b(?!\.)/);
  if (upperMatch) return upperMatch[1] as CommunityCategory;
  if (
    hasCutoff ||
    /\b(?:community|category|quota|cutoff|cut-off|marks?)\b|வகுப்பு|பிரிவு|கட்-?ஆஃப்|மதிப்பெண்/i.test(question)
  ) {
    const ciMatch = question.match(/\b(oc|bc|bcm|mbc|sc|sca|st)\b(?!\.)/i);
    if (ciMatch) return ciMatch[1].toUpperCase() as CommunityCategory;
  }
  return null;
}

function extractDistricts(question: string, preferences?: StudentPreferenceContext): string[] {
  const qDistricts: string[] = [];
  for (const item of DISTRICT_PATTERNS) {
    if (item.pattern.test(question) && VALID_DISTRICTS.has(item.district)) {
      qDistricts.push(item.district);
    }
  }
  if (qDistricts.length > 0) return [...new Set(qDistricts)];

  const prefLoc = preferences?.location ?? "";
  if (!prefLoc) return [];
  const pDistricts: string[] = [];
  for (const part of prefLoc.split(",")) {
    const trimmed = part.trim();
    if (VALID_DISTRICTS.has(trimmed)) pDistricts.push(trimmed);
  }
  if (pDistricts.length > 0) return [...new Set(pDistricts)];

  for (const item of DISTRICT_PATTERNS) {
    if (item.pattern.test(prefLoc) && VALID_DISTRICTS.has(item.district)) {
      pDistricts.push(item.district);
    }
  }
  return [...new Set(pDistricts)];
}

function extractInstitutionType(
  question: string,
  preferences?: StudentPreferenceContext
): M9Stage3HandoffSignal["type"] {
  if (/\b(?:govt\.?\s*)?aided\b|அரசு\s*உதவி/i.test(question)) return "AIDED";
  if (/\buniversity\s+(?:college|dept|department)\b|பல்கலைக்கழக\s*கல்லூரி/i.test(question)) return "UNIVERSITY";
  if (/\b(?:self[- ]financing|private|sfc)\b|சுயநிதி|தனியார்/i.test(question)) return "SFC";
  if (/\b(?:govt\.?|government)\b|அரசு(?:ப்|க்)?\s*(?:பொறியியல்\s*)?(?:கல்லூரி|$)/i.test(question)) return "GOVERNMENT";
  if ((preferences?.constraints ?? "").includes("government colleges")) return "GOVERNMENT";
  return null;
}

function extractBranch(question: string, preferences?: StudentPreferenceContext): string | null {
  for (const rule of BRANCH_RULES) {
    if (rule.pattern.test(question) && VALID_BRANCHES.has(rule.code)) {
      return rule.code;
    }
  }
  const interests = new Set(
    (preferences?.interests ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  if (interests.has("machines") && !interests.has("computing") && VALID_BRANCHES.has("ME")) return "ME";
  if (interests.has("computing") && !interests.has("machines") && VALID_BRANCHES.has("CS")) return "CS";
  if (interests.has("electronics") && !interests.has("biology") && !interests.has("computing") && VALID_BRANCHES.has("EC")) return "EC";
  if (interests.has("chemistry") && !interests.has("biology") && VALID_BRANCHES.has("CH")) return "CH";
  if (interests.has("biology") && !interests.has("chemistry") && VALID_BRANCHES.has("BM")) return "BM";
  return null;
}

export function detectM9Stage3Handoff(
  question: string,
  preferences?: StudentPreferenceContext
): M9Stage3HandoffSignal {
  const cutoff = extractCutoff(question);
  const community = extractCommunity(question, cutoff !== null);
  const districts = extractDistricts(question, preferences);
  const type = extractInstitutionType(question, preferences);
  const branch = extractBranch(question, preferences);

  const isCutoffOrCommunityQuery =
    cutoff !== null ||
    (community !== null &&
      (/\b(?:cutoff|cut-off|marks?|compare|eligible|list|colleges?)\b|கட்-?ஆஃப்|மதிப்பெண்|கல்லூரி|ஒப்பிடு/i.test(question) ||
        question.trim().length <= 24));

  const isCollegeFilterQuery =
    (districts.length > 0 || type !== null) &&
    (/\b(?:colleges?|list|show|browse|filter|find)\b|கல்லூரி|பட்டியல்|பார்க்க|காட்டு/i.test(question) ||
      question.trim().split(/\s+/).length <= 8);

  return {
    cutoff,
    community,
    districts,
    type,
    branch,
    isCutoffOrCommunityQuery,
    isCollegeFilterQuery,
  };
}

function formatDistrictLabel(district: string, language: SupportedLanguage): string {
  return language === "ta" ? DISTRICT_TA_MAP.get(district) ?? district : district;
}

function formatBranchLabel(branchCode: string, language: SupportedLanguage): string {
  const hit = BRANCH_RULES.find((r) => r.code === branchCode);
  if (!hit) return branchCode;
  return language === "ta" ? hit.taLabel : hit.enLabel;
}

function formatTypeLabel(type: NonNullable<M9Stage3HandoffSignal["type"]>, language: SupportedLanguage): string {
  if (language === "ta") {
    if (type === "GOVERNMENT") return "அரசுக் கல்லூரிகள்";
    if (type === "AIDED") return "அரசு உதவி பெறும் கல்லூரிகள்";
    if (type === "UNIVERSITY") return "பல்கலைக்கழகக் கல்லூரிகள்";
    return "சுயநிதிக் கல்லூரிகள்";
  }
  if (type === "GOVERNMENT") return "Government colleges";
  if (type === "AIDED") return "Government-Aided colleges";
  if (type === "UNIVERSITY") return "University departments/colleges";
  return "Self-Financing colleges";
}

export function buildM9CutoffHandoffReply(
  signal: M9Stage3HandoffSignal,
  language: SupportedLanguage
): string {
  const ta = language === "ta";
  const parts: string[] = [];
  if (signal.branch) parts.push(ta ? `துறை: ${formatBranchLabel(signal.branch, ta ? "ta" : "en")}` : `Branch: ${formatBranchLabel(signal.branch, "en")}`);
  if (signal.districts.length > 0) {
    const label = signal.districts.map((d) => formatDistrictLabel(d, language)).join(", ");
    parts.push(ta ? `மாவட்டம்: ${label}` : `District: ${label}`);
  }
  if (signal.type) parts.push(ta ? `வகை: ${formatTypeLabel(signal.type, "ta")}` : `Type: ${formatTypeLabel(signal.type, "en")}`);

  const scopeLine =
    parts.length > 0
      ? ta
        ? `நீங்கள் குறிப்பிட்ட விருப்பங்கள் (${parts.join(" · ")}) தயார்நிலையில் உள்ளன.`
        : `Your current filters (${parts.join(" · ")}) are ready.`
      : ta
        ? "கடந்த ஆண்டுத் தரவுடன் ஒப்பிட்டுப் பார்க்கலாம்."
        : "You can compare your marks against historical allotment observations.";

  if (ta) {
    return (
      `உங்கள் கட்-ஆஃப் மற்றும் சமூகப் பிரிவு விவரங்கள் AI-க்கு அனுப்பப்படாது; அவை நேரடியாக ஒப்பீட்டுக் கருவியில் மட்டுமே பயன்படும். ${scopeLine}\n\n` +
      `கீழே உள்ள பொத்தானை அழுத்தி 2024–2026 முந்தைய ஒதுக்கீட்டு குறைந்தபட்ச மதிப்பெண்களையும் கல்லூரிகளையும் உடனே ஒப்பிட்டுப் பாருங்கள். இது சேர்க்கை உத்தரவாதமோ இறுதி கட்-ஆஃப் மதிப்பெண்ணோ அல்ல; உங்கள் விருப்பப் பட்டியலை நீங்களே வரிசைப்படுத்தலாம்.`
    );
  }
  return (
    `Your cutoff and community stay private in your browser tools and are never sent to AI. ${scopeLine}\n\n` +
    `Tap a button below to open the deterministic cutoff comparison view with 2024–2026 provisional allotment observations and matching colleges. Historical observations are not official closing cutoffs or admission guarantees, and final choice order always belongs to you.`
  );
}

export function proposeM9HandoffActions(
  signal: M9Stage3HandoffSignal,
  language: SupportedLanguage
): MentorSiteAction[] {
  const ta = language === "ta";
  const proposed: MentorSiteAction[] = [];

  if (signal.isCutoffOrCommunityQuery) {
    const prefixTa = signal.cutoff && signal.community
      ? `${signal.cutoff} (${signal.community}) — `
      : signal.cutoff
        ? `${signal.cutoff} — `
        : signal.community
          ? `${signal.community} — `
          : "";
    const prefixEn = signal.cutoff && signal.community
      ? `${signal.cutoff} (${signal.community}) — `
      : signal.cutoff
        ? `${signal.cutoff} — `
        : signal.community
          ? `${signal.community} — `
          : "";

    const buildPostPayload = (district?: string) => ({
      mode: "POST_COMPARISON",
      ...(signal.cutoff ? { cutoff: signal.cutoff } : {}),
      ...(signal.community ? { community: signal.community } : {}),
      ...(district ? { district } : {}),
      ...(signal.type ? { type: signal.type } : {}),
      ...(signal.branch ? { branch: signal.branch } : {}),
    });

    if (signal.districts.length >= 2) {
      for (const dist of signal.districts.slice(0, 2)) {
        const distLabel = formatDistrictLabel(dist, language);
        proposed.push({
          actionKind: "REQUEST_FILTER_VIEW",
          canonicalIds: {},
          payload: buildPostPayload(dist),
          displayLabel: ta
            ? `${prefixTa}${distLabel} ஒப்பீடு திறக்கவும் →`
            : `${prefixEn}Open ${distLabel} comparison →`,
          requiresConfirmation: true,
          validationResult: "VALID",
        });
      }
      proposed.push({
        actionKind: "REQUEST_FILTER_VIEW",
        canonicalIds: {},
        payload: buildPostPayload(undefined),
        displayLabel: ta ? "அனைத்து மாவட்ட ஒப்பீடு →" : "All districts comparison →",
        requiresConfirmation: true,
        validationResult: "VALID",
      });
    } else {
      const onlyDist = signal.districts[0];
      const distLabel = onlyDist ? formatDistrictLabel(onlyDist, language) : "";
      proposed.push({
        actionKind: "REQUEST_FILTER_VIEW",
        canonicalIds: {},
        payload: buildPostPayload(onlyDist),
        displayLabel: ta
          ? `${prefixTa}${distLabel ? `${distLabel} ` : ""}கட்-ஆஃப் ஒப்பீட்டைத் திறக்கவும் →`
          : `${prefixEn}Open ${distLabel ? `${distLabel} ` : ""}cutoff comparison →`,
        requiresConfirmation: true,
        validationResult: "VALID",
      });
      if (onlyDist || signal.type || signal.branch) {
        proposed.push({
          actionKind: "REQUEST_FILTER_VIEW",
          canonicalIds: {},
          payload: {
            mode: "COLLEGES_GET",
            ...(onlyDist ? { district: onlyDist } : {}),
            ...(signal.type ? { type: signal.type } : {}),
            ...(signal.branch ? { branch: signal.branch } : {}),
          },
          displayLabel: ta ? "பொருந்தும் கல்லூரிகளைப் பார் →" : "Browse matching colleges →",
          requiresConfirmation: true,
          validationResult: "VALID",
        });
      }
    }
    return proposed;
  }

  if (signal.districts.length > 0 || signal.type) {
    if (signal.districts.length >= 2) {
      for (const dist of signal.districts.slice(0, 2)) {
        const distLabel = formatDistrictLabel(dist, language);
        const govtTagTa = signal.type === "GOVERNMENT" ? " அரசு" : "";
        const govtTagEn = signal.type === "GOVERNMENT" ? " Govt" : "";
        proposed.push({
          actionKind: "REQUEST_FILTER_VIEW",
          canonicalIds: {},
          payload: {
            mode: "COLLEGES_GET",
            district: dist,
            ...(signal.type ? { type: signal.type } : {}),
            ...(signal.branch ? { branch: signal.branch } : {}),
          },
          displayLabel: ta
            ? `${distLabel}${govtTagTa} கல்லூரிகளைப் பார் →`
            : `Browse ${distLabel}${govtTagEn} colleges →`,
          requiresConfirmation: true,
          validationResult: "VALID",
        });
      }
    } else {
      const onlyDist = signal.districts[0];
      const distLabel = onlyDist ? formatDistrictLabel(onlyDist, language) : "";
      const typeTagTa = signal.type === "GOVERNMENT" ? " அரசு" : "";
      const typeTagEn = signal.type === "GOVERNMENT" ? " Govt" : "";
      proposed.push({
        actionKind: "REQUEST_FILTER_VIEW",
        canonicalIds: {},
        payload: {
          mode: "COLLEGES_GET",
          ...(onlyDist ? { district: onlyDist } : {}),
          ...(signal.type ? { type: signal.type } : {}),
          ...(signal.branch ? { branch: signal.branch } : {}),
        },
        displayLabel: ta
          ? `${distLabel ? `${distLabel}` : ""}${typeTagTa} கல்லூரிகளைப் பார் →`.trim()
          : `Browse ${distLabel}${typeTagEn} colleges →`.replace(/\s+/g, " "),
        requiresConfirmation: true,
        validationResult: "VALID",
      });
    }
  }

  return proposed;
}
