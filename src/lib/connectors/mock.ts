// Deterministic demo data with fictional companies. Two sources ("mock-careers" acts as
// employer career pages, "mock-board" as an aggregator) so deduplication is visible.
import type { Connector, NormalizedPosting } from "./types";

interface Tpl {
  id: string; title: string; company: string; location: string; ageMin: number; dept: string;
  workplace?: string; salary?: [number, number]; body: string[]; alsoOnBoard?: boolean;
}

const SPONSOR_YES = "Visa sponsorship is available for this position, including H-1B transfers.";
const SPONSOR_NO = "Applicants must be authorized to work in the United States without the need for current or future visa sponsorship.";
const SPONSOR_AMBIG = "Please indicate in your application whether you will require work authorization support.";
const EEO = "We are an equal opportunity employer.";

const DA = "Build and maintain dashboards in Tableau and Power BI. Write complex SQL against Snowflake. Use Python (pandas) for ad hoc analysis and automation. Partner with cross-functional stakeholders to define KPIs and improve data quality.";
const BA = "Gather business requirements, write user stories in Jira, map processes and support user acceptance testing. Strong SQL and Excel; experience with stakeholder management.";
const BI = "Own the BI layer: data modeling in dbt, Looker dashboards, and self-service reporting. Advanced SQL required; Python is a plus. Drive data governance.";
const PA = "Design and analyze A/B tests, define product metrics and funnels, and use SQL and Python to generate insights for product managers. Familiarity with experimentation and statistics.";
const FA = "Build financial models, forecasts and budget variance analysis. Advanced Excel, SQL a plus. Partner with FP&A leadership on reporting.";
const OA = "Analyze operations data, build KPI reporting in Power BI, and lead process improvement projects. SQL and Excel required; Python preferred.";

