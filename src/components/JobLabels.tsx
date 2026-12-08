import type { Company, Job } from "@prisma/client";
import { SPONSORSHIP_LABEL } from "@/lib/classify/sponsorship";
import { Badge } from "./Badge";

export function SponsorshipBadge({ status, confidence }: { status: Job["sponsorshipStatus"]; confidence?: number }) {
  const s = SPONSORSHIP_LABEL[status];
  return <Badge color={s.color} title={confidence != null ? `Confidence ${(confidence * 100).toFixed(0)}%` : undefined}>{s.label}</Badge>;
}

/** A few short labels only: freshness, sponsorship, big company, and warnings. */
export function JobLabels({ job, company, now = new Date() }: { job: Job; company: Company; now?: Date }) {
  const ageMin = job.postedAt ? (now.getTime() - job.postedAt.getTime()) / 60000 : null;
  const fresh15 = ageMin != null && ageMin <= 15 && job.postedAtAccuracy === "exact";
  const isNew = !fresh15 && ((ageMin != null && ageMin <= 24 * 60) || (ageMin == null && (now.getTime() - job.firstSeenAt.getTime()) / 3600e3 < 24));
  const big = (company.employeeMin ?? 0) >= 10000 ? "10k+ employees" : (company.employeeMin ?? 0) >= 500 ? "500+ employees" : null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {fresh15 && <Badge color="purple">⚡ Just posted</Badge>}
      {isNew && <Badge color="blue">New</Badge>}
      <SponsorshipBadge status={job.sponsorshipStatus} confidence={job.sponsorshipConfidence} />
      {big && <Badge color="gray">{big}</Badge>}
      {!job.isDirectEmployer && <Badge color="red">Staffing agency</Badge>}
      {job.isExpired && <Badge color="red">Expired</Badge>}
    </div>
  );
}
