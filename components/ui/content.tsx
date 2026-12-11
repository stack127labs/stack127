import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { CircleAlert, Info, Lightbulb, TriangleAlert } from "@/components/icons";
import { JsonLd } from "./json-ld";
import { cx } from "./styles";

/**
 * Reading text: headings, paragraphs, lists, links, quotes, inline code,
 * tables and images, with even spacing between them. Wrap Markdown/MDX output
 * or hand-written article text in it. Styles live in globals.css (.prose).
 */
export function Prose({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("prose", className)}>{children}</div>;
}

/**
 * A table inside Prose that scrolls sideways when it is wider than the
 * column. Map Markdown/MDX tables to it (`proseComponents`).
 */
export function ProseTable(props: ComponentProps<"table">) {
  return (
    <div className="table-frame">
      <table {...props} />
    </div>
  );
}

/** A link in reading text. Site paths use client navigation; other links are plain. */
export function ProseLink({ href = "", children, ...props }: ComponentProps<"a">) {
  return href.startsWith("/") ? (
    <Link href={href} {...props}>
      {children}
    </Link>
  ) : (
    <a href={href} {...props}>
      {children}
    </a>
  );
}

type BlockProps = { title?: ReactNode; children: ReactNode };

/**
 * Markdown and MDX output mapped to the site's components. mdx-components.tsx passes it to
 * every MDX file, so content can also write <Note>, <Tip>, <Warning> and <Important>.
 */
export const proseComponents = {
  a: ProseLink,
  table: ProseTable,
  Note: (props: BlockProps) => <Callout tone="note" {...props} />,
  Tip: (props: BlockProps) => <Callout tone="tip" {...props} />,
  Warning: (props: BlockProps) => <Callout tone="warning" {...props} />,
  Important: (props: BlockProps) => <Callout tone="danger" {...props} />,
};

export type CalloutTone = "note" | "tip" | "warning" | "danger";

const callouts: Record<CalloutTone, { Icon: typeof Info; color: string; label: string }> = {
  note: { Icon: Info, color: "text-muted", label: "Note" },
  tip: { Icon: Lightbulb, color: "text-accent-text", label: "Tip" },
  warning: { Icon: TriangleAlert, color: "text-warning", label: "Warning" },
  danger: { Icon: CircleAlert, color: "text-danger", label: "Important" },
};

/** A note, tip or warning set apart from the text. Keep it to a few lines. */
export function Callout({
  tone = "note",
  title,
  children,
  className,
}: {
  tone?: CalloutTone;
  /** Defaults to "Note", "Tip", "Warning" or "Important". */
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const { Icon, color, label } = callouts[tone];
  return (
    <aside
      className={cx("flex gap-3 rounded-md border border-line bg-surface px-4 py-3", className)}
    >
      <Icon aria-hidden className={cx("mt-0.5 size-4.5 shrink-0", color)} />
      <div className="min-w-0 text-[0.9375rem]">
        <p className={cx("font-semibold", color === "text-muted" ? "text-fg" : color)}>
          {title ?? label}
        </p>
        <div className="mt-0.5 text-muted [&_a]:text-accent-text [&_a]:underline [&_a]:underline-offset-3">
          {children}
        </div>
      </div>
    </aside>
  );
}

export type FaqItem = {
  question: string;
  answer: ReactNode;
  /** The answer as plain text, for Google. Needed when `answer` is not a string. */
  answerText?: string;
};

/** Questions and answers, each one opens on click. Adds FAQ structured data for Google when `includeSchema` is true. */
export function Faq({
  items,
  className,
  includeSchema = true,
}: {
  items: FaqItem[];
  className?: string;
  includeSchema?: boolean;
}) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items
      .filter((item) => item.answerText ?? typeof item.answer === "string")
      .map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answerText ?? String(item.answer) },
      })),
  };
  return (
    <div className={cx("divide-y divide-line border-y border-line", className)}>
      {items.map((item) => (
        <details className="group" key={item.question}>
          <summary
            className={cx(
              "flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 text-[0.9375rem] font-medium",
              "hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent-text [&::-webkit-details-marker]:hidden",
            )}
          >
            {item.question}
            <span
              aria-hidden
              className="relative size-3 shrink-0 before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-current after:absolute after:inset-y-0 after:left-1/2 after:w-px after:bg-current after:transition-transform group-open:after:scale-y-0"
            />
          </summary>
          <div className="pb-4 text-[0.9375rem] text-muted">{item.answer}</div>
        </details>
      ))}
      {includeSchema && schema.mainEntity.length ? <JsonLd data={schema} /> : null}
    </div>
  );
}
