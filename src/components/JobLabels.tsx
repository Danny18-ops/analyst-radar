import type { Company, Job } from "@prisma/client";
import { SPONSORSHIP_LABEL } from "@/lib/classify/sponsorship";
import { Badge } from "./Badge";

export function SponsorshipBadge({ status, confidence }: { status: Job["sponsorshipStatus"]; confidence?: number }) {
  const s = SPONSORSHIP_LABEL[status];
  const icon = s.color === "green" ? "●" : s.color === "red" ? "●" : "●";
  return <Badge color={s.color} title={confidence != null ? `Confidence ${(confidence * 100).toFixed(0)}%` : undefined}>{icon} {s.label}</Badge>;
}

export function JobLabels({ job, company, now = new Date() }: { job: Job; company: Company; now?: Date }) {
  const ageMin = job.postedAt ? (now.getTime() - job.postedAt.getTime()) / 60000 : null;
  const exact = job.postedAtAccuracy === "exact";
  const newSeen = (now.getTime() - job.firstSeenAt.getTime()) / 3600e3 < 24;
  return (
    <div className="flex flex-wrap gap-1.5">
      {ageMin != null && ageMin <= 15 && exact && <Badge color="purple">⚡ Posted within 15 min</Badge>}
      {((ageMin != null && ageMin <= 24 * 60 && !(ageMin <= 15 && exact)) || (ageMin == null && newSeen)) && <Badge color="blue">New</Badge>}
      <SponsorshipBadge status={job.sponsorshipStatus} confidence={job.sponsorshipConfidence} />
      {(company.employeeMin ?? 0) >= 10000 ? <Badge color="gray">10,000+ employees</Badge> : (company.employeeMin ?? 0) >= 500 ? <Badge color="gray">500+ employees</Badge> : null}
      {company.recentAnalystOpenings >= 3 && <Badge color="blue">{company.recentAnalystOpenings} recent analyst openings</Badge>}
      {job.isDirectEmployer ? <Badge color="green">Direct employer</Badge> : <Badge color="red">Staffing company excluded</Badge>}
      {job.isExpired && <Badge color="red">Expired</Badge>}
    </div>
  );
}
