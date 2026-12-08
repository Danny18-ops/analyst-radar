"use client";
import { useState } from "react";

export function LoginForm() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: fd.get("email"), password: fd.get("password") }) });
    if (res.ok) window.location.href = "/";
    else { setError((await res.json().catch(() => ({}))).error ?? "Sign-in failed"); setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="grid gap-3">
      <div><label className="lbl" htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="username" className="input" /></div>
      <div><label className="lbl" htmlFor="password">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" className="input" /></div>
      {error && <p className="text-rose-600 text-sm">{error}</p>}
      <button className="btn btn-primary justify-center" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
