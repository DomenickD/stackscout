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

## Backlog (not started)

See `ROADMAP.md` for the full prioritized feature list (affiliate revenue,
organic traffic calculators, automated deal discovery, autonomous
maintenance). Pull individual items into this table as `TODO` when work
actually starts on them.

## Blocked / needs owner action

- eBay Partner Network approval — owner must apply at
  https://partnernetwork.ebay.com/; agents must not submit the
  application or accept the agreement.
- Setting real `EBAY_12`..`EBAY_24` Railway variables — requires approved,
  owner-generated affiliate links. Never invent these.
- Installing the 4-hourly local health check
  (`scripts/monitor.sh --install`) — owner must run this themselves;
  agents should not install persistent scheduled tasks without explicit
  approval.
