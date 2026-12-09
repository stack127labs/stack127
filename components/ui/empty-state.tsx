import type { ReactNode } from "react";
import { CircleAlert, Inbox, LoaderCircle } from "@/components/icons";
import { cx } from "./styles";

const kinds = {
  empty: { Icon: Inbox, color: "text-faint", spin: false },
  loading: { Icon: LoaderCircle, color: "text-faint", spin: true },
  error: { Icon: CircleAlert, color: "text-danger", spin: false },
};

/**
 * What a list, table or result shows when there is nothing yet, while it loads,
 * or when loading failed. A title, at most one line, and an optional action.
 */
export function EmptyState({
  kind = "empty",
  title,
  description,
  action,
  className,
}: {
  kind?: keyof typeof kinds;
  title: ReactNode;
  description?: ReactNode;
  /** A button to fix it: "Clear filters", "Try again". */
  action?: ReactNode;
  className?: string;
}) {
  const { Icon, color, spin } = kinds[kind];
  return (
    <div
      aria-busy={kind === "loading" || undefined}
      className={cx(
        "flex flex-col items-center gap-2 rounded-md border border-dashed border-line-strong px-6 py-10 text-center",
        className,
      )}
      role={kind === "error" ? "alert" : kind === "loading" ? "status" : undefined}
    >
      <Icon aria-hidden className={cx("size-6", color, spin && "animate-spin")} />
      <p className="font-medium">{title}</p>
      {description ? <p className="max-w-sm text-sm text-muted">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
