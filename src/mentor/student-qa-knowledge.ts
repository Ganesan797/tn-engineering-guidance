import { STUDENT_QA_KNOWLEDGE_DATA } from "./student-qa-data.ts";
import type { SupportedLanguage } from "../m5/bilingual-copy.ts";

export type StudentQaIntent =
  | "UNDERSTANDING"
  | "COMPARISON"
  | "DECISION_SUPPORT"
  | "PREPARATION"
  | "COUNSELLING_PROCESS"
  | "FINANCIAL_PLANNING"
  | "COLLEGE_VERIFICATION"
  | "REASSURANCE";

export interface StudentQaTopic {
  readonly id: string;
  readonly order: number;
  readonly icon: string;
  readonly en: { readonly title: string; readonly summary: string };
  readonly ta: { readonly title: string; readonly summary: string };
}

export interface StudentQaLocalized {
  readonly question: string;
  readonly answer: string;
}

export interface StudentQaEntry {
  readonly id: string;
  readonly topic: string;
  readonly intent: StudentQaIntent;
  readonly tags: readonly string[];
  readonly branchCodes: readonly string[];
  readonly relatedIds: readonly string[];
  readonly sources: readonly string[];
  readonly reviewStatus: string;
  readonly en: StudentQaLocalized;
  readonly ta: StudentQaLocalized;
}

export interface StudentQaKnowledgeCollection {
  readonly schemaVersion: string;
  readonly reviewNote: string;
  readonly topics: readonly StudentQaTopic[];
  readonly entries: readonly StudentQaEntry[];
}

let cachedCollection: StudentQaKnowledgeCollection | null = null;

export function validateStudentQaCollection(raw: StudentQaKnowledgeCollection): StudentQaKnowledgeCollection {
  if (!raw || !Array.isArray(raw.topics) || !Array.isArray(raw.entries)) {
    throw new Error("Invalid student Q&A knowledge collection structure");
  }
  const topicIds = new Set(raw.topics.map((t) => t.id));
  if (topicIds.size !== raw.topics.length) {
    throw new Error("Duplicate topic IDs in student Q&A collection");
  }
  const entryIds = new Set<string>();
  for (const e of raw.entries) {
    if (!e.id || entryIds.has(e.id)) throw new Error(`Duplicate or missing Q&A ID: ${e.id}`);
    entryIds.add(e.id);
    if (!topicIds.has(e.topic)) throw new Error(`Unknown topic ${e.topic} on ${e.id}`);
    if (!e.en?.question?.trim() || !e.en?.answer?.trim()) throw new Error(`Incomplete EN copy on ${e.id}`);
    if (!e.ta?.question?.trim() || !e.ta?.answer?.trim()) throw new Error(`Incomplete TA copy on ${e.id}`);
    if (!e.reviewStatus?.trim()) throw new Error(`Missing reviewStatus on ${e.id}`);
  }
  for (const e of raw.entries) {
    for (const rel of e.relatedIds) {
      if (!entryIds.has(rel)) throw new Error(`Broken relatedId ${rel} on ${e.id}`);
    }
  }
  return raw;
}

export function loadStudentQaKnowledge(): StudentQaKnowledgeCollection {
  if (cachedCollection) return cachedCollection;
  cachedCollection = validateStudentQaCollection(STUDENT_QA_KNOWLEDGE_DATA);
  return cachedCollection;
}

export interface ContextualSuggestionInput {
  readonly question: string;
  readonly language: SupportedLanguage;
  readonly activeIntent?: string | null;
  readonly activeBranches?: readonly string[];
  readonly activeColleges?: readonly string[];
  readonly studentInterests?: string | null;
  readonly priorQuestions?: readonly string[];
  readonly excludedIds?: readonly string[];
  readonly topicLabel?: string | null;
  readonly turnCount: number;
  readonly maxSuggestions?: number;
}

function normalizeText(text: string): string {
  return text.toLocaleLowerCase().replace(/[^\p{L}\p{N}\s]+/gu, " ").replace(/\s+/g, " ").trim();
}

function extractKeywords(text: string): Set<string> {
  const stop = new Set([
    "what", "is", "the", "and", "or", "to", "of", "in", "for", "a", "an", "my", "me", "i",
    "do", "can", "will", "how", "should", "about", "with", "on", "at", "are", "not", "it",
    "என்ன", "எப்படி", "எது", "எந்த", "நான்", "எனக்கு", "பற்றி", "உள்ள", "மற்றும்", "அல்லது", "ஒரு",
  ]);
  const tokens = normalizeText(text).split(" ").filter((t) => t.length >= 2 && !stop.has(t));
  return new Set(tokens);
}

