import { SENIOR_LEVELS } from "./jobs-query";
import type { Alert, Company, Job, MatchScore, Prisma } from "@prisma/client";
import nodemailer from "nodemailer";
import { prisma } from "./db";
import { captureError, logger } from "./logger";

export interface AlertCriteria {
  postedWithinMin?: number;
  sponsorshipOnly?: boolean;
  minEmployees?: number;
  multiOpenings?: boolean;
  keyword?: string;
  location?: string;
  minScore?: number;
}

type JobWith = Job & { company: Company; matchScores: MatchScore[] };

export function jobMatchesAlert(job: JobWith, c: AlertCriteria, relevantOpeningsAtCompany: number, now = new Date()): boolean {
  if (!job.isRelevant || job.isExpired) return false;
  if (c.postedWithinMin && (!job.postedAt || now.getTime() - job.postedAt.getTime() > c.postedWithinMin * 60000)) return false;
  if (c.sponsorshipOnly && job.sponsorshipStatus !== "AVAILABLE") return false;
  if (c.minEmployees && (job.company.employeeMin ?? 0) < c.minEmployees) return false;
  if (c.multiOpenings && relevantOpeningsAtCompany < 3) return false;
  if (c.keyword && !`${job.title} ${job.description}`.toLowerCase().includes(c.keyword.toLowerCase())) return false;
  if (c.location && !job.location.toLowerCase().includes(c.location.toLowerCase()) && !(c.location.toLowerCase() === "remote" && job.workplaceType === "REMOTE")) return false;
  if (c.minScore && (job.matchScores[0]?.score ?? 0) < c.minScore) return false;
  return true;
}

/** Same rule as the job feed's experience filter: no senior/manager titles, and no more than maxYears required. */
export function fitsExperience(job: { experienceLevel: string | null; minYears: number | null }, maxYears: number | null): boolean {
  if (maxYears == null) return true;
  if (job.experienceLevel && SENIOR_LEVELS.includes(job.experienceLevel)) return false;
  return job.minYears == null || job.minYears <= maxYears;
}

function appUrl(path: string) {
  return `${process.env.APP_URL || "http://localhost:3000"}${path}`;
}

function formatJob(j: JobWith) {
  const sp = j.sponsorshipStatus === "AVAILABLE" ? "🟢 sponsorship available" : j.sponsorshipStatus === "UNAVAILABLE" ? "🔴 no sponsorship" : "🟡 sponsorship unknown";
  return `${j.title} at ${j.company.name} (${j.location}), match ${j.matchScores[0]?.score ?? "?"}, ${sp}: ${appUrl(`/jobs/${j.id}`)}`;
}

async function deliver(alert: Alert, jobs: JobWith[]) {
  const text = `Analyst Radar alert "${alert.name}": ${jobs.length} new job${jobs.length > 1 ? "s" : ""}\n` + jobs.map((j) => `• ${formatJob(j)}`).join("\n");
  switch (alert.channel) {
    case "SLACK":
    case "DISCORD": {
      if (!alert.target) throw new Error("Webhook URL missing");
      const body = alert.channel === "SLACK" ? { text } : { content: text.slice(0, 1990) };
      const res = await fetch(alert.target, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error(`Webhook returned ${res.status}`);
      return "SENT";
    }
    case "EMAIL": {
      if (!process.env.SMTP_HOST) throw new Error("SMTP_HOST not configured");
      if (!alert.target) throw new Error("Email address missing");
      const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: process.env.SMTP_SECURE === "true", auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined });
      await t.sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to: alert.target, subject: `[Analyst Radar] ${alert.name}: ${jobs.length} new`, text });
      return "SENT";
    }
    case "BROWSER":
      return "QUEUED_BROWSER";
  }
}

export async function evaluateAlerts(now = new Date()): Promise<number> {
  const alerts = await prisma.alert.findMany({ where: { enabled: true } });
  let sent = 0;
  for (const alert of alerts) {
    const since = alert.lastTriggeredAt ?? new Date(Math.max(alert.createdAt.getTime() - 3600_000, now.getTime() - 24 * 3600_000));
    const jobs = await prisma.job.findMany({
      where: { isRelevant: true, isExpired: false, firstSeenAt: { gt: since }, deliveries: undefined } as Prisma.JobWhereInput,
      include: { company: true, matchScores: { where: { userId: alert.userId } } },
      orderBy: { postedAt: "desc" },
      take: 200,
    });
    const delivered = new Set((await prisma.alertDelivery.findMany({ where: { alertId: alert.id, jobId: { in: jobs.map((j) => j.id) } }, select: { jobId: true } })).map((d) => d.jobId));
    const weekAgo = new Date(now.getTime() - 7 * 864e5);
    const openings = new Map<string, number>();
    for (const cId of new Set(jobs.map((j) => j.companyId))) {
      openings.set(cId, await prisma.job.count({ where: { companyId: cId, isRelevant: true, isExpired: false, postedAt: { gte: weekAgo } } }));
    }
    const pref = await prisma.userPreference.findUnique({ where: { userId: alert.userId }, select: { maxYearsRequired: true } });
    const matches = jobs.filter((j) => !delivered.has(j.id) && fitsExperience(j, pref?.maxYearsRequired ?? null) && jobMatchesAlert(j, alert.criteria as AlertCriteria, openings.get(j.companyId) ?? 0, now));
    if (!matches.length) continue;
    let status = "SENT", error: string | null = null;
    try {
      status = (await deliver(alert, matches.slice(0, 20))) ?? "SENT";
      sent += matches.length;
    } catch (e) {
      status = "FAILED"; error = e instanceof Error ? e.message : String(e);
      captureError(e, { alertId: alert.id, channel: alert.channel });
    }
    await prisma.alertDelivery.createMany({ data: matches.map((j) => ({ alertId: alert.id, jobId: j.id, status, error })), skipDuplicates: true });
    await prisma.alert.update({ where: { id: alert.id }, data: { lastTriggeredAt: now } });
    logger.info({ alert: alert.name, count: matches.length, status }, "alert evaluated");
  }
  return sent;
}

export async function sendTestAlert(alert: Alert) {
  const job = await prisma.job.findFirst({ where: { isRelevant: true, isExpired: false }, orderBy: { postedAt: "desc" }, include: { company: true, matchScores: { where: { userId: alert.userId } } } });
  if (!job) throw new Error("No jobs yet to send as a test");
  const status = await deliver({ ...alert, name: `${alert.name} (test)` }, [job]);
  if (status === "QUEUED_BROWSER") await prisma.alertDelivery.upsert({ where: { alertId_jobId: { alertId: alert.id, jobId: job.id } }, create: { alertId: alert.id, jobId: job.id, status }, update: { status } });
}
