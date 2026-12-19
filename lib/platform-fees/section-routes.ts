import type { FeeSection } from "./model.ts";

/**
 * Clean flat category slugs under `/platform-fees/categories/[slug]`,
 * matching `/self-host-apps/categories/[category]` 1-to-1.
 */
export const sectionSlugs: Record<string, string> = {
  "watch-apps-watch-faces-and-device-themes": "watch-apps-and-themes",
  "apps-plugins-and-integrations": "app-marketplaces",
  "software-saas-and-api-marketplaces": "software-marketplaces",
  "software-and-saas-checkout-services": "software-checkout",
  "datasets-and-ai-training-data": "datasets",
  "digital-download-stores-and-marketplaces": "digital-downloads",
  "online-stores-and-checkout-tools": "online-stores",
  "graphics-illustrations-and-design-assets": "design-assets",
  "website-themes-and-templates": "website-templates",
  "productivity-templates-and-ui-kits": "templates-and-ui-kits",
  "source-code-scripts-and-developer-components": "code-marketplaces",
  "3d-models-materials-and-textures": "3d-models",
  "game-mods-worlds-and-virtual-items": "game-mods-and-items",
  "photos-and-stock-images": "stock-photos",
  "stock-video-and-motion-templates": "stock-video",
  "stock-music-sound-effects-and-sample-packs": "stock-audio",
  "music-sales-and-distribution": "music-distribution",
  "ebooks-and-print-books": "books",
  "comics-and-serialized-fiction": "comics-and-fiction",
  "courses-and-workshops-with-a-marketplace": "course-marketplaces",
  "tutoring-and-live-teaching": "tutoring",
  "course-stores-and-teaching-platforms": "course-platforms",
  "teaching-resources-and-worksheets": "teaching-resources",
  "online-event-and-workshop-tickets": "event-tickets",
  "sewing-knitting-and-craft-patterns": "craft-patterns",
  "paid-communities-and-memberships": "communities",
  "fan-subscriptions-and-exclusive-content": "fan-subscriptions",
  "newsletters-and-paid-writing": "newsletters",
  "video-and-livestream-creators": "video-creators",
  "selling-video-subscriptions-rentals-and-downloads": "video-sales",
  "podcast-subscriptions-and-monetization": "podcasts",
  "tips-and-creator-support": "tips",
  "coaching-consultations-and-paid-sessions": "coaching",
  "digital-freelance-services-and-commissions": "freelance-services",
  "crowdfunding-creative-projects": "crowdfunding",
  "ai-prompts-and-paid-ai-creations": "ai-creations",
  "creator-merchandise-and-print-on-demand": "merch-and-print-on-demand",
  "payment-links-and-processing": "payments",
};

export function categorySlug(sectionId: string): string {
  return sectionSlugs[sectionId] ?? sectionId;
}

export function categoryPath(sectionOrId: string | Pick<FeeSection, "id">): string {
  const id = typeof sectionOrId === "string" ? sectionOrId : sectionOrId.id;
  return `/platform-fees/categories/${categorySlug(id)}`;
}

export function findSectionByCategorySlug(
  sections: readonly FeeSection[],
  slug: string,
): FeeSection | undefined {
  return sections.find((section) => categorySlug(section.id) === slug);
}

/**
 * Legacy broad-group URLs retired from the old 2-level hierarchy.
 * Redirect cleanly so old links never 404.
 */
export const LEGACY_FEE_GROUP_REDIRECTS: readonly { source: string; destination: string }[] = [
  { source: "/platform-fees/apps-and-software", destination: "/platform-fees#apps-and-software" },
  {
    source: "/platform-fees/digital-products-and-stores",
    destination: "/platform-fees#digital-products-and-stores",
  },
  { source: "/platform-fees/creative-assets", destination: "/platform-fees#creative-assets" },
  { source: "/platform-fees/music-and-audio", destination: "/platform-fees#music-and-audio" },
  { source: "/platform-fees/writing-and-books", destination: "/platform-fees#writing-and-books" },
  {
    source: "/platform-fees/teaching-and-courses",
    destination: "/platform-fees#teaching-and-courses",
  },
  {
    source: "/platform-fees/creators-and-communities",
    destination: "/platform-fees#creators-and-communities",
  },
  { source: "/platform-fees/payments", destination: "/platform-fees/categories/payments" },
];
