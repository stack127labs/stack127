import Link from "next/link";
import { siteSpotLaunchDirectoriesArt } from "@/art/site--spot-launch-directories";
import { Megaphone } from "@/components/icons";
import { LaunchDirectoryBrowser } from "@/components/launch-directories/launch-directory-browser";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { Faq, Prose } from "@/components/ui/content";
import { PageMeta } from "@/components/ui/page-parts";
import { getLaunchDirectoryCatalog } from "@/lib/launch-directories/data";
import { LAUNCH_BASE_PATH, LAUNCH_LIST_PATH } from "@/lib/launch-directories/groups";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { launchDirectoriesCopy, launchDirectoriesCrumb } from "../copy";

const numberFormat = new Intl.NumberFormat("en-US");

export async function generateMetadata() {
  const [state, catalog] = await Promise.all([
    getPublicationState(LAUNCH_BASE_PATH),
    getLaunchDirectoryCatalog(),
  ]);
  return registryPageMetadata(state, launchDirectoriesCopy(catalog.directories.length));
}

export default async function LaunchDirectoriesPage() {
  const [state, catalog] = await Promise.all([
    requirePageState(LAUNCH_BASE_PATH),
    getLaunchDirectoryCatalog(),
  ]);

  const total = catalog.directories.length;
  const freeCount = catalog.directories.filter(
    (dir) => dir.costKind === "free" || dir.costKind === "free_and_paid",
  ).length;
  const dofollowCount = catalog.directories.filter((dir) => dir.linkTypeKind === "dofollow").length;
  const copy = launchDirectoriesCopy(total);
  const updated = updatedDate(state, catalog.updatedAt);

  const structuredData = pageStructuredData(state, copy, {
    updated,
    crumbs: [launchDirectoriesCrumb],
  });

  const metaItems = [
    <span key="total">{numberFormat.format(total)} directories</span>,
    <span key="free">{numberFormat.format(freeCount)} with free option</span>,
    <span key="dofollow">{numberFormat.format(dofollowCount)} dofollow</span>,
  ];

  return (
    <>
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        art={siteSpotLaunchDirectoriesArt}
        below={<PageMeta items={metaItems} updated={updated} />}
        description="Checked for pricing, link type, Domain Rating, and traffic. Click Add on any row to build your own launch checklist."
        icon={<Megaphone aria-hidden strokeWidth={2.2} />}
        title={<MarkedTitle title={copy.h1} />}
      />

      <LaunchDirectoryBrowser
        directories={catalog.directories}
        label="All launch directories"
        route={LAUNCH_BASE_PATH}
      />

      <div className="mt-14 border-t border-line pt-10">
        <Prose>
          <section>
            <h2>How to use this directory on launch week</h2>
            <p>
              Most launch directory lists dump hundreds of broken links into a giant spreadsheet and
              leave you to figure out which ones charge, which ones are nofollow, and which ones
              actually rank. We check each directory&apos;s submit page, pricing, link type, and
              traffic tier so you can spend launch week submitting where it counts.
            </p>
            <p>
              Start with a focused collection in the sidebar like{" "}
              <Link href="/launch-directories/collections/free-dofollow">Free &amp; dofollow</Link>{" "}
              or{" "}
              <Link href="/launch-directories/collections/before-you-launch">
                Before you launch
              </Link>
              , click <strong>Add</strong> beside the sites that fit your product, then open{" "}
              <Link href={LAUNCH_LIST_PATH}>My Launch List</Link> to apply, check off sent
              submissions, or copy a ready-to-paste prompt for an AI agent.
            </p>
          </section>

          <section>
            <h2>What each column tells you</h2>
            <ul>
              <li>
                <strong>Cost:</strong> Whether there is a free listing path, a free tier with paid
                upgrades, or a paid-only submit fee.
              </li>
              <li>
                <strong>Link:</strong> What kind of link a live listing gives back to your site
                (dofollow, nofollow, UGC, or varies by plan), checked against real listing pages.
              </li>
              <li>
                <strong>DR and Traffic:</strong> Ahrefs Domain Rating and broad Tranco traffic tier,
                so you can separate active high-authority sites from quiet starter boards.
              </li>
            </ul>
          </section>

          <section>
            <h2>Questions that come up</h2>
            <Faq
              className="my-6"
              includeSchema={state.index}
              items={[
                {
                  question: "Where is My Launch List saved?",
                  answer:
                    "It stays right in your browser (localStorage) with no account required. Your added directories and checked-off items stay saved between visits on the same device.",
                },
                {
                  question: "What does Copy for AI agent include?",
                  answer:
                    "It copies step-by-step submission instructions along with every directory you added, including submit URLs, cost, link type, DR, and known review waits, so you can paste it into Claude, ChatGPT, or a browser agent.",
                },
                {
                  question: "Why do some directories show Not stated or Unknown?",
                  answer:
                    "When a site hides its pricing behind a login or we could not confirm its link attribute on a public listing page, we mark it plainly instead of guessing.",
                },
                {
                  question: "Can one directory appear in multiple collections and categories?",
                  answer:
                    "Yes. Collections group directories by practical launch traits like free and dofollow or high DR, while categories group by product type, so a directory can appear wherever it genuinely fits.",
                },
              ]}
            />
          </section>
        </Prose>
      </div>
    </>
  );
}
