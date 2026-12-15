# Operations

The [deal discovery CLI](DEALS.md) runs manually in bounded cycles. No product collection service or scheduler is enabled. Use demo mode for offline checks.

GitHub Actions runs npm test on main pushes and pull requests targeting main. Railway deploys main independently. Run npm test before pushing. Keep SITE_URL unset for local tests.

From the repository root with Node 20+, run `node test/test.js https://stackscout-production.up.railway.app --log`. Expect 21 passing tests, including 16 local unit tests. Inspect the reported affiliate count separately. Zero links is a valid fallback. No shopping links are followed.

No matching Windows task was found on December 15. With explicit opt-in, use Git Bash and run `bash scripts/monitor.sh --site-url https://stackscout-production.up.railway.app --install`. The existing four-hour schedule runs while signed in. Check Task Scheduler and health.log after the first interval. The wrapper retries failures, rotates logs above 2 MiB and exits nonzero on persistent failure. No external alerts. Disable with `bash scripts/monitor.sh --uninstall`.

On failure, rerun once, inspect CI and Railway deploy logs and compare the live site with main. For a confirmed bad release, redeploy the last healthy Railway revision, prepare a tested revert and verify all four calculators and links. Avoid concurrent deployments. Product refreshes and reports remain unscheduled.
