import { z } from "zod";
import { body, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/db";

export const PATCH = route<{ id: string }>(async ({ user, req, params }) => {
  const d = await body(req, z.object({ enabled: z.boolean() }));
  const r = await prisma.alert.updateMany({ where: { id: params.id, userId: user.id }, data: d });
  await audit(user.id, "alert.update", "Alert", params.id, d);
  return { updated: r.count };
});

export const DELETE = route<{ id: string }>(async ({ user, params }) => {
  await prisma.alert.deleteMany({ where: { id: params.id, userId: user.id } });
  await audit(user.id, "alert.delete", "Alert", params.id);
  return { ok: true };
});
