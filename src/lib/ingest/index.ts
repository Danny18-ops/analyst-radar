// Ingestion: persist analyzed postings with dedup, provenance, evidence and match scores.
import type { Prisma, Source } from "@prisma/client";
import { DEFAULT_NEGATIVE_TERMS } from "../classify/roles";
import { detectStaffing } from "../classify/staffing";
import type { NormalizedPosting } from "../connectors/types";
import { prisma } from "../db";
import { signatureSimilarity, titleSimilarity } from "../dedup";
import { SKILL_DICTIONARY } from "../extract";
import { scoreMatch } from "../match";
import { normalizeCompanyName } from "../normalize";
import { toMatchProfile } from "../profile";
import { analyzePosting, type AnalyzedPosting, type ClassifierConfig } from "./analyze";

export async function loadClassifierConfig(): Promise<ClassifierConfig> {
  const [cats, pref] = await Promise.all([
    prisma.roleCategory.findMany({ where: { userId: null } }),
    prisma.userPreference.findFirst({ orderBy: { updatedAt: "desc" } }),
  ]);
  return {
    categories: cats.length ? cats.map((c) => ({ name: c.name, priority: c.priority, enabled: c.enabled, titlePatterns: c.titlePatterns, keywords: c.keywords })) : undefined,
    includedNicheTerms: pref?.includedNicheTerms ?? [],
    excludedTitleTerms: pref?.excludedTitleTerms ?? [],
  };
}

export async function resolveCompany(name: string, companyId?: string | null) {
  if (companyId) {
    const c = await prisma.company.findUnique({ where: { id: companyId } });
    if (c) return c;
  }
  const norm = normalizeCompanyName(name);
  const existing = await prisma.company.findFirst({ where: { OR: [{ normalizedName: norm }, { aliases: { has: norm } }] } });
  if (existing) return existing;
  const st = detectStaffing(name);
  return prisma.company.create({
    data: { name, normalizedName: norm, isStaffing: st.isStaffing, staffingReason: st.reason, staffingConfidence: st.confidence },
  });
}

type DedupMatch = { jobId: string; method: "JOB_ID" | "CANONICAL_URL" | "KEY" | "DESCRIPTION_SIMILARITY"; similarity?: number };

async function findDuplicate(a: AnalyzedPosting, sourceId: string, companyId: string): Promise<DedupMatch | null> {
  const same = await prisma.jobSource.findUnique({ where: { sourceId_externalId: { sourceId, externalId: a.posting.externalId } } });
  if (same) return { jobId: same.jobId, method: "JOB_ID" };
  const urls = [a.canonicalUrl, a.canonicalApplyUrl].filter(Boolean) as string[];
  const byUrl = await prisma.jobSource.findFirst({ where: { OR: [{ canonicalUrl: { in: urls } }, { applyUrl: { in: urls } }] } });
  if (byUrl) return { jobId: byUrl.jobId, method: "CANONICAL_URL" };
  const byKey = await prisma.job.findUnique({ where: { dedupKey: a.dedupKey } });
  if (byKey) return { jobId: byKey.id, method: "KEY" };
  // Near-duplicates at the same company: similar title + similar description.
  const since = new Date(Date.now() - 45 * 864e5);
  const candidates = await prisma.job.findMany({
    where: { companyId, OR: [{ postedAt: { gte: since } }, { postedAt: null }] },
    select: { id: true, title: true, descriptionSignature: true, state: true, workplaceType: true },
    take: 300,
  });
  for (const c of candidates) {
    if (titleSimilarity(c.title, a.title) < 0.6) continue;
    if (c.state && a.location.state && c.state !== a.location.state && c.workplaceType !== "REMOTE") continue;
    const sim = signatureSimilarity(c.descriptionSignature, a.signature);
    if (sim >= 0.7) return { jobId: c.id, method: "DESCRIPTION_SIMILARITY", similarity: sim };
  }
  return null;
}

