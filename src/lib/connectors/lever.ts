import type { Connector, NormalizedPosting } from "./types";

interface LeverPosting {
  id: string;
  text: string;
  createdAt: number;
  hostedUrl: string;
  applyUrl?: string;
  categories?: { location?: string; team?: string; department?: string; commitment?: string; allLocations?: string[] };
  country?: string;
  workplaceType?: string;
  descriptionPlain?: string;
  description?: string;
  lists?: { text: string; content: string }[];
  additionalPlain?: string;
  salaryRange?: { min: number; max: number; currency: string; interval: string };
  salaryDescriptionPlain?: string;
}

const stripHtml = (s: string) => s.replace(/<li>/g, "\n• ").replace(/<[^>]+>/g, " ").replace(/\s+\n/g, "\n").replace(/[ \t]+/g, " ").trim();

export const lever: Connector = {
  key: "lever",
  name: "Lever job postings",
  kind: "ATS",
  available: true,
  requiresCredentials: false,
  requiredEnv: [],
  defaultIntervalSec: 600,
  rateLimitPerMin: 60,
  timestampAccuracy: "exact",
  usesTargets: true,
  snapshot: true,
  limitations: "Only companies whose Lever site name is configured. createdAt is when the posting was created in Lever, which can precede publication.",
  accessRequirements: "None. Public Postings API (api.lever.co/v0/postings/{site}).",
  docsUrl: "https://github.com/lever/postings-api",
  async fetch(site, ctx) {
    if (!site) throw new Error("lever needs a site name");
    const data = await ctx.http<LeverPosting[]>(`https://api.lever.co/v0/postings/${encodeURIComponent(site)}?mode=json`);
    const out: NormalizedPosting[] = [];
    for (const p of data ?? []) {
      if (!ctx.titlePrefilter(p.text)) continue;
      const lists = (p.lists ?? []).map((l) => `${l.text}\n${stripHtml(l.content)}`).join("\n\n");
      const desc = [p.descriptionPlain ?? stripHtml(p.description ?? ""), lists, p.additionalPlain ?? "", p.salaryDescriptionPlain ?? ""].filter(Boolean).join("\n\n");
      const interval = p.salaryRange?.interval?.toLowerCase().includes("hour") ? "HOUR" : "YEAR";
      out.push({
        externalId: p.id,
        title: p.text.trim(),
        companyName: site,
        location: p.categories?.allLocations?.join("; ") || p.categories?.location || "",
        countryHint: p.country ?? null,
        workplaceExplicit: p.workplaceType ?? null,
        department: p.categories?.department ?? p.categories?.team ?? null,
        employmentType: p.categories?.commitment ?? null,
        descriptionText: desc,
        url: p.hostedUrl,
        applyUrl: p.applyUrl ?? p.hostedUrl,
        postedAt: p.createdAt ? new Date(p.createdAt) : null,
        postedAtAccuracy: "exact",
        salary: p.salaryRange?.min ? { min: p.salaryRange.min, max: p.salaryRange.max, currency: p.salaryRange.currency || "USD", interval } : null,
        isCompanyCareerPage: true,
        raw: { id: p.id, createdAt: p.createdAt, categories: p.categories, workplaceType: p.workplaceType },
      });
    }
    return out;
  },
};
