# ROADMAP.md

Future development backlog for RigBadger, in priority order. None of this
blocks the initial production deployment — see `PROJECT_STATUS.md` for
what's already live.

See DECISIONS.md for the $20 payout threshold before considering RigBadger.com.

## Priority 1 — Affiliate revenue

- eBay Partner Network integration (application received, await approval, wire up
  `EBAY_12`..`EBAY_24` as real Railway service variables)
- Official eBay Browse API integration, subject to access approval
- Automated hardware product discovery
- Price-per-TB rankings across listings
- Product condition filters (new / refurbished / recertified)
- Shipping-aware price comparisons
- Affiliate click reporting
- Commission reporting where the partner program supports it

## Priority 2 — Organic traffic

- LLM VRAM requirements calculator (implemented, SS-11)
- NAS RAID capacity calculator (extend current one: more RAID levels,
  SHR/ZFS-style options)
- Home server electricity cost calculator (implemented, SS-03)
- GPU price-per-GB-of-VRAM calculator (implemented, SS-06)
- Local AI vs. cloud API cost calculator
- Mini PC comparison tool
- Extend the electricity calculator for multi-device scenarios if demand warrants
- Hardware compatibility guides

## Priority 3 — Automated deal discovery

SS-15 covers normalization, filtering, deduplication, expiry and current-offer scoring in the private CLI. Sandbox testing and live access remain separate milestones. See [DEALS.md](DEALS.md).

- Scheduled product data collection (respecting retailer terms of service)
- Product normalization
- Duplicate listing detection
- Historical price tracking where permitted
- Deal scoring based on actual historical data (never fabricated)
- Expired listing removal
- Price drop detection
- Configurable product categories

## Priority 4 — Autonomous maintenance

- Scheduled health monitoring (`scripts/monitor.sh`, already available —
  owner opts in with `--install`)
- Automated test execution (GitHub Actions CI, already live)
- First-party link detection (implemented in CI and monitor mode)
- Search performance analysis
- Automated issue creation
- AI-generated improvement proposals
- Automated pull requests
- Weekly business performance reports
- Human approval required for high-impact production changes

## Design constraints for all future work

- Stay on vanilla HTML/CSS/JS + native `node:http`. No framework
  migration, no required npm dependencies, no build step, unless the
  owner explicitly approves a change.
- No new paid services without explicit owner approval.
- No fabricated prices, reviews, testimonials, or traffic/revenue figures,
  ever.
- Any automated product-data collection must respect each retailer's
  terms of service — no scraping in violation of ToS, no automated
  affiliate clicks or purchases.
