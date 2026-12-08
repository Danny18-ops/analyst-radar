// Background worker: BullMQ queue on Redis with a repeatable scheduler tick.
// Each tick enqueues due sources; each source run is its own job with retries
// and exponential backoff. Without REDIS_URL it falls back to an in-process loop.
import { Queue, Worker, type Job } from "bullmq";
import IORedis from "ioredis";
import { evaluateAlerts } from "../lib/alerts";
import { prisma } from "../lib/db";
import { captureError, logger } from "../lib/logger";
import { expireStaleJobs, runAllDue, runSource } from "../lib/refresh";

const TICK_MS = Number(process.env.SCHEDULER_TICK_MS || 60_000);
export const QUEUE = "source-refresh";

async function dueSourceKeys(now = new Date()) {
  const sources = await prisma.source.findMany({ where: { enabled: true, available: true } });
  return sources.filter((s) => {
    const backoff = s.consecutiveFailures ? Math.min(2 ** s.consecutiveFailures, 16) : 1;
    return !s.lastRunAt || now.getTime() - s.lastRunAt.getTime() >= s.refreshIntervalSec * 1000 * backoff;
  }).map((s) => s.key);
}

async function maintenance() {
  const expired = await expireStaleJobs();
  const alerts = await evaluateAlerts();
  if (expired || alerts) logger.info({ expired, alerts }, "maintenance");
}

async function withRedis(url: string) {
  const connection = new IORedis(url, { maxRetriesPerRequest: null });
  const queue = new Queue(QUEUE, { connection });
  await queue.upsertJobScheduler("tick", { every: TICK_MS }, { name: "tick" });

  const worker = new Worker(QUEUE, async (job: Job) => {
    if (job.name === "tick") {
      for (const key of await dueSourceKeys()) {
        // jobId de-duplicates: a source already queued or running isn't queued twice.
        await queue.add("run-source", { key }, { jobId: `run-${key}`, attempts: 3, backoff: { type: "exponential", delay: 30_000 }, removeOnComplete: 100, removeOnFail: 200 });
      }
      await maintenance();
      return;
    }
    if (job.name === "run-source") {
      const r = await runSource(job.data.key, { force: !!job.data.force });
      if (r.status === "FAILED" && !r.errors.some((e) => e.startsWith("Missing credentials"))) throw new Error(r.errors.join("; "));
      await evaluateAlerts();
      return r;
    }
  }, { connection, concurrency: Number(process.env.WORKER_CONCURRENCY || 3) });

  worker.on("failed", (job, err) => captureError(err, { job: job?.name, data: job?.data }));
  logger.info({ tickMs: TICK_MS }, "worker started (BullMQ)");
  const shutdown = async () => { await worker.close(); await queue.close(); await connection.quit(); await prisma.$disconnect(); process.exit(0); };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

async function inProcess() {
  logger.warn("REDIS_URL not set: running scheduler in-process");
  const loop = async () => {
    try { await runAllDue(); await maintenance(); } catch (e) { captureError(e, { where: "loop" }); }
    setTimeout(loop, TICK_MS);
  };
  loop();
}

if (process.env.REDIS_URL) withRedis(process.env.REDIS_URL); else inProcess();
