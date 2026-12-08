// Staffing / recruiting / body-shop detection. Conservative: a hit needs a name signal,
// a known-firm match, or multiple description signals.

export const KNOWN_STAFFING_FIRMS = [
  "robert half", "randstad", "adecco", "manpowergroup", "manpower", "kelly services", "kforce",
  "teksystems", "insight global", "aerotek", "apex systems", "modis", "akkodis", "experis",
  "hays", "michael page", "page group", "spherion", "express employment", "beacon hill",
  "collabera", "cybercoders", "dice", "jobot", "motion recruitment", "harnham", "mondo",
  "vaco", "addison group", "the judge group", "judge group", "net2source", "infojini",
  "mastech", "synechron", "igate", "ust global", "cognizant staffing", "artech", "diverse lynx",
  "tata consultancy services", "infosys", "wipro", "hcl", "tech mahindra", "ltimindtree",
  "capgemini", "zensar", "virtusa", "yoh", "volt", "allegis", "system one", "ascendion",
  "pyramid consulting", "iris software", "compunnel", "intellectt", "nityo", "sligo",
  "russell tobin", "hire talent", "atrium staffing", "solomon page", "creative circle",
  "lhh", "korn ferry", "staffmark", "trueblue", "aston carter", "actalent", "genesis10",
  "ampcus", "steneral", "photon infotech", "galaxy i tech", "vdart", "ltts",
];

const NAME_SIGNALS = /\b(staffing|recruit(ing|ers|ment)?|placement|talent solutions|workforce solutions|manpower|personnel|headhunt|employment agency|search partners|search group|talent acquisition partners|resourcing|contract staffing|it solutions inc|infotech|consultancy services)\b/i;

const DESC_SIGNALS: [RegExp, string][] = [
  [/\bour client\b|\bon behalf of (our|a) client\b|\bfor (one of )?our clients?\b/i, "Posts on behalf of a client"],
  [/\bw2\b|\bc2c\b|corp[- ]to[- ]corp|\b1099\b/i, "Mentions W2 / C2C / 1099 contract terms"],
  [/\bcontract[- ]to[- ]hire\b|\bcth\b/i, "Contract-to-hire"],
  [/\bstaffing (firm|agency|company)\b|\brecruiting (firm|agency)\b/i, "Self-describes as staffing/recruiting firm"],
  [/\bimplementation partner\b|\bprime vendor\b|\bend client\b/i, "Vendor chain wording (end client / prime vendor)"],
  [/\bbench sales\b|\bhotlist\b/i, "Bench sales / hotlist wording"],
];

export interface StaffingResult {
  isStaffing: boolean;
  confidence: number;
  reason: string | null;
  signals: string[];
}

export function detectStaffing(companyName: string, description = ""): StaffingResult {
  const name = companyName.toLowerCase();
  const signals: string[] = [];
  const known = KNOWN_STAFFING_FIRMS.find((f) => name === f || name.startsWith(f + " ") || name.includes(f));
  if (known) signals.push(`Known staffing/outsourcing firm ("${known}")`);
  const nameHit = name.match(NAME_SIGNALS);
  if (nameHit) signals.push(`Company name contains "${nameHit[0]}"`);
  for (const [re, label] of DESC_SIGNALS) if (re.test(description)) signals.push(label);

  const descCount = signals.length - (known ? 1 : 0) - (nameHit ? 1 : 0);
  let confidence = 0;
  if (known) confidence = 0.95;
  else if (nameHit) confidence = 0.85 + Math.min(descCount, 2) * 0.05;
  else if (descCount >= 2) confidence = 0.6 + Math.min(descCount - 2, 2) * 0.1;
  const isStaffing = confidence >= 0.6;
  return {
    isStaffing,
    confidence: Number(confidence.toFixed(2)),
    reason: isStaffing ? `Excluded staffing company: ${signals.join("; ")}` : null,
    signals,
  };
}
