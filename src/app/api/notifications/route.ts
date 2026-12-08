import { route } from "@/lib/api";
import { prisma } from "@/lib/db";

/** Returns queued browser-channel alerts for this user and marks them read. */
export const POST = route(async ({ user }) => {
  const pending = await prisma.alertDelivery.findMany({
    where: { status: "QUEUED_BROWSER", alert: { userId: user.id } },
    include: { alert: true }, orderBy: { createdAt: "asc" }, take: 20,
  });
  if (!pending.length) return { items: [] };
  await prisma.alertDelivery.updateMany({ where: { id: { in: pending.map((p) => p.id) } }, data: { status: "READ" } });
  const jobs = await prisma.job.findMany({ where: { id: { in: pending.map((p) => p.jobId) } }, include: { company: true } });
  const byId = new Map(jobs.map((j) => [j.id, j]));
  return {
    items: pending.filter((p) => byId.has(p.jobId)).map((p) => {
      const j = byId.get(p.jobId)!;
      return { jobId: j.id, title: `${p.alert.name}: ${j.title}`, body: `${j.company.name} · ${j.location}${j.sponsorshipStatus === "AVAILABLE" ? " · sponsorship available" : ""}` };
    }),
  };
});
