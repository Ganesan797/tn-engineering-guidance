import type { StudentPreferenceContext } from "./types.ts";
import { toNormalizedMentorText } from "./tamil-language-aliases.ts";

// Coarse labels only: no raw personal statements or identifiers are retained.
const concepts = {
  interests: [["mathematics", /math|கணித/i], ["physics", /physics|இயற்பியல்/i], ["computing", /coding|computer|programming|கணினி|நிரலாக்க/i], ["design", /design|drawing|வரைவது|வரைதல்|வரைபடம்|வரைய\s*(?:பிடிக்கும்|விரும்ப)|வடிவமை/i], ["machines", /machine|robotics|இயந்திர|கருவிகள்/i], ["electronics", /electronic|circuit|மின்னணு/i], ["chemistry", /chemistry|வேதியியல்/i], ["biology", /biology|உயிரியல்/i], ["building and repair", /building|repair|பழுது/i], ["practical / field work", /\b(?:outdoor|field\s*work|site\s*work|hands-on|workshop|trade\s*skills)\b|செய்முறை|களப்?\s*பணி/i], ["healthcare / helping people", /\b(?:medical|healthcare|patient|paramedical|allied\s*health|nursing)\b|மருத்துவ|துணை\s*மருத்துவ/i], ["commerce / finance / law", /\b(?:commerce|account(?:s|ing)|finance|law|llb)\b|வணிகவியல்|சட்டம்/i]],
  strengths: [["problem solving", /problem.solv|சிக்கல்.*தீர/i], ["hands-on learning", /hands.on|practical learning|செய்முறை|பிரித்துப்\s*பார்ப்ப/i], ["reading", /reading|படிப்பது|வாசி/i], ["laboratory work", /\b(?:labs?|laboratory|materials?)\b|ஆய்வக/i]],
  concerns: [["beginner in coding", /new to coding|no coding|coding beginner|coding தெரியாது|நிரலாக்கம் தெரியாது/i], ["uncertain interests", /not sure|confused|தெரியவில்லை|குழப்ப/i]],
  location: [["Chennai", /\b(?:chennai|madras)\b|சென்னை/i], ["Coimbatore", /\b(?:coimbatore|kovai)\b|கோவை|கோயம்புத்தூர(?:்|ில்|ுக்கு|ில)?/i], ["Madurai", /madurai|மதுரை/i], ["Tiruchirappalli", /trichy|tiruch|திருச்சி/i], ["Salem", /salem|சேல(?:ம்|த்தில்|த்திற்கு|த்த)/i], ["Erode", /erode|ஈரோ(?:டு|ட்டில்|ட்ட)/i], ["Vellore", /vellore|வேலூர(?:்|ில்|ுக்கு)?/i], ["Tirunelveli", /\b(?:tirunelveli|nellai)\b|திருநெல்வேலி/i]],
  constraints: [["commute from home", /commut|near home|travel|வீட்டிலிருந்து|பயண/i], ["budget to check", /budget|afford|செலவு|கட்டணம்/i], ["family responsibilities", /family respons|குடும்பப் பொறுப்பு/i], ["government colleges", /\bgovt\.?\s*(?:college|clg)|government\s*college|அரசு(?:ப்|க்)?\s*(?:பொறியியல்\s*)?கல்லூரி/i]],
} as const;

const SCHOOL_HISTORY_RE = /(?:private|govt\.?|government|aided|self[- ]?financing)\s*schools?|(?:அரசுப்?|தனியார்|உதவி\s*பெறும்)\s*பள்ளி(?:கள்|யில்|களில்)?/gi;
const CLEAR_GOVT_CONSTRAINT_RE =
  /\b(?:any|all)\s+(?:types?\s+of\s+)?(?:college\s+)?(?:types?|colleges?)\b|(?:எல்லா|அனைத்து)\s*(?:type|வகை(?:யான)?)\s*(?:colleges?|கல்லூரி)|எந்த\s*வகை\s*கல்லூரி|\b(?:not|no|never|don't|didn't|did\s+not|without|avoid)\b[^.;,!?]{0,28}\b(?:govt\.?|government)\b|\b(?:govt\.?|government)\s*(?:college|clg)?[^.;,!?]{0,28}(?:சொல்லவே\s*இல்ல(?:ை)?|சொல்லல|கேட்கவில்லை|கேக்கல|வேண்டாம்|இல்லை|இல்ல|not|vendaam)|அரசு(?:ப்|க்)?\s*(?:பொறியியல்\s*)?கல்லூரி[^.;,!?]{0,24}(?:வேண்டாம்|இல்லை|இல்ல|சொல்லவே\s*இல்ல(?:ை)?|கேட்கவில்லை|கேக்கல)/i;

