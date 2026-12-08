import Link from "next/link";
import { Badge } from "@/components/Badge";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sizeLabel } from "@/lib/hiring";
import { timeAgo } from "@/lib/time";
import { AddCompanyForm } from "./AddCompanyForm";

export const dynamic = "force-dynamic";

export default async function CompaniesPage({ searchParams }: { searchParams: Promise<{ q?: string; industry?: string; size?: string; staffing?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const size = Number(sp.size ?? 0);
  const companies = await prisma.company.findMany({
    where: {
      ...(sp.q ? { name: { contains: sp.q, mode: "insensitive" } } : {}),
      ...(sp.industry ? { industry: { contains: sp.industry, mode: "insensitive" } } : {}),
      ...(size ? { employeeMin: { gte: size } } : {}),
      ...(sp.staffing === "1" ? {} : { isStaffing: false }),
    },
    orderBy: [{ recentAnalystOpenings: "desc" }, { name: "asc" }],
    include: { targets: { include: { source: true } } },
    take: 300,
  });
  const now = new Date();
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap justify-between items-end gap-3">
        <div><h1 className="text-xl font-bold">Companies</h1><p className="text-muted">Sorted by analyst postings in the last 7 days.</p></div>
        <form className="flex gap-2 flex-wrap" method="get">
          <input name="q" defaultValue={sp.q} placeholder="Company" className="input !w-40" />
          <input name="industry" defaultValue={sp.industry} placeholder="Industry (e.g. insurance)" className="input !w-52" />
          <select name="size" defaultValue={sp.size ?? "0"} className="input !w-36"><option value="0">Any size</option><option value="100">100+</option><option value="500">500+</option><option value="1000">1,000+</option><option value="10000">10,000+</option></select>
          <label className="flex items-center gap-1 text-muted"><input type="checkbox" name="staffing" value="1" defaultChecked={sp.staffing === "1"} />Show staffing firms</label>
          <button className="btn">Filter</button>
        </form>
      </div>
      {user.role === "ADMIN" && <AddCompanyForm />}
      <div className="card overflow-x-auto">
        <table className="tbl">
          <thead><tr><th>Company</th><th>Industry</th><th>Employees</th><th>Analyst roles (7d)</th><th>All roles (7d)</th><th>Last posting</th><th>Tracked via</th></tr></thead>
          <tbody>
            {companies.map((c) => (
              <tr key={c.id}>
                <td><Link href={`/companies/${c.id}`} className="font-medium hover:text-accent">{c.name}</Link> {c.isStaffing && <Badge color="red">Staffing</Badge>}</td>
                <td className="text-muted">{c.industry ?? "—"}</td>
                <td>{sizeLabel(c.employeeMin, c.employeeMax)}</td>
                <td>{c.recentAnalystOpenings}</td>
                <td>{c.recentTotalOpenings}</td>
                <td className="text-muted">{timeAgo(c.lastPostingAt, now)}</td>
                <td className="text-muted">{c.targets.map((t) => t.source.key).join(", ") || "discovered"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
