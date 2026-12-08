// Transparent, non-inflated match scoring. Every component reports points, max and a reason.
import { DEGREE_RANK, annualize, type Degree } from "./extract";

export interface MatchProfile {
  degree: Degree;
  yearsExperience: number;
  needsSponsorship: boolean;
  skills: string[];
  resumeKeywords: string[];
  preferredLocations: string[];
  remoteOk: boolean;
  minSalary?: number | null;
}

export interface MatchJob {
  title: string;
  roleRelevance: number;
  roleCategory: string | null;
  keySkills: string[];
  resumeKeywords: string[];
  requiredDegree: string | null;
  minYears: number | null;
  sponsorshipStatus: "AVAILABLE" | "NOT_MENTIONED" | "UNAVAILABLE" | "UNCERTAIN";
  isUS: boolean;
  location: string;
  state?: string | null;
  workplaceType: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryInterval?: string | null;
  employeeMin?: number | null;
  isDirectEmployer: boolean;
  postedAt?: Date | null;
}

export interface MatchComponent { key: string; label: string; points: number; max: number; reason: string }
export interface MatchResult { score: number; components: MatchComponent[]; explanation: string; missing: string[] }

export const DEFAULT_PROFILE: MatchProfile = {
  degree: "MASTERS",
  yearsExperience: 1,
  needsSponsorship: true,
  skills: ["SQL", "Python", "Excel", "Tableau", "Power BI", "Data visualization", "Reporting", "Statistics", "Machine learning", "AI / LLMs", "ETL", "Requirements gathering", "Data quality", "A/B testing"],
  resumeKeywords: ["dashboard", "kpi", "stakeholder", "data quality", "automation", "insights", "metrics", "cross-functional"],
  preferredLocations: [],
  remoteOk: true,
  minSalary: null,
};

const r = (n: number) => Math.round(n * 10) / 10;

