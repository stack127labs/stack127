import { LayoutGrid } from "@/components/icons";
import { SectionNav } from "@/components/ui/section-nav";
import { ComponentSearch } from "./component-search";
import { componentSearchIndex } from "./search-index";
import { gallerySections } from "./sections";

/** The left menu of the components page: a component search, then the sections. */
export function SectionMenu() {
  return (
    <ComponentSearch entries={componentSearchIndex()}>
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
    </ComponentSearch>
  );
}