export function updateM9Preferences(prior: StudentPreferenceContext, question: string, edited?: StudentPreferenceContext): StudentPreferenceContext {
  const normalizedQuestion = toNormalizedMentorText(question);
  const result: Record<string, string> = {};
  const clearGovt = !edited && CLEAR_GOVT_CONSTRAINT_RE.test(normalizedQuestion);
  for (const [field, choices] of Object.entries(concepts)) {
    const rawInput = edited ? String(edited[field as keyof StudentPreferenceContext] ?? "") : normalizedQuestion;
    const input = field === "constraints" && !edited ? rawInput.replace(SCHOOL_HISTORY_RE, " ") : rawInput;
    // In a correction, the discarded preference must not be read as a fresh interest.
    const interestInput = field === "interests" && !edited
      ? (() => {
          const tamilAfter = input.match(/[^,;]+?க்கு\s+பதிலாக\s+(.+)/i)?.[1];
          if (tamilAfter) return tamilAfter;
          if (/பதிலாக/i.test(input) && /[;,]/.test(input)) return input.split(/[;,]/)[0];
          return input.split(/\binstead of\b/i)[0];
        })()
      : input;
    const statedInterest = edited || /\b(?:i\s+(?:like|love|enjoy|prefer|want|am\s+interested\s+in)|my\s+interest|interested\s+in|prefer|pidikkum|pidikkuthu|viruppam)\b|எனக்கு.{0,65}(?:பிடிக்கும்|ஆர்வம்|விருப்பம்)|(?:பிடிக்கும்|ஆர்வம்|விருப்பம்)/i.test(interestInput);
    const labels = choices
      .filter(
        ([label, re]) =>
          (field !== "interests" || statedInterest) &&
          (re.test(interestInput) || interestInput.includes(label)) &&
          !(
            field === "interests" &&
            label === "computing" &&
            /new to coding|no coding|coding தெரியாது|நிரலாக்கம் தெரியாது|\b(?:not\s+(?:sitting\s+in\s+front\s+of|interested\s+in|liking?|wanting?)\s+(?:a\s+)?(?:computer|coding|programming|software|it\b)|don't\s+(?:like|want)\s+(?:coding|computer|programming|software|it\s+job)|avoid\s+(?:coding|computer)|(?:coding|software|it)\s+(?:job\s+)?(?:pidikkadhu|vendam|vendaam|venam))\b|(?:கணினி|கோடிங்|நிரலாக்கம்)[^.;,!?]{0,28}(?:பிடிக்காது|வேண்டாம்|விரும்பவில்லை)/i.test(
              interestInput
            )
          )
      )
      .map(([label]) => label)
      .filter((label) => !(field === "constraints" && clearGovt && label === "government colleges"));
    const replace = edited || /instead|actually|correction|rather|பதிலாக|திருத்த/i.test(input);
    if (edited || labels.length) {
      result[field] = !replace && field === "interests" ? [...new Set([...(prior.interests ?? "").split(", ").filter(Boolean), ...labels])].join(", ") : labels.join(", ");
    } else if (prior[field as keyof StudentPreferenceContext]) {
      if (field === "constraints" && clearGovt) {
        const remaining = String(prior.constraints)
          .split(",")
          .map((s) => s.trim())
          .filter((s) => Boolean(s) && s !== "government colleges");
        if (remaining.length > 0) result[field] = remaining.join(", ");
      } else {
        result[field] = String(prior[field as keyof StudentPreferenceContext]);
      }
    }
  }
  return result;
}
