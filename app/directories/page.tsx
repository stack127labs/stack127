import { Page, PageHeader } from "@/components/layout/page";
import { Placeholder } from "@/components/layout/placeholder";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Directories",
  description: "Placeholder for the directories section.",
  path: "/directories",
});

// Layout preview: a directory page. Full width, so wide tables fit.
export default function DirectoriesPage() {
  return (
    <Page width="full">
      <PageHeader title="Directories" description="Full-width directory page." />
      <Placeholder className="h-12" label="search and filters" />
      <Placeholder className="mt-4 h-[640px]" label="table" />
    </Page>
  );
}
