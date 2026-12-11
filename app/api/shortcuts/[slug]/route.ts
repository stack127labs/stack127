import { NextResponse } from "next/server";
import { getPublishedPage } from "@/lib/pages/registry";
import { loadShortcutApp } from "@/lib/shortcuts";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await getPublishedPage("shortcuts-cheatsheet-generator"))) {
    return NextResponse.json(
      { error: "Tool not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) {
    return NextResponse.json(
      { error: "Shortcut app not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }
  const app = await loadShortcutApp(slug);

  if (!app) {
    return NextResponse.json(
      { error: "Shortcut app not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(app, {
    headers: { "Cache-Control": "public, max-age=0, must-revalidate, s-maxage=86400" },
  });
}
