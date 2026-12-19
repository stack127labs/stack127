import type { LaunchDirectoryGroup, LaunchDirectoryRecord, LaunchSidebarData } from "./types.ts";

export const LAUNCH_BASE_PATH = "/launch-directories";
export const LAUNCH_LIST_PATH = "/launch-directories/launch-list";
export const LAUNCH_COMPARE_PATH = "/launch-directories/compare";

const hasFreeOption = (dir: LaunchDirectoryRecord) =>
  dir.costKind === "free" || dir.costKind === "free_and_paid";

/**
 * All 12 launch directory categories under `/launch-directories/categories/[slug]`.
 * Trait-based categories (Free & dofollow, Before you launch, etc.) sit at the top
 * followed by product-type categories. One directory can appear in multiple categories.
 */
export const LAUNCH_CATEGORIES: readonly LaunchDirectoryGroup[] = [
  {
    slug: "free-dofollow",
    label: "Free & dofollow",
    href: `${LAUNCH_BASE_PATH}/categories/free-dofollow`,
    seoLabel: "Free Dofollow Launch Directories",
    markPhrase: "free & dofollow",
    h1Suffix: "launch directories",
    description:
      "Launch directories with a free submission option and verified dofollow backlinks.",
    keywords: "free dofollow backlink launch directories seo submit startup",
    matches: (dir) => hasFreeOption(dir) && dir.linkTypeKind === "dofollow",
  },
  {
    slug: "before-you-launch",
    label: "Before you launch",
    href: `${LAUNCH_BASE_PATH}/categories/before-you-launch`,
    seoLabel: "Pre-Launch & Beta Launch Directories",
    markPhrase: "before you launch",
    h1Suffix: "directories",
    description:
      "Beta and pre-launch directories built for waitlists, early access, and first testers.",
    keywords: "prelaunch beta waitlist early access testers startup directories",
    matches: (dir) => dir.categories.includes("prelaunch-beta"),
  },
  {
    slug: "free-to-list",
    label: "Free to list",
    href: `${LAUNCH_BASE_PATH}/categories/free-to-list`,
    seoLabel: "Free Launch Directories",
    markPhrase: "free to list",
    h1Suffix: "launch directories",
    description: "Every launch directory where you can list your product without paying upfront.",
    keywords: "free launch directories submit product free startup listing",
    matches: hasFreeOption,
  },
  {
    slug: "high-dr",
    label: "High DR (70+)",
    href: `${LAUNCH_BASE_PATH}/categories/high-dr`,
    seoLabel: "High DR (70+) Launch Directories",
    markPhrase: "high DR (70+)",
    h1Suffix: "launch directories",
    description: "Established product directories with Ahrefs Domain Rating 70 or higher.",
    keywords: "high dr authority launch directories backlinks domain rating 70",
    matches: (dir) => dir.domainRating !== null && dir.domainRating >= 70,
  },
  {
    slug: "fast-review",
    label: "Fast review",
    href: `${LAUNCH_BASE_PATH}/categories/fast-review`,
    seoLabel: "Fast-Review Launch Directories",
    markPhrase: "fast-review",
    h1Suffix: "launch directories",
    description:
      "Directories with a stated review window of 3 days or less for quick launch-week listings.",
    keywords: "fast approval instant review launch directories submit quick",
    matches: (dir) => dir.reviewWaitMaxDays !== null && dir.reviewWaitMaxDays <= 3,
  },
  {
    slug: "launch-boards",
    label: "Launch boards",
    href: `${LAUNCH_BASE_PATH}/categories/launch-boards`,
    seoLabel: "Product Launch Boards",
    markPhrase: "launch boards",
    h1Suffix: "directories",
    description:
      "Daily product launch feeds and upvote boards for launch-day traffic and feedback.",
    keywords: "product hunt alternatives launch boards daily upvotes startup launch",
    matches: (dir) => dir.categories.includes("launch-boards"),
  },
  {
    slug: "ai-tools",
    label: "AI tools",
    href: `${LAUNCH_BASE_PATH}/categories/ai-tools`,
    seoLabel: "AI Tool Directories",
    markPhrase: "AI tool",
    h1Suffix: "directories",
    description: "Directories focused on AI apps, agents, models, and LLM-powered products.",
    keywords: "ai tools directories submit ai startup llm agents directory",
    matches: (dir) => dir.categories.includes("ai-tools"),
  },
  {
    slug: "startup-software",
    label: "Startup & software",
    href: `${LAUNCH_BASE_PATH}/categories/startup-software`,
    seoLabel: "Startup & Software Directories",
    markPhrase: "startup & software",
    h1Suffix: "directories",
    description: "General startup, SaaS, and software directories for evergreen product discovery.",
    keywords: "startup directories saas software listing submit company",
    matches: (dir) => dir.categories.includes("startup-software"),
  },
  {
    slug: "software-reviews-alternatives",
    label: "Reviews & alternatives",
    href: `${LAUNCH_BASE_PATH}/categories/software-reviews-alternatives`,
    seoLabel: "Software Review & Alternatives Directories",
    markPhrase: "reviews & alternatives",
    h1Suffix: "directories",
    description:
      "B2B software review sites and alternatives directories where buyers compare tools.",
    keywords: "g2 capterra software reviews alternatives comparison sites saas",
    matches: (dir) => dir.categories.includes("software-reviews-alternatives"),
  },
  {
    slug: "design-nocode-creator",
    label: "Design & creator",
    href: `${LAUNCH_BASE_PATH}/categories/design-nocode-creator`,
    seoLabel: "Design, No-Code & Creator Directories",
    markPhrase: "design & creator",
    h1Suffix: "directories",
    description:
      "Curated galleries and directories for design tools, landing pages, no-code, and creator apps.",
    keywords: "design galleries landing page showcase no-code creator directories",
    matches: (dir) => dir.categories.includes("design-nocode-creator"),
  },
  {
    slug: "developer-open-source",
    label: "Developer & OSS",
    href: `${LAUNCH_BASE_PATH}/categories/developer-open-source`,
    seoLabel: "Developer & Open-Source Directories",
    markPhrase: "developer & OSS",
    h1Suffix: "directories",
    description:
      "Directories built for developer tools, APIs, CLI utilities, and open-source projects.",
    keywords: "developer tools open source directories submit devtool api github",
    matches: (dir) => dir.categories.includes("developer-open-source"),
  },
  {
    slug: "specialist-regional",
    label: "Specialist & regional",
    href: `${LAUNCH_BASE_PATH}/categories/specialist-regional`,
    seoLabel: "Specialist & Regional Launch Directories",
    markPhrase: "specialist & regional",
    h1Suffix: "directories",
    description: "Niche vertical and country-specific startup directories for targeted launches.",
    keywords: "regional niche startup directories vertical launch sites",
    matches: (dir) => dir.categories.includes("specialist-regional"),
  },
];

