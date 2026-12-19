import { NextResponse } from "next/server";
import {
  adNetworkPageKind,
  getAdNetworkApiVerification,
} from "@/lib/ad-networks/cache-verification";
import { cacheAuthorized } from "@/lib/cache-auth";
import { resolveApiRefreshExpected } from "@/lib/cache-refresh-api";
import { getPool } from "@/lib/db";
import {
  findLaunchCategory,
  LEGACY_LAUNCH_COLLECTION_REDIRECTS,
} from "@/lib/launch-directories/groups";
import {
  LAUNCH_DIRECTORY_REVISION_SQL,
  launchDirectoryRevisionMatches,
} from "@/lib/launch-directories-data";
import { categorySlug, LEGACY_FEE_GROUP_REDIRECTS } from "@/lib/platform-fees/section-routes";
import { LEGACY_LABS_PATH, PRODUCTS_PATH } from "@/lib/products/data";
import { loadSelfHostAppCatalog } from "@/lib/self-host-apps/data";
import { defaultSelfHostAppsSearchParams, selectSelfHostApps } from "@/lib/self-host-apps/search";
import { loadSelfHostedAppResourcePlannerEntry } from "@/lib/self-hosted-app-resource-planner/data";
import { cacheBodyDigest } from "@/scripts/stack127/cache/refresh.mjs";
import {
  inspectOriginIndexing,
  verifyOriginContentRevision,
} from "@/scripts/stack127/cache/verify-origin-indexing.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const noStore = { "Cache-Control": "no-store" };

