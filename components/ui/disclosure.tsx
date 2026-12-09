import type { ReactNode } from "react";
import { ChevronRight } from "@/components/icons";
import { cx } from "./styles";

/**
 * A "show more" section: Advanced settings, hidden details, extra rows.
 * Native <details>, so it works without JavaScript and the browser's find can open it.
 */
export function Disclosure({
  title,
  defaultOpen,
  children,
  className,
}: {
  title: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <details className={cx("group", className)} open={defaultOpen}>
      <summary
        className={cx(
          "inline-flex cursor-pointer list-none items-center gap-1.5 rounded-sm text-sm font-medium text-muted",
          "hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text",
          "[&::-webkit-details-marker]:hidden",
        )}
      >
        <ChevronRight aria-hidden className="size-4 transition-transform group-open:rotate-90" />
        {title}
      </summary>
      <div className="mt-3 pl-5.5">{children}</div>
    </details>
  );
}
