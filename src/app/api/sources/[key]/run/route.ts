import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { enqueueSourceRun } from "@/lib/queue";

export const POST = route<{ key: string }>(async ({ user, params }) => {
  const result = await enqueueSourceRun(params.key);
  await audit(user.id, "source.run", "Source", params.key, { result });
  return { result };
}, { admin: true, limit: 10 });
