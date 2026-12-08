import { z } from "zod";
import { body, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/db";

export const PATCH = route<{ key: string }>(async ({ user, req, params }) => {
  const d = await body(req, z.object({ enabled: z.boolean().optional(), refreshIntervalSec: z.number().int().min(60).max(86400 * 7).optional(), rateLimitPerMin: z.number().int().min(1).max(600).optional() }));
  const s = await prisma.source.update({ where: { key: params.key }, data: { ...d, ...(d.enabled === false ? { health: "DISABLED" } : {}) } });
  await audit(user.id, "source.update", "Source", s.id, d);
  return { ok: true };
}, { admin: true });
