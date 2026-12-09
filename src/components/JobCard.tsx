import Link from "next/link";
import type { FeedRow } from "@/lib/jobs-query";
import { annualize } from "@/lib/extract";
import { timeAgo } from "@/lib/time";
import { ApplyButton } from "./ApplyButton";
import { CompanyAvatar } from "./CompanyAvatar";
import { JobLabels } from "./JobLabels";
import { JobMenu } from "./JobMenu";
import { SaveButton } from "./SaveButton";
import { ScorePill } from "./ScorePill";

export function salaryText(j: { salaryMin: number | null; salaryMax: number | null; salaryInterval: string | null }) {
  if (j.salaryMin == null || j.salaryMax == null) return null;
  if (j.salaryInterval === "HOUR") return `$${j.salaryMin}–$${j.salaryMax} an hour (~$${Math.round(annualize(j.salaryMax, "HOUR")! / 1000)}k/yr)`;
  return `$${Math.round(j.salaryMin / 1000)}k–$${Math.round(j.salaryMax / 1000)}k a year`;
}

export const WORK_MODE: Record<string, string> = { REMOTE: "Remote", HYBRID: "Hybrid", ONSITE: "On-site" };

export function JobCard({ row, now }: { row: FeedRow; now: Date }) {
  const j = row.job;
  const preferred = j.sources.find((s) => s.isPreferred) ?? j.sources[0];
  const sal = salaryText(j);
  const stage = j.applications[0]?.stage;
  return (
    <article className="card p-4 md:p-5 flex gap-4 transition-colors hover:border-accent/50">
      <CompanyAvatar name={j.company.name} />
      <div className="flex-1 min-w-0">
        <Link href={`/jobs/${j.id}`} className="text-[17px] font-semibold leading-snug hover:text-accent hover:underline">{j.title}</Link>
        <div className="meta mt-0.5">
          <Link href={`/companies/${j.companyId}`} className="font-medium text-ink hover:underline">{j.company.name}</Link>
          <span className="text-muted"> · </span>{j.location}
          {WORK_MODE[j.workplaceType] && !j.location.toLowerCase().includes(WORK_MODE[j.workplaceType].toLowerCase()) && <><span className="text-muted"> · </span>{WORK_MODE[j.workplaceType]}</>}
        </div>
        {sal && <div className="meta mt-1 font-semibold !text-ink">{sal}</div>}
        <div className="mt-2.5"><JobLabels job={j} company={j.company} now={now} /></div>
        <div className="small mt-2.5" title={j.postedAt?.toISOString()}>
          Posted {timeAgo(j.postedAt, now)}
          {j.minYears != null && <> · {j.minYears}{j.maxYears ? `–${j.maxYears}` : "+"} yrs experience</>}
          {stage && <span className="text-accent font-medium"> · {stage.replace(/_/g, " ").toLowerCase()}</span>}
        </div>
      </div>
      <div className="flex flex-col items-end justify-between gap-3 shrink-0">
        <ScorePill score={row.score} />
        <div className="flex gap-2">
          <JobMenu jobId={j.id} title={j.title} company={j.company.name} />
          <SaveButton jobId={j.id} saved={j.savedBy.length > 0} compact />
          {preferred && <ApplyButton jobId={j.id} title={j.title} company={j.company.name} url={preferred.applyUrl ?? preferred.url} stage={stage} />}
        </div>
      </div>
    </article>
  );
}
