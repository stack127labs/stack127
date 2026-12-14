# Stack127 redesign migration plan

Plan for turning `stack127UI` (`redesign`) into the complete drop-in replacement for `stack127` (`main`), keeping the new minimal dashboard design and the working backend without bringing over old docs or old UI.

Tracker for individual pages: `dev-space/page-tracker.md` (322 pages left to build: 547 missing minus 219 removed `keyboard-shortcuts` pages and 6 merged tools).

## Step 1 — Shared foundation cleanup (before building more pages)

Do these shared pieces once up front so every page built next gets them automatically:

- [x] **Commit and push Part 1 backend port** (`d4b4b248` on `origin/redesign`: `Dockerfile`, `proxy.ts`, `next.config.ts`, 232 Supabase migrations + cache worker, core APIs `/api/health`, `/api/cache/*`, `/api/v1/ad-networks/*`, `/api/mcp/*`, active background scripts, core backend tests, GitHub workflows).
- [x] **Add the hidden `stack127-content-revision` meta tag** to every published page:
  - Select `row_updated_at` in `lib/pages/registry.ts`.
  - Emit `<meta name="stack127-content-revision" content="...">` automatically in `registryPageMetadata` (`lib/pages/copy.ts`) for all directory and tool pages.
  - Emit it on the 5 site pages (`/`, `/about`, `/labs`, `/privacy`, `/terms`) via `lib/metadata.ts` + `getPublishedPage`, and respect their registry `is_published`/`is_indexable` flags in `app/sitemap.ts`.
- [x] **Keep and simplify page-publish scripts** (`scripts/stack127/publishing/readiness.mjs`, `verify.mjs`):
  - Drop checks for old `app/(site)/` nesting, `registryLayout`, `lib/card-icons.ts`, `lib/card-art.ts`, and `lib/page-registry-helpers.ts`.
  - Match `stack127UI`'s route groups (`app/(tools)/`, `app/(directories)/`, `app/(catalogs)/`, `app/(courses)/`).
  - Port and run the publishing unit tests (`tests/stack127/page-publishing.test.mjs`, `tests/stack127/page-publishing-database.test.mjs`).
- [x] **Copy missing files into `public/`:**
  - `public/7429684c3cfae61217e08e819cb1db05.txt` (IndexNow verification key)
  - `public/favicon-48x48.png`
  - `public/brand/`
- [x] **Clean up `keyboard-shortcuts` directory leftovers (keep the shortcuts tool API):**
  - Restore `/api/shortcuts/` in `proxy.ts` (used by `/shortcuts-cheatsheet-generator`).
  - Remove old `/keyboard-shortcuts` directory references from `scripts/stack127/cache/targets.mjs`, `scripts/stack127/directory-pages/lib.mjs`, and test fixtures.
- [x] **Add analytics backend, Umami, Pragnatics, and Google Analytics consent:**
  - Port `lib/analytics.ts`, `lib/google-analytics.ts`, `app/vitals/core.js/route.ts`, `app/vitals/api/send/route.ts`, and `tests/stack127/analytics.test.mjs`.
  - Wire env-configured Umami (`UMAMI_URL`, `UMAMI_WEBSITE_ID`) and Pragnatics (`PRAGNATICS_URL`, `PRAGNATICS_SITE_ID`, defaults in `Dockerfile` and release/refresh workflows) into `app/layout.tsx`, and document Pragnatics in `app/(site-pages)/privacy/page.tsx`.
  - Wire opt-in Google Analytics 4 (host-gated to `stack127.com` / `www.stack127.com`) + Option A corner consent card (`components/shell/analytics-consent.tsx`) and footer `Consent` button in `components/shell/app-shell.tsx`.
- [x] **Run a plain-HTML Cloudflare static export trial** (`STACK127_BUILD_TARGET=frontend`) on a temporary copy of all 76 built pages:
  - Caught and fixed a duplicate `export const dynamicParams = false` error in `scripts/stack127/frontend/prepare.mjs` (`replaceStaticParameters`), plus omitted `headers`/`redirects` on `output: "export"` in `next.config.ts` to eliminate export warnings.
  - Verified 76/76 exported HTML files pass `inspectIndexingHtml` + exact `stack127-content-revision` tag, `sitemap.xml` (76 URLs), `robots.txt`, `check-static-routes --strict` (0 problems), `inspectAssets` (874 files, 35.5 MB), and `assertNoPrivateCredentials`.

## Step 2 — Build remaining pages one at a time

No shared tool shells or batch building — design and build one page at a time:

