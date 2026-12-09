import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplicationForm } from "@/components/ApplicationForm";
import { ApplyButton } from "@/components/ApplyButton";
import { Badge } from "@/components/Badge";
import { CompanyAvatar } from "@/components/CompanyAvatar";
import { WORK_MODE, salaryText } from "@/components/JobCard";
import { JobLabels, SponsorshipBadge } from "@/components/JobLabels";
import { SaveButton } from "@/components/SaveButton";
import { ScorePill } from "@/components/ScorePill";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sizeLabel } from "@/lib/hiring";
import type { MatchComponent } from "@/lib/match";
import { fmtDate, timeAgo } from "@/lib/time";

export const dynamic = "force-dynamic";

const DEG: Record<string, string> = { HIGH_SCHOOL: "High school", ASSOCIATE: "Associate", BACHELORS: "Bachelor's", MASTERS: "Master's", PHD: "PhD" };

function Fact({ k, v }: { k: string; v: React.ReactNode }) {
  return <div><dt className="small">{k}</dt><dd className="text-[15px] font-medium mt-0.5">{v}</dd></div>;
}

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const job = await prisma.job.findUnique({
    where: { id },
    include: {
      company: true, sources: { include: { source: true }, orderBy: { isPreferred: "desc" } }, sponsorshipEvidence: { orderBy: { confidence: "desc" } },
      matchScores: { where: { userId: user.id } }, savedBy: { where: { userId: user.id } }, applications: { where: { userId: user.id } }, dedupRecords: true,
    },
  });
  if (!job) notFound();
  const prov = await prisma.fieldProvenance.findMany({ where: { entityType: "Job", entityId: id }, orderBy: { field: "asc" } });
  const m = job.matchScores[0];
  const comps = (m?.breakdown ?? []) as unknown as MatchComponent[];
  const strengths = comps.filter((c) => c.max > 0 && c.points / c.max >= 0.7).sort((a, b) => b.max - a.max).slice(0, 4);
  const app = job.applications[0];
  const now = new Date();
  const preferred = job.sources.find((s) => s.isPreferred) ?? job.sources[0];
  const sal = salaryText(job);
  const topEvidence = job.sponsorshipEvidence[0];

  return (
    <div className="grid gap-5">
      <Link href="/jobs" className="small hover:text-accent w-fit">← Back to jobs</Link>

      {/* Header */}
      <header className="card p-5 md:p-6 flex flex-col md:flex-row gap-5">
        <CompanyAvatar name={job.company.name} size={56} />
        <div className="flex-1 min-w-0">
          <h1 className="h1">{job.title}</h1>
          <p className="meta mt-1 !text-[16px]">
            <Link href={`/companies/${job.companyId}`} className="font-semibold text-accent hover:underline">{job.company.name}</Link>
            <span className="text-muted"> · </span>{job.location}
            {WORK_MODE[job.workplaceType] && !job.location.toLowerCase().includes(WORK_MODE[job.workplaceType].toLowerCase()) && <><span className="text-muted"> · </span>{WORK_MODE[job.workplaceType]}</>}
          </p>
          {sal && <p className="text-[16px] font-semibold mt-1">{sal}</p>}
          <div className="mt-3"><JobLabels job={job} company={job.company} now={now} /></div>
          <p className="small mt-3">Posted {timeAgo(job.postedAt, now)}{job.applicationDeadline && <> · Apply by {fmtDate(job.applicationDeadline)}</>}</p>
          <div className="flex flex-wrap gap-2 mt-4">
            {preferred && <ApplyButton jobId={job.id} title={job.title} company={job.company.name} url={preferred.applyUrl ?? preferred.url} stage={app?.stage} className="btn btn-primary !px-6 !py-2.5 !text-[15px]">Apply on {preferred.isCompanyCareerPage ? "company site" : preferred.source.name} ↗</ApplyButton>}
            <SaveButton jobId={job.id} saved={job.savedBy.length > 0} />
          </div>
        </div>
        {m && <div className="md:self-start"><ScorePill score={m.score} size={76} /></div>}
      </header>

      <div className="grid lg:grid-cols-[1fr_340px] gap-5 items-start">
        <div className="grid gap-5">
          {/* Match summary */}
          {m && (
            <section className="card p-5">
              <h2 className="h2">How you match</h2>
              <div className="grid sm:grid-cols-2 gap-5 mt-3">
                <div>
                  <h3 className="small font-semibold uppercase tracking-wide">Strengths</h3>
                  <ul className="mt-2 grid gap-1.5">
                    {strengths.map((c) => <li key={c.key} className="flex gap-2"><span className="text-emerald-600" aria-hidden>✓</span><span>{c.reason}</span></li>)}
                    {strengths.length === 0 && <li className="meta">No strong matches yet. Update your profile in Settings.</li>}
                  </ul>
                </div>
                <div>
                  <h3 className="small font-semibold uppercase tracking-wide">Gaps</h3>
                  <ul className="mt-2 grid gap-1.5">
                    {m.missing.slice(0, 4).map((x) => <li key={x} className="flex gap-2"><span className="text-rose-600" aria-hidden>✗</span><span>{x}</span></li>)}
                    {m.missing.length === 0 && <li className="meta">Nothing major missing.</li>}
                  </ul>
                </div>
              </div>
              <details className="mt-4">
                <summary className="text-accent text-[14px] font-medium">See full score breakdown</summary>
                <table className="tbl mt-2"><tbody>
                  {comps.map((c) => <tr key={c.key}><td className="w-44">{c.label}</td><td className="w-16 font-semibold">{c.points}/{c.max}</td><td className="text-ink-2">{c.reason}</td></tr>)}
                </tbody></table>
              </details>
            </section>
          )}

          {/* Key facts + skills */}
          <section className="card p-5">
            <h2 className="h2">Job details</h2>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-3">
              <Fact k="Job type" v={job.employmentType ?? "Full-time"} />
              <Fact k="Experience" v={job.minYears != null ? `${job.minYears}${job.maxYears ? `–${job.maxYears}` : "+"} years` : job.experienceLevel ?? "Not stated"} />
              <Fact k="Degree" v={job.requiredDegree ? `${DEG[job.requiredDegree]}+` : "Not stated"} />
              <Fact k="Salary" v={sal ?? "Not listed"} />
              <Fact k="Role type" v={job.roleCategory ?? "—"} />
              <Fact k="Department" v={job.department ?? "—"} />
            </dl>
            {job.keySkills.length > 0 && (
              <div className="mt-5">
                <h3 className="h3">Skills</h3>
                <div className="flex flex-wrap gap-2 mt-2">{job.keySkills.map((s) => <span key={s} className="chip !cursor-default">{s}</span>)}</div>
              </div>
            )}
          </section>

          <section className="card p-5">
            <h2 className="h2">About the job</h2>
            <div className="prose-job mt-3">{job.description}</div>
          </section>

          <details className="card">
            <summary className="px-5 py-4 font-semibold">Data sources and history <span className="small font-normal">· where this job was found</span></summary>
            <div className="px-5 pb-5 grid gap-4 border-t border-line pt-4">
              <ul className="grid gap-2">
                {job.sources.map((s) => (
                  <li key={s.id} className="text-[14px]">
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">{s.source.name}</a>{" "}
                    {s.isPreferred && <Badge color="green">Best link</Badge>}
                    {s.removedAt && <Badge color="red">Removed {timeAgo(s.removedAt, now)}</Badge>}
                    <div className="small">First seen {timeAgo(s.firstSeenAt, now)}, last checked {timeAgo(s.lastSeenAt, now)} · ID {s.externalId}</div>
                  </li>
                ))}
              </ul>
              {job.dedupRecords.length > 0 && <p className="small">Merged duplicates: {job.dedupRecords.map((d) => `${d.mergedSourceKey} by ${d.method.toLowerCase().replace(/_/g, " ")}${d.similarity ? ` (${(d.similarity * 100).toFixed(0)}%)` : ""}`).join("; ")}</p>}
              <p className="small">Posted {fmtDate(job.postedAt)} ({job.postedAtAccuracy}) · first seen {fmtDate(job.firstSeenAt)} · last verified {fmtDate(job.lastVerifiedAt)} · {job.isExpired ? `closed ${fmtDate(job.expiredAt)}` : "active"}</p>
              {!job.isDirectEmployer && <p className="small text-rose-600">{job.excludedReason}</p>}
              {job.resumeKeywords.length > 0 && <p className="small">Resume keywords: {job.resumeKeywords.join(", ")}</p>}
              {prov.length > 0 && (
                <table className="tbl"><thead><tr><th>Field</th><th>Value</th><th>Source</th></tr></thead><tbody>
                  {prov.map((p) => <tr key={p.id}><td>{p.field}</td><td className="break-all">{p.value.slice(0, 60)}</td><td>{p.sourceKey}</td></tr>)}
                </tbody></table>
              )}
            </div>
          </details>
        </div>

        <aside className="grid gap-5 lg:sticky lg:top-20">
          <section className="card p-5">
            <h2 className="h3">Visa sponsorship</h2>
            <div className="mt-2"><SponsorshipBadge status={job.sponsorshipStatus} confidence={job.sponsorshipConfidence} /></div>
            {topEvidence && <blockquote className="border-l-4 border-line pl-3 mt-3 text-[14px] text-ink-2">“{topEvidence.snippet}”</blockquote>}
            {job.company.sponsorshipNote && <p className="meta mt-2">{job.company.sponsorshipNote}</p>}
            <p className="small mt-3">Based on the posting text. “Not mentioned” doesn’t mean no. Confirm with the recruiter.</p>
            {job.sponsorshipEvidence.length > 1 && (
              <details className="mt-2">
                <summary className="text-accent text-[14px] font-medium">All evidence ({job.sponsorshipEvidence.length})</summary>
                {job.sponsorshipEvidence.map((e) => (
                  <div key={e.id} className="mt-2 text-[14px]">“{e.snippet}”<div className="small">{e.sourceType.replace(/_/g, " ").toLowerCase()} · {(e.confidence * 100).toFixed(0)}% confidence</div></div>
                ))}
              </details>
            )}
          </section>

          <section className="card p-5">
            <div className="flex items-center gap-3">
              <CompanyAvatar name={job.company.name} size={40} />
              <div>
                <Link href={`/companies/${job.companyId}`} className="h3 hover:text-accent">{job.company.name}</Link>
                <div className="small">{job.company.industry ?? "Industry unknown"}</div>
              </div>
            </div>
            <dl className="grid gap-2 mt-3 text-[14px]">
              <div className="flex justify-between"><dt className="text-muted">Employees</dt><dd className="font-medium">{sizeLabel(job.company.employeeMin, job.company.employeeMax)}</dd></div>
              {job.company.headquarters && <div className="flex justify-between"><dt className="text-muted">Headquarters</dt><dd className="font-medium">{job.company.headquarters}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted">Analyst openings (30d)</dt><dd className="font-medium">{job.company.recentAnalystOpenings}</dd></div>
            </dl>
          </section>

          <section className="card p-5">
            <h2 className="h3 mb-3">Track this job</h2>
            <ApplicationForm jobId={job.id} defaultSourceUrl={preferred?.applyUrl ?? preferred?.url} app={app ? { ...app, appliedAt: app.appliedAt?.toISOString(), followUpAt: app.followUpAt?.toISOString(), interviewDates: app.interviewDates.map((d) => d.toISOString()) } : null} />
          </section>
        </aside>
      </div>
    </div>
  );
}
