import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page";
import { LinkCard } from "@/components/ui/link-card";
import { gallerySections } from "./sections";

export default function ComponentsPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  const total = gallerySections.reduce((count, section) => count + section.components.length, 0);
  return (
    <>
      <PageHeader
        description={`${total} shared components, grouped by what they do. Dev server only.`}
        title="Components"
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {gallerySections.map((section) => (
          <LinkCard
            count={{
              value: section.components.length,
              label: section.components.length === 1 ? "component" : "components",
            }}
            description={section.description}
            href={`/components-ui/${section.slug}`}
            icon={<section.icon strokeWidth={1.75} />}
            key={section.slug}
            title={section.label}
          />
        ))}
      </div>
    </>
  );
}
