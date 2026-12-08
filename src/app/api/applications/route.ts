import { z } from "zod";
import { body, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/db";

const STAGES = ["DISCOVERED", "SAVED", "APPLIED", "REFERRAL_REQUESTED", "RECRUITER_CONTACTED", "INTERVIEW_SCHEDULED", "REJECTED", "OFFER", "ARCHIVED"] as const;
const optDate = z.string().nullish().transform((s) => (s ? new Date(s) : s === undefined ? undefined : null));
const optStr = z.string().max(20000).nullish();

const schema = z.object({
  jobId: z.string().min(1),
  stage: z.enum(STAGES).optional(),
  appliedAt: optDate, followUpAt: optDate,
  resumeVersion: optStr, coverLetter: optStr, referralContact: optStr, recruiterContact: optStr, notes: optStr, sourceUrl: optStr,
  interviewDates: z.array(z.string()).optional().transform((a) => a?.map((s) => new Date(s)).filter((d) => !isNaN(d.getTime()))),
});

export const GET = route(async ({ user }) => prisma.application.findMany({ where: { userId: user.id }, include: { job: { include: { company: true } } }, orderBy: { updatedAt: "desc" } }));

export const POST = route(async ({ user, req }) => {
  const d = await body(req, schema);
  const { jobId, ...data } = d;
  const existing = await prisma.application.findUnique({ where: { userId_jobId: { userId: user.id, jobId } } });
  if (data.stage === "APPLIED" && !data.appliedAt && !existing?.appliedAt) data.appliedAt = new Date();
  const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
  const app = existing
    ? await prisma.application.update({ where: { id: existing.id }, data: clean })
    : await prisma.application.create({ data: { userId: user.id, jobId, stage: data.stage ?? "DISCOVERED", ...clean } });
  if (data.stage && data.stage !== existing?.stage) {
    await prisma.applicationEvent.create({ data: { applicationId: app.id, fromStage: existing?.stage ?? null, toStage: data.stage } });
    if (data.stage !== "DISCOVERED") await prisma.savedJob.upsert({ where: { userId_jobId: { userId: user.id, jobId } }, create: { userId: user.id, jobId }, update: {} });
  }
  await audit(user.id, existing ? "application.update" : "application.create", "Application", app.id, { stage: app.stage });
  return app;
});
