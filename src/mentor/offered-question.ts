import type { AllowedMentorPage } from "./types.ts";

export type OfferedTopic = "APPLICATION_DOCUMENTS" | "CHOICE_ORDER";
export interface PendingOffer { readonly topic: OfferedTopic; readonly page?: AllowedMentorPage; readonly expiresAt: number }

const OFFER_TTL_MS = 5 * 60 * 1000;
const ASSENT = /^(?:yes(?: please)?|yeah|yep|sure|ok(?:ay)?|please|tell me|go ahead|ஆமா(?:ம்)?|ஆம்|சரி|சொல்லு(?:ங்க)?|aama(?:m)?|seri|sari|sollunga)[.!?\s]*$/iu;
const DECLINE = /^(?:no(?: thanks| thank you)?|nope|not now|later|வேண்டாம்|வேணாம்|இல்லை|பிறகு|vendam|vendaam|venam|illa)[.!?\s]*$/iu;

export function offeredReplyKind(question: string): "ACCEPT" | "DECLINE" | "OTHER" {
  const q = question.trim();
  return ASSENT.test(q) ? "ACCEPT" : DECLINE.test(q) ? "DECLINE" : "OTHER";
}

/** Only these reviewed topics can be offered; no model-authored action is retained. */
export function detectReviewedOffer(reply: string, now = Date.now()): PendingOffer | null {
  const tail = reply.slice(-280).split(/(?<=[.!?])\s+|\n/).at(-1) ?? "";
  if (!/[?？]|வேண்டுமா|விருப்பமா/i.test(tail)) return null;
  const invitation = /would you like|do you want|shall i|want me to|வேண்டுமா|விருப்பமா|தெரிஞ்சுக்க/i;
  if (!invitation.test(tail)) return null;
  const topic: OfferedTopic | null = /documents?|certificates?|ஆவண|சான்றிதழ்/i.test(tail)
    ? "APPLICATION_DOCUMENTS"
    : /choice\s*(?:order|filling|entry)|preference\s*order|விருப்ப\s*வரிசை|விருப்பப்\s*பதிவு/i.test(tail)
      ? "CHOICE_ORDER" : null;
  return topic ? { topic, expiresAt: now + OFFER_TTL_MS } : null;
}

export function reviewedOfferQuestion(topic: OfferedTopic, _language: "ta" | "en"): string {
  if (topic === "APPLICATION_DOCUMENTS") return "What are the required documents for TNEA counselling and certificate verification?";
  return "Should I order my TNEA choice preferences by previous cutoff marks?";
}
