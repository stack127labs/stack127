# Self-host apps ranking & automation tracker

Tracks the 4-step plan to make `/self-host-apps` rank real self-hosting staples first, detect trending apps from real star growth, and continuously research, publish, and update apps automatically.

Tick **Working** when a step starts and **Done** when verified and approved by Teja.

## Baseline snapshot (audited 2026-12-12)

- **Live catalog:** 4,815 published `self_hostable` apps (4,880 published total) across 42 categories.
- **Discovery (OVH cron, already running):** 4 jobs active (`self-host-discovery-github` daily, `discovery-lists` and `discovery-catalogs` weekly, `discovery-directories` monthly).
- **Candidate backlog (`self_host_app_candidates`):** 1,248 `new` (un-deduped), 1,342 `queued` (ready for research), 1,275 `needs_review`. No new app published since `2026-09-03`.
- **Refresh (OVH cron, already running):** `self-host-refresh-github` runs twice daily (500 repos/run, ~5-day full cycle across 4,420 linked repos). 450 linked repos currently have `consecutive_failures > 0`. GitLab/Codeberg refresh runs daily.
- **Trending data:** 0 star-history tables in Postgres (`github_projects` only keeps current `stars`).
- **Cache sync:** `stack127-cache-worker` on OVH watches DB changes every 30s and refreshes live pages automatically.

## 4-step plan

| # | Step | Repo / machine | What it does | Working | Done |
| --- | --- | --- | --- | --- | --- |
| 1a | Research classic self-host picks | `stack127UI` (`researcher` / Haiku) | Propose a ranked starter list (~40–60 everyday self-hosting staples like Immich, Uptime Kuma, Umami, Jellyfin, Home Assistant, Vaultwarden, Paperless-ngx, Nextcloud, Pi-hole) from live DB slugs for Teja to approve. | [x] | [ ] |
| 1b | `Recommended` default sort | `stack127UI` | Replace `Most popular` with `Recommended` as default (`Recommended`, `Most stars`, `Recently updated`, `Lowest RAM`, `Name A to Z`). Put approved picks at top (drop if archived); rank the rest by weighted score (trending + log-scaled stars + recent commits/releases + Docker/Compose & homelab install readiness + open-source nudge; archived last). Keep search match relevance first when typing. | [x] | [ ] |
| 1c | Process pending candidate backlog | `stack127` + production DB | Run dedupe on the 1,248 `new` rows, then research, validate, cache icons, and move valid apps from `queued` (1,342) and `needs_review` (1,275) into production `self_host_apps` (marking duplicates and ineligible items cleanly). | [x] | [ ] |
| 2a | Star history table & logging | `stack127` + Postgres (OVH) | Add `github_project_star_history (github_project_id, recorded_on, stars)` and record a row inside `scripts/self-host-apps/refresh-github.mjs` on each fetch (zero extra API calls). Wire 7d/30d star gain into `Recommended` trending score once populated (use newer-repo velocity proxy in the meantime). | [ ] | [ ] |
| 2b | Refresh cleanup & failing-repo backoff | `stack127` (OVH) | Back off the 450 failing GitHub repos (`consecutive_failures >= 5` -> monthly recheck) so healthy apps refresh faster (~3–4 day cycle) and keep release/license fields current. | [ ] | [ ] |
| 3a | Streamlined add-app enrichment flow | `stack127` | Simplify the enrichment flow so adding one researched app (or a claimed candidate batch) validates, caches its R2 icon, writes `self_host_apps` + categories + resource estimates + install options, and refreshes its repo in one clean step (reusing existing scripts and QA gates). | [ ] | [ ] |
| 3b | Recurring T3 schedule for new candidates | `stack127` + T3 schedule (existing automation) | Instead of calling the Anthropic API directly, pair the existing OVH discovery cron jobs + dedupe with a recurring T3 schedule that claims new queued candidates, researches official sources, caches icons, runs QA checks, and publishes verified apps to production (leaving uncertain rows in `needs_review`). Follow Cockpit `workflow/runners.md` and register in `stack127_docs/monitoring.json`. | [ ] | [ ] |
| 4 | End-to-end sync verification | OVH + `stack127UI` | Confirm newly auto-published apps get picked up by `self-host-refresh-github`, log star history, trigger `stack127-cache-worker`, and appear cleanly on `/self-host-apps` and `/self-host-apps/categories/[slug]`. | [ ] | [ ] |

## Prerequisites & notes

- **No separate Anthropic API key needed for Step 3:** Step 3 runs through existing automation + a recurring T3 schedule (following `~/projects/cockpit/workflow/runners.md` — repeatable runs, recoverable claims if T3 restarts, and registered in `stack127_docs/monitoring.json`).
- **Editorial guardrails:** Auto-publish only when official source evidence, verified `self_hosting_status`, verified `source_model`/license, managed R2 icon, and valid categories all pass. Never silently auto-publish uncertain rows.
