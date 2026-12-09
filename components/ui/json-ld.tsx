/**
 * Structured data for Google (schema.org JSON-LD). Renders on the server, in
 * the page HTML. `<` is escaped so text in the data can't close the script tag.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
      type="application/ld+json"
    />
  );
}
