import type { ReactNode } from "react";
import { CodeBlock } from "@/components/ui/code-block";

/**
 * One example on the components page: a plain title, the components it shows
 * and their file, the working demo, and optionally the code to write.
 */
export function Example({
  title,
  components,
  source,
  note,
  usage,
  children,
}: {
  title: string;
  components: string[];
  /** The file the components live in, e.g. "components/ui/button.tsx". */
  source: string;
  note?: ReactNode;
  usage?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 border-t border-line pt-8 first:border-t-0 first:pt-0">
      <div>
        <h2 className="text-lg">{title}</h2>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          {components.map((name) => (
            <code className="rounded-sm bg-surface-2 px-1.5 py-0.5 text-fg" key={name}>
              {name}
            </code>
          ))}
          <span className="font-mono text-faint">{source}</span>
        </p>
        {note ? <p className="mt-2 max-w-prose text-sm text-muted">{note}</p> : null}
      </div>
      <div className="rounded-lg border border-line p-5 md:p-6">{children}</div>
      {usage ? <CodeBlock code={usage} language="tsx" title="Usage" /> : null}
    </section>
  );
}
