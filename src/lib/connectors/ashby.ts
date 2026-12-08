import { htmlToText } from "../normalize";
import type { Connector, NormalizedPosting } from "./types";

interface AshbyJob {
  id: string;
  title: string;
  department?: string;
  team?: string;
  employmentType?: string;
  location?: string;
  secondaryLocations?: { location: string }[];
  isRemote?: boolean;
  workplaceType?: string;
  isListed?: boolean;
  publishedAt?: string;
  jobUrl: string;
  applyUrl?: string;
  descriptionPlain?: string;
  descriptionHtml?: string;
  address?: { postalAddress?: { addressCountry?: string; addressRegion?: string; addressLocality?: string } };
  compensation?: { summaryComponents?: { compensationType: string; interval: string; currencyCode: string; minValue: number | null; maxValue: number | null }[] };
}

export const ashby: Connector = {
  key: "ashby",
  name: "Ashby job boards",
  kind: "ATS",
  available: true,
  requiresCredentials: false,
  requiredEnv: [],
  defaultIntervalSec: 600,
  rateLimitPerMin: 60,
  timestampAccuracy: "exact",
  usesTargets: true,
  snapshot: true,
  limitations: "Only companies whose Ashby job board name is configured. Compensation only when the employer publishes it.",
  accessRequirements: "None. Public Job Posting API (api.ashbyhq.com/posting-api/job-board/{name}).",
  docsUrl: "https://developers.ashbyhq.com/docs/public-job-posting-api",
  async fetch(board, ctx) {
    if (!board) throw new Error("ashby needs a job board name");
    const data = await ctx.http<{ jobs: AshbyJob[] }>(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(board)}?includeCompensation=true`);
    const out: NormalizedPosting[] = [];
    for (const j of data.jobs ?? []) {
      if (j.isListed === false || !ctx.titlePrefilter(j.title)) continue;
      const sal = j.compensation?.summaryComponents?.find((c) => c.compensationType === "Salary" && c.minValue && c.maxValue);
      const locs = [j.location, ...(j.secondaryLocations ?? []).map((s) => s.location)].filter(Boolean).join("; ");
      out.push({
        externalId: j.id,
        title: j.title.trim(),
        companyName: board,
        location: locs,
        countryHint: j.address?.postalAddress?.addressCountry ?? null,
        isRemote: j.isRemote ?? null,
        workplaceExplicit: j.workplaceType ?? null,
        department: j.department ?? j.team ?? null,
        employmentType: j.employmentType ?? null,
        descriptionText: j.descriptionPlain ?? htmlToText(j.descriptionHtml ?? ""),
        url: j.jobUrl,
        applyUrl: j.applyUrl ?? j.jobUrl,
        postedAt: j.publishedAt ? new Date(j.publishedAt) : null,
        postedAtAccuracy: "exact",
        salary: sal ? { min: sal.minValue!, max: sal.maxValue!, currency: sal.currencyCode || "USD", interval: /hour/i.test(sal.interval) ? "HOUR" : "YEAR" } : null,
        isCompanyCareerPage: true,
        raw: { id: j.id, publishedAt: j.publishedAt, workplaceType: j.workplaceType, department: j.department },
      });
    }
    return out;
  },
};
