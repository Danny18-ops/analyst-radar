"use client";
import { useState } from "react";

export function SaveButton({ jobId, saved: initial }: { jobId: string; saved: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    const res = await fetch(`/api/saved/${jobId}`, { method: saved ? "DELETE" : "POST" });
    if (res.ok) setSaved(!saved);
    setBusy(false);
  }
  return <button className={`btn ${saved ? "btn-primary" : ""}`} disabled={busy} onClick={toggle}>{saved ? "★ Saved" : "☆ Save"}</button>;
}
