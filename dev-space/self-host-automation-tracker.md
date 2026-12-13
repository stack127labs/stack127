# Self-host apps ranking & automation tracker

Tracks the 4-step plan to make `/self-host-apps` rank real self-hosting staples first, detect trending apps from real star growth, and continuously research, publish, and update apps automatically.

Tick **Working** when a step starts and **Done** when verified and approved by Teja.

## Baseline snapshot (audited 2026-12-12)

- **Live catalog (baseline -> current):** 4,815 -> **5,723** published `self_hostable` apps (+903 from Step 1c backlog clear + 5 from first live automated Step 3 run) across 42 categories.
- **Discovery (OVH cron, already running):** 4 jobs active (`self-host-discovery-github` daily, `discovery-lists` and `discovery-catalogs` weekly, `discovery-directories` monthly).
- **Candidate backlog (`self_host_app_candidates`):** Step 1c cleared the initial backlog to `0 new`/`0 queued`/`0 enriching`. Ongoing discovery refills `queued`, and `homelab/stack127-self-host-enrich.timer` now processes up to 20 queued candidates daily at 10:30 UTC.
- **Refresh (OVH cron, live on `f132fb88`+):** `self-host-refresh-github` runs twice daily (500 repos/run), logs daily star snapshots into `public.github_project_star_history` (5,658 seeded + 500/run live since 2026-12-13), and backs off failing repos (1-2 fails -> 24h, 3-4 -> 7d, 5+ -> 30d). GitLab/Codeberg refresh runs daily.
- **Trending data:** `public.github_project_star_history` live in production; `stack127UI` reads measured 30-day star gain automatically once a repo has >= 7 days of snapshots (velocity proxy in the meantime).
- **Cache sync:** `stack127-cache-worker` on OVH watches DB changes every 30s and refreshes live pages automatically.

## 4-step plan

| # | Step | Repo / machine | What it does | Working | Done |
| --- | --- | --- | --- | --- | --- |
| 1a | Research blended self-host picks | `stack127UI` (`researcher` / Haiku + lead) | Maintain a 3-tier curated list (92 verified active slugs across all 42 categories: 10 core staples + 30 standout lesser-known gems like Beszel, Glance, Pangolin, Karakeep, Arcane, Pocket ID, ConvertX, Dokploy, Dawarich, Rybbit + 52 extended category picks) for Teja to approve. | [x] | [x] |
| 1b | `Recommended` default sort | `stack127UI` | Replace `Most popular` with `Recommended` as default (`Recommended`, `Most stars`, `Recently updated`, `Lowest RAM`, `Name A to Z`). Blend core staples, standout gems, and fast-rising organic apps using organic-scale tier boosts + a 2-per-category-per-page diversity pass across the first 5 unfiltered pages. Sink archived repos last; keep `stale` strictly as `stale` (normal recency penalty, never archived). Keep search match relevance first when typing. | [x] | [x] |
| 1c | Process pending candidate backlog | `stack127` + production DB | Dedupe `new` rows, then research, validate, cache icons, and move valid apps from `queued` and `needs_review` into production `self_host_apps`. **Completed 2026-12-12 across 44 batches (`NR1`–`NR9`, `Q1`–`Q35`): +903 new apps live, 0 `new`/`queued`/`enriching` remaining, 112 `needs_review`, 0 QA-gate blockers across all 903 new apps.** | [x] | [x] |
| 2a | Star history table & logging | `stack127` + Postgres (OVH) | Add `github_project_star_history (github_project_id, recorded_on, stars)` and record a row inside `scripts/self-host-apps/refresh-github.mjs` on each fetch (zero extra API calls). Wire 30-day star gain into `Recommended` trending score once populated (use newer-repo velocity proxy in the meantime). **Live in prod (`f132fb88`, PR #255): 5,658 baseline rows seeded, OVH logging 500/run.** | [x] | [x] |
| 2b | Refresh cleanup & failing-repo backoff | `stack127` (OVH) | Back off failing GitHub repos (`1-2` failures -> 24h, `3-4` -> 7d, `5+` -> 30d monthly recheck) so healthy apps refresh faster and keep release/license fields current. **Live in prod (`f132fb88`, PR #255).** | [x] | [x] |
| 3a | Streamlined add-app enrichment flow | `stack127` | `scripts/self-host-apps/publish-reviewed-batch.mjs` + `lib/qa-rules.mjs`: validates schema/summaries/QA rules up front, caches managed icons to target env, commits reviews + RAM/storage estimates atomically with `40P01` deadlock retry, hydrates GitHub facts, and runs post-publish QA. **Merged (`bd7976ef`, PR #257).** | [x] | [x] |
| 3b | Daily homelab enrichment runner | `stack127` + `homelab` systemd | `scripts/self-host-apps/auto-enrich.mjs` + `stack127-self-host-enrich.{service,timer}` (`10:30 UTC` daily, `Persistent=true`, `SuccessExitStatus=75`, registered in `stack127_docs/monitoring.json`). Uses logged-in Haiku CLI (no API key), strict env/URL/duplicate/license/archived guardrails, advisory lock, and `active-claims.json` crash recovery. **Enabled & verified live on homelab (first run: 20 processed -> 5 published with 0 QA blockers, 1 rejected, 14 `needs_review`).** | [x] | [x] |
| 4 | End-to-end sync verification | OVH + `homelab` + `stack127UI` | Verified first 5 auto-published apps (`oniondrop`, `namecoin-core`, `healthsave-observatory`, `nexdesign`, `zonos3-mini`) hydrated GitHub facts, logged star history, enqueued 14 revalidation events, passed QA with 0 blockers, and went live on `https://stack127.com/self-host-apps` (`5,723` apps, release `bd7976ef`). | [x] | [x] |

## Prerequisites & notes

- **No separate Anthropic API key needed for Step 3:** Step 3 runs through existing automation + a recurring T3 schedule (following `~/projects/cockpit/workflow/runners.md` — repeatable runs, recoverable claims if T3 restarts, and registered in `stack127_docs/monitoring.json`).
- **Editorial guardrails:** Auto-publish only when official source evidence, verified `self_hosting_status`, verified `source_model`/license, managed R2 icon, and valid categories all pass. Never silently auto-publish uncertain rows.
