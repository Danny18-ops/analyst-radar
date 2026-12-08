import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { ashby } from "@/lib/connectors/ashby";
import { greenhouse } from "@/lib/connectors/greenhouse";
import { lever } from "@/lib/connectors/lever";
import { smartrecruiters } from "@/lib/connectors/smartrecruiters";
import { stubs } from "@/lib/connectors/stubs";
import { ANALYST_TITLE_PREFILTER, ConnectorUnavailableError, type ConnectorContext } from "@/lib/connectors/types";
import { backoffDelay, fetchJson, HttpError } from "@/lib/http";
import { analyzePosting } from "@/lib/ingest/analyze";

const fx = (n: string) => JSON.parse(readFileSync(path.join(__dirname, "fixtures", n), "utf8"));
const ctx = (routes: Record<string, unknown>): ConnectorContext => ({
  http: async <T,>(url: string) => {
    const hit = Object.entries(routes).find(([k]) => url.includes(k));
    if (!hit) throw new Error(`unexpected url ${url}`);
    return hit[1] as T;
  },
  env: {},
  titlePrefilter: (t) => ANALYST_TITLE_PREFILTER.test(t),
  now: new Date("2026-12-08T14:00:00Z"),
});

describe("greenhouse", () => {
  it("maps postings and skips non-analyst titles", async () => {
    const out = await greenhouse.fetch("acmepay", ctx({ "/boards/acmepay/jobs": fx("greenhouse.json") }));
    expect(out.map((p) => p.title)).toEqual(["Data Analyst, Risk & Analytics", "Claims Analyst"]);
    const p = out[0];
    expect(p.postedAt?.toISOString()).toBe("2026-12-08T13:50:00.000Z");
    expect(p.postedAtAccuracy).toBe("exact");
    expect(p.descriptionText).toContain("Build dashboards in Tableau");
    expect(p.isCompanyCareerPage).toBe(true);
    expect(out[1].postedAtAccuracy).toBe("approximate"); // no first_published
    const a = analyzePosting(p);
    expect(a.isRelevant).toBe(true);
    expect(a.location.isUS).toBe(true);
    expect(a.salary).toMatchObject({ min: 96000, max: 120000 });
    expect(a.degree.degree).toBe("BACHELORS");
    expect(a.years.min).toBe(1);
    expect(a.sponsorship.status).toBe("UNCERTAIN"); // "will consider sponsoring" is not a promise
    expect(a.canonicalUrl).not.toContain("gh_src");
    expect(analyzePosting(out[1]).excludedReason).toMatch(/claims/);
  });
});

describe("lever", () => {
  it("maps postings with salary, workplace and country", async () => {
    const out = await lever.fetch("lifesci", ctx({ "/postings/lifesci": fx("lever.json") }));
    expect(out).toHaveLength(2);
    const a = analyzePosting(out[0]);
    expect(a.salary).toMatchObject({ min: 95000, max: 125000, interval: "YEAR" });
    expect(a.workplaceType).toBe("HYBRID");
    expect(a.sponsorship.status).toBe("UNAVAILABLE");
    expect(a.years.min).toBe(3);
    const b = analyzePosting(out[1]);
    expect(b.location.isUS).toBe(false);
    expect(b.isRelevant).toBe(false);
  });
});

describe("ashby", () => {
  it("maps compensation and skips unlisted jobs", async () => {
    const out = await ashby.fetch("fincard", ctx({ "/job-board/fincard": fx("ashby.json") }));
    expect(out).toHaveLength(1);
    expect(out[0].salary).toEqual({ min: 120000, max: 150000, currency: "USD", interval: "YEAR" });
    expect(out[0].location).toBe("New York, NY; Remote (US)");
    const a = analyzePosting(out[0]);
    expect(a.sponsorship.status).toBe("AVAILABLE");
    expect(a.role.category).toBe("Product Analyst");
  });
});

describe("smartrecruiters", () => {
  it("fetches details only for analyst titles", async () => {
    const http = vi.fn(async (url: string) => (url.includes("/postings/744000165834689") ? fx("smartrecruiters-detail.json") : fx("smartrecruiters-list.json")));
    const out = await smartrecruiters.fetch("MedDevice", { ...ctx({}), http: http as ConnectorContext["http"] });
    expect(out).toHaveLength(1);
    expect(http).toHaveBeenCalledTimes(2);
    expect(out[0].companyName).toBe("MedDevice Inc");
    expect(out[0].workplaceExplicit).toBe("hybrid");
    const a = analyzePosting(out[0]);
    expect(a.role.category).toBe("Financial Analyst");
    expect(a.salary).toMatchObject({ min: 99800, max: 143700 });
  });
});

describe("stub connectors", () => {
  it("are unavailable and explain the required access", async () => {
    for (const s of stubs) {
      expect(s.available).toBe(false);
      expect(s.accessRequirements.length).toBeGreaterThan(20);
      await expect(s.fetch(null, ctx({}))).rejects.toBeInstanceOf(ConnectorUnavailableError);
    }
    expect(stubs.map((s) => s.key)).toEqual(expect.arrayContaining(["linkedin", "jobright", "hiringcafe", "tsenet", "workday", "icims", "oracle", "pageup"]));
  });
});

describe("http client", () => {
  it("retries 429/5xx with backoff and succeeds", async () => {
    let n = 0;
    const f = vi.fn(async () => { n++; return n < 3 ? new Response("busy", { status: n === 1 ? 429 : 503, headers: { "retry-after": "0" } }) : Response.json({ ok: 1 }); });
    const r = await fetchJson<{ ok: number }>("https://x.test/a", { sourceKey: "t1", rateLimitPerMin: 6000, fetchImpl: f as typeof fetch, retries: 3 });
    expect(r.ok).toBe(1);
    expect(f).toHaveBeenCalledTimes(3);
  });
  it("does not retry 404", async () => {
    const f = vi.fn(async () => new Response("nope", { status: 404 }));
    await expect(fetchJson("https://x.test/b", { sourceKey: "t2", rateLimitPerMin: 6000, fetchImpl: f as typeof fetch })).rejects.toBeInstanceOf(HttpError);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("grows backoff exponentially and honours Retry-After", () => {
    expect(backoffDelay(1, 1000)).toBeLessThanOrEqual(1000);
    expect(backoffDelay(4, 1000)).toBeGreaterThanOrEqual(4000);
    expect(backoffDelay(1, 1000, 30000, "7")).toBe(7000);
  });
});
