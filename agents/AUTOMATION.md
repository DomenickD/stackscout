# Operations

Device-local Codex oversight starts Dec 18, Eastern time. Daily affiliate and workflow checks at 10 am, Monday search reviews at 10:30 am, monthly business review on the first at 11 am. These need the device online and signed-in sessions for private reports. Content drafts stay private until release approval. No automatic publishing, spending or enrollment.

Use [RigBadger production](https://github.com/DomenickD/stackscout/actions/workflows/monitor.yml) as the primary monitor. It runs on main pushes, manual dispatch and at 00:23, 06:23, 12:23 and 18:23 UTC while the repository is public. Standard Linux runner, read-only permissions, no secrets. The workflow runs offline tests and six Chrome example checks against localhost. It retries production checks after 30, 60 and 90 seconds, verifying first-party assets against main and the Google verification tag with CHECK_RELEASE=1. Review persistent failures in Actions. Notifications depend on GitHub account settings. Schedules can be delayed or disabled after 60 days of inactivity. Do not duplicate this with Windows scheduling. Disable the workflow from Actions if necessary.

The [deal discovery CLI](DEALS.md) runs manually in bounded cycles. No product collection service or scheduler is enabled. Use demo mode for offline checks.

GitHub Actions runs npm test on main pushes and pull requests targeting main. Railway deploys main independently. Run npm test before pushing. Keep SITE_URL unset for local tests.

From the repository root with Node 20+, run `node test/test.js https://stackscout-production.up.railway.app --log`. Expect 27 passing tests including 22 local checks. Inspect the reported affiliate count separately. Zero links is a valid fallback. No shopping links are followed.

No matching Windows task was found on December 15. With explicit opt-in, use Git Bash and run `bash scripts/monitor.sh --site-url https://stackscout-production.up.railway.app --install`. The existing four-hour schedule runs while signed in. Check Task Scheduler and health.log after the first interval. The wrapper retries failures, rotates logs above 2 MiB and exits nonzero on persistent failure. No external alerts. Disable with `bash scripts/monitor.sh --uninstall`.

On failure, rerun once, inspect CI and Railway deploy logs and compare the live site with main. For a confirmed bad release, redeploy the last healthy Railway revision, prepare a tested revert and verify all six calculators and links. Avoid concurrent deployments. Product refreshes and reports remain unscheduled.
