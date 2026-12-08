// Pure normalization helpers. No I/O.

const TRACKING_PARAMS = new Set([
  "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
  "gh_src", "gh_jid", "lever-source", "lever-origin", "source", "src", "ref",
  "refid", "trk", "trackingid", "fbclid", "gclid", "mc_cid", "mc_eid", "ashby_jid",
]);

/** Lower-case host, strip www, drop tracking params + fragment + trailing slash, sort query. */
export function canonicalUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    u.hash = "";
    u.protocol = "https:";
    u.hostname = u.hostname.toLowerCase().replace(/^www\./, "");
    const kept = [...u.searchParams.entries()]
      .filter(([k]) => !TRACKING_PARAMS.has(k.toLowerCase()))
      .sort(([a], [b]) => a.localeCompare(b));
    u.search = "";
    for (const [k, v] of kept) u.searchParams.append(k, v);
    u.pathname = u.pathname.replace(/\/apply\/?$/, "").replace(/\/+$/, "") || "/";
    return u.toString();
  } catch {
    return raw.trim();
  }
}

const COMPANY_SUFFIXES = /\b(incorporated|inc|llc|l\.l\.c|ltd|limited|corp|corporation|co|company|plc|lp|llp|group|holdings|the)\b\.?/g;

export function normalizeCompanyName(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[,.'’()]/g, " ")
    .replace(COMPANY_SUFFIXES, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, "-");
}

const TITLE_NOISE = /\b(i{1,3}|iv|v|1|2|3|4|sr|senior|jr|junior|lead|principal|staff|associate|entry level|mid level|contract|temporary|temp|remote|hybrid|onsite|full time|part time)\b\.?/g;

/** Title normalized for dedup: lower-case, seniority/level/location noise removed. */
export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/\s[-–|,]\s.*$/, " ")
    .replace(/\bbi\b/g, "business intelligence")
    .replace(TITLE_NOISE, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export const US_STATES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado",
  CT: "Connecticut", DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia",
  HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas",
  KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts",
  MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana",
  NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico",
  NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma",
  OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota",
  TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington",
  WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};
const STATE_NAME_TO_CODE = Object.fromEntries(
  Object.entries(US_STATES).map(([c, n]) => [n.toLowerCase(), c]),
);
const US_CITIES = [
  "new york", "nyc", "san francisco", "sf", "los angeles", "seattle", "chicago", "boston",
  "austin", "denver", "atlanta", "dallas", "houston", "miami", "washington", "philadelphia",
  "phoenix", "san diego", "san jose", "portland", "minneapolis", "charlotte", "nashville",
  "salt lake city", "pittsburgh", "detroit", "columbus", "raleigh", "palo alto", "menlo park",
  "mountain view", "sunnyvale", "brooklyn", "jersey city", "hoboken", "irvine", "oakland",
];
const NON_US = /\b(canada|toronto|vancouver|montreal|ontario|uk|united kingdom|london|ireland|dublin|germany|berlin|munich|france|paris|india|bengaluru|bangalore|hyderabad|pune|mumbai|delhi|gurgaon|singapore|australia|sydney|melbourne|japan|tokyo|mexico|brazil|são paulo|sao paulo|netherlands|amsterdam|spain|madrid|barcelona|poland|warsaw|israel|tel aviv|philippines|manila|emea|apac|latam|europe)\b/i;

export interface ParsedLocation {
  city?: string;
  state?: string;
  country?: string;
  isUS: boolean;
  remote: boolean;
}

export function parseLocation(raw: string, countryHint?: string | null): ParsedLocation {
  const s = (raw || "").trim();
  const lower = s.toLowerCase();
  const remote = /\bremote\b|work from home|wfh|anywhere/.test(lower);
  const hint = (countryHint || "").toUpperCase();
  const hintUS = ["US", "USA", "UNITED STATES", "UNITED STATES OF AMERICA"].includes(hint);
  const hintNonUS = hint !== "" && !hintUS;

  const parts = s.split(/[,;/|]|\s-\s/).map((p) => p.trim()).filter(Boolean);
  let state: string | undefined;
  let city: string | undefined;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const code = p.toUpperCase();
    if (US_STATES[code] && p.length === 2) { state = code; city = city ?? (i > 0 ? parts[i - 1] : undefined); }
    else if (STATE_NAME_TO_CODE[p.toLowerCase()]) { state = STATE_NAME_TO_CODE[p.toLowerCase()]; city = city ?? (i > 0 ? parts[i - 1] : undefined); }
  }
  const mentionsUS = /\b(united states|usa|u\.s\.a?\.?|us)\b/i.test(s) || /\bus[- ]remote\b|remote[- ]us\b/i.test(s);
  const knownCity = US_CITIES.some((c) => new RegExp(`\\b${c}\\b`).test(lower));
  const nonUS = NON_US.test(s);

  let isUS = false;
  if (hintUS) isUS = true;
  else if (hintNonUS) isUS = false;
  else if (state || mentionsUS) isUS = true;
  else if (knownCity && !nonUS) isUS = true;
  else if (remote && !nonUS) isUS = true; // bare "Remote" on a US employer board: assume US-remote (shown as such)

  if (!city && knownCity && parts.length) city = parts[0];
  return { city, state, country: isUS ? "US" : hint || undefined, isUS, remote };
}

export function detectWorkplace(text: string, explicit?: string | null, isRemoteFlag?: boolean | null): "REMOTE" | "HYBRID" | "ONSITE" | "UNKNOWN" {
  const e = (explicit || "").toLowerCase();
  if (e.includes("hybrid")) return "HYBRID";
  if (e.includes("remote")) return "REMOTE";
  if (e.includes("onsite") || e.includes("on-site") || e.includes("in office") || e.includes("in-office")) return "ONSITE";
  if (isRemoteFlag) return "REMOTE";
  const t = text.toLowerCase();
  if (/\bhybrid\b/.test(t)) return "HYBRID";
  if (/\b(fully remote|100% remote|remote[- ]first|remote position|this role is remote|remote \(us\)|remote - us|us remote)\b/.test(t)) return "REMOTE";
  if (/\b(on-?site|in[- ]office|in person)\b/.test(t)) return "ONSITE";
  return "UNKNOWN";
}

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " ", "&rsquo;": "’", "&lsquo;": "‘", "&ldquo;": "“", "&rdquo;": "”", "&mdash;": "—", "&ndash;": "–" };

export function decodeEntities(s: string): string {
  return s
    .replace(/&(amp|lt|gt|quot|#39|nbsp|rsquo|lsquo|ldquo|rdquo|mdash|ndash);/g, (m) => ENTITIES[m] ?? m)
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

/** HTML (possibly entity-encoded, as Greenhouse returns) to readable plain text. */
export function htmlToText(html: string): string {
  let s = html;
  if (/&lt;\w/.test(s)) s = decodeEntities(s);
  s = s
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\s*li[^>]*>/gi, "\n• ")
    .replace(/<\/(p|div|h[1-6]|ul|ol|li|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  s = decodeEntities(s);
  return s.replace(/[ \t ]+/g, " ").replace(/\s*\n\s*/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
