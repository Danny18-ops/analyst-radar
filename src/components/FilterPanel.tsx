import Link from "next/link";
import { SORTS, type JobFilters } from "@/lib/jobs-query";
import { POSTED_WINDOWS } from "@/lib/time";

export function FilterPanel({ f, categories, defaultSize }: { f: JobFilters; categories: string[]; defaultSize: number }) {
  return (
    <form method="get" action="/jobs" className="card p-3 grid gap-2.5 text-[13px]">
      <div>
        <label className="lbl" htmlFor="q">Keyword</label>
        <input id="q" name="q" defaultValue={f.q} placeholder="SQL, Power BI, company…" className="input" />
      </div>
      <div>
        <label className="lbl" htmlFor="posted">Posted</label>
        <select id="posted" name="posted" defaultValue={f.posted ?? "any"} className="input">
          {Object.entries(POSTED_WINDOWS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="lbl" htmlFor="from">From</label><input id="from" type="date" name="from" defaultValue={f.from} className="input" /></div>
        <div><label className="lbl" htmlFor="to">To</label><input id="to" type="date" name="to" defaultValue={f.to} className="input" /></div>
      </div>
      <div>
        <label className="lbl" htmlFor="sort">Sort</label>
        <select id="sort" name="sort" defaultValue={f.sort ?? "newest"} className="input">
          {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div>
        <label className="lbl" htmlFor="category">Role category</label>
        <select id="category" name="category" defaultValue={f.category ?? ""} className="input">
          <option value="">All analyst roles</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <label className="lbl" htmlFor="sponsorship">Sponsorship</label>
        <select id="sponsorship" name="sponsorship" defaultValue={f.sponsorship ?? ""} className="input">
          <option value="">Any</option>
          <option value="available">Available only</option>
          <option value="not-unavailable">Hide “no sponsorship”</option>
          <option value="unknown">Unknown / not mentioned</option>
          <option value="unavailable">Explicitly unavailable</option>
        </select>
      </div>
      <div>
        <label className="lbl" htmlFor="size">Company size</label>
        <select id="size" name="size" defaultValue={f.size ?? String(defaultSize)} className="input">
          <option value="0">Any size</option>
          <option value="100">100+ employees</option>
          <option value="500">500+ employees</option>
          <option value="1000">1,000+ employees</option>
          <option value="10000">10,000+ employees</option>
        </select>
        <label className="flex items-center gap-1.5 mt-1 text-muted"><input type="checkbox" name="includeUnknownSize" value="0" defaultChecked={f.includeUnknownSize === "0"} /> Hide unknown size</label>
      </div>
      <div>
        <label className="lbl" htmlFor="workplace">Work mode</label>
        <select id="workplace" name="workplace" defaultValue={f.workplace ?? ""} className="input">
          <option value="">Any</option><option value="REMOTE">Remote</option><option value="HYBRID">Hybrid</option><option value="ONSITE">Onsite</option>
        </select>
      </div>
      <div><label className="lbl" htmlFor="location">Location</label><input id="location" name="location" defaultValue={f.location} placeholder="CA, Seattle…" className="input" /></div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="lbl" htmlFor="minScore">Min match</label><input id="minScore" name="minScore" type="number" min={0} max={100} defaultValue={f.minScore} className="input" /></div>
        <div><label className="lbl" htmlFor="minSalary">Min salary ($)</label><input id="minSalary" name="minSalary" type="number" step={5000} defaultValue={f.minSalary} className="input" /></div>
      </div>
      <label className="flex items-center gap-1.5"><input type="checkbox" name="direct" value="1" defaultChecked={f.direct === "1"} /> Direct employers only</label>
      <label className="flex items-center gap-1.5"><input type="checkbox" name="showExpired" value="1" defaultChecked={f.showExpired === "1"} /> Include expired</label>
      <div className="flex gap-2">
        <button className="btn btn-primary flex-1 justify-center">Apply filters</button>
        <Link href="/jobs" className="btn">Reset</Link>
      </div>
    </form>
  );
}
