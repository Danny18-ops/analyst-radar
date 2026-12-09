import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { timeAgo } from "@/lib/time";
import { AlertsEditor } from "./AlertsEditor";
import { CategoriesEditor } from "./CategoriesEditor";
import { PreferencesForm } from "./PreferencesForm";

export const dynamic = "force-dynamic";

const TABS = [["profile", "Profile"], ["alerts", "Alerts"], ["advanced", "Advanced"]] as const;

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser();
  const { tab: t } = await searchParams;
  const tab = TABS.some(([k]) => k === t) ? t! : "profile";
  const isAdmin = user.role === "ADMIN";
  const p = user.preference!;
  return (
    <div className="grid gap-5 max-w-3xl mx-auto">
      <h1 className="h1">Settings</h1>
      <nav className="flex gap-1 border-b border-line" aria-label="Settings sections">
        {TABS.map(([k, l]) => (
          <Link key={k} href={`/settings?tab=${k}`} aria-current={tab === k ? "page" : undefined}
            className={`px-4 py-2.5 -mb-px border-b-2 font-semibold text-[15px] ${tab === k ? "border-accent text-accent" : "border-transparent text-ink-2 hover:text-ink"}`}>{l}</Link>
        ))}
      </nav>

      {tab === "profile" && (
        <section className="card p-5">
          <h2 className="h2">Your profile</h2>
          <p className="meta mt-1 mb-4">Used to score how well each job fits you.</p>
          <PreferencesForm pref={p} />
        </section>
      )}

      {tab === "alerts" && <Alerts userId={user.id} />}

      {tab === "advanced" && (
        <>
          {isAdmin && <Sources />}
          <section className="card p-5">
            <h2 className="h2">Role types and keywords</h2>
            <p className="meta mt-1 mb-4">Decides which titles count as analyst roles. Patterns are plain text or /regex/. {!isAdmin && "Only admins can edit."}</p>
            <Categories canEdit={isAdmin} />
          </section>
        </>
      )}
    </div>
  );
}

async function Alerts({ userId }: { userId: string }) {
  const alerts = await prisma.alert.findMany({ where: { userId }, orderBy: { createdAt: "asc" } });
  return (
    <section className="card p-5">
      <h2 className="h2">Job alerts</h2>
      <p className="meta mt-1 mb-4">Get told when a new job matches. Browser alerts work right away. Email needs mail settings on the server; Slack and Discord need a webhook link.</p>
      <AlertsEditor alerts={alerts.map((a) => ({ id: a.id, name: a.name, channel: a.channel, target: a.target ? (a.channel === "EMAIL" ? a.target : a.target.replace(/(https:\/\/[^/]+\/).*/, "$1…")) : null, criteria: a.criteria as Record<string, unknown>, enabled: a.enabled }))} />
    </section>
  );
}

async function Categories({ canEdit }: { canEdit: boolean }) {
  const cats = await prisma.roleCategory.findMany({ where: { userId: null }, orderBy: { priority: "desc" } });
  return <CategoriesEditor categories={cats.map((c) => ({ id: c.id, name: c.name, priority: c.priority, enabled: c.enabled, titlePatterns: c.titlePatterns, keywords: c.keywords }))} canEdit={canEdit} />;
}

async function Sources() {
  const sources = await prisma.source.findMany({ where: { available: true, enabled: true }, orderBy: { name: "asc" } });
  const now = new Date();
  const bad = sources.filter((s) => s.lastRunAt && s.health !== "OK").length;
  return (
    <section className="card p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="h2">Job sources</h2>
        <span className={`text-[14px] font-medium ${bad ? "text-amber-600" : "text-emerald-600"}`}>{bad ? `${bad} need attention` : "All working"}</span>
      </div>
      <ul className="grid gap-1.5 mt-3 text-[14px]">
        {sources.map((s) => (
          <li key={s.id} className="flex justify-between gap-2">
            <span>{s.name}</span>
            <span className={!s.lastRunAt ? "text-muted" : s.health === "OK" ? "text-emerald-600" : s.health === "DEGRADED" ? "text-amber-600" : "text-rose-600"}>
              {s.lastRunAt ? `${s.health === "OK" ? "OK" : s.health.toLowerCase()} · ${timeAgo(s.lastRunAt, now)}` : "Not run yet"}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex gap-4 mt-4 text-[14px] font-medium">
        <Link href="/admin/sources" className="text-accent hover:underline">Manage sources →</Link>
        <Link href="/admin/excluded" className="text-accent hover:underline">Hidden jobs (debug) →</Link>
      </div>
    </section>
  );
}
