# PROJECT_STATUS.md

Last updated: 2026-12-14 (pre-deployment)

## Production URL

Not yet deployed. Will be the Railway-generated `https://*.up.railway.app`
domain once Phase E/F (deploy + verify) completes — see `DEPLOYMENT.md`.

## Architecture

Node.js 20+, native `node:http`, vanilla HTML/CSS/JS, no required npm
dependencies, no build step. Full details in `AGENTS.md`.

Files:
- `server.js` — HTTP server, affiliate-link validation, security headers,
  routing, canonical/OG URL substitution, robots.txt/sitemap.xml
- `calc.js` — pure calculator logic (shared by browser + tests)
- `index.html` / `style.css` / `app.js` — homepage calculator UI
- `about.html`, `faq.html`, `methodology.html`, `disclosure.html`,
  `privacy.html`, `404.html` — static content pages
- `test.js` — Node built-in test runner, unit + integration tests
- `monitor.sh` — production health-check script, optional Windows Task
  Scheduler install
- `publish.sh` — one-time GitHub repo creation (not needed; repo exists)

## Deployment status

**Not yet deployed to Railway.** Repository is connected to GitHub
(`DomenickD/stackscout`). Railway CLI is installed and authenticated
(`railway whoami` succeeds). Next step: link/create the Railway project
and deploy — see `DEPLOYMENT.md`.

## Implemented functionality

- NAS storage calculator: no-parity, RAID 5, RAID 6, configurable prices,
  configurable bay count, cheapest-configuration selection, price reset
- eBay product search links, upgraded to affiliate links automatically
  when `EBAY_*` env vars are set
- Conditional affiliate disclosure banner (only shown when at least one
  affiliate link is configured)
- `/health` endpoint
- SEO: per-request canonical URLs, Open Graph tags, `robots.txt`,
  `sitemap.xml`, custom 404 page
- Security headers: CSP (no `unsafe-inline`), HSTS, X-Frame-Options,
  Referrer-Policy, Permissions-Policy
- About, FAQ, Methodology, Affiliate Disclosure, Privacy Policy pages
- Automated test suite (16 tests as of this writing), GitHub Actions CI

## Known issues

- None currently tracked. Check `TASKS.md` for in-progress work.

## Active integrations

- GitHub: `https://github.com/DomenickD/stackscout` (connected)
- Railway: CLI authenticated, project not yet created/linked
- eBay Partner Network: not yet applied for — ordinary (non-affiliate)
  eBay search links are shown until `EBAY_*` vars are set

## Required environment variables

All optional — the app runs with none of them set.

| Variable | Purpose |
|---|---|
| `PORT` | Set automatically by Railway |
| `EBAY_12`, `EBAY_16`, `EBAY_18`, `EBAY_20`, `EBAY_22`, `EBAY_24` | Approved eBay Partner Network links per drive size. Must be `https://` and host `www.ebay.com`, `ebay.com`, `ebay.us`, or `rover.ebay.com` with no embedded credentials, or the server refuses to start. |
| `SITE_URL` | Only used by `monitor.sh`/`test.js` when checking a deployed instance |

See `.env.example`.

## Pending manual steps (require the owner)

- Approve/complete Railway deployment prompts if interactive auth is
  needed (`railway login`)
- Apply to the eBay Partner Network at
  https://partnernetwork.ebay.com/ (see prepared application description
  in `DEPLOYMENT.md` or ask an agent to regenerate it)
- Set real `EBAY_*` values as Railway service variables once approved
- Opt in to local health monitoring: `./monitor.sh --site-url <url> --install`
  (not installed automatically)

## Last verified test results

`npm test` — 16/16 passing (local run, 2026-12-14). See `CHANGELOG.md` for
what the suite covers.

## Recommended next task

Deploy to Railway (`DEPLOYMENT.md`), then run production verification,
then update this file's "Production URL" and "Deployment status" sections.
