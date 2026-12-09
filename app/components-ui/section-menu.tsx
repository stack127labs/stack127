import { LayoutGrid } from "@/components/icons";
import { SectionNav } from "@/components/ui/section-nav";
import { gallerySections } from "./sections";

/** The left menu of the components page. */
export function SectionMenu() {
  return (
    <SectionNav
      groups={[
        {
          items: [
            {
              href: "/components-ui",
              label: "All components",
              icon: <LayoutGrid strokeWidth={1.75} />,
            },
            ...gallerySections.map((section) => ({
              href: `/components-ui/${section.slug}`,
              label: section.label,
              icon: <section.icon strokeWidth={1.75} />,
            })),
          ],
        },
      ]}
      label="Components"
    />
  );
}
