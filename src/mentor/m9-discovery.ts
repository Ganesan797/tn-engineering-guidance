import { APPROVED_BRANCH_COPY, isReleasedBranchCopy } from "../m4/branch-copy.ts";
import type { StudentPreferenceContext } from "./types.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";

/** Equal-status educational exploration. Codes and copy must pass the M4 release gate. */
const fields = [
  { code: "CS", name: ["கணினி அறிவியல் மற்றும் பொறியியல்", "Computer Science and Engineering"], interests: ["computing", "mathematics"] },
  { code: "AD", name: ["செயற்கை நுண்ணறிவு மற்றும் தரவு அறிவியல்", "Artificial Intelligence and Data Science"], interests: ["computing", "mathematics"] },
  { code: "EC", name: ["மின்னணுவியல் மற்றும் தகவல் தொடர்புப் பொறியியல்", "Electronics and Communication Engineering"], interests: ["electronics", "physics"] },
  { code: "EE", name: ["மின்னியல் மற்றும் மின்னணுவியல் பொறியியல்", "Electrical and Electronics Engineering"], interests: ["electronics", "physics"] },
  { code: "BM", name: ["உயிர்மருத்துவப் பொறியியல்", "Biomedical Engineering"], interests: ["electronics", "biology"] },
  { code: "ME", name: ["இயந்திரப் பொறியியல்", "Mechanical Engineering"], interests: ["machines", "design", "building and repair"] },
  { code: "AU", name: ["வாகனப் பொறியியல்", "Automobile Engineering"], interests: ["machines", "design"] },
  { code: "CE", name: ["கட்டுமானப் பொறியியல்", "Civil Engineering"], interests: ["design", "building and repair"] },
  { code: "BT", name: ["உயிரித் தொழில்நுட்பம்", "Biotechnology"], interests: ["biology", "chemistry"] },
  { code: "CH", name: ["வேதிப் பொறியியல்", "Chemical Engineering"], interests: ["chemistry"] },
  { code: "FD", name: ["உணவுத் தொழில்நுட்பம்", "Food Technology"], interests: ["chemistry", "biology"] },
] as const;

const conceptTa: Record<string, string> = {
  computing: "கணினி", mathematics: "கணிதம்", electronics: "மின்னணுவியல்", physics: "இயற்பியல்",
  biology: "உயிரியல்", chemistry: "வேதியியல்", machines: "இயந்திரங்கள்", design: "வடிவமைப்பு",
  "building and repair": "உருவாக்கம் அல்லது பழுதுபார்ப்பு",
};

export interface M9DiscoveryCard {
  readonly code: string;
  readonly name: string;
  readonly reason: string;
  readonly learning: string;
  readonly investigate: string;
}

export interface M9Discovery {
  readonly status: "READY" | "NEED_INTEREST" | "HELD";
  readonly cards: readonly M9DiscoveryCard[];
  readonly locationReminder: string | null;
}

const released = new Map(APPROVED_BRANCH_COPY.filter(isReleasedBranchCopy).map(profile => [profile.id, profile]));
const related: Record<string, readonly string[]> = {
  CS: ["AD"], AD: ["CS"], EC: ["EE", "BM"], EE: ["EC"], BM: ["EC", "BT"],
  ME: ["AU", "CE"], AU: ["ME"], CE: ["ME"], BT: ["BM", "FD"], CH: ["FD"], FD: ["BT"],
};

function explicitlyAskedCode(question: string): string | null {
  const q = question.toLowerCase();
  const named: readonly [RegExp, string][] = [
    [/biomedical|உயிர்மருத்துவ/, "BM"], [/biotechnology|உயிரித் தொழில்நுட்ப/, "BT"],
    [/food technology|உணவுத் தொழில்நுட்ப/, "FD"], [/automobile|வாகனப் பொறியியல்/, "AU"],
    [/civil engineering|கட்டுமானப் பொறியியல்/, "CE"], [/mechanical engineering|இயந்திரப் பொறியியல்/, "ME"],
    [/electronics and communication|மின்னணுவியல் மற்றும் தகவல்/, "EC"],
    [/electrical and electronics|மின்னியல் மற்றும் மின்னணுவியல்/, "EE"],
    [/computer science|கணினி அறிவியல்/, "CS"], [/ai and data science|செயற்கை நுண்ணறிவு/, "AD"],
    [/chemical engineering|வேதிப் பொறியியல்/, "CH"],
  ];
  const match = named.find(([pattern]) => pattern.test(q));
  if (match) return match[1];
  const code = question.match(/\b(?:CS|AD|EC|EE|BM|ME|AU|CE|BT|CH|FD)\b/i)?.[0].toUpperCase();
  return code ?? null;
}

export function discoverM9Fields(
  preferences: StudentPreferenceContext,
  question: string,
  language: SupportedLanguage,
): M9Discovery {
  const ta = language === "ta";
  const interests = new Set((preferences.interests ?? "").split(",").map(value => value.trim().toLowerCase()).filter(Boolean));
  const direct = explicitlyAskedCode(question);
  const unknownMatch = question.match(/(?:branch|programme|படிப்பு|பாடப்பிரிவு)\s+([A-Z]{2})\b/);
  const unknownCode = unknownMatch?.[1] ?? null;
  const locationReminder = preferences.location || preferences.constraints
    ? ta
      ? "கல்லூரிகளைப் பார்க்கும்போது இடம், பயணம், செலவு ஆகியவற்றைத் தனியாகச் சரிபார்க்கவும்; இந்தத் துறைக் குறிப்பு அருகிலுள்ள கல்லூரியில் அந்தப் படிப்பு இருப்பதை உறுதிப்படுத்தாது."
      : "Check location, travel and costs on each college page; a field card does not establish a nearby offering."
    : null;
  if (unknownCode && !released.has(unknownCode)) return { status: "HELD", cards: [], locationReminder };
  const codes: string[] = [];
  if (direct && released.has(direct)) codes.push(direct, ...(related[direct] ?? []));
  for (const interest of interests) {
    for (const field of fields) if (field.interests.some(value => value === interest)) codes.push(field.code);
  }
  const unique = [...new Set(codes)].filter(code => released.has(code)).slice(0, 4);
  if (unique.length < 2) return { status: "NEED_INTEREST", cards: [], locationReminder };
  const cards = unique.map(code => {
    const field = fields.find(item => item.code === code)!;
    const profile = released.get(code)!;
    const matchingInterest = field.interests.find(value => interests.has(value));
    const reason = matchingInterest
      ? ta
        ? `நீங்கள் ${conceptTa[matchingInterest]} பற்றி ஆர்வம் தெரிவித்ததால் காட்டப்படுகிறது.`
        : `Shown because you expressed interest in ${matchingInterest}.`
      : ta
        ? `நீங்கள் ${direct} பற்றிக் கேட்டதால், ஒப்பிட்டுப் பார்க்க இந்தத் துறையும் காட்டப்படுகிறது.`
        : `Also shown for comparison because you asked about ${direct}.`;
    const paragraphs = profile.copy[language].split("\n");
    return { code, name: field.name[ta ? 0 : 1], reason, learning: paragraphs[1], investigate: paragraphs[4] };
  });
  return { status: "READY", cards, locationReminder };
}
