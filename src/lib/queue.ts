// Enqueue an on-demand source run from the web app (falls back to running inline).
import { Queue } from "bullmq";
import IORedis from "ioredis";
import { runSource } from "./refresh";

let queue: Queue | null = null;
export async function enqueueSourceRun(key: string): Promise<"queued" | "ran"> {
  if (process.env.REDIS_URL) {
    queue ??= new Queue("source-refresh", { connection: new IORedis(process.env.REDIS_URL, { maxRetriesPerRequest: null }) });
    await queue.add("run-source", { key, force: true }, { jobId: `manual-${key}-${Date.now()}`, attempts: 2, backoff: { type: "exponential", delay: 15_000 }, removeOnComplete: 50 });
    return "queued";
  }
  await runSource(key, { force: true });
  return "ran";
}
