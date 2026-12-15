# RigBadger deal discovery

This is a private research tool. The website does not import it, start jobs, expose listing data or replace example prices. No cron job, database or new dependency is required.

## Run offline

With Node 20+ in the repository root, use these PowerShell commands. Use Node directly for filters because some versions of npm consume command-line flags.

```powershell
npm run deals
node scripts/discover.js demo --category=gpu --condition=Used --json
node scripts/discover.js preview | Set-Content -Encoding utf8 -LiteralPath "$env:TEMP\RigBadger-deal-preview.html"
npm test
```

The default demo uses synthetic fixtures only. The standalone HTML preview contains no purchase links. The full example scans 32 rows, accepts 24 before deduplication, retains 20 and flags four. These are test expectations, never business metrics.

## How it works

1. `src/deals/catalog.js` pairs search categories with two SATA drives (16 and 18 TB) and two desktop GPUs (RTX 3060 12 GB and RTX 3090 24 GB). Review each model, title variants and capacity before extending the catalog.
2. `src/deals/ebay.js` requests up to 50 results per model on the US marketplace. A category filter limits the searches. This is a sample of asking prices, not a market-wide price survey.
3. The normalizer checks model and capacity, US item location, seller, condition, fixed-price buying options and item-specific HTTPS links. It excludes ambiguous titles, grouped variations, auctions, known expired items and unknown shipping. Title rules can miss legitimate offers or admit misleading ones. Review actual examples before publishing.
4. `src/deals/rank.js` uses USD cents including the lowest explicitly fixed shipping charge before tax. It removes duplicate item IDs, then keeps the cheapest offer from each seller per model, capacity and condition. Different GPU board partners can share a group. Warranty, destination-specific charges, seller reputation and performance are outside the score.
5. A candidate must be at least 10% below the median of **other** sellers in that group, with three or more peers. For example, $85 plus $5 shipping qualifies against $95, $100 and $105. Compare the unrounded subtotal before rounding the displayed percentage. Sort by category and cost per TB or GB. Affiliate status has no effect. This comparison cannot establish a historical discount.

## Access and validation

- Keep account credentials in the private process environment. The CLI does not automatically load .env. Never put keys in public files, screenshots, logs or commits. Use separate sandbox and production application keys.
- With authorized sandbox credentials in `EBAY_SANDBOX_CLIENT_ID` and `EBAY_SANDBOX_CLIENT_SECRET`, run `node scripts/discover.js sandbox --category=hdd`. Check for HTTP errors and inspect the accepted counts. Zero inventory can occur. Compare the response shape with [Browse search](https://developer.ebay.com/develop/api/buy/browse_api/item/search) before changing exclusions.
- Confirm [Buy API production permission](https://developer.ebay.com/api-docs/buy/static/buy-requirements.html) independently of the EPN application. Only then provide `EBAY_CLIENT_ID`, `EBAY_CLIENT_SECRET` and `EBAY_BROWSE_ENABLED=true` for `node scripts/discover.js production --category=gpu`. Use an approved `EBAY_CAMPAIGN_ID` to request affiliate URLs. Missing or rejected affiliate URLs fall back to ordinary item links when valid. Never generate clicks to test them.
- Before publishing, review representative listings against model, shipping, condition, availability and current display and retention rights. Verify disclosure and attribution separately. The command only prints results. It never publishes prices or updates the NAS or GPU tools.

## Output and failure handling

Use `--category=hdd` or `--category=gpu` and an optional exact condition such as `--condition=Used` or `"--condition=Open box"`. With `--json` each cycle prints a single object containing source, check time, search diagnostics and listings. Price, shipping and total are in cents. Use observedAt and validUntil per row. Discard expired output. Avoid persisting real responses.

One cycle runs by default. `--cycles=2` through `--cycles=6` wait 15 minutes between runs. Stop with Ctrl+C. Keep one process at a time. In-memory caching and concurrent refresh sharing apply only within one engine instance. The cache refreshes on demand after 7.5 minutes and removes items at their end time or after 15 minutes, whichever comes first.

Requests time out after 10 seconds. Network and eligible server failures get one retry. Rate limits trigger a cooldown. Failed searches discard the affected model, report errors, end the CLI with a nonzero exit code and cancel remaining cycles. Resolve access failures or wait out rate limits before restarting. To disable production, stop the process and unset EBAY_BROWSE_ENABLED.
