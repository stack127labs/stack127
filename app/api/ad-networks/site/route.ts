// GET /api/ad-networks/site?domain=: what the ad network checker shows for one domain. The same
// address and parameter as stack127's route, with a smaller answer (lib/ad-networks/checker.ts).
//
// The domain is checked and normalized by lib/ad-networks/input.ts before any query runs, and the
// database is read through lib/db.ts (read-only). An answer carries only that normalized domain,
// never the raw request text, and never database details.
import { NextResponse } from "next/server";
import { getCheckerSite } from "@/lib/ad-networks/checker";
import { AdNetworkInputError, parseAdNetworkSiteParams } from "@/lib/ad-networks/input";
import { DatabaseBusyError, withQueryBounds } from "@/lib/db";
import { getPublishedPage } from "@/lib/pages/registry";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

function fail(status: 400 | 404 | 503, error: string, headers: Record<string, string> = {}) {
  return NextResponse.json({ error }, { status, headers: { ...noStore, ...headers } });
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  let domain: string;
  try {
    domain = parseAdNetworkSiteParams(params);
  } catch (error) {
    // Fixed text only: the parser's messages never include the input.
    return fail(400, error instanceof AdNetworkInputError ? error.message : "Invalid request.");
  }

  try {
    return await withQueryBounds(async () => {
      if (!(await getPublishedPage("ad-network-checker"))) return fail(404, "Tool not found.");
      const site = await getCheckerSite(domain);
      // Only the canonical address of a found site is cached, so each site has one cache key
      // and an unknown domain is checked fresh next time. Next rewrites the query before this
      // runs (`?domain=bloxodes%2Ecom&` arrives as `?domain=bloxodes.com`), so an encoded variant
      // can't be told apart here; a CDN in front must normalize the query for one key per site.
      const cacheable = site.found && new URL(request.url).search === `?domain=${domain}`;
      return NextResponse.json(site, {
        headers: cacheable
          ? {
              // Sites are rechecked a few times a week: browsers keep an answer 5 minutes,
              // shared caches an hour.
              "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
              "X-Robots-Tag": "noindex",
            }
          : noStore,
      });
    });
  } catch (error) {
    if (error instanceof DatabaseBusyError) {
      console.error(JSON.stringify({ event: "ad_network_site_busy", code: error.code }));
      return fail(503, "Could not check this site.", { "Retry-After": "5" });
    }
    // Log the kind of failure only: never the domain, the query or the connection.
    const code = (error as { code?: unknown }).code;
    console.error(
      JSON.stringify({
        event: "ad_network_site_failed",
        code: typeof code === "string" && /^[A-Z0-9_]{1,24}$/.test(code) ? code : "UNKNOWN",
      }),
    );
    return fail(503, "Could not check this site.");
  }
}