const T: Tpl[] = [
  { id: "nw-101", title: "Data Analyst", company: "Northwind Mutual Insurance", location: "Columbus, OH", ageMin: 6, dept: "Data & Analytics", workplace: "Hybrid", salary: [78000, 98000], body: [DA, "Bachelor's degree in a quantitative field required; Master's preferred.", "2+ years of experience in data analysis.", SPONSOR_YES], alsoOnBoard: true },
  { id: "nw-102", title: "Claims Analyst", company: "Northwind Mutual Insurance", location: "Columbus, OH", ageMin: 30, dept: "Claims", body: ["Review and adjudicate claims files.", "High school diploma required."] },
  { id: "nw-103", title: "Business Intelligence Analyst II", company: "Northwind Mutual Insurance", location: "Remote - US", ageMin: 140, dept: "Enterprise Data", workplace: "Remote", salary: [90000, 115000], body: [BI, "Bachelor's degree required.", "3+ years of BI experience.", SPONSOR_AMBIG] },
  { id: "cl-201", title: "Supply Chain Analyst", company: "Contoso Freight & Logistics", location: "Memphis, TN", ageMin: 45, dept: "Operations", workplace: "Onsite", salary: [68000, 85000], body: [OA, "Bachelor's degree in supply chain, business or related field.", "1+ years of experience.", SPONSOR_NO], alsoOnBoard: true },
  { id: "cl-202", title: "Transportation Data Analyst", company: "Contoso Freight & Logistics", location: "Dallas, TX", ageMin: 60 * 20, dept: "Network Planning", workplace: "Hybrid", body: [DA, "Bachelor's or Master's degree in analytics, engineering or CS.", "0-2 years of experience.", EEO] },
  { id: "fh-301", title: "Healthcare Data Analyst", company: "Fabrikam Health System", location: "Charlotte, NC", ageMin: 12, dept: "Population Health Analytics", workplace: "Hybrid", salary: [72000, 94000], body: [DA, "Master's degree in health informatics, computer science or related field preferred; Bachelor's required.", "1+ years of experience with healthcare data.", SPONSOR_YES], alsoOnBoard: true },
  { id: "fh-302", title: "Clinical Analyst", company: "Fabrikam Health System", location: "Charlotte, NC", ageMin: 200, dept: "Nursing Informatics", body: ["RN license required. Support Epic clinical workflows."] },
  { id: "fh-303", title: "Laboratory Analyst", company: "Fabrikam Health System", location: "Charlotte, NC", ageMin: 300, dept: "Lab", body: ["Perform chemical testing in the laboratory. Bachelor's in chemistry."] },
  { id: "tb-401", title: "Risk Analyst, Credit Models", company: "Tailspin National Bank", location: "Charlotte, NC", ageMin: 90, dept: "Risk Management", workplace: "Hybrid", salary: [95000, 125000], body: ["Develop and monitor credit risk models using Python and SQL. Statistics and regression experience.", "Master's degree in a quantitative field preferred.", "2+ years of experience.", SPONSOR_NO] },
  { id: "tb-402", title: "Financial Analyst - FP&A", company: "Tailspin National Bank", location: "New York, NY", ageMin: 60 * 26, dept: "Finance", workplace: "Onsite", salary: [85000, 110000], body: [FA, "Bachelor's degree in finance or accounting.", "2-4 years of experience.", SPONSOR_AMBIG] },
  { id: "tb-403", title: "Business Analyst, Digital Banking", company: "Tailspin National Bank", location: "Charlotte, NC", ageMin: 60 * 50, dept: "Technology", workplace: "Hybrid", salary: [88000, 112000], body: [BA, "Bachelor's degree required.", "3+ years of experience as a business analyst.", SPONSOR_YES] },
  { id: "ws-501", title: "Product Analyst", company: "Woodgrove Software", location: "Remote, United States", ageMin: 3, dept: "Product Analytics", workplace: "Remote", salary: [110000, 140000], body: [PA, "Bachelor's degree in a quantitative field; MS a plus.", "2+ years of experience in product analytics.", "We sponsor H-1B visas for this role."], alsoOnBoard: true },
  { id: "ws-502", title: "Senior Data Analyst", company: "Woodgrove Software", location: "Seattle, WA", ageMin: 60 * 5, dept: "Data", workplace: "Hybrid", salary: [140000, 170000], body: [DA, "Bachelor's degree required.", "6+ years of experience.", EEO] },
  { id: "ws-503", title: "Analytics Engineer", company: "Woodgrove Software", location: "Seattle, WA", ageMin: 60 * 30, dept: "Data", workplace: "Hybrid", body: [BI, "3+ years of experience.", EEO] },
  { id: "aw-601", title: "Operations Analyst", company: "Adventure Works Manufacturing", location: "Milwaukee, WI", ageMin: 25, dept: "Plant Operations", workplace: "Onsite", salary: [65000, 82000], body: [OA, "Bachelor's degree in engineering, business or related.", "1+ years of experience.", EEO] },
  { id: "aw-602", title: "Pricing Analyst", company: "Adventure Works Manufacturing", location: "Milwaukee, WI", ageMin: 60 * 70, dept: "Commercial Finance", body: [FA, "Bachelor's degree required.", "1-3 years of experience.", SPONSOR_NO] },
  { id: "lt-701", title: "Systems Analyst - ERP", company: "Litware Energy", location: "Houston, TX", ageMin: 60 * 9, dept: "IT", workplace: "Hybrid", salary: [90000, 120000], body: ["Configure SAP modules, write SQL for integrations and support system testing. Gather requirements from business users.", "Bachelor's degree in CS or IS.", "2+ years of experience.", SPONSOR_YES] },
  { id: "lt-702", title: "Marketing Analyst", company: "Litware Energy", location: "Houston, TX", ageMin: 60 * 100, dept: "Marketing", body: ["Analyze campaign performance and attribution with Google Analytics and SQL; build Tableau reports.", "Bachelor's degree.", "1+ years of experience.", EEO] },
  { id: "pt-801", title: "Workforce Analyst", company: "Proseware Telecom", location: "Denver, CO", ageMin: 60 * 2, dept: "Workforce Management", workplace: "Hybrid", salary: [70000, 88000], body: ["Forecast call volumes and staffing, build Excel and Power BI reporting, SQL a plus.", "Bachelor's degree.", "1+ years of experience.", EEO] },
  { id: "pt-802", title: "Revenue Analyst", company: "Proseware Telecom", location: "Remote - US", ageMin: 60 * 6, dept: "Finance", workplace: "Remote", salary: [80000, 100000], body: [FA, "Bachelor's degree in finance or economics.", "2+ years of experience.", SPONSOR_AMBIG] },
  { id: "ac-901", title: "Strategy Analyst", company: "Alpine Ski House Retail", location: "Minneapolis, MN", ageMin: 60 * 11, dept: "Corporate Strategy", workplace: "Hybrid", body: ["Market sizing, competitive analysis and business cases. Excel, SQL and PowerPoint.", "Bachelor's degree; MBA or Master's preferred.", "1-2 years of experience.", EEO] },
  { id: "ac-902", title: "Reporting Analyst", company: "Alpine Ski House Retail", location: "Minneapolis, MN", ageMin: 60 * 140, dept: "Merchandising", body: ["Maintain weekly sales reporting in Excel and Tableau, automate with SQL and VBA.", "Bachelor's degree.", "0-2 years of experience.", EEO] },
  { id: "bu-951", title: "Research Analyst", company: "Blue Yonder University", location: "Ann Arbor, MI", ageMin: 60 * 40, dept: "Institutional Research", body: ["Survey research, statistics in R and SQL, enrollment reporting.", "Master's degree preferred.", "1+ years of experience.", EEO] },
  { id: "ig-1", title: "Data Analyst (W2 Contract)", company: "Insight Global", location: "Atlanta, GA", ageMin: 15, dept: "", body: ["Our client, a Fortune 500 bank, is looking for a Data Analyst. 12 month contract, W2 only.", DA] },
  { id: "ap-1", title: "Business Analyst", company: "Apex Talent Solutions LLC", location: "Remote", ageMin: 50, dept: "", body: ["On behalf of our end client we are hiring a Business Analyst. C2C and W2 accepted.", BA] },
  { id: "gr-1", title: "Graduate Data Analyst", company: "Graphic Design Institute", location: "Phoenix, AZ", ageMin: 60 * 8, dept: "Analytics", workplace: "Onsite", body: [DA, "Recent graduate with a Bachelor's or Master's degree.", "0-1 years of experience.", "This position is not eligible for visa sponsorship."] },
  { id: "ms-1", title: "Data Analyst", company: "Margie's Travel", location: "Toronto, Ontario, Canada", ageMin: 70, dept: "Data", body: [DA, "Bachelor's degree.", EEO] },
];

