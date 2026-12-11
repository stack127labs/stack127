import type { ReactNode } from "react";
import { cx } from "./styles";

/**
 * A quiet technical proof surface on `--surface` for proportional diagrams, drive bays,
 * full-wrap cover blueprints, white-paper barcode proofs, and printable layouts.
 */
export function BlueprintFrame({
  title,
  actions,
  note,
  children,
  className,
}: {
  title?: ReactNode;
  actions?: ReactNode;
  note?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx("flex flex-col gap-3 rounded-lg border border-line bg-surface p-4", className)}
    >
      {title || actions ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {title ? <div className="text-xs text-muted">{title}</div> : <span />}
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className="min-w-0">{children}</div>
      {note ? <p className="text-xs text-faint">{note}</p> : null}
    </div>
  );
}
