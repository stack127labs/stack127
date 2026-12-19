import { query } from "@/lib/db";
import { memo } from "@/lib/memo";
import type { SearchEntry } from "@/lib/search";
import {
  buildCardTiers,
  extractCompactExtra,
  extractCompactStart,
  type FeeCardView,
  type FeeDateView,
} from "./calc";
import { CATEGORY_SHORT_LABELS, categoryShortLabel, PLATFORM_FEES_BASE_PATH } from "./copy";
import { type FeeGroup, feeGroups } from "./groups";
import {
  type FeeDirectory,
  type FeeEntry,
  type FeeSection,
  sectionCheckedAt,
  validateDirectory,
} from "./model";
import { categoryPath, categorySlug } from "./section-routes";
import { PLATFORM_TIER_TOOLTIPS } from "./tier-tooltips.generated";

export type FeeFlatCategory = {
  id: string;
  slug: string;
  name: string;
  label: string;
  href: string;
  count: number;
  groupSlug: string;
  groupName: FeeGroup["name"];
};

export type FeeCategoryTopicGroup = {
  slug: string;
  name: FeeGroup["name"];
  icon: FeeGroup["icon"];
  categories: FeeFlatCategory[];
};

/**
 * Multi-category tags for platforms that serve several distinct search intents.
 * Keys are exact `platform_fee_entries.id` values; values are flat category slugs
 * under `/platform-fees/categories/[slug]`.
 */
export const EXTRA_PLATFORM_CATEGORIES: Record<string, readonly string[]> = {
  "digital-download-stores-and-marketplaces--gumroad": [
    "course-platforms",
    "communities",
    "books",
    "templates-and-ui-kits",
    "design-assets",
    "ai-creations",
  ],
  "paid-communities-and-memberships--patreon": [
    "fan-subscriptions",
    "digital-downloads",
    "podcasts",
    "tips",
  ],
  "newsletters-and-paid-writing--substack": ["podcasts", "communities"],
  "course-stores-and-teaching-platforms--teachable": [
    "coaching",
    "digital-downloads",
    "communities",
  ],
  "course-stores-and-teaching-platforms--thinkific": [
    "coaching",
    "digital-downloads",
    "communities",
  ],
  "online-stores-and-checkout-tools--shopify": ["digital-downloads"],
  "digital-download-stores-and-marketplaces--etsy": [
    "craft-patterns",
    "design-assets",
    "fonts",
    "templates-and-ui-kits",
  ],
  "software-and-saas-checkout-services--paddle": ["digital-downloads"],
  "payment-links-and-processing--stripe": ["software-checkout", "online-stores"],
  "payment-links-and-processing--paypal": ["online-stores"],
  "digital-download-stores-and-marketplaces--stan-store": [
    "coaching",
    "course-platforms",
    "communities",
  ],
  "digital-download-stores-and-marketplaces--beacons": ["coaching", "course-platforms"],
  "paid-communities-and-memberships--circle": ["course-platforms", "event-tickets"],
  "paid-communities-and-memberships--skool": ["course-platforms"],
  "paid-communities-and-memberships--mighty-networks": ["course-platforms", "event-tickets"],
  "paid-communities-and-memberships--heartbeat": ["course-platforms", "event-tickets"],
  "paid-communities-and-memberships--memberful": ["podcasts", "newsletters"],
  "newsletters-and-paid-writing--ghost": ["communities"],
  "newsletters-and-paid-writing--beehiiv": ["communities"],
  "newsletters-and-paid-writing--kit": ["digital-downloads", "communities"],
  "online-stores-and-checkout-tools--thrivecart": ["digital-downloads", "course-platforms"],
  "online-stores-and-checkout-tools--samcart": ["digital-downloads", "course-platforms"],
  "digital-download-stores-and-marketplaces--sellfy": [
    "online-stores",
    "merch-and-print-on-demand",
  ],
  "digital-download-stores-and-marketplaces--sendowl": ["books", "video-sales"],
  "digital-download-stores-and-marketplaces--payhip": ["course-platforms", "books"],
  "course-stores-and-teaching-platforms--podia": ["digital-downloads"],
  "course-stores-and-teaching-platforms--kajabi": ["digital-downloads", "podcasts"],
  "music-sales-and-distribution--bandcamp": ["digital-downloads", "fan-subscriptions"],
  "digital-download-stores-and-marketplaces--whop": ["course-platforms", "software-checkout"],
};

