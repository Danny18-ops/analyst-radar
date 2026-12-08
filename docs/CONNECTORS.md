# Connectors

Every source implements `Connector` (`src/lib/connectors/types.ts`) and is registered in `registry.ts`. Each can be enabled or disabled on the Sources page. Requests go through `src/lib/http.ts`: per-source token-bucket rate limit, 20 s timeout, up to 4 retries with exponential backoff and jitter on 429/5xx (honouring `Retry-After`), no retry on other 4xx.

| Key | Access | Timestamps | Notes |
|---|---|---|---|
| `greenhouse` | Public Job Board API, no key | exact (`first_published`), else `updated_at` (approximate) | Board token per company. Includes `application_deadline`. |
| `lever` | Public Postings API, no key | exact (`createdAt`) | Site name per company. Structured salary and workplace type. |
| `ashby` | Public Job Posting API, no key | exact (`publishedAt`) | Board name per company. Structured compensation. |
| `smartrecruiters` | Public Posting API, no key | exact (`releasedDate`) | One extra request per analyst-titled posting for the description. |
| `adzuna` | Free developer key | exact | Aggregator; descriptions are truncated snippets, so sponsorship/skills are weaker. Predicted salaries are ignored. |
| `usajobs` | Free API key + email User-Agent | day only | Most roles require US citizenship. |
| `mock-careers`, `mock-board` | none | exact | Fictional demo data; `DEMO_MODE=true`. |

## Not integrated (interface only)

| Key | Why | What would enable it |
|---|---|---|
| `linkedin` | No public jobs API for individuals; the user agreement forbids scraping. | Approved LinkedIn Talent Solutions partner access. Meanwhile use LinkedIn's own email alerts. |
| `jobright` | No public API or feed. | An official API key or export from Jobright. |
| `hiringcafe` | No documented API; most of its listings come from ATS boards already covered. | Written permission or a published API. |
| `tsenet` | No public API or RSS. | An official feed or export from the operator. |
| `workday` | No public job API; career-site JSON endpoints are undocumented. **Largest gap**: many big insurers, banks, hospitals, manufacturers and universities use Workday. | Employer-granted Workday Recruiting API access, or a licensed aggregator. |
| `icims` | APIs are customer-only. | Employer credentials or an employer-published XML syndication feed. |
| `oracle` | No documented public API for candidate sites. | Employer HCM REST credentials or a syndication feed. |
| `pageup` | No public API. | An employer-advertised RSS feed or employer credentials. |

## Adding a connector
1. Create `src/lib/connectors/<key>.ts` exporting a `Connector`. Map the source into `NormalizedPosting` (set `isCompanyCareerPage`, `postedAtAccuracy`, and `snapshot: true` only if each fetch returns the complete current set).
2. Add it to `CONNECTORS` in `registry.ts`, then run `npm run db:seed` to create the `Source` row.
3. Add a fixture and a test in `tests/connectors.test.ts`.
4. Only use official APIs, public feeds or user-provided access. Respect rate limits and terms.
