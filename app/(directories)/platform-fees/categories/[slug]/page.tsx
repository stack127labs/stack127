import { notFound } from "next/navigation";
import { siteSpotPlatformFeesArt } from "@/art/site--spot-platform-fees";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { FeeCategoryGrid } from "@/components/platform-fees/fee-category-grid";
import { FeeDirectoryBrowser } from "@/components/platform-fees/fee-directory-browser";
import { FeeSectionIcon } from "@/components/platform-fees/fee-icons";
import { Prose } from "@/components/ui/content";
import { Breadcrumbs, PageMeta } from "@/components/ui/page-parts";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState } from "@/lib/pages/registry";
import {
  categoryShortLabel,
  cleanDashes,
  getCategoryGuide,
  PLATFORM_FEES_BASE_PATH,
  platformFeesCategoryCopy,
  platformFeesCrumb,
} from "@/lib/platform-fees/copy";
import {
  buildAllFeeCards,
  buildFeeCategoryGroups,
  getCategoryFeeCards,
  getFeeDirectory,
  getLatestFeeDateIso,
} from "@/lib/platform-fees/data";
import { sectionFeeRange } from "@/lib/platform-fees/model";
import {
  categoryPath,
  categorySlug,
  findSectionByCategorySlug,
} from "@/lib/platform-fees/section-routes";

const numberFormat = new Intl.NumberFormat("en-US");

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const directory = await getFeeDirectory();
  return directory.sections.map((section) => ({
    slug: categorySlug(section.id),
  }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const directory = await getFeeDirectory();
  const section = findSectionByCategorySlug(directory.sections, slug);
  if (!section) return { title: "Not found", robots: { index: false } };

  const route = categoryPath(section);
  const state = await getPublicationState(route);
  return registryPageMetadata(state, platformFeesCategoryCopy(section));
}

export default async function PlatformFeesCategoryPage({ params }: Props) {
  const { slug } = await params;
  const directory = await getFeeDirectory();
  const section = findSectionByCategorySlug(directory.sections, slug);
  if (!section) notFound();

  const route = categoryPath(section);
  const state = await getPublicationState(route);
  if (state.kind === "missing") notFound();

  const allCards = buildAllFeeCards(directory);
  const cards = getCategoryFeeCards(allCards, slug);
  const categoryGroups = buildFeeCategoryGroups(directory, allCards);

  const label = categoryShortLabel(section.id, section.name);
  const guide = getCategoryGuide(section.id);
  const copy = platformFeesCategoryCopy(section);
  const cardIds = new Set(cards.map((card) => card.id));
  const categoryEntries = directory.entries.filter((entry) => cardIds.has(entry.id));
  const updated = updatedDate(state, getLatestFeeDateIso(categoryEntries));

  const feeRange = sectionFeeRange(categoryEntries);
  const feeRangeLabel = feeRange
    ? feeRange.min === feeRange.max
      ? `${feeRange.min}% fee`
      : `${feeRange.min}% to ${feeRange.max}% fees`
    : null;

  const structuredData = pageStructuredData(state, copy, {
    updated,
    crumbs: [platformFeesCrumb, { label, href: route }],
  });

  const metaItems = [
    <span key="platforms">{numberFormat.format(cards.length)} platforms</span>,
    ...(feeRangeLabel ? [<span key="range">{feeRangeLabel}</span>] : []),
  ];

  return (
    <Page width="full">
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        above={
          <Breadcrumbs
            includeSchema={false}
            items={[{ label: "Platform fees", href: PLATFORM_FEES_BASE_PATH }, { label }]}
          />
        }
        art={siteSpotPlatformFeesArt}
        below={<PageMeta items={metaItems} updated={updated} />}
        description={guide ? guide.intro : cleanDashes(section.intro)}
        icon={<FeeSectionIcon className="size-full" icon={section.icon} />}
        title={<MarkedTitle title={copy.h1} />}
      />

      <FeeDirectoryBrowser
        cards={cards}
        categoryGroups={categoryGroups}
        currentCategory={slug}
        key={slug}
        searchPlaceholder={`Search ${label.toLowerCase()}...`}
      />

      <FeeCategoryGrid
        currentSlug={slug}
        groups={categoryGroups}
        totalPlatforms={allCards.length}
      />

      {guide && guide.sections.length > 0 ? (
        <div className="mt-14 border-t border-line pt-12">
          <Prose>
            {guide.sections.map((block) => (
              <section key={block.heading}>
                <h2>{block.heading}</h2>
                {block.paragraphs.map((paragraph) => (
                  <p key={paragraph.slice(0, 48)}>{paragraph}</p>
                ))}
              </section>
            ))}
          </Prose>
        </div>
      ) : null}
    </Page>
  );
}
