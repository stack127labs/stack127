"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from "react";
import { NetworkGrid } from "@/components/ad-networks/network-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import { checkerHref } from "@/lib/ad-networks/links";
import type { AdNetworkDirectorySort } from "@/lib/ad-networks/types";

export type DirectoryNetwork = { slug: string; name: string };
export type DirectoryNiche = {
  slug: string;
  name: string;
  /** Network slugs, most sites in this niche first. */
  order: readonly string[];
};

type View = { q: string; sort: AdNetworkDirectorySort; niche: string };

const sortLabels: Record<AdNetworkDirectorySort, string> = {
  "most-sites": "Most sites",
  "easiest-to-join": "Easiest to join",
  "by-niche": "By niche",
};

const domainLike = /^(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[/?#].*)?$/i;
const cleanQuery = (value: string) => value.trim().slice(0, 100);
const bareDomain = (text: string) =>
  (text.replace(/^https?:\/\//i, "").split(/[/?#]/)[0] ?? "").replace(/^www\./i, "").toLowerCase();
const matches = (network: DirectoryNetwork, needle: string) =>
  network.name.toLowerCase().includes(needle) || network.slug.includes(needle.replace(/\s+/g, "-"));

/**
 * Find, sort and the network cards. The server HTML has every card in the Most sites order, so
 * search engines and visitors without JavaScript see the whole list. A shared link's `?q=`,
 * `?sort=` and `?niche=` are applied in the browser after the page loads.
 *
 * Typing filters the cards. Enter on a domain opens the checker, on a niche's name opens its
 * page, and on a name that matches one network opens that network.
 */
export function DirectoryBrowser({
  cards,
  networks,
  easiest,
  easiestNote,
  niches,
  publishedNiches,
  sorts,
  examples,
  credit,
}: {
  /** One server-rendered card per network slug. */
  cards: Record<string, ReactNode>;
  /** In Most sites order. */
  networks: readonly DirectoryNetwork[];
  /** Slugs of networks with a known traffic minimum, lowest first. */
  easiest: readonly string[];
  easiestNote: string;
  niches: readonly DirectoryNiche[];
  /** Niches whose own page is published, for Enter on a niche name. */
  publishedNiches: readonly { slug: string; name: string }[];
  sorts: readonly AdNetworkDirectorySort[];
  examples: readonly { label: string; href: string }[];
  /** A line under the cards, such as the Domain Rating credit. */
  credit?: ReactNode;
}) {
  const router = useRouter();
  const [view, setView] = useState<View>({ q: "", sort: "most-sites", niche: "" });

  useEffect(() => {
    const read = () => {
      const search = new URLSearchParams(window.location.search);
      const sort = search.get("sort") as AdNetworkDirectorySort | null;
      const niche = search.get("niche") ?? "";
      setView({
        q: cleanQuery(search.get("q") ?? ""),
        sort: sort && sorts.includes(sort) ? sort : "most-sites",
        niche: niches.some((item) => item.slug === niche) ? niche : "",
      });
    };
    if (window.location.search) read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [niches, sorts]);

  const update = (patch: Partial<View>) => {
    const next = { ...view, ...patch };
    const search = new URLSearchParams();
    if (cleanQuery(next.q)) search.set("q", cleanQuery(next.q));
    if (next.sort !== "most-sites") search.set("sort", next.sort);
    if (next.sort === "by-niche" && next.niche) search.set("niche", next.niche);
    const suffix = search.toString();
    window.history.replaceState(
      null,
      "",
      suffix ? `${window.location.pathname}?${suffix}` : window.location.pathname,
    );
    setView(next);
  };

  const needle = cleanQuery(view.q).toLowerCase();
  const niche =
    view.sort === "by-niche"
      ? (niches.find((item) => item.slug === view.niche) ?? niches[0])
      : undefined;

  const list = useMemo(() => {
    const ranked = (order: readonly string[]) => {
      const position = new Map(order.map((slug, index) => [slug, index]));
      // Networks missing from the order keep their Most sites order after the ranked ones.
      return [...networks].sort(
        (a, b) => (position.get(a.slug) ?? Infinity) - (position.get(b.slug) ?? Infinity),
      );
    };
    const ordered =
      view.sort === "easiest-to-join" ? ranked(easiest) : niche ? ranked(niche.order) : networks;
    return needle ? ordered.filter((network) => matches(network, needle)) : ordered;
  }, [easiest, needle, networks, niche, view.sort]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = cleanQuery(view.q);
    if (!text) return;
    const lower = text.toLowerCase();
    const named = networks.filter((network) => matches(network, lower));
    if (domainLike.test(text) && !named.length) {
      router.push(checkerHref(bareDomain(text)));
      return;
    }
    const nicheMatch = publishedNiches.find(
      (item) => item.name.toLowerCase() === lower || item.slug === lower,
    );
    if (nicheMatch) router.push(`/ad-networks/niches/${nicheMatch.slug}`);
    else if (named.length === 1) router.push(`/ad-networks/${named[0]?.slug}`);
    else document.getElementById("all-networks")?.scrollIntoView({ block: "start" });
  };

  const order =
    view.sort === "easiest-to-join"
      ? easiestNote
      : niche
        ? `Sorted by how many ${niche.name} sites use each network.`
        : "Most sites first.";
  const count = needle
    ? `${list.length} of ${networks.length} networks. ${order}`
    : `${networks.length} networks. ${order}`;

  return (
    <section aria-labelledby="all-networks" className="flex flex-col gap-4">
      <h2 className="sr-only scroll-mt-24" id="all-networks">
        All ad networks
      </h2>
      <FilterBar
        search={
          <search>
            <form action="/ad-networks" onSubmit={submit}>
              <TextField
                autoComplete="off"
                hideLabel
                label={`Search ad networks, sites${publishedNiches.length ? " and niches" : ""}`}
                name="q"
                onChange={(event) => update({ q: event.target.value })}
                placeholder={
                  publishedNiches.length
                    ? "Find a network, site or niche"
                    : "Find a network or site"
                }
                spellCheck={false}
                type="search"
                value={view.q}
              />
            </form>
          </search>
        }
        sort={
          sorts.length > 1 ? (
            <>
              <Select
                hideLabel
                label="Sort"
                onChange={(value) => {
                  const sort = (value ?? "most-sites") as AdNetworkDirectorySort;
                  update({
                    sort,
                    niche: sort === "by-niche" ? (niche?.slug ?? niches[0]?.slug ?? "") : "",
                  });
                }}
                options={sorts.map((sort) => ({ value: sort, label: sortLabels[sort] }))}
                value={view.sort}
              />
              {niche ? (
                <Select
                  hideLabel
                  label="Niche"
                  onChange={(value) => update({ niche: value ?? "" })}
                  options={niches.map((item) => ({ value: item.slug, label: item.name }))}
                  value={niche.slug}
                />
              ) : null}
            </>
          ) : null
        }
      />
      <div className="-mt-1 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-[0.8125rem] text-muted">
        <p aria-atomic="true" aria-live="polite" className="tabular">
          {count}
        </p>
        {examples.length ? (
          <p className="flex flex-wrap gap-x-3">
            <span className="text-faint">Try</span>
            {examples.map((example) => (
              <Link
                className="text-fg underline decoration-line-strong underline-offset-3 hover:decoration-current"
                href={example.href}
                key={example.href}
                prefetch={false}
              >
                {example.label}
              </Link>
            ))}
          </p>
        ) : null}
      </div>
      {list.length ? (
        <>
          <NetworkGrid>
            {list.map((network) => (
              <div className="min-w-0" key={network.slug}>
                {cards[network.slug]}
              </div>
            ))}
          </NetworkGrid>
          {credit}
        </>
      ) : domainLike.test(view.q.trim()) ? (
        <EmptyState
          action={
            <Button href={checkerHref(bareDomain(view.q.trim()))} variant="primary">
              Check {bareDomain(view.q.trim())}
            </Button>
          }
          description="No network has that name. The checker shows which ad networks a site runs."
          title="Looking for a site?"
        />
      ) : (
        <EmptyState
          action={<Button onClick={() => update({ q: "" })}>Show all networks</Button>}
          description="Try a shorter name. To check a site, type its domain and press Enter."
          title="No networks match that search"
        />
      )}
    </section>
  );
}
