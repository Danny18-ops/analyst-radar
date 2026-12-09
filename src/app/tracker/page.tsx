import Link from "next/link";
import { CompanyAvatar } from "@/components/CompanyAvatar";
import { StageSelect } from "@/components/StageSelect";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { fmtDate, timeAgo } from "@/lib/time";

export const dynamic = "force-dynamic";

const TABS = [
  { key: "saved", label: "Saved", stages: ["DISCOVERED", "SAVED"] },
  { key: "applied", label: "Applied", stages: ["APPLIED", "REFERRAL_REQUESTED", "RECRUITER_CONTACTED"] },
  { key: "interviewing", label: "Interviewing", stages: ["INTERVIEW_SCHEDULED"] },
  { key: "offer", label: "Offers", stages: ["OFFER"] },
  { key: "closed", label: "Closed", stages: ["REJECTED", "ARCHIVED"] },
] as const;

const shortDate = (d: Date | null) => (d ? fmtDate(d).split(",").slice(0, 2).join(",") : null);

export default async function MyJobsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser();
  const { tab: tabParam } = await searchParams;
  const [apps, saved] = await Promise.all([
    prisma.application.findMany({ where: { userId: user.id }, include: { job: { include: { company: true } } }, orderBy: { updatedAt: "desc" } }),
    prisma.savedJob.findMany({ where: { userId: user.id }, include: { job: { include: { company: true } } }, orderBy: { createdAt: "desc" } }),
  ]);
  const tracked = new Set(apps.map((a) => a.jobId));
  type Item = { jobId: string; title: string; company: string; location: string; stage: string | null; note: string | null; warn?: boolean };
  const byTab = new Map<string, Item[]>(TABS.map((t) => [t.key, []]));
  for (const s of saved) if (!tracked.has(s.jobId)) byTab.get("saved")!.push({ jobId: s.jobId, title: s.job.title, company: s.job.company.name, location: s.job.location, stage: null, note: `Saved ${timeAgo(s.createdAt, new Date())}` });
  const now = new Date();
  for (const a of apps) {
    const t = TABS.find((x) => (x.stages as readonly string[]).includes(a.stage))!;
    const note = a.interviewDates[0] ? `Interview ${fmtDate(a.interviewDates[0])}` : a.followUpAt ? `Follow up ${shortDate(a.followUpAt)}` : a.appliedAt ? `Applied ${shortDate(a.appliedAt)}` : null;
    byTab.get(t.key)!.push({ jobId: a.jobId, title: a.job.title, company: a.job.company.name, location: a.job.location, stage: a.stage, note, warn: !!a.followUpAt && a.followUpAt < now && !a.interviewDates[0] });
  }
  const tab = TABS.find((t) => t.key === tabParam) ?? TABS[0];
  const items = byTab.get(tab.key)!;

  return (
    <div className="grid gap-5 max-w-4xl mx-auto">
      <h1 className="h1">My jobs</h1>
      <nav className="flex gap-1 border-b border-line overflow-x-auto" aria-label="Job status">
        {TABS.map((t) => {
          const on = t.key === tab.key;
          return (
            <Link key={t.key} href={`/tracker?tab=${t.key}`} aria-current={on ? "page" : undefined}
              className={`px-4 py-2.5 -mb-px border-b-2 font-semibold text-[15px] whitespace-nowrap ${on ? "border-accent text-accent" : "border-transparent text-ink-2 hover:text-ink"}`}>
              {t.label} <span className={`ml-1 text-[13px] rounded-full px-2 py-0.5 ${on ? "bg-accent-soft" : "bg-line/60"}`}>{byTab.get(t.key)!.length}</span>
            </Link>
          );
        })}
      </nav>

      <ul className="grid gap-3">
        {items.map((it) => (
          <li key={it.jobId} className="card p-4 flex items-center gap-4">
            <CompanyAvatar name={it.company} size={40} />
            <div className="flex-1 min-w-0">
              <Link href={`/jobs/${it.jobId}`} className="h3 hover:text-accent hover:underline">{it.title}</Link>
              <div className="meta">{it.company} · {it.location}</div>
              {it.note && <div className={`small mt-1 ${it.warn ? "!text-rose-600 font-medium" : ""}`}>{it.note}</div>}
            </div>
            <StageSelect jobId={it.jobId} stage={it.stage} />
          </li>
        ))}
      </ul>
      {items.length === 0 && (
        <div className="card p-8 text-center">
          <p className="h3">Nothing here yet</p>
          <p className="meta mt-1">{tab.key === "saved" ? "Tap the bookmark on any job to save it." : "Change a job’s status and it will show up here."}</p>
          <Link href="/jobs" className="btn btn-primary mt-4">Find jobs</Link>
        </div>
      )}
    </div>
  );
}
