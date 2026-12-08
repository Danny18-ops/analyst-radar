// Integration test against a real Postgres. Run with `npm run test:db` (uses TEST_DATABASE_URL,
// which must name a dedicated test database: its tables are emptied before the run).
import { execSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const d = url ? describe : describe.skip;

d("ingestion pipeline (database)", () => {
  let prisma: typeof import("@/lib/db").prisma;
  let refresh: typeof import("@/lib/refresh");
  let ingest: typeof import("@/lib/ingest");
  let jobsQuery: typeof import("@/lib/jobs-query");
  let alerts: typeof import("@/lib/alerts");
  let userId: string;

  beforeAll(async () => {
    if (!new URL(url!).pathname.includes("test")) throw new Error("TEST_DATABASE_URL must point at a database whose name contains 'test'");
    process.env.DATABASE_URL = url;
    execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: url }, stdio: "ignore" });
    ({ prisma } = await import("@/lib/db"));
    const tables = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
    await prisma.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(", ")} CASCADE`);
    execSync("npx tsx prisma/seed.ts", { env: { ...process.env, DATABASE_URL: url, DEMO_MODE: "true" }, stdio: "ignore" });
    refresh = await import("@/lib/refresh");
    ingest = await import("@/lib/ingest");
    jobsQuery = await import("@/lib/jobs-query");
    alerts = await import("@/lib/alerts");
    userId = (await prisma.user.findFirstOrThrow()).id;
  }, 120000);
  afterAll(async () => { await prisma?.$disconnect(); });

  it("runs the demo sources, dedups across sources and excludes noise", async () => {
    const a = await refresh.runSource("mock-careers", { force: true });
    const b = await refresh.runSource("mock-board", { force: true });
    expect(a.status).toBe("SUCCESS");
    expect(b.created).toBe(0);
    const merged = await prisma.job.findMany({ where: { sources: { some: { source: { key: "mock-board" } } } }, include: { sources: true } });
    expect(merged.length).toBe(4);
    for (const j of merged) {
      expect(j.sources).toHaveLength(2);
      expect(j.sources.find((s) => s.isPreferred)?.isCompanyCareerPage).toBe(true);
    }
    const staffing = await prisma.job.findFirstOrThrow({ where: { company: { name: "Insight Global" } } });
    expect(staffing.isRelevant).toBe(false);
    expect(staffing.excludedReason).toMatch(/^Excluded staffing company/);
    expect((await prisma.job.findFirstOrThrow({ where: { title: "Laboratory Analyst" } })).isRelevant).toBe(false);
  });

  it("re-running is idempotent and keeps provenance and evidence", async () => {
    const before = await prisma.job.count();
    await refresh.runSource("mock-careers", { force: true });
    expect(await prisma.job.count()).toBe(before);
    const j = await prisma.job.findFirstOrThrow({ where: { title: "Healthcare Data Analyst" } });
    expect(await prisma.fieldProvenance.count({ where: { entityId: j.id } })).toBeGreaterThan(5);
    expect(j.sponsorshipStatus).toBe("AVAILABLE"); // the board copy (no sponsorship text) must not downgrade it
    const evidence = await prisma.sponsorshipEvidence.findMany({ where: { jobId: j.id }, orderBy: { confidence: "desc" } });
    expect(evidence).toHaveLength(2); // one row per source description
    const ev = evidence[0];
    expect(ev.status).toBe("AVAILABLE");
    expect(ev.snippet).toMatch(/sponsorship is available/i);
  });

  it("feed filters and sorts", async () => {
    const pref = { includeStaffing: false, minEmployees: 0 };
    const all = await jobsQuery.queryJobs(userId, {}, pref);
    expect(all.rows.every((r) => r.job.isRelevant)).toBe(true);
    const spons = await jobsQuery.queryJobs(userId, { sponsorship: "available" }, pref);
    expect(spons.rows.length).toBeGreaterThan(0);
    expect(spons.rows.every((r) => r.job.sponsorshipStatus === "AVAILABLE")).toBe(true);
    const fresh = await jobsQuery.queryJobs(userId, { posted: "15m" }, pref);
    expect(fresh.rows.every((r) => Date.now() - r.job.postedAt!.getTime() <= 15 * 60e3 + 5000)).toBe(true);
    const big = await jobsQuery.queryJobs(userId, { size: "10000", includeUnknownSize: "0" }, pref);
    expect(big.rows.every((r) => (r.job.company.employeeMin ?? 0) >= 10000)).toBe(true);
    const byMatch = await jobsQuery.queryJobs(userId, { sort: "match" }, pref);
    const scores = byMatch.rows.map((r) => r.score);
    expect(scores).toEqual([...scores].sort((x, y) => y - x));
    const withStaffing = await jobsQuery.queryJobs(userId, {}, { includeStaffing: true, minEmployees: 0 });
    expect(withStaffing.total).toBeGreaterThan(all.total);
  });

  it("expires jobs that disappear from a snapshot source", async () => {
    const src = await prisma.source.findUniqueOrThrow({ where: { key: "mock-careers" } });
    const ghost = await ingest.ingestPosting(src, { externalId: "ghost-1", title: "Data Analyst", companyName: "Woodgrove Software", location: "Boise, ID", descriptionText: "SQL Python Tableau", url: "https://careers.example.com/ghost-1", postedAt: new Date(), postedAtAccuracy: "exact", isCompanyCareerPage: true }, {});
    expect(ghost.created).toBe(true);
    await prisma.jobSource.updateMany({ where: { externalId: "ghost-1" }, data: { lastSeenAt: new Date(Date.now() - 3600e3) } });
    const r = await refresh.runSource("mock-careers", { force: true });
    expect(r.expired).toBeGreaterThanOrEqual(1);
    expect((await prisma.job.findUniqueOrThrow({ where: { id: ghost.jobId } })).isExpired).toBe(true);
  });

  it("queues browser alerts once per job", async () => {
    await prisma.alert.create({ data: { userId, name: "Sponsorship", channel: "BROWSER", criteria: { sponsorshipOnly: true }, createdAt: new Date(Date.now() - 48 * 3600e3) } });
    const n1 = await alerts.evaluateAlerts();
    expect(n1).toBeGreaterThan(0);
    expect(await prisma.alertDelivery.count({ where: { status: "QUEUED_BROWSER" } })).toBe(n1);
    await prisma.alert.updateMany({ data: { lastTriggeredAt: new Date(Date.now() - 48 * 3600e3) } });
    expect(await alerts.evaluateAlerts()).toBe(0);
  });
});
