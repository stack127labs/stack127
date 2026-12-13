# Self-host enrichment runner (homelab)

`stack127-self-host-enrich` runs `scripts/self-host-apps/auto-enrich.mjs` daily at 10:30 UTC on homelab. It enriches up to 20 queued production candidates with the logged-in Claude CLI (Haiku, no API key), downgrades anything unverified to `needs_review`, and publishes the rest through `publish-reviewed-batch.mjs`. It follows Cockpit `workflow/runners.md`.

## Install

Run on homelab from `/srv/data/projects/stack127`:

```bash
install -m 0644 scripts/self-host-apps/systemd/stack127-self-host-enrich.service ~/.config/systemd/user/
install -m 0644 scripts/self-host-apps/systemd/stack127-self-host-enrich.timer ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now stack127-self-host-enrich.timer
systemctl --user is-enabled stack127-self-host-enrich.timer
```

Keep the installed copies identical to these files.

## Test

```bash
node scripts/self-host-apps/auto-enrich.mjs --environment production --confirm stack127-production   # read-only preview
systemctl --user start stack127-self-host-enrich.service
journalctl --user -u stack127-self-host-enrich.service -n 50
cat ~/.local/state/stack127/self-host-enrich/enrich-status.json
```

- Exit 0: done, or nothing queued (no model call). Exit 75: another run holds the lock (the unit treats it as success). Exit 1: failure or partial run; production opens the GitHub issue "Self-host enrichment job failed: self-host-enrich", and the next good run closes it. An alert API error after a good run is only logged.
- Safe to kill at any point: claims are released on SIGTERM. The runner lists its own open claims in `~/.local/state/stack127/self-host-enrich/active-claims.json`, and the next run returns only those rows to `queued`. Manual `enriching` claims are never touched.
- Each micro-batch commits its reviews and RAM and storage estimates in one transaction, so neither half-commits. If a micro-batch fails, each candidate is retried alone, and one that still fails is parked as `needs_review` with the error.
- The unit loads no env file. The script reads only `.env.database` (database and media), `GITHUB_ALERT_TOKEN` from `.env.deploy` and `GITHUB_TOKEN` from `.env.repos`. The Claude child gets only `HOME`, `PATH`, `USER`, `LOGNAME`, `LANG`, `TERM`, `TMPDIR`, `SHELL`, `LC_*` and `XDG_*`, with no MCP servers or settings files.
- Automated publish needs a `self_hostable` app, a non-archived repository, a license that matches GitHub's SPDX ID, and URLs from the candidate's own evidence: its exact evidence URLs, its own repository or image path on code and container hosts, or a reachable page on its own homepage or docs host.
- A usage-limit or login error from the Claude CLI releases the current claims and fails the run. Log in again with `claude` as `teja` on homelab if the status shows `ENRICH_MODEL_FAILED`.
