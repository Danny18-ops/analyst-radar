import Link from "next/link";
import { FilterPanel } from "@/components/FilterPanel";
import { JobCard } from "@/components/JobCard";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { queryJobs, type JobFilters } from "@/lib/jobs-query";

export const dynamic = "force-dynamic";

export default async function JobsPage({ searchParams }: { searchParams: Promise<JobFilters> }) {
  const user = await requireUser();
  const f = await searchParams;
  const now = new Date();
  const [res, cats] = await Promise.all([
    queryJobs(user.id, f, user.preference),
    prisma.roleCategory.findMany({ where: { userId: null, enabled: true }, orderBy: { priority: "desc" }, select: { name: true } }),
  ]);
  const qs = (page: number) => { const p = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]); p.set("page", String(page)); return `/jobs?${p}`; };
  return (
    <div className="grid lg:grid-cols-[270px_1fr] gap-5">
      <FilterPanel f={f} categories={cats.map((c) => c.name)} defaultSize={user.preference?.minEmployees ?? 100} />
      <section className="grid gap-2.5 content-start">
        <div className="flex justify-between items-baseline">
          <h1 className="text-xl font-bold">Job feed <span className="text-muted font-normal text-base">· {res.total} jobs</span></h1>
          <div className="flex gap-1.5 text-[13px]">
            {[["15m", "15 min"], ["1h", "1 h"], ["today", "Today"], ["3d", "3 days"], ["7d", "Week"]].map(([k, l]) => (
              <Link key={k} href={`/jobs?posted=${k}&sort=${f.sort ?? "newest"}`} className={`btn !py-1 ${f.posted === k ? "btn-primary" : ""}`}>{l}</Link>
            ))}
          </div>
        </div>
        {res.rows.map((r) => <JobCard key={r.jobId} row={r} now={now} />)}
        {res.rows.length === 0 && <div className="card p-6 text-muted">No jobs match these filters. Try a wider time window or company size.</div>}
        {res.pages > 1 && (
          <div className="flex gap-2 justify-center py-2">
            {res.page > 1 && <Link className="btn" href={qs(res.page - 1)}>← Prev</Link>}
            <span className="text-muted self-center">Page {res.page} of {res.pages}</span>
            {res.page < res.pages && <Link className="btn" href={qs(res.page + 1)}>Next →</Link>}
          </div>
        )}
      </section>
    </div>
  );
}
