"use client";
import { useState } from "react";

export function SaveButton({ jobId, saved: initial, compact = false }: { jobId: string; saved: boolean; compact?: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    const res = await fetch(`/api/saved/${jobId}`, { method: saved ? "DELETE" : "POST" });
    if (res.ok) setSaved(!saved);
    setBusy(false);
  }
  const label = saved ? "Saved" : "Save";
  return (
    <button type="button" className={`btn ${saved ? "chip-on" : ""}`} disabled={busy} onClick={toggle} aria-pressed={saved} aria-label={saved ? "Remove from saved jobs" : "Save job"} title={label}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden><path d="M6 3h12v18l-6-4-6 4z" strokeLinejoin="round" /></svg>
      {!compact && label}
    </button>
  );
}