export function scoreMatch(job: MatchJob, p: MatchProfile, now = new Date()): MatchResult {
  const c: MatchComponent[] = [];
  const missing: string[] = [];

  // 1. Analyst-role relevance (22)
  c.push({ key: "role", label: "Analyst-role relevance", max: 22, points: r(22 * Math.max(0, Math.min(1, job.roleRelevance))), reason: job.roleCategory ? `Classified as ${job.roleCategory} (relevance ${(job.roleRelevance * 100).toFixed(0)}%)` : "Not a clear analyst role" });

  // 2. Skills overlap (18): share of the job's skills you have, plus core-skill coverage.
  const mine = new Set(p.skills.map((s) => s.toLowerCase()));
  const jobSkills = job.keySkills;
  const have = jobSkills.filter((s) => mine.has(s.toLowerCase()));
  const lack = jobSkills.filter((s) => !mine.has(s.toLowerCase()));
  const skillRatio = jobSkills.length ? have.length / jobSkills.length : 0.4; // unknown skills: neutral-low, not full credit
  c.push({ key: "skills", label: "Skills overlap", max: 18, points: r(18 * skillRatio), reason: jobSkills.length ? `You match ${have.length}/${jobSkills.length} listed skills${have.length ? ` (${have.slice(0, 6).join(", ")})` : ""}` : "No skills could be extracted from the posting" });
  if (lack.length) missing.push(`Skills not in your profile: ${lack.slice(0, 6).join(", ")}`);

  // 3. Degree (8)
  const req = job.requiredDegree as Degree | null;
  let degPts = 8, degReason = "No degree requirement stated";
  if (req) {
    if (DEGREE_RANK[p.degree] >= DEGREE_RANK[req]) degReason = `Requires ${req.toLowerCase()}; your master's satisfies it`;
    else { degPts = 0; degReason = `Requires ${req.toLowerCase()}`; missing.push(`Degree: posting requires ${req.toLowerCase()}`); }
  }
  c.push({ key: "degree", label: "Degree compatibility", max: 8, points: degPts, reason: degReason });

  // 4. Experience (10)
  let expPts = 7, expReason = "Years of experience not stated";
  if (job.minYears != null) {
    const gap = job.minYears - p.yearsExperience;
    if (gap <= 0) { expPts = 10; expReason = `Asks for ${job.minYears}+ years; you have ${p.yearsExperience}`; }
    else if (gap <= 1) { expPts = 6; expReason = `Asks for ${job.minYears}+ years, ${gap} more than you have`; missing.push(`Experience: ${job.minYears}+ years requested`); }
    else if (gap <= 3) { expPts = 3; expReason = `Asks for ${job.minYears}+ years, ${gap} more than you have`; missing.push(`Experience: ${job.minYears}+ years requested`); }
    else { expPts = 0; expReason = `Asks for ${job.minYears}+ years, well above your ${p.yearsExperience}`; missing.push(`Experience: ${job.minYears}+ years requested`); }
  }
  if (/\b(senior|sr\.?|lead|principal|staff|manager)\b/i.test(job.title) && p.yearsExperience < 4) { expPts = Math.min(expPts, 3); expReason += "; senior-level title"; }
  c.push({ key: "experience", label: "Experience fit", max: 10, points: expPts, reason: expReason });

  // 5. Sponsorship (10)
  let spPts = 10, spReason = "You don't need sponsorship";
  if (p.needsSponsorship) {
    if (job.sponsorshipStatus === "AVAILABLE") spReason = "Posting says sponsorship is available";
    else if (job.sponsorshipStatus === "UNAVAILABLE") { spPts = 0; spReason = "Posting says no sponsorship"; missing.push("Sponsorship: explicitly not offered"); }
    else { spPts = 4; spReason = job.sponsorshipStatus === "UNCERTAIN" ? "Sponsorship wording is ambiguous" : "Sponsorship not mentioned"; }
  }
  c.push({ key: "sponsorship", label: "Sponsorship", max: 10, points: spPts, reason: spReason });

  // 6. Location / work authorization (6)
  let locPts = 0, locReason = "Outside the US";
  if (job.isUS) {
    const prefHit = p.preferredLocations.some((l) => job.location.toLowerCase().includes(l.toLowerCase()) || (job.state && l.toUpperCase() === job.state));
    if (job.workplaceType === "REMOTE" && p.remoteOk) { locPts = 6; locReason = "US remote"; }
    else if (!p.preferredLocations.length || prefHit) { locPts = 6; locReason = prefHit ? `In a preferred location (${job.location})` : `US location (${job.location})`; }
    else { locPts = 3; locReason = `US, but not one of your preferred locations (${job.location})`; }
  } else missing.push("Location: not confirmed as US");
  c.push({ key: "location", label: "Location", max: 6, points: locPts, reason: locReason });

  // 7. Company size (6)
  const emp = job.employeeMin;
  const sizePts = emp == null ? 2 : emp >= 10000 ? 6 : emp >= 1000 ? 5 : emp >= 500 ? 4 : emp >= 100 ? 3 : 1;
  c.push({ key: "size", label: "Company size", max: 6, points: sizePts, reason: emp == null ? "Employee count unknown" : `About ${emp.toLocaleString()}+ employees` });

  // 8. Direct employer (5)
  c.push({ key: "direct", label: "Direct employer", max: 5, points: job.isDirectEmployer ? 5 : 0, reason: job.isDirectEmployer ? "Posted by the hiring company" : "Posted by a third party" });

  // 9. Recency (5)
  let recPts = 1, recReason = "Posting date unknown";
  if (job.postedAt) {
    const h = (now.getTime() - job.postedAt.getTime()) / 36e5;
    recPts = h <= 24 ? 5 : h <= 72 ? 4 : h <= 168 ? 3 : h <= 720 ? 1 : 0;
    recReason = h < 1 ? "Posted within the hour" : h <= 48 ? `Posted ${Math.round(h)}h ago` : `Posted ${Math.round(h / 24)} days ago`;
  }
  c.push({ key: "recency", label: "Recency", max: 5, points: recPts, reason: recReason });

  // 10. Resume keyword overlap (5)
  const rk = new Set(p.resumeKeywords.map((k) => k.toLowerCase()));
  const kwHits = job.resumeKeywords.filter((k) => rk.has(k.toLowerCase()));
  const kwPts = job.resumeKeywords.length ? r(5 * Math.min(1, kwHits.length / Math.min(job.resumeKeywords.length, 8))) : 1;
  c.push({ key: "resume", label: "Resume keyword overlap", max: 5, points: kwPts, reason: kwHits.length ? `Your resume keywords appear: ${kwHits.slice(0, 5).join(", ")}` : "Few of your resume keywords appear" });

  // 11. Salary (5)
  const annMax = annualize(job.salaryMax, job.salaryInterval);
  let salPts = 2, salReason = "Salary not listed";
  if (annMax != null) {
    if (!p.minSalary) { salPts = 4; salReason = "Salary listed"; }
    else if (annMax >= p.minSalary) { salPts = 5; salReason = `Top of range ($${annMax.toLocaleString()}) meets your minimum`; }
    else { salPts = 0; salReason = `Top of range ($${annMax.toLocaleString()}) is below your minimum`; missing.push("Salary below your minimum"); }
  }
  c.push({ key: "salary", label: "Salary", max: 5, points: salPts, reason: salReason });

  let score = Math.round(c.reduce((s, x) => s + x.points, 0));
  // Hard caps so a single disqualifier can't be hidden by other strong components.
  if (p.needsSponsorship && job.sponsorshipStatus === "UNAVAILABLE") score = Math.min(score, 40);
  if (!job.isUS) score = Math.min(score, 30);
  if (job.roleRelevance < 0.3) score = Math.min(score, 35);

  return { score, components: c, explanation: explain(score, job, have, missing), missing };
}

function explain(score: number, job: MatchJob, have: string[], missing: string[]): string {
  const strength = score >= 75 ? "Strong match" : score >= 55 ? "Good match" : score >= 40 ? "Partial match" : "Weak match";
  const bits: string[] = [];
  if (have.length) bits.push(`the role asks for ${have.slice(0, 6).join(", ")}`);
  if (job.requiredDegree) bits.push(`it accepts a ${job.requiredDegree === "BACHELORS" ? "bachelor's or master's" : job.requiredDegree.toLowerCase()} degree`);
  if (job.sponsorshipStatus === "AVAILABLE") bits.push("sponsorship is offered");
  let s = `${strength}${bits.length ? ` because ${bits.join(", ")}` : ""}.`;
  if (missing.length) s += ` Gaps: ${missing.join("; ")}.`;
  return s;
}
