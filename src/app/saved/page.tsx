import { JobCard } from "@/components/JobCard";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function SavedPage() {
  const user = await requireUser();
  const saved = await prisma.savedJob.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { jobId: true } });
  const rows = await prisma.matchScore.findMany({
    where: { userId: user.id, jobId: { in: saved.map((s) => s.jobId) } },
    include: { job: { include: { company: true, sources: { include: { source: true } }, savedBy: { where: { userId: user.id } }, applications: { where: { userId: user.id } } } } },
  });
  const order = new Map(saved.map((s, i) => [s.jobId, i]));
  rows.sort((a, b) => order.get(a.jobId)! - order.get(b.jobId)!);
  const now = new Date();
  return (
    <div className="grid gap-2.5">
      <h1 className="text-xl font-bold">Saved jobs <span className="text-muted font-normal">· {rows.length}</span></h1>
      {rows.map((r) => <JobCard key={r.jobId} row={r} now={now} />)}
      {!rows.length && <div className="card p-6 text-muted">Nothing saved yet. Use ☆ Save on any job.</div>}
    </div>
  );
}
