import type { LaunchDirectoryGroup, LaunchDirectoryRecord, LaunchSidebarData } from "./types.ts";

export const LAUNCH_BASE_PATH = "/launch-directories";
export const LAUNCH_LIST_PATH = "/launch-directories/launch-list";
export const LAUNCH_COMPARE_PATH = "/launch-directories/compare";

const hasFreeOption = (dir: LaunchDirectoryRecord) =>
  dir.costKind === "free" || dir.costKind === "free_and_paid";

/**
 * Curated collections pushed to the top of the sidebar. Backed by the same unified
 * group model as categories: a single directory can belong to multiple collections
 * and multiple categories at once.
 */
export const LAUNCH_COLLECTIONS: readonly LaunchDirectoryGroup[] = [
  {
    slug: "free-dofollow",
    kind: "collection",
    label: "Free & dofollow",
    href: `${LAUNCH_BASE_PATH}/collections/free-dofollow`,
    seoLabel: "Free Dofollow Launch Directories",
    markPhrase: "free & dofollow",
    description:
      "Launch directories with a free submission option and verified dofollow backlinks.",
    keywords: "free dofollow backlink launch directories seo submit startup",
    matches: (dir) => hasFreeOption(dir) && dir.linkTypeKind === "dofollow",
  },
  {
    slug: "before-you-launch",
    kind: "collection",
    label: "Before you launch",
    href: `${LAUNCH_BASE_PATH}/collections/before-you-launch`,
    seoLabel: "Pre-Launch & Beta Launch Directories",
    markPhrase: "before you launch",
    description:
      "Beta and pre-launch directories built for waitlists, early access, and first testers.",
    keywords: "prelaunch beta waitlist early access testers startup directories",
    matches: (dir) => dir.categories.includes("prelaunch-beta"),
  },
  {
    slug: "free-to-list",
    kind: "collection",
    label: "Free to list",
    href: `${LAUNCH_BASE_PATH}/collections/free-to-list`,
    seoLabel: "Free Launch Directories",
    markPhrase: "free to list",
    description: "Every launch directory where you can list your product without paying upfront.",
    keywords: "free launch directories submit product free startup listing",
    matches: hasFreeOption,
  },
  {
    slug: "high-dr",
    kind: "collection",
    label: "High DR (70+)",
    href: `${LAUNCH_BASE_PATH}/collections/high-dr`,
    seoLabel: "High DR (70+) Launch Directories",
    markPhrase: "high DR (70+)",
    description: "Established product directories with Ahrefs Domain Rating 70 or higher.",
    keywords: "high dr authority launch directories backlinks domain rating 70",
    matches: (dir) => dir.domainRating !== null && dir.domainRating >= 70,
  },
  {
    slug: "fast-review",
    kind: "collection",
    label: "Fast review",
    href: `${LAUNCH_BASE_PATH}/collections/fast-review`,
    seoLabel: "Fast-Review Launch Directories",
    markPhrase: "fast-review",
    description:
      "Directories with a stated review window of 3 days or less for quick launch-week listings.",
    keywords: "fast approval instant review launch directories submit quick",
    matches: (dir) => dir.reviewWaitMaxDays !== null && dir.reviewWaitMaxDays <= 3,
  },
];

/**
 * Topic categories shown below Collections in the sidebar. Each directory can
 * belong to multiple categories in Postgres (`launch_directories.categories`).
 */
