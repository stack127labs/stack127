// A page's words for search, social and the header, written in code next to the page. The
// registry (registry.ts) only says whether a page is published or indexed, and when it was
// published and updated.
import type { Metadata } from "next";
import { absoluteUrl, siteName } from "../site.ts";
import { type PublicationState, pathFromSlug, siteStructuredData } from "./registry.ts";

export type PageCopy = {
  /** The browser tab and search result title, written whole (the site name isn't added). */
  title: string;
  /** The page's h1. Words in <mark>…</mark> are highlighted. */
  h1: string;
  /** The search result and share text. */
  description: string;
  /** The schema.org type of the page, like "CollectionPage". */
  type: string;
};

export type Crumb = { label: string; href: string };

/** "8,465" becomes "8,400+": rounded down, so a title never claims more than is there. Under
 * 100,000 it keeps two leading digits; above, whole thousands ("123,000+"). */
export function countLabel(value: number) {
  if (value < 10) return String(value);
  const step = value >= 100_000 ? 1000 : 10 ** (Math.floor(Math.log10(value)) - 1);
  return `${(Math.floor(value / step) * step).toLocaleString("en-US")}+`;
}

/** Title, description, canonical, Open Graph, Twitter and robots for a page. */
export function registryPageMetadata(state: PublicationState, copy: PageCopy): Metadata {
  if (state.kind === "missing") return { title: "Not found", robots: { index: false } };
  const canonical = pathFromSlug(state.kind === "child" ? state.parentSlug : state.slug);
  const image = state.page.cover_image_url ?? "/android-chrome-512x512.png";
  return {
    title: { absolute: copy.title },
    description: copy.description,
    alternates: { canonical },
    openGraph: {
      title: copy.title,
      description: copy.description,
      url: canonical,
      siteName,
      type: "website",
      images: [{ url: image, alt: copy.title }],
    },
    twitter: {
      card: state.page.cover_image_url ? "summary_large_image" : "summary",
      title: copy.title,
      description: copy.description,
      images: [image],
    },
    other: { "stack127-content-revision": state.page.row_updated_at },
    // Only a page the registry marks not indexable says so; the site-wide switch is in the layout.
    ...(state.index ? {} : { robots: { index: false, follow: true } }),
  };
}

/**
 * The page's JSON-LD: the site, the page itself (its type, dates and words), and its breadcrumb
 * trail. Empty unless the path is the page's own row and indexable. `extra` adds fields to the
 * page entity, like an `about` or `mainEntity`.
 */
export function pageStructuredData(
  state: PublicationState,
  copy: PageCopy,
  {
    updated,
    crumbs,
    extra = {},
  }: { updated: string; crumbs: Crumb[]; extra?: Record<string, unknown> },
): Record<string, unknown>[] {
  if (state.kind !== "exact" || !state.index) return [];
  const trail = [{ label: siteName, href: "/" }, ...crumbs];
  return [
    ...siteStructuredData,
    {
      "@context": "https://schema.org",
      "@type": copy.type,
      dateModified: updated,
      datePublished: state.page.published_at,
      description: copy.description,
      headline: copy.h1.replace(/<\/?mark>/g, ""),
      isPartOf: { "@type": "WebSite", name: siteName, url: absoluteUrl("/") },
      name: copy.title,
      url: absoluteUrl(pathFromSlug(state.slug)),
      ...extra,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: trail.map((crumb, index) => ({
        "@type": "ListItem",
        item: absoluteUrl(crumb.href),
        name: crumb.label,
        position: index + 1,
      })),
    },
  ];
}

/** The page's update date: the newest of the registry's date and its data's last check. */
export function updatedDate(state: PublicationState, dataUpdated?: string | null) {
  const stored = state.kind === "missing" ? null : state.page.updated_at;
  const dates = [stored, dataUpdated].filter((date): date is string => !!date);
  return dates.sort().at(-1) ?? new Date().toISOString();
}
