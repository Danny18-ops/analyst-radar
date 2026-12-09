import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_CATEGORIES } from "../src/lib/classify/roles";
import { CONNECTORS } from "../src/lib/connectors/registry";
import { DEFAULT_PROFILE } from "../src/lib/match";
import { normalizeCompanyName } from "../src/lib/normalize";
import { DEMO_COMPANIES, SEED_COMPANIES } from "../src/lib/seed-data";

const prisma = new PrismaClient();
const DEMO = (process.env.DEMO_MODE ?? "true") === "true";

async function main() {
  // Admin user
  const email = process.env.ADMIN_EMAIL || "admin@example.com";
  const password = process.env.ADMIN_PASSWORD || "changeme123";
  const user = await prisma.user.upsert({
    where: { email },
    create: { email, name: "Admin", role: "ADMIN", passwordHash: await bcrypt.hash(password, 10) },
    update: {},
  });
  await prisma.userPreference.upsert({
    where: { userId: user.id },
    create: { userId: user.id, degree: "MASTERS", fieldOfStudy: "Computer Science", yearsExperience: DEFAULT_PROFILE.yearsExperience, needsSponsorship: true, skills: DEFAULT_PROFILE.skills, resumeKeywords: DEFAULT_PROFILE.resumeKeywords, minEmployees: 100 },
    update: {},
  });

  // Role categories (global defaults)
  for (const c of DEFAULT_CATEGORIES) {
    const existing = await prisma.roleCategory.findFirst({ where: { userId: null, name: c.name } });
    if (!existing) await prisma.roleCategory.create({ data: { name: c.name, priority: c.priority, enabled: c.enabled, titlePatterns: c.titlePatterns, keywords: c.keywords } });
  }

  // Sources
  for (const c of CONNECTORS) {
    // Credentialed sources (Adzuna, USAJobs) switch on by themselves once their keys are in .env.
    const hasCreds = c.available && c.requiresCredentials && c.requiredEnv.length > 0 && c.requiredEnv.every((k) => !!process.env[k]);
    const enabledByDefault = c.kind === "MOCK" ? DEMO : (c.available && !c.requiresCredentials) || hasCreds;
    const existing = await prisma.source.findUnique({ where: { key: c.key }, select: { lastRunAt: true } });
    const firstEnable = hasCreds && existing && !existing.lastRunAt ? { enabled: true, health: "OK" as const } : {};
    await prisma.source.upsert({
      where: { key: c.key },
      create: {
        key: c.key, name: c.name, kind: c.kind, enabled: enabledByDefault, available: c.available, requiresCredentials: c.requiresCredentials,
        health: c.available ? (enabledByDefault ? "OK" : "DISABLED") : "UNAVAILABLE", refreshIntervalSec: c.defaultIntervalSec, rateLimitPerMin: c.rateLimitPerMin,
        timestampAccuracy: c.timestampAccuracy, limitations: c.limitations, accessRequirements: c.accessRequirements,
      },
      update: { ...firstEnable, name: c.name, available: c.available, limitations: c.limitations, accessRequirements: c.accessRequirements, timestampAccuracy: c.timestampAccuracy },
    });
  }

  // Companies + targets
  for (const sc of SEED_COMPANIES) {
    const company = await upsertCompany(sc.name, sc.industry, sc.hq, sc.ownership, sc.employees, sc.website, sc.linkedin, sc.stage ?? "ESTABLISHED", "SEED_ESTIMATE");
    const source = await prisma.source.findUniqueOrThrow({ where: { key: sc.ats } });
    const careersUrl = { greenhouse: `https://job-boards.greenhouse.io/${sc.token}`, lever: `https://jobs.lever.co/${sc.token}`, ashby: `https://jobs.ashbyhq.com/${sc.token}`, smartrecruiters: `https://jobs.smartrecruiters.com/${sc.token}` }[sc.ats];
    await prisma.company.update({ where: { id: company.id }, data: { careersUrl } });
    await prisma.sourceTarget.upsert({ where: { sourceId_boardToken: { sourceId: source.id, boardToken: sc.token } }, create: { sourceId: source.id, boardToken: sc.token, companyId: company.id }, update: { companyId: company.id } });
  }
  if (DEMO) {
    for (const d of DEMO_COMPANIES) {
      await upsertCompany(d.name, d.industry, d.hq, d.ownership, d.employees, d.website, undefined, "ESTABLISHED", "DEMO_DATA");
    }
  }
  console.log(`Seeded admin ${email}, ${CONNECTORS.length} sources, ${SEED_COMPANIES.length} target companies${DEMO ? ", demo data" : ""}.`);
}

async function upsertCompany(name: string, industry: string, hq: string, ownership: "PUBLIC" | "PRIVATE", employees: [number, number | null], website: string, linkedin: string | undefined, stage: "ESTABLISHED" | "GROWTH", evidenceType: string) {
  const normalizedName = normalizeCompanyName(name);
  const company = await prisma.company.upsert({
    where: { normalizedName },
    create: { name, normalizedName, industry, headquarters: hq, ownership, employeeMin: employees[0], employeeMax: employees[1], employeeConfidence: 0.5, website, linkedinUrl: linkedin, stage },
    update: {},
  });
  const has = await prisma.companySizeEvidence.count({ where: { companyId: company.id, sourceType: evidenceType } });
  if (!has) {
    await prisma.companySizeEvidence.create({
      data: { companyId: company.id, sourceType: evidenceType, rawValue: `${employees[0].toLocaleString()}${employees[1] ? `–${employees[1].toLocaleString()}` : "+"} employees (approximate, from public company profiles; verify)`, employeeMin: employees[0], employeeMax: employees[1], confidence: 0.5, sourceUrl: website },
    });
  }
  return company;
}

main().then(() => prisma.$disconnect()).catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
