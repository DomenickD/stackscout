# TASKS.md

Prioritized backlog. Statuses: `TODO`, `IN PROGRESS`, `BLOCKED`, `COMPLETE`.
Claim a task by setting it to `IN PROGRESS` before starting; update when
done. Add new tasks as they come up instead of letting work go untracked.

## Initial production deployment (this round)

| Task | Status |
|---|---|
| Audit repository, tooling, secrets hygiene | COMPLETE |
| Extract calculator logic into shared `calc.js` | COMPLETE |
| Split `index.html` into `index.html` + `style.css` + `app.js` | COMPLETE |
| Harden `server.js` (security headers, CSP, remove legacy zip route, canonical/OG substitution, robots.txt/sitemap.xml) | COMPLETE |
| Add About / FAQ / Methodology / Disclosure / Privacy / 404 pages | COMPLETE |
| Expand `test.js` to cover calculator edge cases + server integration | COMPLETE |
| Add `.gitignore` / `.env.example` | COMPLETE |
| Add GitHub Actions CI workflow | COMPLETE |
| Convert monitoring/publish scripts from `.cmd`/`.ps1` to bash (`monitor.sh`, `publish.sh`) | COMPLETE |
| Rewrite `README.md` for the git-based workflow | COMPLETE |
| Create shared agent docs (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `PROJECT_STATUS.md`, `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`, `DEPLOYMENT.md`) | COMPLETE |
| Local test run (`npm start`, `npm test`) | COMPLETE |
| Browser verification (desktop + mobile, console errors, links) | COMPLETE |
| Commit and push to GitHub | COMPLETE |
| Deploy to Railway (link/create project, generate domain) | COMPLETE — https://stackscout-production.up.railway.app |
| Production verification (homepage, /health, calculator, robots/sitemap, no exposed secrets) | COMPLETE |
| Prepare eBay Partner Network application description | COMPLETE — see `DEPLOYMENT.md` |
| Apply search-engine site-verification meta tag support (`StackScout-verification.patch`) | COMPLETE |
| Reorganize repo into `public/`/`src/`/`test/`/`scripts/`/`agents/` | COMPLETE |

## Current work

| ID | Status | Dependency and completion criteria |
|---|---|---|
| SS-01 | COMPLETE | Codex checked repository, live configuration and available account evidence. See PROJECT_STATUS.md. |
| SS-02 | COMPLETE | Invalid prices excluded, per-TB costs shown, reset tested. |
| SS-03 | COMPLETE | Electricity page, navigation, sitemap and first-party checks pass locally. |
| SS-04 | BLOCKED | EPN application received December 15. Await review. After approval configure six approved destinations and check disclosure and coverage without clicking. |
| SS-05 | COMPLETE | Google ownership verified via HTML tag. Sitemap status Success with seven discovered pages on December 15, 2026. |
| SS-10 | TODO | Confirm Bing property ownership and submit the sitemap. Record the processing result separately from Google. |
| SS-11 | COMPLETE | Codex — estimate local LLM inference memory and pass a minimum to SS-06. |
| SS-12 | COMPLETE | Codex — publish RigBadger branding on the existing hostname and record the payout milestone. |
| SS-06 | COMPLETE | Add a GPU value comparison with user-entered USD and VRAM, minimum memory filter, worked example, tests and sitemap coverage. |
| SS-13 | BLOCKED | After $20 received, recheck domain availability, first-year and renewal costs and obtain purchase approval. Follow DECISIONS.md. |
| SS-14 | TODO | Check Search Console discovery and indexing of both new calculator URLs. |
| SS-15 | COMPLETE | Private Browse adapter, ranking, expiry, synthetic demo and preview tested offline. See DEALS.md. |
| SS-16 | BLOCKED | With sandbox access, validate the Browse response shape and check sample exclusions. Keep real inventory private until SS-07 and a display review. |
| SS-07 | BLOCKED | Confirm developer activation and production Browse permission before ingestion. Require timestamps, shipping, condition, deduplication and stale-price suppression. |
| SS-08 | COMPLETE | Three successful scheduled runs verified Dec 18 including https://github.com/DomenickD/stackscout/actions/runs/50300262545. |
| SS-09 | TODO | After SS-04/05, compare weekly search clicks with EPN clicks and confirmed commissions. Record unavailable data as unknown. |
| SS-17 | COMPLETE | Both buying tools, navigation, sitemap, offline tests and browser checks complete. Scheduled follow-up in SS-08. |
| SS-18 | COMPLETE | Three tested guides, ordinary Newegg and B&H links, scheduled oversight and application preparation. |
| SS-19 | BLOCKED | Publisher enrollment requires owner identity, agreements and tax steps. No tracking before approval. |
| SS-20 | COMPLETE | Dec 21 review found 14 sitemap URLs and one indexed guide. |
| SS-21 | COMPLETE | Added FAQ and drive guide links and verified the storage example. |
| SS-22 | COMPLETE | Added privacy navigation, affiliate data flows and opt-out choices without enabling tracking. |
