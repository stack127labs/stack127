/** A title like "Top <mark>Ad Networks</mark>" split into plain and marked parts. */
export function titleParts(title: string) {
  return title
    .split(/(<mark>[\s\S]*?<\/mark>)/g)
    .filter(Boolean)
    .map((text) => ({
      text: text.replace(/^<mark>|<\/mark>$/g, ""),
      marked: text.startsWith("<mark>"),
    }));
}
