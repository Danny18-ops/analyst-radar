import { categorySchema } from "@/lib/schemas";
import { body, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/db";


export const GET = route(async () => prisma.roleCategory.findMany({ where: { userId: null }, orderBy: { priority: "desc" } }));

export const POST = route(async ({ user, req }) => {
  const d = await body(req, categorySchema);
  const c = await prisma.roleCategory.create({ data: d });
  await audit(user.id, "category.create", "RoleCategory", c.id, d);
  return c;
}, { admin: true });
