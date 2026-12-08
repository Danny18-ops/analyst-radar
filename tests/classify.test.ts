import { describe, expect, it } from "vitest";
import { classifyRole } from "@/lib/classify/roles";
import { classifySponsorship } from "@/lib/classify/sponsorship";
import { detectStaffing } from "@/lib/classify/staffing";

describe("classifyRole", () => {
  it.each([
    ["Data Analyst", "Data Analyst"],
    ["Senior Business Intelligence Analyst", "Business Intelligence Analyst"],
    ["BI Analyst II", "Business Intelligence Analyst"],
    ["Product Analyst, Growth", "Product Analyst"],
    ["Business Systems Analyst", "Business Analyst"],
    ["FP&A Analyst", "Financial Analyst"],
    ["Supply Chain Analyst", "Operations Analyst"],
    ["Workforce Management Analyst", "Operations Analyst"],
    ["Analytics Consultant", "Analytics Engineer / Analytics Consultant"],
    ["Strategy & Operations Analyst", "Strategy Analyst"],
  ])("%s -> %s", (title, cat) => {
    const r = classifyRole({ title, description: "SQL, Python, Tableau dashboards" });
    expect(r.isRelevant).toBe(true);
    expect(r.category).toBe(cat);
  });

  it.each(["Laboratory Analyst", "Claims Analyst", "Clinical Analyst II", "SOC Analyst", "Cyber Threat Analyst", "Payroll Analyst"])("excludes %s", (title) => {
    const r = classifyRole({ title, description: "SQL reporting" });
    expect(r.isRelevant).toBe(false);
    expect(r.excludedReason).toMatch(/excluded term/);
  });

  it("lets the user opt back in to niche terms", () => {
    const r = classifyRole({ title: "Clinical Data Analyst", description: "SQL Python dashboards" }, { includedNicheTerms: ["clinical"] });
    expect(r.isRelevant).toBe(true);
  });

  it("accepts generic analyst titles only with strong data signals", () => {
    expect(classifyRole({ title: "Analyst", description: "SQL, Python, Tableau and Excel reporting" }).isRelevant).toBe(true);
    expect(classifyRole({ title: "Analyst", description: "Answer phones" }).isRelevant).toBe(false);
  });

  it("rejects non-analyst titles", () => {
    expect(classifyRole({ title: "Software Engineer", description: "SQL" }).isRelevant).toBe(false);
    expect(classifyRole({ title: "Director of Engineering", description: "" }).isRelevant).toBe(false);
  });

  it("respects custom categories", () => {
    const r = classifyRole({ title: "Insights Partner", description: "" }, { categories: [{ name: "Insights", priority: 50, enabled: true, titlePatterns: ["insights partner"], keywords: [] }] });
    expect(r.category).toBe("Insights");
  });
});

describe("classifySponsorship", () => {
  it.each([
    ["Visa sponsorship is available for this position.", "AVAILABLE"],
    ["We will sponsor H-1B visas for qualified candidates.", "AVAILABLE"],
    ["AcmePay will consider sponsoring a new qualified applicant.", "UNCERTAIN"],
    ["Applicants must be authorized to work in the United States without the need for current or future visa sponsorship.", "UNAVAILABLE"],
    ["We are unable to provide visa sponsorship for this role.", "UNAVAILABLE"],
    ["This position is not eligible for visa sponsorship.", "UNAVAILABLE"],
    ["No sponsorship available.", "UNAVAILABLE"],
    ["Must be a US citizen.", "UNAVAILABLE"],
    ["Please indicate whether you will require work authorization support.", "UNCERTAIN"],
    ["We are an equal opportunity employer.", "NOT_MENTIONED"],
  ])("%s", (text, status) => {
    expect(classifySponsorship(text).status).toBe(status);
  });

  it("never gives full confidence and always returns the source text", () => {
    const r = classifySponsorship("Some text. Sponsorship is not available for this role. More text.");
    expect(r.confidence).toBeLessThan(1);
    expect(r.snippet).toContain("Sponsorship is not available");
  });

  it("treats contradictory statements as uncertain", () => {
    expect(classifySponsorship("We sponsor visas for many teams. This role cannot offer visa sponsorship.").status).toBe("UNCERTAIN");
  });
});

describe("detectStaffing", () => {
  it("flags known firms and name signals", () => {
    expect(detectStaffing("Robert Half").isStaffing).toBe(true);
    expect(detectStaffing("TEKsystems").isStaffing).toBe(true);
    expect(detectStaffing("Apex Talent Solutions LLC").isStaffing).toBe(true);
    expect(detectStaffing("Bright Staffing Group").reason).toMatch(/Excluded staffing company/);
  });
  it("flags multiple description signals", () => {
    expect(detectStaffing("Acme Corp", "Our client is hiring. W2 only, C2C not accepted. End client is a bank.").isStaffing).toBe(true);
  });
  it("does not flag direct employers on weak signals", () => {
    expect(detectStaffing("Progressive Insurance", "Full-time role with benefits.").isStaffing).toBe(false);
    expect(detectStaffing("Acme Corp", "Contract-to-hire possible.").isStaffing).toBe(false);
  });
});
