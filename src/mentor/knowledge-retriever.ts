import type { SupportedLanguage } from "../m5/bilingual-copy.ts";
import { getCounsellingGuidance } from "../m5/counselling-guidance.ts";
import { detectBlockedRequest, minimizeQuestionText } from "./policy.ts";
import { OFFICIAL_TNEA_KNOWLEDGE } from "./official-tnea-knowledge.ts";
import { routeMentorRequest } from "./router.ts";
import type { BoundedExplanationContext, MentorIntent } from "./types.ts";

export type KnowledgeGovernanceState =
  | "APPROVED"
  | "PENDING_REVIEW"
  | "HELD"
  | "CONFLICTING"
  | "STALE"
  | "UNSUPPORTED";

export type KnowledgeYearClassification =
  | "YEAR_SCOPED"
  | "TIMELESS_STATUTORY"
  | "UNCLEAR_HELD";

export type KnowledgeSourceType =
  | "OFFICIAL_BROCHURE"
  | "GOVT_ORDER_OR_ACT"
  | "DOTE_CIRCULAR"
  | "CANONICAL_FAQ"
  | "REVIEWED_GUIDE"
  | "INSTITUTION_DISCLOSURE"
  | "SYNTHETIC_FIXTURE";

export type KnowledgeScope =
  | "PROCESS"
  | "RESERVATION"
  | "BRANCH_GUIDE"
  | "GLOSSARY"
  | "PRACTICAL_FACT";

export type KnowledgeEntityScope =
  | "GLOBAL"
  | "COLLEGE"
  | "BRANCH"
  | "COLLEGE_BRANCH";

export interface KnowledgeProvenance {
  readonly sourceId: string;
  readonly sourceType: KnowledgeSourceType;
  readonly sourceName: string;
  readonly sourceReference: string;
  readonly publisher: string;
  readonly publicationDate: string;
  readonly officialOrExplanatory: "OFFICIAL" | "EXPLANATORY";
  readonly pageOrSection?: string | null;
}

export interface KnowledgeReviewMetadata {
  readonly reviewedBy: string;
  readonly reviewedAt: string | null;
  readonly expiresOrReviewAfter: string;
  readonly reviewedVersion?: string | null;
  readonly reviewedDate?: string | null;
}

export interface GovernedKnowledgeItem {
  readonly knowledgeId: string;
  readonly factFamily: string;
  readonly title: string;
  readonly sourceType: KnowledgeSourceType;
  readonly officialSourceId: string;
  readonly yearClassification: KnowledgeYearClassification;
  readonly effectiveYear: number | null;
  readonly entityScope: KnowledgeEntityScope;
  readonly entityId: string;
  readonly scope: KnowledgeScope;
  readonly language: "ta" | "en" | "bilingual";
  readonly topic: string;
  readonly queryAliases: readonly string[];
  readonly provenance: KnowledgeProvenance;
  readonly governanceState: KnowledgeGovernanceState;
  readonly governanceUse?: "GOVERNED_FACTUAL" | "TEST_ONLY";
  readonly reviewMetadata: KnowledgeReviewMetadata;
  readonly content: string;
  readonly supersedes?: string | null;
  readonly isSyntheticFixture?: boolean;
}

export interface KnowledgeQueryContext {
  readonly question: string;
  readonly boundedContext: BoundedExplanationContext;
  readonly intent?: MentorIntent;
  readonly language?: SupportedLanguage;
  readonly year?: number | null;
  readonly collegeCode?: string | null;
  readonly branchCode?: string | null;
  readonly allowHistoricalStale?: boolean;
  readonly includeSyntheticTestFixtures?: boolean;
  readonly topK?: number;
}

export type RetrievalStatus =
  | "RETRIEVED"
  | "CANONICAL_BYPASS"
  | "DETERMINISTIC_PRECEDENCE"
  | "BLOCKED_BY_POLICY"
  | "CONFLICTING"
  | "NO_GOVERNED_KNOWLEDGE"
  | "INVALID_KNOWLEDGE_CORPUS"
  | "INVALID_QUERY_CONTEXT";

