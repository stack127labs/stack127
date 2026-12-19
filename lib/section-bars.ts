// Section bars: a thin row of links under the top of the page that ties a few
// related pages together (a directory, its stats, its tool). The page's URL
// decides the bar, so pages never opt in themselves and never move folders.
//
// Rules, checked by `npm run bars:check` and again by the build:
// - A page shows at most one bar. Two bars that can match the same page fail
//   the check and the build.
// - A link matches its own `href` exactly.
// - `also` adds more pages to that link. A "*" part stands for any one part,
//   like a [slug] folder: "/x/*" is /x/a but not /x or /x/a/b. A last "**"
//   stands for one or more parts: "/x/**" is every page below /x.
// - Inside one bar, an exact page beats a pattern with "*", the way Next.js lets
//   /ad-networks/niches win over /ad-networks/[slug]. That is the only
//   tie-break; every other overlap is an error.
//
// This file is read by Node directly (scripts/section-bars), so keep it plain:
// no imports, and only type syntax Node can strip.

export type SectionBarLink = {
  label: string;
  href: string;
  /** More pages that show this bar with this link marked current. */
  also?: string[];
};

export type SectionBar = {
  /** The section's name, shown first in the bar, like "Ad networks". */
  label: string;
  /** Where the name links to, usually the section's main page. */
  href: string;
  links: SectionBarLink[];
};

