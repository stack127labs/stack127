import type { PageCopy } from "../pages/copy.ts";

export const TOOL_CATALOG_SLUGS = [
  "dns-tools",
  "domain-tools",
  "developer-tools",
  "hosting-cloud-tools",
  "storage-tools",
  "saas-tools",
  "kdp-tools",
  "publisher-tools",
  "productivity-tools",
] as const;

export type ToolCatalogSlug = (typeof TOOL_CATALOG_SLUGS)[number];

/** Every tool route currently built under app/(tools). Kept in sync by unit tests. */
export const BUILT_TOOL_SLUGS: ReadonlySet<string> = new Set([
  "ad-network-checker",
  "ad-network-requirements-checker",
  "ad-revenue-calculator",
  "annual-plan-discount-calculator",
  "arr-calculator",
  "backup-321-calculator",
  "break-even-mrr-calculator",
  "caa-checker",
  "cac-payback-calculator",
  "ceph-capacity-calculator",
  "chmod-calculator",
  "churn-rate-converter",
  "customer-acquisition-cost-calculator",
  "customer-churn-calculator",
  "customer-lifetime-value-calculator",
  "dns-change-checker",
  "dns-lookup",
  "dns-trace",
  "dnssec-checker",
  "docker-compose-checker",
  "dockerignore-tester",
  "domain-age",
  "domain-availability",
  "domain-expiry",
  "domain-lookup",
  "domain-owner",
  "domain-registrar",
  "domain-report",
  "drive-reliability",
  "free-trial-conversion-calculator",
  "ip-asn-lookup",
  "isbn-barcode-generator",
  "kdp-backend-keywords-builder",
  "kdp-book-description-formatter",
  "kdp-book-setup-calculator",
  "kdp-break-even-acos-calculator",
  "kdp-image-dpi-checker",
  "kdp-metadata-checker",
  "kdp-page-count-estimator",
  "kdp-payment-date-calculator",
  "kdp-pdf-preflight-checker",
  "kdp-royalty-calculator",
  "kindle-unlimited-kenp-earnings-calculator",
  "ltv-cac-calculator",
  "lxc-idmap-checker",
  "mrr-calculator",
  "mrr-goal-calculator",
  "mrr-waterfall-calculator",
  "multi-tld-availability",
  "nameserver-checker",
  "net-revenue-retention-calculator",
  "nfs-firewall-rules",
  "nginx-proxy-pass-calculator",
  "pixels-to-print-size-calculator",
  "punycode-converter",
  "raid-calculator",
  "raidz-expansion-planner",
  "rebuild-calculator",
  "restic-retention-simulator",
  "rsync-filter-tester",
  "saas-gross-margin-calculator",
  "saas-metrics-calculator",
  "self-hosted-app-resource-planner",
  "series-read-through-calculator",
  "shortcuts-cheatsheet-generator",
  "shr-calculator",
  "snapraid-mergerfs-planner",
  "soa-checker",
  "startup-runway-calculator",
  "storage-growth-planner",
  "storage-layout-advisor",
  "transfer-readiness",
  "unraid-calculator",
  "zfs-capacity-calculator",
  "zfs-padding-calculator",
]);

export type ToolCatalogMeta = {
  slug: ToolCatalogSlug;
  label: string;
  iconKey: string;
  h1: string;
  lead: string;
  metaTitle: string;
  metaDescription: string;
};

