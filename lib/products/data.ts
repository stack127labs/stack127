export const PRODUCTS_PATH = "/products";
export const LEGACY_LABS_PATH = "/labs";
export const STACK127_GITHUB_ORG_URL = "https://github.com/stack127labs";

export type ProductIconKey = "analytics" | "cms" | "dns" | "database" | "server";

export type ProductStatusTone = "success" | "warning" | "neutral";

export type ProductAction = {
  label: string;
  href: string;
  external: boolean;
};

export type StandaloneProduct = {
  id: string;
  name: string;
  kind: string;
  icon: ProductIconKey;
  status: {
    label: string;
    tone: ProductStatusTone;
  };
  summary: string;
  highlights: readonly string[];
  primaryAction: ProductAction;
  repoUrl?: string;
  footnote?: string;
};

export type OpenResource = {
  id: string;
  name: string;
  meta: string;
  icon: ProductIconKey;
  summary: string;
  primaryAction?: ProductAction;
  repoUrl: string;
};

export const STANDALONE_PRODUCTS: readonly StandaloneProduct[] = [
  {
    id: "pragnatics",
    name: "Pragnatics",
    kind: "Self-hosted publisher analytics",
    icon: "analytics",
    status: {
      label: "Public alpha",
      tone: "warning",
    },
    summary:
      "See website visits, Google and Bing search performance, and ad earnings for the same page on your own server without mixing overlapping sources.",
    highlights: ["Docker Compose", "AGPL-3.0", "MCP API", "Umami · GA4 · GSC"],
    primaryAction: {
      label: "GitHub & docs",
      href: "https://github.com/stack127labs/pragnatics",
      external: true,
    },
    footnote: "1 CPU · 2 GB RAM",
  },
  {
    id: "basebuddy",
    name: "BaseBuddy",
    kind: "Open-source Supabase CMS",
    icon: "cms",
    status: {
      label: "v0.2.2",
      tone: "success",
    },
    summary:
      "A WordPress-like content editor built directly for your existing Supabase or Postgres database, with no schema lock-in or vendor migration.",
    highlights: ["Supabase / Postgres", "AGPL-3.0", "Self-hosted", "TypeScript"],
    primaryAction: {
      label: "basebuddy.stack127.com",
      href: "https://basebuddy.stack127.com",
      external: true,
    },
    repoUrl: "https://github.com/stack127labs/basebuddy",
  },
];

export const OPEN_TOOLS_AND_DATASETS: readonly OpenResource[] = [
  {
    id: "dns-tools",
    name: "DNS tools",
    meta: "MIT · Self-hostable",
    icon: "dns",
    summary:
      "DNS lookup, trace, DNSSEC, delegation, SOA, CAA, and change-checking tools you can run here or host yourself.",
    primaryAction: {
      label: "Open tools",
      href: "/dns-tools",
      external: false,
    },
    repoUrl: "https://github.com/stack127labs/dns-tools",
  },
  {
    id: "stack127-datasets",
    name: "stack127 datasets",
    meta: "CSV & JSON exports",
    icon: "database",
    summary: "Versioned public data exports that power stack127 directories and tools.",
    repoUrl: "https://github.com/stack127labs/stack127-datasets",
  },
  {
    id: "awesome-self-hosted-apps",
    name: "awesome-self-hosted-apps",
    meta: "4,800+ apps · CSV & JSON",
    icon: "server",
    summary:
      "Curated open dataset of self-hosted apps with Docker support, RAM estimates, activity, and license data.",
    primaryAction: {
      label: "Browse directory",
      href: "/self-host-apps",
      external: false,
    },
    repoUrl: "https://github.com/stack127labs/awesome-self-hosted-apps",
  },
];

export const productsCopy = {
  title: "Products built by stack127: Pragnatics, BaseBuddy & Open Tools",
  h1: "<mark>Products</mark> built by stack127",
  description:
    "Self-hosted software, open-source tools, and public datasets built by stack127, including Pragnatics publisher analytics and BaseBuddy CMS.",
  intro:
    "Open-source apps, self-hostable utilities, and public datasets we build and run ourselves. Everything here is open to inspect and host on your own server.",
} as const;
