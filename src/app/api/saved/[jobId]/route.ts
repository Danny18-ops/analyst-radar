import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/db";

export const POST = route<{ jobId: string }>(async ({ user, params }) => {
  await prisma.savedJob.upsert({ where: { userId_jobId: { userId: user.id, jobId: params.jobId } }, create: { userId: user.id, jobId: params.jobId }, update: {} });
  const job = await prisma.job.findUniqueOrThrow({ where: { id: params.jobId }, include: { sources: { where: { isPreferred: true } } } });
  const existing = await prisma.application.findUnique({ where: { userId_jobId: { userId: user.id, jobId: params.jobId } } });
  if (!existing) {
    const app = await prisma.application.create({ data: { userId: user.id, jobId: params.jobId, stage: "SAVED", sourceUrl: job.sources[0]?.applyUrl ?? job.sources[0]?.url } });
    await prisma.applicationEvent.create({ data: { applicationId: app.id, toStage: "SAVED" } });
  }
  await audit(user.id, "job.save", "Job", params.jobId);
  return { saved: true };
});

export const DELETE = route<{ jobId: string }>(async ({ user, params }) => {
  await prisma.savedJob.deleteMany({ where: { userId: user.id, jobId: params.jobId } });
  await audit(user.id, "job.unsave", "Job", params.jobId);
  return { saved: false };
});
