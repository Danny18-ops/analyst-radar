// Field extraction from plain-text job descriptions. Heuristic, so every result is
// stored with provenance "extracted:description".

export const SKILL_DICTIONARY: Record<string, { category: string; aliases: string[] }> = {
  SQL: { category: "data", aliases: ["sql", "t-sql", "pl/sql", "postgresql", "mysql", "sql server", "snowflake sql", "bigquery sql"] },
  Python: { category: "programming", aliases: ["python", "pandas", "numpy"] },
  R: { category: "programming", aliases: ["/\\bR\\b(?! &)/", "rstudio", "tidyverse"] },
  Excel: { category: "tools", aliases: ["excel", "vlookup", "pivot table", "spreadsheets"] },
  Tableau: { category: "bi", aliases: ["tableau"] },
  "Power BI": { category: "bi", aliases: ["power bi", "powerbi", "dax"] },
  Looker: { category: "bi", aliases: ["looker", "lookml"] },
  "Data visualization": { category: "bi", aliases: ["data visualization", "visualization", "dashboards", "dashboard"] },
  Reporting: { category: "bi", aliases: ["reporting", "reports"] },
  Snowflake: { category: "data", aliases: ["snowflake"] },
  BigQuery: { category: "data", aliases: ["bigquery"] },
  Redshift: { category: "data", aliases: ["redshift"] },
  Databricks: { category: "data", aliases: ["databricks"] },
  dbt: { category: "data", aliases: ["/\\bdbt\\b/"] },
  ETL: { category: "data", aliases: ["etl", "elt", "data pipeline"] },
  "Data modeling": { category: "data", aliases: ["data modeling", "data modelling", "dimensional model"] },
  "Data quality": { category: "data", aliases: ["data quality", "data governance", "data validation"] },
  Statistics: { category: "analytics", aliases: ["statistic", "regression", "hypothesis testing"] },
  "A/B testing": { category: "analytics", aliases: ["a/b test", "ab test", "experimentation", "experiment design"] },
  "Machine learning": { category: "ai", aliases: ["machine learning", "/\\bml\\b/", "predictive model"] },
  "AI / LLMs": { category: "ai", aliases: ["generative ai", "/\\bllms?\\b/", "artificial intelligence", "/\\bgenai\\b/", "/\\bai\\b/"] },
  "Requirements gathering": { category: "business", aliases: ["requirements gathering", "business requirements", "requirements documentation", "user stories", "brd"] },
  "Process improvement": { category: "business", aliases: ["process improvement", "process mapping", "lean", "six sigma"] },
  "Stakeholder management": { category: "business", aliases: ["stakeholder"] },
  "Financial modeling": { category: "finance", aliases: ["financial model", "fp&a", "forecasting", "budgeting", "variance analysis"] },
  Jira: { category: "tools", aliases: ["jira", "confluence"] },
  Salesforce: { category: "tools", aliases: ["salesforce", "sfdc"] },
  SAP: { category: "tools", aliases: ["/\\bsap\\b/"] },
  "Google Analytics": { category: "analytics", aliases: ["google analytics", "ga4"] },
  Agile: { category: "business", aliases: ["agile", "scrum"] },
  AWS: { category: "cloud", aliases: ["/\\baws\\b/", "amazon web services"] },
  Azure: { category: "cloud", aliases: ["azure"] },
  Alteryx: { category: "tools", aliases: ["alteryx"] },
  SAS: { category: "programming", aliases: ["/\\bsas\\b/"] },
  VBA: { category: "programming", aliases: ["/\\bvba\\b/", "macros"] },
};

function aliasHit(alias: string, text: string, lower: string): boolean {
  if (alias.startsWith("/")) {
    const last = alias.lastIndexOf("/");
    return new RegExp(alias.slice(1, last), alias.slice(last + 1) || "").test(text) || new RegExp(alias.slice(1, last), "i").test(lower);
  }
  return new RegExp(`(^|[^a-z])${alias.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}`, "i").test(lower);
}

export function extractSkills(text: string): string[] {
  const lower = text.toLowerCase();
  return Object.entries(SKILL_DICTIONARY)
    .filter(([, v]) => v.aliases.some((a) => aliasHit(a, text, lower)))
    .map(([k]) => k);
}

export type Degree = "HIGH_SCHOOL" | "ASSOCIATE" | "BACHELORS" | "MASTERS" | "PHD";
export const DEGREE_RANK: Record<Degree, number> = { HIGH_SCHOOL: 0, ASSOCIATE: 1, BACHELORS: 2, MASTERS: 3, PHD: 4 };

