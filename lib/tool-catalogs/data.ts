import { query } from "@/lib/db";
import { memo } from "@/lib/memo";
import { getToolCatalogCardArt } from "./card-art";
import {
  BUILT_TOOL_SLUGS,
  getToolCatalogMeta,
  isToolCatalogSlug,
  TOOL_CATALOG_SLUGS,
  type ToolCatalogSlug,
} from "./copy";

export type ToolCatalogItem = {
  slug: string;
  name: string;
  description: string;
  iconKey: string | null;
  artKey: string | null;
  artSvg: string | null;
};

export type ToolCatalogSummary = {
  slug: ToolCatalogSlug;
  label: string;
  description: string;
  artKey: string | null;
  artSvg: string | null;
  iconKey: string;
  toolCount: number;
  updatedAt: string | null;
};

export type PublishedToolCatalog = ToolCatalogSummary & {
  tools: ToolCatalogItem[];
  otherCatalogSlugs: ToolCatalogSlug[];
};

type CatalogRow = {
  page_id: string;
  slug: string;
  card_name: string;
  card_description: string;
  card_icon_key: string | null;
  card_art_key: string | null;
  display_order: number;
  updated_at: Date | string | null;
};

type MemberToolRow = {
  catalog_page_id: string;
  slug: string;
  card_name: string;
  card_description: string;
  card_icon_key: string | null;
  card_art_key: string | null;
  display_order: number;
  updated_at: Date | string | null;
};

function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function pickLatestIso(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return Date.parse(a) >= Date.parse(b) ? a : b;
}

const loadAllCatalogData = memo(async () => {
  const [catalogRes, memberRes] = await Promise.all([
    query<CatalogRow>(
      `
      select
        catalog.page_id::text as page_id,
        page.slug,
        catalog.card_name,
        catalog.card_description,
        catalog.card_icon_key,
        catalog.card_art_key,
        catalog.display_order,
        page.updated_at
      from public.stack127_catalog_pages catalog
      join public.stack127_pages page
        on page.id = catalog.page_id
       and page.page_family = 'catalog'
       and page.is_published = true
      order by catalog.display_order asc, page.slug asc
      `,
    ),
    query<MemberToolRow>(
      `
      select
        member.catalog_page_id::text as catalog_page_id,
        tool_page.slug,
        tool_card.card_name,
        tool_card.card_description,
        tool_card.card_icon_key,
        tool_card.card_art_key,
        member.display_order,
        tool_page.updated_at
      from public.stack127_tool_catalog_memberships member
      join public.stack127_tool_pages tool_card
        on tool_card.page_id = member.tool_page_id
      join public.stack127_pages tool_page
        on tool_page.id = member.tool_page_id
       and tool_page.page_family = 'tool'
       and tool_page.is_published = true
      order by member.catalog_page_id, member.display_order asc, tool_page.slug asc
      `,
    ),
  ]);

  const toolsByCatalogId = new Map<string, ToolCatalogItem[]>();
  const latestToolUpdateByCatalogId = new Map<string, string>();

  for (const row of memberRes.rows) {
    if (!BUILT_TOOL_SLUGS.has(row.slug)) continue;
    const list = toolsByCatalogId.get(row.catalog_page_id) ?? [];
    list.push({
      slug: row.slug,
      name: row.card_name.trim(),
      description: row.card_description.trim(),
      iconKey: row.card_icon_key,
      artKey: row.card_art_key,
      artSvg: getToolCatalogCardArt(row.card_art_key),
    });
    toolsByCatalogId.set(row.catalog_page_id, list);

    const updated = toIso(row.updated_at);
    const prev = latestToolUpdateByCatalogId.get(row.catalog_page_id) ?? null;
    const latest = pickLatestIso(prev, updated);
    if (latest) {
      latestToolUpdateByCatalogId.set(row.catalog_page_id, latest);
    }
  }

  const catalogs: Array<ToolCatalogSummary & { tools: ToolCatalogItem[] }> = [];
  for (const row of catalogRes.rows) {
    if (!isToolCatalogSlug(row.slug)) continue;
    const meta = getToolCatalogMeta(row.slug);
    if (!meta) continue;
    const tools = toolsByCatalogId.get(row.page_id) ?? [];
    const pageUpdated = toIso(row.updated_at);
    const toolUpdated = latestToolUpdateByCatalogId.get(row.page_id) ?? null;
    const latestUpdated = pickLatestIso(pageUpdated, toolUpdated);

    catalogs.push({
      slug: row.slug,
      label: meta.label,
      description: meta.lead,
      artKey: row.card_art_key,
      artSvg: getToolCatalogCardArt(row.card_art_key),
      iconKey: meta.iconKey,
      toolCount: tools.length,
      updatedAt: latestUpdated,
      tools,
    });
  }

  const orderRank = new Map<string, number>(TOOL_CATALOG_SLUGS.map((slug, idx) => [slug, idx]));
  catalogs.sort((a, b) => (orderRank.get(a.slug) ?? 99) - (orderRank.get(b.slug) ?? 99));

  return catalogs;
});

export async function getPublishedToolCatalogs(): Promise<ToolCatalogSummary[]> {
  const catalogs = await loadAllCatalogData();
  return catalogs.map(({ tools: _, ...summary }) => summary);
}

export async function getPublishedToolCatalog(slug: string): Promise<PublishedToolCatalog | null> {
  if (!isToolCatalogSlug(slug)) return null;
  const catalogs = await loadAllCatalogData();
  const current = catalogs.find((catalog) => catalog.slug === slug);
  if (!current) return null;
  const otherCatalogSlugs = catalogs
    .filter((catalog) => catalog.slug !== slug)
    .map((catalog) => catalog.slug);
  return {
    ...current,
    otherCatalogSlugs,
  };
}
