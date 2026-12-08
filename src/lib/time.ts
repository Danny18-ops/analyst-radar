export const APP_TZ = process.env.APP_TIMEZONE || "America/Los_Angeles";

/** Start of "today" in the app's time zone, as a UTC Date. */
export function startOfToday(now = new Date(), tz = APP_TZ): Date {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(now).map((p) => [p.type, p.value]));
  const elapsed = (Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second)) * 1000 + now.getMilliseconds();
  return new Date(now.getTime() - elapsed);
}

export const POSTED_WINDOWS: Record<string, { label: string; ms?: number }> = {
  "15m": { label: "Last 15 minutes", ms: 15 * 60e3 },
  "1h": { label: "Last hour", ms: 3600e3 },
  "3h": { label: "Last 3 hours", ms: 3 * 3600e3 },
  "24h": { label: "Last 24 hours", ms: 24 * 3600e3 },
  today: { label: "Today" },
  "3d": { label: "Past 3 days", ms: 3 * 864e5 },
  "7d": { label: "Past week", ms: 7 * 864e5 },
  "30d": { label: "Past month", ms: 30 * 864e5 },
  custom: { label: "Custom range" },
  any: { label: "Any time" },
};

export function windowRange(key: string, from?: string, to?: string, now = new Date()): { gte?: Date; lte?: Date } {
  if (key === "today") return { gte: startOfToday(now) };
  if (key === "custom") {
    const r: { gte?: Date; lte?: Date } = {};
    if (from) r.gte = new Date(from);
    if (to) { const d = new Date(to); if (/^\d{4}-\d{2}-\d{2}$/.test(to)) d.setUTCHours(23, 59, 59, 999); r.lte = d; }
    return r;
  }
  const w = POSTED_WINDOWS[key];
  return w?.ms ? { gte: new Date(now.getTime() - w.ms) } : {};
}

export function timeAgo(d: Date | null | undefined, now = new Date()): string {
  if (!d) return "unknown";
  const s = Math.round((now.getTime() - d.getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: APP_TZ });
}

export function fmtDate(d: Date | null | undefined): string {
  if (!d) return "—";
  return d.toLocaleString("en-US", { timeZone: APP_TZ, month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}
