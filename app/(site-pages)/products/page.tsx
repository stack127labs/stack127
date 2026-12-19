import Link from "next/link";
import { notFound } from "next/navigation";
import { siteSpotLabsArt } from "@/art/site--spot-labs";
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  ChartColumn,
  Code2,
  Database,
  Globe,
  PenTool,
  Server,
} from "@/components/icons";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle } from "@/components/layout/registry";
import { Prose } from "@/components/ui/content";
import { JsonLd } from "@/components/ui/json-ld";
import { PageMeta } from "@/components/ui/page-parts";
import { StatusDot } from "@/components/ui/results";
import { pageMetadata } from "@/lib/metadata";
import { getPublishedPage, getRegistryPage } from "@/lib/pages/registry";
import {
  LEGACY_LABS_PATH,
  OPEN_TOOLS_AND_DATASETS,
  PRODUCTS_PATH,
  type ProductAction,
  type ProductIconKey,
  productsCopy,
  STACK127_GITHUB_ORG_URL,
  STANDALONE_PRODUCTS,
} from "@/lib/products/data";
import { absoluteUrl, siteName, siteUrl } from "@/lib/site";

function ProductIcon({ icon }: { icon: ProductIconKey }) {
  switch (icon) {
    case "analytics":
      return <ChartColumn aria-hidden className="size-4.5" strokeWidth={2} />;
    case "cms":
      return <PenTool aria-hidden className="size-4.5" strokeWidth={2} />;
    case "dns":
      return <Globe aria-hidden className="size-4" strokeWidth={2} />;
    case "database":
      return <Database aria-hidden className="size-4" strokeWidth={2} />;
    case "server":
      return <Server aria-hidden className="size-4" strokeWidth={2} />;
  }
}

function ActionLink({ action }: { action: ProductAction }) {
  const classes =
    "inline-flex items-center gap-1 whitespace-nowrap text-[0.8125rem] font-semibold text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text";
  if (action.external) {
    return (
      <a className={classes} href={action.href} rel="noreferrer" target="_blank">
        <span>{action.label}</span>
        <ArrowUpRight aria-hidden className="size-3.5" />
      </a>
    );
  }
  return (
    <Link className={classes} href={action.href}>
      <span>{action.label}</span>
      <ArrowRight aria-hidden className="size-3.5" />
    </Link>
  );
}

/**
 * Resolve publication for `/products`, inheriting cleanly from `/labs` (as noindex)
 * until the dedicated `products` row is added and published in `public.stack127_pages`.
 */
async function resolveProductsRegistry() {
  const exact = await getRegistryPage(PRODUCTS_PATH.slice(1));
  if (exact) {
    return exact.is_published ? { page: exact, indexable: exact.is_indexable } : null;
  }

  const legacy = await getPublishedPage(LEGACY_LABS_PATH.slice(1));
  if (legacy) return { page: legacy, indexable: false };

  return null;
}

export async function generateMetadata() {
  const resolved = await resolveProductsRegistry();
  if (!resolved) return { title: "Not found", robots: { index: false } };

  return pageMetadata({
    fullTitle: productsCopy.title,
    description: productsCopy.description,
    path: PRODUCTS_PATH,
    revision: resolved.page.row_updated_at,
    indexable: resolved.indexable,
  });
}