/**
 * Live standalone fee/royalty calculator tool pages already built in stack127UI.
 * Add new platform calculators here as Step 3 tools ship.
 */
export const PLATFORM_CALCULATOR_ROUTES: Record<string, string> = {
  "ebooks-and-print-books--amazon-kindle-direct-publishing": "/kdp-royalty-calculator",
};

const dateFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatFeeDate(iso: string | null): FeeDateView | null {
  if (!iso) return null;
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return { iso, label: dateFormat.format(date) };
}

/** Load and validate the full platform fees directory, cached per process via memo(). */
export const getFeeDirectory = memo(async (): Promise<FeeDirectory> => {
  // Run sequentially so a single build worker holds at most one DB connection while warming the cache.
  const sectionsResult = await query<FeeSection>(
    "select * from public.platform_fee_sections order by sort_order",
  );
  const entriesResult = await query<FeeEntry>(
    "select *, to_char(checked_at, 'YYYY-MM-DD') as checked_at from public.platform_fee_entries order by sort_order, name",
  );

  const data: FeeDirectory = {
    sections: sectionsResult.rows,
    entries: entriesResult.rows.map((entry) => ({
      ...entry,
      fee_percent: entry.fee_percent === null ? null : Number(entry.fee_percent),
    })),
  };

  validateDirectory(data);
  return data;
});

/** Latest verified checked_at ISO timestamp across a list of entries. */
export function getLatestFeeDateIso(entries: readonly FeeEntry[]): string | null {
  const latest = sectionCheckedAt([...entries]);
  return latest ? `${latest}T00:00:00.000Z` : null;
}

function normalizedBrandKey(entry: Pick<FeeEntry, "name" | "card">): string {
  return (entry.card.owner ?? entry.name).trim().toLowerCase();
}

/**
 * Compute valid multi-category slugs for an entry, guaranteeing no brand gets
 * tagged into a category where it already owns a dedicated primary entry.
 */
function resolveCategorySlugs(
  entry: FeeEntry,
  primarySlug: string,
  validSlugs: ReadonlySet<string>,
  primaryBrandsBySlug: ReadonlyMap<string, ReadonlySet<string>>,
): string[] {
  const slugs = [primarySlug];
  const extras = EXTRA_PLATFORM_CATEGORIES[entry.id] ?? [];
  const brand = normalizedBrandKey(entry);

  for (const extraSlug of extras) {
    if (extraSlug === primarySlug) continue;
    if (!validSlugs.has(extraSlug)) continue;
    if (primaryBrandsBySlug.get(extraSlug)?.has(brand)) continue;
    if (!slugs.includes(extraSlug)) slugs.push(extraSlug);
  }
  return slugs;
}

/** Compact, zero-fluff A1 card view passed from server pages to client card grids. */
export function toFeeCardView(
  entry: FeeEntry,
  section: FeeSection,
  group: FeeGroup,
  categorySlugs?: readonly string[],
): FeeCardView {
  const receipt = entry.card;
  const primarySlug = categorySlug(section.id);
  const sources = entry.sources.length
    ? entry.sources
        .filter((source, index, all) => all.findIndex((item) => item.url === source.url) === index)
        .map(({ url, label }) => ({ url, label }))
    : [{ url: entry.website_url, label: "Official website" }];

  const pricingUrl = sources[0]?.url ?? entry.website_url;
  const tiers = buildCardTiers(receipt, section.fields, PLATFORM_TIER_TOOLTIPS[entry.id]);

  return {
    id: entry.id,
    name: entry.name,
    summary: entry.summary,
    url: entry.website_url,
    pricingUrl,
    icon: entry.icon_path,
    take: {
      value: receipt.take.value,
      percent: receipt.take.percent,
      label: receipt.take.label,
      ...(receipt.take.extra ? { extra: receipt.take.extra } : {}),
      ...(receipt.take.note ? { note: receipt.take.note } : {}),
    },
    tiers,
    start: extractCompactStart(entry, section.fields),
    extra: extractCompactExtra(entry, section.fields),
    calculatorHref: PLATFORM_CALCULATOR_ROUTES[entry.id] ?? null,
    checked: formatFeeDate(entry.checked_at),
    sources,
    sectionId: section.id,
    sectionSlug: primarySlug,
    sectionName: categoryShortLabel(section.id, section.name),
    sectionHref: categoryPath(section),
    categorySlugs: categorySlugs ? [...categorySlugs] : [primarySlug],
    groupSlug: group.slug,
    groupName: group.name,
  };
}

