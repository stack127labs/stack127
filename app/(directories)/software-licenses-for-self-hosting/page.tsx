import Link from "next/link";
import { siteSpotLicensesArt } from "@/art/site--spot-licenses";
import { softwareLicensesForSelfHostingLicenseFamiliesArt } from "@/art/software-licenses-for-self-hosting--license-families";
import { Shield } from "@/components/icons";
import { Page, PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { MarkerArt } from "@/components/ui/art";
import { StackBars } from "@/components/ui/bars";
import { Faq, Prose } from "@/components/ui/content";
import { PageMeta } from "@/components/ui/page-parts";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { getSoftwareLicenseStats } from "@/lib/software-licenses/counts";
import { softwareLicenses } from "@/lib/software-licenses/data";
import { softwareLicensesCopy, softwareLicensesCrumb, softwareLicensesPath } from "./copy";
import { LicenseDirectory } from "./license-directory";

const numberFormat = new Intl.NumberFormat("en-US");

export async function generateMetadata() {
  const [state, stats] = await Promise.all([
    getPublicationState(softwareLicensesPath),
    getSoftwareLicenseStats(),
  ]);
  return registryPageMetadata(state, softwareLicensesCopy(stats.totalApps));
}

export default async function SoftwareLicensesPage() {
  const [state, stats] = await Promise.all([
    requirePageState(softwareLicensesPath),
    getSoftwareLicenseStats(),
  ]);
  const copy = softwareLicensesCopy(stats.totalApps);
  const updated = updatedDate(state, stats.updatedAt);
  const structuredData = pageStructuredData(state, copy, {
    updated,
    crumbs: [softwareLicensesCrumb],
  });

  const permissiveCount = stats.families.find((family) => family.id === "permissive")?.count ?? 0;
  const copyleftCount = stats.families.find((family) => family.id === "copyleft")?.count ?? 0;
  const noLicenseCount = stats.byLicenseId["no-license-declared"] ?? 0;
  const metaItems = [
    <span key="licenses">{softwareLicenses.length} licenses</span>,
    ...(stats.totalApps > 0
      ? [<span key="apps">{numberFormat.format(stats.totalApps)} self-hosted apps</span>]
      : []),
  ];

  return (
    <Page>
      <RegistryJsonLd data={structuredData} />
      <PageHeader
        art={siteSpotLicensesArt}
        below={<PageMeta items={metaItems} updated={updated} />}
        description="Compare the licenses behind self-hosted software. Check what you can run at home, use at work, offer as a service, or pick for an app you are building."
        icon={<Shield aria-hidden strokeWidth={2.2} />}
        title={<MarkedTitle title={copy.h1} />}
      />

      <LicenseDirectory byLicenseId={stats.byLicenseId} totalApps={stats.totalApps} />

      {stats.families.length > 0 ? (
        <section
          aria-labelledby="license-breakdown"
          className="mt-14 max-w-prose border-t border-line pt-12"
        >
          <h2 className="mb-2 text-xl" id="license-breakdown">
            How licenses divide across {numberFormat.format(stats.totalApps)} self-hosted apps
          </h2>
          <p className="mb-5 text-sm leading-relaxed text-muted">
            Live data from our{" "}
            <Link
              className="text-fg underline decoration-line-strong underline-offset-3 transition-colors hover:text-accent-text hover:decoration-current"
              href="/self-host-apps"
              prefetch={false}
            >
              self-hosted apps directory
            </Link>
            : across all{" "}
            <strong className="tabular font-semibold text-fg">
              {numberFormat.format(stats.totalApps)}
            </strong>{" "}
            published apps we track today,{" "}
            <strong className="tabular font-semibold text-fg">
              {numberFormat.format(permissiveCount)}
            </strong>{" "}
            use permissive licenses,{" "}
            <strong className="tabular font-semibold text-fg">
              {numberFormat.format(copyleftCount)}
            </strong>{" "}
            use copyleft licenses, and{" "}
            <strong className="tabular font-semibold text-fg">
              {numberFormat.format(noLicenseCount)}
            </strong>{" "}
            have no license declared at all.
          </p>
          <StackBars
            label={`License family breakdown across ${numberFormat.format(stats.totalApps)} self-hosted apps`}
            rows={[{ label: "", values: stats.families.map((family) => family.count) }]}
            series={stats.families.map((family) => ({
              label: family.label,
              muted: family.muted,
            }))}
          />
        </section>
      ) : null}

      <Prose className="mt-14 border-t border-line pt-12">
        <section>
          <h2>How the four main license families work</h2>
          <p>
            Almost every software license you will run into falls into four buckets: permissive,
            weak copyleft, strong or network copyleft, and source-available. The real difference
            between them is simple: what you have to share back, and what action triggers that duty.
          </p>
          <MarkerArt
            caption="How the four main license families compare on sharing code edits and offering hosted SaaS."
            className="my-6"
            svg={softwareLicensesForSelfHostingLicenseFamiliesArt}
          />
          <p>
            If you are just running an unmodified Docker image on your home server, the first three
            families feel identical day to day. The differences start to matter when you run an app
            at work, modify the code, ship it inside another product, or host it for paying users.
          </p>
        </section>

        <section>
          <h2>When copyleft actually triggers (and when it does not)</h2>
          <p>
            The biggest myth in self-hosting is that GPL or AGPL stops you from running an app at
            work or modifying it privately. It does not. Under GPL-2.0 and GPL-3.0, source sharing
            only triggers when you distribute copies or builds to other people. Private edits on
            your own server stay private.
          </p>
          <p>
            AGPL-3.0 adds one extra rule: if you modify the app and let users interact with it over
            a network (including employees or family, not just public customers), you have to offer
            them the modified source. Even under AGPL, running the official untouched release for
            your family or your company triggers nothing at all.
          </p>
        </section>

        <section>
          <h2>Open source vs source-available, and the no-license trap</h2>
          <p>
            Seeing code on GitHub does not automatically mean it is open source. Licenses like
            SSPL-1.0, Elastic-2.0, BUSL-1.1, FSL, and Sustainable Use let you read the code and
            usually self-host it for yourself, while restricting managed hosting or competing
            products. That puts them in the source-available camp instead of OSI-approved open
            source.
          </p>
          <p>
            Even more common is a public repo with no LICENSE file at all. Under copyright law, no
            license means all rights reserved: nobody has legal permission to copy, modify, or
            deploy it until the author adds one. If you publish a self-hosted tool, adding a LICENSE
            file on day one removes that doubt immediately.
          </p>
        </section>

        <section>
          <h2>Picking a license for a self-hosted app you are building</h2>
          <p>
            If you are choosing a license for your own project, most self-hosted creators land on
            one of four clear paths:
          </p>
          <ul>
            <li>
              <strong>MIT or Apache-2.0</strong> if you want maximum adoption and fast company
              approval, and you do not mind a cloud host selling your app as a service.
            </li>
            <li>
              <strong>MPL-2.0</strong> if you want bug fixes to your files shared back without
              scaring away teams embedding your code in bigger products.
            </li>
            <li>
              <strong>AGPL-3.0</strong> if you want true OSI open source that stays free for
              self-hosters while stopping hosted SaaS clones from hiding their changes. Many
              creators pair AGPL-3.0 with a paid commercial license for enterprises.
            </li>
            <li>
              <strong>FSL or BUSL-1.1</strong> if you want a strict commercial shield against
              competing hosted products. FSL converts to MIT or Apache-2.0 after 2 years, while
              BUSL-1.1 converts to a GPL-2.0-or-later compatible license chosen by the author within
              4 years at most.
            </li>
          </ul>
          <p>
            Still setting up your first server? Our{" "}
            <Link href="/self-hosting-for-beginners">self-hosting for beginners course</Link> walks
            through Docker, backups, and safe access step by step.
          </p>
        </section>

        <section>
          <h2>Questions that come up</h2>
          <Faq
            className="my-6"
            includeSchema={state.index}
            items={[
              {
                question: "Can I self-host an AGPL-3.0 app at home or at my company?",
                answer:
                  "Yes. Running an unmodified AGPL-3.0 app for yourself, your family, or your company triggers no source-sharing obligation. The network rule only kicks in when you modify the software and let users interact with that modified version over a network.",
              },
              {
                question: "Is source-available software free to self-host?",
                answer:
                  "Usually for personal and internal use, yes, though every license draws the line differently. Licenses like Elastic-2.0 and Sustainable Use allow internal hosting while blocking paid SaaS resale. For BUSL-1.1, always check the project's Additional Use Grant.",
              },
              {
                question: "What happens if a GitHub repository has no LICENSE file?",
                answer:
                  "Default copyright applies, which means all rights are reserved. Even if the code is public on GitHub, you do not have legal permission to run it in production, fork it, or redistribute it until the author adds a license or gives written permission.",
              },
              {
                question: "Which license should I pick for my own self-hosted app?",
                answer:
                  "Pick MIT or Apache-2.0 for maximum adoption with zero friction, AGPL-3.0 for open source that stops closed SaaS forks, or FSL if you want a 2-year non-compete shield that automatically converts to MIT or Apache-2.0.",
              },
            ]}
          />
        </section>

        <p className="border-t border-line pt-4 text-xs text-muted">
          This page is a practical guide, not legal advice. When money, customer hosting, or a
          commercial product are on the line, read the project&apos;s LICENSE file and check with a
          lawyer if needed.
        </p>
      </Prose>
    </Page>
  );
}