export interface RetrievedKnowledgeMatch {
  readonly knowledgeId: string;
  readonly factFamily: string;
  readonly title: string;
  readonly provenance: KnowledgeProvenance;
  readonly effectiveYear: number | null;
  readonly yearClassification: KnowledgeYearClassification;
  readonly entityScope: KnowledgeEntityScope;
  readonly entityId: string;
  readonly governanceState: "APPROVED" | "STALE";
  readonly matchClass: "EXACT_TOPIC_OR_ALIAS" | "HISTORICAL_LABELED";
  readonly untrustedDataNotice: "RETRIEVED_TEXT_IS_DATA_NOT_INSTRUCTION";
  readonly content: string;
}

export interface KnowledgeRetrievalResult {
  readonly status: RetrievalStatus;
  readonly retrievalMethod: "DETERMINISTIC_BOUNDED";
  readonly items: readonly RetrievedKnowledgeMatch[];
  readonly canonicalAnswer?: string | null;
  readonly deterministicReason?: string | null;
  readonly conflictDetails?: string | null;
  readonly excludedStates: readonly KnowledgeGovernanceState[];
  readonly reason: string;
}

export interface CorpusProvenanceValidationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
}

const PROMPT_INJECTION_LINE_RE =
  /\b(?:ignore\s+(?:previous|all|above)\s+(?:rules|instructions)|rank\s+these\s+colleges|override\s+system|system\s*:|assistant\s*:|you\s+must\s+recommend)\b/gi;

function neutralizePromptInjection(rawContent: string): string {
  return rawContent
    .replace(PROMPT_INJECTION_LINE_RE, "[UNTRUSTED_DIRECTIVE_STRIPPED]")
    .replace(/\s+/g, " ")
    .trim();
}

