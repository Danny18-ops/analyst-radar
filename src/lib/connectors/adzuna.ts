import type { Connector, NormalizedPosting } from "./types";

interface AdzunaResult {
  id: string;
  title: string;
  description: string;
  created: string;
  redirect_url: string;
  company?: { display_name?: string };
  location?: { display_name?: string; area?: string[] };
  salary_min?: number;
  salary_max?: number;
  salary_is_predicted?: string;
  contract_time?: string;
  category?: { label?: string };
}

const QUERIES = ["data analyst", "business analyst", "business intelligence analyst", "product analyst", "financial analyst", "operations analyst", "systems analyst", "reporting analyst"];

export const adzuna: Connector = {
  key: "adzuna",
  name: "Adzuna (aggregator API)",
  kind: "AGGREGATOR",
  available: true,
  requiresCredentials: true,
  requiredEnv: ["ADZUNA_APP_ID", "ADZUNA_APP_KEY"],
  defaultIntervalSec: 3600, // 8 searches per run keeps a day of hourly runs inside the free-tier call quota
  rateLimitPerMin: 20,
  timestampAccuracy: "exact",
  usesTargets: false,
  limitations: "Descriptions are truncated snippets, so sponsorship and skill detection are weaker. Links go through Adzuna redirects; dedup links them to the employer posting when found. Free tier has a daily call quota.",
  accessRequirements: "Free developer account at developer.adzuna.com; set ADZUNA_APP_ID and ADZUNA_APP_KEY.",
  docsUrl: "https://developer.adzuna.com/docs/search",
  async fetch(_t, ctx) {
    const id = ctx.env.ADZUNA_APP_ID, key = ctx.env.ADZUNA_APP_KEY;
    if (!id || !key) throw new Error("ADZUNA_APP_ID / ADZUNA_APP_KEY not set");
    const out: NormalizedPosting[] = [];
    for (const q of QUERIES) {
      const url = `https://api.adzuna.com/v1/api/jobs/us/search/1?app_id=${id}&app_key=${key}&what_phrase=${encodeURIComponent(q)}&max_days_old=2&results_per_page=50&sort_by=date&full_time=1&content-type=application/json`;
      const data = await ctx.http<{ results: AdzunaResult[] }>(url);
      for (const r of data.results ?? []) {
        const predicted = r.salary_is_predicted === "1";
        out.push({
          externalId: String(r.id),
          title: r.title.replace(/<[^>]+>/g, "").trim(),
          companyName: r.company?.display_name ?? "Unknown",
          location: r.location?.display_name ?? "",
          countryHint: "US",
          employmentType: r.contract_time ?? null,
          descriptionText: r.description.replace(/<[^>]+>/g, ""),
          url: r.redirect_url,
          postedAt: r.created ? new Date(r.created) : null,
          postedAtAccuracy: "exact",
          salary: !predicted && r.salary_min && r.salary_max ? { min: Math.round(r.salary_min), max: Math.round(r.salary_max), currency: "USD", interval: "YEAR" } : null,
          isCompanyCareerPage: false,
          raw: { id: r.id, created: r.created, category: r.category?.label },
        });
      }
    }
    return out;
  },
};