function slug(s: string) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""); }

function rotating(now: Date): Tpl[] {
  // One "fresh" posting every 20 minutes so the 15-minute filter and alerts have something to show.
  const slot = Math.floor(now.getTime() / (20 * 60000));
  const titles = ["Data Analyst I", "Business Intelligence Analyst", "Product Analyst", "Business Systems Analyst", "Reporting Analyst"];
  const companies = ["Northwind Mutual Insurance", "Fabrikam Health System", "Proseware Telecom", "Litware Energy", "Contoso Freight & Logistics"];
  const out: Tpl[] = [];
  for (let k = 0; k < 3; k++) {
    const s = slot - k;
    out.push({ id: `rot-${s}`, title: titles[s % titles.length], company: companies[s % companies.length], location: "Remote - US", ageMin: (now.getTime() - s * 20 * 60000) / 60000, dept: "Analytics", workplace: "Remote", salary: [75000, 95000],
      body: [DA, "Bachelor's degree required, Master's preferred.", "1+ years of experience.", s % 2 ? SPONSOR_YES : EEO] });
  }
  return out;
}

function toPosting(t: Tpl, now: Date, board: boolean): NormalizedPosting {
  const careersUrl = `https://careers.${slug(t.company)}.example.com/jobs/${t.id}`;
  return {
    externalId: board ? `board-${t.id}` : t.id,
    title: board ? `${t.title}${t.workplace ? ` (${t.workplace})` : ""}` : t.title,
    companyName: t.company,
    location: t.location,
    workplaceExplicit: t.workplace ?? null,
    department: t.dept || null,
    employmentType: "Full-time",
    descriptionText: (board ? t.body.slice(0, 2) : t.body).join("\n\n"),
    url: board ? `https://jobs.mockboard.example.com/view/${t.id}?utm_source=feed&ref=abc` : careersUrl,
    applyUrl: board ? careersUrl + "?utm_source=mockboard" : careersUrl,
    postedAt: new Date(now.getTime() - t.ageMin * 60000),
    postedAtAccuracy: "exact",
    salary: t.salary ? { min: t.salary[0], max: t.salary[1], currency: "USD", interval: "YEAR" } : null,
    isCompanyCareerPage: !board,
    raw: { mock: true, id: t.id },
  };
}

// Anchor: mock postings' ages are relative to the first time the process loads, so
// repeated refreshes don't keep resetting "posted 6 minutes ago".
const ANCHOR = new Date();

export const mockCareers: Connector = {
  key: "mock-careers", name: "Demo data: employer career pages", kind: "MOCK", available: true, requiresCredentials: false, requiredEnv: [],
  defaultIntervalSec: 300, rateLimitPerMin: 600, timestampAccuracy: "exact", usesTargets: false, snapshot: true,
  limitations: "Fictional companies for demos and tests. Disable in production.", accessRequirements: "None.",
  async fetch(_t, ctx) {
    return [...T.map((t) => toPosting(t, ANCHOR, false)), ...rotating(ctx.now).map((t) => toPosting(t, ctx.now, false))];
  },
};

export const mockBoard: Connector = {
  key: "mock-board", name: "Demo data: job board duplicates", kind: "MOCK", available: true, requiresCredentials: false, requiredEnv: [],
  defaultIntervalSec: 300, rateLimitPerMin: 600, timestampAccuracy: "exact", usesTargets: false, snapshot: true,
  limitations: "Re-lists some demo postings with tracking URLs and altered titles to exercise deduplication.", accessRequirements: "None.",
  async fetch() {
    return T.filter((t) => t.alsoOnBoard).map((t) => toPosting(t, ANCHOR, true));
  },
};
