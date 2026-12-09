import { z } from "zod";
import { body, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { rescoreAll } from "@/lib/ingest";

const strs = z.array(z.string().max(100)).max(200);
const schema = z.object({
  degree: z.enum(["BACHELORS", "MASTERS", "PHD"]), fieldOfStudy: z.string().max(200), yearsExperience: z.number().min(0).max(50),
  needsSponsorship: z.boolean(), includeStaffing: z.boolean(), remoteOk: z.boolean(), minEmployees: z.number().int().min(0), minSalary: z.number().int().nullable(), maxYearsRequired: z.number().int().min(0).max(30).nullable(),
  preferredLocations: strs, skills: strs, resumeKeywords: strs, excludedTitleTerms: strs, includedNicheTerms: strs,
});

export const PUT = route(async ({ user, req }) => {
  const data = await body(req, schema);
  const prev = user.preference;
  await prisma.userPreference.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
  await audit(user.id, "preferences.update", "UserPreference", user.id);
  const classifierChanged = JSON.stringify(prev?.excludedTitleTerms) !== JSON.stringify(data.excludedTitleTerms) || JSON.stringify(prev?.includedNicheTerms) !== JSON.stringify(data.includedNicheTerms);
  if (classifierChanged) { const { reclassifyAll } = await import("@/lib/ingest"); await reclassifyAll(); }
  else await rescoreAll(user.id);
  return { ok: true };
}, { limit: 20 });
