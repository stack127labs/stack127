import type { MDXComponents } from "mdx/types";
import { proseComponents } from "@/components/ui/content";

// Next.js reads this file for every MDX import. Markdown in page content renders with the
// site's components; wrap the MDX in <Prose> for the reading styles.
export function useMDXComponents(components: MDXComponents): MDXComponents {
  return { ...proseComponents, ...components };
}
