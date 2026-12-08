// Recent hiring activity per company.
import { prisma } from "./db";

export interface HiringActivity {
  windows: { label: string; days: number; relevant: number; total: number }[];
  departments: { name: string; count: number }[];
  locations: { name: string; count: number }[];
  expanding: boolean;
  expandingReason: string;
}

export async function companyHiringActivity(companyId: string, now = new Date()): Promise<HiringActivity> {
  const monthAgo = new Date(now.getTime() - 30 * 864e5);
  const jobs = await prisma.job.findMany({
    where: { companyId, OR: [{ postedAt: { gte: new Date(now.getTime() - 60 * 864e5) } }, { postedAt: null, firstSeenAt: { gte: monthAgo } }] },
    select: { postedAt: true, firstSeenAt: true, isRelevant: true, department: true, location: true, isExpired: true },
  });
  const at = (j: (typeof jobs)[number]) => (j.postedAt ?? j.firstSeenAt).getTime();
  const windows = [
    { label: "24 hours", days: 1 }, { label: "3 days", days: 3 }, { label: "7 days", days: 7 }, { label: "30 days", days: 30 },
  ].map((w) => {
    const inW = jobs.filter((j) => now.getTime() - at(j) <= w.days * 864e5);
    return { ...w, relevant: inW.filter((j) => j.isRelevant).length, total: inW.length };
  });
  const recent = jobs.filter((j) => now.getTime() - at(j) <= 30 * 864e5);
  const tally = (vals: (string | null)[]) => Object.entries(vals.reduce<Record<string, number>>((m, v) => { if (v) m[v] = (m[v] ?? 0) + 1; return m; }, {})).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 8);
  const last30 = recent.length;
  const prev30 = jobs.filter((j) => { const age = now.getTime() - at(j); return age > 30 * 864e5 && age <= 60 * 864e5; }).length;
  // Note: the prior-30-day window only covers what we've observed since tracking began.
  const expanding = last30 >= 5 && last30 > prev30 * 1.5;
  return {
    windows,
    departments: tally(recent.map((j) => j.department)),
    locations: tally(recent.map((j) => j.location)),
    expanding,
    expandingReason: expanding ? `${last30} postings in the last 30 days vs ${prev30} in the prior 30` : `${last30} postings in the last 30 days${prev30 ? ` vs ${prev30} in the prior 30` : ""}`,
  };
}

export function sizeLabel(min?: number | null, max?: number | null): string {
  if (min == null) return "Unknown size";
  if (max == null) return `${min.toLocaleString()}+ employees`;
  return `${min.toLocaleString()}–${max.toLocaleString()} employees`;
}
