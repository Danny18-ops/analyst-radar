import { body, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { categorySchema } from "@/lib/schemas";

export const PUT = route<{ id: string }>(async ({ user, req, params }) => {
  const d = await body(req, categorySchema);
  const c = await prisma.roleCategory.update({ where: { id: params.id }, data: d });
  await audit(user.id, "category.update", "RoleCategory", c.id, d);
  return c;
}, { admin: true });

export const DELETE = route<{ id: string }>(async ({ user, params }) => {
  await prisma.roleCategory.delete({ where: { id: params.id } });
  await audit(user.id, "category.delete", "RoleCategory", params.id);
  return { ok: true };
}, { admin: true });