const TOPIC_SIGNAL_RULES: readonly { topic: string; pattern: RegExp }[] = [
  { topic: "S01", pattern: /\b(?:what\s+is\s+engineering|maths?|mathematics|where\s+(?:do|should)\s+i\s+start|zero\s+knowledge)\b|இன்ஜினியரிங்\s*என்றால்|பொறியியல்\s*என்றால்|கணக்கு|கணிதம்|எங்கிருந்து\s*தொடங்க/i },
  { topic: "S02", pattern: /\b(?:b\.?\s*sc|why\s+(?:should\s+i\s+)?(?:study\s+)?engineering|don.t\s+know\s+what\s+i|interest|undecided)\b|பி\.?எஸ்சி|ஏன்\s*இன்ஜினியரிங்|ஆர்வம்\s*இருக்கிறது\s*என்றே\s*தெரிய/i },
  { topic: "S03", pattern: /\b(?:cse|it|coding|programming|ai\s*&?\s*ds|data\s+science|laptop)\b|கணினி\s*அறிவியல்|கோடிங்|நிரலாக்கம்|மடிக்கணினி/i },
  { topic: "S04", pattern: /\b(?:mech|mechanical|production|machines?|automobile|civil|workshop)\b|மெக்கானிக்கல்|இயந்திர|ப்ரொடக்‌ஷன்|உற்பத்தி|வாகன|கட்டுமான/i },
  { topic: "S05", pattern: /\b(?:ai\b|artificial\s+intelligence|future|jobs?|four\s+years|skills?|tamil[- ]medium|english)\b|செயற்கை\s*நுண்ணறிவு|வேலை\s*இருக்குமா|நான்கு\s*வருட|நாலு\s*வருட|திறமை/i },
  { topic: "S06", pattern: /\b(?:cut[\s-]?off|low\s+cutoff|rank|community\s+rank|previous[- ]year|last\s+year|seat\s+confirm|worried)\b|கட்-?ஆஃப்|தரவரிசை|ரேங்க்|பயம்|பயமாக|குறைவாக|போன\s*வருட/i },
  { topic: "S07", pattern: /\b(?:fees?|tuition|budget|afford|first\s+graduate|scholarship|concession|hostel|mess|loan|government\s+and\s+private)\b|கட்டணம்|செலவு|முதல்\s*பட்டதாரி|சலுகை|உதவித்தொகை|விடுதி|உணவு|கல்விக்?\s*கடன்/i },
  { topic: "S08", pattern: /\b(?:gct|psg|placement|salary|package|visit|campus|good\s+college|labs?|facilities|compare\s+two)\b|வேலைவாய்ப்பு|பிளேஸ்மென்ட்|சம்பளம்|நேரில்\s*பார்க்க|ஆய்வகம்|நல்ல\s*கல்லூரி/i },
  { topic: "S09", pattern: /\b(?:friends?|peers?|parents?|family|pressure|ece|eee|eie|electronics)\b|நண்பர்கள்|பெற்றோர்|வீட்டில்|எலக்ட்ரானிக்ஸ்|மின்னணு/i },
  { topic: "S10", pattern: /\b(?:tnea|counselling|choice\s*filling|upward\s*movement|documents?|certificates?|round|locking)\b|கலந்தாய்வு|விருப்பப்?\s*பதிவு|மேல்நோக்கிய|ஆவண|சான்றிதழ்|பூட்டுதல்/i },
];

const ALREADY_ASKED_OVERLAP_THRESHOLD = 0.6;

function looksAlreadyAsked(candidate: StudentQaEntry, priorNorms: readonly string[], priorKeywords: readonly Set<string>[]): boolean {
  const cTexts = [normalizeText(candidate.en.question), normalizeText(candidate.ta.question)];
  const cKeys = [extractKeywords(candidate.en.question), extractKeywords(candidate.ta.question)];
  for (let i = 0; i < priorNorms.length; i += 1) {
    const p = priorNorms[i];
    if (!p) continue;
    if (cTexts.some((c) => c === p || (p.length >= 16 && (c.includes(p) || p.includes(c))))) return true;
    const pk = priorKeywords[i];
    if (pk.size === 0) continue;
    for (const ck of cKeys) {
      if (ck.size === 0) continue;
      let shared = 0;
      for (const tok of ck) if (pk.has(tok)) shared += 1;
      const ratio = shared / Math.min(ck.size, pk.size);
      if (shared >= 2 && ratio >= ALREADY_ASKED_OVERLAP_THRESHOLD) return true;
    }
  }
  return false;
}

