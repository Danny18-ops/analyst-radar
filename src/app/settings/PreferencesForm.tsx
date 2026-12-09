"use client";
import { useState } from "react";

interface Pref {
  degree: string; fieldOfStudy: string; yearsExperience: number; needsSponsorship: boolean; includeStaffing: boolean; minEmployees: number; maxYearsRequired: number | null;
  preferredLocations: string[]; remoteOk: boolean; minSalary: number | null; skills: string[]; resumeKeywords: string[]; excludedTitleTerms: string[]; includedNicheTerms: string[];
}
const list = (s: FormDataEntryValue | null) => String(s ?? "").split(/[,\n]+/).map((x) => x.trim()).filter(Boolean);

export function PreferencesForm({ pref }: { pref: Pref }) {
  const [msg, setMsg] = useState<string | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg("Saving and re-scoring…");
    const fd = new FormData(e.currentTarget);
    const body = {
      degree: fd.get("degree"), fieldOfStudy: fd.get("fieldOfStudy"), yearsExperience: Number(fd.get("yearsExperience")),
      needsSponsorship: fd.get("needsSponsorship") === "on", includeStaffing: fd.get("includeStaffing") === "on", remoteOk: fd.get("remoteOk") === "on",
      minEmployees: Number(fd.get("minEmployees")), maxYearsRequired: fd.get("maxYearsRequired") === "any" ? null : Number(fd.get("maxYearsRequired")), minSalary: fd.get("minSalary") ? Number(fd.get("minSalary")) : null,
      preferredLocations: list(fd.get("preferredLocations")), skills: list(fd.get("skills")), resumeKeywords: list(fd.get("resumeKeywords")),
      excludedTitleTerms: list(fd.get("excludedTitleTerms")), includedNicheTerms: list(fd.get("includedNicheTerms")),
    };
    const res = await fetch("/api/settings/preferences", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    setMsg(res.ok ? "Saved. Scores updated." : "Could not save");
  }
  async function enableNotifications() {
    if (!("Notification" in window)) return setMsg("This browser doesn't support notifications");
    const p = await Notification.requestPermission();
    setMsg(p === "granted" ? "Browser notifications enabled. Add an alert with the Browser channel." : "Notifications were not allowed");
  }
  return (
    <form onSubmit={submit} className="grid md:grid-cols-2 gap-3 text-[14px]">
      <div><label className="lbl">Highest degree</label><select name="degree" defaultValue={pref.degree} className="input"><option value="BACHELORS">Bachelor's</option><option value="MASTERS">Master's</option><option value="PHD">PhD</option></select></div>
      <div><label className="lbl">Field of study</label><input name="fieldOfStudy" defaultValue={pref.fieldOfStudy} className="input" /></div>
      <div><label className="lbl">Years of relevant experience</label><input name="yearsExperience" type="number" step="0.5" min={0} defaultValue={pref.yearsExperience} className="input" /></div>
      <div><label className="lbl">Experience level to show</label><select name="maxYearsRequired" defaultValue={pref.maxYearsRequired == null ? "any" : String(pref.maxYearsRequired)} className="input"><option value="1">0–1 years (entry level)</option><option value="2">Up to 2 years</option><option value="3">Up to 3 years</option><option value="5">Up to 5 years</option><option value="any">Show all, including senior and manager</option></select></div>
      <div><label className="lbl">Default minimum company size</label><select name="minEmployees" defaultValue={pref.minEmployees} className="input"><option value={0}>Any size</option><option value={100}>100+</option><option value={500}>500+</option><option value={1000}>1,000+</option><option value={10000}>10,000+</option></select></div>
      <div><label className="lbl">Minimum salary (annual, optional)</label><input name="minSalary" type="number" step={5000} defaultValue={pref.minSalary ?? ""} className="input" /></div>
      <div><label className="lbl">Preferred locations (comma-separated; cities or state codes)</label><input name="preferredLocations" defaultValue={pref.preferredLocations.join(", ")} placeholder="CA, Seattle, New York" className="input" /></div>
      <div className="md:col-span-2"><label className="lbl">Your skills (used for skill overlap)</label><textarea name="skills" rows={2} defaultValue={pref.skills.join(", ")} className="input" /></div>
      <div className="md:col-span-2"><label className="lbl">Resume keywords</label><textarea name="resumeKeywords" rows={2} defaultValue={pref.resumeKeywords.join(", ")} className="input" /></div>
      <div><label className="lbl">Extra title terms to exclude</label><input name="excludedTitleTerms" defaultValue={pref.excludedTitleTerms.join(", ")} placeholder="e.g. sales analyst" className="input" /></div>
      <div><label className="lbl">Normally-excluded terms to allow</label><input name="includedNicheTerms" defaultValue={pref.includedNicheTerms.join(", ")} placeholder="e.g. clinical, claims" className="input" /></div>
      <label className="flex items-center gap-1.5"><input type="checkbox" name="needsSponsorship" defaultChecked={pref.needsSponsorship} />I need visa sponsorship</label>
      <label className="flex items-center gap-1.5"><input type="checkbox" name="remoteOk" defaultChecked={pref.remoteOk} />Open to remote</label>
      <label className="flex items-center gap-1.5"><input type="checkbox" name="includeStaffing" defaultChecked={pref.includeStaffing} />Show staffing / recruiting firm postings</label>
      <div className="md:col-span-2 flex gap-2 items-center"><button className="btn btn-primary">Save preferences</button><button type="button" className="btn" onClick={enableNotifications}>Enable browser notifications</button>{msg && <span className="text-muted">{msg}</span>}</div>
    </form>
  );
}
