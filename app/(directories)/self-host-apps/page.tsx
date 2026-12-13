import Link from "next/link";
import { siteSpotSelfHostAppsArt } from "@/art/site--spot-self-host-apps";
import { Server } from "@/components/icons";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { SelfHostCategoryGrid } from "@/components/self-host-apps/category-grid";
import { SelfHostDirectoryBrowser } from "@/components/self-host-apps/directory-browser";
import { Faq, Prose } from "@/components/ui/content";
import { PageMeta } from "@/components/ui/page-parts";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { getPublishedSelfHostCategories, getSelfHostAppCatalog } from "@/lib/self-host-apps/data";
import { defaultSelfHostAppsSearchParams, selectSelfHostApps } from "@/lib/self-host-apps/search";
import { selfHostAppsCopy, selfHostAppsCrumb, selfHostAppsPath } from "./copy";

const numberFormat = new Intl.NumberFormat("en-US");

export async function generateMetadata() {
  const [state, catalog] = await Promise.all([
    getPublicationState(selfHostAppsPath),
    getSelfHostAppCatalog(),
  ]);
  return registryPageMetadata(state, selfHostAppsCopy(catalog.apps.length));
}

export default async function SelfHostAppsPage() {
  const [state, catalog, publishedCategories] = await Promise.all([
    requirePageState(selfHostAppsPath),
    getSelfHostAppCatalog(),
    getPublishedSelfHostCategories(),
  ]);

  const totalApps = catalog.apps.length;
  const copy = selfHostAppsCopy(totalApps);
  const updated = updatedDate(state, catalog.updatedAt);
  const referenceDate = catalog.updatedAt ?? new Date().toISOString();
  const initial = selectSelfHostApps(
    catalog.apps,
    defaultSelfHostAppsSearchParams(),
    referenceDate,
  );

  const structuredData = pageStructuredData(state, copy, {
    updated,
    crumbs: [selfHostAppsCrumb],
  });

  const metaItems = [
    ...(totalApps > 0 ? [<span key="apps">{numberFormat.format(totalApps)} apps</span>] : []),
    ...(publishedCategories.length > 0
      ? [<span key="cats">{publishedCategories.length} categories</span>]
      : []),
  ];

  const publishedCategorySlugs = publishedCategories.map((cat) => cat.slug);

  return (
    <Page width="full">
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        art={siteSpotSelfHostAppsArt}
        below={<PageMeta items={metaItems} updated={updated} />}
        description="Compare RAM needs, Docker and homelab install methods, GitHub activity, database requirements, and software licenses before you deploy."
        icon={<Server aria-hidden strokeWidth={2.2} />}
        title={<MarkedTitle title={copy.h1} />}
      />

      <SelfHostDirectoryBrowser
        initial={initial}
        key="all"
        publishedCategories={publishedCategorySlugs}
        route={selfHostAppsPath}
      />

      <SelfHostCategoryGrid categories={publishedCategories} totalApps={totalApps} />

      <div className="mt-14 border-t border-line pt-12">
        <Prose>
          <section>
            <h2>What to check before deploying a self-hosted app</h2>
            <p>
              Picking a self-hosted tool is rarely just about features. You are the one keeping it
              updated, backed up, and running on your own hardware. Every card in this directory
              puts four practical checks up front: whether the project is actively maintained,
              roughly how much RAM and storage it expects, whether it needs a separate database, and
              how it is licensed.
            </p>
            <p>
              Need to check if several apps will fit on one mini PC or VPS together? Plug them into
              our{" "}
              <Link href="/self-hosted-app-resource-planner">self-hosted app resource planner</Link>{" "}
              to add up RAM and storage before you buy hardware.
            </p>
          </section>

          <section>
            <h2>How we track activity, resources, and licenses</h2>
            <ul>
              <li>
                <strong>Development activity:</strong> We pull latest releases, recent commits,
                archived flags, and star counts directly from public GitHub repositories so you can
                spot stale or archived projects before committing your data to them.
              </li>
              <li>
                <strong>RAM and storage estimates:</strong> Ranges combine published project
                requirements with single-node baseline estimates. Media servers and AI tools scale
                with your library and active users, so treat ranges as a starting point.
              </li>
              <li>
                <strong>Open source vs source-available:</strong> Licenses like MIT, Apache-2.0,
                GPL, and AGPL are OSI-approved open source. Source-available licenses like BUSL-1.1
                and Sustainable Use are labeled clearly on each card. See our{" "}
                <Link href="/software-licenses-for-self-hosting">
                  software licenses for self-hosting guide
                </Link>{" "}
                for what each one allows at home and at work.
              </li>
            </ul>
            <p>
              New to running your own server? Start with our free{" "}
              <Link href="/self-hosting-for-beginners">self-hosting for beginners course</Link> for
              step-by-step Docker, backup, and remote access setup.
            </p>
          </section>

          <section>
            <h2>Questions that come up</h2>
            <Faq
              className="my-6"
              includeSchema={state.index}
              items={[
                {
                  question: "How do I find apps that run on a low-RAM server or Raspberry Pi?",
                  answer:
                    "Open the Filters drawer and pick a RAM ceiling like <512 MB or <1 GB, then turn on No external database needed. You can also switch the sort order to Lowest RAM.",
                },
                {
                  question: "Why do some licenses show (Source-available) in brackets?",
                  answer:
                    "Source-available apps let you view the code and usually self-host for personal or internal use, but they restrict commercial resale or competing hosted services outside the OSI open-source definition.",
                },
                {
                  question: "Are the GitHub star counts and release dates live?",
                  answer:
                    "They are synced from public repositories on a regular schedule and refreshed here whenever the catalog updates, rather than hitting GitHub on every page load.",
                },
                {
                  question: "Do I have to use Docker to self-host these apps?",
                  answer:
                    "No, though Docker and Docker Compose are the most common ways to install them. Open Filters to narrow by Unraid, TrueNAS SCALE, Umbrel, YunoHost, CasaOS, Kubernetes, or native installs.",
                },
              ]}
            />
          </section>
        </Prose>
      </div>
    </Page>
  );
}