/**
 * Selects up to 3 relevant, unasked follow-up questions from the shared reviewed
 * Q&A collection based on current intent, topic, branches/colleges, interests, and history.
 * Never overrides Mentor reasoning; returns [] rather than filling with irrelevant prompts.
 */
export function findMatchingStudentQaIds(question: string): string[] {
  const q = question.trim();
  if (!q) return [];
  const collection = loadStudentQaKnowledge();
  const qNorm = normalizeText(q);
  const qKeys = extractKeywords(q);
  return collection.entries
    .filter((entry) => looksAlreadyAsked(entry, [qNorm], [qKeys]))
    .map((entry) => entry.id);
}

export function selectContextualQaSuggestions(input: ContextualSuggestionInput): string[] {
  const maxItems = input.maxSuggestions ?? 3;
  if (input.turnCount >= 8 || maxItems <= 0) return [];

  const collection = loadStudentQaKnowledge();
  const q = input.question.trim();
  const priorList = [q, ...(input.priorQuestions ?? [])].filter(Boolean);
  const priorNorms = priorList.map(normalizeText);
  const priorKeywords = priorList.map(extractKeywords);
  const excluded = new Set(input.excludedIds ?? []);
  const qKeywords = extractKeywords(`${q} ${input.studentInterests ?? ""} ${input.topicLabel ?? ""}`);
  const activeBranchSet = new Set((input.activeBranches ?? []).map((b) => b.toUpperCase()));
  const hasCollege = (input.activeColleges?.length ?? 0) > 0;

  const detectedTopics = new Set<string>();
  const contextBlob = `${q} ${input.topicLabel ?? ""}`;
  for (const rule of TOPIC_SIGNAL_RULES) {
    if (rule.pattern.test(contextBlob)) detectedTopics.add(rule.topic);
  }
  if (hasCollege) detectedTopics.add("S08");
  if (activeBranchSet.has("CS") || activeBranchSet.has("IT") || activeBranchSet.has("AD")) detectedTopics.add("S03");
  if (activeBranchSet.has("ME") || activeBranchSet.has("AU")) detectedTopics.add("S04");
  if (activeBranchSet.has("EC") || activeBranchSet.has("EE") || activeBranchSet.has("EI")) detectedTopics.add("S09");

  // If no meaningful topic signal exists, do NOT emit unrelated filler questions.
  if (detectedTopics.size === 0 && activeBranchSet.size === 0 && !hasCollege) {
    return [];
  }

  // Boost relatedIds of any entry directly matching the student's current question.
  const directlyMatchedRelated = new Set<string>();
  for (const entry of collection.entries) {
    if (looksAlreadyAsked(entry, [normalizeText(q)], [extractKeywords(q)])) {
      for (const rel of entry.relatedIds) directlyMatchedRelated.add(rel);
    }
  }

  const scored: Array<{ entry: StudentQaEntry; score: number }> = [];
  for (const entry of collection.entries) {
    if (excluded.has(entry.id) || looksAlreadyAsked(entry, priorNorms, priorKeywords)) continue;
    let score = 0;
    if (directlyMatchedRelated.has(entry.id)) score += 6;
    if (detectedTopics.has(entry.topic)) score += 4;
    if (entry.branchCodes.some((c) => activeBranchSet.has(c))) score += 3;
    if (hasCollege && entry.topic === "S08") score += 2;
    if (input.activeIntent === "HISTORICAL_COMPARISON" && (entry.topic === "S06" || entry.topic === "S10")) score += 2;
    if (input.activeIntent === "COLLEGE_EVIDENCE" && entry.topic === "S08") score += 2;

    const tagHits = entry.tags.filter((tag) => qKeywords.has(tag.replace(/-/g, " ")) || contextBlob.toLocaleLowerCase().includes(tag.split("-")[0])).length;
    score += Math.min(tagHits, 3);

    if (score >= 4) {
      scored.push({ entry, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id));

  const picked: string[] = [];
  const usedTopics = new Map<string, number>();
  for (const item of scored) {
    if (picked.length >= maxItems) break;
    const topicCount = usedTopics.get(item.entry.topic) ?? 0;
    // Encourage slight variety once we already have 2 suggestions from the same topic.
    if (topicCount >= 2 && scored.some((other) => other.entry.topic !== item.entry.topic && !picked.includes(other.entry[input.language].question))) {
      continue;
    }
    const text = item.entry[input.language].question;
    if (!picked.includes(text)) {
      picked.push(text);
      usedTopics.set(item.entry.topic, topicCount + 1);
    }
  }
  return picked;
}
