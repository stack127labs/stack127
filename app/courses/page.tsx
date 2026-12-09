import { PageHeader, PageWithNav } from "@/components/layout/page";
import { Placeholder } from "@/components/layout/placeholder";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Courses",
  description: "Placeholder for the courses section.",
  path: "/courses",
});

// Layout preview: a left section menu (lessons) beside the content.
export default function CoursesPage() {
  return (
    <PageWithNav
      header={<PageHeader title="Courses" description="Page with a section menu." />}
      nav={<Placeholder className="h-72" label="section menu" />}
    >
      <Placeholder className="h-[560px]" label="lesson" />
    </PageWithNav>
  );
}
