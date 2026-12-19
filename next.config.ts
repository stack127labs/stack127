import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { collectAllowedDevOrigins } from "./lib/allowed-dev-origins";
import { LEGACY_LAUNCH_COLLECTION_REDIRECTS } from "./lib/launch-directories/groups";
import { LEGACY_FEE_GROUP_REDIRECTS } from "./lib/platform-fees/section-routes";
import { LEGACY_LABS_PATH, PRODUCTS_PATH } from "./lib/products/data";

const isFrontendExport = process.env.STACK127_BUILD_TARGET === "frontend";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The dev badge sits over the phone tab bar; errors still show as overlays.
  devIndicators: false,
  // Keep normal development request logs, except the canonical private APIs.
  // Next tests these expressions against the raw request URL.
  logging: { incomingRequests: { ignore: [/^\/api\/(?:mcp|v1)(?:[/?]|$)/] } },
  // The dev server is opened over Tailscale (by IP or MagicDNS name), not only localhost.
  allowedDevOrigins: [...new Set([...collectAllowedDevOrigins(), "100.91.14.95", "*.ts.net"])],
  distDir: process.env.STACK127_TEST_DIST_DIR ?? ".next",
  images: {
    unoptimized: isFrontendExport,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "tulgfrqamtcshdtmhvpx.supabase.co",
        port: "",
        pathname: "/storage/v1/object/public/stack127-media/directories/**",
        search: "",
      },
      ...(process.env.SUPABASE_URL
        ? [
            {
              protocol: "https" as const,
              hostname: new URL(process.env.SUPABASE_URL).hostname,
              port: "",
              pathname: "/storage/v1/object/public/stack127-media/directories/**",
              search: "",
            },
          ]
        : []),
    ],
  },
  output: isFrontendExport ? "export" : "standalone",
  experimental: {
    staleTimes: { dynamic: 0, static: isFrontendExport ? 300 : 30 },
  },
  ...(isFrontendExport
    ? {}
    : {
        async headers() {
          const assets = [
            "/app-icons/:path*",
            "/install-icons/:path*",
            "/platform-fees/icons/:path*",
            "/logos/:path*",
            "/favicon.ico",
            "/favicon-:size.png",
            "/apple-touch-icon.png",
            "/android-chrome-:size.png",
          ];
          return assets.map((source) => ({
            source,
            headers: [
              { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
              { key: "Cache-Tag", value: "stack127-assets" },
            ],
          }));
        },
        async redirects() {
          return [
            { source: "/dns-tools/caa-checker", destination: "/caa-checker", permanent: true },
            {
              source: "/dns-tools/dns-change-checker",
              destination: "/dns-change-checker",
              permanent: true,
            },
            { source: "/dns-tools/dns-lookup", destination: "/dns-lookup", permanent: true },
            { source: "/dns-tools/dns-trace", destination: "/dns-trace", permanent: true },
            {
              source: "/dns-tools/dnssec-checker",
              destination: "/dnssec-checker",
              permanent: true,
            },
            {
              source: "/dns-tools/nameserver-checker",
              destination: "/nameserver-checker",
              permanent: true,
            },
            { source: "/dns-tools/soa-checker", destination: "/soa-checker", permanent: true },
            { source: "/domain-tools/domain-age", destination: "/domain-age", permanent: true },
            {
              source: "/domain-tools/domain-availability",
              destination: "/domain-availability",
              permanent: true,
            },
            {
              source: "/domain-tools/domain-expiry",
              destination: "/domain-expiry",
              permanent: true,
            },
            {
              source: "/domain-tools/domain-lookup",
              destination: "/domain-lookup",
              permanent: true,
            },
            { source: "/domain-tools/domain-owner", destination: "/domain-owner", permanent: true },
            {
              source: "/domain-tools/domain-registrar",
              destination: "/domain-registrar",
              permanent: true,
            },
            {
              source: "/domain-tools/domain-report",
              destination: "/domain-report",
              permanent: true,
            },
            {
              source: "/domain-tools/epp-status-codes",
              destination: "/epp-status-codes",
              permanent: true,
            },
            {
              source: "/domain-tools/multi-tld-availability",
              destination: "/multi-tld-availability",
              permanent: true,
            },
            {
              source: "/domain-tools/punycode-converter",
              destination: "/punycode-converter",
              permanent: true,
            },
            {
              source: "/domain-tools/tld-directory",
              destination: "/tld-directory",
              permanent: true,
            },
            {
              source: "/domain-tools/transfer-readiness",
              destination: "/transfer-readiness",
              permanent: true,
            },
            {
              source: "/storage-tools/raid-calculator",
              destination: "/raid-calculator",
              permanent: true,
            },
            {
              source: "/storage-tools/raidz-expansion-planner",
              destination: "/raidz-expansion-planner",
              permanent: true,
            },
            {
              source: "/storage-tools/zfs-capacity-calculator",
              destination: "/zfs-capacity-calculator",
              permanent: true,
            },
            {
              source: "/storage-tools/zfs-padding-calculator",
              destination: "/zfs-padding-calculator",
              permanent: true,
            },
            {
              source: LEGACY_LABS_PATH,
              destination: PRODUCTS_PATH,
              permanent: true,
            },
            ...LEGACY_LAUNCH_COLLECTION_REDIRECTS.map((item) => ({
              source: item.source,
              destination: item.destination,
              permanent: true,
            })),
            ...LEGACY_FEE_GROUP_REDIRECTS.map((item) => ({
              source: item.source,
              destination: item.destination,
              permanent: true,
            })),
          ];
        },
      }),
  turbopack: {
    root: process.cwd(),
  },
};

// Page content is written in MDX (`content/*.mdx` next to a page, imported as a component).
// mdx-components.tsx maps Markdown to the site's components. Plugins are named as strings so
// Turbopack can load them. remark-gfm adds tables, task lists and strikethrough.
const withMDX = createMDX({
  options: { remarkPlugins: ["remark-gfm"] },
});

export default withMDX(nextConfig);
