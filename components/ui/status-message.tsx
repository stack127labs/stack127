import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "@/components/icons";
import { cx } from "./styles";

export type Tone = "neutral" | "success" | "warning" | "danger";

const tones: Record<Tone, { className: string; Icon: typeof Info }> = {
  neutral: { className: "text-muted", Icon: Info },
  success: { className: "text-success", Icon: CircleCheck },
  warning: { className: "text-warning", Icon: TriangleAlert },
  danger: { className: "text-danger", Icon: CircleAlert },
};

/**
 * A one-line message after an action: copied, saved, checking…, failed.
 * Screen readers announce it. Keep it mounted and change its children, so the
 * change is announced; an empty message renders an empty live region.
 */
export function StatusMessage({
  tone = "neutral",
  children,
  className,
}: {
  tone?: Tone;
  children?: ReactNode;
  className?: string;
}) {
  const { className: color, Icon } = tones[tone];
  return (
    <p
      aria-live={tone === "danger" ? "assertive" : "polite"}
      className={cx("flex min-h-5 items-center gap-1.5 text-sm", color, className)}
      role={tone === "danger" ? "alert" : "status"}
    >
      {children ? (
        <>
          <Icon aria-hidden className="size-4 shrink-0" />
          <span>{children}</span>
        </>
      ) : null}
    </p>
  );
}