1. Plan inputs, outputs, and 2–3 minimal dashboard UI options in chat first.
2. Bring over that page's backend from `stack127` (`lib/`, API route, packages, images in `public/`, tests).
3. Use `registryPageMetadata` so published state, indexing, canonical, and `stack127-content-revision` come from `stack127_pages`.
4. Wire sitemap (`app/sitemap.ts`), site search, section bar (`lib/section-bars.ts`), cache tags in `proxy.ts`, cache verifier in `app/api/cache/refresh/route.ts` (for directory APIs), and `dev-space/page-tracker.md`.
5. If it is a brand-new page with no row in `stack127_pages`, create its row.
6. Run `npm run check`, `npm run test`, `npm run build`, show live screenshots, and run a separate `reviewer` pass before committing/pushing.

### Still to come with their pages
- 20 remaining API routes: `dns` (7), `domain` (4), `app-directories` (2), `resource-planner` (2), `self-host-apps` (2), `cli-apps` (1), `ip-asn` (1), `shortcuts` (1, for `/shortcuts-cheatsheet-generator`).
- Remaining tool-specific npm packages (`dns-packet`, `@namefi/dnssec-audit`, `pdf-lib`, `pdfjs-dist`, `@zxing/library`, `bwip-js`, `yaml`, etc.).
- Directory/course image folders in `public/` (`launch-directories/`, `platform-fees/`, `indie-hacker-apps/`, `course-images/`).

### Planned platform features (before cutover)
- **User login system:** Add user authentication, accounts/sessions, and account settings UI (plan auth method, storage/Supabase schema, and what logged-in users unlock before building).
- **User MCP connection:** Add a user-facing MCP connection flow (personal MCP tokens or OAuth + setup instructions in the user dashboard) building on the existing `/api/mcp` server (`lib/data-api/mcp.ts`) so logged-in users can connect their AI tools to Stack127 data/tools.

## Step 3 — Final cutover (only after all pages are built)

1. **Switch static frontend builds to a frozen Postgres snapshot:**
   - Update `scripts/stack127/frontend/build.mjs` (and the build-time data loaders) so the build takes one fast (~2s) read-only snapshot of all build data from Postgres before `next build` starts and renders the entire static export from that snapshot.
   - Remove the mid-build abort check (`scripts/stack127/frontend/build.mjs:68`, `Content changed during the static build`) so background homelab/DB jobs never fail deploys. Every exported page stays consistent with that snapshot, and any DB writes that happen during the build stay queued for the next refresh.
2. **Handle removed/merged URLs before cutover:**
   - Decide on the 219 removed `keyboard-shortcuts` URLs (`404` or redirect to `/shortcuts-cheatsheet-generator`) and unpublish their rows in `stack127_pages`.
   - Add 301 redirects in `next.config.ts` and unpublish the 6 merged tool rows in `stack127_pages`: `/arpu-arpa-calculator` → `/saas-metrics-calculator`, `/burn-multiple-calculator` → `/startup-runway-calculator`, `/kdp-book-title-analyzer` → `/kdp-metadata-checker`, `/kdp-minimum-list-price-calculator` & `/kdp-price-profit-calculator` → `/kdp-royalty-calculator`, `/revenue-churn-calculator` → `/customer-churn-calculator`.
3. Confirm every published row in `stack127_pages` has a built page in `stack127UI` and restore strict `stack127-content-revision` enforcement in `app/api/cache/refresh/route.ts`.
4. Set `SITE_INDEXING=true` for production in Infisical **and** pass `SITE_INDEXING: "true"` in `.github/workflows/stack127-frontend-refresh.yml`, `.github/workflows/stack127-release-e2e.yml`, and `Dockerfile` (or flip `siteIndexing` default to `true` at cutover — without it every page outputs `noindex`).
5. Audit OVH and homelab timers/services for any references to retired npm scripts (`keyboard-shortcuts:sync`, `keyboard-shortcuts:check`, `quality`, `stack127:marker-art`, `stack127:icons`, `stack127:content:export`, `predev`) or the old dev port `3333` (new dev port is `3440`).
6. Open a PR from `redesign` to `main` so CI runs the full plain-HTML build and isolated Cloudflare preview, and verify the preview.
7. Merge to `main` (triggers migrations, Docker build, OVH Dokploy deploy, Cloudflare static deploy, cache purge, and IndexNow).
8. Smoke-test live production: pages from each family, `/sitemap.xml`, `/robots.txt`, `/api/health`, `/api/v1/ad-networks/*` + `/api/mcp`, user login + MCP connection, Umami + Pragnatics + opt-in GA receiving visits (GA4 Enhanced Measurement is already turned off for `G-ZJNG8SCGE1`), and the cache worker showing green on the automation dashboard.
9. Clean up: remove the `com.ravitejaknts.stack127ui-dev` LaunchAgent on MacBook Pro and this `stack127UI` checkout once replaced, and ask Teja before updating any docs.
