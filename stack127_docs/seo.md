# stack127 SEO

Use [writing-style.md](writing-style.md) when writing headings, titles, descriptions, and other public words. This document covers metadata storage and publication behavior.

## Base URL

The production URL is `https://stack127.com`.

Use `NEXT_PUBLIC_SITE_URL` when a deploy target needs to override the base URL. If it is missing, the app falls back to `https://stack127.com`.

## Publication registry

`public.stack127_pages` alone controls public page publication, metadata, indexing, and sitemap inclusion.

Page files must not export `metadata`, define `generateMetadata`, hardcode robots rules, or create canonical URLs. They must not define sitemap dates or emit page-level JSON-LD. Page code renders content only. Shared registry layouts check `stack127_pages` using their route path and apply publication rules.

Fields:

| column | purpose |
| --- | --- |
| `id` | Internal page identity and primary key |
| `slug` | URL path without leading slash, for example `self-host-apps` or `self-hosting-for-beginners/linux-ssh-basics` |
| `page_family` | Page ownership family: `tool`, `directory`, `course`, `catalog`, or `site` |
| `label` | Compact UI label for sidebars, home cards, and other chrome |
| `meta_title` | Full browser/search title |
| `meta_description` | Search description |
| `is_published` | Whether the exact slug is public. Unpublished pages return 404 |
| `is_indexable` | Whether a published exact slug can be indexed. Defaults to `true` |
| `row_created_at` | Internal registry-row creation time. It is not a public date |
| `row_updated_at` | Automatic internal time of the latest registry-row write |
| `published_at` | Public time the exact slug first became public; `null` while unpublished |
| `updated_at` | Deliberate public time of the latest meaningful SEO, content, or tool change; `null` while unpublished |
| `cover_image_url` | Optional Open Graph/Twitter image |
| `page_type` | Schema.org page type, for example `WebPage` or `CollectionPage` |
| `sitemap_priority` | Sitemap priority from `0` to `1` |

Use `null` for unknown optional values. Do not guess.

Automatic row timestamps and public dates are separate. Do not show `row_created_at` or `row_updated_at` to readers or use them for sitemap dates. Do not set `row_updated_at` manually. See `stack127_docs/tool-pages.md` for tool-specific fields and update rules.

The first tool-page rollout keeps the old `created_at` column so the previous application keeps working without downtime. New code uses `row_created_at`. Remove the compatibility column in a later migration only after verifying the new production image.

## Indexing

Keyboard shortcut app pages (`keyboard-shortcuts/<app>`) use `is_indexable = false`: they stay published with `noindex, follow`, no JSON-LD, and no sitemap entry. Keep `/keyboard-shortcuts` and `/shortcuts-cheatsheet-generator` indexable.

Follow these route rules:

| request | behavior |
| --- | --- |
| Exact published slug with `is_indexable = true` | Render, no robots meta tag (indexing is the default), sitemap included, JSON-LD included |
| Exact published slug with `is_indexable = false` | Render, `noindex, follow`, sitemap excluded, no JSON-LD, canonical points to itself |
| Exact unpublished slug, whatever `is_indexable` says | `404`, sitemap excluded |
| Exact published slug with only tracking params, for example `/dockerignore-tester?utm_source=x` | Use the clean canonical; no query-based `noindex` header. The registry still controls whether the page is indexable |
| Exact published slug with other query params, for example `/self-host-apps?page=2` | Render the same static page, `noindex, follow` through the proxy header (or the Cloudflare header rule on the static frontend), query variant excluded from the sitemap |
| Child route under a published root, for example `/self-host-apps/page/2` | Render if code exists, `noindex, follow`, sitemap excluded |
| Exact published child slug in `stack127_pages` | Render; its `is_indexable` value controls indexing and sitemap inclusion |
| Route outside a published root, for example `/random-test-page` | `404`, even if code exists |

Tracking-only URLs rely on their clean canonical, following [Google’s duplicate URL guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls). They get no query-based `noindex` header. Search, filters, sort, pagination, tool state, unknown parameters, and any mix of those with tracking still get `noindex, follow`. Only clean published URLs enter the sitemap. To index a category or other view, give it its own path, such as `/self-host-apps/categories/<name>` or `/cli-apps/categories/<name>`. Publish that exact slug. See [caching.md](caching.md) for why pages never read the query on the server.

