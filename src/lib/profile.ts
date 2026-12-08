import type { UserPreference } from "@prisma/client";
import type { Degree } from "./extract";
import { DEFAULT_PROFILE, type MatchProfile } from "./match";

export function toMatchProfile(p: UserPreference | null | undefined): MatchProfile {
  if (!p) return DEFAULT_PROFILE;
  return {
    degree: (p.degree as Degree) ?? "MASTERS",
    yearsExperience: p.yearsExperience,
    needsSponsorship: p.needsSponsorship,
    skills: p.skills.length ? p.skills : DEFAULT_PROFILE.skills,
    resumeKeywords: p.resumeKeywords.length ? p.resumeKeywords : DEFAULT_PROFILE.resumeKeywords,
    preferredLocations: p.preferredLocations,
    remoteOk: p.remoteOk,
    minSalary: p.minSalary,
  };
}
