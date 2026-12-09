"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AppliedDialog, markApplied } from "./AppliedDialog";

/** "⋯" menu on a job: Mark as applied (with a confirm dialog). */
export function JobMenu({ jobId, title, company }: { jobId: string; title: string; company: string }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button type="button" className="btn !px-2.5" aria-label="More actions" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full mt-1 z-30 card shadow-lg py-1 min-w-48">
          <button type="button" role="menuitem" className="w-full text-left px-4 py-2 text-[15px] hover:bg-accent-soft" onClick={() => { setOpen(false); setConfirm(true); }}>
            ✓ Mark as applied
          </button>
        </div>
      )}
      {confirm && (
        <AppliedDialog title={title} company={company} heading="Have you applied to this role?" onNo={() => setConfirm(false)}
          onYes={async () => { await markApplied(jobId); setConfirm(false); router.refresh(); }} />
      )}
    </div>
  );
}
