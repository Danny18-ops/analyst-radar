// Analyst role classification. Configurable through RoleCategory rows; these are the defaults.

export interface RoleCategoryConfig {
  name: string;
  priority: number; // 0-100
  enabled: boolean;
  titlePatterns: string[]; // substring (case-insensitive) or /regex/
  keywords: string[];
}

export const DEFAULT_CATEGORIES: RoleCategoryConfig[] = [
  { name: "Data Analyst", priority: 100, enabled: true, titlePatterns: ["data analyst", "analytics analyst", "data & analytics analyst", "data and analytics analyst", "/\\banalyst,? data\\b/", "data insights analyst", "data quality analyst"], keywords: ["sql", "python", "tableau", "power bi", "dashboard", "data visualization", "etl", "statistics"] },
  { name: "Business Intelligence Analyst", priority: 95, enabled: true, titlePatterns: ["business intelligence", "/\\bbi analyst\\b/", "/\\bbi developer\\b/", "reporting & analytics", "insights analyst"], keywords: ["power bi", "tableau", "looker", "sql", "data warehouse", "dashboard", "dax"] },
  { name: "Product Analyst", priority: 95, enabled: true, titlePatterns: ["product analyst", "product data analyst", "growth analyst", "product analytics"], keywords: ["a/b test", "experimentation", "funnel", "sql", "product metrics", "amplitude", "mixpanel"] },
  { name: "Business Analyst", priority: 90, enabled: true, titlePatterns: ["business analyst", "business systems analyst", "business process analyst", "business data analyst"], keywords: ["requirements", "stakeholder", "process", "user stories", "sql", "jira", "uat"] },
  { name: "Technical Business Analyst", priority: 85, enabled: true, titlePatterns: ["technical business analyst", "technical analyst", "it business analyst", "technology analyst", "application analyst"], keywords: ["api", "requirements", "sql", "integration", "system"] },
  { name: "Systems Analyst", priority: 80, enabled: true, titlePatterns: ["systems analyst", "system analyst", "it analyst", "erp analyst", "salesforce analyst", "crm analyst", "hris analyst"], keywords: ["system", "integration", "erp", "sql", "configuration"] },
  { name: "Analytics Engineer / Analytics Consultant", priority: 80, enabled: true, titlePatterns: ["analytics consultant", "analytics engineer", "analytics specialist", "decision scientist", "data analytics associate", "analytics associate", "analytics manager"], keywords: ["dbt", "sql", "python", "modeling", "analytics"] },
  { name: "Reporting Analyst", priority: 80, enabled: true, titlePatterns: ["reporting analyst", "report analyst", "mis analyst", "reporting specialist"], keywords: ["report", "excel", "sql", "dashboard"] },
  { name: "Operations Analyst", priority: 75, enabled: true, titlePatterns: ["operations analyst", "business operations analyst", "supply chain analyst", "logistics analyst", "planning analyst", "inventory analyst", "procurement analyst", "sales operations analyst", "revenue operations analyst", "people analytics", "workforce analyst", "workforce management analyst", "capacity analyst", "demand planning analyst", "fulfillment analyst", "transportation analyst"], keywords: ["operations", "process improvement", "sql", "excel", "forecast", "kpi"] },
  { name: "Financial Analyst", priority: 70, enabled: true, titlePatterns: ["financial analyst", "finance analyst", "fp&a", "fp and a", "revenue analyst", "pricing analyst", "budget analyst", "investment analyst", "treasury analyst", "credit analyst", "cost analyst", "commercial analyst"], keywords: ["financial model", "forecast", "budget", "excel", "variance", "sql"] },
  { name: "Marketing Analyst", priority: 70, enabled: true, titlePatterns: ["marketing analyst", "marketing analytics", "digital analyst", "web analyst", "customer insights analyst", "crm analytics", "media analyst", "consumer insights analyst"], keywords: ["campaign", "attribution", "google analytics", "sql", "segmentation"] },
  { name: "Risk Analyst", priority: 65, enabled: true, titlePatterns: ["risk analyst", "fraud analyst", "compliance analyst", "credit risk analyst", "model risk analyst", "quantitative analyst"], keywords: ["risk", "model", "sql", "python", "fraud", "regulatory"] },
  { name: "Strategy Analyst", priority: 65, enabled: true, titlePatterns: ["strategy analyst", "strategy & operations analyst", "strategy and operations analyst", "business strategy analyst", "corporate strategy analyst", "strategic analyst", "bizops analyst", "biz ops analyst"], keywords: ["strategy", "market", "analysis", "excel", "sql"] },
  { name: "Research Analyst", priority: 55, enabled: true, titlePatterns: ["research analyst", "market research analyst", "data research analyst", "insights & research analyst"], keywords: ["research", "survey", "statistics", "market"] },
];

/** Titles that contain "analyst" but are usually out of scope. Users can opt back in via includedNicheTerms. */
export const DEFAULT_NEGATIVE_TERMS = [
  "laboratory", "lab analyst", "chemist", "chemical analyst", "claims analyst", "claims",
  "clinical", "medical coding", "coding analyst", "pharmacy", "security operations", "soc analyst",
  "cyber", "threat", "penetration", "malware", "vulnerability", "intelligence analyst (government)",
  "qc analyst", "quality control analyst", "microbiolog", "stability analyst", "payroll",
  "help desk", "service desk", "desktop support", "network analyst", "benefits analyst",
  "underwriting", "underwriter", "accounts payable", "collections", "loan processor", "paralegal",
];

