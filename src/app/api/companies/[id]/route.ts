import { z } from "zod";
import { body, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { rescoreAll } from "@/lib/ingest";

const num = z.string().optional().transform((s) => (s ? Number(s) : undefined));
const schema = z.object({
  employeeMin: num, employeeMax: num, evidenceUrl: z.string().max(500).optional(), evidenceType: z.enum(["SEC_FILING", "ANNUAL_REPORT", "CAREER_PAGE", "COMPANY_DB", "USER"]).optional(),
  ownership: z.enum(["PUBLIC", "PRIVATE", "GOVERNMENT", "NONPROFIT", "UNKNOWN"]).optional(), stage: z.enum(["ESTABLISHED", "GROWTH", "EARLY", "UNKNOWN"]).optional(),
  industry: z.string().max(120).optional(), headquarters: z.string().max(200).optional(), linkedinUrl: z.string().max(300).optional(), sponsorshipNote: z.string().max(1000).optional(), isStaffing: z.boolean().optional(),
});
const CONF: Record<string, number> = { SEC_FILING: 0.9, ANNUAL_REPORT: 0.85, CAREER_PAGE: 0.75, COMPANY_DB: 0.7, USER: 0.7 };

export const PATCH = route<{ id: string }>(async ({ user, req, params }) => {
  const d = await body(req, schema);
  const { employeeMin, employeeMax, evidenceUrl, evidenceType, isStaffing, ...rest } = d;
  const data: Record<string, unknown> = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined && v !== ""));
  if (isStaffing !== undefined) { data.isStaffing = isStaffing; data.staffingReason = isStaffing ? "Marked as staffing firm by user" : null; data.staffingConfidence = isStaffing ? 1 : 0; }
  if (employeeMin) {
    const conf = CONF[evidenceType ?? "USER"];
    data.employeeMin = employeeMin; data.employeeMax = employeeMax ?? null; data.employeeConfidence = conf;
    await prisma.companySizeEvidence.create({ data: { companyId: params.id, sourceType: evidenceType ?? "USER", sourceUrl: evidenceUrl || null, rawValue: `${employeeMin.toLocaleString()}${employeeMax ? `–${employeeMax.toLocaleString()}` : "+"} employees`, employeeMin, employeeMax: employeeMax ?? null, confidence: conf } });
  }
  await prisma.company.update({ where: { id: params.id }, data });
  if (isStaffing !== undefined) await prisma.job.updateMany({ where: { companyId: params.id }, data: isStaffing ? { isDirectEmployer: false, isRelevant: false, excludedReason: "Excluded staffing company: marked by user" } : { isDirectEmployer: true, excludedReason: null } });
  await audit(user.id, "company.update", "Company", params.id, { ...d });
  if (employeeMin || isStaffing !== undefined) { const { reclassifyAll } = await import("@/lib/ingest"); if (isStaffing === false) await reclassifyAll(); else await rescoreAll(); }
  return { ok: true };
}, { admin: true });
