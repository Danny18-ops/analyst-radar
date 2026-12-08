# Architecture

## Stack
- **Next.js 15 (App Router) + TypeScript**: server-rendered pages and a REST API under `/api`.
- **PostgreSQL + Prisma**: normalized schema in `prisma/schema.prisma`.
- **Redis + BullMQ**: `src/worker/index.ts` runs a scheduler tick every minute, enqueues due sources as separate jobs (3 attempts, exponential backoff), then expires stale jobs and evaluates alerts. Without `REDIS_URL` it falls back to an in-process loop.
- **Tailwind CSS v4**, installable as a PWA (`src/app/manifest.ts`).
- **Auth**: email + bcrypt password, signed HTTP-only JWT cookie (`jose`), `ADMIN`/`USER` roles. Middleware guards every page and API; admin routes check the role again server-side.
- **Logging and monitoring**: `pino` structured logs with secret redaction; `captureError()` forwards errors to `ERROR_WEBHOOK_URL` if set.
- **Docker**: one image for web, worker and migrations; `docker-compose.yml` adds Postgres and Redis.

## Data model (main tables)
`User`, `UserPreference`, `RoleCategory` · `Company`, `CompanySizeEvidence` · `Source`, `SourceTarget` (one row per company board), `RefreshRun` · `Job`, `JobSource` (job ↔ source links, many per job), `Skill`, `JobSkill`, `SponsorshipEvidence`, `FieldProvenance`, `DedupRecord` · `SavedJob`, `Application`, `ApplicationEvent`, `MatchScore` · `Alert`, `AlertDelivery` · `AuditLog`.

## Ingestion pipeline (`src/lib/refresh.ts`, `src/lib/ingest/`)
1. **Fetch**: a connector returns `NormalizedPosting[]` for one board. Titles are pre-filtered (`/analyst|analytics|insights|BI|reporting|FP&A/`) before any detail requests.
2. **Analyze** (`analyze.ts`, pure): location parsing (US detection), workplace type, role classification, staffing detection, sponsorship classification, skills, degree, years, salary, deadline, qualifications, resume keywords, MinHash signature.
3. **Deduplicate** in order: same source + external ID → canonical URL (tracking parameters stripped) → company + normalized title + location key → same company with title similarity ≥ 0.6 and description MinHash similarity ≥ 0.7. Merges are logged in `DedupRecord`.
4. **Merge**: career-page data wins; the earliest posting time is kept; stronger sponsorship evidence wins; each source description keeps its own evidence row.
5. **Persist** job, links (the company career page becomes the preferred application source), skills, evidence and provenance, then **score** for each user.
6. **Stale detection**: ATS connectors return full snapshots, so a link missing from a successful run gets `removedAt`; a job whose links are all removed is expired. Jobs not re-verified for `STALE_DAYS` or past their deadline also expire.
7. **Health**: each run is a `RefreshRun`; sources track consecutive failures and back off up to 16× their interval.

## Classification
- **Roles** (`classify/roles.ts`): categories with title patterns (text or `/regex/`), keywords and priority, all editable in Settings. The most specific title pattern wins. Default excluded terms (laboratory, claims, clinical, SOC/cyber, payroll…) can be re-allowed per user. Generic "Analyst" titles count only with ≥3 data signals in the description.
- **Staffing** (`classify/staffing.ts`): known-firm list, name signals (staffing, recruiting, talent solutions, workforce solutions…), or ≥2 description signals (our client, W2/C2C, end client, prime vendor…).
- **Sponsorship** (`classify/sponsorship.ts`): explicit negative phrases win; explicit positive phrases next; ambiguous mentions → *uncertain* (30%); nothing → *not mentioned*. Contradictions → *uncertain*. Confidence is never 100%, and the matched sentence is stored.

## Scoring (`src/lib/match.ts`)
100 points: role relevance 22, skills overlap 18, degree 8, experience 10, sponsorship 10, location 6, company size 6, direct employer 5, recency 5, resume keywords 5, salary 5. Hard caps: explicit no-sponsorship (when you need it) ≤ 40, non-US ≤ 30, weak role relevance ≤ 35. Unknown fields get partial, not full, credit. Gaps are listed.

## Security and privacy
HTTP-only session cookie, bcrypt hashes, login rate limit (10 / 15 min / IP), per-user API rate limits, zod validation on every write, security headers, webhook URLs and emails stored server-side only and masked in the UI, audit log of logins and changes, logs redact secrets. The web container binds to `127.0.0.1` only.
