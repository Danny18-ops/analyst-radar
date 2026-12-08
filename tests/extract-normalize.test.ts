import { describe, expect, it } from "vitest";
import { detectAts } from "@/lib/ats-detect";
import { dedupKey, minhash, signatureSimilarity, titleSimilarity } from "@/lib/dedup";
import { extractDegree, extractSalary, extractSkills, extractYears } from "@/lib/extract";
import { canonicalUrl, htmlToText, normalizeCompanyName, normalizeTitle, parseLocation } from "@/lib/normalize";
import { startOfToday, windowRange } from "@/lib/time";

describe("normalize", () => {
  it("canonicalizes URLs", () => {
    expect(canonicalUrl("https://WWW.Example.com/jobs/123/?utm_source=x&gh_src=y&b=2&a=1#top")).toBe("https://example.com/jobs/123?a=1&b=2");
    expect(canonicalUrl("https://jobs.lever.co/acme/abc/apply")).toBe("https://jobs.lever.co/acme/abc");
  });
  it("normalizes company names", () => {
    expect(normalizeCompanyName("Acme, Inc.")).toBe("acme");
    expect(normalizeCompanyName("Contoso Freight & Logistics LLC")).toBe("contoso-freight-and-logistics");
  });
  it("normalizes titles for dedup", () => {
    expect(normalizeTitle("Sr. Data Analyst II (Remote)")).toBe("data analyst");
    expect(normalizeTitle("BI Analyst - New York")).toBe("business intelligence analyst");
  });
  it("parses US and non-US locations", () => {
    expect(parseLocation("Columbus, OH")).toMatchObject({ isUS: true, state: "OH", city: "Columbus" });
    expect(parseLocation("Remote - US").isUS).toBe(true);
    expect(parseLocation("Toronto, Ontario, Canada").isUS).toBe(false);
    expect(parseLocation("Bengaluru, India").isUS).toBe(false);
    expect(parseLocation("Zagreb", "HR").isUS).toBe(false);
    expect(parseLocation("New York, New York, United States").isUS).toBe(true);
  });
  it("decodes Greenhouse's escaped HTML", () => {
    expect(htmlToText("&lt;p&gt;Hello &amp;amp; welcome&lt;/p&gt;&lt;ul&gt;&lt;li&gt;SQL&lt;/li&gt;&lt;/ul&gt;")).toBe("Hello & welcome\n• SQL");
  });
});

describe("extract", () => {
  it("finds skills", () => {
    const s = extractSkills("Strong SQL, Python (pandas), Power BI and Tableau. Experience with dbt and A/B testing.");
    expect(s).toEqual(expect.arrayContaining(["SQL", "Python", "Power BI", "Tableau", "dbt", "A/B testing"]));
    expect(s).not.toContain("R");
  });
  it("finds the minimum degree", () => {
    expect(extractDegree("Bachelor's degree required; Master's preferred").degree).toBe("BACHELORS");
    expect(extractDegree("Master's degree in statistics required").degree).toBe("MASTERS");
    expect(extractDegree("No degree needed").degree).toBeNull();
  });
  it("finds years of experience", () => {
    expect(extractYears("3+ years of experience with SQL").min).toBe(3);
    expect(extractYears("2-4 years of relevant experience").min).toBe(2);
    expect(extractYears("five years of experience").min).toBe(5);
    expect(extractYears("Founded 25 years ago").min).toBeNull();
  });
  it("finds salary ranges", () => {
    expect(extractSalary("Pay: $96,000 - $120,000 per year")).toMatchObject({ min: 96000, max: 120000, interval: "YEAR" });
    expect(extractSalary("$95k–$125k")).toMatchObject({ min: 95000, max: 125000 });
    expect(extractSalary("$30 - $45 per hour")).toBeNull();
  });
});

describe("dedup", () => {
  it("builds the same key for cosmetic title variants", () => {
    expect(dedupKey("Acme Inc", "Data Analyst II", { city: "Austin", state: "TX" })).toBe(dedupKey("ACME", "Data Analyst II (Hybrid)", { city: "Austin", state: "TX" }));
  });
  it("detects near-duplicate descriptions", () => {
    const a = "We are hiring a data analyst to build dashboards in Tableau, write SQL queries against Snowflake, partner with stakeholders, and define KPIs across finance and operations.";
    const b = a + " Apply today.";
    expect(signatureSimilarity(minhash(a), minhash(b))).toBeGreaterThan(0.7);
    expect(signatureSimilarity(minhash(a), minhash("Completely different text about nursing shifts and patient care in the ICU unit."))).toBeLessThan(0.2);
    expect(titleSimilarity("Senior Data Analyst", "Data Analyst")).toBe(1);
  });
});

describe("ats-detect", () => {
  it.each([
    ["https://job-boards.greenhouse.io/stripe", "greenhouse", "stripe"],
    ["https://boards.greenhouse.io/embed/job_board?for=airbnb", "greenhouse", "airbnb"],
    ["https://jobs.lever.co/palantir/123", "lever", "palantir"],
    ["https://jobs.ashbyhq.com/ramp", "ashby", "ramp"],
    ["https://jobs.smartrecruiters.com/Intuitive/744000165834689", "smartrecruiters", "Intuitive"],
  ])("%s", (url, key, token) => expect(detectAts(url)).toEqual({ sourceKey: key, token }));
  it("returns null for unknown hosts", () => expect(detectAts("https://example.com/careers")).toBeNull());
});

describe("time windows", () => {
  it("computes start of today in the app time zone", () => {
    const now = new Date("2026-12-08T09:00:00Z"); // 01:00 in Los Angeles
    expect(startOfToday(now, "America/Los_Angeles").toISOString()).toBe("2026-12-08T08:00:00.000Z");
  });
  it("computes rolling and custom windows", () => {
    const now = new Date("2026-12-08T12:00:00Z");
    expect(windowRange("15m", undefined, undefined, now).gte?.toISOString()).toBe("2026-12-08T11:45:00.000Z");
    expect(windowRange("custom", "2026-12-01", "2026-12-03", now)).toEqual({ gte: new Date("2026-12-01"), lte: new Date("2026-12-03T23:59:59.999Z") });
  });
});