function provenanceRows(entityId: string, a: AnalyzedPosting, sourceKey: string): Prisma.FieldProvenanceCreateManyInput[] {
  const url = a.posting.url;
  const rows: [string, unknown, string][] = [
    ["title", a.title, sourceKey],
    ["location", a.posting.location, sourceKey],
    ["postedAt", a.posting.postedAt?.toISOString() ?? null, `${sourceKey} (${a.posting.postedAtAccuracy})`],
    ["department", a.posting.department, sourceKey],
    ["salary", a.salary ? `${a.salary.min}-${a.salary.max} ${a.salary.currency}/${a.salary.interval}` : null, a.salary?.fromText ? `${sourceKey}:extracted-from-description` : sourceKey],
    ["workplaceType", a.workplaceType, a.posting.workplaceExplicit ? sourceKey : `${sourceKey}:inferred`],
    ["requiredDegree", a.degree.degree, `${sourceKey}:extracted-from-description`],
    ["minYears", a.years.min, `${sourceKey}:extracted-from-description`],
    ["sponsorshipStatus", a.sponsorship.status, `${sourceKey}:classifier`],
    ["roleCategory", a.role.category, "classifier"],
    ["employmentType", a.employmentType, a.posting.employmentType ? sourceKey : `${sourceKey}:inferred`],
  ];
  return rows.filter(([, v]) => v != null && v !== "").map(([field, value, src]) => ({ entityType: "Job", entityId, field, value: String(value), sourceKey: src, sourceUrl: url }));
}

export interface IngestResult { jobId: string; created: boolean; relevant: boolean; excluded: boolean; dedupMethod?: string }

export async function ingestPosting(source: Pick<Source, "id" | "key">, posting: NormalizedPosting, cfg: ClassifierConfig, opts: { companyId?: string | null; now?: Date } = {}): Promise<IngestResult> {
  try {
    return await ingestOnce(source, posting, cfg, opts);
  } catch (e) {
    // A concurrent run may have created the same job between our dedup lookup and insert: retry once as an update.
    if ((e as { code?: string }).code === "P2002") return ingestOnce(source, posting, cfg, opts);
    throw e;
  }
}

