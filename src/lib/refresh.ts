// Runs a source refresh: fetch -> ingest -> stale detection -> health bookkeeping.
import type { Source } from "@prisma/client";
import { getConnector } from "./connectors/registry";
import { ANALYST_TITLE_PREFILTER, ConnectorUnavailableError, type ConnectorContext } from "./connectors/types";
import { prisma } from "./db";
import { fetchJson } from "./http";
import { ingestPosting, loadClassifierConfig } from "./ingest";
import { captureError, logger } from "./logger";

export interface RunSummary { sourceKey: string; status: "SUCCESS" | "PARTIAL" | "FAILED" | "SKIPPED"; fetched: number; created: number; relevant: number; expired: number; errors: string[] }

function makeContext(source: Source, fetchImpl?: typeof fetch): ConnectorContext {
  return {
    http: (url, extra) => fetchJson(url, { sourceKey: source.key, rateLimitPerMin: source.rateLimitPerMin, fetchImpl, ...extra }),
    env: process.env,
    titlePrefilter: (t) => ANALYST_TITLE_PREFILTER.test(t),
    now: new Date(),
  };
}

export async function runSource(sourceKey: string, opts: { force?: boolean; fetchImpl?: typeof fetch; onlyTarget?: string } = {}): Promise<RunSummary> {
  const source = await prisma.source.findUnique({ where: { key: sourceKey }, include: { targets: { where: { enabled: true }, include: { company: true } } } });
  const connector = getConnector(sourceKey);
  const summary: RunSummary = { sourceKey, status: "SKIPPED", fetched: 0, created: 0, relevant: 0, expired: 0, errors: [] };
  if (!source || !connector) { summary.errors.push("unknown source"); return summary; }
  if (!connector.available) {
    await prisma.source.update({ where: { id: source.id }, data: { health: "UNAVAILABLE" } });
    return summary;
  }
  if (!source.enabled && !opts.force) return summary;
  const missingEnv = connector.requiredEnv.filter((k) => !process.env[k]);
  if (missingEnv.length) {
    summary.status = "FAILED";
    summary.errors.push(`Missing credentials: ${missingEnv.join(", ")}`);
    await prisma.source.update({ where: { id: source.id }, data: { health: "FAILING", lastError: summary.errors[0], lastRunAt: new Date() } });
    return summary;
  }

  const cfg = await loadClassifierConfig();
  const ctx = makeContext(source, opts.fetchImpl);
  const targets = connector.usesTargets
    ? source.targets.filter((t) => !opts.onlyTarget || t.boardToken === opts.onlyTarget).map((t) => ({ token: t.boardToken, companyId: t.companyId, id: t.id }))
    : [{ token: null as string | null, companyId: null as string | null, id: null as string | null }];

  let failures = 0;
  for (const target of targets) {
    const run = await prisma.refreshRun.create({ data: { sourceId: source.id, boardToken: target.token } });
    const startedAt = run.startedAt;
    try {
      const postings = await connector.fetch(target.token, ctx);
      let created = 0, relevant = 0, excluded = 0, updated = 0;
      for (const p of postings) {
        try {
          const r = await ingestPosting(source, p, cfg, { companyId: target.companyId });
          if (r.created) created++; else updated++;
          if (r.relevant) relevant++;
          if (r.excluded) excluded++;
        } catch (e) {
          captureError(e, { source: sourceKey, externalId: p.externalId });
        }
      }
      let expired = 0;
      if (connector.snapshot) expired = await markRemoved(source.id, startedAt, target.companyId);
      await prisma.refreshRun.update({ where: { id: run.id }, data: { status: "SUCCESS", finishedAt: new Date(), fetched: postings.length, created, updated, relevant, excluded, expired } });
      if (target.id) await prisma.sourceTarget.update({ where: { id: target.id }, data: { lastRunAt: new Date(), lastError: null, lastJobCount: postings.length } });
      summary.fetched += postings.length; summary.created += created; summary.relevant += relevant; summary.expired += expired;
    } catch (e) {
      failures++;
      const msg = e instanceof Error ? e.message : String(e);
      summary.errors.push(`${target.token ?? sourceKey}: ${msg}`);
      if (!(e instanceof ConnectorUnavailableError)) captureError(e, { source: sourceKey, target: target.token });
      await prisma.refreshRun.update({ where: { id: run.id }, data: { status: "FAILED", finishedAt: new Date(), errorMessage: msg.slice(0, 1000) } });
      if (target.id) await prisma.sourceTarget.update({ where: { id: target.id }, data: { lastRunAt: new Date(), lastError: msg.slice(0, 500) } });
    }
  }

  summary.status = failures === 0 ? "SUCCESS" : failures < targets.length ? "PARTIAL" : "FAILED";
  const consecutive = summary.status === "FAILED" ? source.consecutiveFailures + 1 : 0;
  await prisma.source.update({
    where: { id: source.id },
    data: {
      lastRunAt: new Date(),
      ...(summary.status !== "FAILED" ? { lastSuccessAt: new Date() } : {}),
      consecutiveFailures: consecutive,
      lastError: summary.errors[0]?.slice(0, 1000) ?? null,
      health: summary.status === "SUCCESS" ? "OK" : summary.status === "PARTIAL" ? "DEGRADED" : "FAILING",
    },
  });
  await refreshCompanyActivity();
  logger.info({ ...summary, errors: summary.errors.length }, "source refresh finished");
  return summary;
}

