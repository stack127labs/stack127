# Self-host homelab runners

All units in this folder follow Cockpit `workflow/runners.md` and run on homelab from `/srv/data/projects/stack127`.

## Units

1. **`stack127-self-host-enrich`** (daily 10:30 UTC): runs `scripts/self-host-apps/auto-enrich.mjs` on up to 20 queued production candidates using the logged-in Claude CLI (Haiku, no API key), downgrades anything unverified to `needs_review`, and publishes the rest through `publish-reviewed-batch.mjs`.
2. **`stack127-self-host-docker`** (daily 04:00 UTC): runs `scripts/self-host-apps/refresh-docker-registry.mjs` on up to 1,500 due published self-host apps to update public Docker Hub / LSCR pulls and stars, OCI CPU architectures (`amd64`/`arm64`/`arm`), image sizes, and daily pull snapshots in `self_host_app_daily_metrics`.
3. **`stack127-self-host-activity`** (daily 08:00 UTC): runs `scripts/self-host-apps/refresh-github-activity.mjs` on a rolling 7-day cycle (~850 GitHub repos/day for 52-week commit heatmaps and contributor counts) followed by `scripts/self-host-apps/refresh-catalog-signals.mjs` (Unraid downloads + daily snapshot and TrueNAS / YunoHost / Umbrel / CasaOS packaged versions vs upstream).

## Install

Run on homelab from `/srv/data/projects/stack127`:

```bash
install -m 0644 scripts/self-host-apps/systemd/stack127-self-host-*.service ~/.config/systemd/user/
install -m 0644 scripts/self-host-apps/systemd/stack127-self-host-*.timer ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now stack127-self-host-enrich.timer stack127-self-host-docker.timer stack127-self-host-activity.timer
systemctl --user is-enabled stack127-self-host-enrich.timer stack127-self-host-docker.timer stack127-self-host-activity.timer
```

Keep the installed copies identical to these files.

## Test

```bash
# Dry-run previews (read-only)
node scripts/self-host-apps/auto-enrich.mjs --environment production --confirm stack127-production
node scripts/self-host-apps/refresh-docker-registry.mjs --environment production --confirm stack127-production --limit 20 --dry-run
node scripts/self-host-apps/refresh-github-activity.mjs --environment production --confirm stack127-production --limit 20 --dry-run
node scripts/self-host-apps/refresh-catalog-signals.mjs --environment production --confirm stack127-production --dry-run

# Run through systemd
systemctl --user start stack127-self-host-docker.service
systemctl --user start stack127-self-host-activity.service
journalctl --user -u stack127-self-host-docker.service -n 50
journalctl --user -u stack127-self-host-activity.service -n 50
cat ~/.local/state/stack127/self-host-docker/status.json
cat ~/.local/state/stack127/self-host-activity/github-activity-status.json
cat ~/.local/state/stack127/self-host-activity/catalog-signals-status.json
```

## Notes

- Exit 0: done, or nothing due. Exit 75: another run holds the PostgreSQL advisory lock (treated as success). Exit 1: failure or outage.
- Units load no `EnvironmentFile`. Scripts read only `.env.database` (database/media), `.env.repos` (`GITHUB_TOKEN`), and `.env.deploy` (`GITHUB_ALERT_TOKEN` for enrich).
- `stack127-self-host-enrich` releases its own `active-claims.json` claims on SIGTERM and recovers them on the next run; manual `enriching` claims are never touched.
- `stack127-self-host-docker` and `stack127-self-host-activity` commit per-app/per-repo progress with backoff and bounded runtime budgets so stopping mid-run loses no work and never overlaps.
