import type { Connector, NormalizedPosting } from "./types";

interface SRListItem {
  id: string;
  name: string;
  releasedDate?: string;
  location?: { city?: string; region?: string; country?: string; remote?: boolean; hybrid?: boolean; fullLocation?: string };
  department?: { label?: string };
  typeOfEmployment?: { label?: string };
  experienceLevel?: { label?: string };
  company?: { name?: string; identifier?: string };
  ref?: string;
}
interface SRDetail extends SRListItem {
  postingUrl?: string;
  applyUrl?: string;
  jobAd?: { sections?: Record<string, { title?: string; text?: string }> };
}

const strip = (s = "") => s.replace(/<li>/g, "\n• ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/[ \t]+/g, " ").trim();

export const smartrecruiters: Connector = {
  key: "smartrecruiters",
  name: "SmartRecruiters postings",
  kind: "ATS",
  available: true,
  requiresCredentials: false,
  requiredEnv: [],
  defaultIntervalSec: 900,
  rateLimitPerMin: 30,
  timestampAccuracy: "exact",
  usesTargets: true,
  snapshot: true,
  limitations: "Only configured company identifiers. Descriptions require one extra request per analyst-titled posting, so refresh is slower.",
  accessRequirements: "None. Public Posting API (api.smartrecruiters.com/v1/companies/{id}/postings).",
  docsUrl: "https://developers.smartrecruiters.com/docs/posting-api",
  async fetch(company, ctx) {
    if (!company) throw new Error("smartrecruiters needs a company identifier");
    const out: NormalizedPosting[] = [];
    for (let offset = 0; offset < 1000; offset += 100) {
      const page = await ctx.http<{ content: SRListItem[]; totalFound: number }>(`https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(company)}/postings?limit=100&offset=${offset}&country=us`);
      for (const item of page.content ?? []) {
        if (!ctx.titlePrefilter(item.name)) continue;
        const d = await ctx.http<SRDetail>(`https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(company)}/postings/${item.id}`);
        const sections = d.jobAd?.sections ?? {};
        const desc = ["jobDescription", "qualifications", "additionalInformation", "companyDescription"].map((k) => strip(sections[k]?.text)).filter(Boolean).join("\n\n");
        const loc = item.location;
        out.push({
          externalId: item.id,
          title: item.name.trim(),
          companyName: item.company?.name ?? company,
          location: loc?.fullLocation ?? [loc?.city, loc?.region, loc?.country?.toUpperCase()].filter(Boolean).join(", "),
          countryHint: loc?.country ?? null,
          isRemote: loc?.remote ?? null,
          workplaceExplicit: loc?.hybrid ? "hybrid" : loc?.remote ? "remote" : null,
          department: item.department?.label ?? null,
          employmentType: item.typeOfEmployment?.label ?? null,
          descriptionText: desc,
          url: d.postingUrl ?? `https://jobs.smartrecruiters.com/${company}/${item.id}`,
          applyUrl: d.applyUrl ?? null,
          postedAt: item.releasedDate ? new Date(item.releasedDate) : null,
          postedAtAccuracy: "exact",
          isCompanyCareerPage: true,
          raw: { id: item.id, releasedDate: item.releasedDate, experienceLevel: item.experienceLevel?.label },
        });
      }
      if (offset + 100 >= (page.totalFound ?? 0)) break;
    }
    return out;
  },
};
