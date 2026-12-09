import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The dev badge sits over the phone tab bar; errors still show as overlays.
  devIndicators: false,
  // The dev server is opened over Tailscale (by IP or MagicDNS name), not only localhost.
  allowedDevOrigins: ["100.91.14.95", "*.ts.net"],
};

// Page content is written in MDX (`content/*.mdx` next to a page, imported as a component).
// mdx-components.tsx maps Markdown to the site's components. Plugins are named as strings so
// Turbopack can load them. remark-gfm adds tables, task lists and strikethrough.
const withMDX = createMDX({
  options: { remarkPlugins: ["remark-gfm"] },
});

export default withMDX(nextConfig);
