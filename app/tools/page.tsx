import Link from "next/link";
import { Page, PageHeader } from "@/components/layout/page";
import { Placeholder } from "@/components/layout/placeholder";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Tools",
  description: "Placeholder for the tools section.",
  path: "/tools",
});

// Layout preview: the tool catalog, a standard page with a grid of cards.
// Every card opens the sample tool page for now.
export default function ToolsPage() {
  return (
    <Page>
      <PageHeader title="Tools" description="Catalog page with a card grid." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 9 }, (_, i) => (
          <Link
            className="rounded-md transition-opacity hover:opacity-80"
            href="/sample-tool"
            key={i}
          >
            <Placeholder className="h-32" label="tool card" />
          </Link>
        ))}
      </div>
    </Page>
  );
}
