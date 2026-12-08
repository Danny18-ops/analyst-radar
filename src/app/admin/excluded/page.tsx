import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { timeAgo } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function ExcludedPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  await requireAdmin();
  const { reason } = await searchParams;
  const where = { OR: [{ isRelevant: false }, { excludedReason: { not: null } }], ...(reason ? { excludedReason: { contains: reason, mode: "insensitive" as const } } : {}) };
  const [jobs, groups] = await Promise.all([
    prisma.job.findMany({ where, include: { company: true }, orderBy: { firstSeenAt: "desc" }, take: 200 }),
    prisma.job.groupBy({ by: ["excludedReason"], where: { OR: [{ isRelevant: false }, { excludedReason: { not: null } }] }, _count: { _all: true }, orderBy: { _count: { excludedReason: "desc" } }, take: 25 }),
  ]);
  const now = new Date();
  return (
    <div className="grid gap-4">
      <div><h1 className="text-xl font-bold">Excluded jobs (debug)</h1><p className="text-muted">Everything the classifiers filtered out, with the reason. Use this to tune categories and keywords in Settings.</p></div>
      <div className="flex flex-wrap gap-2 text-[12.5px]">
        <Link href="/admin/excluded" className="btn !py-0.5">All</Link>
        {[["staffing", "Excluded staffing company"], ["excluded term", "Excluded title terms"], ["not in the US", "Non-US"], ["Not an analyst", "Not analyst"], ["without data", "Generic analyst"], ["Not a full-time", "Not full-time"]].map(([k, l]) => <Link key={k} href={`/admin/excluded?reason=${encodeURIComponent(k)}`} className="btn !py-0.5">{l}</Link>)}
      </div>
      <details className="card p-3"><summary className="cursor-pointer font-medium">Top reasons</summary><ul className="mt-2 text-[13px]">{groups.map((g) => <li key={g.excludedReason ?? "none"}>{g._count._all} · {g.excludedReason ?? "No category match"}</li>)}</ul></details>
      <div className="card overflow-x-auto">
        <table className="tbl"><thead><tr><th>Title</th><th>Company</th><th>Location</th><th>Reason</th><th>Seen</th></tr></thead><tbody>
          {jobs.map((j) => <tr key={j.id}><td><Link href={`/jobs/${j.id}`} className="hover:text-accent">{j.title}</Link></td><td>{j.company.name}</td><td className="text-muted">{j.location}</td><td className="text-rose-700 dark:text-rose-300">{j.excludedReason ?? "No analyst category matched"}</td><td className="text-muted">{timeAgo(j.firstSeenAt, now)}</td></tr>)}
        </tbody></table>
      </div>
    </div>
  );
}
