import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { exampleId } from "./gallery";
import { gallerySections } from "./sections";

export type SearchEntry = {
  /** The component name, e.g. "BarList". */
  name: string;
  /** The title of the example that shows it, e.g. "Bar list and columns". */
  title: string;
  /** The section's label, e.g. "Charts". */
  section: string;
  href: string;
};

type FoundExample = { slug: string; title: string; components: string[] };

/** Reads every <Example title=… components={[…]}> in examples/*.tsx. */
function readExamples(): FoundExample[] {
  const dir = path.join(process.cwd(), "app/components-ui/examples");
  const found: FoundExample[] = [];
  for (const file of readdirSync(dir).sort()) {
    if (!file.endsWith(".tsx")) continue;
    const source = readFileSync(path.join(dir, file), "utf8");
    // Each piece runs from one <Example to the next; its attributes come first.
    for (const piece of source.split(/<Example\b/).slice(1)) {
      const rawTitle = piece.match(/\btitle=(?:"([^"]*)"|\{["`]([^"`]*)["`]\})/);
      const rawComponents = piece.match(/\bcomponents=\{\[([^\]]*)\]\}/);
      if (!rawTitle || !rawComponents) continue;
      const title = (rawTitle[1] ?? rawTitle[2] ?? "")
        .replace(/\$\{[^}]*\}/g, "")
        .replace(/\s*\(\s*\)/g, "")
        .trim();
      const components = [...rawComponents[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
      // The file names its section (charts.tsx); a file that is part of a
      // section (forms-more.tsx) goes where its first component is listed.
      const base = file.replace(/\.tsx$/, "");
      const section =
        gallerySections.find((item) => item.slug === base) ??
        gallerySections.find((item) => item.components.includes(components[0]));
      if (section) found.push({ slug: section.slug, title, components });
    }
  }
  return found;
}

/**
 * Every component with each example that shows it, in the menu's order. Built
 * from sections.ts and the example titles, so there is no second list to keep.
 */
export function componentSearchIndex(): SearchEntry[] {
  const examples = readExamples();
  const entries: SearchEntry[] = [];
  for (const section of gallerySections) {
    const inSection = examples.filter((example) => example.slug === section.slug);
    const names = [
      ...section.components,
      ...inSection.flatMap((example) => example.components),
    ].filter((name, index, all) => all.indexOf(name) === index);
    for (const name of names) {
      const shown = inSection.filter((example) => example.components.includes(name));
      if (shown.length === 0) {
        if (section.components.includes(name)) {
          entries.push({
            name,
            title: "",
            section: section.label,
            href: `/components-ui/${section.slug}`,
          });
        }
        continue;
      }
      for (const example of shown) {
        entries.push({
          name,
          title: example.title,
          section: section.label,
          href: `/components-ui/${section.slug}#${exampleId(example.title)}`,
        });
      }
    }
  }
  return entries;
}
