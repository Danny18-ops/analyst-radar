import { htmlToText } from "../normalize";
import type { Connector, NormalizedPosting } from "./types";

interface GHJob {
  id: number;
  title: string;
  updated_at: string;
  first_published?: string;
  absolute_url: string;
  location?: { name?: string };
  content?: string;
  departments?: { name: string }[];
  offices?: { name: string; location?: string }[];
  company_name?: string;
  application_deadline?: string | null;
  metadata?: { name: string; value: unknown }[] | null;
}

export const greenhouse: Connector = {
  key: "greenhouse",
  name: "Greenhouse job boards",
  kind: "ATS",
  available: true,
  requiresCredentials: false,
  requiredEnv: [],
  defaultIntervalSec: 600,
  rateLimitPerMin: 60,
  timestampAccuracy: "exact",
  usesTargets: true,
  snapshot: true,
  limitations: "Only companies whose public Greenhouse board token is configured. Uses first_published when present, otherwise updated_at (approximate). Salary only when the employer adds it to the description.",
  accessRequirements: "None. Public Job Board API (boards-api.greenhouse.io), no key needed for GET.",
  docsUrl: "https://developers.greenhouse.io/job-board.html",
  async fetch(token, ctx) {
    if (!token) throw new Error("greenhouse needs a board token");
    const data = await ctx.http<{ jobs: GHJob[]; meta?: { total: number } }>(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(token)}/jobs?content=true`);
    const out: NormalizedPosting[] = [];
    for (const j of data.jobs ?? []) {
      if (!ctx.titlePrefilter(j.title)) continue;
      const first = j.first_published ? new Date(j.first_published) : null;
      out.push({
        externalId: String(j.id),
        title: j.title.trim(),
        companyName: j.company_name || token,
        location: j.location?.name ?? j.offices?.map((o) => o.location || o.name).join("; ") ?? "",
        department: j.departments?.[0]?.name ?? null,
        descriptionText: htmlToText(j.content ?? ""),
        url: j.absolute_url,
        applyUrl: j.absolute_url,
        postedAt: first ?? (j.updated_at ? new Date(j.updated_at) : null),
        postedAtAccuracy: first ? "exact" : "approximate",
        deadline: j.application_deadline ? new Date(j.application_deadline) : null,
        isCompanyCareerPage: true,
        raw: { id: j.id, updated_at: j.updated_at, first_published: j.first_published, departments: j.departments, offices: j.offices },
      });
    }
    return out;
  },
};
