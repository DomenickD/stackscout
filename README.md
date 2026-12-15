# StackScout

Live: https://stackscout-production.up.railway.app

A NAS drive cost calculator for homelab, self-hosting and storage buyers:
enter a storage target, bay count and RAID level, and it finds the
cheapest drive configuration from the prices you enter, including cost
per usable terabyte. The [electricity calculator](/public/electricity.html) at
`/electricity-calculator` estimates annual energy use and running costs.
See [project status](agents/PROJECT_STATUS.md) and [operations](agents/AUTOMATION.md).

Node.js 20+, native `node:http`, vanilla HTML/CSS/JS. No required npm
dependencies, no build step. The example drive prices are illustrative,
not live retailer pricing.

## Run locally

```sh
npm start
```

Visit http://localhost:3000. In another terminal:

```sh
npm test
```

`npm test` unit-tests the calculator logic and spawns its own local
server for integration tests — no running instance required first.

## Project layout

- `public/` — everything the server sends to a browser: `index.html` /
  `style.css` / `app.js` (homepage calculator UI), `calc.js` (pure
  calculator math, shared by the browser and `test/test.js`),
  `about.html`, `faq.html`, `methodology.html`, `disclosure.html`,
  `privacy.html`, `404.html`, `favicon.svg`
- `src/server.js` — HTTP server: routing, affiliate-link validation,
  security headers, canonical/OG URL substitution, `robots.txt`/`sitemap.xml`
- `test/test.js` — automated tests (Node's built-in test runner)
- `scripts/monitor.sh` — optional production health-check script
- `scripts/publish.sh` — one-time GitHub repo creation (not needed for
  this repo — it already exists; refuses to run on top of an existing `.git`)
- `agents/` — shared instructions and status docs for AI agents working
  in this repo (see below)

See `agents/AGENTS.md` for the fuller architecture notes and
contribution rules, `agents/PROJECT_STATUS.md` for current state, and
`agents/ROADMAP.md` / `agents/TASKS.md` for what's planned/in flight.
Note: since these moved out of the repo root, Claude Code/Codex/Gemini
CLI no longer auto-load them — point an agent at `agents/AGENTS.md`
explicitly.

## Deployment

Deployed to Railway from this GitHub repository (`main` branch
auto-deploys). See `agents/DEPLOYMENT.md` for setup, verification and env vars.

## Turning on commissions

1. Apply at https://partnernetwork.ebay.com/ with this site, and review
   eBay's current partner agreement and disclosure requirements.
2. Once approved, generate tracked links for each drive size with eBay's
   link generator.
3. Set them as Railway service variables: `EBAY_12`, `EBAY_16`,
   `EBAY_18`, `EBAY_20`, `EBAY_22`, `EBAY_24` (full HTTPS URLs; see
   `.env.example`). Redeploy. Only configured sizes show affiliate links
   — others keep showing plain eBay search links.

Commissions are never fabricated or assumed active; the homepage banner
only claims commissions may apply once a real affiliate link is
configured. Full disclosure: `/disclosure.html`.

## Monitoring (optional)

```sh
./scripts/monitor.sh --site-url https://your-service.up.railway.app --install
```

Checks the deployed site every 4 hours (retry/backoff, rotated log in
`health.log`), via Windows Task Scheduler (no admin rights) on Windows or
a crontab line elsewhere. Not installed automatically — run it yourself
when you're ready. Remove with `./scripts/monitor.sh --uninstall`. See
`agents/DEPLOYMENT.md` for details.
