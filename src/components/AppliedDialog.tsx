"use client";
import { useEffect, useRef, useState } from "react";

/** Logs a job as Applied (today's date) in the tracker. */
export async function markApplied(jobId: string, sourceUrl?: string) {
  const res = await fetch("/api/applications", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jobId, stage: "APPLIED", appliedAt: new Date().toISOString(), ...(sourceUrl ? { sourceUrl } : {}) }),
  });
  return res.ok;
}

/** "Have you applied?" Yes / No dialog. */
export function AppliedDialog({ title, company, heading = "Have you applied?", onYes, onNo }: {
  title: string; company: string; heading?: string; onYes: () => Promise<void>; onNo: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const yesRef = useRef<HTMLButtonElement>(null);
  useEffect(() => yesRef.current?.focus(), []);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onKeyDown={(e) => e.key === "Escape" && onNo()} onClick={(e) => e.target === e.currentTarget && onNo()}>
      <div role="dialog" aria-modal="true" aria-labelledby="applied-q" className="card p-6 w-full max-w-md shadow-xl text-left">
        <h2 id="applied-q" className="h2">{heading}</h2>
        <p className="meta mt-2"><strong className="text-ink">{title}</strong> at {company}</p>
        <p className="small mt-1">Yes moves it to My jobs → Applied with today’s date and hides it from search.</p>
        <div className="flex justify-end gap-2 mt-6">
          <button type="button" className="btn" onClick={onNo} disabled={busy}>No</button>
          <button type="button" ref={yesRef} className="btn btn-primary !px-6" disabled={busy} onClick={async () => { setBusy(true); await onYes(); setBusy(false); }}>{busy ? "Saving…" : "Yes"}</button>
        </div>
      </div>
    </div>
  );
}