export const LAUNCH_CATEGORIES: readonly LaunchDirectoryGroup[] = [
  {
    slug: "launch-boards",
    kind: "category",
    label: "Launch boards",
    href: `${LAUNCH_BASE_PATH}/categories/launch-boards`,
    seoLabel: "Product Launch Boards",
    markPhrase: "launch boards",
    description:
      "Daily product launch feeds and upvote boards for launch-day traffic and feedback.",
    keywords: "product hunt alternatives launch boards daily upvotes startup launch",
    matches: (dir) => dir.categories.includes("launch-boards"),
  },
  {
    slug: "ai-tools",
    kind: "category",
    label: "AI tools",
    href: `${LAUNCH_BASE_PATH}/categories/ai-tools`,
    seoLabel: "AI Tool Directories",
    markPhrase: "AI tool",
    description: "Directories focused on AI apps, agents, models, and LLM-powered products.",
    keywords: "ai tools directories submit ai startup llm agents directory",
    matches: (dir) => dir.categories.includes("ai-tools"),
  },
  {
    slug: "startup-software",
    kind: "category",
    label: "Startup & software",
    href: `${LAUNCH_BASE_PATH}/categories/startup-software`,
    seoLabel: "Startup & Software Directories",
    markPhrase: "startup & software",
    description: "General startup, SaaS, and software directories for evergreen product discovery.",
    keywords: "startup directories saas software listing submit company",
    matches: (dir) => dir.categories.includes("startup-software"),
  },
  {
    slug: "software-reviews-alternatives",
    kind: "category",
    label: "Reviews & alternatives",
    href: `${LAUNCH_BASE_PATH}/categories/software-reviews-alternatives`,
    seoLabel: "Software Review & Alternatives Directories",
    markPhrase: "reviews & alternatives",
    description:
      "B2B software review sites and alternatives directories where buyers compare tools.",
    keywords: "g2 capterra software reviews alternatives comparison sites saas",
    matches: (dir) => dir.categories.includes("software-reviews-alternatives"),
  },
  {
    slug: "design-nocode-creator",
    kind: "category",
    label: "Design & creator",
    href: `${LAUNCH_BASE_PATH}/categories/design-nocode-creator`,
    seoLabel: "Design, No-Code & Creator Directories",
    markPhrase: "design & creator",
    description:
      "Curated galleries and directories for design tools, landing pages, no-code, and creator apps.",
    keywords: "design galleries landing page showcase no-code creator directories",
    matches: (dir) => dir.categories.includes("design-nocode-creator"),
  },
  {
    slug: "developer-open-source",
    kind: "category",
    label: "Developer & OSS",
    href: `${LAUNCH_BASE_PATH}/categories/developer-open-source`,
    seoLabel: "Developer & Open-Source Directories",
    markPhrase: "developer & OSS",
    description:
      "Directories built for developer tools, APIs, CLI utilities, and open-source projects.",
    keywords: "developer tools open source directories submit devtool api github",
    matches: (dir) => dir.categories.includes("developer-open-source"),
  },
  {
    slug: "specialist-regional",
    kind: "category",
    label: "Specialist & regional",
    href: `${LAUNCH_BASE_PATH}/categories/specialist-regional`,
    seoLabel: "Specialist & Regional Launch Directories",
    markPhrase: "specialist & regional",
    description: "Niche vertical and country-specific startup directories for targeted launches.",
    keywords: "regional niche startup directories vertical launch sites",
    matches: (dir) => dir.categories.includes("specialist-regional"),
  },
];

export const ALL_LAUNCH_GROUPS: readonly LaunchDirectoryGroup[] = [
  ...LAUNCH_COLLECTIONS,
  ...LAUNCH_CATEGORIES,
];

export function findLaunchCollection(slug: string): LaunchDirectoryGroup | undefined {
  return LAUNCH_COLLECTIONS.find((group) => group.slug === slug);
}

export function findLaunchCategory(slug: string): LaunchDirectoryGroup | undefined {
  return LAUNCH_CATEGORIES.find((group) => group.slug === slug);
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
    collections: LAUNCH_COLLECTIONS.map((group) => ({
      slug: group.slug,
      label: group.label,
      href: group.href,
      count: directories.filter(group.matches).length,
    })),
    categories: LAUNCH_CATEGORIES.map((group) => ({
      slug: group.slug,
      label: group.label,
      href: group.href,
      count: directories.filter(group.matches).length,
    })),
  };
}