/** Words that indicate the role is not an individual-contributor analyst role at all. */
const NON_ANALYST_TITLE = /\b(engineer(ing)? manager|director|vice president|vp|head of|chief|intern(ship)?|recruiter|sales representative|account executive|nurse|technician)\b/i;

export interface RoleClassification {
  category: string | null;
  relevance: number; // 0..1
  isRelevant: boolean;
  reasons: string[];
  excludedReason: string | null;
}

function matches(pattern: string, text: string): boolean {
  if (pattern.startsWith("/") && pattern.lastIndexOf("/") > 0) {
    const last = pattern.lastIndexOf("/");
    try { return new RegExp(pattern.slice(1, last), pattern.slice(last + 1) || "i").test(text); } catch { return false; }
  }
  return text.toLowerCase().includes(pattern.toLowerCase());
}

export function classifyRole(
  input: { title: string; description?: string; department?: string | null },
  opts: { categories?: RoleCategoryConfig[]; negativeTerms?: string[]; includedNicheTerms?: string[]; excludedTitleTerms?: string[] } = {},
): RoleClassification {
  const categories = (opts.categories ?? DEFAULT_CATEGORIES).filter((c) => c.enabled);
  const included = (opts.includedNicheTerms ?? []).map((t) => t.toLowerCase());
  const negatives = [...(opts.negativeTerms ?? DEFAULT_NEGATIVE_TERMS), ...(opts.excludedTitleTerms ?? [])]
    .filter((t) => !included.some((inc) => t.toLowerCase().includes(inc) || inc.includes(t.toLowerCase())));
  const title = input.title.trim();
  const tl = title.toLowerCase();
  const desc = (input.description ?? "").toLowerCase();
  const dept = (input.department ?? "").toLowerCase();
  const reasons: string[] = [];

  const neg = negatives.find((n) => tl.includes(n.toLowerCase()));
  if (neg) {
    return { category: null, relevance: 0, isRelevant: false, reasons: [], excludedReason: `Title contains excluded term "${neg}"` };
  }
  if (NON_ANALYST_TITLE.test(title) && !/analyst|analytics/i.test(title)) {
    return { category: null, relevance: 0, isRelevant: false, reasons: [], excludedReason: "Not an analyst title" };
  }

  // Pick the best category: title match is strongest, keyword density breaks ties.
  let best: { cat: RoleCategoryConfig; score: number; titleHit: boolean; kw: string[] } | null = null;
  for (const cat of categories) {
    const hits = cat.titlePatterns.filter((p) => matches(p, title));
    const titleHit = hits.length > 0;
    // Longer (more specific) pattern wins: "business systems analyst" beats "systems analyst".
    const specificity = titleHit ? Math.min(Math.max(...hits.map((h) => h.replace(/[\\/^$]|\\b/g, "").length)), 40) / 400 : 0;
    const kw = cat.keywords.filter((k) => desc.includes(k.toLowerCase()));
    const kwScore = Math.min(kw.length / Math.max(3, cat.keywords.length * 0.6), 1);
    const score = (titleHit ? 0.6 + specificity : 0) + 0.2 * kwScore + 0.1 * (cat.priority / 100);
    if (!best || score > best.score) best = { cat, score, titleHit, kw };
  }

  // Generic "analyst"/"analytics" title with strong data signals still counts.
  if (best && !best.titleHit) {
    const generic = /\banalyst\b|\banalytics\b/i.test(title);
    const dataSignals = ["sql", "python", "tableau", "power bi", "dashboard", "data", "reporting", "excel", "looker"].filter((k) => desc.includes(k));
    if (generic && dataSignals.length >= 3) {
      const relevance = Math.min(0.45 + dataSignals.length * 0.04, 0.65);
      reasons.push(`Generic analyst title with data signals: ${dataSignals.slice(0, 5).join(", ")}`);
      return { category: best.cat.name, relevance, isRelevant: true, reasons, excludedReason: null };
    }
    return { category: null, relevance: 0, isRelevant: false, reasons: [], excludedReason: generic ? "Analyst title without data/business signals" : "Title does not match any analyst category" };
  }
  if (!best) return { category: null, relevance: 0, isRelevant: false, reasons: [], excludedReason: "No categories enabled" };

  reasons.push(`Title matches "${best.cat.name}"`);
  if (best.kw.length) reasons.push(`Description mentions ${best.kw.slice(0, 6).join(", ")}`);
  if (/data|analytics|bi|insights|finance|strategy|operations|product/.test(dept)) reasons.push(`Department: ${input.department}`);
  const relevance = Math.min(1, best.score + (dept && /data|analytics|insights/.test(dept) ? 0.05 : 0));
  return { category: best.cat.name, relevance: Number(relevance.toFixed(3)), isRelevant: true, reasons, excludedReason: null };
}