/** Minimum degree the posting requires (lowest one mentioned as acceptable). */
export function extractDegree(text: string): { degree: Degree | null; snippet: string | null; preferredHigher: boolean } {
  const t = text.toLowerCase();
  const found: Degree[] = [];
  if (/\b(bachelor|b\.?s\.?\b|b\.?a\.?\b|undergraduate degree|4[- ]year degree|college degree)/.test(t)) found.push("BACHELORS");
  if (/\b(master|m\.?s\.?\b|mba|graduate degree|advanced degree)/.test(t)) found.push("MASTERS");
  if (/\b(ph\.?d|doctorate|doctoral)/.test(t)) found.push("PHD");
  if (/\bassociate['’]?s? degree\b/.test(t)) found.push("ASSOCIATE");
  if (/\bhigh school|ged\b/.test(t)) found.push("HIGH_SCHOOL");
  if (!found.length) return { degree: null, snippet: null, preferredHigher: false };
  const min = found.sort((a, b) => DEGREE_RANK[a] - DEGREE_RANK[b])[0];
  const m = /[^.\n]*(bachelor|master|ph\.?d|degree)[^.\n]*/i.exec(text);
  return { degree: min, snippet: m ? m[0].trim().slice(0, 240) : null, preferredHigher: found.length > 1 };
}

const WORD_NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

export function extractYears(text: string): { min: number | null; max: number | null; snippet: string | null } {
  const re = /(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*(\d{1,2})\s*)?\+?\s*years?(?:['’]s)?\s+(?:of\s+)?(?:[a-z/&,\- ]{0,40}?)?(experience|exp\b|working)/gi;
  let best: { min: number; max: number | null; snippet: string } | null = null;
  for (const m of text.matchAll(re)) {
    const a = WORD_NUM[m[1].toLowerCase()] ?? Number(m[1]);
    const b = m[2] ? Number(m[2]) : null;
    if (a > 20) continue;
    if (!best || a < best.min) best = { min: a, max: b, snippet: m[0] };
  }
  return best ? { min: best.min, max: best.max, snippet: best.snippet } : { min: null, max: null, snippet: null };
}

export function extractExperienceLevel(title: string, minYears: number | null): string {
  const t = title.toLowerCase();
  if (/\b(intern|internship)\b/.test(t)) return "Internship";
  if (/\b(principal|staff|director|head|vp|manager)\b/.test(t)) return "Senior / Lead";
  if (/\b(senior|sr\.?|lead|iii|iv)\b/.test(t)) return "Senior";
  if (/\b(junior|jr\.?|entry|associate|new grad|graduate|i)\b/.test(t) && !/\bii\b/.test(t)) return "Entry level";
  if (minYears == null) return "Not specified";
  if (minYears <= 1) return "Entry level";
  if (minYears <= 4) return "Mid level";
  return "Senior";
}

export function extractSalary(text: string): { min: number; max: number; currency: string; interval: string; snippet: string } | null {
  const re = /\$\s?(\d{2,3}(?:,\d{3})+|\d{2,3}(?:\.\d+)?\s?[kK])\s*(?:-|–|to)\s*\$?\s?(\d{2,3}(?:,\d{3})+|\d{2,3}(?:\.\d+)?\s?[kK])(?:\s*(?:USD))?(\s*(?:per|\/|a)\s*(hour|hr|year|yr|annum|annually))?/;
  const m = re.exec(text);
  if (!m) return null;
  const parse = (s: string) => (/k$/i.test(s.trim()) ? Math.round(parseFloat(s) * 1000) : Number(s.replace(/,/g, "")));
  const min = parse(m[1]);
  const max = parse(m[2]);
  if (!min || !max || max < min) return null;
  const hourly = m[4] && /h/i.test(m[4]);
  return { min, max, currency: "USD", interval: hourly ? "HOUR" : "YEAR", snippet: m[0] };
}

export function annualize(amount: number | null | undefined, interval?: string | null): number | null {
  if (amount == null) return null;
  return interval && /hour/i.test(interval) ? Math.round(amount * 2080) : amount;
}

export function extractDeadline(text: string): Date | null {
  const m = /(?:apply by|application deadline|applications close|closing date|deadline)[:\s]+([A-Z][a-z]+\.? \d{1,2},? \d{4}|\d{1,2}\/\d{1,2}\/\d{2,4})/i.exec(text);
  if (!m) return null;
  const d = new Date(m[1]);
  return isNaN(d.getTime()) ? null : d;
}

export function extractQualifications(text: string): string[] {
  const lines = text.split(/\n/).map((l) => l.replace(/^[•\-*\s]+/, "").trim()).filter((l) => l.length > 15 && l.length < 260);
  const qual = lines.filter((l) => /\b(experience|degree|proficien|knowledge of|ability to|familiarity|required|must have|skilled in|expertise)\b/i.test(l));
  return [...new Set(qual)].slice(0, 8);
}

export function extractEmploymentType(text: string, explicit?: string | null): string {
  const s = `${explicit ?? ""} ${text}`.toLowerCase();
  if (/\b(intern|internship)\b/.test(explicit?.toLowerCase() ?? "")) return "Internship";
  if (/\bcontract\b|\btemporary\b|\btemp\b/.test(explicit?.toLowerCase() ?? "")) return "Contract";
  if (/full[- ]?time|fulltime|regular/.test(s)) return "Full-time";
  if (/part[- ]?time/.test(explicit?.toLowerCase() ?? "")) return "Part-time";
  if (/\bcontract(or)?\b.*\b(months?|duration)\b/.test(s)) return "Contract";
  return "Full-time (assumed)";
}

/** Resume keywords: skills + recurring domain nouns worth mirroring in a resume. */
export function extractResumeKeywords(text: string, skills: string[]): string[] {
  const domain = ["dashboard", "kpi", "stakeholder", "data quality", "forecast", "a/b test", "ad hoc analysis", "root cause", "automation", "data governance", "metrics", "insights", "data storytelling", "cross-functional", "process improvement", "requirements", "user acceptance testing", "data warehouse", "self-service", "segmentation", "cohort", "attribution", "retention", "churn", "pricing", "budget", "variance"];
  const lower = text.toLowerCase();
  return [...new Set([...skills, ...domain.filter((d) => lower.includes(d))])].slice(0, 20);
}