export default async function ProductsPage() {
  const resolved = await resolveProductsRegistry();
  if (!resolved) notFound();

  const totalCount = STANDALONE_PRODUCTS.length + OPEN_TOOLS_AND_DATASETS.length;
  const metaItems = [
    <span key="apps">{STANDALONE_PRODUCTS.length} standalone apps</span>,
    <span key="open">{OPEN_TOOLS_AND_DATASETS.length} open tools &amp; datasets</span>,
  ];

  const schema = resolved.indexable
    ? {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: productsCopy.title,
        description: productsCopy.description,
        url: absoluteUrl(PRODUCTS_PATH),
        isPartOf: { "@type": "WebSite", name: siteName, url: siteUrl },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: totalCount,
          itemListElement: [
            ...STANDALONE_PRODUCTS.map((item, idx) => ({
              "@type": "ListItem",
              position: idx + 1,
              name: item.name,
              url: item.primaryAction.href,
            })),
            ...OPEN_TOOLS_AND_DATASETS.map((item, idx) => ({
              "@type": "ListItem",
              position: STANDALONE_PRODUCTS.length + idx + 1,
              name: item.name,
              url:
                item.primaryAction?.external === false
                  ? absoluteUrl(item.primaryAction.href)
                  : item.repoUrl,
            })),
          ],
        },
      }
    : null;

  return (
    <Page>
      {schema ? <JsonLd data={schema} /> : null}

      <PageHeader
        art={siteSpotLabsArt}
        below={<PageMeta items={metaItems} />}
        description={productsCopy.intro}
        icon={<Box aria-hidden strokeWidth={2.2} />}
        title={<MarkedTitle title={productsCopy.h1} />}
      />

      {/* Section 1: Flagship standalone apps */}
      <section aria-labelledby="standalone-apps-heading" className="mt-2">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2
            className="font-mono text-[0.6875rem] font-semibold tracking-wider text-faint uppercase"
            id="standalone-apps-heading"
          >
            Standalone apps
          </h2>
          <span className="tabular font-mono text-xs text-faint">
            {STANDALONE_PRODUCTS.length} products
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {STANDALONE_PRODUCTS.map((product) => (
            <article
              className="flex h-full min-w-0 flex-col gap-4 rounded-lg border border-line bg-surface p-5 transition-colors hover:border-line-strong"
              key={product.id}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden
                    className="grid size-9 shrink-0 place-items-center rounded-md border border-line bg-surface-2 text-fg"
                  >
                    <ProductIcon icon={product.icon} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-semibold leading-snug text-fg">
                      {product.name}
                    </h3>
                    <p className="text-xs leading-tight text-faint">{product.kind}</p>
                  </div>
                </div>

                <StatusDot className="shrink-0 pt-0.5 font-mono text-xs" tone={product.status.tone}>
                  {product.status.label}
                </StatusDot>
              </div>

              <p className="text-sm leading-relaxed text-muted">{product.summary}</p>

              <div className="flex flex-wrap gap-1.5">
                {product.highlights.map((tag) => (
                  <span
                    className="rounded-md border border-line bg-surface-2/60 px-2 py-0.5 font-mono text-[0.6875rem] text-muted"
                    key={tag}
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
                <div className="flex flex-wrap items-center gap-4">
                  <ActionLink action={product.primaryAction} />
                  {product.repoUrl ? (
                    <a
                      className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-muted hover:text-fg hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
                      href={product.repoUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      <span>GitHub</span>
                      <ArrowUpRight aria-hidden className="size-3" />
                    </a>
                  ) : null}
                </div>

                {product.footnote ? (
                  <span className="tabular font-mono text-xs text-faint">{product.footnote}</span>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Section 2: Open tools & datasets */}
      <section aria-labelledby="open-tools-heading" className="mt-10">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2
            className="font-mono text-[0.6875rem] font-semibold tracking-wider text-faint uppercase"
            id="open-tools-heading"
          >
            Open tools &amp; datasets
          </h2>
          <span className="tabular font-mono text-xs text-faint">
            {OPEN_TOOLS_AND_DATASETS.length} public repos
          </span>
        </div>

        <div className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
          {OPEN_TOOLS_AND_DATASETS.map((item) => (
            <div
              className="grid grid-cols-1 items-center gap-3 p-4 transition-colors hover:bg-surface-2/35 lg:grid-cols-[15rem_minmax(0,1fr)_13.5rem] lg:gap-5 lg:px-5"
              key={item.id}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-md border border-line bg-surface-2 text-muted"
                >
                  <ProductIcon icon={item.icon} />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-[0.9375rem] font-semibold leading-snug text-fg">
                    {item.name}
                  </h3>
                  <p className="font-mono text-[0.6875rem] text-faint">{item.meta}</p>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-muted">{item.summary}</p>

              <div className="flex flex-wrap items-center gap-4 lg:justify-end">
                {item.primaryAction ? <ActionLink action={item.primaryAction} /> : null}
                <a
                  className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-muted hover:text-fg hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
                  href={item.repoUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  <span>GitHub</span>
                  <ArrowUpRight aria-hidden className="size-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* GitHub org bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-5 py-3.5 text-sm">
        <span className="inline-flex items-center gap-2.5 text-muted">
          <Code2 aria-hidden className="size-4 shrink-0 text-faint" />
          <span>
            Every public repo and dataset lives under{" "}
            <strong className="font-medium text-fg">github.com/stack127labs</strong>.
          </span>
        </span>
        <a
          className="inline-flex items-center gap-1 whitespace-nowrap text-[0.8125rem] font-semibold text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
          href={STACK127_GITHUB_ORG_URL}
          rel="noreferrer"
          target="_blank"
        >
          <span>Open GitHub org</span>
          <ArrowUpRight aria-hidden className="size-3.5" />
        </a>
      </div>

      {/* Concise human note */}
      <div className="mt-12 border-t border-line pt-10">
        <Prose>
          <section>
            <h2>Built to inspect and self-host</h2>
            <p>
              We build these products to solve problems we hit while running our own sites:
              combining traffic, search, and ad earnings without giving up your data, editing
              content on top of an existing Postgres database, and keeping directory data open so
              anyone can check or reuse it.
            </p>
            <p>
              Every standalone app is open source so you can run it on your own server or read the
              code before trusting it with your stack. If you run into a bug or want to suggest an
              improvement, open an issue in the repo or reach out via our{" "}
              <Link href="/about">About page</Link>.
            </p>
          </section>
        </Prose>
      </div>
    </Page>
  );
}
