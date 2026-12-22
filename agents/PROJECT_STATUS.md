# PROJECT_STATUS.md

Last updated: 2026-12-22

## Current release · RigBadger

SS-22 adds a sitewide privacy link and explains potential Rakuten referrals. No Rakuten tracking is enabled. Before adding links, review consent, opt-out handling, disclosures, advertiser approval and the current privacy wording.

SS-21 links the FAQ to all tools and guides and adds a 100 TB example to the used drive guide. All 44 tests passed, both pages checked in Chrome. Google read all 14 sitemap entries Dec 21.

SS-18 adds three buyer guides, a 100 TB preset and ordinary Newegg and B&H links. Six tools, fourteen sitemap URLs. Tested 44 local checks plus Chrome at widths of 320, 375 and 1280. No new affiliate tracking. Three scheduled GitHub runs passed. Device-local AI reviews are separate from GitHub.

Dec 18 baseline before guides: Google read 11 URLs Dec 17. Both newest tools discovered but not indexed. Zero impressions and clicks reported through Dec 16. EPN decision unconfirmed.

## Calculator release

SS-17 adds /hard-drive-lot-calculator and /mini-pc-cost-calculator. Six tools and eleven sitemap entries. Local checks passed (43 tests, both new tools at 320, 375 and 1280 pixels, all six example results in Chrome). Public GitHub monitoring is configured on push, manual dispatch and every six hours. Check Actions for live results. The new search links are untracked. EPN and live Browse access are separate.

## Previous release

Private development milestone SS-15 is complete. All 38 local tests passed, including the offline deal engine. See [DEALS.md](DEALS.md). No live API calls, historical data, public deals page or scheduled ingestion. Real eBay responses still require validation. The last verified public release is 78f9841 with 21 passing production checks.

The public brand is RigBadger. Keep the existing StackScout Railway URL, GitHub repo, Google property and pending EPN application. See DECISIONS.md for the $20 received-payout milestone and migration sequence.

- Four tools and nine sitemap pages. New routes /vram-calculator and /gpu-value-calculator share public/calc.js. public/nav.html is injected by src/server.js.
- 25 local tests passed. Browser checks covered responsive layout, custom inputs, invalid values, reset and passing a memory estimate into offer comparisons.
- The original Google submission discovered seven pages. Check discovery of the two new URLs separately.

## Day 2 baseline before RigBadger

- COMPLETE — public GitHub repository, main only at inspection (f0f9456), clean checkout, passing CI. Railway served the NAS tool, six sitemap pages and ordinary eBay searches. Baseline 18 local and 12 monitor tests passed.
- PARTIALLY COMPLETE — Phase 2. This release adds /electricity-calculator (public/electricity.html and electricity.js), per-row usable TB costs and stricter price checks. No previous Phase 2 branch found. Browser-agent completion unknown.
- NOT STARTED in this checkout — ingestion, historical prices, deal pages and business analytics.
- PENDING EXTERNAL APPROVAL — eBay confirmed receipt of the StackScout Partner Network application on December 15. Do not reapply. Leave links untracked during review.
- BLOCKED — live pricing requires separate API access. See MONETIZATION.md.
- Google Search Console verified the production URL prefix via HTML tag on December 15, 2026. Keep GOOGLE_SITE_VERIFICATION in Railway. Google read /sitemap.xml successfully and discovered seven pages. Indexing, Bing verification, traffic and earnings remain unconfirmed.
- Release verification — fd59701 active on Railway. GitHub Actions, 19/19 local tests, 15/15 monitor tests, desktop interactions and 375px layout passed. Verify production against the current revision using AUTOMATION.md after each push.

## Production URL

https://stackscout-production.up.railway.app

## Architecture

Node.js 20+, native `node:http`, vanilla HTML/CSS/JS, no required npm
dependencies, no build step. Full details in `AGENTS.md`.

Files (reorganized 2026-12-14 — see `agents/AGENTS.md` "Repository layout"):
- `src/server.js` — HTTP server, affiliate-link validation, security
  headers, routing, canonical/OG URL substitution, robots.txt/sitemap.xml
