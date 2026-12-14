# DEPLOYMENT.md

## Hosting

Railway, deploying from the GitHub repository
`https://github.com/DomenickD/stackscout` (`main` branch) so pushes
auto-redeploy. No database, no additional services.

## One-time setup

1. `railway login` (interactive; only needed once per machine/account)
2. From the repository root: `railway link` to attach to an existing
   StackScout project, or `railway init` to create one if it doesn't
   exist yet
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

## Health check

`railway.json` configures `/health` as the deploy health check path
(`healthcheckPath`), with a 60s timeout. The server returns `200 ok`
immediately once listening — no warmup dependency.

## Verifying a deployment

After `railway up` or an auto-deploy from a push:

```sh
node test.js https://your-service.up.railway.app
```

or use the full monitoring script, which retries transient failures:

```sh
./monitor.sh --site-url https://your-service.up.railway.app --no-install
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
./monitor.sh --site-url https://your-service.up.railway.app --install
```

Installs a Windows Task Scheduler entry (via `schtasks.exe`, no admin
rights) that re-checks every 4 hours, retries transient failures with
backoff, and logs to `health.log` (auto-rotated past 2 MB). Remove with
`./monitor.sh --uninstall`. On non-Windows systems, the script prints a
crontab line to add instead.

The production site does not depend on this script, or on any AI agent,
to keep running — it's purely an external check.

## Cost

Uses the owner's existing Railway subscription. No database, no object
storage, no additional paid services. A single always-on Node service at
Railway's standard resource pricing for a small Node app.
