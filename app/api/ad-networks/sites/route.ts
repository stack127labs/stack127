// GET /api/ad-networks/sites: one page of a network's (or niche's) sites table, for search,
// filters, sort and paging after the static first page. The same address, parameters and answer
// as stack127's route. The only dynamic part of the ad network pages.
//
// Every parameter is checked by lib/ad-networks/input.ts before any query runs, the database is
// read through lib/db.ts (read-only), and errors never carry database details.
import { NextResponse } from "next/server";
import { AdNetworkInputError, parseAdNetworkSitesParams } from "@/lib/ad-networks/input";
import { listAdNetworks } from "@/lib/ad-networks/networks";
import {
  AD_NETWORK_PAGE_SITES_PAGE_SIZE,
  AD_NETWORK_SITES_PAGE_SIZE,
} from "@/lib/ad-networks/report";
import { getAdNetworkSites } from "@/lib/ad-networks/sites";
import { DatabaseBusyError, withQueryBounds } from "@/lib/db";
import { getPublishedPage } from "@/lib/pages/registry";

export const dynamic = "force-dynamic";

/** The page sizes the site's tables use. Anything else is refused, so each view has one cache key. */
const pageSizes = new Set([AD_NETWORK_SITES_PAGE_SIZE, AD_NETWORK_PAGE_SITES_PAGE_SIZE]);

const noStore = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

function fail(status: 400 | 404 | 503, error: string, headers: Record<string, string> = {}) {
  return NextResponse.json({ error }, { status, headers: { ...noStore, ...headers } });
}

/** Check every scope against the published pages, then answer with one page of sites. */
async function respond(query: ReturnType<typeof parseAdNetworkSitesParams>) {
  // Look the network up in the published list first, so request text never reaches a cache key.
  // The niche is already one of the known niches (the parser checks it).
  const network = query.network
    ? (await listAdNetworks()).find((row) => row.slug === query.network)
    : null;
  if (query.network && !network) return fail(404, "Network not found.");
  // Every scope supplied must have its own published page, network and niche alike.
  const pages = await Promise.all([
    network ? getPublishedPage(`ad-networks/${network.slug}`) : true,
    query.niche ? getPublishedPage(`ad-networks/niches/${query.niche}`) : true,
  ]);
  if (pages.some((page) => !page)) return fail(404, "Page not found.");

  const result = await getAdNetworkSites({ ...query, network: network?.slug ?? null });
  return NextResponse.json(result, {
    headers: {
      // Data changes a few times a day: browsers keep a view 5 minutes, shared caches an hour.
      "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
      "X-Robots-Tag": "noindex",
    },
  });
}

export async function GET(request: Request) {
  let query: ReturnType<typeof parseAdNetworkSitesParams>;
  try {
    query = parseAdNetworkSitesParams(new URL(request.url).searchParams);
  } catch (error) {
    if (error instanceof AdNetworkInputError) {
      // Don't echo a parameter name back.
      return fail(
        400,
        error.message.startsWith("Invalid parameter")
          ? "Unknown or repeated parameter."
          : error.message,
      );
    }
    return fail(400, "Invalid request.");
  }
  if (!pageSizes.has(query.pageSize)) return fail(400, "Invalid pageSize.");
  if (!query.network && !query.niche) return fail(400, "Choose a network or a niche.");

  try {
    // Every query below fails fast with a 503 when the database queue is full or slow, rather
    // than queueing without limit.
    return await withQueryBounds(() => respond(query));
  } catch (error) {
    if (error instanceof DatabaseBusyError) {
      console.error(JSON.stringify({ event: "ad_network_sites_busy", code: error.code }));
      return fail(503, "Could not load sites.", { "Retry-After": "5" });
    }
    // Log the kind of failure only: never the query, its values or the connection.
    const code = (error as { code?: unknown }).code;
    console.error(
      JSON.stringify({
        event: "ad_network_sites_failed",
        code: typeof code === "string" && /^[A-Z0-9_]{1,24}$/.test(code) ? code : "UNKNOWN",
      }),
    );
    return fail(503, "Could not load sites.");
  }
}
