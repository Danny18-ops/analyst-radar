import Link from "next/link";
import { MoreFilters, SearchBar, SortSelect, jobsHref } from "@/components/FilterPanel";
import { JobCard } from "@/components/JobCard";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { effectiveExp, queryJobs, type JobFilters } from "@/lib/jobs-query";

export const dynamic = "force-dynamic";

export default async function JobsPage({ searchParams }: { searchParams: Promise<JobFilters> }) {
  const user = await requireUser();
  const f = await searchParams;
  const now = new Date();
  const [res, cats] = await Promise.all([
    queryJobs(user.id, f, user.preference),
    prisma.roleCategory.findMany({ where: { userId: null, enabled: true }, orderBy: { priority: "desc" }, select: { name: true } }),
  ]);
  return (
    <div className="grid gap-4 max-w-4xl mx-auto">
      <h1 className="h1">Find analyst jobs</h1>
      <SearchBar f={f} />
      <MoreFilters f={f} categories={cats.map((c) => c.name)} defaultSize={user.preference?.minEmployees ?? 100} />

      <div className="flex flex-wrap items-center justify-between gap-2 mt-1">
        <p className="meta"><strong className="text-ink">{res.total.toLocaleString()}</strong> {res.total === 1 ? "job" : "jobs"}{f.q ? <> for “{f.q}”</> : null}{effectiveExp(f, user.preference) != null && <span className="small"> · senior and manager roles hidden</span>}</p>
        <SortSelect f={f} exp={effectiveExp(f, user.preference)} />
      </div>

      <div className="grid gap-3">
        {res.rows.map((r) => <JobCard key={r.jobId} row={r} now={now} />)}
      </div>
      {res.rows.length === 0 && (
        <div className="card p-8 text-center">
          <p className="h3">No jobs match these filters</p>
          <p className="meta mt-1">Try a longer time window, a smaller company size, or a wider experience range.</p>
          <Link href="/jobs" className="btn mt-4">Clear filters</Link>
        </div>
      )}
      {res.pages > 1 && (
        <nav className="flex gap-2 justify-center items-center py-2" aria-label="Pages">
          {res.page > 1 && <Link className="btn" href={jobsHref(f, { page: String(res.page - 1) })}>← Previous</Link>}
          <span className="small px-2">Page {res.page} of {res.pages}</span>
          {res.page < res.pages && <Link className="btn" href={jobsHref(f, { page: String(res.page + 1) })}>Next →</Link>}
        </nav>
      )}
    </div>
  );
}
