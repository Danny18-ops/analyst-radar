// CLI: npx tsx scripts/refresh.ts [sourceKey ...] [--target=token]
import { evaluateAlerts } from "../src/lib/alerts";
import { prisma } from "../src/lib/db";
import { expireStaleJobs, runAllDue, runSource } from "../src/lib/refresh";

async function main() {
  const args = process.argv.slice(2);
  const target = args.find((a) => a.startsWith("--target="))?.split("=")[1];
  const keys = args.filter((a) => !a.startsWith("--"));
  const results = keys.length ? await (async () => { const out = []; for (const k of keys) out.push(await runSource(k, { force: true, onlyTarget: target })); return out; })() : await runAllDue();
  for (const r of results) console.log(`${r.sourceKey}: ${r.status} fetched=${r.fetched} new=${r.created} relevant=${r.relevant} expired=${r.expired}${r.errors.length ? ` errors=${r.errors.slice(0, 3).join(" | ")}` : ""}`);
  console.log(`stale expired: ${await expireStaleJobs()}, alerts sent: ${await evaluateAlerts()}`);
  await prisma.$disconnect();
}
main();
