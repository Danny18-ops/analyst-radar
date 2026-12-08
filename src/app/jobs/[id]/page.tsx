import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplicationForm } from "@/components/ApplicationForm";
import { Badge } from "@/components/Badge";
import { salaryText } from "@/components/JobCard";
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

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex gap-3 py-1 border-b border-line last:border-0"><dt className="w-44 shrink-0 text-muted">{k}</dt><dd className="flex-1">{v ?? "—"}</dd></div>;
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
  const app = job.applications[0];
  const now = new Date();
  const preferred = job.sources.find((s) => s.isPreferred) ?? job.sources[0];

  return (
    <div className="grid xl:grid-cols-[1fr_380px] gap-5">
      <div className="grid gap-4 content-start">
        <div className="card p-4">
          <div className="flex gap-4 items-start">
            {m && <ScorePill score={m.score} />}
            <div className="flex-1">
              <h1 className="text-xl font-bold">{job.title}</h1>
              <Link href={`/companies/${job.companyId}`} className="text-accent">{job.company.name}</Link>
              <span className="text-muted"> · {job.location} · {job.workplaceType.toLowerCase()}</span>
              <div className="mt-2"><JobLabels job={job} company={job.company} now={now} /></div>
            </div>
            <div className="flex flex-col gap-2 items-end">
              <SaveButton jobId={job.id} saved={job.savedBy.length > 0} />
              {preferred && <a className="btn btn-primary" href={preferred.applyUrl ?? preferred.url} target="_blank" rel="noopener noreferrer">Apply on {preferred.isCompanyCareerPage ? "company site" : preferred.source.name} ↗</a>}
            </div>
          </div>
        </div>

        {m && (
          <div className="card p-4">
            <h2 className="font-semibold mb-1">Why this score</h2>
            <p className="mb-3">{m.explanation}</p>
            <table className="tbl"><tbody>
              {comps.map((c) => (
                <tr key={c.key}><td className="w-48">{c.label}</td><td className="w-20 font-medium">{c.points}/{c.max}</td><td className="text-muted">{c.reason}</td></tr>
              ))}
            </tbody></table>
            {m.missing.length > 0 && (<div className="mt-3"><h3 className="font-medium text-rose-700 dark:text-rose-300">Missing qualifications / gaps</h3><ul className="list-disc ml-5">{m.missing.map((x) => <li key={x}>{x}</li>)}</ul></div>)}
          </div>
        )}

        <div className="card p-4">
          <h2 className="font-semibold mb-2">Details</h2>
          <dl>
            <Row k="Job type" v={job.employmentType} />
            <Row k="Experience level" v={job.experienceLevel} />
            <Row k="Required degree" v={job.requiredDegree ? DEG[job.requiredDegree] + " or higher" : "Not stated"} />
            <Row k="Years of experience" v={job.minYears != null ? `${job.minYears}${job.maxYears ? `–${job.maxYears}` : "+"} years` : "Not stated"} />
            <Row k="Salary" v={salaryText(job) ?? "Not listed"} />
            <Row k="Department" v={job.department} />
            <Row k="Role category" v={job.roleCategory ? `${job.roleCategory} (relevance ${(job.roleRelevance * 100).toFixed(0)}%)` : "—"} />
            <Row k="Posted" v={`${fmtDate(job.postedAt)} (${timeAgo(job.postedAt, now)}, ${job.postedAtAccuracy})`} />
            <Row k="First seen / last verified" v={`${fmtDate(job.firstSeenAt)} / ${fmtDate(job.lastVerifiedAt)}`} />
            <Row k="Application deadline" v={job.applicationDeadline ? fmtDate(job.applicationDeadline) : "Not stated"} />
            <Row k="Status" v={job.isExpired ? `Expired ${fmtDate(job.expiredAt)}` : "Active"} />
            <Row k="Direct employer" v={job.isDirectEmployer ? "Yes" : `No: ${job.excludedReason}`} />
            <Row k="Duplicate" v={job.sources.length > 1 ? `Yes, merged from ${job.sources.length} sources` : "No"} />
            <Row k="Job IDs" v={job.sources.map((s) => `${s.source.key}:${s.externalId}`).join(", ")} />
          </dl>
          <div className="mt-3"><h3 className="font-medium mb-1">Key skills</h3><div className="flex flex-wrap gap-1.5">{job.keySkills.map((s) => <Badge key={s}>{s}</Badge>)}</div></div>
          <div className="mt-3"><h3 className="font-medium mb-1">Resume keywords to mirror</h3><div className="flex flex-wrap gap-1.5">{job.resumeKeywords.map((s) => <Badge key={s} color="blue">{s}</Badge>)}</div></div>
          {job.qualifications.length > 0 && <div className="mt-3"><h3 className="font-medium mb-1">Important qualifications</h3><ul className="list-disc ml-5">{job.qualifications.map((q) => <li key={q}>{q}</li>)}</ul></div>}
        </div>

        <div className="card p-4">
          <h2 className="font-semibold mb-2">Sponsorship</h2>
          <div className="mb-2"><SponsorshipBadge status={job.sponsorshipStatus} confidence={job.sponsorshipConfidence} /> <span className="text-muted ml-2">confidence {(job.sponsorshipConfidence * 100).toFixed(0)}%</span></div>
          {job.sponsorshipEvidence.map((e) => (
            <blockquote key={e.id} className="border-l-4 border-line pl-3 my-2">
              <div className="text-[13px]">“{e.snippet}”</div>
              <div className="text-muted text-[12px]">{e.sourceType.replace(/_/g, " ").toLowerCase()} · {e.status.toLowerCase().replace("_", " ")} · {(e.confidence * 100).toFixed(0)}%{e.sourceUrl && <> · <a href={e.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">source</a></>}</div>
            </blockquote>
          ))}
          {job.company.sponsorshipNote && <p className="text-[13px] mt-2">Company note: {job.company.sponsorshipNote}</p>}
          <p className="text-muted text-[12px] mt-2">Classified from the posting text only. “Not mentioned” does not mean sponsorship is unavailable; confirm with the recruiter.</p>
        </div>

        <div className="card p-4">
          <h2 className="font-semibold mb-2">Description</h2>
          <div className="prose-job text-[13.5px]">{job.description}</div>
        </div>
      </div>

      <aside className="grid gap-4 content-start">
        <div className="card p-4">
          <h2 className="font-semibold mb-2">Application tracker</h2>
          <ApplicationForm jobId={job.id} defaultSourceUrl={preferred?.applyUrl ?? preferred?.url} app={app ? { ...app, appliedAt: app.appliedAt?.toISOString(), followUpAt: app.followUpAt?.toISOString(), interviewDates: app.interviewDates.map((d) => d.toISOString()) } : null} />
        </div>
        <div className="card p-4">
          <h2 className="font-semibold mb-2">Sources</h2>
          <ul className="grid gap-2">
            {job.sources.map((s) => (
              <li key={s.id} className="text-[13px]">
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-accent break-all">{s.source.name}</a>
                {s.isPreferred && <Badge color="green">Preferred application source</Badge>}
                {s.isCompanyCareerPage && !s.isPreferred && <Badge>Career page</Badge>}
                {s.removedAt && <Badge color="red">Removed {timeAgo(s.removedAt, now)}</Badge>}
                <div className="text-muted">seen {timeAgo(s.firstSeenAt, now)}, last verified {timeAgo(s.lastSeenAt, now)}</div>
              </li>
            ))}
          </ul>
          {job.dedupRecords.length > 0 && <p className="text-muted text-[12px] mt-2">Merged duplicates: {job.dedupRecords.map((d) => `${d.mergedSourceKey} by ${d.method.toLowerCase().replace(/_/g, " ")}${d.similarity ? ` (${(d.similarity * 100).toFixed(0)}%)` : ""}`).join("; ")}</p>}
        </div>
        <div className="card p-4">
          <h2 className="font-semibold mb-2">Company</h2>
          <dl className="text-[13px]">
            <Row k="Employees" v={`${sizeLabel(job.company.employeeMin, job.company.employeeMax)} (confidence ${(job.company.employeeConfidence * 100).toFixed(0)}%)`} />
            <Row k="Industry" v={job.company.industry} />
            <Row k="Headquarters" v={job.company.headquarters} />
          </dl>
        </div>
        <details className="card p-4">
          <summary className="font-semibold cursor-pointer">Data provenance ({prov.length} fields)</summary>
          <table className="tbl mt-2 text-[12px]"><thead><tr><th>Field</th><th>Value</th><th>Source</th></tr></thead><tbody>
            {prov.map((p) => <tr key={p.id}><td>{p.field}</td><td className="break-all">{p.value.slice(0, 60)}</td><td>{p.sourceKey}</td></tr>)}
          </tbody></table>
        </details>
      </aside>
    </div>
  );
}
