import type { Connector, NormalizedPosting } from "./types";

interface USAItem {
  MatchedObjectId: string;
  MatchedObjectDescriptor: {
    PositionID: string;
    PositionTitle: string;
    PositionURI: string;
    ApplyURI?: string[];
    PositionLocationDisplay?: string;
    OrganizationName?: string;
    DepartmentName?: string;
    PublicationStartDate?: string;
    ApplicationCloseDate?: string;
    QualificationSummary?: string;
    PositionRemuneration?: { MinimumRange: string; MaximumRange: string; RateIntervalCode: string }[];
    PositionSchedule?: { Name: string }[];
    UserArea?: { Details?: { JobSummary?: string; WhoMayApply?: { Name?: string } } };
  };
}

export const usajobs: Connector = {
  key: "usajobs",
  name: "USAJOBS (federal government)",
  kind: "GOVERNMENT",
  available: true,
  requiresCredentials: true,
  requiredEnv: ["USAJOBS_API_KEY", "USAJOBS_USER_AGENT_EMAIL"],
  defaultIntervalSec: 3600,
  rateLimitPerMin: 10,
  timestampAccuracy: "day",
  usesTargets: false,
  limitations: "Publication date only (no time of day). Nearly all federal roles require US citizenship, so they are usually labelled 'No sponsorship'.",
  accessRequirements: "Free API key from developer.usajobs.gov; the API requires your email as the User-Agent.",
  docsUrl: "https://developer.usajobs.gov/",
  async fetch(_t, ctx) {
    const key = ctx.env.USAJOBS_API_KEY, email = ctx.env.USAJOBS_USER_AGENT_EMAIL;
    if (!key || !email) throw new Error("USAJOBS_API_KEY / USAJOBS_USER_AGENT_EMAIL not set");
    const data = await ctx.http<{ SearchResult: { SearchResultItems: USAItem[] } }>(
      "https://data.usajobs.gov/api/search?Keyword=analyst&ResultsPerPage=500&DatePosted=3&SortField=OpenDate&SortDirection=Desc",
      { headers: { "Authorization-Key": key, "User-Agent": email, Host: "data.usajobs.gov" } },
    );
    const out: NormalizedPosting[] = [];
    for (const it of data.SearchResult?.SearchResultItems ?? []) {
      const d = it.MatchedObjectDescriptor;
      if (!ctx.titlePrefilter(d.PositionTitle)) continue;
      const pay = d.PositionRemuneration?.[0];
      const who = d.UserArea?.Details?.WhoMayApply?.Name ?? "";
      out.push({
        externalId: d.PositionID || it.MatchedObjectId,
        title: d.PositionTitle,
        companyName: d.OrganizationName || d.DepartmentName || "US Federal Government",
        location: d.PositionLocationDisplay ?? "",
        countryHint: "US",
        department: d.DepartmentName ?? null,
        employmentType: d.PositionSchedule?.[0]?.Name ?? null,
        descriptionText: [d.UserArea?.Details?.JobSummary, d.QualificationSummary, who ? `Who may apply: ${who}` : "", "U.S. citizenship is required for most federal positions."].filter(Boolean).join("\n\n"),
        url: d.PositionURI,
        applyUrl: d.ApplyURI?.[0] ?? null,
        postedAt: d.PublicationStartDate ? new Date(d.PublicationStartDate) : null,
        postedAtAccuracy: "day",
        deadline: d.ApplicationCloseDate ? new Date(d.ApplicationCloseDate) : null,
        salary: pay ? { min: Math.round(Number(pay.MinimumRange)), max: Math.round(Number(pay.MaximumRange)), currency: "USD", interval: pay.RateIntervalCode === "PH" ? "HOUR" : "YEAR" } : null,
        isCompanyCareerPage: true,
        raw: { id: it.MatchedObjectId },
      });
    }
    return out;
  },
};
