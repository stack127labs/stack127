import { Fragment } from "react";
import { JsonLd } from "@/components/ui/json-ld";
import { titleParts } from "@/lib/pages/text";

/** A stored registry title with its <mark> words highlighted, for PageHeader's `title`. */
export function MarkedTitle({ title }: { title: string }) {
  return titleParts(title).map((part, index) =>
    part.marked ? (
      <mark key={index}>{part.text}</mark>
    ) : (
      <Fragment key={index}>{part.text}</Fragment>
    ),
  );
}

/** Each structured data block from `getRegistryStructuredData`, as its own JSON-LD script. */
export function RegistryJsonLd({ data }: { data: Record<string, unknown>[] }) {
  return data.map((block, index) => <JsonLd data={block} key={index} />);
}
