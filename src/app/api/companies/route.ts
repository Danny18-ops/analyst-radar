import { NextResponse } from "next/server";
import { z } from "zod";
import { body, route } from "@/lib/api";
import { detectAts } from "@/lib/ats-detect";
import { audit } from "@/lib/audit";
import { getConnector } from "@/lib/connectors/registry";
import { prisma } from "@/lib/db";
import { resolveCompany } from "@/lib/ingest";

export const POST = route(async ({ user, req }) => {
  const d = await body(req, z.object({ careersUrl: z.string().url(), name: z.string().min(1).max(120), employeeMin: z.string().optional(), industry: z.string().max(120).optional() }));
  const ats = detectAts(d.careersUrl);
  if (!ats) return NextResponse.json({ error: "Couldn't recognise that careers URL. Supported: Greenhouse, Lever, Ashby, SmartRecruiters." }, { status: 400 });
  const connector = getConnector(ats.sourceKey);
  if (!connector?.available) return NextResponse.json({ error: `${connector?.name ?? ats.sourceKey} has no permitted public API, so this board can't be polled. ${connector?.accessRequirements ?? ""}` }, { status: 400 });
  const company = await resolveCompany(d.name);
  const min = d.employeeMin ? Number(d.employeeMin) : null;
  await prisma.company.update({ where: { id: company.id }, data: { careersUrl: d.careersUrl, ...(d.industry ? { industry: d.industry } : {}), ...(min ? { employeeMin: min, employeeConfidence: 0.7 } : {}) } });
  if (min) await prisma.companySizeEvidence.create({ data: { companyId: company.id, sourceType: "USER", rawValue: `${min}+ employees (entered by user)`, employeeMin: min, confidence: 0.7 } });
  const source = await prisma.source.findUniqueOrThrow({ where: { key: ats.sourceKey } });
  await prisma.sourceTarget.upsert({ where: { sourceId_boardToken: { sourceId: source.id, boardToken: ats.token } }, create: { sourceId: source.id, boardToken: ats.token, companyId: company.id }, update: { companyId: company.id, enabled: true } });
  await audit(user.id, "company.add_target", "Company", company.id, ats);
  return { company, ...ats };
}, { admin: true, limit: 30 });
