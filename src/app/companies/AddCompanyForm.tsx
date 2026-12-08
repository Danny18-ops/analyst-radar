"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function AddCompanyForm() {
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const res = await fetch("/api/companies", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(fd)) });
    const j = await res.json();
    setMsg(res.ok ? `Added ${j.company.name} (${j.sourceKey}: ${j.token}). It will be fetched on the next refresh.` : j.error ?? "Failed");
    if (res.ok) { form.reset(); router.refresh(); }
  }
  return (
    <form onSubmit={submit} className="card p-3 flex flex-wrap gap-2 items-end">
      <div className="flex-1 min-w-64"><label className="lbl">Careers page URL (Greenhouse, Lever, Ashby or SmartRecruiters)</label><input name="careersUrl" required placeholder="https://job-boards.greenhouse.io/acme" className="input" /></div>
      <div className="w-48"><label className="lbl">Company name</label><input name="name" required className="input" /></div>
      <div className="w-36"><label className="lbl">Employees (min)</label><input name="employeeMin" type="number" className="input" /></div>
      <div className="w-40"><label className="lbl">Industry</label><input name="industry" className="input" /></div>
      <button className="btn btn-primary">Add company</button>
      {msg && <p className="w-full text-[13px] text-muted">{msg}</p>}
    </form>
  );
}
