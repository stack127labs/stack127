import { Page, PageHeader } from "@/components/layout/page";
import { Placeholder } from "@/components/layout/placeholder";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "About",
  description: "Placeholder for the about page.",
  path: "/about",
});

// Layout preview: narrow reading column (articles, about, legal).
export default function AboutPage() {
  return (
    <Page width="prose">
      <PageHeader title="About" description="Narrow reading page." />
      <div className="space-y-4">
        <Placeholder className="h-24" label="paragraph" />
        <Placeholder className="h-40" label="paragraph" />
        <Placeholder className="h-24" label="paragraph" />
      </div>
    </Page>
  );
}
