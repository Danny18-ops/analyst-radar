"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SourceControls({ sourceKey, enabled, intervalMin }: { sourceKey: string; enabled: boolean; intervalMin: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  async function patch(data: Record<string, unknown>) {
    setBusy("Saving…");
    await fetch(`/api/sources/${sourceKey}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
    setBusy(null);
    router.refresh();
  }
  async function run() {
    setBusy("Running…");
    const r = await fetch(`/api/sources/${sourceKey}/run`, { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setBusy(j.result === "queued" ? "Queued" : null);
    router.refresh();
  }
  return (
    <div className="flex gap-2 items-center text-[13px]">
      <label className="flex items-center gap-1">Every <input type="number" min={1} defaultValue={intervalMin} className="input !w-16" onBlur={(e) => Number(e.target.value) !== intervalMin && patch({ refreshIntervalSec: Number(e.target.value) * 60 })} /> min</label>
      <button className={`btn ${enabled ? "btn-primary" : ""}`} onClick={() => patch({ enabled: !enabled })}>{enabled ? "Enabled" : "Disabled"}</button>
      <button className="btn" onClick={run} disabled={!!busy}>Refresh now</button>
      {busy && <span className="text-muted">{busy}</span>}
    </div>
  );
}