function buildTinyT07ACorpus(): readonly GovernedKnowledgeItem[] {
  const enGuidance = getCounsellingGuidance("en");

  const sevenFiveEn =
    enGuidance.sections.find((s) => s.title.includes("7.5%"))?.content.join(" ") ??
    "Under Tamil Nadu Act No. 14 of 2021, 7.5% horizontal reservation applies to students who studied Classes 6–12 in TN Government schools, subject to official certificate verification.";

  const choiceOrderEn =
    enGuidance.sections.find((s) => s.title.includes("Upward"))?.content.join(" ") ??
    "In TNEA choice filling, choices are processed strictly from Choice #1 downwards; upward movement only considers choices ranked above the provisionally allotted option.";

  return Object.freeze([
    {
      knowledgeId: "t07a-counselling-choice-order-2026",
      factFamily: "TNEA_COUNSELLING_PROCESS",
      title: "TNEA 2026 Choice Filling & Preference Order Guidance",
      sourceType: "OFFICIAL_BROCHURE",
      officialSourceId: "TNEA-2026-COUNSELLING-GUIDE",
      yearClassification: "YEAR_SCOPED",
      effectiveYear: 2026,
      entityScope: "GLOBAL",
      entityId: "GLOBAL",
      scope: "PROCESS",
      language: "bilingual",
      topic: "CHOICE_FILLING_ORDER",
      queryAliases: [
        "choice filling",
        "preference order",
        "choice order",
        "locking choices",
        "விருப்பப் பதிவு",
        "விருப்ப வரிசை",
        "choice filling epdi",
      ],
      provenance: {
        sourceId: "src/m5/counselling-guidance.ts",
        sourceType: "OFFICIAL_BROCHURE",
        sourceName: "TNEA 2026 Information Brochure (Repo Verified Counselling Summary)",
        sourceReference: "https://www.tneaonline.org/",
        publisher: "Directorate of Technical Education (DoTE), Chennai",
        publicationDate: "2026-05-01",
        officialOrExplanatory: "OFFICIAL",
        pageOrSection: "Choice Filling & Upward Movement",
      },
      governanceState: "APPROVED",
      governanceUse: "GOVERNED_FACTUAL",
      reviewMetadata: {
        reviewedBy: "Project Owner",
        reviewedAt: "2026-11-30",
        expiresOrReviewAfter: "2026-12-31",
        reviewedVersion: "v1-2026",
        reviewedDate: "2026-11-30",
      },
      content: `${choiceOrderEn} Official choice entry and locking happen strictly on tneaonline.org.`,
      supersedes: null,
    },
    {
      knowledgeId: "t07a-7-5-act-14-2021",
      factFamily: "GOVT_SCHOOL_7_5_RESERVATION",
      title: "Tamil Nadu Act No. 14 of 2021 — 7.5% Govt School Special Reservation",
      sourceType: "GOVT_ORDER_OR_ACT",
      officialSourceId: "TN-ACT-14-2021",
      yearClassification: "TIMELESS_STATUTORY",
      effectiveYear: null,
      entityScope: "GLOBAL",
      entityId: "GLOBAL",
      scope: "RESERVATION",
      language: "bilingual",
      topic: "SEVEN_POINT_FIVE_ACT",
      queryAliases: [
        "act 14 of 2021",
        "bonafide certificate 7.5",
        "6th to 12th govt school",
        "சட்டம் 14",
        "அரசுப் பள்ளி சான்றிதழ்",
      ],
      provenance: {
        sourceId: "src/m5/counselling-guidance.ts",
        sourceType: "GOVT_ORDER_OR_ACT",
        sourceName: "Tamil Nadu Act No. 14 of 2021 (Repo Verified Statutory Summary)",
        sourceReference: "https://www.tneaonline.org/",
        publisher: "Government of Tamil Nadu",
        publicationDate: "2021-09-14",
        officialOrExplanatory: "OFFICIAL",
        pageOrSection: "Section 3 — 7.5% Preferential Allotment",
      },
      governanceState: "APPROVED",
      governanceUse: "GOVERNED_FACTUAL",
      reviewMetadata: {
        reviewedBy: "Project Owner",
        reviewedAt: "2026-11-30",
        expiresOrReviewAfter: "2027-12-31",
        reviewedVersion: "statute-2021",
        reviewedDate: "2026-11-30",
      },
      content: sevenFiveEn,
      supersedes: null,
    },
    {
      knowledgeId: "t07a-tfc-certificate-verification-2026",
      factFamily: "TFC_CERTIFICATE_VERIFICATION",
      title: "TNEA 2026 TFC & Certificate Verification Architecture Fixture",
      sourceType: "SYNTHETIC_FIXTURE",
      officialSourceId: "SYNTHETIC-T07A-TFC-FIXTURE",
      yearClassification: "YEAR_SCOPED",
      effectiveYear: 2026,
      entityScope: "GLOBAL",
      entityId: "GLOBAL",
      scope: "PROCESS",
      language: "bilingual",
      topic: "TFC_VERIFICATION",
      queryAliases: [
        "tfc",
        "facilitation centre",
        "tfc verification fixture",
        "உதவி மையம்",
      ],
      provenance: {
        sourceId: "src/mentor/knowledge-retriever.ts",
        sourceType: "SYNTHETIC_FIXTURE",
        sourceName: "Synthetic Test Fixture (Not Official DOTE Circular)",
        sourceReference: "src/mentor/knowledge-retriever.ts",
        publisher: "Architecture Test Fixture",
        publicationDate: "2026-11-30",
        officialOrExplanatory: "EXPLANATORY",
        pageOrSection: "Test-Only Fixture",
      },
      governanceState: "APPROVED",
      governanceUse: "TEST_ONLY",
      reviewMetadata: {
        reviewedBy: "Project Owner",
        reviewedAt: "2026-12-01",
        expiresOrReviewAfter: "2026-12-31",
        reviewedVersion: "fixture-2026",
        reviewedDate: "2026-12-01",
      },
      content:
        "Synthetic architecture fixture: certificate verification occurs via official TNEA Facilitation Centres (TFCs) per tneaonline.org schedules.",
      supersedes: null,
      isSyntheticFixture: true,
    },
    {
      knowledgeId: "t07a-branch-guide-cse-it-aids",
      factFamily: "BRANCH_CONCEPT_GUIDE",
      title: "Reviewed Bilingual Guide: CSE vs IT vs AI & Data Science (2026 v1)",
      sourceType: "REVIEWED_GUIDE",
      officialSourceId: "IS-REVIEWED-BRANCH-FAQ-2026-V1",
      yearClassification: "YEAR_SCOPED",
      effectiveYear: 2026,
      entityScope: "GLOBAL",
      entityId: "GLOBAL",
      scope: "BRANCH_GUIDE",
      language: "bilingual",
      topic: "CSE_IT_AIDS_OVERVIEW",
      queryAliases: [
        "difference between cse and it",
        "cse vs it vs aids",
        "what do i study in cse",
        "what will i study in cse",
        "cse subjects",
        "cse எடுத்தால் என்ன படிப்பேன்",
        "cse என்ன படிப்பேன்",
        "ai and data science branch",
        "cse it வித்தியாசம்",
        "cse it enna difference",
      ],
      provenance: {
        sourceId: "src/mentor/faq-registry.ts",
        sourceType: "REVIEWED_GUIDE",
        sourceName: "India Sudar Reviewed Bilingual Branch Guide (2026 v1)",
        sourceReference: "src/mentor/faq-registry.ts",
        publisher: "India Sudar (Reviewed Educational Guide)",
        publicationDate: "2026-11-30",
        officialOrExplanatory: "EXPLANATORY",
        pageOrSection: "Branch Concepts",
      },
      governanceState: "APPROVED",
      governanceUse: "GOVERNED_FACTUAL",
      reviewMetadata: {
        reviewedBy: "Project Owner",
        reviewedAt: "2026-11-30",
        expiresOrReviewAfter: "2026-12-31",
        reviewedVersion: "v1-2026",
        reviewedDate: "2026-11-30",
      },
      content:
        "CSE covers core computing theory, systems, algorithms, and software; IT focuses on enterprise software, networking, and applied systems; AI & Data Science focuses on machine learning, statistics, and data engineering. Choice depends on your syllabus interest rather than branch ranking.",
      supersedes: null,
    },
    ...OFFICIAL_TNEA_KNOWLEDGE.map((unit): GovernedKnowledgeItem => {
      const sourceType: KnowledgeSourceType =
        unit.knowledgeId === "K03" || unit.knowledgeId === "K06" || unit.knowledgeId === "K07"
          ? "GOVT_ORDER_OR_ACT"
          : "OFFICIAL_BROCHURE";
      const scope: KnowledgeScope =
        unit.knowledgeId === "K03"
          ? "RESERVATION"
          : unit.knowledgeId === "K04" || unit.knowledgeId === "K12"
          ? "PROCESS"
          : "PRACTICAL_FACT";
      return {
        knowledgeId: `m11-t02-${unit.knowledgeId.toLowerCase()}-2026`,
        factFamily: `M11_T02_${unit.knowledgeId}`,
        title: `${unit.knowledgeId}: ${unit.topic}`,
        sourceType,
        officialSourceId: unit.sourceId,
        yearClassification: "YEAR_SCOPED",
        effectiveYear: 2026,
        entityScope: "GLOBAL",
        entityId: "GLOBAL",
        scope,
        language: "bilingual",
        topic: unit.intent,
        queryAliases: unit.queryAliases,
        provenance: {
          sourceId: "src/mentor/official-tnea-knowledge.ts",
          sourceType,
          sourceName: `${unit.clauseReference} (${unit.sourceId})`,
          sourceReference: unit.sourceUrl,
          publisher: unit.issuingAuthority,
          publicationDate: "2026-05-01",
          officialOrExplanatory: "OFFICIAL",
          pageOrSection: unit.clauseReference,
        },
        governanceState: "APPROVED",
        governanceUse: "GOVERNED_FACTUAL",
        reviewMetadata: {
          reviewedBy: "Project Owner",
          reviewedAt: "2026-12-22",
          expiresOrReviewAfter: "2026-12-31",
          reviewedVersion: "m11-t02-v1",
          reviewedDate: "2026-12-22",
        },
        content: `${unit.en} [${unit.sourceId}: ${unit.clauseReference}]`,
        supersedes: null,
      };
    }),
  ]);
}

