import { Badge } from "@/components/Badge";
import { requireAdmin } from "@/lib/auth";
import { CONNECTORS } from "@/lib/connectors/registry";
import { prisma } from "@/lib/db";
import { fmtDate, timeAgo } from "@/lib/time";
import { SourceControls } from "./SourceControls";

export const dynamic = "force-dynamic";

const HEALTH: Record<string, "green" | "yellow" | "red" | "gray"> = { OK: "green", DEGRADED: "yellow", FAILING: "red", DISABLED: "gray", UNAVAILABLE: "gray" };

export default async function SourcesPage() {
  await requireAdmin();
  const sources = await prisma.source.findMany({
    orderBy: [{ available: "desc" }, { name: "asc" }],
    include: { targets: { include: { company: true }, orderBy: { boardToken: "asc" } }, runs: { orderBy: { startedAt: "desc" }, take: 5 }, _count: { select: { jobSources: { where: { removedAt: null } } } } },
  });
  const now = new Date();
  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-xl font-bold">Sources and health</h1>
        <p className="text-muted max-w-3xl">Each source is a separate connector that can be switched on or off. Only official APIs and public feeds are used. Sources marked “not integrated” have no permitted access path today; each one says what access would be needed. Coverage is limited to these sources and the company boards configured below.</p>
      </div>
      {sources.map((s) => {
        const c = CONNECTORS.find((x) => x.key === s.key);
        const missing = c?.requiredEnv.filter((k) => !process.env[k]) ?? [];
        return (
          <div key={s.id} className={`card p-4 ${s.available ? "" : "opacity-80"}`}>
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <div className="flex flex-wrap gap-2 items-center">
                  <h2 className="font-semibold text-base">{s.name}</h2>
                  <Badge color={HEALTH[s.health]}>{s.available ? s.health.toLowerCase() : "not integrated"}</Badge>
                  <Badge>{s.kind.toLowerCase().replace("_", " ")}</Badge>
                  <Badge>timestamps: {s.timestampAccuracy}</Badge>
                  {missing.length > 0 && <Badge color="yellow">needs {missing.join(", ")}</Badge>}
                </div>
                <div className="text-muted text-[13px] mt-1">
                  {s.available && <>Every {Math.round(s.refreshIntervalSec / 60)} min · {s.rateLimitPerMin}/min rate limit · last run {timeAgo(s.lastRunAt, now)} · last success {timeAgo(s.lastSuccessAt, now)} · {s._count.jobSources} live postings{s.consecutiveFailures ? ` · ${s.consecutiveFailures} consecutive failures (backing off)` : ""}</>}
                </div>
              </div>
              {s.available && <SourceControls sourceKey={s.key} enabled={s.enabled} intervalMin={Math.round(s.refreshIntervalSec / 60)} />}
            </div>
            <div className="grid md:grid-cols-2 gap-3 mt-2 text-[13px]">
              <div><span className="font-medium">Limitations: </span>{s.limitations}</div>
              <div><span className="font-medium">Access required: </span>{s.accessRequirements}{c?.docsUrl && <> · <a className="underline" href={c.docsUrl} target="_blank" rel="noopener noreferrer">docs</a></>}</div>
            </div>
            {s.lastError && <p className="text-rose-600 text-[13px] mt-2">Last error: {s.lastError}</p>}
            {s.targets.length > 0 && (
              <details className="mt-2">
                <summary className="cursor-pointer text-[13px] text-accent">{s.targets.length} company boards ({s.targets.filter((t) => t.lastError).length} with errors)</summary>
                <table className="tbl mt-2 text-[12.5px]"><thead><tr><th>Board</th><th>Company</th><th>Last run</th><th>Analyst-titled postings</th><th>Error</th></tr></thead><tbody>
                  {s.targets.map((t) => <tr key={t.id}><td>{t.boardToken}</td><td>{t.company?.name}</td><td>{timeAgo(t.lastRunAt, now)}</td><td>{t.lastJobCount ?? "—"}</td><td className="text-rose-600">{t.lastError ?? ""}</td></tr>)}
                </tbody></table>
              </details>
            )}
            {s.runs.length > 0 && (
              <details className="mt-1">
                <summary className="cursor-pointer text-[13px] text-accent">Recent runs</summary>
                <table className="tbl mt-2 text-[12.5px]"><thead><tr><th>Started</th><th>Board</th><th>Status</th><th>Fetched</th><th>New</th><th>Relevant</th><th>Excluded</th><th>Expired</th></tr></thead><tbody>
                  {s.runs.map((r) => <tr key={r.id}><td>{fmtDate(r.startedAt)}</td><td>{r.boardToken ?? "—"}</td><td>{r.status.toLowerCase()}{r.errorMessage ? `: ${r.errorMessage.slice(0, 80)}` : ""}</td><td>{r.fetched}</td><td>{r.created}</td><td>{r.relevant}</td><td>{r.excluded}</td><td>{r.expired}</td></tr>)}
                </tbody></table>
              </details>
            )}
          </div>
        );
      })}
    </div>
  );
}
