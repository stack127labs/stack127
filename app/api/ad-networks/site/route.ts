// GET /api/ad-networks/site?domain=: one site for the ad network checker, at the same address as
// stack127's route. The domain is checked by lib/ad-networks/checker-shared.ts before any query
// runs, the database is read through lib/db.ts (read-only), and errors never carry database details.
import { NextResponse } from "next/server";
import { normalizeSite, type SiteCheckResponse } from "@/lib/ad-networks/checker-shared";
import { getSiteCheck } from "@/lib/ad-networks/site-check";
import { DatabaseBusyError, withQueryBounds } from "@/lib/db";
import { getPublishedPage } from "@/lib/pages/registry";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

function fail(status: 400 | 404 | 503, error: string, headers: Record<string, string> = {}) {
  return NextResponse.json({ error }, { status, headers: { ...noStore, ...headers } });
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  if ([...params.keys()].some((key) => key !== "domain") || params.getAll("domain").length !== 1)
    return fail(400, "Send one domain.");
  const input = normalizeSite(params.get("domain") ?? "");
  if (!input.ok) return fail(400, input.message);

  try {
    return await withQueryBounds(async () => {
      if (!(await getPublishedPage("ad-network-checker"))) return fail(404, "Page not found.");
      const site = await getSiteCheck(input.domain);
      const body: SiteCheckResponse = site
        ? { found: true, site }
        : { found: false, domain: input.domain };
      return NextResponse.json(body, {
        headers: {
          // A site is checked a few times a week: browsers keep an answer 5 minutes, shared caches an hour.
          "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
          "X-Robots-Tag": "noindex",
        },
      });
    });
  } catch (error) {
    if (error instanceof DatabaseBusyError) {
      console.error(JSON.stringify({ event: "ad_network_site_busy", code: error.code }));
      return fail(503, "Could not check the site.", { "Retry-After": "5" });
    }
    // Log the kind of failure only: never the query, its values or the connection.
    const code = (error as { code?: unknown }).code;
    console.error(
      JSON.stringify({
        event: "ad_network_site_failed",
        code: typeof code === "string" && /^[A-Z0-9_]{1,24}$/.test(code) ? code : "UNKNOWN",
      }),
    );
    return fail(503, "Could not check the site.");
  }
}
