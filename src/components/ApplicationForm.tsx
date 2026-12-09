"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { STAGES } from "@/lib/stages";

export interface AppData {
  id?: string; stage?: string; appliedAt?: string | null; resumeVersion?: string | null; coverLetter?: string | null;
  referralContact?: string | null; recruiterContact?: string | null; interviewDates?: string[]; followUpAt?: string | null; notes?: string | null; sourceUrl?: string | null;
}

// Inputs use the browser's local time; the API stores UTC ISO strings.
const pad = (n: number) => String(n).padStart(2, "0");
const localDate = (x: Date) => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
const d = (s?: string | null) => (s ? localDate(new Date(s)) : "");
const dt = (s?: string | null) => (s ? `${localDate(new Date(s))}T${pad(new Date(s).getHours())}:${pad(new Date(s).getMinutes())}` : "");
const dateToIso = (s: string | null) => (s ? new Date(`${s}T12:00`).toISOString() : null);
const dtToIso = (s: string) => { const x = new Date(s); return isNaN(x.getTime()) ? null : x.toISOString(); };

export function ApplicationForm({ jobId, app, defaultSourceUrl }: { jobId: string; app?: AppData | null; defaultSourceUrl?: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => (fd.get(k) as string) || null;
    const payload = {
      jobId, stage: get("stage") ?? "DISCOVERED",
      appliedAt: dateToIso(get("appliedAt")), resumeVersion: get("resumeVersion"), coverLetter: get("coverLetter"),
      referralContact: get("referralContact"), recruiterContact: get("recruiterContact"),
      interviewDates: ((fd.get("interviewDates") as string) || "").split(/[\n,]+/).map((s) => dtToIso(s.trim())).filter(Boolean),
      followUpAt: dateToIso(get("followUpAt")), notes: get("notes"), sourceUrl: get("sourceUrl"),
    };
    const res = await fetch("/api/applications", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    setStatus(res.ok ? "Saved" : "Could not save");
    router.refresh();
  }
  return (
    <form onSubmit={save} className="grid gap-3">
      <div className="grid grid-cols-2 gap-2">
        <div><label className="lbl" htmlFor="stage">Status</label><select id="stage" name="stage" defaultValue={app?.stage ?? "SAVED"} className="input">{STAGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div><label className="lbl" htmlFor="appliedAt">Applied on</label><input id="appliedAt" type="date" name="appliedAt" defaultValue={d(app?.appliedAt)} className="input" /></div>
      </div>
      <div><label className="lbl" htmlFor="notes">Notes</label><textarea id="notes" name="notes" rows={2} defaultValue={app?.notes ?? ""} placeholder="Anything to remember" className="input" /></div>
      <details>
        <summary className="text-accent text-[14px] font-medium">More details</summary>
        <div className="grid gap-2 mt-2">
          <div className="grid grid-cols-2 gap-2">
            <div><label className="lbl">Follow-up reminder</label><input type="date" name="followUpAt" defaultValue={d(app?.followUpAt)} className="input" /></div>
            <div><label className="lbl">Resume version</label><input name="resumeVersion" defaultValue={app?.resumeVersion ?? ""} placeholder="e.g. DA-v3" className="input" /></div>
            <div><label className="lbl">Referral contact</label><input name="referralContact" defaultValue={app?.referralContact ?? ""} className="input" /></div>
            <div><label className="lbl">Recruiter contact</label><input name="recruiterContact" defaultValue={app?.recruiterContact ?? ""} className="input" /></div>
          </div>
          <div><label className="lbl">Interview dates (one per line, YYYY-MM-DDTHH:MM)</label><textarea name="interviewDates" rows={2} defaultValue={(app?.interviewDates ?? []).map(dt).join("\n")} className="input" /></div>
          <div><label className="lbl">Cover letter</label><textarea name="coverLetter" rows={3} defaultValue={app?.coverLetter ?? ""} className="input" /></div>
          <div><label className="lbl">Source URL</label><input name="sourceUrl" defaultValue={app?.sourceUrl ?? defaultSourceUrl ?? ""} className="input" /></div>
        </div>
      </details>
      <div className="flex items-center gap-3"><button className="btn btn-primary">Save</button>{status && <span className="small" role="status">{status}</span>}</div>
    </form>
  );
}
