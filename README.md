# StackScout

Live: https://stackscout-production.up.railway.app

A NAS drive cost calculator for homelab, self-hosting and storage buyers:
enter a storage target, bay count and RAID level, and it finds the
cheapest drive configuration from the prices you enter, including cost
per usable terabyte.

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

- `server.js` — HTTP server: routing, affiliate-link validation, security
  headers, canonical/OG URL substitution, `robots.txt`/`sitemap.xml`
- `calc.js` — pure calculator math, shared by the browser and `test.js`
- `index.html` / `style.css` / `app.js` — homepage calculator UI
- `about.html`, `faq.html`, `methodology.html`, `disclosure.html`,
  `privacy.html`, `404.html` — static content pages
- `test.js` — automated tests (Node's built-in test runner)
- `monitor.sh` — optional production health-check script
- `publish.sh` — one-time GitHub repo creation (not needed for this repo
  — it already exists; refuses to run on top of an existing `.git`)

See `AGENTS.md` for the fuller architecture notes and contribution rules
(shared by any AI agent working in this repo), `PROJECT_STATUS.md` for
current state, and `ROADMAP.md` / `TASKS.md` for what's planned/in flight.

## Deployment

Deployed to Railway from this GitHub repository (`main` branch
auto-deploys). See `DEPLOYMENT.md` for setup, verification and env vars.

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
./monitor.sh --site-url https://your-service.up.railway.app --install
```

Checks the deployed site every 4 hours (retry/backoff, rotated log in
`health.log`), via Windows Task Scheduler (no admin rights) on Windows or
a crontab line elsewhere. Not installed automatically — run it yourself
when you're ready. Remove with `./monitor.sh --uninstall`. See
`DEPLOYMENT.md` for details.
