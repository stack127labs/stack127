// GET /api/ad-networks/site?domain=: the ad network checker's lookup for one site. The same
// address, parameter and answer as stack127's route.
//
// Lookup only: an unknown domain never triggers a network request. The domain is checked and
// normalized by lib/ad-networks/input.ts before any query runs, the database is read through
// lib/db.ts (read-only), and errors never carry the request text or database details.
import { NextResponse } from "next/server";
import { AdNetworkInputError, parseAdNetworkSiteParams } from "@/lib/ad-networks/input";
import { adNetworkSiteResponse, getAdNetworkCheckerSite } from "@/lib/ad-networks/sites";
import { DatabaseBusyError, withQueryBounds } from "@/lib/db";
import { getPublishedPage } from "@/lib/pages/registry";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

function fail(status: 400 | 404 | 503, error: string, headers: Record<string, string> = {}) {
  return NextResponse.json({ error }, { status, headers: { ...noStore, ...headers } });
}

async function respond(domain: string) {
  if (!(await getPublishedPage("ad-network-checker"))) return fail(404, "Tool not found.");
  const site = await getAdNetworkCheckerSite(domain);
  return NextResponse.json(adNetworkSiteResponse(domain, site), {
    // A listed site changes a few times a day: browsers keep it 5 minutes, shared caches an hour.
    // An unknown domain is never cached, so any text typed in can't fill a cache.
    headers: site
      ? {
          "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
          "X-Robots-Tag": "noindex",
        }
      : noStore,
  });
}

export async function GET(request: Request) {
  let domain: string;
  try {
    domain = parseAdNetworkSiteParams(new URL(request.url).searchParams);
  } catch (error) {
    // The parser's messages are fixed text; none repeats what was sent.
    return fail(400, error instanceof AdNetworkInputError ? error.message : "Invalid request.");
  }

  try {
    // Queries fail fast with a 503 when the database queue is full or slow.
    return await withQueryBounds(() => respond(domain));
  } catch (error) {
    if (error instanceof DatabaseBusyError) {
      console.error(JSON.stringify({ event: "ad_network_site_busy", code: error.code }));
      return fail(503, "Could not load this site.", { "Retry-After": "5" });
    }
    // Log the kind of failure only: never the domain, the query, its values or the connection.
    const code = (error as { code?: unknown }).code;
    console.error(
      JSON.stringify({
        event: "ad_network_site_failed",
        code: typeof code === "string" && /^[A-Z0-9_]{1,24}$/.test(code) ? code : "UNKNOWN",
      }),
    );
    return fail(503, "Could not load this site.");
  }
}
