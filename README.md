# 📡 Analyst Radar

A personal job discovery platform for **US analyst roles** (data, business, BI, product, systems, operations, financial and related). It pulls fresh postings from compliant sources, filters out noise and staffing firms, labels visa sponsorship and company size, ranks each job against your profile with a transparent score, and tracks your applications.

It runs as a normal web app on your own computer. Open it in any browser, or install it as an app from Chrome or Edge (address bar → **Install**) for a dock icon and its own window.

> **Limits:** Analyst Radar only sees the sources listed on its **Sources** page and the company boards you configure. It does not cover every job on the internet. LinkedIn, Workday, iCIMS, Oracle, PageUp, Jobright, HiringCafe and TSenet have no permitted API today, so they are listed as "not integrated" with what access would be needed. No scraping, no CAPTCHA or login bypass. It cannot guarantee interviews; it helps you apply faster to better-fitting roles.

## Quick start (Mac, one command)

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and start it.
2. Clone this repo, then double-click **`bin/start-mac.command`** (or run it in Terminal).
   - First run creates `.env` and opens it. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD`, save, and run it again.
3. Your browser opens http://localhost:3000. Sign in with the email and password from `.env`.

Equivalent manual commands:

```bash
cp .env.example .env              # then edit ADMIN_EMAIL, ADMIN_PASSWORD, AUTH_SECRET
docker compose up -d --build      # starts Postgres, Redis, the web app and the refresh worker
open http://localhost:3000
```

It keeps running in the background and restarts with Docker. Stop it with `docker compose down` (your data stays in the `pgdata` volume).

## Running without Docker

Needs Node 22+, PostgreSQL 16 and (optionally) Redis.

```bash
npm install
cp .env.example .env   # point DATABASE_URL at your Postgres
npm run setup          # migrations + seed (admin user, sources, 51 company boards)
npm run build && npm start   # web app on :3000
npm run worker               # in a second terminal: scheduled refreshes, alerts, expiry
```

Useful: `npm run refresh` (run all due sources once), `npm run refresh -- greenhouse --target=stripe` (one board), `DEMO_MODE=true npm run db:seed` (adds fictional demo jobs).

## What you get

| Area | What it does |
|---|---|
| **Dashboard** | Counts for last 15 min / hour / today, sponsorship-available roles, best matches of the past 3 days, large companies hiring analysts, source health, follow-ups due. |
| **Job feed** | Filters: last 15 min, 1 h, 3 h, 24 h, today, 3 days, week, custom range; role category; sponsorship; company size (100+/500+/1k+/10k+/any); remote/hybrid/onsite; location; min match; min salary; direct employers only. Sorts: newest, best match, sponsorship first, large companies, salary, recently active companies, remote-first. |
| **Job detail** | All fields (salary, degree, years, skills, qualifications, deadline, resume keywords…), score breakdown with gaps, sponsorship evidence with the exact source text and confidence, every source link with the company career page marked as the preferred application link, merged duplicates, and field-level provenance. |
| **Company page** | Employee range with evidence and confidence, HQ, industry, public/private, established vs growth, website/LinkedIn/active jobs links, hiring activity for 24 h / 3 d / 7 d / 30 d, departments, locations, expanding-hiring signal. |
| **Saved and Tracker** | Stages: Discovered → Saved → Applied → Referral requested → Recruiter contacted → Interview scheduled → Rejected / Offer / Archived, with application date, resume version, cover letter, referral and recruiter contacts, interview dates, follow-up reminders, notes and source URL. |
| **Alerts** | Browser notifications, email (SMTP), Slack or Discord webhooks. Criteria: posted within N minutes, sponsorship only, min company size, companies with multiple openings, keyword, location, min match score. |
| **Settings** | Your degree, experience, skills, resume keywords, sponsorship need, locations, salary floor, staffing toggle; editable role categories, title patterns and keywords; extra excluded terms or opt-ins (e.g. "clinical"). |
| **Sources (admin)** | Enable/disable each connector, refresh interval, refresh now, health, consecutive failures and back-off, per-board errors, recent runs, limitations and access requirements. |
| **Excluded (admin debug)** | Every filtered job with its reason, including "Excluded staffing company: …". |

## Sources

| Source | Status | Keys |
|---|---|---|
| Greenhouse job boards | ✅ live (public API) | none |
| Lever postings | ✅ live (public API) | none |
| Ashby job boards | ✅ live (public API) | none |
| SmartRecruiters postings | ✅ live (public API) | none |
| Adzuna (aggregator) | ✅ optional | free `ADZUNA_APP_ID` / `ADZUNA_APP_KEY` |
| USAJOBS (federal) | ✅ optional | free `USAJOBS_API_KEY` + your email |
| LinkedIn, Jobright, HiringCafe, TSenet, Workday, iCIMS, Oracle Recruiting, PageUp | ⛔ interface only | see [docs/CONNECTORS.md](docs/CONNECTORS.md) |

The seed list has 51 company boards (verified live on 2026-12-08). Add more on **Companies** by pasting a careers URL from Greenhouse, Lever, Ashby or SmartRecruiters.

## Docs

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): stack, data model, pipeline, scoring
- [docs/CONNECTORS.md](docs/CONNECTORS.md): every source, its limits, and how to add one
- [docs/PLAN.md](docs/PLAN.md): the technical plan and what's next

## Tests

```bash
npm test          # unit tests: classifiers, extraction, dedup, scoring, connectors, HTTP retry
npm run test:db   # pipeline integration test against a Postgres database named *test*
npm run typecheck && npm run lint
```
