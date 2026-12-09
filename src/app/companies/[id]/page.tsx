import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/Badge";
import { ApplyButton } from "@/components/ApplyButton";
import { SponsorshipBadge } from "@/components/JobLabels";
import { JobMenu } from "@/components/JobMenu";
import { APPLIED_STAGES } from "@/lib/stages";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { companyHiringActivity, sizeLabel } from "@/lib/hiring";
import { fmtDate, timeAgo } from "@/lib/time";
import { CompanyEditForm } from "./CompanyEditForm";

export const dynamic = "force-dynamic";

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const c = await prisma.company.findUnique({ where: { id }, include: { sizeEvidence: { orderBy: { observedAt: "desc" } }, targets: { include: { source: true } } } });
  if (!c) notFound();
  const now = new Date();
  const [activity, jobs] = await Promise.all([
    companyHiringActivity(id, now),
    prisma.job.findMany({ where: { companyId: id, isExpired: false, applications: { none: { userId: user.id, stage: { in: [...APPLIED_STAGES] } } } }, orderBy: [{ isRelevant: "desc" }, { postedAt: { sort: "desc", nulls: "last" } }], take: 60, include: { matchScores: { where: { userId: user.id } }, sources: { orderBy: { isPreferred: "desc" }, take: 1 } } }),
  ]);
  const large = (c.employeeMin ?? 0) >= 500;
  const careers = c.careersUrl ?? c.website;
  return (
    <div className="grid gap-4">
      <div className="card p-4">
        <div className="flex flex-wrap justify-between gap-3">
          <div>
            <h1 className="h1">{c.name}</h1>
            <div className="flex flex-wrap gap-1.5 mt-1">
              <Badge>{sizeLabel(c.employeeMin, c.employeeMax)}</Badge>
              <Badge>{c.ownership.toLowerCase()}</Badge>
              <Badge color={c.stage === "ESTABLISHED" ? "green" : c.stage === "EARLY" ? "yellow" : "gray"}>{c.stage === "UNKNOWN" ? "stage unknown" : c.stage.toLowerCase()}</Badge>
              {c.isStaffing ? <Badge color="red">Staffing / recruiting firm</Badge> : <Badge color="green">Direct employer</Badge>}
              {activity.expanding && <Badge color="blue">Expanding hiring</Badge>}
            </div>
          </div>
          <div className="flex gap-2 items-start">
            {careers && <a href={careers} target="_blank" rel="noopener noreferrer" className="btn">Active jobs page ↗</a>}
            {c.website && <a href={c.website} target="_blank" rel="noopener noreferrer" className="btn">Website ↗</a>}
            {c.linkedinUrl && <a href={c.linkedinUrl} target="_blank" rel="noopener noreferrer" className="btn">LinkedIn ↗</a>}
          </div>
        </div>
        <dl className="grid md:grid-cols-3 gap-x-6 gap-y-1 mt-3 text-[13px]">
          <div><dt className="text-muted">Headquarters</dt><dd>{c.headquarters ?? "Unknown"}</dd></div>
          <div><dt className="text-muted">Industry</dt><dd>{c.industry ?? "Unknown"}</dd></div>
          <div><dt className="text-muted">Employee count confidence</dt><dd>{(c.employeeConfidence * 100).toFixed(0)}%</dd></div>
          {c.isStaffing && <div className="md:col-span-3"><dt className="text-muted">Staffing detection</dt><dd>{c.staffingReason}</dd></div>}
          {c.sponsorshipNote && <div className="md:col-span-3"><dt className="text-muted">Sponsorship note</dt><dd>{c.sponsorshipNote}</dd></div>}
        </dl>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-4">
          <h2 className="h2 mb-2">Recent hiring activity {!large && <span className="text-muted font-normal text-[13px]">(shown for all sizes; spec highlights 500+)</span>}</h2>
          <table className="tbl"><thead><tr><th>Window</th><th>Analyst roles</th><th>All tracked roles</th></tr></thead><tbody>
            {activity.windows.map((w) => <tr key={w.label}><td>Past {w.label}</td><td>{w.relevant}</td><td>{w.total}</td></tr>)}
          </tbody></table>
          <p className="text-[13px] mt-2">{activity.expanding ? "Appears to be expanding hiring: " : "Hiring trend: "}{activity.expandingReason}.</p>
          <p className="text-muted text-[13px]">“All tracked roles” counts analyst-like titles fetched from this company's board, not every opening the company has.</p>
          <div className="grid grid-cols-2 gap-3 mt-3 text-[13px]">
            <div><h3 className="font-medium">Departments</h3><ul>{activity.departments.map((d) => <li key={d.name}>{d.name} ({d.count})</li>)}{!activity.departments.length && <li className="text-muted">—</li>}</ul></div>
            <div><h3 className="font-medium">Locations</h3><ul>{activity.locations.map((d) => <li key={d.name}>{d.name} ({d.count})</li>)}{!activity.locations.length && <li className="text-muted">—</li>}</ul></div>
          </div>
        </div>
        <div className="card p-4">
          <h2 className="h2 mb-2">Company-size evidence</h2>
          <ul className="grid gap-2 text-[14px]">
            {c.sizeEvidence.map((e) => (
              <li key={e.id}><div>{e.rawValue}</div><div className="text-muted text-[13px]">{e.sourceType.replace(/_/g, " ").toLowerCase()} · confidence {(e.confidence * 100).toFixed(0)}% · {fmtDate(e.observedAt)}{e.sourceUrl && <> · <a className="underline" href={e.sourceUrl} target="_blank" rel="noopener noreferrer">source</a></>}</div></li>
            ))}
            {!c.sizeEvidence.length && <li className="text-muted">No size evidence yet. Add a figure from the company's annual report, 10-K or careers page.</li>}
          </ul>
          {user.role === "ADMIN" && <CompanyEditForm company={{ id: c.id, sponsorshipNote: c.sponsorshipNote, linkedinUrl: c.linkedinUrl, headquarters: c.headquarters, industry: c.industry, isStaffing: c.isStaffing, ownership: c.ownership, stage: c.stage }} />}
          <div className="text-[13px] text-muted mt-3">Tracked boards: {c.targets.map((t) => `${t.source.name} (${t.boardToken})${t.lastError ? ` – error: ${t.lastError}` : ""}`).join("; ") || "none (discovered via an aggregator)"}</div>
        </div>
      </div>

      <div className="card p-4">
        <h2 className="h2 mb-2">Open roles we track ({jobs.length})</h2>
        <p className="small mb-2">Jobs you’ve applied to are hidden here. Find them in My jobs → Applied.</p>
        <table className="tbl"><thead><tr><th>Title</th><th>Location</th><th>Posted</th><th>Sponsorship</th><th>Match</th><th></th></tr></thead><tbody>
          {jobs.map((j) => (
            <tr key={j.id} className={j.isRelevant ? "" : "opacity-55"}>
              <td><Link className="hover:text-accent" href={`/jobs/${j.id}`}>{j.title}</Link>{!j.isRelevant && <span className="text-muted text-[13px]"> · {j.excludedReason ?? "not relevant"}</span>}</td>
              <td className="text-muted">{j.location}</td><td className="text-muted">{timeAgo(j.postedAt, now)}</td>
              <td><SponsorshipBadge status={j.sponsorshipStatus} /></td><td>{j.matchScores[0]?.score ?? "—"}</td>
              <td><div className="flex gap-2 justify-end">{j.sources[0] && <ApplyButton jobId={j.id} title={j.title} company={c.name} url={j.sources[0].applyUrl ?? j.sources[0].url} className="btn btn-primary !py-1.5" />}<JobMenu jobId={j.id} title={j.title} company={c.name} /></div></td>
            </tr>
          ))}
        </tbody></table>
      </div>
    </div>
  );
}
