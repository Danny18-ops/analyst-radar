"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { STAGES } from "@/lib/stages";


export function StageSelect({ jobId, stage }: { jobId: string; stage?: string | null }) {
  const [value, setValue] = useState(stage ?? "");
  const router = useRouter();
  async function change(v: string) {
    setValue(v);
    await fetch(`/api/applications`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jobId, stage: v }) });
    router.refresh();
  }
  return (
    <select className="input !w-auto" value={value} onChange={(e) => change(e.target.value)} aria-label="Tracker stage">
      <option value="" disabled>Track…</option>
      {STAGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select>
  );
}
