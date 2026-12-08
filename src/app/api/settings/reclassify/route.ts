import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { reclassifyAll } from "@/lib/ingest";

export const POST = route(async ({ user }) => {
  const count = await reclassifyAll();
  await audit(user.id, "jobs.reclassify", undefined, undefined, { count });
  return { count };
}, { admin: true, limit: 5 });
