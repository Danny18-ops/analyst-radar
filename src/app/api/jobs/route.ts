import { route } from "@/lib/api";
import { queryJobs, type JobFilters } from "@/lib/jobs-query";

export const dynamic = "force-dynamic";

/** GET /api/jobs?posted=15m&sort=match&sponsorship=available… (same filters as the feed UI) */
export const GET = route(async ({ user, req }) => {
  const f = Object.fromEntries(new URL(req.url).searchParams) as JobFilters;
  const { rows, total, page, pages } = await queryJobs(user.id, f, user.preference);
  return {
    total, page, pages,
    jobs: rows.map((r) => ({
      id: r.job.id, title: r.job.title, company: r.job.company.name, location: r.job.location, workplaceType: r.job.workplaceType,
      postedAt: r.job.postedAt, lastVerifiedAt: r.job.lastVerifiedAt, sponsorshipStatus: r.job.sponsorshipStatus, score: r.score, explanation: r.explanation,
      employeeMin: r.job.company.employeeMin, salaryMin: r.job.salaryMin, salaryMax: r.job.salaryMax,
      sources: r.job.sources.map((s) => ({ source: s.source.key, url: s.url, preferred: s.isPreferred })),
    })),
  };
});
