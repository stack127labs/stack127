import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Page } from "@/components/layout/page";
import { SelfHostActivitySection } from "@/components/self-host-apps/app-activity-section";
import { AppLogoTile } from "@/components/self-host-apps/app-card";
import { SelfHostAppHeaderCard } from "@/components/self-host-apps/app-header-card";
import { SelfHostHostingDetails } from "@/components/self-host-apps/app-hosting-details";
import { SelfHostInstallSidebar } from "@/components/self-host-apps/install-sidebar";
import { JsonLd } from "@/components/ui/json-ld";
import { RelatedList } from "@/components/ui/related-list";
import { getPublishedPage } from "@/lib/pages/registry";
import { getSelfHostAppDetail } from "@/lib/self-host-apps/detail";
import { formatCategoryInSentence } from "@/lib/self-host-apps/search";
import { absoluteUrl, siteName } from "@/lib/site";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [directoryPage, app] = await Promise.all([
    getPublishedPage("self-host-apps"),
    getSelfHostAppDetail(slug),
  ]);

  if (!directoryPage || !app) {
    return {
      title: "App not found",
      robots: { index: false, follow: false },
    };
  }

  const primaryCategory = app.categories[0]?.name;
  const title = primaryCategory
    ? `${app.name} - Self-hosted ${formatCategoryInSentence(primaryCategory)} app`
    : `${app.name} - Self-hosted app`;
  const description =
    app.summary || `Self-hosting details, install options, and repository stats for ${app.name}.`;
  const canonical = absoluteUrl(`/apps/${app.slug}`);

  return {
    title,
    description,
    alternates: { canonical },
    // Start all individual app pages as noindex until Teja decides to index them.
    robots: { index: false, follow: true },
    openGraph: {
      title: `${title} | ${siteName}`,
      description,
      url: canonical,
      type: "website",
    },
  };
}

export default async function SelfHostAppDetailPage({ params }: Props) {
  const { slug } = await params;
  const [directoryPage, app] = await Promise.all([
    getPublishedPage("self-host-apps"),
    getSelfHostAppDetail(slug),
  ]);

  if (!directoryPage || !app) notFound();

  const path = `/apps/${app.slug}`;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: app.name,
    description: app.summary || undefined,
    url: absoluteUrl(path),
    applicationCategory: app.categories[0]?.name ?? "Self-Hosted Application",
    operatingSystem: "Linux, Docker",
    ...(app.releaseVersion ? { softwareVersion: app.releaseVersion } : {}),
    ...(app.sourceCodeUrl ? { sameAs: app.sourceCodeUrl } : {}),
    ...(app.websiteUrl ? { mainEntityOfPage: app.websiteUrl } : {}),
    ...(app.pricingModel === "free"
      ? {
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
          },
        }
      : {}),
  };

  const hasInstallSidebar = app.installOptions.length > 0 || Boolean(app.dockerImage);

  return (
    <Page width="full">
      <JsonLd data={structuredData} />
      <SelfHostAppHeaderCard app={app} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 border-t border-line pt-8 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-12">
        <div className="flex min-w-0 flex-col gap-10">
          <SelfHostHostingDetails app={app} />
          <SelfHostActivitySection app={app} />
        </div>
        <aside className="lg:sticky lg:top-8 lg:self-start">
          <SelfHostInstallSidebar
            catalogVersions={app.catalogVersions}
            dockerImage={app.dockerImage}
            dockerPullCount={app.dockerPullCount}
            options={app.installOptions}
            unraidDownloads={app.unraidDownloads}
          />
          {app.similarApps.length > 0 ? (
            <RelatedList
              className={hasInstallSidebar ? "mt-6 border-t border-line pt-5" : undefined}
              links={app.similarApps.map((item) => ({
                label: item.name,
                href: `/apps/${item.slug}`,
                icon: <AppLogoTile name={item.name} size="xs" src={item.iconUrl} />,
              }))}
              title="Similar apps"
            />
          ) : null}
        </aside>
      </div>
    </Page>
  );
}
