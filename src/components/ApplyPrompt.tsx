"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AppliedDialog, markApplied } from "./AppliedDialog";
import { PENDING_KEY, type PendingApply } from "./ApplyButton";

/** When you return to the app after clicking Apply, asks whether you applied and logs it in the tracker. */
export function ApplyPrompt() {
  const [pending, setPending] = useState<PendingApply | null>(null);
  const router = useRouter();

  const check = useCallback(() => {
    if (document.visibilityState !== "visible") return;
    try {
      const p = JSON.parse(localStorage.getItem(PENDING_KEY) || "null") as PendingApply | null;
      // Ignore the instant right after the click, and anything older than a day.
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

  function close() {
    localStorage.removeItem(PENDING_KEY);
    setPending(null);
  }

  if (!pending) return null;
  return (
    <AppliedDialog title={pending.title} company={pending.company} onNo={close}
      onYes={async () => { await markApplied(pending.jobId, pending.url); close(); router.refresh(); }} />
  );
}
