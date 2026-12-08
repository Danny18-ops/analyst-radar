// Starter target list. Board tokens were verified live against each public API on 2026-12-08.
// Employee ranges are approximate seed estimates from public company profiles and filings
// (confidence 0.5). Replace or confirm them on the company page; user edits get confidence 0.9.

export interface SeedCompany {
  name: string;
  ats: "greenhouse" | "lever" | "ashby" | "smartrecruiters";
  token: string;
  industry: string;
  hq: string;
  ownership: "PUBLIC" | "PRIVATE";
  employees: [number, number | null];
  website: string;
  linkedin?: string;
  stage?: "ESTABLISHED" | "GROWTH";
}

export const SEED_COMPANIES: SeedCompany[] = [
  // Greenhouse
  { name: "Affirm", ats: "greenhouse", token: "affirm", industry: "Financial services", hq: "San Francisco, CA", ownership: "PUBLIC", employees: [1001, 5000], website: "https://www.affirm.com", linkedin: "https://www.linkedin.com/company/affirm" },
  { name: "Airbnb", ats: "greenhouse", token: "airbnb", industry: "Technology / travel", hq: "San Francisco, CA", ownership: "PUBLIC", employees: [5001, 10000], website: "https://www.airbnb.com", linkedin: "https://www.linkedin.com/company/airbnb" },
  { name: "Anduril Industries", ats: "greenhouse", token: "andurilindustries", industry: "Defense / government contractor", hq: "Costa Mesa, CA", ownership: "PRIVATE", employees: [5001, 10000], website: "https://www.anduril.com", linkedin: "https://www.linkedin.com/company/anduril-industries", stage: "GROWTH" },
  { name: "Axon", ats: "greenhouse", token: "axon", industry: "Public safety technology / government contractor", hq: "Scottsdale, AZ", ownership: "PUBLIC", employees: [1001, 10000], website: "https://www.axon.com", linkedin: "https://www.linkedin.com/company/axon" },
  { name: "Block", ats: "greenhouse", token: "block", industry: "Financial services", hq: "Oakland, CA", ownership: "PUBLIC", employees: [10001, null], website: "https://block.xyz", linkedin: "https://www.linkedin.com/company/joinblock" },
  { name: "Brex", ats: "greenhouse", token: "brex", industry: "Financial services", hq: "San Francisco, CA", ownership: "PRIVATE", employees: [1001, 5000], website: "https://www.brex.com", stage: "GROWTH" },
  { name: "Carvana", ats: "greenhouse", token: "carvana", industry: "Retail / automotive", hq: "Tempe, AZ", ownership: "PUBLIC", employees: [10001, null], website: "https://www.carvana.com", linkedin: "https://www.linkedin.com/company/carvana" },
  { name: "Chime", ats: "greenhouse", token: "chime", industry: "Banking / fintech", hq: "San Francisco, CA", ownership: "PUBLIC", employees: [1001, 5000], website: "https://www.chime.com" },
  { name: "Cloudflare", ats: "greenhouse", token: "cloudflare", industry: "Technology", hq: "San Francisco, CA", ownership: "PUBLIC", employees: [1001, 5000], website: "https://www.cloudflare.com" },
  { name: "Coinbase", ats: "greenhouse", token: "coinbase", industry: "Financial services", hq: "Remote-first (US)", ownership: "PUBLIC", employees: [1001, 5000], website: "https://www.coinbase.com" },
  { name: "Databricks", ats: "greenhouse", token: "databricks", industry: "Technology / data & AI", hq: "San Francisco, CA", ownership: "PRIVATE", employees: [5001, 10000], website: "https://www.databricks.com", stage: "GROWTH" },
  { name: "Datadog", ats: "greenhouse", token: "datadog", industry: "Technology", hq: "New York, NY", ownership: "PUBLIC", employees: [5001, 10000], website: "https://www.datadoghq.com" },
  { name: "DoorDash", ats: "greenhouse", token: "doordashusa", industry: "Logistics / delivery", hq: "San Francisco, CA", ownership: "PUBLIC", employees: [10001, null], website: "https://www.doordash.com" },
  { name: "Dropbox", ats: "greenhouse", token: "dropbox", industry: "Technology", hq: "San Francisco, CA", ownership: "PUBLIC", employees: [1001, 5000], website: "https://www.dropbox.com" },
  { name: "Elastic", ats: "greenhouse", token: "elastic", industry: "Technology", hq: "San Francisco, CA", ownership: "PUBLIC", employees: [1001, 5000], website: "https://www.elastic.co" },
  { name: "Faire", ats: "greenhouse", token: "faire", industry: "Retail / wholesale marketplace", hq: "San Francisco, CA", ownership: "PRIVATE", employees: [1001, 5000], website: "https://www.faire.com", stage: "GROWTH" },
  { name: "Flexport", ats: "greenhouse", token: "flexport", industry: "Logistics", hq: "San Francisco, CA", ownership: "PRIVATE", employees: [1001, 5000], website: "https://www.flexport.com" },
  { name: "GitLab", ats: "greenhouse", token: "gitlab", industry: "Technology", hq: "Remote (US)", ownership: "PUBLIC", employees: [1001, 5000], website: "https://about.gitlab.com" },
  { name: "Klaviyo", ats: "greenhouse", token: "klaviyo", industry: "Technology / marketing", hq: "Boston, MA", ownership: "PUBLIC", employees: [1001, 5000], website: "https://www.klaviyo.com" },
  { name: "Lucid Motors", ats: "greenhouse", token: "lucidmotors", industry: "Manufacturing / automotive", hq: "Newark, CA", ownership: "PUBLIC", employees: [5001, 10000], website: "https://lucidmotors.com" },
  { name: "Lyft", ats: "greenhouse", token: "lyft", industry: "Transportation", hq: "San Francisco, CA", ownership: "PUBLIC", employees: [1001, 5000], website: "https://www.lyft.com" },
  { name: "MongoDB", ats: "greenhouse", token: "mongodb", industry: "Technology", hq: "New York, NY", ownership: "PUBLIC", employees: [5001, 10000], website: "https://www.mongodb.com" },
  { name: "Okta", ats: "greenhouse", token: "okta", industry: "Technology / security", hq: "San Francisco, CA", ownership: "PUBLIC", employees: [5001, 10000], website: "https://www.okta.com" },
  { name: "Oscar Health", ats: "greenhouse", token: "oscar", industry: "Insurance / healthcare", hq: "New York, NY", ownership: "PUBLIC", employees: [1001, 5000], website: "https://www.hioscar.com" },
  { name: "Oura", ats: "greenhouse", token: "oura", industry: "Healthcare technology", hq: "San Francisco, CA / Oulu, Finland", ownership: "PRIVATE", employees: [501, 5000], website: "https://ouraring.com", stage: "GROWTH" },
  { name: "Pinterest", ats: "greenhouse", token: "pinterest", industry: "Technology", hq: "San Francisco, CA", ownership: "PUBLIC", employees: [1001, 5000], website: "https://www.pinterest.com" },
  { name: "Robinhood", ats: "greenhouse", token: "robinhood", industry: "Financial services", hq: "Menlo Park, CA", ownership: "PUBLIC", employees: [1001, 5000], website: "https://robinhood.com" },
  { name: "Roblox", ats: "greenhouse", token: "roblox", industry: "Technology / gaming", hq: "San Mateo, CA", ownership: "PUBLIC", employees: [1001, 5000], website: "https://www.roblox.com" },
  { name: "Samsara", ats: "greenhouse", token: "samsara", industry: "Transportation / IoT", hq: "San Francisco, CA", ownership: "PUBLIC", employees: [1001, 5000], website: "https://www.samsara.com" },
  { name: "SoFi", ats: "greenhouse", token: "sofi", industry: "Banking", hq: "San Francisco, CA", ownership: "PUBLIC", employees: [1001, 5000], website: "https://www.sofi.com" },
  { name: "Stripe", ats: "greenhouse", token: "stripe", industry: "Financial services", hq: "South San Francisco, CA", ownership: "PRIVATE", employees: [5001, 10000], website: "https://stripe.com" },
  { name: "Toast", ats: "greenhouse", token: "toast", industry: "Technology / restaurants", hq: "Boston, MA", ownership: "PUBLIC", employees: [5001, 10000], website: "https://pos.toasttab.com" },
  { name: "Upstart", ats: "greenhouse", token: "upstart", industry: "Financial services / lending", hq: "San Mateo, CA", ownership: "PUBLIC", employees: [1001, 5000], website: "https://www.upstart.com" },
  { name: "Verkada", ats: "greenhouse", token: "verkada", industry: "Technology / security", hq: "San Mateo, CA", ownership: "PRIVATE", employees: [1001, 5000], website: "https://www.verkada.com", stage: "GROWTH" },
  { name: "Zocdoc", ats: "greenhouse", token: "zocdoc", industry: "Healthcare technology", hq: "New York, NY", ownership: "PRIVATE", employees: [501, 5000], website: "https://www.zocdoc.com" },
  { name: "Zscaler", ats: "greenhouse", token: "zscaler", industry: "Technology / security", hq: "San Jose, CA", ownership: "PUBLIC", employees: [5001, 10000], website: "https://www.zscaler.com" },
  // Lever
  { name: "Palantir", ats: "lever", token: "palantir", industry: "Technology / government contractor", hq: "Denver, CO", ownership: "PUBLIC", employees: [1001, 5000], website: "https://www.palantir.com" },
  { name: "Spotify", ats: "lever", token: "spotify", industry: "Technology / media", hq: "Stockholm, Sweden (US: New York, NY)", ownership: "PUBLIC", employees: [5001, 10000], website: "https://www.spotify.com" },
  { name: "Veeva Systems", ats: "lever", token: "veeva", industry: "Pharmaceutical & life sciences software", hq: "Pleasanton, CA", ownership: "PUBLIC", employees: [5001, 10000], website: "https://www.veeva.com" },
  { name: "Zoox", ats: "lever", token: "zoox", industry: "Transportation / autonomous vehicles", hq: "Foster City, CA", ownership: "PRIVATE", employees: [1001, 5000], website: "https://zoox.com" },
  // Ashby
  { name: "OpenAI", ats: "ashby", token: "openai", industry: "Technology / AI", hq: "San Francisco, CA", ownership: "PRIVATE", employees: [1001, 5000], website: "https://openai.com", stage: "GROWTH" },
  { name: "Snowflake", ats: "ashby", token: "snowflake", industry: "Technology / data", hq: "Bozeman, MT", ownership: "PUBLIC", employees: [5001, 10000], website: "https://www.snowflake.com" },
  { name: "Plaid", ats: "ashby", token: "plaid", industry: "Financial services", hq: "San Francisco, CA", ownership: "PRIVATE", employees: [501, 5000], website: "https://plaid.com" },
  { name: "Ramp", ats: "ashby", token: "ramp", industry: "Financial services", hq: "New York, NY", ownership: "PRIVATE", employees: [501, 5000], website: "https://ramp.com", stage: "GROWTH" },
  { name: "Notion", ats: "ashby", token: "notion", industry: "Technology", hq: "San Francisco, CA", ownership: "PRIVATE", employees: [501, 5000], website: "https://www.notion.so", stage: "GROWTH" },
  { name: "Harvey", ats: "ashby", token: "harvey", industry: "Technology / legal AI", hq: "San Francisco, CA", ownership: "PRIVATE", employees: [201, 1000], website: "https://www.harvey.ai", stage: "GROWTH" },
  // SmartRecruiters
  { name: "Intuitive Surgical", ats: "smartrecruiters", token: "Intuitive", industry: "Healthcare / medical devices", hq: "Sunnyvale, CA", ownership: "PUBLIC", employees: [10001, null], website: "https://www.intuitive.com" },
  { name: "AbbVie", ats: "smartrecruiters", token: "AbbVie", industry: "Pharmaceutical & life sciences", hq: "North Chicago, IL", ownership: "PUBLIC", employees: [10001, null], website: "https://www.abbvie.com" },
  { name: "Western Digital", ats: "smartrecruiters", token: "WesternDigital", industry: "Manufacturing / technology hardware", hq: "San Jose, CA", ownership: "PUBLIC", employees: [10001, null], website: "https://www.westerndigital.com" },
  { name: "Experian", ats: "smartrecruiters", token: "Experian", industry: "Financial services / data", hq: "Dublin, Ireland (US: Costa Mesa, CA)", ownership: "PUBLIC", employees: [10001, null], website: "https://www.experian.com" },
  { name: "Public Storage", ats: "smartrecruiters", token: "PublicStorage", industry: "Real estate", hq: "Glendale, CA", ownership: "PUBLIC", employees: [5001, 10000], website: "https://www.publicstorage.com" },
];

