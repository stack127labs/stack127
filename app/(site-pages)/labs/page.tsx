import { Page, PageHeader } from "@/components/layout/page";
import { Placeholder } from "@/components/layout/placeholder";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Labs",
  description: "Placeholder for the labs section.",
  path: "/labs",
});

// Layout preview: full-width page (wide tables, charts).
export default function LabsPage() {
  return (
    <Page width="full">
      <PageHeader title="Labs" description="Full-width page." />
      <Placeholder className="h-[480px]" label="full width" />
    </Page>
  );
}
