import Link from "next/link";
import type { FeedRow } from "@/lib/jobs-query";
import { sizeLabel } from "@/lib/hiring";
import { annualize } from "@/lib/extract";
import { timeAgo } from "@/lib/time";
import { JobLabels } from "./JobLabels";
import { SaveButton } from "./SaveButton";
import { ScorePill } from "./ScorePill";

export function salaryText(j: { salaryMin: number | null; salaryMax: number | null; salaryInterval: string | null }) {
  if (j.salaryMin == null || j.salaryMax == null) return null;
  if (j.salaryInterval === "HOUR") return `$${j.salaryMin}–$${j.salaryMax}/hr (~$${Math.round(annualize(j.salaryMax, "HOUR")! / 1000)}k/yr)`;
  return `$${Math.round(j.salaryMin / 1000)}k–$${Math.round(j.salaryMax / 1000)}k`;
}

export function JobCard({ row, now }: { row: FeedRow; now: Date }) {
  const j = row.job;
  const preferred = j.sources.find((s) => s.isPreferred) ?? j.sources[0];
  const sal = salaryText(j);
  return (
    <div className="card p-3.5 flex gap-3.5">
      <ScorePill score={row.score} />
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <Link href={`/jobs/${j.id}`} className="font-semibold text-[15px] hover:text-accent">{j.title}</Link>
          <Link href={`/companies/${j.companyId}`} className="text-muted hover:text-accent">{j.company.name}</Link>
        </div>
        <div className="text-muted text-[13px] mt-0.5 flex flex-wrap gap-x-3">
          <span>{j.location}</span>
          {j.workplaceType !== "UNKNOWN" && <span>{j.workplaceType.toLowerCase()}</span>}
          {sal && <span>{sal}</span>}
          <span>{sizeLabel(j.company.employeeMin, j.company.employeeMax)}</span>
          <span title={j.postedAt?.toISOString()}>Posted {timeAgo(j.postedAt, now)}{j.postedAtAccuracy !== "exact" ? ` (${j.postedAtAccuracy})` : ""}</span>
          <span>Verified {timeAgo(j.lastVerifiedAt, now)}</span>
          <span>via {[...new Set(j.sources.map((s) => s.source.name.replace(/ \(.*\)$/, "")))].join(" + ")}</span>
        </div>
        <div className="mt-2"><JobLabels job={j} company={j.company} now={now} /></div>
        <p className="text-[13px] mt-2 line-clamp-2">{row.explanation}</p>
      </div>
      <div className="flex flex-col gap-2 items-end shrink-0">
        <SaveButton jobId={j.id} saved={j.savedBy.length > 0} />
        {preferred && <a className="btn" href={preferred.applyUrl ?? preferred.url} target="_blank" rel="noopener noreferrer">Apply ↗</a>}
        {j.applications[0] && <span className="text-[11px] text-muted">{j.applications[0].stage.replace(/_/g, " ").toLowerCase()}</span>}
      </div>
    </div>
  );
}
