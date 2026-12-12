import type { StudentPreferenceContext } from "./types.ts";

// Coarse labels only: no raw personal statements or identifiers are retained.
const concepts = {
  interests: [["mathematics", /math|கணித/i], ["physics", /physics|இயற்பியல்/i], ["computing", /coding|computer|programming|கணினி|நிரலாக்க/i], ["design", /design|drawing|வரை|வடிவமை/i], ["machines", /machine|இயந்திர/i], ["electronics", /electronic|circuit|மின்னணு/i], ["chemistry", /chemistry|வேதியியல்/i], ["biology", /biology|உயிரியல்/i], ["building and repair", /building|repair|பழுது/i]],
  strengths: [["problem solving", /problem.solv|சிக்கல்.*தீர/i], ["hands-on learning", /hands.on|practical learning|செய்முறை/i], ["reading", /reading|படிப்பது|வாசி/i]],
  concerns: [["beginner in coding", /new to coding|no coding|coding beginner|coding தெரியாது|நிரலாக்கம் தெரியாது/i], ["uncertain interests", /not sure|confused|தெரியவில்லை|குழப்ப/i]],
  location: [["Chennai", /\b(?:chennai|madras)\b|சென்னை/i], ["Coimbatore", /\b(?:coimbatore|kovai)\b|கோவை|கோயம்புத்தூர்/i], ["Madurai", /madurai|மதுரை/i], ["Tiruchirappalli", /trichy|tiruch|திருச்சி/i], ["Salem", /salem|சேலம்/i], ["Erode", /erode|ஈரோடு/i], ["Vellore", /vellore|வேலூர்/i], ["Tirunelveli", /\b(?:tirunelveli|nellai)\b|திருநெல்வேலி/i]],
  constraints: [["commute from home", /commut|near home|travel|வீட்டிலிருந்து|பயண/i], ["budget to check", /budget|afford|செலவு|கட்டணம்/i], ["family responsibilities", /family respons|குடும்பப் பொறுப்பு/i], ["government colleges", /\bgovt\.?\s*(?:college|clg)|government\s*college|அரசு(?:ப்|க்)?\s*(?:பொறியியல்\s*)?கல்லூரி/i]],
} as const;

export function updateM9Preferences(prior: StudentPreferenceContext, question: string, edited?: StudentPreferenceContext): StudentPreferenceContext {
  const result: Record<string, string> = {};
  for (const [field, choices] of Object.entries(concepts)) {
    const input = edited ? String(edited[field as keyof StudentPreferenceContext] ?? "") : question;
    // In a correction, the discarded preference must not be read as a fresh interest.
    const interestInput = field === "interests" && !edited
      ? (() => {
          const tamilAfter = input.match(/[^,;]+?க்கு\s+பதிலாக\s+(.+)/i)?.[1];
          if (tamilAfter) return tamilAfter;
          if (/பதிலாக/i.test(input) && /[;,]/.test(input)) return input.split(/[;,]/)[0];
          return input.split(/\binstead of\b/i)[0];
        })()
      : input;
    const labels = choices.filter(([label, re]) => (re.test(interestInput) || interestInput.includes(label)) && !(field === "interests" && label === "computing" && /new to coding|no coding|coding தெரியாது|நிரலாக்கம் தெரியாது/i.test(interestInput))).map(([label]) => label);
    const replace = edited || /instead|actually|correction|rather|பதிலாக|திருத்த/i.test(input);
    if (edited || labels.length) result[field] = !replace && field === "interests" ? [...new Set([...(prior.interests ?? "").split(", ").filter(Boolean), ...labels])].join(", ") : labels.join(", ");
    else if (prior[field as keyof StudentPreferenceContext]) result[field] = String(prior[field as keyof StudentPreferenceContext]);
  }
  return result;
}