// A signed call reaches the public site; page loads stay inside this app
// instance and cannot receive an old Cloudflare response.
export async function POST(request: Request) {
  try {
    if (!(await cacheAuthorized(request))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: noStore });
    }
    const { paths } = await request.json();
    if (
      !Array.isArray(paths) ||
      paths.length > 20 ||
      paths.some((path) => typeof path !== "string" || !/^\/[a-z0-9/_-]*(?:\.xml)?$/.test(path))
    ) {
      return NextResponse.json({ error: "Invalid paths" }, { status: 400, headers: noStore });
    }
    const originPort =
      process.env.PORT || (process.env.NODE_ENV === "development" ? "3440" : "3000");
    const verified: Array<{
      path: string;
      status: number;
      revision: string | null;
      digest: string | null;
      sourceRevision: string | null;
      requestPath?: string;
    }> = [];
    for (let i = 0; i < paths.length; i += 4) {
      await Promise.all(
        paths.slice(i, i + 4).map(async (path: string) => {
          const adNetworkVerification =
            path === "/api/ad-networks/sites" || path === "/api/ad-networks/site"
              ? await getAdNetworkApiVerification(path)
              : null;
          const requestPath = adNetworkVerification?.requestPath ?? path;
          const hosts = [...new Set(["127.0.0.1", process.env.HOSTNAME].filter(Boolean))];
          let response: Response | undefined;
          for (const host of hosts) {
            try {
              response = await fetch(`http://${host}:${originPort}${requestPath}`, {
                cache: "no-store",
                redirect: "manual",
                signal: AbortSignal.timeout(15_000),
              });
              break;
            } catch {
              /* Standalone servers can bind to the container hostname. */
            }
          }
          if (!response) throw new Error(`Origin unavailable for ${path}`);
          const html = await response.text();
          let contentRevision: string | null = null;
          let sourceRevision: string | null = null;
          if (path.startsWith("/api/")) {
            let expected: unknown;
            if (adNetworkVerification) {
              expected = adNetworkVerification.expected;
            } else {
              expected = await resolveApiRefreshExpected(path, {
                isPagePublished: async (slug) =>
                  Boolean(
                    (
                      await getPool().query<{ is_published: boolean }>(
                        "select is_published from public.stack127_pages where slug=$1",
                        [slug],
                      )
                    ).rows[0]?.is_published,
                  ),
                loadSelfHostSearchDefault: async () => {
                  const catalog = await loadSelfHostAppCatalog();
                  const referenceDate = catalog.updatedAt ?? "1970-01-01T00:00:00.000Z";
                  return selectSelfHostApps(
                    catalog.apps,
                    defaultSelfHostAppsSearchParams(),
                    referenceDate,
                  );
                },
                loadResourcePlannerApp: (slug) => loadSelfHostedAppResourcePlannerEntry(slug),
              });
            }
            if (expected === undefined) throw new Error("Unsupported API refresh");
            if (!expected) {
              if (response.status !== 404) {
                throw new Error(`${path}: removed data is still served`);
              }
            } else {
              if (
                response.status !== 200 ||
                !response.headers.get("content-type")?.includes("application/json")
              ) {
                throw new Error(`${path}: invalid API response`);
              }
              if (JSON.stringify(JSON.parse(html)) !== JSON.stringify(expected)) {
                throw new Error(`${path}: stale API content`);
              }
            }
          } else if (path.endsWith(".xml")) {
            if (!response.ok || !html.includes("<urlset")) {
              throw new Error("Invalid origin sitemap");
            }
            const { rows: sitemapPages } = await getPool().query(
              "select slug, is_published, is_indexable from public.stack127_pages",
            );
            inspectOriginIndexing(html, {
              path,
              sitemapPages,
              canonicalOrigin: "https://stack127.com",
            });
          } else {
            const slug = path.replace(/^\//, "");
            const { rows } = await getPool().query<{
              is_published: boolean;
              is_indexable: boolean;
              row_updated_at: Date;
              page_family: string;
            }>(
              "select is_published, is_indexable, row_updated_at, page_family from public.stack127_pages where slug=$1",
              [slug],
            );
            let pageRow = rows[0] ?? null;
            let published = Boolean(pageRow?.is_published);
            let verifyPath = path;
            let redirectTarget: string | null = null;
            if (path === LEGACY_LABS_PATH) {
              redirectTarget = PRODUCTS_PATH;
            } else if (path === PRODUCTS_PATH && !pageRow) {
              // Inherit publication from /labs (as noindex) until the dedicated products row exists.
              const legacy = await getPool().query<{
                is_published: boolean;
                is_indexable: boolean;
                row_updated_at: Date;
                page_family: string;
              }>(
                "select is_published, is_indexable, row_updated_at, page_family from public.stack127_pages where slug=$1",
                [LEGACY_LABS_PATH.slice(1)],
              );
              if (legacy.rows[0]?.is_published) {
                pageRow = { ...legacy.rows[0], is_indexable: false };
                published = true;
              }
            } else if (published && path.startsWith("/ad-networks/")) {
              const kind = adNetworkPageKind(path);
              if (kind === "network") {
                const source = await getPool().query(
                  "select 1 from public.ad_networks where slug=$1",
                  [path.slice("/ad-networks/".length)],
                );
                published = source.rows.length > 0;
              } else if (kind === "missing") {
                published = false;
              }
            } else if (path.startsWith("/launch-directories/")) {
              const legacyCollection = LEGACY_LAUNCH_COLLECTION_REDIRECTS.find(
                (item) => item.source === path,
              );
              if (legacyCollection) {
                redirectTarget = legacyCollection.destination;
              } else {
                const parts = path.slice("/launch-directories/".length).split("/").filter(Boolean);
                if (parts.length === 2 && parts[0] === "categories") {
                  if (!findLaunchCategory(parts[1])) {
                    published = false;
                  } else if (!pageRow) {
                    const parent = await getPool().query<{
                      is_published: boolean;
                      is_indexable: boolean;
                      row_updated_at: Date;
                      page_family: string;
                    }>(
                      "select is_published, is_indexable, row_updated_at, page_family from public.stack127_pages where slug=$1",
                      ["launch-directories"],
                    );
                    if (parent.rows[0]?.is_published) {
                      pageRow = { ...parent.rows[0], is_indexable: false };
                      published = true;
                      verifyPath = "/launch-directories";
                    } else {
                      published = false;
                    }
                  }
                }
              }
            } else if (path.startsWith("/platform-fees/")) {
              const legacyRedirect = LEGACY_FEE_GROUP_REDIRECTS.find(
                (item) => item.source === path,
              );
              if (legacyRedirect) {
                redirectTarget = legacyRedirect.destination;
              } else {
                const parts = path.slice("/platform-fees/".length).split("/").filter(Boolean);
                if (parts.length !== 2 || parts[0] !== "categories") {
                  published = false;
                } else {
                  const source = await getPool().query<{ id: string }>(
                    "select id from public.platform_fee_sections",
                  );
                  const exists = source.rows.some((row) => categorySlug(row.id) === parts[1]);
                  if (!exists) {
                    published = false;
                  } else if (!pageRow) {
                    // Flat category pages inherit publication from /platform-fees when no exact row exists.
                    const parent = await getPool().query<{
                      is_published: boolean;
                      is_indexable: boolean;
                      row_updated_at: Date;
                      page_family: string;
                    }>(
                      "select is_published, is_indexable, row_updated_at, page_family from public.stack127_pages where slug=$1",
                      ["platform-fees"],
                    );
                    if (parent.rows[0]?.is_published) {
                      pageRow = { ...parent.rows[0], is_indexable: false };
                      published = true;
                      verifyPath = "/platform-fees";
                    } else {
                      published = false;
                    }
                  }
                }
              }
            }
            if (redirectTarget) {
              const rawLocation = response.headers.get("location") ?? "";
              let resolvedLocation = rawLocation;
              if (rawLocation.startsWith("http://") || rawLocation.startsWith("https://")) {
                const parsed = new URL(rawLocation);
                resolvedLocation = `${parsed.pathname}${parsed.search}${parsed.hash}`;
              }
              if (
                (response.status !== 301 && response.status !== 308) ||
                resolvedLocation !== redirectTarget
              ) {
                throw new Error(`${path}: expected redirect to ${redirectTarget}`);
              }
            } else if (!published || !pageRow) {
              if (response.status !== 404) {
                throw new Error(`${path}: removed page is still served`);
              }
            } else {
              if (response.status !== 200) throw new Error(`${path}: HTTP ${response.status}`);
              inspectOriginIndexing(html, {
                path: verifyPath,
                page: pageRow,
                published,
                canonicalOrigin: "https://stack127.com",
              });
              contentRevision = verifyOriginContentRevision(html, path, pageRow.row_updated_at);
              if (path === "/launch-directories" || path === "/") {
                const launchPublished =
                  path === "/launch-directories" ||
                  (
                    await getPool().query(
                      "select is_published from public.stack127_pages where slug = 'launch-directories'",
                    )
                  ).rows[0]?.is_published;
                if (launchPublished && html.includes("data-launch-directories-revision=")) {
                  const versions = await getPool().query(LAUNCH_DIRECTORY_REVISION_SQL);
                  sourceRevision = versions.rows[0]?.fingerprint ?? null;
                  if (!sourceRevision || !launchDirectoryRevisionMatches(html, sourceRevision)) {
                    throw new Error(`${path}: launch directory data is stale`);
                  }
                }
              }
            }
          }
          verified.push({
            path,
            ...(requestPath !== path ? { requestPath } : {}),
            status: response.status,
            revision: contentRevision,
            digest:
              path.startsWith("/api/") && response.status === 200
                ? await cacheBodyDigest(html)
                : null,
            sourceRevision,
          });
        }),
      );
    }
    return NextResponse.json({ verified }, { headers: noStore });
  } catch (error) {
    console.error(
      "Origin cache refresh failed",
      error instanceof Error ? error.message : "unknown",
    );
    return NextResponse.json({ error: "Origin refresh failed" }, { status: 503, headers: noStore });
  }
}