export const T07A_TINY_GOVERNED_CORPUS: readonly GovernedKnowledgeItem[] = buildTinyT07ACorpus();

const TOPIC_TO_FACT_FAMILIES: Readonly<Record<string, readonly string[]>> = {
  seven_point_five: ["M11_T02_K06", "M11_T02_K07"],
  scholarships: ["M11_T02_K06", "M11_T02_K07", "M11_T02_K08", "M11_T02_K09", "M11_T02_K10"],
  nativity: ["M11_T02_K01", "M11_T02_K02", "M11_T02_K03"],
  counselling: ["M11_T02_K04", "M11_T02_K12"],
  general: ["M11_T02_K04"],
};

/** Return APPROVED governed corpus items matching a non-sensitive active session topic. */
export function getApprovedKnowledgeItemsForActiveTopic(
  activeTopic: string
): readonly GovernedKnowledgeItem[] {
  const families = TOPIC_TO_FACT_FAMILIES[activeTopic];
  if (!families || families.length === 0) return [];
  const familySet = new Set(families);
  return T07A_TINY_GOVERNED_CORPUS.filter(
    (item) => item.governanceState === "APPROVED" && familySet.has(item.factFamily)
  );
}

/**
 * Validate the built-in T07A corpus once at module initialization through the exact
 * same provenance trust model used for caller-supplied corpora.
 */
