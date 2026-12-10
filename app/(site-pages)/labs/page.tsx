import { Page, PageHeader } from "@/components/layout/page";
import { Placeholder } from "@/components/layout/placeholder";
import { requireSitePage, sitePageMetadata } from "@/lib/metadata";

export function generateMetadata() {
  return sitePageMetadata({
    title: "Labs",
    description: "Placeholder for the labs section.",
    path: "/labs",
  });
}

// Layout preview: full-width page (wide tables, charts).
export default async function LabsPage() {
  await requireSitePage("/labs");
  return (
    <Page width="full">
      <PageHeader title="Labs" description="Full-width page." />
      <Placeholder className="h-[480px]" label="full width" />
    </Page>
  );
}
