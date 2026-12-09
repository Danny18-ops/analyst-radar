"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { PENDING_KEY, type PendingApply } from "./ApplyButton";

/** When you return to the app after clicking Apply, asks whether you applied and logs it in the tracker. */
export function ApplyPrompt() {
  const [pending, setPending] = useState<PendingApply | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const yesRef = useRef<HTMLButtonElement>(null);

  const check = useCallback(() => {
    if (document.visibilityState !== "visible") return;
    try {
      const p = JSON.parse(localStorage.getItem(PENDING_KEY) || "null") as PendingApply | null;
      // Ignore the instant the tab is still in focus right after the click, and anything older than a day.
      if (p && Date.now() - p.at > 2000 && Date.now() - p.at < 864e5) setPending(p);
      else if (p && Date.now() - p.at >= 864e5) localStorage.removeItem(PENDING_KEY);
    } catch {}
  }, []);

  useEffect(() => {
    check();
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => { window.removeEventListener("focus", check); document.removeEventListener("visibilitychange", check); };
  }, [check]);

  useEffect(() => { if (pending) yesRef.current?.focus(); }, [pending]);

  function close() {
    localStorage.removeItem(PENDING_KEY);
    setPending(null);
  }
  async function yes() {
    if (!pending) return;
    setBusy(true);
    await fetch("/api/applications", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: pending.jobId, stage: "APPLIED", appliedAt: new Date().toISOString(), sourceUrl: pending.url }),
    });
    setBusy(false);
    close();
    router.refresh();
  }

  if (!pending) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onKeyDown={(e) => e.key === "Escape" && close()}>
      <div role="dialog" aria-modal="true" aria-labelledby="apply-q" className="card p-6 w-full max-w-md shadow-xl">
        <h2 id="apply-q" className="h2">Have you applied?</h2>
        <p className="meta mt-2"><strong className="text-ink">{pending.title}</strong> at {pending.company}</p>
        <p className="small mt-1">Yes adds it to My jobs → Applied with today’s date.</p>
        <div className="flex justify-end gap-2 mt-6">
          <button type="button" className="btn" onClick={close} disabled={busy}>No</button>
          <button type="button" ref={yesRef} className="btn btn-primary !px-6" onClick={yes} disabled={busy}>{busy ? "Saving…" : "Yes"}</button>
        </div>
      </div>
    </div>
  );
}
