import { NextResponse } from "next/server";
import { getPublishedPage } from "@/lib/pages/registry";
import { getSelfHostedAppResourcePlannerEntry } from "@/lib/self-hosted-app-resource-planner/data";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await getPublishedPage("self-hosted-app-resource-planner"))) {
    return NextResponse.json(
      { error: "Tool not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) {
    return NextResponse.json(
      { error: "App not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }
  const app = await getSelfHostedAppResourcePlannerEntry(slug);
  if (!app)
    return NextResponse.json(
      { error: "App not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  return NextResponse.json(app, {
    headers: { "Cache-Control": "public, max-age=0, must-revalidate, s-maxage=86400" },
  });
}
