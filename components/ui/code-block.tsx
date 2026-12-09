import type { ReactNode } from "react";
import { ActionButton } from "./action-button";
import { cx } from "./styles";

/**
 * Code or raw output with a copy button. `title` names it (a file name or "Output");
 * `wrap` breaks long lines instead of scrolling sideways (logs, raw records).
 */
export function CodeBlock({
  code,
  title,
  language,
  wrap,
  maxHeight,
  className,
}: {
  code: string;
  title?: ReactNode;
  /** Shown on the right of the bar, e.g. "bash", "yaml". */
  language?: string;
  wrap?: boolean;
  /** Scroll inside the block past this height, e.g. "24rem". */
  maxHeight?: string;
  className?: string;
}) {
  return (
    <figure className={cx("overflow-hidden rounded-md border border-line bg-surface", className)}>
      <figcaption className="flex h-10 items-center justify-between gap-3 border-b border-line pr-1.5 pl-3">
        <span className="min-w-0 truncate font-mono text-xs text-muted">
          {title ?? language ?? "Code"}
        </span>
        <span className="flex items-center gap-2">
          {title && language ? (
            <span className="font-mono text-[0.6875rem] text-faint uppercase">{language}</span>
          ) : null}
          <ActionButton kind="copy" size="sm" text={code} variant="ghost" />
        </span>
      </figcaption>
      <pre
        className={cx(
          "overflow-auto p-3 font-mono text-[0.8125rem] leading-relaxed text-fg",
          wrap ? "break-words whitespace-pre-wrap" : "whitespace-pre",
        )}
        style={maxHeight ? { maxHeight } : undefined}
      >
        <code>{code}</code>
      </pre>
    </figure>
  );
}