/** Build all unique cards for the hub (each DB entry once, with full multi-category tags). */
export function buildAllFeeCards(directory: FeeDirectory): FeeCardView[] {
  const sectionById = new Map(directory.sections.map((section) => [section.id, section]));
  const groupByName = new Map(feeGroups.map((group) => [group.name, group]));
  const validSlugs = new Set(directory.sections.map((section) => categorySlug(section.id)));

  const primaryBrandsBySlug = new Map<string, Set<string>>();
  for (const entry of directory.entries) {
    const slug = categorySlug(entry.section_id);
    let set = primaryBrandsBySlug.get(slug);
    if (!set) {
      set = new Set();
      primaryBrandsBySlug.set(slug, set);
    }
    set.add(normalizedBrandKey(entry));
  }

  const cards: FeeCardView[] = [];
  for (const entry of directory.entries) {
    const section = sectionById.get(entry.section_id);
    if (!section) continue;
    const group = groupByName.get(section.group_name);
    if (!group) continue;
    const primarySlug = categorySlug(section.id);
    const slugs = resolveCategorySlugs(entry, primarySlug, validSlugs, primaryBrandsBySlug);
    cards.push(toFeeCardView(entry, section, group, slugs));
  }
  return cards;
}

/** Build ordered cards for a single flat category page (primary entries first, then multi-tagged). */
export function getCategoryFeeCards(allCards: readonly FeeCardView[], slug: string): FeeCardView[] {
  const primary: FeeCardView[] = [];
  const tagged: FeeCardView[] = [];
  for (const card of allCards) {
    if (card.sectionSlug === slug) {
      primary.push(card);
    } else if (card.categorySlugs.includes(slug)) {
      tagged.push(card);
    }
  }
  return [...primary, ...tagged];
}

/** All 49 flat categories grouped under the 8 visual topic headings (with multi-category counts). */
export function buildFeeCategoryGroups(
  directory: FeeDirectory,
  allCards: readonly FeeCardView[],
): FeeCategoryTopicGroup[] {
  const countsBySlug = new Map<string, number>();
  for (const card of allCards) {
    for (const slug of card.categorySlugs) {
      countsBySlug.set(slug, (countsBySlug.get(slug) ?? 0) + 1);
    }
  }

  return feeGroups.map((group) => {
    const categories: FeeFlatCategory[] = directory.sections
      .filter((section) => section.group_name === group.name)
      .map((section) => {
        const slug = categorySlug(section.id);
        return {
          id: section.id,
          slug,
          name: section.name,
          label: categoryShortLabel(section.id, section.name),
          href: categoryPath(section),
          count: countsBySlug.get(slug) ?? 0,
          groupSlug: group.slug,
          groupName: group.name,
        };
      });

    return {
      slug: group.slug,
      name: group.name,
      icon: group.icon,
      categories,
    };
  });
}

/** Static site-wide Cmd+K search entries for /platform-fees and all 49 flat categories (zero DB queries in RootLayout). */
export function platformFeesSearchEntries(): SearchEntry[] {
  const entries: SearchEntry[] = [
    {
      title: "Platform fees",
      href: PLATFORM_FEES_BASE_PATH,
      kind: "Directory",
      keywords:
        "platform fees payment fees stripe paddle lemon squeezy gumroad app store commission cut",
    },
  ];

  for (const [slug, label] of Object.entries(CATEGORY_SHORT_LABELS)) {
    entries.push({
      title: `${label} fees`,
      href: `/platform-fees/categories/${slug}`,
      kind: "Platform fees",
      keywords: `${label.toLowerCase()} ${slug.replace(/-/g, " ")} fees commission cut`,
    });
  }

  return entries;
}
