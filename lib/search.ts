// What site search can find: the sections in the navigation and the moved stack127 pages. Pages
// built from data (one per ad network) are read on the server when the site is built and passed
// to the search dialog as props, so search never fetches anything (see app/layout.tsx).

import { allNav } from "./navigation";

export type SearchEntry = {
  title: string;
  href: string;
  /** The section it belongs to, shown on the right ("Tool", "Directory"). */
  kind: string;
  /** Extra words that should find it. */
  keywords?: string;
};

/** The entries that need no data. */
export const searchIndex: SearchEntry[] = [
  ...allNav
    .filter(
      (item) =>
        item.href !== "/ad-networks" &&
        item.href !== "/dns-lookup" &&
        item.href !== "/domain-lookup" &&
        item.href !== "/chmod-calculator" &&
        item.href !== "/ip-asn-lookup" &&
        item.href !== "/raid-calculator" &&
        item.href !== "/mrr-calculator" &&
        item.href !== "/kdp-royalty-calculator" &&
        item.href !== "/self-hosting-for-beginners" &&
        item.href !== "/launch-directories" &&
        item.href !== "/platform-fees" &&
        item.href !== "/products",
    )
    .map((item) => ({ title: item.label, href: item.href, kind: "Section" })),
  {
    title: "Products",
    href: "/products",
    kind: "Section",
    keywords:
      "products labs pragnatics basebuddy dns tools datasets awesome-self-hosted-apps open source analytics cms",
  },
  {
    title: "Ad networks",
    href: "/ad-networks",
    kind: "Directory",
    keywords: "adsense mediavine raptive ezoic ads.txt publishers",
  },
  {
    title: "DNS lookup",
    href: "/dns-lookup",
    kind: "Tool",
    keywords: "dns dig records a aaaa mx txt ns cname soa caa ptr spf cloudflare google quad9",
  },
  {
    title: "DNS Trace Explorer",
    href: "/dns-trace",
    kind: "Tool",
    keywords: "dns trace dig +trace root tld delegation hops glue",
  },
  {
    title: "DNS Change Checker",
    href: "/dns-change-checker",
    kind: "Tool",
    keywords: "dns propagation change ttl cache resolvers cloudflare google opendns",
  },
  {
    title: "DNSSEC Chain Checker",
    href: "/dnssec-checker",
    kind: "Tool",
    keywords: "dnssec ds dnskey rrsig signature validation trust chain bogus",
  },
  {
    title: "Nameserver Delegation Checker",
    href: "/nameserver-checker",
    kind: "Tool",
    keywords: "nameserver ns delegation parent child glue lame udp tcp ipv6",
  },
  {
    title: "SOA Consistency Checker",
    href: "/soa-checker",
    kind: "Tool",
    keywords: "soa serial start of authority refresh retry expire negative ttl sync",
  },
  {
    title: "CAA Policy Checker",
    href: "/caa-checker",
    kind: "Tool",
    keywords: "caa ssl tls certificate authority letsencrypt digicert issuewild iodef generator",
  },
  {
    title: "Domain Registration Lookup",
    href: "/domain-lookup",
    kind: "Tool",
    keywords: "whois rdap domain registration epp status codes nameservers registrar",
  },
  {
    title: "Domain Availability Checker",
    href: "/domain-availability",
    kind: "Tool",
    keywords: "domain available taken check rdap whois sibling tlds com dev io app",
  },
  {
    title: "Multi-TLD Availability",
    href: "/multi-tld-availability",
    kind: "Tool",
    keywords: "bulk tld availability brand domain checker extensions com dev io ai app",
  },
  {
    title: "Registrar Lookup",
    href: "/domain-registrar",
    kind: "Tool",
    keywords: "registrar iana id abuse contact email phone whois rdap cloudflare godaddy",
  },
  {
    title: "Domain Age Checker",
    href: "/domain-age",
    kind: "Tool",
    keywords: "domain age creation date registered history compare rdap whois",
  },
  {
    title: "Domain Expiry Checker",
    href: "/domain-expiry",
    kind: "Tool",
    keywords: "domain expiry expiration renewal grace period redemption pending delete ics",
  },
  {
    title: "Domain Registrant Lookup",
    href: "/domain-owner",
    kind: "Tool",
    keywords: "domain owner registrant privacy proxy gdpr redacted rfc 9537 contact",
  },
  {
    title: "Domain Registration Report",
    href: "/domain-report",
    kind: "Tool",
    keywords: "domain audit report dossier registration delegation dnssec markdown export",
  },
  {
    title: "Domain Transfer Readiness",
    href: "/transfer-readiness",
    kind: "Tool",
    keywords: "domain transfer lock icann 60 day auth code epp clientTransferProhibited dnssec",
  },
  {
    title: "Punycode & IDN Converter",
    href: "/punycode-converter",
    kind: "Tool",
    keywords: "punycode idn xn-- unicode ascii uts-46 homograph spoof mixed script",
  },
  {
    title: "Chmod Calculator",
    href: "/chmod-calculator",
    kind: "Tool",
    keywords: "chmod permissions octal symbolic 755 644 600 setuid setgid sticky linux",
  },
  {
    title: "Docker Compose Checker",
    href: "/docker-compose-checker",
    kind: "Tool",
    keywords: "docker compose yaml validator lint ports volumes networks env interpolation",
  },
  {
    title: ".dockerignore Tester",
    href: "/dockerignore-tester",
    kind: "Tool",
    keywords: "dockerignore docker build context glob negation patternmatcher env secrets",
  },
  {
    title: "NGINX proxy_pass Calculator",
    href: "/nginx-proxy-pass-calculator",
    kind: "Tool",
    keywords: "nginx proxy_pass trailing slash location uri rewrite upstream reverse proxy",
  },
  {
    title: "IP & ASN Lookup",
    href: "/ip-asn-lookup",
    kind: "Tool",
    keywords: "ip asn lookup rdap bgp prefix arin ripe apnic cymru abuse contact ipv4 ipv6",
  },
  {
    title: "LXC IDMap Checker",
    href: "/lxc-idmap-checker",
    kind: "Tool",
    keywords: "proxmox lxc idmap subuid subgid unprivileged uid gid bind mount passthrough",
  },
  {
    title: "NFS Firewall Rules",
    href: "/nfs-firewall-rules",
    kind: "Tool",
    keywords: "nfs nfsv4 nfsv3 firewall ufw nftables firewalld port 2049 mountd statd lockd",
  },
  {
    title: "Restic Retention Simulator",
    href: "/restic-retention-simulator",
    kind: "Tool",
    keywords: "restic forget prune backup retention keep-daily keep-weekly keep-monthly gfs",
  },
  {
    title: "Rsync Filter Tester",
    href: "/rsync-filter-tester",
    kind: "Tool",
    keywords: "rsync include exclude filter rules glob dry-run unvisited directory sync",
  },
  {
    title: "Self-Hosted App Resource Planner",
    href: "/self-hosted-app-resource-planner",
    kind: "Tool",
    keywords: "homelab self-hosted ram memory storage planner docker immich jellyfin nextcloud",
  },
  {
    title: "Keyboard Shortcuts Cheatsheet",
    href: "/shortcuts-cheatsheet-generator",
    kind: "Tool",
    keywords: "keyboard shortcuts cheatsheet printable pdf markdown html vscode figma vim excel",
  },
  {
    title: "RAID Calculator",
    href: "/raid-calculator",
    kind: "Tool",
    keywords: "raid 0 1 5 6 10 50 60 jbod linear capacity parity usable write penalty iops",
  },
  {
    title: "ZFS Capacity Calculator",
    href: "/zfs-capacity-calculator",
    kind: "Tool",
    keywords: "openzfs truenas zfs vdev raidz1 raidz2 raidz3 mirror ashift slop 80% safe fill",
  },
  {
    title: "ZFS Padding Calculator",
    href: "/zfs-padding-calculator",
    kind: "Tool",
    keywords:
      "zfs raidz padding allocation ashift recordsize volblocksize zvol proxmox sector overhead",
  },
  {
    title: "RAIDZ Expansion Planner",
    href: "/raidz-expansion-planner",
    kind: "Tool",
    keywords: "openzfs 2.3 raidz expansion single disk add drive rewrite ratio geometry gap",
  },
  {
    title: "Synology SHR Calculator",
    href: "/shr-calculator",
    kind: "Tool",
    keywords: "synology shr shr-1 shr-2 mixed drives nas capacity slices stranded dsm reserve",
  },
  {
    title: "Unraid Array Calculator",
    href: "/unraid-calculator",
    kind: "Tool",
    keywords: "unraid single dual parity swap mixed drives ceiling usable array",
  },
  {
    title: "SnapRAID & mergerfs Planner",
    href: "/snapraid-mergerfs-planner",
    kind: "Tool",
    keywords: "snapraid mergerfs fstab snapraid.conf epmfs mfs parity content files homelab",
  },
  {
    title: "Ceph Capacity Planner",
    href: "/ceph-capacity-calculator",
    kind: "Tool",
    keywords: "ceph cluster osd crush failure domain host rack replicated erasure k+m nearfull",
  },
  {
    title: "Backup 3-2-1 Calculator",
    href: "/backup-321-calculator",
    kind: "Tool",
    keywords: "backup 3-2-1 retention incremental full rpo rto restore time offsite cloud nas",
  },
  {
    title: "RAID Rebuild Calculator",
    href: "/rebuild-calculator",
    kind: "Tool",
    keywords: "raid rebuild time resilver ure unrecoverable read error poisson degraded exposure",
  },
  {
    title: "Drive Reliability Explorer",
    href: "/drive-reliability",
    kind: "Tool",
    keywords:
      "backblaze hard drive reliability afr failure rate confidence interval seagate wdc toshiba",
  },
  {
    title: "Storage Growth & TCO Planner",
    href: "/storage-growth-planner",
    kind: "Tool",
    keywords: "storage growth runway nas 5-year tco cost per tb electricity power cloud break-even",
  },
  {
    title: "Storage Layout Advisor",
    href: "/storage-layout-advisor",
    kind: "Tool",
    keywords:
      "storage layout advisor compare zfs raid shr unraid mirror vdev workload recommendation",
  },
  {
    title: "MRR Calculator",
    href: "/mrr-calculator",
    kind: "Tool",
    keywords: "mrr monthly recurring revenue saas plans tiers annual quarterly billing arpu",
  },
  {
    title: "ARR Calculator",
    href: "/arr-calculator",
    kind: "Tool",
    keywords: "arr annual recurring revenue acv multi-year contracts valuation multiple growth",
  },
  {
    title: "MRR Waterfall Calculator",
    href: "/mrr-waterfall-calculator",
    kind: "Tool",
    keywords:
      "mrr waterfall bridge net new mrr expansion contraction reactivation churn quick ratio",
  },
  {
    title: "MRR Goal Calculator",
    href: "/mrr-goal-calculator",
    kind: "Tool",
    keywords: "mrr goal target eta pace churn ceiling steady state monthly growth forecast",
  },
  {
    title: "Break-Even MRR Calculator",
    href: "/break-even-mrr-calculator",
    kind: "Tool",
    keywords: "break-even mrr fixed costs founder salary ramen profitability gross margin runway",
  },
  {
    title: "Annual Plan Discount Calculator",
    href: "/annual-plan-discount-calculator",
    kind: "Tool",
    keywords: "annual plan discount months free stripe paddle lemon squeezy fees cash flow churn",
  },
  {
    title: "Customer & Revenue Churn Calculator",
    href: "/customer-churn-calculator",
    kind: "Tool",
    keywords:
      "customer churn logo churn revenue churn gross mrr churn net mrr churn negative churn cohort",
  },
  {
    title: "Churn Rate Converter",
    href: "/churn-rate-converter",
    kind: "Tool",
    keywords: "churn rate converter monthly quarterly annual compound survival cohort half life",
  },
  {
    title: "Net Revenue Retention Calculator",
    href: "/net-revenue-retention-calculator",
    kind: "Tool",
    keywords: "nrr grr net dollar retention gross revenue retention expansion contraction churn",
  },
  {
    title: "Free Trial Conversion Calculator",
    href: "/free-trial-conversion-calculator",
    kind: "Tool",
    keywords:
      "free trial conversion opt-in credit card freemium cohort maturity confidence interval",
  },
  {
    title: "SaaS Gross Margin Calculator",
    href: "/saas-gross-margin-calculator",
    kind: "Tool",
    keywords: "saas gross margin ai saas cogs hosting llm api support payment processing fees",
  },
  {
    title: "Customer Acquisition Cost Calculator",
    href: "/customer-acquisition-cost-calculator",
    kind: "Tool",
    keywords: "cac customer acquisition cost blended paid cpa sales marketing spend organic",
  },
  {
    title: "Customer Lifetime Value Calculator",
    href: "/customer-lifetime-value-calculator",
    kind: "Tool",
    keywords: "ltv clv customer lifetime value gross profit arpu churn discount realized cash",
  },
  {
    title: "LTV:CAC Calculator",
    href: "/ltv-cac-calculator",
    kind: "Tool",
    keywords: "ltv cac ratio unit economics sensitivity matrix payback benchmark 3x",
  },
  {
    title: "CAC Payback Calculator",
    href: "/cac-payback-calculator",
    kind: "Tool",
    keywords: "cac payback period months gross margin retention adjusted cash recovery",
  },
  {
    title: "SaaS Metrics Calculator",
    href: "/saas-metrics-calculator",
    kind: "Tool",
    keywords:
      "saas metrics dashboard arpu arpa seats accounts mrr arr nrr ltv cac payback board summary",
  },
  {
    title: "Startup Runway & Burn Multiple Calculator",
    href: "/startup-runway-calculator",
    kind: "Tool",
    keywords:
      "startup runway burn rate burn multiple default alive cash out trough net burn hires fundraising",
  },
  {
    title: "KDP Royalty, Min Price & Profit Calculator",
    href: "/kdp-royalty-calculator",
    kind: "Tool",
    keywords:
      "kdp royalty paperback hardcover ebook printing cost minimum list price profit amazon amazon.com",
  },
  {
    title: "KDP Break-Even ACoS Calculator",
    href: "/kdp-break-even-acos-calculator",
    kind: "Tool",
    keywords: "kdp acos amazon ads cpc bid ceiling break-even roas conversion rate book marketing",
  },
  {
    title: "Kindle Unlimited KENP Earnings Calculator",
    href: "/kindle-unlimited-kenp-earnings-calculator",
    kind: "Tool",
    keywords: "kindle unlimited kenp kenpc pages read payout rate ku borrow royalty estimate",
  },
  {
    title: "KDP Series Read-Through Calculator",
    href: "/series-read-through-calculator",
    kind: "Tool",
    keywords: "kdp series read-through reader ltv funnel book 1 ad budget cpc countdown deal",
  },
  {
    title: "KDP Payment Date Calculator",
    href: "/kdp-payment-date-calculator",
    kind: "Tool",
    keywords: "kdp payment date payday schedule eft wire check 60 days royalties ics calendar",
  },
  {
    title: "KDP Book Setup Calculator",
    href: "/kdp-book-setup-calculator",
    kind: "Tool",
    keywords:
      "kdp book setup cover size spine width gutter margins bleed template paperback hardcover",
  },
  {
    title: "KDP Page Count Estimator",
    href: "/kdp-page-count-estimator",
    kind: "Tool",
    keywords: "kdp page count estimator word count trim size font spacing spine width print cost",
  },
  {
    title: "KDP PDF Preflight Checker",
    href: "/kdp-pdf-preflight-checker",
    kind: "Tool",
    keywords:
      "kdp pdf preflight checker manuscript cover trim bleed fonts embedded dpi local browser",
  },
  {
    title: "KDP Image DPI Checker",
    href: "/kdp-image-dpi-checker",
    kind: "Tool",
    keywords:
      "kdp image dpi checker 300 dpi resolution png jpeg cover interior illustrations bleed",
  },
  {
    title: "Pixels to Print Size Calculator",
    href: "/pixels-to-print-size-calculator",
    kind: "Tool",
    keywords: "pixels to print size inches cm mm dpi ppi resolution book trim converter",
  },
  {
    title: "ISBN Barcode Generator",
    href: "/isbn-barcode-generator",
    kind: "Tool",
    keywords: "isbn barcode generator ean-13 ean-5 price addon svg png pdf 300 dpi book cover kdp",
  },
  {
    title: "KDP Metadata & Title Checker",
    href: "/kdp-metadata-checker",
    kind: "Tool",
    keywords:
      "kdp metadata checker book title analyzer subtitle 200 character limit keyword stuffing compliance",
  },
  {
    title: "KDP Backend Keywords Builder",
    href: "/kdp-backend-keywords-builder",
    kind: "Tool",
    keywords: "kdp backend keywords 7 slots 50 bytes utf-8 deduplicate amazon search terms",
  },
  {
    title: "KDP Book Description Formatter",
    href: "/kdp-book-description-formatter",
    kind: "Tool",
    keywords: "kdp book description html formatter amazon read more fold 4000 bytes allowed tags",
  },
  {
    title: "What Is Self-Hosting? A Beginner's Guide",
    href: "/self-hosting-for-beginners",
    kind: "Course",
    keywords:
      "self-hosting for beginners course homelab home server beginner guide privacy cloud alternative",
  },
  {
    title: "What Can You Self-Host? Apps People Run",
    href: "/self-hosting-for-beginners/what-you-can-host",
    kind: "Course",
    keywords: "self-hosting apps immich jellyfin vaultwarden pi-hole photos passwords media",
  },
  {
    title: "How Self-Hosting Works: The 5 Core Parts",
    href: "/self-hosting-for-beginners/basic-setup",
    kind: "Course",
    keywords: "self-hosting five pieces server app storage network access firefly",
  },
  {
    title: "How to Choose a Home Server for Self-Hosting",
    href: "/self-hosting-for-beginners/pick-your-first-server",
    kind: "Course",
    keywords: "home server hardware mini pc n100 old laptop raspberry pi nas vps ram power",
  },
  {
    title: "How to Choose a Home Server OS",
    href: "/self-hosting-for-beginners/pick-your-operating-system",
    kind: "Course",
    keywords: "home server os ubuntu server debian linux casaos truenas unraid proxmox",
  },
  {
    title: "Install a Home Server OS & Find Its IP",
    href: "/self-hosting-for-beginners/install-your-os",
    kind: "Course",
    keywords: "install ubuntu usb balena etcher ssh router dhcp reservation static ip",
  },
  {
    title: "Linux & SSH Basics to Run Your Home Server",
    href: "/self-hosting-for-beginners/linux-ssh-basics",
    kind: "Course",
    keywords: "linux ssh commands ssh-keygen ssh-copy-id apt update nano sudo terminal",
  },
  {
    title: "Install Docker for Self-Hosting",
    href: "/self-hosting-for-beginners/install-docker",
    kind: "Course",
    keywords: "meet docker install images containers ports docker group rootless hello-world",
  },
  {
    title: "Install Your First Self-Hosted App with Docker",
    href: "/self-hosting-for-beginners/install-your-first-app",
    kind: "Course",
    keywords: "first self-hosted app excalidraw docker compose up port 3030 walkthrough",
  },
  {
    title: "Docker Compose Explained for Self-Hosting",
    href: "/self-hosting-for-beginners/understand-docker-compose",
    kind: "Course",
    keywords: "docker-compose.yml image ports volumes environment restart logs pull update",
  },
  {
    title: "Docker Volumes & Storage for Self-Hosting",
    href: "/self-hosting-for-beginners/storage-and-volumes",
    kind: "Course",
    keywords: "docker volumes bind mounts persistent data container rebuild storage",
  },
  {
    title: "Best Self-Hosted Apps for Beginners",
    href: "/self-hosting-for-beginners/best-first-apps",
    kind: "Course",
    keywords: "best beginner self-hosted apps homepage memos linkwarden freshrss uptime kuma",
  },
  {
    title: "How to Back Up Self-Hosted Apps",
    href: "/self-hosting-for-beginners/backups-before-serious-apps",
    kind: "Course",
    keywords: "self-hosting backups 3-2-1 rsync cron fstab usb external drive restore test",
  },
  {
    title: "Access Self-Hosted Apps at Home",
    href: "/self-hosting-for-beginners/access-apps-safely-at-home",
    kind: "Course",
    keywords: "home network access ip port dashboard reverse proxy https local domain",
  },
  {
    title: "Access a Home Server Remotely with Tailscale",
    href: "/self-hosting-for-beginners/access-apps-remotely-with-tailscale",
    kind: "Course",
    keywords: "tailscale remote access vpn wireguard cloudflare tunnel port forwarding",
  },
  {
    title: "Self-Hosting Walkthrough, Start to Finish",
    href: "/self-hosting-for-beginners/full-walkthrough",
    kind: "Course",
    keywords: "self-hosting full walkthrough memos checklist start to finish homelab",
  },
  {
    title: "Self-Hosted Apps Directory",
    href: "/self-host-apps",
    kind: "Directory",
    keywords:
      "self-hosted apps homelab docker compose unraid truenas umbrel yunohost ram open source alternatives immich jellyfin vaultwarden",
  },
  {
    title: "Software Licenses for Self-Hosting",
    href: "/software-licenses-for-self-hosting",
    kind: "Directory",
    keywords:
      "software licenses mit apache bsd gpl agpl mpl lgpl sspl busl bsl fsl elastic polyform sustainable use open source copyleft source-available no license",
  },
];

/** Entries whose title or keywords contain every word typed, best matches first. */
export function searchEntries(
  query: string,
  index: readonly SearchEntry[] = searchIndex,
  limit = 8,
) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return index.slice(0, limit);
  return index
    .map((entry) => {
      const title = entry.title.toLowerCase();
      const text = `${title} ${entry.keywords ?? ""} ${entry.kind}`.toLowerCase();
      if (!words.every((word) => text.includes(word))) return null;
      const score = title.startsWith(words[0]) ? 0 : title.includes(words[0]) ? 1 : 2;
      return { entry, score };
    })
    .filter((match) => match !== null)
    .sort((a, b) => a.score - b.score || a.entry.title.localeCompare(b.entry.title))
    .slice(0, limit)
    .map((match) => match.entry);
}
