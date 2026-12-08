import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILE, scoreMatch, type MatchJob } from "@/lib/match";

const base: MatchJob = {
  title: "Data Analyst", roleRelevance: 1, roleCategory: "Data Analyst", keySkills: ["SQL", "Python", "Power BI"], resumeKeywords: ["dashboard", "kpi"],
  requiredDegree: "BACHELORS", minYears: 1, sponsorshipStatus: "AVAILABLE", isUS: true, location: "Austin, TX", state: "TX", workplaceType: "HYBRID",
  salaryMin: 90000, salaryMax: 110000, salaryInterval: "YEAR", employeeMin: 5000, isDirectEmployer: true, postedAt: new Date(),
};

describe("scoreMatch", () => {
  it("scores a strong match highly and explains why", () => {
    const r = scoreMatch(base, DEFAULT_PROFILE);
    expect(r.score).toBeGreaterThanOrEqual(85);
    expect(r.explanation).toMatch(/^Strong match because the role asks for SQL, Python, Power BI/);
    expect(r.components.reduce((s, c) => s + c.max, 0)).toBe(100);
  });
  it("caps the score when sponsorship is explicitly unavailable", () => {
    const r = scoreMatch({ ...base, sponsorshipStatus: "UNAVAILABLE" }, DEFAULT_PROFILE);
    expect(r.score).toBeLessThanOrEqual(40);
    expect(r.missing.join()).toMatch(/Sponsorship/);
  });
  it("does not cap sponsorship when the user doesn't need it", () => {
    expect(scoreMatch({ ...base, sponsorshipStatus: "UNAVAILABLE" }, { ...DEFAULT_PROFILE, needsSponsorship: false }).score).toBeGreaterThan(80);
  });
  it("lists missing qualifications instead of inflating", () => {
    const r = scoreMatch({ ...base, minYears: 6, keySkills: ["SQL", "SAS", "Alteryx"], requiredDegree: "PHD" }, DEFAULT_PROFILE);
    expect(r.missing.join(" | ")).toMatch(/SAS.*Alteryx/);
    expect(r.missing.join(" | ")).toMatch(/6\+ years/);
    expect(r.missing.join(" | ")).toMatch(/phd/);
    expect(r.score).toBeLessThan(70);
  });
  it("gives no skill credit when nothing could be extracted", () => {
    const r = scoreMatch({ ...base, keySkills: [] }, DEFAULT_PROFILE);
    expect(r.components.find((c) => c.key === "skills")!.points).toBeLessThan(18);
  });
  it("caps non-US roles", () => {
    expect(scoreMatch({ ...base, isUS: false }, DEFAULT_PROFILE).score).toBeLessThanOrEqual(30);
  });
});