const CATALOG_COPY: Record<ToolCatalogSlug, ToolCatalogMeta> = {
  "dns-tools": {
    slug: "dns-tools",
    label: "DNS tools",
    iconKey: "globe",
    h1: "Free <mark>DNS tools</mark> for lookups, propagation, and security",
    lead: "Inspect live DNS records, trace full delegation paths, verify DNSSEC chains, and check CAA policies.",
    metaTitle: "Free DNS Tools: Lookup, Propagation, Trace, and DNSSEC | stack127",
    metaDescription:
      "Run live DNS record lookups, check global propagation, trace delegation hops, inspect nameservers, SOA, CAA, and DNSSEC.",
  },
  "domain-tools": {
    slug: "domain-tools",
    label: "Domain tools",
    iconKey: "bookmark",
    h1: "Free <mark>domain tools</mark> for availability, WHOIS, and transfers",
    lead: "Check domain availability across TLDs, inspect RDAP registration details, expiry dates, and transfer readiness.",
    metaTitle: "Free Domain Tools: Availability, RDAP Lookup, and Transfer Checks | stack127",
    metaDescription:
      "Check domain availability, compare TLDs, look up registrar and expiry dates, convert punycode, and verify transfer readiness.",
  },
  "developer-tools": {
    slug: "developer-tools",
    label: "Developer tools",
    iconKey: "code-2",
    h1: "Free <mark>developer tools</mark> for Docker, Linux, and configs",
    lead: "Validate Docker Compose files, test .dockerignore and rsync rules, calculate chmod permissions, and simulate backups.",
    metaTitle: "Free Developer & Linux Tools: Docker, Permissions, and Configs | stack127",
    metaDescription:
      "Validate Docker Compose YAML, test .dockerignore and rsync filters, build chmod octal permissions, and check NGINX proxy_pass paths.",
  },
  "hosting-cloud-tools": {
    slug: "hosting-cloud-tools",
    label: "Hosting tools",
    iconKey: "server",
    h1: "Free <mark>hosting tools</mark> for servers, networks, and homelabs",
    lead: "Size self-hosted app hardware, map LXC UID/GID permissions, generate NFS firewall rules, and look up IP ASN ownership.",
    metaTitle: "Free Hosting & Homelab Server Tools | stack127",
    metaDescription:
      "Plan self-hosted server RAM and disk, check IP and ASN records, map Proxmox LXC IDs, and generate NFS firewall rules.",
  },
  "storage-tools": {
    slug: "storage-tools",
    label: "Storage tools",
    iconKey: "hard-drive",
    h1: "Free <mark>storage calculators</mark> for RAID, ZFS, Ceph, and backups",
    lead: "Estimate usable array capacity, ZFS padding, RAIDZ expansion, rebuild risk, and 3-2-1 backup storage before buying drives.",
    metaTitle: "Free Storage Calculators: RAID, ZFS, Unraid, Ceph, and Backups | stack127",
    metaDescription:
      "Plan RAID, Synology SHR, Unraid, SnapRAID, ZFS, and Ceph capacity, compare drive failure stats, and size 3-2-1 backups.",
  },
  "saas-tools": {
    slug: "saas-tools",
    label: "SaaS tools",
    iconKey: "chart-column",
    h1: "Free <mark>SaaS calculators</mark> for MRR, churn, and unit economics",
    lead: "Model recurring revenue, net retention, CAC payback, LTV:CAC ratios, gross margin, and cash runway from your own numbers.",
    metaTitle: "Free SaaS Calculators: MRR, ARR, Churn, NRR, CAC, and Runway | stack127",
    metaDescription:
      "Calculate SaaS MRR, ARR, churn, net revenue retention, CAC payback, LTV:CAC, gross margin, and startup runway.",
  },
  "kdp-tools": {
    slug: "kdp-tools",
    label: "KDP tools",
    iconKey: "book-open",
    h1: "Free <mark>KDP tools</mark> for print setup, royalties, and listings",
    lead: "Size paperback and hardcover covers, preflight print PDFs, estimate Amazon KDP royalties, and format book metadata.",
    metaTitle: "Free Amazon KDP Tools: Cover Setup, Royalties, PDF Preflight & Barcodes | stack127",
    metaDescription:
      "Calculate Amazon KDP royalties, cover dimensions, page counts, and break-even ACoS, preflight print PDFs, and build ISBN barcodes.",
  },
  "publisher-tools": {
    slug: "publisher-tools",
    label: "Publisher tools",
    iconKey: "network",
    h1: "Free <mark>publisher tools</mark> for ad networks and site revenue",
    lead: "Inspect any site's ad networks via ads.txt, check eligibility against network requirements, and estimate monthly RPM income.",
    metaTitle: "Free Publisher Tools: Ad Network Checker, Requirements & RPM Calculator | stack127",
    metaDescription:
      "Detect ad networks on any site, check traffic requirements across 45+ networks, and estimate monthly display ad revenue.",
  },
  "productivity-tools": {
    slug: "productivity-tools",
    label: "Productivity tools",
    iconKey: "keyboard",
    h1: "Free <mark>productivity tools</mark> for custom shortcut cheat sheets",
    lead: "Build and print a clean keyboard shortcut cheat sheet tailored to the apps and actions you use every day.",
    metaTitle: "Free Productivity Tools: Custom Keyboard Shortcut Cheat Sheets | stack127",
    metaDescription:
      "Build a printable custom keyboard shortcut cheat sheet for your favorite macOS, Windows, and Linux apps.",
  },
};

export function isToolCatalogSlug(slug: string): slug is ToolCatalogSlug {
  return Object.hasOwn(CATALOG_COPY, slug);
}

export function getToolCatalogMeta(slug: string): ToolCatalogMeta | null {
  return isToolCatalogSlug(slug) ? CATALOG_COPY[slug] : null;
}

export function toolCatalogPageCopy(slug: ToolCatalogSlug): PageCopy {
  const meta = CATALOG_COPY[slug];
  return {
    title: meta.metaTitle,
    h1: meta.h1,
    description: meta.metaDescription,
    type: "CollectionPage",
  };
}

export function filterCatalogTools<T extends { name: string; description: string; slug: string }>(
  tools: readonly T[],
  rawQuery: string,
): T[] {
  const tokens = rawQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [...tools];
  return tools.filter((tool) => {
    const haystack =
      `${tool.name} ${tool.description} ${tool.slug.replaceAll("-", " ")}`.toLowerCase();
    return tokens.every((token) => haystack.includes(token));
  });
}
