"use client";

export const PENDING_KEY = "pendingApply";
export interface PendingApply { jobId: string; title: string; company: string; url: string; at: number }

const DONE = ["APPLIED", "REFERRAL_REQUESTED", "RECRUITER_CONTACTED", "INTERVIEW_SCHEDULED", "REJECTED", "OFFER"];

/** Opens the posting in a new tab and remembers it, so we can ask "Have you applied?" when you come back. */
export function ApplyButton({ jobId, title, company, url, stage, className = "btn btn-primary", children = "Apply" }: {
  jobId: string; title: string; company: string; url: string; stage?: string | null; className?: string; children?: React.ReactNode;
}) {
  function remember() {
    if (stage && DONE.includes(stage)) return;
    const p: PendingApply = { jobId, title, company, url, at: Date.now() };
    try { localStorage.setItem(PENDING_KEY, JSON.stringify(p)); } catch {}
  }
  return <a className={className} href={url} target="_blank" rel="noopener noreferrer" onClick={remember}>{children}</a>;
}
