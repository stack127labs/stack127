import { NextResponse } from "next/server";
import { DatabaseBusyError, withQueryBounds } from "@/lib/db";
import { getPublishedPage } from "@/lib/pages/registry";
import { getSelfHostAppCatalog } from "@/lib/self-host-apps/data";
import {
  parseSelfHostAppsSearchParams,
  SelfHostAppsSearchInputError,
  selectSelfHostApps,
} from "@/lib/self-host-apps/search";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

function errorCode(error: unknown): string {
  if (error && typeof error === "object" && "code" in error && typeof error.code === "string") {
    return error.code;
  }
  return error instanceof Error ? error.name : "unknown";
}

export async function GET(request: Request) {
  let params: ReturnType<typeof parseSelfHostAppsSearchParams>;
  try {
    params = parseSelfHostAppsSearchParams(new URL(request.url).searchParams);
  } catch (error) {
    if (error instanceof SelfHostAppsSearchInputError) {
      return NextResponse.json({ error: error.message }, { status: 400, headers: noStore });
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400, headers: noStore });
  }

  try {
    const [published, catalog] = await withQueryBounds(() =>
      Promise.all([getPublishedPage("self-host-apps"), getSelfHostAppCatalog()]),
    );
    if (!published) {
      return NextResponse.json(
        { error: "Directory not found." },
        { status: 404, headers: noStore },
      );
    }

    const referenceDate = catalog.updatedAt ?? "1970-01-01T00:00:00.000Z";
    const response = selectSelfHostApps(catalog.apps, params, referenceDate);

    return NextResponse.json(response, {
      headers: {
        "Cache-Control": "public, max-age=0, must-revalidate, s-maxage=604800",
        "Cache-Tag": "stack127-public,page:api:self-host-apps:search,self-host-catalog",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (error) {
    if (error instanceof SelfHostAppsSearchInputError) {
      return NextResponse.json({ error: error.message }, { status: 400, headers: noStore });
    }
    if (error instanceof DatabaseBusyError) {
      console.error(JSON.stringify({ event: "self_host_apps_search_busy", code: error.code }));
      return NextResponse.json(
        { error: "The database is busy. Please try again in a moment." },
        { status: 503, headers: { ...noStore, "Retry-After": "5" } },
      );
    }
    console.error(
      JSON.stringify({ event: "self_host_apps_search_failed", code: errorCode(error) }),
    );
    return NextResponse.json(
      { error: "Could not load apps." },
      { status: 503, headers: { ...noStore, "Retry-After": "5" } },
    );
  }
}
