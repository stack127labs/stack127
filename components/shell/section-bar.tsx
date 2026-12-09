"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { cx } from "@/components/ui/styles";
import { type SectionBar as Bar, barFor } from "@/lib/section-bars";

/**
 * The section bar for the current page, from lib/section-bars.ts. Most pages
 * have none and render nothing. Two bars for one page throws, which fails the
 * build (every page is rendered ahead of time).
 */
export function SectionBar() {
  const match = barFor(usePathname());
  if (!match) return null;
  return <SectionBarView bar={match.bar} current={match.current.href} />;
}

/** The bar itself, for a given bar and current link. Also used by the components page. */
export function SectionBarView({
  bar,
  current,
  className,
}: {
  bar: Bar;
  /** The current link's href. */
  current?: string;
  className?: string;
}) {
  const row = useRef<HTMLDivElement>(null);

  // On phones the links scroll sideways. Bring the current one into view by
  // scrolling only the row (scrollIntoView could move the page too).
  useLayoutEffect(() => {
    let cancelled = false;
    const reveal = () => {
      const box = row.current;
      const active = box?.querySelector<HTMLElement>('[aria-current="page"]');
      if (cancelled || !box || !active) return;
      const outer = box.getBoundingClientRect();
      const link = active.getBoundingClientRect();
      if (link.right > outer.right) box.scrollLeft += link.right - outer.right + 16;
      else if (link.left < outer.left) box.scrollLeft += link.left - outer.left - 16;
    };
    reveal();
    void document.fonts?.ready.then(reveal);
    return () => {
      cancelled = true;
    };
  }, [current]);

  return (
    <nav
      aria-label={`${bar.label} pages`}
      className={cx(
        "flex min-w-0 items-center gap-4 border-b border-line bg-bg px-(--gutter)",
        className,
      )}
    >
      <Link
        className="shrink-0 rounded-sm font-display text-[0.9375rem] font-semibold text-fg outline-none hover:text-accent-text focus-visible:ring-2 focus-visible:ring-accent-text"
        href={bar.href}
      >
        {bar.label}
      </Link>
      {/* Separates the section's name from its pages. */}
      <span aria-hidden className="h-4 w-px shrink-0 bg-line-strong" />
      <div
        className="min-w-0 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        ref={row}
      >
        <ul className="flex w-max gap-5">
          {bar.links.map((link) => (
            <li key={link.href}>
              <Link
                aria-current={link.href === current ? "page" : undefined}
                className={cx(
                  "block border-b-2 border-transparent py-2.5 text-[0.9375rem] whitespace-nowrap text-muted outline-none transition-colors",
                  "hover:text-fg focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-inset",
                  "aria-[current=page]:border-accent-text aria-[current=page]:text-accent-text",
                )}
                href={link.href}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