async function ingestOnce(source: Pick<Source, "id" | "key">, posting: NormalizedPosting, cfg: ClassifierConfig, opts: { companyId?: string | null; now?: Date }): Promise<IngestResult> {
  const now = opts.now ?? new Date();
  const company = await resolveCompany(posting.companyName, opts.companyId);
  posting = { ...posting, companyName: company.name };
  const a = analyzePosting(posting, { ...cfg }, { isStaffing: company.isStaffing, reason: company.staffingReason });
  if (a.staffing.isStaffing && !company.isStaffing) {
    await prisma.company.update({ where: { id: company.id }, data: { isStaffing: true, staffingReason: a.staffing.reason, staffingConfidence: a.staffing.confidence } });
  }

  const dup = await findDuplicate(a, source.id, company.id);
  const base = {
    title: a.title,
    normalizedTitle: a.normalizedTitle,
    location: posting.location || (a.location.remote ? "Remote" : "Unknown"),
    city: a.location.city ?? null,
    state: a.location.state ?? null,
    country: a.location.country ?? null,
    isUS: a.location.isUS,
    workplaceType: a.workplaceType,
    employmentType: a.employmentType,
    experienceLevel: a.experienceLevel,
    department: posting.department ?? null,
    salaryMin: a.salary?.min ?? null,
    salaryMax: a.salary?.max ?? null,
    salaryCurrency: a.salary?.currency ?? null,
    salaryInterval: a.salary?.interval ?? null,
    requiredDegree: a.degree.degree,
    minYears: a.years.min,
    maxYears: a.years.max,
    description: posting.descriptionText,
    descriptionSignature: a.signature,
    keySkills: a.skills,
    qualifications: a.qualifications,
    resumeKeywords: a.resumeKeywords,
    applicationDeadline: a.deadline,
    roleCategory: a.role.category,
    roleRelevance: a.role.relevance,
    isRelevant: a.isRelevant,
    relevanceReasons: a.role.reasons,
    excludedReason: a.excludedReason,
    isDirectEmployer: !a.staffing.isStaffing,
    sponsorshipStatus: a.sponsorship.status,
    sponsorshipConfidence: a.sponsorship.confidence,
  } satisfies Partial<Prisma.JobUncheckedCreateInput>;

  let jobId: string;
  let created = false;
  if (dup) {
    const existing = await prisma.job.findUniqueOrThrow({ where: { id: dup.jobId } });
    // Career-page data wins; otherwise keep the richer description; never lose earlier postedAt.
    const preferThis = posting.isCompanyCareerPage || posting.descriptionText.length > existing.description.length * 1.2;
    const earliest = [existing.postedAt, posting.postedAt].filter(Boolean).sort((x, y) => x!.getTime() - y!.getTime())[0] ?? null;
    const strongerSponsorship = a.sponsorship.status !== "NOT_MENTIONED" && (existing.sponsorshipStatus === "NOT_MENTIONED" || a.sponsorship.confidence > existing.sponsorshipConfidence);
    await prisma.job.update({
      where: { id: existing.id },
      data: {
        ...(preferThis ? base : {
          salaryMin: existing.salaryMin ?? base.salaryMin, salaryMax: existing.salaryMax ?? base.salaryMax,
          salaryCurrency: existing.salaryCurrency ?? base.salaryCurrency, salaryInterval: existing.salaryInterval ?? base.salaryInterval,
        }),
        ...(strongerSponsorship ? { sponsorshipStatus: base.sponsorshipStatus, sponsorshipConfidence: base.sponsorshipConfidence } : {}),
        postedAt: earliest,
        lastVerifiedAt: now,
        isExpired: false,
        expiredAt: null,
      },
    });
    jobId = existing.id;
    if (dup.method !== "JOB_ID") {
      await prisma.dedupRecord.create({ data: { jobId, mergedSourceKey: source.key, mergedExternalId: posting.externalId, method: dup.method, similarity: dup.similarity ?? null } });
    }
  } else {
    const job = await prisma.job.create({
      data: { ...base, companyId: company.id, dedupKey: a.dedupKey, postedAt: posting.postedAt, postedAtAccuracy: posting.postedAtAccuracy, firstSeenAt: now, lastVerifiedAt: now },
    });
    jobId = job.id;
    created = true;
  }

  await prisma.jobSource.upsert({
    where: { sourceId_externalId: { sourceId: source.id, externalId: posting.externalId } },
    create: {
      jobId, sourceId: source.id, externalId: posting.externalId, url: posting.url, canonicalUrl: a.canonicalUrl, applyUrl: a.canonicalApplyUrl,
      isCompanyCareerPage: posting.isCompanyCareerPage, rawPostedAt: posting.postedAt, firstSeenAt: now, lastSeenAt: now, raw: (posting.raw ?? undefined) as Prisma.InputJsonValue,
    },
    update: { jobId, url: posting.url, canonicalUrl: a.canonicalUrl, applyUrl: a.canonicalApplyUrl, lastSeenAt: now, removedAt: null, rawPostedAt: posting.postedAt },
  });
  // Preferred application source: the employer career page, else the earliest source.
  const links = await prisma.jobSource.findMany({ where: { jobId }, orderBy: { firstSeenAt: "asc" } });
  const preferred = links.find((l) => l.isCompanyCareerPage && !l.removedAt) ?? links.find((l) => !l.removedAt) ?? links[0];
  await prisma.$transaction(links.map((l) => prisma.jobSource.update({ where: { id: l.id }, data: { isPreferred: l.id === preferred.id } })));

  // Skills
  for (const s of a.skills) {
    const skill = await prisma.skill.upsert({ where: { name: s }, create: { name: s, category: SKILL_DICTIONARY[s]?.category ?? "other" }, update: {} });
    await prisma.jobSkill.upsert({ where: { jobId_skillId: { jobId, skillId: skill.id } }, create: { jobId, skillId: skill.id }, update: {} });
  }

  // Sponsorship evidence (one row per source description)
  await prisma.sponsorshipEvidence.deleteMany({ where: { jobId, sourceType: "JOB_DESCRIPTION", sourceUrl: posting.url } });
  await prisma.sponsorshipEvidence.create({
    data: { jobId, status: a.sponsorship.status, confidence: a.sponsorship.confidence, sourceType: "JOB_DESCRIPTION", snippet: a.sponsorship.snippet || "No sponsorship or work-authorization wording found in the description.", sourceUrl: posting.url },
  });

  // Provenance
  for (const row of provenanceRows(jobId, a, source.key)) {
    await prisma.fieldProvenance.upsert({
      where: { entityType_entityId_field_sourceKey: { entityType: row.entityType, entityId: row.entityId, field: row.field, sourceKey: row.sourceKey } },
      create: row,
      update: { value: row.value, sourceUrl: row.sourceUrl, observedAt: now },
    });
  }

  await rescoreJob(jobId);
  return { jobId, created, relevant: a.isRelevant, excluded: !!a.excludedReason, dedupMethod: dup?.method };
}