/** Postings missing from a full snapshot are marked removed; a job expires when all its links are removed. */
async function markRemoved(sourceId: string, runStartedAt: Date, companyId: string | null): Promise<number> {
  const stale = await prisma.jobSource.findMany({
    where: { sourceId, removedAt: null, lastSeenAt: { lt: runStartedAt }, ...(companyId ? { job: { companyId } } : {}) },
    select: { id: true, jobId: true },
  });
  if (!stale.length) return 0;
  await prisma.jobSource.updateMany({ where: { id: { in: stale.map((s) => s.id) } }, data: { removedAt: new Date() } });
  let expired = 0;
  for (const jobId of new Set(stale.map((s) => s.jobId))) {
    const live = await prisma.jobSource.count({ where: { jobId, removedAt: null } });
    if (live === 0) {
      await prisma.job.update({ where: { id: jobId }, data: { isExpired: true, expiredAt: new Date() } });
      expired++;
    }
  }
  return expired;
}

/** Jobs not re-verified by any source for STALE_DAYS are treated as expired. */
export async function expireStaleJobs(staleDays = Number(process.env.STALE_DAYS || 21)): Promise<number> {
  const cutoff = new Date(Date.now() - staleDays * 864e5);
  const r = await prisma.job.updateMany({ where: { isExpired: false, lastVerifiedAt: { lt: cutoff } }, data: { isExpired: true, expiredAt: new Date() } });
  // Also expire jobs whose application deadline has passed.
  const d = await prisma.job.updateMany({ where: { isExpired: false, applicationDeadline: { lt: new Date() } }, data: { isExpired: true, expiredAt: new Date() } });
  return r.count + d.count;
}

export async function runAllDue(now = new Date()): Promise<RunSummary[]> {
  const sources = await prisma.source.findMany({ where: { enabled: true, available: true } });
  const out: RunSummary[] = [];
  for (const s of sources) {
    const due = !s.lastRunAt || now.getTime() - s.lastRunAt.getTime() >= s.refreshIntervalSec * 1000 * (s.consecutiveFailures ? Math.min(2 ** s.consecutiveFailures, 16) : 1);
    if (due) out.push(await runSource(s.key));
  }
  return out;
}

/** Denormalized counters used for the "recently active companies" sort and "multiple openings" label. */
export async function refreshCompanyActivity(now = new Date()) {
  const weekAgo = new Date(now.getTime() - 7 * 864e5);
  const rows = await prisma.job.groupBy({ by: ["companyId", "isRelevant"], where: { isExpired: false, OR: [{ postedAt: { gte: weekAgo } }, { postedAt: null, firstSeenAt: { gte: weekAgo } }] }, _count: { _all: true }, _max: { postedAt: true } });
  const agg = new Map<string, { rel: number; total: number; last: Date | null }>();
  for (const r of rows) {
    const a = agg.get(r.companyId) ?? { rel: 0, total: 0, last: null };
    a.total += r._count._all;
    if (r.isRelevant) a.rel += r._count._all;
    if (r._max.postedAt && (!a.last || r._max.postedAt > a.last)) a.last = r._max.postedAt;
    agg.set(r.companyId, a);
  }
  await prisma.company.updateMany({ where: { id: { notIn: [...agg.keys()] } }, data: { recentAnalystOpenings: 0, recentTotalOpenings: 0 } });
  for (const [id, a] of agg) await prisma.company.update({ where: { id }, data: { recentAnalystOpenings: a.rel, recentTotalOpenings: a.total, lastPostingAt: a.last } });
}