- `public/calc.js` — pure calculator logic (shared by browser + tests)
- `public/index.html` / `public/style.css` / `public/app.js` — homepage
  calculator UI
- `public/about.html`, `public/faq.html`, `public/methodology.html`,
  `public/disclosure.html`, `public/privacy.html`, `public/404.html` —
  static content pages
- `test/test.js` — Node built-in test runner, unit + integration tests
- `scripts/monitor.sh` — production health-check script, optional
  Windows Task Scheduler install
- `scripts/publish.sh` — one-time GitHub repo creation (not needed; repo
  exists)
- `agents/` — this file and the rest of the multi-agent docs

## Deployment status

**Live on Railway**, project "StackScout", service `stackscout`,
production environment, connected to GitHub (`DomenickD/stackscout`,
`main` branch) for auto-deploy on push. Public domain generated
(`stackscout-production.up.railway.app`). Start command, `/health`
healthcheck (60s timeout) and restart policy are set directly on the
Railway service config (not via the now-deprecated `railway.json` — see
`DEPLOYMENT.md`). Verified 2026-12-14: homepage, all static pages,
`/health`, `robots.txt`, `sitemap.xml` all return correct responses;
`/source.zip` and other unknown routes correctly 404; deploy logs show no
application errors; no console errors in a live browser check.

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
- Search Console / Bing Webmaster Tools site-verification meta tags on the
  homepage, injected only when `GOOGLE_SITE_VERIFICATION`/
  `BING_SITE_VERIFICATION` are set and pass a strict token-format check
- Automated test suite (19 local tests), GitHub Actions CI

## Known issues

- Example prices only. No scheduled StackScout task found on this machine. Check `TASKS.md` for in-progress work.

## Active integrations

- GitHub: `https://github.com/DomenickD/stackscout` (connected, auto-deploy on push to `main`)
- Railway: project "StackScout" (workspace: domenickd's Projects), service
  `stackscout`, production environment — live
- eBay Partner Network: under review — ordinary (non-affiliate)
  eBay search links are shown until `EBAY_*` vars are set

## Required environment variables

All optional — the app runs with none of them set.

| Variable | Purpose |
|---|---|
| `PORT` | Set automatically by Railway |
| `EBAY_12`, `EBAY_16`, `EBAY_18`, `EBAY_20`, `EBAY_22`, `EBAY_24` | Approved eBay Partner Network links per drive size. Must be `https://` and host `www.ebay.com`, `ebay.com`, `ebay.us`, or `rover.ebay.com` with no embedded credentials, or the server refuses to start. |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` | Search Console / Bing Webmaster Tools ownership tokens. Rendered as a `<meta>` tag on the homepage only if present and `/^[A-Za-z0-9_-]{1,256}$/`; otherwise silently ignored. |
| `SITE_URL` | Only used by `scripts/monitor.sh`/`test/test.js` when checking a deployed instance |

See `.env.example`.

## Historical deployment checks

- `npm test` (local, spawns its own server) — 18/18 passing, 2026-12-14
- `node test/test.js https://stackscout-production.up.railway.app --log`
  (production checks) — 12/12 passing, 2026-12-14
- Full repo reorg into `public/`/`src/`/`test/`/`scripts/`/`agents/`
  verified 2026-12-14: `npm start` and `npm test` both pass from the new
  layout, pushed, auto-deployed to Railway (deployment
  `153b6c7e-f725-4a8c-abb6-cd673c085293`, status SUCCESS, logs clean),
  and re-verified live with 12/12 production checks passing
- Manual production checks (2026-12-14): homepage, /health, all static
  pages 200; unknown routes and /source.zip 404; robots.txt/sitemap.xml
  reachable with correct absolute URLs; security headers present; no
  console errors in a live browser check; deploy logs clean

## Recommended next task

Recheck calculator indexing and search impressions at the next weekly review. Track enrollment separately (SS-19). Validate Browse in sandbox when keys are available (SS-16). Confirm production permission separately (SS-07).
