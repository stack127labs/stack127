import type { MetadataRoute } from "next";
import { listAdNetworks } from "@/lib/ad-networks/networks";
import { publishedNichePages } from "@/lib/ad-networks/niche-pages";
import { loadReportMetadata } from "@/lib/ad-networks/shared";
import { SELF_HOSTING_REGISTRY_SLUGS } from "@/lib/courses/self-hosting";
import { getLaunchDirectoryCatalog } from "@/lib/launch-directories/data";
import { ALL_LAUNCH_GROUPS } from "@/lib/launch-directories/groups";
import { allNav, sitePages } from "@/lib/navigation";
import { getSitemapPages, pathFromSlug } from "@/lib/pages/registry";
import { getFeeDirectory, getLatestFeeDateIso } from "@/lib/platform-fees/data";
import { categoryPath } from "@/lib/platform-fees/section-routes";
import { getPublishedSelfHostCategories } from "@/lib/self-host-apps/data";
import { absoluteUrl } from "@/lib/site";
import { TOOL_CATALOG_SLUGS } from "@/lib/tool-catalogs/copy";

export const dynamic = "force-static";
export const revalidate = false;

const siteSlugs = ["", "about", "products", "privacy", "terms"];

/** stack127 pages moved over so far. Listed only while the registry has them published and indexable. */
async function movedSlugs() {
  const [networks, niches, selfHostCategories, feeDirectory] = await Promise.all([
    listAdNetworks(),
    publishedNichePages(),
    getPublishedSelfHostCategories(),
    getFeeDirectory(),
  ]);
  return [
    ...siteSlugs,
    "ad-networks",
    ...networks.map((network) => `ad-networks/${network.slug}`),
    "ad-networks/niches",
    ...[...niches].map((niche) => `ad-networks/niches/${niche}`),
    "ad-networks/stats",
    "ad-network-checker",
    "ad-network-requirements-checker",
    "ad-revenue-calculator",
    "dns-lookup",
    "dns-trace",
    "dns-change-checker",
    "dnssec-checker",
    "nameserver-checker",
    "soa-checker",
    "caa-checker",
    "domain-lookup",
    "domain-availability",
    "multi-tld-availability",
    "domain-registrar",
    "domain-age",
    "domain-expiry",
    "domain-owner",
    "domain-report",
    "transfer-readiness",
    "punycode-converter",
    "chmod-calculator",
    "docker-compose-checker",
    "dockerignore-tester",
    "nginx-proxy-pass-calculator",
    "ip-asn-lookup",
    "lxc-idmap-checker",
    "nfs-firewall-rules",
    "restic-retention-simulator",
    "rsync-filter-tester",
    "self-hosted-app-resource-planner",
    "shortcuts-cheatsheet-generator",
    "raid-calculator",
    "zfs-capacity-calculator",
    "zfs-padding-calculator",
    "raidz-expansion-planner",
    "shr-calculator",
    "unraid-calculator",
    "snapraid-mergerfs-planner",
    "ceph-capacity-calculator",
    "backup-321-calculator",
    "rebuild-calculator",
    "drive-reliability",
    "storage-growth-planner",
    "storage-layout-advisor",
    "mrr-calculator",
    "arr-calculator",
    "mrr-waterfall-calculator",
    "mrr-goal-calculator",
    "break-even-mrr-calculator",
    "annual-plan-discount-calculator",
    "customer-churn-calculator",
    "churn-rate-converter",
    "net-revenue-retention-calculator",
    "free-trial-conversion-calculator",
    "saas-gross-margin-calculator",
    "customer-acquisition-cost-calculator",
    "customer-lifetime-value-calculator",
    "ltv-cac-calculator",
    "cac-payback-calculator",
    "saas-metrics-calculator",
    "startup-runway-calculator",
    "kdp-royalty-calculator",
    "kdp-break-even-acos-calculator",
    "kindle-unlimited-kenp-earnings-calculator",
    "series-read-through-calculator",
    "kdp-payment-date-calculator",
    "kdp-book-setup-calculator",
    "kdp-page-count-estimator",
    "kdp-pdf-preflight-checker",
    "kdp-image-dpi-checker",
    "pixels-to-print-size-calculator",
    "isbn-barcode-generator",
    "kdp-metadata-checker",
    "kdp-backend-keywords-builder",
    "kdp-book-description-formatter",
    ...SELF_HOSTING_REGISTRY_SLUGS,
    ...TOOL_CATALOG_SLUGS,
    "self-host-apps",
    ...selfHostCategories.map((cat) => `self-host-apps/categories/${cat.slug}`),
    "software-licenses-for-self-hosting",
    "launch-directories",
    "launch-directories/launch-list",
    "launch-directories/compare",
    ...ALL_LAUNCH_GROUPS.map((group) => group.href.slice(1)),
    "platform-fees",
    ...feeDirectory.sections.map((section) => categoryPath(section).slice(1)),
  ];
}

/** A data page's last change: its registry date, or its data's last check when newer. Network
 * pages use their own network's check; the rest of the ad-network section uses the whole market's. */
async function lastChange(slug: string, stored: string) {
  if (slug === "platform-fees" || slug.startsWith("platform-fees/")) {
    const directory = await getFeeDirectory();
    const latest = getLatestFeeDateIso(directory.entries);
    return [stored, latest]
      .filter((date): date is string => !!date)
      .sort()
      .at(-1);
  }
  if (slug === "launch-directories" || slug.startsWith("launch-directories/")) {
    const catalog = await getLaunchDirectoryCatalog();
    return [stored, catalog.updatedAt]
      .filter((date): date is string => !!date)
      .sort()
      .at(-1);
  }
  if (
    slug !== "ad-networks" &&
    !slug.startsWith("ad-networks/") &&
    slug !== "ad-network-checker" &&
    slug !== "ad-network-requirements-checker"
  ) {
    return stored;
  }
  const network = /^ad-networks\/(?!niches$|stats$)([^/]+)$/.exec(slug)?.[1] ?? null;
  const report = await loadReportMetadata(network);
  return [stored, report.updated_at]
    .filter((date): date is string => !!date)
    .sort()
    .at(-1);
}

// The pages in the navigation, plus moved stack127 pages with their latest update date.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const registrySlugs = await movedSlugs();
  const registry = await getSitemapPages(registrySlugs);
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const href of [
    ...allNav.flatMap((item) => [item.href, ...(item.also ?? [])]),
    ...sitePages.map((page) => page.href),
  ]) {
    if (!registrySlugs.includes(href.slice(1))) entries.set(href, { url: absoluteUrl(href) });
  }
  const dates = await Promise.all(registry.map((page) => lastChange(page.slug, page.updated_at)));
  registry.forEach((page, index) => {
    const href = pathFromSlug(page.slug);
    entries.set(href, { url: absoluteUrl(href), lastModified: dates[index] });
  });
  return [...entries.values()];
}