export const ALL_LAUNCH_GROUPS: readonly LaunchDirectoryGroup[] = LAUNCH_CATEGORIES;

/** Permanent redirects from the former `/launch-directories/collections/[slug]` routes. */
export const LEGACY_LAUNCH_COLLECTION_REDIRECTS: readonly {
  source: string;
  destination: string;
}[] = ["free-dofollow", "before-you-launch", "free-to-list", "high-dr", "fast-review"].map(
  (slug) => ({
    source: `${LAUNCH_BASE_PATH}/collections/${slug}`,
    destination: `${LAUNCH_BASE_PATH}/categories/${slug}`,
  }),
);

export function findLaunchCategory(slug: string): LaunchDirectoryGroup | undefined {
  return LAUNCH_CATEGORIES.find((group) => group.slug === slug);
}

/** Shared code-owned title, H1, and description for launch category pages and publisher manifests. */
export function formatLaunchGroupCopy(
  group: LaunchDirectoryGroup,
  count: number,
  year: number = new Date().getUTCFullYear(),
): { title: string; h1: string; description: string; type: "CollectionPage" } {
  const countText = count > 0 ? `${count} ` : "";
  return {
    title: `${countText}${group.seoLabel} (${year}): Cost, Link Type & DR`,
    h1: `${countText}<mark>${group.markPhrase}</mark> ${group.h1Suffix}`,
    description: group.description,
    type: "CollectionPage",
  };
}

export function filterDirectoriesForGroup(
  directories: readonly LaunchDirectoryRecord[],
  group: LaunchDirectoryGroup,
): LaunchDirectoryRecord[] {
  return directories.filter(group.matches);
}

export function buildLaunchSidebarData(
  directories: readonly LaunchDirectoryRecord[],
): LaunchSidebarData {
  return {
    totalCount: directories.length,
    categories: LAUNCH_CATEGORIES.map((group) => ({
      slug: group.slug,
      label: group.label,
      href: group.href,
      count: directories.filter(group.matches).length,
    })),
  };
}
