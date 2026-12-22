# CHANGELOG.md

Human-readable change history. Newest first.

## 2026-12-22

Added a privacy link to navigation and explained referral tracking, direct shopping, browser controls and private data precautions. Added checks for policy visibility and script-free privacy content.

Added the eight-bay RAID 6 example to the used drive guide, expanded the FAQ and tested contextual links to all six tools and three guides.

## 2026-12-18 — Buying guides

Added original guides on 100 TB NAS sizing, partial use of secondhand lots and mini PC configurations. Guide tables are checked against calculator functions. Added a fixed NAS example and untracked shopping references. Confirmed scheduled monitoring.

## 2026-12-15 — Used drive lots and mini PCs

Added two browser-only buying calculators and ordinary marketplace search links. Added regression tests, six-tool Chrome checks and a public-repository production monitor with bounded retries. No live price ingestion or affiliate activation.

## 2026-12-15 — Private deal discovery

- Added a bounded eBay Browse client, four model searches and comparisons including fixed shipping.
- Added seller deduplication, expiry, a median-based candidate rule, synthetic fixtures and a standalone offline preview.
- Verified offline with 38 tests. Public prices, affiliate settings and scheduled tasks remain unchanged.

## 2026-12-15 — RigBadger and GPU planning

- Applied the RigBadger name, badger icon and shared navigation across the site. Kept existing infrastructure and verification.
- Added LLM memory estimates with Qwen2.5 presets, editable architecture, a memory breakdown and a direct link to compare qualifying GPU offers.
- Added GPU purchase and per-GB comparisons, validation and tests. Extended sitemap coverage to nine pages.

## 2026-12-15 — Google Search Console

- Deployed the homepage verification tag via Railway. Google verified the URL prefix and processed the sitemap successfully, discovering all seven pages.

## 2026-12-15 — Partner application

- Confirmed receipt of the StackScout application. Keep ordinary search links until eBay approves the account and provides tracked destinations.

## 2026-12-15 — Power estimates and NAS comparisons

- Added /electricity-calculator and linked it from the NAS tool.
- Displayed cost per usable TB for each eligible array. Excluded invalid price entries and removed the inline form handler.
- Derived sitemap entries from page routes. Added metadata, internal link, asset and math checks.
- Restored root agent entry points and recorded business dependencies.

## 2026-12-14 — Repository reorganization

- Moved everything out of a flat root into a conventional layout:
  `public/` (everything served to the browser: index.html, style.css,
  app.js, calc.js, favicon.svg, the static content pages, 404.html),
  `src/server.js`, `test/test.js`, `scripts/` (monitor.sh, publish.sh),
  and `agents/` (AGENTS.md, CLAUDE.md, GEMINI.md, PROJECT_STATUS.md,
  ROADMAP.md, TASKS.md, CHANGELOG.md, DEPLOYMENT.md). Used `git mv` to
  preserve file history.
- `package.json`, `railway.json`, `README.md`, `.env.example`,
  `.gitignore` and `.github/` stay at the repo root per tool convention.
  `package.json`'s `start`/`test` scripts now point at `src/server.js` /
  `test/test.js` — Railway and CI invoke those scripts unchanged, so no
  Railway-side config update was needed.
- **Trade-off, explicitly chosen by the owner**: `CLAUDE.md`, `AGENTS.md`
  and `GEMINI.md` moved into `agents/` with no stub left at the repo
  root. Claude Code, Codex and Gemini CLI no longer auto-discover these
  files from the project root — an agent (or its harness) needs to be
  pointed at `agents/AGENTS.md` explicitly going forward.
- Updated all internal path references (`src/server.js`'s `PUBLIC_DIR`,
  `test/test.js`'s spawn/require paths and health-log location,
  `scripts/monitor.sh`/`scripts/publish.sh`'s root-relative paths) and
  re-verified: `npm start` and `npm test` both pass (18/18) from the new
  layout.

## 2026-12-14 — Search engine site-verification support

- Applied `StackScout-verification.patch`: `server.js` now renders
  `<meta name="google-site-verification">` / `<meta name="msvalidate.01">`
  on the homepage when `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION`
  are set, gated by a strict `/^[A-Za-z0-9_-]{1,256}$/` token check so
  malformed or malicious values are silently dropped rather than injected.
- Added two regression tests (valid token renders; malformed token is
  rejected) — suite is now 18 tests, all passing.
- Documented the new variables in `.env.example`, `DEPLOYMENT.md`, and
  `PROJECT_STATUS.md`.

## 2026-12-14 — Production readiness pass

- Extracted calculator math into `calc.js`, shared by the browser and the
  test suite (previously duplicated inline in `index.html`).
- Split the monolithic `index.html` into `index.html` + `style.css` +
  `app.js`, enabling a strict Content-Security-Policy with no
  `unsafe-inline`.
- `server.js`: added security headers (CSP, HSTS, X-Frame-Options,
  Referrer-Policy, Permissions-Policy), per-request canonical/OG URL
  substitution, `robots.txt` and `sitemap.xml` generation, a custom 404
  page, and removed the legacy `LOCAL_PREVIEW`/`source.zip` route
  (vestige of the old ZIP-distribution flow; no longer applicable now
  that the project is a normal git repo).
- Added About, FAQ, Methodology, Affiliate Disclosure, and Privacy Policy
  pages, cross-linked from the homepage footer/nav.
- Expanded `test.js` (Node's built-in `node:test` runner, no new
  dependency) to cover: no-parity/RAID 5/RAID 6 drive-count math,
  insufficient-bay rejection, invalid price/capacity rejection, cheapest-
  configuration tie-breaking, default-price reset data, health endpoint,
  missing routes, static page availability, robots.txt/sitemap.xml,
  source-archive exposure, and both valid and invalid `EBAY_*` affiliate
  link configuration. Local/CI runs spawn their own `server.js` instance;
  passing a URL switches to a smaller production-monitoring check set.
- Added `.gitignore` and `.env.example`.
- Added a GitHub Actions workflow (`.github/workflows/test.yml`) running
  `npm test` on push/PR, independent of any production server.
- Replaced `Monitor.cmd` + `monitor.ps1` and `Publish.cmd` with bash
  equivalents (`monitor.sh`, `publish.sh`) per owner request, run via Git
  Bash on Windows. `monitor.sh` adds retry/backoff, log rotation, and an
  explicit `--install`/`--uninstall` flow for the Windows Task Scheduler
  entry (via `schtasks.exe`); it never installs anything without that
  flag.
- Added shared multi-agent docs: `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`,
  `PROJECT_STATUS.md`, `ROADMAP.md`, `TASKS.md`, `DEPLOYMENT.md`, this
  file.
- Rewrote `README.md` for the current git-based workflow (previous
  version described the one-time ZIP-distribution/`Publish.cmd` flow,
  which no longer applies).

## Earlier

- Initial NAS drive calculator (RAID 5/6 math, eBay search links,
  conditional affiliate disclosure, health check) created in a prior
  ChatGPT session and committed as the project's initial commit.
