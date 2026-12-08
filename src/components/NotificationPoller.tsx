"use client";
import { useEffect } from "react";

/** Polls for browser-channel alerts and shows desktop notifications when permitted. */
export function NotificationPoller() {
  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    let stop = false;
    async function poll() {
      if (stop) return;
      try {
        if (Notification.permission === "granted") {
          const res = await fetch("/api/notifications", { method: "POST" });
          if (res.ok) {
            const { items } = (await res.json()) as { items: { jobId: string; title: string; body: string }[] };
            for (const it of items.slice(0, 5)) {
              const n = new Notification(it.title, { body: it.body, icon: "/icon.svg", tag: it.jobId });
              n.onclick = () => { window.focus(); window.location.href = `/jobs/${it.jobId}`; };
            }
          }
        }
      } catch {}
      setTimeout(poll, 60_000);
    }
    const t = setTimeout(poll, 3000);
    return () => { stop = true; clearTimeout(t); };
  }, []);
  return null;
}
