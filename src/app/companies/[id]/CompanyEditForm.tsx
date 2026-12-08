"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface C { id: string; sponsorshipNote: string | null; linkedinUrl: string | null; headquarters: string | null; industry: string | null; isStaffing: boolean; ownership: string; stage: string }

export function CompanyEditForm({ company }: { company: C }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const res = await fetch(`/api/companies/${company.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...fd, isStaffing: fd.isStaffing === "on" }) });
    setMsg(res.ok ? "Saved" : "Failed");
    router.refresh();
  }
  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-accent text-[13px]">Edit company / add size evidence</summary>
      <form onSubmit={submit} className="grid grid-cols-2 gap-2 mt-2 text-[14px]">
        <div><label className="lbl">Employees min</label><input name="employeeMin" type="number" className="input" /></div>
        <div><label className="lbl">Employees max</label><input name="employeeMax" type="number" className="input" /></div>
        <div className="col-span-2"><label className="lbl">Evidence source URL (10-K, annual report, careers page)</label><input name="evidenceUrl" className="input" /></div>
        <div><label className="lbl">Evidence type</label><select name="evidenceType" className="input"><option>SEC_FILING</option><option>ANNUAL_REPORT</option><option>CAREER_PAGE</option><option>COMPANY_DB</option><option>USER</option></select></div>
        <div><label className="lbl">Ownership</label><select name="ownership" defaultValue={company.ownership} className="input"><option>PUBLIC</option><option>PRIVATE</option><option>GOVERNMENT</option><option>NONPROFIT</option><option>UNKNOWN</option></select></div>
        <div><label className="lbl">Stage</label><select name="stage" defaultValue={company.stage} className="input"><option>ESTABLISHED</option><option>GROWTH</option><option>EARLY</option><option>UNKNOWN</option></select></div>
        <div><label className="lbl">Industry</label><input name="industry" defaultValue={company.industry ?? ""} className="input" /></div>
        <div><label className="lbl">Headquarters</label><input name="headquarters" defaultValue={company.headquarters ?? ""} className="input" /></div>
        <div><label className="lbl">LinkedIn URL</label><input name="linkedinUrl" defaultValue={company.linkedinUrl ?? ""} className="input" /></div>
        <div className="col-span-2"><label className="lbl">Sponsorship note (e.g. from the company immigration page)</label><input name="sponsorshipNote" defaultValue={company.sponsorshipNote ?? ""} className="input" /></div>
        <label className="flex items-center gap-1.5 col-span-2"><input type="checkbox" name="isStaffing" defaultChecked={company.isStaffing} />Staffing / recruiting firm</label>
        <div className="col-span-2 flex gap-2 items-center"><button className="btn btn-primary">Save</button>{msg && <span className="text-muted">{msg}</span>}</div>
      </form>
    </details>
  );
}
