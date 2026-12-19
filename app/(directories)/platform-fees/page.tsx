import Link from "next/link";
import { siteSpotPlatformFeesArt } from "@/art/site--spot-platform-fees";
import { CreditCard } from "@/components/icons";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { FeeCategoryGrid } from "@/components/platform-fees/fee-category-grid";
import { FeeDirectoryBrowser } from "@/components/platform-fees/fee-directory-browser";
import { Faq, Prose } from "@/components/ui/content";
import { PageMeta } from "@/components/ui/page-parts";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import {
  PLATFORM_FEES_BASE_PATH,
  platformFeesCrumb,
  platformFeesHubCopy,
} from "@/lib/platform-fees/copy";
import {
  buildAllFeeCards,
  buildFeeCategoryGroups,
  getFeeDirectory,
  getLatestFeeDateIso,
} from "@/lib/platform-fees/data";

const numberFormat = new Intl.NumberFormat("en-US");

export async function generateMetadata() {
  const [state, directory] = await Promise.all([
    getPublicationState(PLATFORM_FEES_BASE_PATH),
    getFeeDirectory(),
  ]);
  return registryPageMetadata(
    state,
    platformFeesHubCopy(directory.entries.length, directory.sections.length),
  );
}

export default async function PlatformFeesPage() {
  const [state, directory] = await Promise.all([
    requirePageState(PLATFORM_FEES_BASE_PATH),
    getFeeDirectory(),
  ]);

  const allCards = buildAllFeeCards(directory);
  const categoryGroups = buildFeeCategoryGroups(directory, allCards);
  const totalPlatforms = allCards.length;
  const totalCategories = directory.sections.length;

  const copy = platformFeesHubCopy(totalPlatforms, totalCategories);
  const latestIso = getLatestFeeDateIso(directory.entries);
  const updated = updatedDate(state, latestIso);

  const structuredData = pageStructuredData(state, copy, {
    updated,
    crumbs: [platformFeesCrumb],
  });

  const metaItems = [
    <span key="platforms">{numberFormat.format(totalPlatforms)} platforms</span>,
    <span key="categories">{totalCategories} categories</span>,
  ];

  return (
    <Page width="full">
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        art={siteSpotPlatformFeesArt}
        below={<PageMeta items={metaItems} updated={updated} />}
        description="Type any sale amount right on a card to estimate what you keep after the platform cut, hover rate tiers for the rule, and spot upfront or extra processing charges fast."
        icon={<CreditCard aria-hidden strokeWidth={2.2} />}
        title={<MarkedTitle title={copy.h1} />}
      />

      <FeeDirectoryBrowser cards={allCards} categoryGroups={categoryGroups} key="all" />

      <FeeCategoryGrid groups={categoryGroups} totalPlatforms={totalPlatforms} />

      <div className="mt-14 border-t border-line pt-12">
        <Prose>
          <section>
            <h2>What to look at beyond the big percentage</h2>
            <p>
              Picking where to sell is rarely as simple as choosing the smallest cut. Most pricing
              pages put one clean percentage at the top, then tuck monthly plans, card processing,
              cross-border charges, or fulfillment costs into separate footnotes.
            </p>
            <p>
              There is also a real trade-off between a lower cut and built-in buyers. Direct
              checkouts and self-hosted stores usually let you keep more of each sale, but you have
              to bring every customer yourself. Marketplaces and app stores charge more because
              buyers are already searching there. Which one wins depends on whether you already have
              an audience.
            </p>
          </section>

          <section>
            <h2>How to read each card</h2>
            <ul>
              <li>
                <strong>Rate and tier buttons:</strong> Many platforms charge different cuts for
                small businesses, subscriptions, marketplace discovery, or specific regions. Hover
                or tap any tier button to see when that rate applies before comparing payouts.
              </li>
              <li>
                <strong>Live payout box:</strong> Type your real product price instead of sticking
                with $100. Fixed per-sale cents barely move the needle on a $150 product, but they
                can eat a huge chunk of a $5 download.
              </li>
              <li>
                <strong>Start and Extra:</strong> Start shows what it costs just to get an account
                or listing live. Extra flags what still gets taken on top of the main cut, such as
                separate card processing, international surcharges, payout fees, or printing.
              </li>
            </ul>
            <p>
              Every record here is checked against official pricing and developer docs, not guesses.
              Use the category picker above to narrow down to your exact niche, or open our{" "}
              <Link href="/kdp-royalty-calculator">KDP royalty calculator</Link> if you want to
              model print book royalties page by page.
            </p>
          </section>

          <section>
            <h2>Questions that come up</h2>
            <Faq
              className="my-6"
              includeSchema={state.index}
              items={[
                {
                  question: "Do the inline card payouts include separate card processing fees?",
                  answer:
                    "The box calculates the platform's main rate, any fixed USD per-sale amount, and unconditional USD minimum or maximum caps. Whenever a platform adds separate card processing, printing, or withdrawal fees on top, we flag that right underneath under Extra.",
                },
                {
                  question: "Why does a 0% platform sometimes cost more than a 5% platform?",
                  answer:
                    "Zero-commission storefronts often require a monthly plan and send card processing through your own payment gateway. When your monthly sales volume is still small, paying a small percentage per sale with no monthly bill can leave you with more money.",
                },
                {
                  question: "Why do some platforms appear in more than one category?",
                  answer:
                    "Several creator and checkout tools cover more than one kind of product, like courses, downloads, and memberships. You only see them once on this main page, while each category page shows every relevant option side by side.",
                },
                {
                  question: "Why do some cards show a pay model instead of a sale box?",
                  answer:
                    "Some platforms charge a flat dollar fee per ticket, pay a fixed royalty per item, or negotiate custom deals instead of taking a set percentage. Rather than inventing a fake percentage, we label how they actually charge.",
                },
              ]}
            />
          </section>
        </Prose>
      </div>
    </Page>
  );
}
