// The site's navigation: one list read by the desktop sidebar, the phone tab
// bar, the phone "More" sheet and the sitemap. Change sections here only.
//
// Only sections whose pages exist here are listed. Add a section when its
// pages move over from stack127, at the same address it has there.

import {
  Bookmark,
  BookOpen,
  ChartColumn,
  Code2,
  CreditCard,
  FlaskConical,
  Globe,
  GraduationCap,
  HardDrive,
  House,
  Info,
  Megaphone,
  Network,
  Server,
  type SketchIcon,
} from "@/components/icons";

export type NavItem = {
  href: string;
  label: string;
  icon: SketchIcon;
  /** Shown in the phone tab bar. The rest go in the "More" sheet. */
  tab?: boolean;
  /**
   * Other pages that belong to this section but live outside its address,
   * e.g. a tool at /<tool-slug> that belongs to a tools section. The sitemap lists
   * these too, so add one only once its page exists.
   */
  also?: string[];
};

/** Main sections, at the top of the sidebar. */
export const mainNav: NavItem[] = [
  { href: "/", label: "Home", icon: House, tab: true },
  {
    href: "/ad-networks",
    label: "Ad networks",
    icon: Network,
    tab: true,
    also: [
      "/publisher-tools",
      "/ad-network-checker",
      "/ad-network-requirements-checker",
      "/ad-revenue-calculator",
    ],
  },
  {
    href: "/dns-tools",
    label: "DNS tools",
    icon: Globe,
    tab: true,
    also: [
      "/dns-lookup",
      "/dns-trace",
      "/dns-change-checker",
      "/dnssec-checker",
      "/nameserver-checker",
      "/soa-checker",
      "/caa-checker",
    ],
  },
  {
    href: "/domain-tools",
    label: "Domain tools",
    icon: Bookmark,
    also: [
      "/domain-lookup",
      "/domain-availability",
      "/multi-tld-availability",
      "/domain-registrar",
      "/domain-age",
      "/domain-expiry",
      "/domain-owner",
      "/domain-report",
      "/transfer-readiness",
      "/punycode-converter",
    ],
  },
  {
    href: "/developer-tools",
    label: "Dev tools",
    icon: Code2,
    also: [
      "/productivity-tools",
      "/chmod-calculator",
      "/docker-compose-checker",
      "/dockerignore-tester",
      "/nginx-proxy-pass-calculator",
      "/restic-retention-simulator",
      "/rsync-filter-tester",
      "/shortcuts-cheatsheet-generator",
    ],
  },
  {
    href: "/hosting-cloud-tools",
    label: "Hosting",
    icon: Server,
    also: [
      "/ip-asn-lookup",
      "/lxc-idmap-checker",
      "/nfs-firewall-rules",
      "/self-hosted-app-resource-planner",
    ],
  },
  {
    href: "/storage-tools",
    label: "Storage",
    icon: HardDrive,
    also: [
      "/raid-calculator",
      "/zfs-capacity-calculator",
      "/zfs-padding-calculator",
      "/raidz-expansion-planner",
      "/shr-calculator",
      "/unraid-calculator",
      "/snapraid-mergerfs-planner",
      "/ceph-capacity-calculator",
      "/backup-321-calculator",
      "/rebuild-calculator",
      "/drive-reliability",
      "/storage-growth-planner",
      "/storage-layout-advisor",
    ],
  },
  {
    href: "/saas-tools",
    label: "SaaS tools",
    icon: ChartColumn,
    also: [
      "/mrr-calculator",
      "/arr-calculator",
      "/mrr-waterfall-calculator",
      "/mrr-goal-calculator",
      "/break-even-mrr-calculator",
      "/annual-plan-discount-calculator",
      "/customer-churn-calculator",
      "/churn-rate-converter",
      "/net-revenue-retention-calculator",
      "/free-trial-conversion-calculator",
      "/saas-gross-margin-calculator",
      "/customer-acquisition-cost-calculator",
      "/customer-lifetime-value-calculator",
      "/ltv-cac-calculator",
      "/cac-payback-calculator",
      "/saas-metrics-calculator",
      "/startup-runway-calculator",
    ],
  },
  {
    href: "/kdp-tools",
    label: "KDP tools",
    icon: BookOpen,
    also: [
      "/kdp-royalty-calculator",
      "/kdp-break-even-acos-calculator",
      "/kindle-unlimited-kenp-earnings-calculator",
      "/series-read-through-calculator",
      "/kdp-payment-date-calculator",
      "/kdp-book-setup-calculator",
      "/kdp-page-count-estimator",
      "/kdp-pdf-preflight-checker",
      "/kdp-image-dpi-checker",
      "/pixels-to-print-size-calculator",
      "/isbn-barcode-generator",
      "/kdp-metadata-checker",
      "/kdp-backend-keywords-builder",
      "/kdp-book-description-formatter",
    ],
  },
  {
    href: "/self-hosting-for-beginners",
    label: "Self-hosting",
    icon: GraduationCap,
    also: ["/self-host-apps", "/apps", "/software-licenses-for-self-hosting"],
  },
  {
    href: "/launch-directories",
    label: "Launch directories",
    icon: Megaphone,
  },
  {
    href: "/platform-fees",
    label: "Platform fees",
    icon: CreditCard,
  },
  { href: "/labs", label: "Labs", icon: FlaskConical },
];

/** Secondary links, at the bottom of the sidebar. */
export const footerNav: NavItem[] = [{ href: "/about", label: "About", icon: Info }];

/** Pages about the site itself. Linked in the page footer, not the sidebar. */
export const sitePages = [
  { href: "/about", label: "About" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export const allNav = [...mainNav, ...footerNav];

function within(href: string, pathname: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** True when `pathname` is in this item's section: its page, a child page, or one of `also`. */
export function isActive(item: Pick<NavItem, "href" | "also">, pathname: string) {
  return [item.href, ...(item.also ?? [])].some((href) => within(href, pathname));
}
