import Link from "next/link";
import { JobCard } from "@/components/JobCard";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { queryJobs } from "@/lib/jobs-query";
import { startOfToday, timeAgo } from "@/lib/time";

export const dynamic = "force-dynamic";

function Stat({ label, value, href }: { label: string; value: number | string; href?: string }) {
  const inner = (<><div className="text-2xl font-bold">{value}</div><div className="text-muted text-[12.5px]">{label}</div></>);
  return href ? <Link href={href} className="card p-3 hover:border-accent">{inner}</Link> : <div className="card p-3">{inner}</div>;
}

export default async function Dashboard() {
  const user = await requireUser();
  const now = new Date();
  const pref = user.preference;
  const base = { isRelevant: true, isExpired: false } as const;
  const since = (ms: number) => ({ ...base, postedAt: { gte: new Date(now.getTime() - ms) } });
  const [m15, h1, today, spons, saved, applied, interviews, sources, top, activeCos] = await Promise.all([
    prisma.job.count({ where: since(15 * 60e3) }),
    prisma.job.count({ where: since(3600e3) }),
    prisma.job.count({ where: { ...base, postedAt: { gte: startOfToday(now) } } }),
    prisma.job.count({ where: { ...base, sponsorshipStatus: "AVAILABLE" } }),
    prisma.savedJob.count({ where: { userId: user.id } }),
    prisma.application.count({ where: { userId: user.id, stage: { in: ["APPLIED", "REFERRAL_REQUESTED", "RECRUITER_CONTACTED", "INTERVIEW_SCHEDULED", "OFFER"] } } }),
    prisma.application.count({ where: { userId: user.id, stage: "INTERVIEW_SCHEDULED" } }),
    prisma.source.findMany({ where: { available: true }, orderBy: { name: "asc" } }),
    queryJobs(user.id, { posted: "3d", sort: "match" }, pref),
    prisma.company.findMany({ where: { recentAnalystOpenings: { gt: 0 }, isStaffing: false, employeeMin: { gte: 500 } }, orderBy: [{ recentAnalystOpenings: "desc" }], take: 8 }),
  ]);
  const followUps = await prisma.application.findMany({ where: { userId: user.id, followUpAt: { lte: new Date(now.getTime() + 864e5) }, stage: { notIn: ["REJECTED", "ARCHIVED", "OFFER"] } }, include: { job: { include: { company: true } } }, take: 5 });
  const enabled = sources.filter((s) => s.enabled);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted">US analyst roles from {enabled.length} active sources. Coverage is limited to the sources listed on the Sources page.</p>
        </div>
        <Link href="/jobs?posted=15m" className="btn btn-primary">⚡ Posted in the last 15 min</Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
        <Stat label="Last 15 minutes" value={m15} href="/jobs?posted=15m" />
        <Stat label="Last hour" value={h1} href="/jobs?posted=1h" />
        <Stat label="Posted today" value={today} href="/jobs?posted=today" />
        <Stat label="Sponsorship available" value={spons} href="/jobs?sponsorship=available&sort=match" />
        <Stat label="Saved" value={saved} href="/saved" />
        <Stat label="Applications active" value={applied} href="/tracker" />
        <Stat label="Interviews" value={interviews} href="/tracker" />
      </div>

      {followUps.length > 0 && (
        <div className="card p-3">
          <h2 className="font-semibold mb-2">Follow-ups due</h2>
          <ul className="grid gap-1">{followUps.map((a) => <li key={a.id}><Link className="hover:text-accent" href={`/jobs/${a.jobId}`}>{a.job.title} at {a.job.company.name}</Link> <span className="text-muted">due {timeAgo(a.followUpAt, now).replace(" ago", "")}</span></li>)}</ul>
        </div>
      )}

      <div className="grid xl:grid-cols-[1fr_320px] gap-5">
        <section className="grid gap-2.5 content-start">
          <div className="flex justify-between items-baseline"><h2 className="font-semibold text-lg">Best matches, past 3 days</h2><Link href="/jobs?posted=3d&sort=match" className="text-accent">See all {top.total} →</Link></div>
          {top.rows.slice(0, 8).map((r) => <JobCard key={r.jobId} row={r} now={now} />)}
          {top.rows.length === 0 && <div className="card p-6 text-muted">No matching jobs yet. Sources refresh automatically; check the Sources page for status.</div>}
        </section>
        <aside className="grid gap-4 content-start">
          <div className="card p-3">
            <h2 className="font-semibold mb-2">Large companies hiring analysts (7 days)</h2>
            <ul className="grid gap-1.5">
              {activeCos.map((c) => (
                <li key={c.id} className="flex justify-between gap-2"><Link className="hover:text-accent truncate" href={`/companies/${c.id}`}>{c.name}</Link><span className="text-muted whitespace-nowrap">{c.recentAnalystOpenings} roles</span></li>
              ))}
              {activeCos.length === 0 && <li className="text-muted">Nothing yet.</li>}
            </ul>
          </div>
          <div className="card p-3">
            <h2 className="font-semibold mb-2">Source health</h2>
            <ul className="grid gap-1">
              {enabled.map((s) => (
                <li key={s.id} className="flex justify-between gap-2"><span className="truncate">{s.name}</span><span className={`whitespace-nowrap ${!s.lastRunAt ? "text-muted" : s.health === "OK" ? "text-emerald-600" : s.health === "DEGRADED" ? "text-amber-600" : "text-rose-600"}`}>{s.lastRunAt ? `${s.health.toLowerCase()} · ${timeAgo(s.lastRunAt, now)}` : "waiting for first run"}</span></li>
              ))}
            </ul>
            <Link href="/admin/sources" className="text-accent text-[13px] mt-2 inline-block">Manage sources →</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