Self-host and CLI category pages require at least 15 published apps. Each eligible child has its own directory row, reviewed search fields, and MDX intro. The hub and sibling links include only exact published categories. The `categories` segment has no landing page or registry row: breadcrumbs skip it and show home, the directory, and the category. Draft copy previews stay `is_indexable = false`; reviewed pages can become indexable through the directory publisher. Their canonical, sitemap entry, and breadcrumb JSON-LD all come from the shared registry helpers.

### Query parameter policy

The shared policy is in `lib/seo/query-indexing.mjs`. Both `proxy.ts` and the frontend deploy use it.

| Kind | Parameters found in app and shared-link code | Query header |
| --- | --- | --- |
| Tracking only | App code generates no tracking links. Accept incoming `utm_*`, `gclid`, `dclid`, `gbraid`, `wbraid`, `fbclid`, `msclkid`, `ref`, `mc_cid`, and `mc_eid` | No query-based `noindex`; use the clean canonical |
| Tool state | `state` for storage and configuration tools; `name` and `type` for DNS tools; `site` for the ad-network checker; `query` for IP lookup; `apps` for shortcut sheets; calculator-specific inputs and ad-network inputs such as `niche`, `pv`, `visits`, `rev` | `noindex, follow` |
| Search and filters | `q`, `category`, `sort`, `license`, `source`, `docker`, `install`, `ram`, `storage`, `maintenance`, `signal`; launch-directory comparison uses `d` | `noindex, follow` |
| Pagination | `page`, and ad-network table `pageSize` | `noindex, follow` |
| Other names and mixed queries | Any unknown name, empty name, or tracking mixed with the above; `_rsc` keeps its existing noindex behavior for navigation data | `noindex, follow` |

Names are case-sensitive and are checked without decoding, matching Cloudflare’s argument-name field. `UTM_SOURCE`, `%75tm_source`, and `gcl%69d` therefore remain noindex. Empty values and repeated tracking names are allowed. Values do not affect classification. Do not add generic names such as `source` or `query` to the tracking list: they can change the page state. This exception never removes registry noindex metadata or the static asset/404 rules.

Use `is_indexable = false` for thin child pages, filtered views with their own paths, and useful public pages still being improved. This setting does not hide them from sidebars, catalogs, or homepage lists. Set it to `true` when the page is ready for search.

## Static frontend

