import type { Crumb, PageCopy } from "../pages/copy.ts";
import {
  PLATFORM_CATEGORY_GUIDES,
  type PlatformFeeCategoryGuide,
} from "./category-guides.generated.ts";
import type { FeeSection } from "./model.ts";
import { categorySlug } from "./section-routes.ts";

function roundedCountLabel(value: number): string {
  if (value < 10) return String(value);
  const step = value >= 100_000 ? 1000 : 10 ** (Math.floor(Math.log10(value)) - 1);
  return `${(Math.floor(value / step) * step).toLocaleString("en-US")}+`;
}

export const PLATFORM_FEES_BASE_PATH = "/platform-fees";

export const platformFeesCrumb: Crumb = {
  label: "Platform fees",
  href: PLATFORM_FEES_BASE_PATH,
};

/**
 * Search-intent-first short names for all 49 flat categories.
 * Used for breadcrumbs, category dropdown options, and Browse-by-category cards.
 */
export const CATEGORY_SHORT_LABELS: Record<string, string> = {
  "mobile-app-stores": "Mobile app stores",
  "desktop-apps": "Desktop app stores",
  "watch-apps-and-themes": "Watch apps & themes",
  "pc-games": "PC game stores",
  "console-games": "Console game stores",
  "vr-games-and-apps": "VR app & game stores",
  "browser-extensions": "Browser extension stores",
  "app-marketplaces": "Plugin & app marketplaces",
  "software-marketplaces": "SaaS & API marketplaces",
  "software-checkout": "SaaS checkout (MoR)",
  datasets: "Datasets & AI training data",
  "digital-downloads": "Digital download stores",
  "online-stores": "Online store builders",
  "design-assets": "Design asset marketplaces",
  fonts: "Font marketplaces",
  "website-templates": "Website template stores",
  "templates-and-ui-kits": "Templates & UI kits",
  "code-marketplaces": "Code & script marketplaces",
  "3d-models": "3D model marketplaces",
  "3d-printing-files": "3D printing file stores",
  "game-assets": "Game asset stores",
  "game-mods-and-items": "Game mods & virtual items",
  "stock-photos": "Stock photo agencies",
  "stock-video": "Stock video & motion",
  "stock-audio": "Stock music & SFX",
  "beats-and-instrumentals": "Beat marketplaces",
  "music-distribution": "Music distribution",
  books: "Ebooks & print books",
  audiobooks: "Audiobook publishing",
  "comics-and-fiction": "Comics & web fiction",
  "course-marketplaces": "Course marketplaces",
  tutoring: "Tutoring & live teaching",
  "course-platforms": "Course platforms",
  "teaching-resources": "Teaching resources",
  "event-tickets": "Event & workshop tickets",
  "craft-patterns": "Craft & sewing patterns",
  communities: "Paid communities",
  "fan-subscriptions": "Fan subscriptions",
  newsletters: "Paid newsletters",
  "video-creators": "Video & livestream payouts",
  "video-sales": "Video sales & rentals",
  podcasts: "Podcast monetization",
  tips: "Creator tips & support",
  coaching: "Coaching & consultations",
  "freelance-services": "Freelance marketplaces",
  crowdfunding: "Crowdfunding platforms",
  "ai-creations": "AI prompts & models",
  "merch-and-print-on-demand": "Merch & print on demand",
  payments: "Payment processors & links",
};

export function categoryShortLabel(sectionId: string, fallbackName: string): string {
  const slug = categorySlug(sectionId);
  return CATEGORY_SHORT_LABELS[slug] ?? fallbackName;
}

export function cleanDashes(text: string): string {
  return text.replace(/\s*[\u2013\u2014]\s*/g, "-").trim();
}

export function getCategoryGuide(sectionId: string): PlatformFeeCategoryGuide | null {
  const slug = categorySlug(sectionId);
  return PLATFORM_CATEGORY_GUIDES[slug] ?? null;
}

export function platformFeesHubCopy(totalPlatforms: number, categoryCount: number): PageCopy {
  const rounded = roundedCountLabel(totalPlatforms);
  return {
    title: `Platform Fees Compared: What ${rounded} Stores Really Take`,
    h1: `See what <mark>${rounded} platforms</mark> really take from your sale`,
    description: `Check real payouts, monthly plans, and card fees across ${rounded} app stores, SaaS checkouts, payment tools, and creator platforms in ${categoryCount} categories.`,
    type: "CollectionPage",
  };
}

export function platformFeesCategoryCopy(section: FeeSection): PageCopy {
  const guide = getCategoryGuide(section.id);
  if (guide) {
    return {
      title: guide.title,
      h1: guide.h1,
      description: guide.metaDescription,
      type: "CollectionPage",
    };
  }
  const label = categoryShortLabel(section.id, section.name);
  return {
    title: cleanDashes(section.meta_title),
    h1: `Compare <mark>${label.toLowerCase()}</mark> fees before you sell`,
    description: cleanDashes(section.meta_description),
    type: "CollectionPage",
  };
}
