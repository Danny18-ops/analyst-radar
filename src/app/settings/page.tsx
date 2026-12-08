import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AlertsEditor } from "./AlertsEditor";
import { CategoriesEditor } from "./CategoriesEditor";
import { PreferencesForm } from "./PreferencesForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser();
  const [cats, alerts] = await Promise.all([
    prisma.roleCategory.findMany({ where: { userId: null }, orderBy: { priority: "desc" } }),
    prisma.alert.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
  ]);
  const p = user.preference!;
  return (
    <div className="grid gap-5 max-w-4xl">
      <h1 className="text-xl font-bold">Settings</h1>
      <section className="card p-4">
        <h2 className="font-semibold mb-3">Profile and matching</h2>
        <PreferencesForm pref={p} />
      </section>
      <section className="card p-4">
        <h2 className="font-semibold mb-1">Alerts</h2>
        <p className="text-muted text-[13px] mb-3">Checked after every refresh. Email needs SMTP settings in the server's environment; Slack and Discord need an incoming webhook URL.</p>
        <AlertsEditor alerts={alerts.map((a) => ({ id: a.id, name: a.name, channel: a.channel, target: a.target ? (a.channel === "EMAIL" ? a.target : a.target.replace(/(https:\/\/[^/]+\/).*/, "$1…")) : null, criteria: a.criteria as Record<string, unknown>, enabled: a.enabled }))} />
      </section>
      <section className="card p-4">
        <h2 className="font-semibold mb-1">Role categories and keywords</h2>
        <p className="text-muted text-[13px] mb-3">Title patterns are case-insensitive text or /regex/. Higher priority ranks first when a title matches several. {user.role !== "ADMIN" && "Only admins can edit."}</p>
        <CategoriesEditor categories={cats.map((c) => ({ id: c.id, name: c.name, priority: c.priority, enabled: c.enabled, titlePatterns: c.titlePatterns, keywords: c.keywords }))} canEdit={user.role === "ADMIN"} />
      </section>
    </div>
  );
}
