import Link from "next/link";
import { StageSelect } from "@/components/StageSelect";
import { STAGES } from "@/lib/stages";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { fmtDate } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function TrackerPage() {
  const user = await requireUser();
  const apps = await prisma.application.findMany({ where: { userId: user.id }, include: { job: { include: { company: true } } }, orderBy: { updatedAt: "desc" } });
  const now = new Date();
  return (
    <div className="grid gap-4">
      <div><h1 className="text-xl font-bold">Application tracker</h1><p className="text-muted">Change a stage with the dropdown. Open a job to edit resume version, contacts, interviews and notes.</p></div>
      <div className="flex gap-3 overflow-x-auto pb-3">
        {STAGES.map(([k, label]) => {
          const col = apps.filter((a) => a.stage === k);
          return (
            <div key={k} className="min-w-64 w-64 shrink-0">
              <div className="font-semibold mb-2 flex justify-between"><span>{label}</span><span className="text-muted">{col.length}</span></div>
              <div className="grid gap-2">
                {col.map((a) => (
                  <div key={a.id} className="card p-2.5 text-[13px]">
                    <Link href={`/jobs/${a.jobId}`} className="font-medium hover:text-accent">{a.job.title}</Link>
                    <div className="text-muted">{a.job.company.name}</div>
                    {a.appliedAt && <div className="text-muted text-[12px]">Applied {fmtDate(a.appliedAt).split(",").slice(0, 2).join(",")}</div>}
                    {a.followUpAt && <div className={`text-[12px] ${a.followUpAt < now ? "text-rose-600" : "text-muted"}`}>Follow up {fmtDate(a.followUpAt).split(",").slice(0, 2).join(",")}</div>}
                    {a.interviewDates.length > 0 && <div className="text-[12px]">Interview {fmtDate(a.interviewDates[0])}</div>}
                    {a.resumeVersion && <div className="text-[12px] text-muted">Resume: {a.resumeVersion}</div>}
                    <div className="mt-1.5"><StageSelect jobId={a.jobId} stage={a.stage} /></div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
