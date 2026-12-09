import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/components/ui/styles";
import { formatCount, formatPercent } from "@/lib/ad-networks/format";
import type { AdNetworkNicheSlug } from "@/lib/ad-networks/niches";
import { NicheIcon } from "./niche-icon";

/**
 * A network's square logo on a white tile, so any logo reads in both themes. Without a logo the
 * tile shows the name's first letter. Decorative: the name is always beside it. Get `src` from
 * `networkLogo(slug)` (lib/ad-networks/logos.ts) on the server.
 */
export function NetworkLogo({
  src,
  name,
  size = "md",
  className,
}: {
  src: string | null;
  name: string;
  /** sm: 24px, beside a name in running text. md: 32px, for cards and table rows. lg: 44px, beside a network page's title. */
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cx(
        "grid shrink-0 place-items-center border border-line bg-logo-tile font-display font-bold text-logo-tile-text",
        size === "sm"
          ? "size-6 rounded-sm text-xs [&_img]:size-4"
          : size === "md"
            ? "size-8 rounded-md text-[0.9375rem] [&_img]:size-5"
            : "size-11 rounded-md text-lg [&_img]:size-7",
        className,
      )}
    >
      {src ? (
        <img alt="" decoding="async" height={64} loading="lazy" src={src} width={64} />
      ) : (
        name.trim().charAt(0).toUpperCase()
      )}
    </span>
  );
}

export type NetworkCardProps = {
  name: string;
  href: string;
  /** From `networkLogo(slug)`. */
  logo: string | null;
  /** Sites we list for the network. */
  sites: number;
  /** Average Domain Rating of its rated sites, rounded. Leave out to hide it. Pages that show
   * it must also show the "Domain Rating by Ahrefs" credit (AhrefsCredit). */
  averageDr?: number | null;
  /** Up to three niches with the most sites; share is a percent of all listed sites. */
  topNiches?: readonly { slug: AdNetworkNicheSlug; name: string; share: number }[];
  /** The name's heading level. h3 under a page's h2, h2 when the cards are the page's sections. */
  as?: "h2" | "h3";
};

/**
 * One ad network in a grid: logo, name, average DR, how many sites run it, and its top niches.
 * The whole card links to the network's page.
 */
export function NetworkCard({
  name,
  href,
  logo,
  sites,
  averageDr,
  topNiches = [],
  as: Heading = "h3",
}: NetworkCardProps) {
  return (
    <article
      className={cx(
        "relative flex h-full min-w-0 flex-col gap-3 rounded-lg border border-line bg-surface p-4 transition-colors",
        "hover:border-line-strong hover:bg-surface-2/40",
        "has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-accent-text has-[a:focus-visible]:ring-offset-2 has-[a:focus-visible]:ring-offset-bg",
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <NetworkLogo name={name} src={logo} />
        <Heading className="min-w-0 flex-1 text-[0.9375rem] leading-snug [overflow-wrap:anywhere]">
          {/* The name's link covers the whole card. */}
          <Link className="outline-none after:absolute after:inset-0" href={href} prefetch={false}>
            {name}
          </Link>
        </Heading>
        {typeof averageDr === "number" ? (
          <p className="shrink-0 text-right leading-tight">
            <span className="block font-mono text-[0.6875rem] text-faint">Avg DR</span>
            <span className="tabular font-display font-semibold">{averageDr}</span>
          </p>
        ) : null}
      </div>
      <p className="tabular font-display text-2xl leading-none font-semibold tracking-tight">
        {formatCount(sites)}{" "}
        <span className="font-sans text-sm font-normal tracking-normal text-muted">
          {sites === 1 ? "site" : "sites"}
        </span>
      </p>
      {topNiches.length ? (
        <dl className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-t border-line pt-2.5 text-[0.8125rem] text-muted">
          {topNiches.map((niche) => (
            <div className="contents" key={niche.slug}>
              <dt className="flex min-w-0 items-center gap-2">
                <NicheIcon className="size-3.5 shrink-0 text-faint" slug={niche.slug} />
                <span className="truncate">{niche.name}</span>
              </dt>
              <dd className="tabular text-right font-mono text-xs">{formatPercent(niche.share)}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </article>
  );
}

/** Network cards as many across as fit (about 14rem each), one column on phones. */
export function NetworkGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cx(
        "grid grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-3",
        className,
      )}
    >
      {children}
    </div>
  );
}
