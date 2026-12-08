// Pure analysis of a normalized posting: everything except DB lookups.
import { classifyRole, type RoleCategoryConfig } from "../classify/roles";
import { classifySponsorship, type SponsorshipResult } from "../classify/sponsorship";
import { detectStaffing, type StaffingResult } from "../classify/staffing";
import type { NormalizedPosting } from "../connectors/types";
import { dedupKey, minhash } from "../dedup";
import {
  extractDeadline, extractDegree, extractEmploymentType, extractExperienceLevel, extractQualifications,
  extractResumeKeywords, extractSalary, extractSkills, extractYears,
} from "../extract";
import { canonicalUrl, detectWorkplace, normalizeTitle, parseLocation } from "../normalize";

export interface ClassifierConfig {
  categories?: RoleCategoryConfig[];
  includedNicheTerms?: string[];
  excludedTitleTerms?: string[];
}

export interface AnalyzedPosting {
  posting: NormalizedPosting;
  companyName: string;
  title: string;
  normalizedTitle: string;
  dedupKey: string;
  canonicalUrl: string;
  canonicalApplyUrl: string | null;
  location: ReturnType<typeof parseLocation>;
  workplaceType: "REMOTE" | "HYBRID" | "ONSITE" | "UNKNOWN";
  employmentType: string;
  experienceLevel: string;
  role: ReturnType<typeof classifyRole>;
  staffing: StaffingResult;
  sponsorship: SponsorshipResult;
  skills: string[];
  degree: ReturnType<typeof extractDegree>;
  years: ReturnType<typeof extractYears>;
  salary: { min: number; max: number; currency: string; interval: string; fromText: boolean } | null;
  deadline: Date | null;
  qualifications: string[];
  resumeKeywords: string[];
  signature: string[];
  isRelevant: boolean;
  excludedReason: string | null;
}

export function analyzePosting(p: NormalizedPosting, cfg: ClassifierConfig = {}, companyIsStaffing?: { isStaffing: boolean; reason: string | null }): AnalyzedPosting {
  const text = p.descriptionText ?? "";
  const location = parseLocation(p.location, p.countryHint);
  const role = classifyRole({ title: p.title, description: text, department: p.department }, cfg);
  const staffing = companyIsStaffing?.isStaffing
    ? { isStaffing: true, confidence: 0.95, reason: companyIsStaffing.reason, signals: [] }
    : detectStaffing(p.companyName, text);
  const sponsorship = classifySponsorship(text);
  const skills = extractSkills(`${p.title}\n${text}`);
  const degree = extractDegree(text);
  const years = extractYears(text);
  const textSalary = p.salary ? null : extractSalary(text);
  const salary = p.salary ? { ...p.salary, fromText: false } : textSalary ? { ...textSalary, fromText: true } : null;
  const employmentType = extractEmploymentType(text, p.employmentType);

  let excludedReason: string | null = role.excludedReason;
  if (!excludedReason && staffing.isStaffing) excludedReason = staffing.reason;
  if (!excludedReason && !location.isUS) excludedReason = `Location not in the US (${p.location || "unknown"})`;
  if (!excludedReason && /internship|part-time|contract/i.test(employmentType) && !/assumed/.test(employmentType)) excludedReason = `Not a full-time role (${employmentType})`;

  return {
    posting: p,
    companyName: p.companyName,
    title: p.title,
    normalizedTitle: normalizeTitle(p.title),
    dedupKey: dedupKey(p.companyName, p.title, { ...location, raw: p.location }),
    canonicalUrl: canonicalUrl(p.url),
    canonicalApplyUrl: p.applyUrl ? canonicalUrl(p.applyUrl) : null,
    location,
    workplaceType: detectWorkplace(text, p.workplaceExplicit ?? (location.remote ? "remote" : null), p.isRemote),
    employmentType,
    experienceLevel: extractExperienceLevel(p.title, years.min),
    role,
    staffing,
    sponsorship,
    skills,
    degree,
    years,
    salary,
    deadline: p.deadline ?? extractDeadline(text),
    qualifications: extractQualifications(text),
    resumeKeywords: extractResumeKeywords(text, skills),
    signature: minhash(text),
    isRelevant: role.isRelevant && !excludedReason,
    excludedReason,
  };
}
