# DEPLOYMENT.md

## Hosting

**Live.** Railway project "StackScout" (workspace: domenickd's Projects),
service `stackscout`, production environment, deploying from the GitHub
repository `https://github.com/DomenickD/stackscout` (`main` branch) so
pushes auto-redeploy. Public domain:
`https://stackscout-production.up.railway.app`. No database, no
additional services.

## One-time setup (already done; kept for reference)

1. `railway login` (interactive; only needed once per machine/account)
2. From the repository root: `railway link --project <id>` to attach to
   the StackScout project
3. Set affiliate variables once approved (optional, see below):
   `railway variables --set EBAY_16=https://www.ebay.com/...`
4. `railway up` to deploy, or rely on the GitHub integration to deploy on
   push
5. `railway domain` to generate the public `*.up.railway.app` domain
   (do not purchase a custom domain)

## Environment variables

See `.env.example` and `PROJECT_STATUS.md`. None are required to run —
`EBAY_*` unset simply means plain eBay search links are shown instead of
affiliate links. `LOCAL_PREVIEW` is not used by the current server and
should not be set.

`GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION` are optional too:
set them to the token Search Console / Bing Webmaster Tools gives you for
the HTML-tag verification method, and the homepage renders the matching
`<meta>` tag. Values are validated against `/^[A-Za-z0-9_-]{1,256}$/`
before being rendered — anything else is silently dropped, so this is
safe to set from any source. Set via
`railway variables --set GOOGLE_SITE_VERIFICATION=<token>`.

## Health check

The service's start command (`npm start`) and healthcheck
(`healthcheckPath: /health`, 60s timeout) are set directly on the Railway
service config. `railway.json` documents the same values but Railway's
Config-as-Code support for `railway.json`/`railway.toml` is deprecated
(cutoff 2026-12-01) — treat the live service config in the Railway
dashboard/API as authoritative, not the file. The server returns `200 ok`
immediately once listening — no warmup dependency.

## Verifying a deployment

After `railway up` or an auto-deploy from a push:

```sh
node test/test.js https://your-service.up.railway.app
```

or use the full monitoring script, which retries transient failures:

```sh
./scripts/monitor.sh --site-url https://your-service.up.railway.app --no-install
```

Manually confirm in a browser:
- Homepage loads, calculator works, no console errors
- `/health` returns `200 ok`
- `/robots.txt` and `/sitemap.xml` are reachable and reference the real
  domain (they're generated per-request from the request's own host, so
  this should be automatic)
- No `/source.zip` or similar archive is publicly reachable (this route
  was removed; confirm it 404s)
- Railway logs (`railway logs`) show no application errors

## Ongoing monitoring

Optional, opt-in, owner-run (never installed automatically by an agent):

```sh
./scripts/monitor.sh --site-url https://your-service.up.railway.app --install
```

Installs a Windows Task Scheduler entry (via `schtasks.exe`, no admin
rights) that re-checks every 4 hours, retries transient failures with
backoff, and logs to `health.log` at the repo root (auto-rotated past 2
MB). Remove with `./scripts/monitor.sh --uninstall`. On non-Windows
systems, the script prints a crontab line to add instead.

The production site does not depend on this script, or on any AI agent,
to keep running — it's purely an external check.

## Cost

Uses the owner's existing Railway subscription. No database, no object
storage, no additional paid services. A single always-on Node service at
Railway's standard resource pricing for a small Node app.

## eBay Partner Network application

Apply at https://partnernetwork.ebay.com/ (owner must submit this
themselves — no agent should submit the application or accept the
partner agreement). Suggested application description:

> StackScout (https://stackscout-production.up.railway.app) is a free
> web tool for homelab, self-hosting and NAS storage buyers. Its NAS
> drive calculator lets visitors enter a storage target, drive-bay count
> and RAID level (RAID 5, RAID 6, or none), then compares total cost
> across common drive capacities (12-24 TB) to recommend the cheapest
> configuration, including cost per usable terabyte. Visitors click
> through to eBay to shop for the recommended drive size. The audience
> is technical buyers researching storage hardware — homelab/self-hosting
> enthusiasts, NAS owners, and budget or refurbished-enterprise-hardware
> shoppers. The site discloses affiliate relationships on every page with
> an eBay link (see /disclosure.html) and does not use incentivized,
> cashback, or coupon-code traffic.

Update the URL/description if the production domain changes (e.g. a
future custom domain). After approval, generate tracked links per drive
size in eBay's link tools and set them as `EBAY_12`..`EBAY_24` Railway
variables — see "Environment variables" above.
