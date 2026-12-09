import { Page, PageHeader } from "@/components/layout/page";
import { Placeholder } from "@/components/layout/placeholder";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Sample tool",
  description: "Placeholder for a single tool page.",
  path: "/sample-tool",
});

// Layout preview: one tool page. Full width, like stack127's tool pages at
// /<tool-slug>. The tool itself first, then short notes in a reading column.
export default function SampleToolPage() {
  return (
    <Page width="full">
      <PageHeader title="Sample tool" description="Full-width tool page." />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Placeholder className="h-80" label="input" />
        <Placeholder className="h-80" label="result" />
      </div>
      <div className="mt-12 max-w-prose space-y-4">
        <Placeholder className="h-24" label="how it works" />
        <Placeholder className="h-24" label="faq" />
      </div>
    </Page>
  );
}
