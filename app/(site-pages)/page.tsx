import { Page, PageHeader } from "@/components/layout/page";
import { Placeholder } from "@/components/layout/placeholder";
import { requireSitePage, sitePageMetadata } from "@/lib/metadata";
import { siteDescription } from "@/lib/site";

export function generateMetadata() {
  return sitePageMetadata({ description: siteDescription, path: "/" });
}

// Layout preview: standard 1160px page.
export default async function HomePage() {
  await requireSitePage("/");
  return (
    <Page>
      <PageHeader title="stack127" description={siteDescription} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Placeholder className="h-36" label="block" />
        <Placeholder className="h-36" label="block" />
        <Placeholder className="h-36" label="block" />
      </div>
      <Placeholder className="mt-4 h-72" label="content" />
    </Page>
  );
}
