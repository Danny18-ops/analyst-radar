"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface Cat { id: string; name: string; priority: number; enabled: boolean; titlePatterns: string[]; keywords: string[] }
const list = (s: string) => s.split(/[,\n]+/).map((x) => x.trim()).filter(Boolean);

export function CategoriesEditor({ categories, canEdit }: { categories: Cat[]; canEdit: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  async function save(c: Cat, form: HTMLFormElement) {
    const fd = new FormData(form);
    const body = { name: fd.get("name"), priority: Number(fd.get("priority")), enabled: fd.get("enabled") === "on", titlePatterns: list(String(fd.get("titlePatterns"))), keywords: list(String(fd.get("keywords"))) };
    const res = await fetch(c.id ? `/api/settings/categories/${c.id}` : "/api/settings/categories", { method: c.id ? "PUT" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    setMsg(res.ok ? "Saved. Click “Re-classify jobs” to apply to existing jobs." : "Failed");
    router.refresh();
  }
  async function del(c: Cat) { await fetch(`/api/settings/categories/${c.id}`, { method: "DELETE" }); router.refresh(); }
  async function reclassify() { setMsg("Re-classifying…"); const r = await fetch("/api/settings/reclassify", { method: "POST" }); const j = await r.json(); setMsg(r.ok ? `Re-classified ${j.count} jobs` : "Failed"); router.refresh(); }
  const rows = [...categories, ...(canEdit ? [{ id: "", name: "", priority: 50, enabled: true, titlePatterns: [], keywords: [] }] : [])];
  return (
    <div className="grid gap-2 text-[13px]">
      {rows.map((c) => (
        <form key={c.id || "new"} onSubmit={(e) => { e.preventDefault(); save(c, e.currentTarget); }} className={`grid md:grid-cols-[180px_70px_1fr_1fr_auto] gap-2 items-start ${c.id ? "" : "border-t border-line pt-3"}`}>
          <input name="name" defaultValue={c.name} placeholder="New category" required disabled={!canEdit} className="input" />
          <input name="priority" type="number" min={0} max={100} defaultValue={c.priority} disabled={!canEdit} className="input" title="Priority 0-100" />
          <textarea name="titlePatterns" rows={1} defaultValue={c.titlePatterns.join(", ")} placeholder="Title patterns" disabled={!canEdit} className="input" />
          <textarea name="keywords" rows={1} defaultValue={c.keywords.join(", ")} placeholder="Keywords" disabled={!canEdit} className="input" />
          {canEdit && <div className="flex gap-1 items-center whitespace-nowrap"><label className="flex items-center gap-1"><input type="checkbox" name="enabled" defaultChecked={c.enabled} />on</label><button className="btn !py-0.5">{c.id ? "Save" : "Add"}</button>{c.id && <button type="button" className="btn !py-0.5" onClick={() => del(c)}>✕</button>}</div>}
        </form>
      ))}
      {canEdit && <div className="flex gap-2 items-center"><button className="btn" onClick={reclassify}>Re-classify jobs</button>{msg && <span className="text-muted">{msg}</span>}</div>}
    </div>
  );
}