export const sectionBars: Record<string, SectionBar> = {
  // Pages about the site itself (app/(site-pages)).
  site: {
    label: "stack127",
    href: "/about",
    links: [
      { label: "About", href: "/about" },
      { label: "Products", href: "/products" },
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
  },
  // The ad networks directory, its niche pages, the stats page and its tools.
  adNetworks: {
    label: "Ad networks",
    href: "/ad-networks",
    links: [
      { label: "Directory", href: "/ad-networks", also: ["/ad-networks/*"] },
      { label: "Niches", href: "/ad-networks/niches", also: ["/ad-networks/niches/*"] },
      { label: "Stats", href: "/ad-networks/stats" },
      { label: "Checker", href: "/ad-network-checker" },
      { label: "Requirements", href: "/ad-network-requirements-checker" },
      { label: "Revenue", href: "/ad-revenue-calculator" },
    ],
  },
  // The seven live DNS lookup and diagnostics tools.
  dns: {
    label: "DNS tools",
    href: "/dns-tools",
    links: [
      { label: "All tools", href: "/dns-tools" },
      { label: "Lookup", href: "/dns-lookup" },
      { label: "Trace", href: "/dns-trace" },
      { label: "Propagation", href: "/dns-change-checker" },
      { label: "DNSSEC", href: "/dnssec-checker" },
      { label: "Nameservers", href: "/nameserver-checker" },
      { label: "SOA", href: "/soa-checker" },
      { label: "CAA", href: "/caa-checker" },
    ],
  },
  // The ten live RDAP, WHOIS, availability, transfer, and IDN domain tools.
  domain: {
    label: "Domain tools",
    href: "/domain-tools",
    links: [
      { label: "All tools", href: "/domain-tools" },
      { label: "Lookup", href: "/domain-lookup" },
      { label: "Availability", href: "/domain-availability" },
      { label: "Multi-TLD", href: "/multi-tld-availability" },
      { label: "Registrar", href: "/domain-registrar" },
      { label: "Age", href: "/domain-age" },
      { label: "Expiry", href: "/domain-expiry" },
      { label: "Registrant", href: "/domain-owner" },
      { label: "Report", href: "/domain-report" },
      { label: "Transfer", href: "/transfer-readiness" },
      { label: "Punycode", href: "/punycode-converter" },
    ],
  },
  // Developer, Docker, NGINX, backup, and keyboard shortcut tools.
  devTools: {
    label: "Dev tools",
    href: "/developer-tools",
    links: [
      { label: "All tools", href: "/developer-tools" },
      { label: "Chmod", href: "/chmod-calculator" },
      { label: "Compose", href: "/docker-compose-checker" },
      { label: ".dockerignore", href: "/dockerignore-tester" },
      { label: "NGINX", href: "/nginx-proxy-pass-calculator" },
      { label: "Restic", href: "/restic-retention-simulator" },
      { label: "Rsync", href: "/rsync-filter-tester" },
      { label: "Shortcuts", href: "/shortcuts-cheatsheet-generator" },
    ],
  },
  // Hosting, self-hosting, and network infrastructure tools.
  hosting: {
    label: "Hosting",
    href: "/hosting-cloud-tools",
    links: [
      { label: "All tools", href: "/hosting-cloud-tools" },
      { label: "IP & ASN", href: "/ip-asn-lookup" },
      { label: "LXC IDMap", href: "/lxc-idmap-checker" },
      { label: "NFS firewall", href: "/nfs-firewall-rules" },
      { label: "App planner", href: "/self-hosted-app-resource-planner" },
    ],
  },
  // RAID, ZFS, NAS, Ceph, backup, rebuild, and drive reliability storage tools.
  storage: {
    label: "Storage",
    href: "/storage-tools",
    links: [
      { label: "All tools", href: "/storage-tools" },
      { label: "RAID", href: "/raid-calculator" },
      { label: "ZFS", href: "/zfs-capacity-calculator" },
      { label: "ZFS padding", href: "/zfs-padding-calculator" },
      { label: "RAIDZ expand", href: "/raidz-expansion-planner" },
      { label: "SHR", href: "/shr-calculator" },
      { label: "Unraid", href: "/unraid-calculator" },
      { label: "SnapRAID", href: "/snapraid-mergerfs-planner" },
      { label: "Ceph", href: "/ceph-capacity-calculator" },
      { label: "3-2-1 backup", href: "/backup-321-calculator" },
      { label: "Rebuild", href: "/rebuild-calculator" },
      { label: "Drive stats", href: "/drive-reliability" },
      { label: "Growth & TCO", href: "/storage-growth-planner" },
      { label: "Layout advisor", href: "/storage-layout-advisor" },
    ],
  },
  // SaaS MRR, ARR, churn, retention, trial, margin, unit economics, metrics hub, and runway tools.
  saas: {
    label: "SaaS tools",
    href: "/saas-tools",
    links: [
      { label: "All tools", href: "/saas-tools" },
      { label: "MRR", href: "/mrr-calculator" },
      { label: "ARR", href: "/arr-calculator" },
      { label: "Waterfall", href: "/mrr-waterfall-calculator" },
      { label: "MRR goal", href: "/mrr-goal-calculator" },
      { label: "Break-even", href: "/break-even-mrr-calculator" },
      { label: "Annual plan", href: "/annual-plan-discount-calculator" },
      { label: "Churn", href: "/customer-churn-calculator" },
      { label: "Churn rate", href: "/churn-rate-converter" },
      { label: "NRR", href: "/net-revenue-retention-calculator" },
      { label: "Trial conv.", href: "/free-trial-conversion-calculator" },
      { label: "Gross margin", href: "/saas-gross-margin-calculator" },
      { label: "CAC", href: "/customer-acquisition-cost-calculator" },
      { label: "LTV", href: "/customer-lifetime-value-calculator" },
      { label: "LTV:CAC", href: "/ltv-cac-calculator" },
      { label: "CAC payback", href: "/cac-payback-calculator" },
      { label: "Metrics hub", href: "/saas-metrics-calculator" },
      { label: "Runway", href: "/startup-runway-calculator" },
    ],
  },
  // Amazon KDP royalties, ads, print setup, PDF preflight, DPI, barcodes, and listing tools.
  kdp: {
    label: "KDP tools",
    href: "/kdp-tools",
    links: [
      { label: "All tools", href: "/kdp-tools" },
      { label: "Royalty", href: "/kdp-royalty-calculator" },
      { label: "Break-even ACoS", href: "/kdp-break-even-acos-calculator" },
      { label: "KENP", href: "/kindle-unlimited-kenp-earnings-calculator" },
      { label: "Read-through", href: "/series-read-through-calculator" },
      { label: "Pay dates", href: "/kdp-payment-date-calculator" },
      { label: "Book setup", href: "/kdp-book-setup-calculator" },
      { label: "Page count", href: "/kdp-page-count-estimator" },
      { label: "PDF preflight", href: "/kdp-pdf-preflight-checker" },
      { label: "Image DPI", href: "/kdp-image-dpi-checker" },
      { label: "Px to print", href: "/pixels-to-print-size-calculator" },
      { label: "ISBN barcode", href: "/isbn-barcode-generator" },
      { label: "Metadata", href: "/kdp-metadata-checker" },
      { label: "Keywords", href: "/kdp-backend-keywords-builder" },
      { label: "Description", href: "/kdp-book-description-formatter" },
    ],
  },
};

/* ---- matching ---- */

const parts = (path: string) => path.split("/").filter(Boolean);
const isWild = (pattern: string) => pattern.includes("*");

/** True when one pattern ("/x", "/x/*", "/x/**") matches `pathname`. */
export function patternMatches(pattern: string, pathname: string) {
  const ps = parts(pattern);
  const xs = parts(pathname);
  for (let i = 0; i < ps.length; i++) {
    if (ps[i] === "**") return xs.length > i;
    if (i >= xs.length) return false;
    if (ps[i] !== "*" && ps[i] !== xs[i]) return false;
  }
  return xs.length === ps.length;
}

function linkPatterns(link: SectionBarLink) {
  return [link.href, ...(link.also ?? [])];
}

export type BarMatch = { id: string; bar: SectionBar; current: SectionBarLink };

/**
 * Every bar link that claims `pathname`, after the one allowed tie-break
 * (inside one bar, an exact page beats a pattern with "*"). More than one left
 * is a mistake.
 */
export function barMatches(pathname: string, bars = sectionBars): BarMatch[] {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  const found: (BarMatch & { exact: boolean })[] = [];
  for (const [id, bar] of Object.entries(bars)) {
    for (const link of bar.links) {
      const hits = linkPatterns(link).filter((p) => patternMatches(p, path));
      if (hits.length) {
        found.push({ id, bar, current: link, exact: hits.some((p) => !isWild(p)) });
      }
    }
  }
  const exact = found.filter((m) => m.exact);
  const sameBar = found.every((m) => m.id === found[0]?.id);
  const result = sameBar && exact.length === 1 ? exact : found;
  return result.map(({ exact: _, ...m }) => m);
}

/**
 * The one bar for `pathname`, or null. Throws when two links claim the page,
 * so a page with two bars fails the build instead of shipping.
 */
export function barFor(pathname: string, bars = sectionBars): BarMatch | null {
  const found = barMatches(pathname, bars);
  if (found.length > 1) {
    const names = found.map((m) => `${m.id} → ${m.current.label}`).join(", ");
    throw new Error(`Section bars: "${pathname}" matches more than one link (${names}).`);
  }
  return found[0] ?? null;
}

/** True when some URL could match both patterns. */
export function patternsOverlap(a: string, b: string) {
  const overlap = (x: string[], y: string[]): boolean => {
    if (x[0] === "**") return y.length > 0;
    if (y[0] === "**") return x.length > 0;
    if (!x.length || !y.length) return x.length === y.length;
    if (x[0] !== "*" && y[0] !== "*" && x[0] !== y[0]) return false;
    return overlap(x.slice(1), y.slice(1));
  };
  return overlap(parts(a), parts(b));
}

/**
 * Every problem with the bars, as readable sentences. `routes` are the site's
 * pages ("/ad-networks/[slug]" style); dynamic parts match anything.
 */
export function findBarProblems(bars: Record<string, SectionBar>, routes: string[] = []) {
  const problems: string[] = [];
  const all: { bar: string; where: string; pattern: string }[] = [];

  for (const [id, bar] of Object.entries(bars)) {
    if (!bar.links.length) problems.push(`Bar "${id}" has no links.`);
    for (const link of bar.links) {
      for (const pattern of linkPatterns(link)) {
        if (!pattern.startsWith("/")) {
          problems.push(`Bar "${id}" → ${link.label}: "${pattern}" must start with "/".`);
        }
        const ps = parts(pattern);
        if (ps.some((p) => p.includes("*") && p !== "*" && p !== "**")) {
          problems.push(
            `Bar "${id}" → ${link.label}: in "${pattern}", "*" and "**" must be whole parts.`,
          );
        }
        if (ps.slice(0, -1).includes("**")) {
          problems.push(`Bar "${id}" → ${link.label}: in "${pattern}", "**" can only be last.`);
        }
        all.push({ bar: id, where: `${id} → ${link.label}`, pattern });
      }
    }
  }

  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      // The allowed tie-break: same bar, one exact page inside the other's pattern.
      const oneExact = isWild(a.pattern) !== isWild(b.pattern);
      if (a.bar === b.bar && oneExact) continue;
      if (patternsOverlap(a.pattern, b.pattern)) {
        problems.push(
          `"${a.pattern}" (${a.where}) and "${b.pattern}" (${b.where}) can match the same page.`,
        );
      }
    }
  }

  for (const route of routes) {
    // A dynamic part stands for any value; a name no real page uses is enough.
    const sample = route.replace(/\[\[?\.{0,3}[^\]]+\]\]?/g, "__any__");
    const found = barMatches(sample, bars);
    if (found.length > 1) {
      const names = found.map((m) => `${m.id} → ${m.current.label}`).join(", ");
      problems.push(`Page "${route}" matches more than one link (${names}).`);
    }
  }

  return problems;
}
