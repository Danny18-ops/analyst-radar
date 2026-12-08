import Link from "next/link";
import { CompanyAvatar } from "@/components/CompanyAvatar";
import { JobCard } from "@/components/JobCard";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { queryJobs } from "@/lib/jobs-query";
import { APP_TZ, startOfToday } from "@/lib/time";

export const dynamic = "force-dynamic";

function Tile({ label, value, href, accent }: { label: string; value: number; href: string; accent?: boolean }) {
  return (
    <Link href={href} className={`card p-4 hover:border-accent transition-colors ${accent ? "!bg-accent-soft !border-accent/40" : ""}`}>
      <div className={`text-[30px] font-bold leading-none ${accent ? "text-accent" : ""}`}>{value}</div>
      <div className="meta mt-2">{label}</div>
    </Link>
  );
}

function greeting(now: Date) {
  const h = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: APP_TZ }).format(now));
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default async function Home() {
  const user = await requireUser();
  const now = new Date();
  const base = { isRelevant: true, isExpired: false } as const;
  const [h1, today, spons, applied, top, activeCos, followUps] = await Promise.all([
    prisma.job.count({ where: { ...base, postedAt: { gte: new Date(now.getTime() - 3600e3) } } }),
    prisma.job.count({ where: { ...base, postedAt: { gte: startOfToday(now) } } }),
    prisma.job.count({ where: { ...base, sponsorshipStatus: "AVAILABLE" } }),
    prisma.application.count({ where: { userId: user.id, stage: { in: ["APPLIED", "REFERRAL_REQUESTED", "RECRUITER_CONTACTED", "INTERVIEW_SCHEDULED", "OFFER"] } } }),
    queryJobs(user.id, { posted: "3d", sort: "match" }, user.preference),
    prisma.company.findMany({ where: { recentAnalystOpenings: { gt: 0 }, isStaffing: false, employeeMin: { gte: 500 } }, orderBy: [{ recentAnalystOpenings: "desc" }], take: 6 }),
    prisma.application.findMany({ where: { userId: user.id, followUpAt: { lte: new Date(now.getTime() + 864e5) }, stage: { notIn: ["REJECTED", "ARCHIVED", "OFFER"] } }, include: { job: { include: { company: true } } }, take: 3 }),
  ]);
  const name = user.name?.split(" ")[0];

  return (
    <div className="grid gap-7">
      <section>
        <h1 className="h1">{greeting(now)}{name ? `, ${name}` : ""}</h1>
        <p className="meta mt-1">Here’s what’s new in US analyst jobs.</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5">
          <Tile label="Posted in the last hour" value={h1} href="/jobs?posted=1h" accent />
          <Tile label="Posted today" value={today} href="/jobs?posted=today" />
          <Tile label="Sponsor visas" value={spons} href="/jobs?sponsorship=available&sort=match" />
          <Tile label="Applications sent" value={applied} href="/tracker?tab=applied" />
        </div>
      </section>

      {followUps.length > 0 && (
        <section className="card p-4 !border-amber-300 !bg-amber-50 dark:!bg-amber-950/30">
          <h2 className="h3">Follow-ups due</h2>
          <ul className="mt-2 grid gap-1">{followUps.map((a) => <li key={a.id} className="meta"><Link className="hover:underline font-medium text-ink" href={`/jobs/${a.jobId}`}>{a.job.title}</Link> at {a.job.company.name}</li>)}</ul>
        </section>
      )}

      <div className="grid lg:grid-cols-[1fr_300px] gap-6 items-start">
        <section className="grid gap-3 min-w-0">
          <div className="flex justify-between items-baseline">
            <h2 className="h2">Top matches for you</h2>
            <Link href="/jobs?posted=3d&sort=match" className="text-accent font-medium hover:underline">See all {top.total} →</Link>
          </div>
          {top.rows.slice(0, 5).map((r) => <JobCard key={r.jobId} row={r} now={now} />)}
          {top.rows.length === 0 && <div className="card p-6 meta">No matches from the past 3 days yet. New jobs are checked automatically every few minutes.</div>}
        </section>

        <aside className="card p-5 min-w-0">
          <h2 className="h3">Big companies hiring now</h2>
          <p className="small mt-0.5">500+ employees, analyst roles this week</p>
          <ul className="grid gap-3 mt-4">
            {activeCos.map((c) => (
              <li key={c.id} className="min-w-0">
                <Link href={`/jobs?company=${c.id}`} className="flex items-center gap-3 group">
                  <CompanyAvatar name={c.name} size={34} />
                  <span className="flex-1 min-w-0 truncate font-medium group-hover:text-accent">{c.name}</span>
                  <span className="small whitespace-nowrap">{c.recentAnalystOpenings} {c.recentAnalystOpenings === 1 ? "job" : "jobs"}</span>
                </Link>
              </li>
            ))}
            {activeCos.length === 0 && <li className="meta">Nothing yet.</li>}
          </ul>
          <Link href="/companies" className="text-accent font-medium text-[14px] mt-4 inline-block hover:underline">All companies →</Link>
        </aside>
      </div>
    </div>
  );
}
