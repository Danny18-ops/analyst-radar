import type { FetchOpts } from "../http";

export interface NormalizedPosting {
  externalId: string;
  title: string;
  companyName: string;
  location: string;
  countryHint?: string | null;
  isRemote?: boolean | null;
  workplaceExplicit?: string | null;
  department?: string | null;
  employmentType?: string | null;
  descriptionText: string;
  url: string;
  applyUrl?: string | null;
  postedAt: Date | null;
  postedAtAccuracy: "exact" | "day" | "approximate" | "none";
  salary?: { min: number; max: number; currency: string; interval: string } | null;
  deadline?: Date | null;
  /** True when the URL is the employer's own career site / ATS board. */
  isCompanyCareerPage: boolean;
  raw?: unknown;
}

export interface ConnectorContext {
  http: <T>(url: string, extra?: Partial<FetchOpts>) => Promise<T>;
  env: Record<string, string | undefined>;
  /** Titles that obviously aren't analyst roles can be skipped before fetching details. */
  titlePrefilter: (title: string) => boolean;
  now: Date;
}

export interface ConnectorMeta {
  key: string;
  name: string;
  kind: "ATS" | "JOB_BOARD" | "AGGREGATOR" | "GOVERNMENT" | "MOCK";
  /** false = no permitted access path exists today; interface only. */
  available: boolean;
  requiresCredentials: boolean;
  requiredEnv: string[];
  defaultIntervalSec: number;
  rateLimitPerMin: number;
  timestampAccuracy: "exact" | "day" | "approximate" | "none";
  /** Whether the source needs per-company board tokens (SourceTarget rows). */
  usesTargets: boolean;
  /** true when each fetch returns the complete current set of postings (so missing = removed). */
  snapshot?: boolean;
  limitations: string;
  accessRequirements: string;
  docsUrl?: string;
}

export interface Connector extends ConnectorMeta {
  /** Fetch all postings for a board token (or the whole source when usesTargets=false). */
  fetch(target: string | null, ctx: ConnectorContext): Promise<NormalizedPosting[]>;
}

export class ConnectorUnavailableError extends Error {}

export const ANALYST_TITLE_PREFILTER = /analyst|analytics|insights|business intelligence|\bbi\b|reporting|data scien|decision scien|fp&a/i;
