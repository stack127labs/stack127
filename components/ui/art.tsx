import type { ReactNode } from "react";
import { Figure } from "./figure";
import { cx } from "./styles";

// stack127's hand-drawn art. The SVGs are generated at build time from
// *.spec.json files by `npm run art` (scripts/marker-art), and imported as
// strings from the .ts file next to each spec. Nothing is drawn in the browser.

/**
 * A marker art figure that explains something (a diagram, a chart). It has a
 * title inside the SVG for screen readers; `caption` repeats the point for everyone.
 */
export function MarkerArt({
  svg,
  caption,
  className,
}: {
  svg: string;
  caption?: ReactNode;
  className?: string;
}) {
  return <Figure caption={caption} className={className} kind="diagram" svg={svg} />;
}

/**
 * A decorative doodle. Hidden from screen readers. `corner` doodles sit at the
 * top right of their (relative) parent and only show on wide screens, so they
 * never crowd content.
 */
export function Doodle({
  svg,
  placement = "inline",
  size = 96,
  className,
}: {
  svg: string;
  placement?: "inline" | "corner";
  /** Width in px. */
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cx(
        "pointer-events-none select-none [&_svg]:block [&_svg]:h-auto [&_svg]:w-full",
        placement === "corner" ? "absolute top-0 right-0 hidden xl:block" : "block",
        className,
      )}
      dangerouslySetInnerHTML={{ __html: svg }}
      style={{ width: size }}
    />
  );
}

/**
 * The page's icon beside its h1 (or any heading). Decorative, sized in em so it
 * scales with the heading, in the accent color.
 */
export function PageTitleIcon({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden
      className="mr-[0.28em] inline-flex align-[-0.08em] text-accent-text [&_svg]:size-[0.85em]"
    >
      {children}
    </span>
  );
}