/** Fictional companies used by the demo connectors. */
export const DEMO_COMPANIES: { name: string; industry: string; hq: string; ownership: "PUBLIC" | "PRIVATE"; employees: [number, number | null]; website: string }[] = [
  { name: "Northwind Mutual Insurance", industry: "Insurance", hq: "Columbus, OH", ownership: "PRIVATE", employees: [5001, 10000], website: "https://northwind.example.com" },
  { name: "Contoso Freight & Logistics", industry: "Logistics", hq: "Memphis, TN", ownership: "PUBLIC", employees: [10001, null], website: "https://contoso.example.com" },
  { name: "Fabrikam Health System", industry: "Healthcare", hq: "Charlotte, NC", ownership: "PRIVATE", employees: [10001, null], website: "https://fabrikam.example.com" },
  { name: "Tailspin National Bank", industry: "Banking", hq: "Charlotte, NC", ownership: "PUBLIC", employees: [10001, null], website: "https://tailspin.example.com" },
  { name: "Woodgrove Software", industry: "Technology", hq: "Seattle, WA", ownership: "PUBLIC", employees: [1001, 5000], website: "https://woodgrove.example.com" },
  { name: "Adventure Works Manufacturing", industry: "Manufacturing", hq: "Milwaukee, WI", ownership: "PRIVATE", employees: [1001, 5000], website: "https://adventureworks.example.com" },
  { name: "Litware Energy", industry: "Energy", hq: "Houston, TX", ownership: "PUBLIC", employees: [5001, 10000], website: "https://litware.example.com" },
  { name: "Proseware Telecom", industry: "Telecommunications", hq: "Denver, CO", ownership: "PUBLIC", employees: [10001, null], website: "https://proseware.example.com" },
  { name: "Alpine Ski House Retail", industry: "Retail", hq: "Minneapolis, MN", ownership: "PUBLIC", employees: [10001, null], website: "https://alpineskihouse.example.com" },
  { name: "Blue Yonder University", industry: "Higher education", hq: "Ann Arbor, MI", ownership: "PRIVATE", employees: [5001, 10000], website: "https://blueyonder.example.edu" },
  { name: "Graphic Design Institute", industry: "Education", hq: "Phoenix, AZ", ownership: "PRIVATE", employees: [51, 200], website: "https://gdi.example.com" },
  { name: "Margie's Travel", industry: "Travel", hq: "Toronto, Canada", ownership: "PRIVATE", employees: [201, 500], website: "https://margies.example.com" },
];
