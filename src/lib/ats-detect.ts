// Detect a supported ATS board from a careers URL the user pastes.
export function detectAts(url: string): { sourceKey: string; token: string } | null {
  let u: URL;
  try { u = new URL(url.trim()); } catch { return null; }
  const host = u.hostname.toLowerCase();
  const seg = u.pathname.split("/").filter(Boolean);
  if (/(^|\.)greenhouse\.io$/.test(host)) {
    if (host.startsWith("boards-api.")) { const i = seg.indexOf("boards"); return i >= 0 && seg[i + 1] ? { sourceKey: "greenhouse", token: seg[i + 1] } : null; }
    const q = u.searchParams.get("for");
    if (q) return { sourceKey: "greenhouse", token: q };
    return seg[0] && seg[0] !== "embed" ? { sourceKey: "greenhouse", token: seg[0] } : null;
  }
  if (host === "jobs.lever.co" || host === "api.lever.co") { const t = host === "api.lever.co" ? seg[2] : seg[0]; return t ? { sourceKey: "lever", token: t } : null; }
  if (host === "jobs.ashbyhq.com") return seg[0] ? { sourceKey: "ashby", token: seg[0] } : null;
  if (host === "api.ashbyhq.com") return seg[2] ? { sourceKey: "ashby", token: seg[2] } : null;
  if (host === "jobs.smartrecruiters.com" || host === "careers.smartrecruiters.com") return seg[0] ? { sourceKey: "smartrecruiters", token: seg[0] } : null;
  if (host.endsWith("myworkdayjobs.com")) return { sourceKey: "workday", token: `${host.split(".")[0]}/${seg.filter((s) => !/^[a-z]{2}-[A-Z]{2}$/.test(s))[0] ?? ""}` };
  if (host.endsWith("icims.com")) return { sourceKey: "icims", token: host.split(".")[0] };
  return null;
}
