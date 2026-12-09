import Link from "next/link";
import { SORTS, type JobFilters } from "@/lib/jobs-query";
import { AutoSubmitSelect } from "./AutoSubmitSelect";

type Params = Record<string, string | undefined>;

/** Build a /jobs URL from the current filters with some keys changed (undefined removes a key). */
export function jobsHref(f: JobFilters, patch: Params) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...f, page: undefined, ...patch })) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `/jobs?${s}` : "/jobs";
}

const POSTED_CHIPS: [string, string][] = [["15m", "Last 15 min"], ["1h", "Last hour"], ["today", "Today"], ["3d", "3 days"], ["7d", "This week"]];

/** Indeed-style search bar: what + where, then quick filter chips. */
export function SearchBar({ f }: { f: JobFilters }) {
  return (
    <div className="grid gap-3">
      <form method="get" action="/jobs" className="card p-2 flex flex-col md:flex-row gap-2 shadow-sm">
        {Object.entries(f).filter(([k, v]) => v && !["q", "location", "page"].includes(k)).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        <label className="flex items-center gap-2 flex-1 px-3">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted shrink-0" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <span className="sr-only">Job title, skill or company</span>
          <input name="q" defaultValue={f.q} placeholder="Job title, skill or company" className="w-full bg-transparent py-2.5 text-[16px] outline-none" />
        </label>
        <div className="hidden md:block w-px bg-line my-2" />
        <label className="flex items-center gap-2 flex-1 px-3">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted shrink-0" aria-hidden><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
          <span className="sr-only">City or state</span>
          <input name="location" defaultValue={f.location} placeholder="City, state or “remote”" className="w-full bg-transparent py-2.5 text-[16px] outline-none" />
        </label>
        <button className="btn btn-primary !px-6 !py-2.5 !text-[15px]">Find jobs</button>
      </form>

      <nav aria-label="Quick filters" className="flex gap-2 overflow-x-auto pb-1">
        {POSTED_CHIPS.map(([k, l]) => {
          const on = f.posted === k;
          return <Link key={k} href={jobsHref(f, { posted: on ? undefined : k })} className={`chip ${on ? "chip-on" : ""}`} aria-current={on || undefined}>{l}</Link>;
        })}
        <span className="w-px bg-line mx-1 shrink-0" />
        <Toggle f={f} k="sponsorship" v="available" label="Sponsors visas" />
        <Toggle f={f} k="workplace" v="REMOTE" label="Remote" />
        <Toggle f={f} k="size" v="500" label="500+ employees" />
      </nav>
    </div>
  );
}

function Toggle({ f, k, v, label }: { f: JobFilters; k: keyof JobFilters; v: string; label: string }) {
  const on = f[k] === v;
  return <Link href={jobsHref(f, { [k]: on ? undefined : v })} className={`chip ${on ? "chip-on" : ""}`} aria-current={on || undefined}>{on && "✓ "}{label}</Link>;
}

export const EXP_OPTIONS: [string, string][] = [["any", "Any experience"], ["1", "0–1 years"], ["2", "Up to 2 years"], ["3", "Up to 3 years"], ["5", "Up to 5 years"]];

/** Experience + sort, applied as soon as either changes. */
export function SortSelect({ f, exp }: { f: JobFilters; exp: number | null }) {
  return (
    <form method="get" action="/jobs" className="flex flex-wrap items-center gap-2">
      {Object.entries(f).filter(([k, v]) => v && !["sort", "exp", "page"].includes(k)).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <label htmlFor="exp" className="small">Experience</label>
      <AutoSubmitSelect id="exp" name="exp" defaultValue={exp == null ? "any" : String(exp)} className="input !w-auto !py-1.5 !text-[14px]">
        {EXP_OPTIONS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </AutoSubmitSelect>
      <label htmlFor="sort" className="small ml-2">Sort by</label>
      <AutoSubmitSelect id="sort" name="sort" defaultValue={f.sort ?? "newest"} className="input !w-auto !py-1.5 !text-[14px]">
        {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </AutoSubmitSelect>
    </form>
  );
}

/** Everything else, folded away by default. */
export function MoreFilters({ f, categories, defaultSize }: { f: JobFilters; categories: string[]; defaultSize: number }) {
  const advanced = ["category", "from", "to", "minScore", "minSalary", "direct", "showExpired", "includeUnknownSize", "showApplied"].some((k) => f[k as keyof JobFilters]);
  return (
    <details className="card" open={advanced}>
      <summary className="px-4 py-3 flex items-center justify-between font-semibold text-[15px]">
        More filters <span className="small font-normal">Role type, salary, dates, company size…</span>
      </summary>
      <form method="get" action="/jobs" className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 px-4 pb-4 pt-1 border-t border-line">
        {f.q && <input type="hidden" name="q" value={f.q} />}
        {f.location && <input type="hidden" name="location" value={f.location} />}
        {f.sort && <input type="hidden" name="sort" value={f.sort} />}
        {f.exp && <input type="hidden" name="exp" value={f.exp} />}
        <div>
          <label className="lbl" htmlFor="category">Role type</label>
          <select id="category" name="category" defaultValue={f.category ?? ""} className="input">
            <option value="">All analyst roles</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="lbl" htmlFor="posted">Date posted</label>
          <select id="posted" name="posted" defaultValue={f.posted ?? "any"} className="input">
            <option value="any">Any time</option><option value="15m">Last 15 minutes</option><option value="1h">Last hour</option>
            <option value="3h">Last 3 hours</option><option value="24h">Last 24 hours</option><option value="today">Today</option>
            <option value="3d">Past 3 days</option><option value="7d">Past week</option><option value="custom">Custom dates…</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="lbl" htmlFor="from">From</label><input id="from" type="date" name="from" defaultValue={f.from} className="input" /></div>
          <div><label className="lbl" htmlFor="to">To</label><input id="to" type="date" name="to" defaultValue={f.to} className="input" /></div>
        </div>
        <div>
          <label className="lbl" htmlFor="sponsorship">Visa sponsorship</label>
          <select id="sponsorship" name="sponsorship" defaultValue={f.sponsorship ?? ""} className="input">
            <option value="">Any</option>
            <option value="available">Sponsors visas</option>
            <option value="not-unavailable">Hide “no sponsorship”</option>
            <option value="unknown">Not mentioned</option>
            <option value="unavailable">No sponsorship</option>
          </select>
        </div>
        <div>
          <label className="lbl" htmlFor="size">Company size</label>
          <select id="size" name="size" defaultValue={f.size ?? String(defaultSize)} className="input">
            <option value="0">Any size</option><option value="100">100+ employees</option><option value="500">500+ employees</option>
            <option value="1000">1,000+ employees</option><option value="10000">10,000+ employees</option>
          </select>
        </div>
        <div>
          <label className="lbl" htmlFor="workplace">Work mode</label>
          <select id="workplace" name="workplace" defaultValue={f.workplace ?? ""} className="input">
            <option value="">Any</option><option value="REMOTE">Remote</option><option value="HYBRID">Hybrid</option><option value="ONSITE">On-site</option>
          </select>
        </div>
        <div><label className="lbl" htmlFor="minSalary">Minimum salary ($/yr)</label><input id="minSalary" name="minSalary" type="number" step={5000} defaultValue={f.minSalary} placeholder="e.g. 80000" className="input" /></div>
        <div><label className="lbl" htmlFor="minScore">Minimum match (0–100)</label><input id="minScore" name="minScore" type="number" min={0} max={100} defaultValue={f.minScore} className="input" /></div>
        <div className="sm:col-span-2 grid gap-1.5 text-[14px] text-ink-2">
          <label className="flex items-center gap-2"><input type="checkbox" name="direct" value="1" defaultChecked={f.direct === "1"} /> Direct employers only</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="includeUnknownSize" value="0" defaultChecked={f.includeUnknownSize === "0"} /> Hide companies with unknown size</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="showExpired" value="1" defaultChecked={f.showExpired === "1"} /> Include closed postings</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="showApplied" value="1" defaultChecked={f.showApplied === "1"} /> Show jobs I’ve already applied to</label>
        </div>
        <div className="sm:col-span-2 flex gap-2 items-end justify-end">
          <Link href="/jobs" className="btn btn-ghost">Clear all</Link>
          <button className="btn btn-primary">Show results</button>
        </div>
      </form>
    </details>
  );
}
