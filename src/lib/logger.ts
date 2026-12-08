import pino from "pino";

export const logger = pino({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "test" ? "silent" : "info"),
  base: { app: "analyst-radar" },
  redact: { paths: ["*.password", "*.passwordHash", "*.target", "*.webhookUrl", "headers.authorization", "*.apiKey"], censor: "[redacted]" },
});

/** Error monitoring hook. Logs structured errors; forwards to Sentry-compatible DSN if configured. */
export function captureError(err: unknown, context: Record<string, unknown> = {}) {
  logger.error({ err: err instanceof Error ? { message: err.message, stack: err.stack } : String(err), ...context }, "captured error");
  const dsn = process.env.ERROR_WEBHOOK_URL;
  if (dsn) {
    fetch(dsn, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: err instanceof Error ? err.message : String(err), context, at: new Date().toISOString() }) }).catch(() => {});
  }
}
