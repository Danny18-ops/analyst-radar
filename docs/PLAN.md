# Technical plan

**Goal:** surface relevant US analyst roles within minutes of posting, with honest sponsorship and company-size signals, and make applying and tracking fast.

1. **Repo and stack:** new repo; Next.js + TypeScript, PostgreSQL/Prisma, Redis/BullMQ worker, Tailwind, Docker Compose.
2. **Schema:** normalized tables for jobs, companies, sources, job-source links, skills, sponsorship and size evidence, provenance, dedup records, users, saved jobs, applications, alerts and refresh runs.
3. **MVP:** demo connectors plus compliant ATS connectors (Greenhouse, Lever, Ashby, SmartRecruiters), seeded with 51 verified company boards.
4. **Product:** dashboard, filtered feed, job and company detail pages, labels, dedup, tracker, alerts, settings, sources admin.
5. **Optional connectors:** Adzuna and USAJOBS with free keys; stubs that document the access needed for LinkedIn, Workday, iCIMS, Oracle, PageUp, Jobright, HiringCafe and TSenet.
6. **Quality:** unit and integration tests, typecheck, lint, production build.

## Credentials
None are needed to run. Optional: Adzuna and USAJOBS keys, SMTP login for email alerts, Slack or Discord webhook URLs.

## Next steps
- Grow the company list, especially large insurance, logistics, healthcare, banking and manufacturing employers that use Greenhouse, Lever, Ashby or SmartRecruiters.
- Company-size enrichment from SEC EDGAR filings (needs a contact email in the User-Agent, per SEC policy).
- Historical sponsorship data from public DOL LCA disclosure files, shown as a separate company-level signal and never as a promise for a specific job.
- Resume upload to extract skills and keywords automatically.
