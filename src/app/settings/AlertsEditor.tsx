"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface A { id: string; name: string; channel: string; target: string | null; criteria: Record<string, unknown>; enabled: boolean }

function describe(c: Record<string, unknown>) {
  const p: string[] = [];
  if (c.postedWithinMin) p.push(`posted ≤ ${c.postedWithinMin} min`);
  if (c.sponsorshipOnly) p.push("sponsorship available");
  if (c.minEmployees) p.push(`${c.minEmployees}+ employees`);
  if (c.multiOpenings) p.push("company has 3+ analyst openings");
  if (c.keyword) p.push(`keyword “${c.keyword}”`);
  if (c.location) p.push(`location “${c.location}”`);
  if (c.minScore) p.push(`match ≥ ${c.minScore}`);
  return p.join(", ") || "any new matching job";
}

export function AlertsEditor({ alerts }: { alerts: A[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const num = (k: string) => (fd.get(k) ? Number(fd.get(k)) : undefined);
    const body = {
      name: fd.get("name"), channel: fd.get("channel"), target: fd.get("target") || null,
      criteria: { postedWithinMin: num("postedWithinMin"), sponsorshipOnly: fd.get("sponsorshipOnly") === "on", minEmployees: num("minEmployees"), multiOpenings: fd.get("multiOpenings") === "on", keyword: fd.get("keyword") || undefined, location: fd.get("location") || undefined, minScore: num("minScore") },
    };
    const res = await fetch("/api/alerts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    setMsg(res.ok ? "Alert added" : (await res.json()).error ?? "Failed");
    if (res.ok) { form.reset(); router.refresh(); }
  }
  async function toggle(a: A) { await fetch(`/api/alerts/${a.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ enabled: !a.enabled }) }); router.refresh(); }
  async function remove(a: A) { await fetch(`/api/alerts/${a.id}`, { method: "DELETE" }); router.refresh(); }
  async function test(a: A) { const r = await fetch(`/api/alerts/${a.id}/test`, { method: "POST" }); setMsg(r.ok ? "Test sent" : (await r.json()).error ?? "Test failed"); }
  return (
    <div className="grid gap-3 text-[14px]">
      <table className="tbl"><thead><tr><th>Name</th><th>Channel</th><th>Criteria</th><th></th></tr></thead><tbody>
        {alerts.map((a) => (
          <tr key={a.id} className={a.enabled ? "" : "opacity-50"}>
            <td>{a.name}</td><td>{a.channel.toLowerCase()}{a.target ? <div className="text-muted text-[13px]">{a.target}</div> : null}</td><td>{describe(a.criteria)}</td>
            <td className="whitespace-nowrap text-right"><button className="btn !py-0.5" onClick={() => test(a)}>Test</button> <button className="btn !py-0.5" onClick={() => toggle(a)}>{a.enabled ? "Pause" : "Resume"}</button> <button className="btn !py-0.5" onClick={() => remove(a)}>Delete</button></td>
          </tr>
        ))}
        {!alerts.length && <tr><td colSpan={4} className="text-muted">No alerts yet.</td></tr>}
      </tbody></table>
      <form onSubmit={add} className="grid md:grid-cols-4 gap-2 items-end border-t border-line pt-3">
        <div><label className="lbl">Name</label><input name="name" required placeholder="Fresh sponsorship roles" className="input" /></div>
        <div><label className="lbl">Channel</label><select name="channel" className="input"><option value="BROWSER">Browser notification</option><option value="EMAIL">Email</option><option value="SLACK">Slack webhook</option><option value="DISCORD">Discord webhook</option></select></div>
        <div className="md:col-span-2"><label className="lbl">Email address or webhook URL (not needed for browser)</label><input name="target" className="input" /></div>
        <div><label className="lbl">Posted within (minutes)</label><input name="postedWithinMin" type="number" placeholder="15" className="input" /></div>
        <div><label className="lbl">Min employees</label><input name="minEmployees" type="number" placeholder="500" className="input" /></div>
        <div><label className="lbl">Keyword</label><input name="keyword" placeholder="Power BI" className="input" /></div>
        <div><label className="lbl">Location</label><input name="location" placeholder="Remote, TX…" className="input" /></div>
        <div><label className="lbl">Min match score</label><input name="minScore" type="number" placeholder="60" className="input" /></div>
        <label className="flex items-center gap-1.5"><input type="checkbox" name="sponsorshipOnly" />Sponsorship available only</label>
        <label className="flex items-center gap-1.5"><input type="checkbox" name="multiOpenings" />Companies with multiple openings</label>
        <div className="flex gap-2 items-center"><button className="btn btn-primary">Add alert</button></div>
      </form>
      {msg && <p className="text-muted">{msg}</p>}
    </div>
  );
}