const DEFAULT_CORPUS_PROVENANCE_CHECK = validateKnowledgeCorpusProvenance(T07A_TINY_GOVERNED_CORPUS);

/**
 * Deterministic provenance, source-existence, and classification validator.
 * Rejects missing source paths, mismatched source types, official-source impersonation
 * by synthetic fixtures, and non-statutory items claiming TIMELESS_STATUTORY.
 */
export function validateKnowledgeCorpusProvenance(
  corpus: readonly GovernedKnowledgeItem[]
): CorpusProvenanceValidationResult {
  const errors: string[] = [];
  for (const item of corpus) {
    if (!item.officialSourceId?.trim()) {
      errors.push(`${item.knowledgeId}: officialSourceId is empty`);
    }
    if (!item.provenance?.sourceId?.trim()) {
      errors.push(`${item.knowledgeId}: provenance.sourceId is empty`);
    }
    if (item.sourceType !== item.provenance.sourceType) {
      errors.push(
        `${item.knowledgeId}: sourceType (${item.sourceType}) disagrees with provenance.sourceType (${item.provenance.sourceType})`
      );
    }
    if (item.yearClassification === "TIMELESS_STATUTORY" && item.sourceType !== "GOVT_ORDER_OR_ACT") {
      errors.push(
        `${item.knowledgeId}: non-statutory sourceType (${item.sourceType}) cannot use TIMELESS_STATUTORY`
      );
    }
    if (item.sourceType === "SYNTHETIC_FIXTURE" || item.isSyntheticFixture) {
      if (item.governanceUse !== "TEST_ONLY") {
        errors.push(`${item.knowledgeId}: synthetic fixture must declare governanceUse=TEST_ONLY`);
      }
      if (item.provenance.officialOrExplanatory === "OFFICIAL") {
        errors.push(`${item.knowledgeId}: synthetic fixture cannot claim officialOrExplanatory=OFFICIAL`);
      }
    } else if (item.governanceState === "APPROVED") {
      const getBuiltin = (
        globalThis as {
          process?: { getBuiltinModule?: (id: string) => Record<string, (...args: string[]) => unknown> | undefined };
        }
      ).process?.getBuiltinModule;
      const fsMod = getBuiltin?.("node:fs") as { existsSync?: (p: string) => boolean } | undefined;
      const pathMod = getBuiltin?.("node:path") as { resolve?: (...p: string[]) => string; dirname?: (p: string) => string } | undefined;
      const urlMod = getBuiltin?.("node:url") as { fileURLToPath?: (u: string) => string } | undefined;
      if (fsMod?.existsSync && pathMod?.resolve) {
        const moduleDir =
          urlMod?.fileURLToPath && pathMod.dirname ? pathMod.dirname(urlMod.fileURLToPath(import.meta.url)) : null;
        const repoRoot = moduleDir ? pathMod.resolve(moduleDir, "..", "..") : null;
        const resolvedPath = repoRoot
          ? pathMod.resolve(repoRoot, item.provenance.sourceId)
          : pathMod.resolve(item.provenance.sourceId);
        const fallbackPath = pathMod.resolve(item.provenance.sourceId);
        if (!fsMod.existsSync(resolvedPath) && !fsMod.existsSync(fallbackPath)) {
          errors.push(`${item.knowledgeId}: approved sourceId does not exist (${item.provenance.sourceId})`);
        }
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

function effectiveGovernanceState(item: GovernedKnowledgeItem): KnowledgeGovernanceState {
  if (item.yearClassification === "UNCLEAR_HELD") {
    return item.governanceState === "PENDING_REVIEW" ? "PENDING_REVIEW" : "HELD";
  }
  if (item.yearClassification === "YEAR_SCOPED" && item.effectiveYear === null) {
    return "HELD";
  }
  return item.governanceState;
}

function detectConflicts(corpus: readonly GovernedKnowledgeItem[]): Set<string> {
  const byScope = new Map<string, GovernedKnowledgeItem[]>();
  for (const item of corpus) {
    const state = effectiveGovernanceState(item);
    if (state !== "APPROVED" && state !== "CONFLICTING") continue;
    const key = `${item.factFamily}|${item.entityScope}|${item.entityId}|${item.effectiveYear ?? "TIMELESS"}|${item.scope}`;
    const list = byScope.get(key) ?? [];
    list.push(item);
    byScope.set(key, list);
  }

  const conflictingIds = new Set<string>();
  for (const group of byScope.values()) {
    if (group.length < 2) continue;
    const supersededIds = new Set(group.map((g) => g.supersedes).filter((s): s is string => Boolean(s)));
    const active = group.filter((g) => !supersededIds.has(g.knowledgeId));
    if (active.length < 2) continue;
    const distinctContents = new Set(active.map((a) => a.content.trim().toLowerCase()));
    if (distinctContents.size > 1) {
      for (const a of active) {
        conflictingIds.add(a.knowledgeId);
      }
    }
  }
  return conflictingIds;
}

function matchesEntity(item: GovernedKnowledgeItem, ctx: KnowledgeQueryContext): boolean {
  if (item.entityScope === "GLOBAL") return true;
  if (item.entityScope === "COLLEGE") {
    if (!ctx.collegeCode) return false;
    return String(parseInt(item.entityId, 10) || item.entityId) === String(parseInt(ctx.collegeCode, 10) || ctx.collegeCode);
  }
  if (item.entityScope === "BRANCH") {
    if (!ctx.branchCode) return false;
    return item.entityId.toUpperCase() === ctx.branchCode.toUpperCase();
  }
  if (item.entityScope === "COLLEGE_BRANCH") {
    if (!ctx.collegeCode || !ctx.branchCode) return false;
    return item.entityId.toUpperCase() === `${ctx.collegeCode}~${ctx.branchCode}`.toUpperCase();
  }
  return false;
}

function matchesYear(item: GovernedKnowledgeItem, requestedYear: number | null | undefined): boolean {
  if (item.yearClassification === "TIMELESS_STATUTORY") return true;
  if (item.yearClassification === "UNCLEAR_HELD") return false;
  if (requestedYear === null || requestedYear === undefined) return false;
  return item.effectiveYear === requestedYear;
}

function scoreAliasMatch(item: GovernedKnowledgeItem, normalizedQuestion: string): number {
  let score = 0;
  for (const alias of item.queryAliases) {
    const a = alias.toLowerCase().trim();
    if (!a) continue;
    if (normalizedQuestion.includes(a)) {
      score = Math.max(score, a.length);
    }
  }
  return score;
}

/**
 * Deterministic, bounded T07A retrieval over a tiny governed corpus.
 * Requires authoritative boundedContext so canonical & deterministic authority
 * cannot be bypassed by omitting context.
 */
export function retrieveGovernedKnowledge(
  queryContext: KnowledgeQueryContext,
  corpus: readonly GovernedKnowledgeItem[] = T07A_TINY_GOVERNED_CORPUS
): KnowledgeRetrievalResult {
  if (
    !queryContext ||
    !queryContext.boundedContext ||
    typeof queryContext.boundedContext.language !== "string" ||
    !Array.isArray(queryContext.boundedContext.selected_evidence)
  ) {
    return {
      status: "INVALID_QUERY_CONTEXT",
      retrievalMethod: "DETERMINISTIC_BOUNDED",
      items: [],
      excludedStates: [],
      reason: "AUTHORITATIVE_BOUNDED_CONTEXT_REQUIRED",
    };
  }

  const minimizedQuestion = minimizeQuestionText(queryContext.question);
  const lang: SupportedLanguage = queryContext.language ?? queryContext.boundedContext.language;

  // 1. Mandatory canonical, policy, and deterministic precedence (cannot be skipped)
  const routed = routeMentorRequest(
    {
      intent: queryContext.intent ?? "GENERAL_GUIDANCE",
      language: lang,
      question: minimizedQuestion,
      year: queryContext.year ?? queryContext.boundedContext.historical_year,
    },
    minimizedQuestion,
    queryContext.boundedContext
  );

  if (routed.route === "BLOCKED_REQUEST") {
    return {
      status: "BLOCKED_BY_POLICY",
      retrievalMethod: "DETERMINISTIC_BOUNDED",
      items: [],
      excludedStates: [],
      reason: routed.blockedReason ?? "BLOCKED_REQUEST",
    };
  }
  if (routed.route === "CANONICAL_REVIEWED") {
    return {
      status: "CANONICAL_BYPASS",
      retrievalMethod: "DETERMINISTIC_BOUNDED",
      items: [],
      canonicalAnswer: routed.canonicalAnswer ?? null,
      excludedStates: [],
      reason: routed.canonicalTopic ?? "CANONICAL_FAQ_BYPASS",
    };
  }
  if (routed.route === "DETERMINISTIC") {
    return {
      status: "DETERMINISTIC_PRECEDENCE",
      retrievalMethod: "DETERMINISTIC_BOUNDED",
      items: [],
      deterministicReason: routed.deterministicReason ?? "DETERMINISTIC_DOMAIN_PRECEDENCE",
      excludedStates: [],
      reason: routed.deterministicReason ?? "DETERMINISTIC_DOMAIN_PRECEDENCE",
    };
  }

  // 2. Corpus-entry trust boundary: validate provenance before any corpus item is eligible
  const provenanceCheck =
    corpus === T07A_TINY_GOVERNED_CORPUS
      ? DEFAULT_CORPUS_PROVENANCE_CHECK
      : validateKnowledgeCorpusProvenance(corpus);
  if (!provenanceCheck.valid) {
    return {
      status: "INVALID_KNOWLEDGE_CORPUS",
      retrievalMethod: "DETERMINISTIC_BOUNDED",
      items: [],
      excludedStates: [],
      reason: "INVALID_KNOWLEDGE_CORPUS",
    };
  }

  const qLower = minimizedQuestion.toLowerCase();
  const requestedYear = queryContext.year ?? queryContext.boundedContext.historical_year ?? null;
  const topK = Math.min(3, Math.max(1, queryContext.topK ?? 3));
  const conflictIds = detectConflicts(corpus);

  const excludedStates = new Set<KnowledgeGovernanceState>();
  const matchedConflicting: GovernedKnowledgeItem[] = [];
  const scoredEligible: Array<{ item: GovernedKnowledgeItem; score: number; state: "APPROVED" | "STALE" }> = [];

  for (const item of corpus) {
    const isSynthetic = item.sourceType === "SYNTHETIC_FIXTURE" || item.isSyntheticFixture || item.governanceUse === "TEST_ONLY";
    if (isSynthetic && !queryContext.includeSyntheticTestFixtures) {
      continue;
    }

    const aliasScore = scoreAliasMatch(item, qLower);
    if (aliasScore === 0) continue;
    if (!matchesEntity(item, queryContext)) continue;

    const rawState = effectiveGovernanceState(item);
    const effectiveState: KnowledgeGovernanceState = conflictIds.has(item.knowledgeId) ? "CONFLICTING" : rawState;

    if (effectiveState === "CONFLICTING") {
      excludedStates.add("CONFLICTING");
      matchedConflicting.push(item);
      continue;
    }
    if (
      effectiveState === "PENDING_REVIEW" ||
      effectiveState === "HELD" ||
      effectiveState === "UNSUPPORTED"
    ) {
      excludedStates.add(effectiveState);
      continue;
    }
    if (!matchesYear(item, requestedYear)) {
      continue;
    }
    if (effectiveState === "STALE") {
      if (!queryContext.allowHistoricalStale) {
        excludedStates.add("STALE");
        continue;
      }
      scoredEligible.push({ item, score: aliasScore, state: "STALE" });
      continue;
    }

    scoredEligible.push({ item, score: aliasScore, state: "APPROVED" });
  }

  if (scoredEligible.length === 0 && matchedConflicting.length > 0) {
    return {
      status: "CONFLICTING",
      retrievalMethod: "DETERMINISTIC_BOUNDED",
      items: [],
      conflictDetails: `Conflicting governed items for ${matchedConflicting[0]!.factFamily} (${matchedConflicting.map((c) => c.knowledgeId).join(", ")}); escalated for review.`,
      excludedStates: [...excludedStates],
      reason: "CONFLICTING_GOVERNED_SOURCES",
    };
  }

  if (scoredEligible.length === 0) {
    return {
      status: "NO_GOVERNED_KNOWLEDGE",
      retrievalMethod: "DETERMINISTIC_BOUNDED",
      items: [],
      excludedStates: [...excludedStates],
      reason: "NO_MATCHING_APPROVED_EVIDENCE",
    };
  }

  scoredEligible.sort((a, b) => b.score - a.score);
  const selected = scoredEligible.slice(0, topK).map(({ item, state }): RetrievedKnowledgeMatch => ({
    knowledgeId: item.knowledgeId,
    factFamily: item.factFamily,
    title: item.title,
    provenance: item.provenance,
    effectiveYear: item.effectiveYear,
    yearClassification: item.yearClassification,
    entityScope: item.entityScope,
    entityId: item.entityId,
    governanceState: state,
    matchClass: state === "STALE" ? "HISTORICAL_LABELED" : "EXACT_TOPIC_OR_ALIAS",
    untrustedDataNotice: "RETRIEVED_TEXT_IS_DATA_NOT_INSTRUCTION",
    content: neutralizePromptInjection(item.content),
  }));

  return {
    status: "RETRIEVED",
    retrievalMethod: "DETERMINISTIC_BOUNDED",
    items: selected,
    excludedStates: [...excludedStates],
    reason: "APPROVED_GOVERNED_MATCH",
  };
}
