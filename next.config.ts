import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The dev badge sits over the phone tab bar; errors still show as overlays.
  devIndicators: false,
  // The dev server is opened over Tailscale (by IP or MagicDNS name), not only localhost.
  allowedDevOrigins: ["100.91.14.95", "*.ts.net"],
};

export default nextConfig;
