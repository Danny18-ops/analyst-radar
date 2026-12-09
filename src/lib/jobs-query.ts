import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { APPLIED_STAGES } from "./stages";
import { windowRange } from "./time";

export interface JobFilters {
  posted?: string; from?: string; to?: string;
  q?: string; category?: string; sponsorship?: string; size?: string; includeUnknownSize?: string;
  workplace?: string; direct?: string; location?: string; minScore?: string; minSalary?: string;
  sort?: string; page?: string; exp?: string; showApplied?: string; showExcluded?: string; showExpired?: string; company?: string;
}

export type JobPref = { includeStaffing: boolean; minEmployees: number; maxYearsRequired?: number | null };

/** Experience filter value in effect: a URL value wins over the profile default. null means show all. */
export function effectiveExp(f: { exp?: string }, pref?: JobPref | null): number | null {
  if (f.exp === "any") return null;
  if (f.exp && !isNaN(Number(f.exp))) return Number(f.exp);
  return pref?.maxYearsRequired ?? null;
}

export const SENIOR_LEVELS = ["Senior", "Senior / Lead"];

export const SORTS: Record<string, string> = {
  newest: "Newest first",
  match: "Best match first",
  sponsorship: "Sponsorship first",
  size: "Large companies first",
  salary: "Salary high to low",
  active: "Recently active companies",
  remote: "Remote-first",
};

export function buildJobWhere(f: JobFilters, pref?: JobPref | null): Prisma.JobWhereInput {
  const and: Prisma.JobWhereInput[] = [];
  if (f.showExpired !== "1") and.push({ isExpired: false });
  if (f.showExcluded === "1") {
    and.push({ OR: [{ isRelevant: false }, { excludedReason: { not: null } }] });
  } else if (pref?.includeStaffing || f.direct === "0") {
    and.push({ OR: [{ isRelevant: true }, { excludedReason: { startsWith: "Excluded staffing" }, roleCategory: { not: null } }] });
  } else {
    and.push({ isRelevant: true });
  }
  if (f.direct === "1") and.push({ isDirectEmployer: true });

  const range = windowRange(f.posted || "any", f.from, f.to);
  if (range.gte || range.lte) and.push({ OR: [{ postedAt: range }, { postedAt: null, firstSeenAt: range }] });

  if (f.q) and.push({ OR: [{ title: { contains: f.q, mode: "insensitive" } }, { description: { contains: f.q, mode: "insensitive" } }, { company: { name: { contains: f.q, mode: "insensitive" } } }, { keySkills: { has: f.q } }] });
  if (f.category) and.push({ roleCategory: f.category });
  if (f.company) and.push({ companyId: f.company });
  if (f.sponsorship === "available") and.push({ sponsorshipStatus: "AVAILABLE" });
  if (f.sponsorship === "not-unavailable") and.push({ sponsorshipStatus: { not: "UNAVAILABLE" } });
  if (f.sponsorship === "unknown") and.push({ sponsorshipStatus: { in: ["NOT_MENTIONED", "UNCERTAIN"] } });
  if (f.sponsorship === "unavailable") and.push({ sponsorshipStatus: "UNAVAILABLE" });

  const size = f.size !== undefined ? Number(f.size) : pref?.minEmployees ?? 0;
  if (size > 0) {
    const inc = f.includeUnknownSize !== "0";
    and.push({ company: inc ? { OR: [{ employeeMin: { gte: size } }, { employeeMin: null }] } : { employeeMin: { gte: size } } });
  }
  if (f.workplace && ["REMOTE", "HYBRID", "ONSITE"].includes(f.workplace)) and.push({ workplaceType: f.workplace as "REMOTE" });
  if (f.location) and.push({ OR: [{ location: { contains: f.location, mode: "insensitive" } }, { state: f.location.toUpperCase() }] });
  const maxYears = effectiveExp(f, pref);
  if (maxYears != null) {
    and.push({ OR: [{ experienceLevel: null }, { experienceLevel: { notIn: SENIOR_LEVELS } }] });
    and.push({ OR: [{ minYears: null }, { minYears: { lte: maxYears } }] });
  }
  if (f.minSalary) and.push({ salaryMax: { gte: Number(f.minSalary) } });
  return { AND: and };
}

export function buildOrder(sort?: string): Prisma.MatchScoreOrderByWithRelationInput[] {
  const newest: Prisma.MatchScoreOrderByWithRelationInput = { job: { postedAt: { sort: "desc", nulls: "last" } } };
  switch (sort) {
    case "match": return [{ score: "desc" }, newest];
    case "sponsorship": return [{ job: { sponsorshipStatus: "asc" } }, { score: "desc" }];
    case "size": return [{ job: { company: { employeeMin: { sort: "desc", nulls: "last" } } } }, { score: "desc" }];
    case "salary": return [{ job: { salaryMax: { sort: "desc", nulls: "last" } } }, { score: "desc" }];
    case "active": return [{ job: { company: { recentAnalystOpenings: "desc" } } }, newest];
    case "remote": return [{ job: { workplaceType: "asc" } }, { score: "desc" }];
    default: return [newest, { score: "desc" }];
  }
}

export const PAGE_SIZE = 40;

export async function queryJobs(userId: string, f: JobFilters, pref?: JobPref | null) {
  const where = buildJobWhere(f, pref);
  const minScore = f.minScore ? Number(f.minScore) : 0;
  const page = Math.max(1, Number(f.page || 1));
  const job: Prisma.JobWhereInput = f.showApplied === "1" ? where : { AND: [where, { applications: { none: { userId, stage: { in: [...APPLIED_STAGES] } } } }] };
  const msWhere: Prisma.MatchScoreWhereInput = { userId, job, ...(minScore ? { score: { gte: minScore } } : {}) };
  const [rows, total] = await Promise.all([
    prisma.matchScore.findMany({
      where: msWhere,
      orderBy: buildOrder(f.sort),
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { job: { include: { company: true, sources: { include: { source: true } }, savedBy: { where: { userId } }, applications: { where: { userId } } } } },
    }),
    prisma.matchScore.count({ where: msWhere }),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export type FeedRow = Awaited<ReturnType<typeof queryJobs>>["rows"][number];
