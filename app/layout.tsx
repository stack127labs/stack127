import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { adNetworkSearchEntries } from "@/lib/ad-networks/search";
import { getPragnaticsConfig, getUmamiConfig } from "@/lib/analytics";
import { getGoogleAnalyticsConfig } from "@/lib/google-analytics";
import { launchDirectorySearchEntries } from "@/lib/launch-directories/data";
import { platformFeesSearchEntries } from "@/lib/platform-fees/data";
import { preferencesScript } from "@/lib/preferences";
import { siteDescription, siteIndexing, siteName, siteUrl } from "@/lib/site";
import "./globals.css";

// Headings and titles.
const displayFont = localFont({
  src: "./fonts/space.woff2",
  display: "swap",
  variable: "--font-space-grotesk",
  weight: "500 700",
});

// Everything else.
const bodyFont = localFont({
  src: "./fonts/inter.woff2",
  display: "swap",
  variable: "--font-inter",
  weight: "400 600",
});

// Handwriting, only inside marker art.
const markerFont = localFont({
  src: "./fonts/shantell.woff2",
  display: "swap",
  preload: false,
  variable: "--font-marker",
  weight: "500 700",
});

// Data, numbers in tables, and code.
const monoFont = localFont({
  src: [
    { path: "./fonts/plex-400.woff2", weight: "400" },
    { path: "./fonts/plex-600.woff2", weight: "600" },
  ],
  display: "swap",
  preload: false,
  variable: "--font-ibm-plex-mono",
});

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: { default: siteName, template: `%s · ${siteName}` },
  description: siteDescription,
  applicationName: siteName,
  openGraph: { siteName, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
  robots: siteIndexing ? { index: true, follow: true } : { index: false, follow: false },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#101010" },
    { media: "(prefers-color-scheme: light)", color: "#f4f2ec" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Read when the site is built (once per process, see lib/memo.ts), so search stays static.
  const searchEntries = [
    ...(await adNetworkSearchEntries()),
    ...launchDirectorySearchEntries(),
    ...platformFeesSearchEntries(),
  ];
  const umami = getUmamiConfig();
  const pragnatics = getPragnaticsConfig();
  const googleAnalytics = getGoogleAnalyticsConfig();
  return (
    <html
      className={`${displayFont.variable} ${bodyFont.variable} ${monoFont.variable} ${markerFont.variable}`}
      data-sidebar="rail"
      data-theme="dark"
      lang="en"
      // The preferences script may change data-theme and data-sidebar before React loads.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: preferencesScript }} />
        {umami ? (
          <script
            data-domains="stack127.com,www.stack127.com"
            data-exclude-search="true"
            data-website-id={umami.websiteId}
            defer
            src={umami.scriptUrl}
          />
        ) : null}
        {pragnatics ? (
          <script
            data-domains="stack127.com,www.stack127.com"
            data-site={pragnatics.siteId}
            defer
            src={pragnatics.scriptUrl}
          />
        ) : null}
      </head>
      <body>
        <AppShell
          googleAnalyticsId={googleAnalytics?.measurementId ?? null}
          searchEntries={searchEntries}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