Cloudflare hosting mode uses the SEO behavior below. See [cloudflare.md](cloudflare.md#static-frontend-on-cloudflare) for its activation and release checks.

- The export holds all published pages, including noindex pages. Anything unpublished returns the static 404 with `noindex`.
- Titles, descriptions, canonicals, robots meta tags, and JSON-LD come from the registry, written into the exported HTML at build time. Indexable pages have no robots meta tag. A query URL shares its page's HTML file; state queries receive a separate `noindex` header.
- `proxy.ts` doesn't run. A free Cloudflare response header transform rule sends `X-Robots-Tag: noindex, follow` on queries containing any non-tracking name. It doesn't add the proxy's canonical `Link` header. The HTML canonical covers that.
- RSC `.txt` files, `/frontend-release.json`, and the `workers.dev` preview send `noindex`.
- A registry change reaches the public HTML only after the frontend workflow rebuilds and deploys the export.

## Current sitemap routes

The approved routes and their metadata come from `public.stack127_pages`. The shared SEO runtime reads that registry for indexing and sitemap decisions. It currently includes:

- core, legal, and collection pages: `/`, `/about`, `/privacy`, `/terms`, `/self-host-apps`, `/dns-tools`, `/domain-tools`, and `/software-licenses-for-self-hosting`;
- flat DNS tools: `/dns-lookup`, `/dns-trace`, `/dns-change-checker`, `/nameserver-checker`, `/dnssec-checker`, `/soa-checker`, and `/caa-checker`;
- flat domain tools and references: `/domain-age`, `/domain-availability`, `/domain-expiry`, `/domain-lookup`, `/domain-owner`, `/domain-registrar`, `/domain-report`, `/epp-status-codes`, `/multi-tld-availability`, `/punycode-converter`, `/tld-directory`, and `/transfer-readiness`;
- standalone technical tools: `/dockerignore-tester`, `/nginx-proxy-pass-calculator`, and `/nfs-firewall-rules`;
- the `/self-hosting-for-beginners` course root and its exact published lesson routes.

The storage collection and its calculators, including the RAIDZ Expansion Planner, use flat canonical routes. Old nested tool URLs and URLs prefixed with a collection permanently redirect to their flat canonical paths. They never appear in the sitemap.

## IndexNow

IndexNow tells Bing, Yandex, Seznam, and Naver which pages changed. The key is public by design. It lives in `INDEXNOW_KEY` in `scripts/stack127/search-services/indexnow.mjs` and as `public/<key>.txt`, which both hosting modes serve at `https://stack127.com/<key>.txt`. To change the key, change both together.

- **When it runs.** The release workflow and `stack127-frontend-refresh.yml` save the live `/sitemap.xml` before the new export goes live. After the deploy is verified, they compare it with the deployed export's sitemap and send only URLs that are new or have a new `lastmod`. Releases and refreshes with no date changes send nothing.
- **What it sends.** Only clean `https://stack127.com` URLs that are published and indexable in the registry. No query strings, fragments, API paths, noindex pages, removed pages, or other hosts.
- **What it misses.** An MDX-only change doesn't move the page date, so it isn't sent. Legacy hosting mode (OVH rollback) sends nothing.
- **Failures never block a deploy.** The step uses `continue-on-error`. It logs the HTTP status: 200 and 202 are success, 403 means the key file isn't reachable, 422 means a URL doesn't match the host, and 429 means too many requests. If the old sitemap can't be read, it sends nothing.
- **Switch it off** by setting the GitHub repository variable `STACK127_INDEXNOW` to `off`.

`npm run stack127:indexnow:dry-run` compares the development registry with the live sitemap and prints what would be sent. It never sends. Add `-- --all` to list every indexable URL, or `-- --sitemap <file>` to read a built sitemap instead of the database. Sending works only from a production workflow on `main`.

## Structured data

Sitewide JSON-LD describes stack127 as a `WebSite` and `Organization`.

Exact published, indexable registry pages get JSON-LD through the shared SEO layout. `datePublished`, `dateModified`, description, URL, and page type come from `stack127_pages`. Public noindex pages emit no JSON-LD, including sitewide data and breadcrumbs.

Every indexable page with a visible trail gets one `BreadcrumbList` through `getRegistryPageStructuredData`. Home has no trail. The shared breadcrumb helpers keep names and links the same as the page header. Tools use their primary catalog and card name. Shortcut child pages use the app name. Courses use the course title and lesson sidebar label. Section names keep their original case in JSON-LD; CSS displays them in lowercase.

A parent layout with child routes uses `registryLayout(path, { structuredData: "page" })`. Its index page renders `RegistryStructuredData` for its exact path. Each child uses its own registry layout. This keeps the parent's JSON-LD out of child HTML in both the server render and static export.

## Robots

`robots.txt` allows normal crawling and asks crawlers to skip `/api/`. It points crawlers to `/sitemap.xml`. The API rule guides crawlers; it does not control access.

Do not block useful pages in `robots.txt` just to handle duplicates. Use clean canonicals for tracking duplicates and `noindex, follow` for search, filters, pagination, and shared tool states. Crawlers can still follow their links.

## Creating a new public page

1. Build the repo-owned route under `app/`, with its content in `content/*.mdx` beside it. See [page-content.md](page-content.md).
2. Keep page code free of metadata, robots, canonical, sitemap, and JSON-LD exports.
3. Add or update the page docs under `content_docs/<page-slug>/`.
4. When the page should become public, insert a reviewed row into `public.stack127_pages` with the correct `page_family`.
5. Check the indexing setting. Indexable pages send no robots meta tag and enter `/sitemap.xml`. Noindex pages render with their own canonical, send `noindex, follow`, omit JSON-LD, and stay out of the sitemap. Unregistered child routes and non-tracking query variants stay `noindex, follow`.
6. Follow [caching.md](caching.md). The page must be static and use on-demand revalidation. Its data source must be covered by the revalidation pipeline.