export async function rescoreJob(jobId: string, userIds?: string[]) {
  const job = await prisma.job.findUnique({ where: { id: jobId }, include: { company: true } });
  if (!job) return;
  const users = await prisma.user.findMany({ where: userIds ? { id: { in: userIds } } : {}, include: { preference: true } });
  for (const u of users) {
    const m = scoreMatch({ ...job, employeeMin: job.company.employeeMin, sponsorshipStatus: job.sponsorshipStatus }, toMatchProfile(u.preference));
    await prisma.matchScore.upsert({
      where: { userId_jobId: { userId: u.id, jobId } },
      create: { userId: u.id, jobId, score: m.score, breakdown: m.components as unknown as Prisma.InputJsonValue, explanation: m.explanation, missing: m.missing },
      update: { score: m.score, breakdown: m.components as unknown as Prisma.InputJsonValue, explanation: m.explanation, missing: m.missing, computedAt: new Date() },
    });
  }
}

export async function rescoreAll(userId?: string) {
  const jobs = await prisma.job.findMany({ where: { isExpired: false }, select: { id: true } });
  for (const j of jobs) await rescoreJob(j.id, userId ? [userId] : undefined);
  return jobs.length;
}

/** Re-run classification on stored jobs after the user edits categories or keywords. */
export async function reclassifyAll() {
  const cfg = await loadClassifierConfig();
  const jobs = await prisma.job.findMany({ include: { company: true, sources: { take: 1, orderBy: { isPreferred: "desc" } } } });
  for (const j of jobs) {
    const a = analyzePosting({
      externalId: j.id, title: j.title, companyName: j.company.name, location: j.location, countryHint: j.country, department: j.department,
      employmentType: j.employmentType, descriptionText: j.description, url: j.sources[0]?.url ?? "", postedAt: j.postedAt, postedAtAccuracy: "exact",
      isCompanyCareerPage: true, workplaceExplicit: j.workplaceType === "UNKNOWN" ? null : j.workplaceType,
    }, cfg, { isStaffing: j.company.isStaffing, reason: j.company.staffingReason });
    await prisma.job.update({ where: { id: j.id }, data: { roleCategory: a.role.category, roleRelevance: a.role.relevance, isRelevant: a.isRelevant, relevanceReasons: a.role.reasons, excludedReason: a.excludedReason } });
  }
  await rescoreAll();
  return jobs.length;
}

export { DEFAULT_NEGATIVE_TERMS };
