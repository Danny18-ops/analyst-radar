// Sources with no permitted, documented access path for a personal tool today.
// They are registered so coverage is visible on the Sources page, and so a real
// implementation can be dropped in without touching the rest of the system.
import { ConnectorUnavailableError, type Connector } from "./types";

function stub(meta: Omit<Connector, "fetch" | "available" | "usesTargets" | "requiredEnv" | "timestampAccuracy"> & Partial<Pick<Connector, "requiredEnv" | "usesTargets" | "timestampAccuracy">>): Connector {
  return {
    available: false,
    usesTargets: false,
    requiredEnv: [],
    timestampAccuracy: "none",
    ...meta,
    async fetch() {
      throw new ConnectorUnavailableError(`${meta.name} is not integrated: ${meta.accessRequirements}`);
    },
  };
}

export const stubs: Connector[] = [
  stub({ key: "linkedin", name: "LinkedIn Jobs", kind: "JOB_BOARD", requiresCredentials: true, defaultIntervalSec: 3600, rateLimitPerMin: 0,
    limitations: "LinkedIn does not offer a public job-search API to individuals. Its user agreement prohibits scraping and automated access.",
    accessRequirements: "Requires an approved LinkedIn partnership (Talent Solutions / Job Posting API partner program). Until then, use LinkedIn job alerts by email and paste interesting links into Saved jobs." }),
  stub({ key: "jobright", name: "Jobright", kind: "AGGREGATOR", requiresCredentials: true, defaultIntervalSec: 3600, rateLimitPerMin: 0,
    limitations: "No public API or feed found as of Dec 2026.",
    accessRequirements: "Needs an official API or export from Jobright. If they provide a CSV/JSON export or partner API key, implement fetch() here." }),
  stub({ key: "hiringcafe", name: "HiringCafe", kind: "AGGREGATOR", requiresCredentials: true, defaultIntervalSec: 3600, rateLimitPerMin: 0,
    limitations: "No documented public API. Most of its listings come from employer ATS boards already covered by Greenhouse/Lever/Ashby/SmartRecruiters connectors.",
    accessRequirements: "Needs written permission or a published API from HiringCafe." }),
  stub({ key: "tsenet", name: "TSenet", kind: "JOB_BOARD", requiresCredentials: true, defaultIntervalSec: 3600, rateLimitPerMin: 0,
    limitations: "No public API or RSS feed found.",
    accessRequirements: "Needs an official feed/API or member export from the operator." }),
  stub({ key: "workday", name: "Workday career sites", kind: "ATS", requiresCredentials: true, usesTargets: true, defaultIntervalSec: 1800, rateLimitPerMin: 0,
    limitations: "Workday has no public job-board API. Its career-site JSON endpoints are undocumented internal endpoints, so they are not used. Many large insurers, banks, hospitals and manufacturers use Workday, so this is the largest coverage gap.",
    accessRequirements: "Employer-granted Workday Recruiting API access, or an aggregator license that includes Workday postings. Meanwhile, add those companies' career pages under Companies and use their own job alerts." }),
  stub({ key: "icims", name: "iCIMS career sites", kind: "ATS", requiresCredentials: true, usesTargets: true, defaultIntervalSec: 1800, rateLimitPerMin: 0,
    limitations: "iCIMS job APIs are customer-only.",
    accessRequirements: "Employer-provided iCIMS Job Portal API credentials, or an XML job feed the employer publishes for syndication." }),
  stub({ key: "oracle", name: "Oracle Recruiting Cloud", kind: "ATS", requiresCredentials: true, usesTargets: true, defaultIntervalSec: 1800, rateLimitPerMin: 0,
    limitations: "No documented public API for candidate experience sites.",
    accessRequirements: "Employer-provided Oracle HCM REST credentials, or a published syndication feed." }),
  stub({ key: "pageup", name: "PageUp", kind: "ATS", requiresCredentials: true, usesTargets: true, defaultIntervalSec: 1800, rateLimitPerMin: 0,
    limitations: "No public API. Some PageUp sites publish RSS job feeds; enable per employer only where the feed is advertised on the career site.",
    accessRequirements: "Employer RSS feed URL (published on their careers page) or PageUp API credentials from the employer." }),
];
