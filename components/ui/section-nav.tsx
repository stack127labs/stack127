"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ChevronDown } from "@/components/icons";
import { cx } from "./styles";

export type SectionNavItem = { href: string; label: ReactNode; icon?: ReactNode; note?: ReactNode };
export type SectionNavGroup = { label?: string; items: SectionNavItem[] };

/**
 * The left menu of a multi-page section: course lessons, docs chapters, the
 * components page. On wide screens it is a list; on small screens it folds
 * into one "current page" button that opens the list. Put it in PageWithNav.
 */
export function SectionNav({ groups, label }: { groups: SectionNavGroup[]; label: string }) {
  const pathname = usePathname();
  const all = groups.flatMap((group) => group.items);
  const current = all.find((item) => item.href === pathname);

  const list = (
    <div className="flex flex-col gap-5">
      {groups.map((group, index) => (
        <div key={index}>
          {group.label ? (
            <p className="mb-1.5 px-2.5 font-mono text-[0.6875rem] tracking-wide text-faint uppercase">
              {group.label}
            </p>
          ) : null}
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const active = item.href === pathname;
              return (
                <li key={item.href}>
                  <Link
                    aria-current={active ? "page" : undefined}
                    className={cx(
                      "flex min-h-8 items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-fg",
                      "focus-visible:outline-2 focus-visible:outline-accent-text",
                      active && "bg-surface-2 text-fg [&_svg]:text-accent-text",
                    )}
                    href={item.href}
                  >
                    {item.icon ? (
                      <span className="shrink-0 [&_svg]:size-4">{item.icon}</span>
                    ) : null}
                    <span className="min-w-0 flex-1">{item.label}</span>
                    {item.note ? (
                      <span className="shrink-0 text-xs text-faint">{item.note}</span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );

  return (
    <nav aria-label={label}>
      <details className="group rounded-md border border-line lg:hidden">
        <summary className="flex h-11 cursor-pointer list-none items-center justify-between gap-3 px-3.5 text-sm [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 truncate">
            <span className="text-muted">{label}: </span>
            {current?.label ?? "Choose a page"}
          </span>
          <ChevronDown
            aria-hidden
            className="size-4 shrink-0 text-faint transition-transform group-open:rotate-180"
          />
        </summary>
        <div className="border-t border-line p-1.5">{list}</div>
      </details>
      <div className="max-lg:hidden">{list}</div>
    </nav>
  );
}
