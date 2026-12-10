"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Tabs as AriaTabs, Tab, TabList, TabPanel } from "react-aria-components";
import { cx } from "./styles";

const tabLook = cx(
  "relative -mb-px inline-flex h-10 cursor-pointer items-center border-b-2 border-transparent px-1 text-sm font-medium whitespace-nowrap text-muted outline-none transition-colors",
  "hover:text-fg data-focus-visible:rounded-sm data-focus-visible:ring-2 data-focus-visible:ring-accent-text",
);
const tabActive = "border-accent-text text-fg";
const tabRow = "flex gap-5 overflow-x-auto border-b border-line [scrollbar-width:none]";

export type TabItem = { id: string; label: ReactNode; content: ReactNode };

/**
 * Tabs inside a page: switch between views without leaving it. Arrow keys move between tabs.
 * `keepMounted` keeps every panel in the HTML and only hides the others: crawlers read them all on
 * server-rendered pages, and each panel keeps its state when the visitor switches tabs.
 */
export function Tabs({
  items,
  label,
  defaultTab,
  keepMounted,
  className,
}: {
  items: TabItem[];
  /** What the tabs switch between, for screen readers. */
  label: string;
  defaultTab?: string;
  keepMounted?: boolean;
  className?: string;
}) {
  return (
    <AriaTabs className={cx("flex flex-col", className)} defaultSelectedKey={defaultTab}>
      <TabList aria-label={label} className={tabRow}>
        {items.map((item) => (
          <Tab
            className={cx(tabLook, "data-selected:border-accent-text data-selected:text-fg")}
            id={item.id}
            key={item.id}
          >
            {item.label}
          </Tab>
        ))}
      </TabList>
      {items.map((item) => (
        <TabPanel
          className="pt-5 outline-none data-inert:hidden"
          id={item.id}
          key={item.id}
          shouldForceMount={keepMounted}
        >
          {item.content}
        </TabPanel>
      ))}
    </AriaTabs>
  );
}

/** A row of links that look like tabs: the pages of one section. The current page is marked. */
export function TabLinks({
  items,
  label,
  className,
}: {
  items: { href: string; label: ReactNode }[];
  label: string;
  className?: string;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className={cx(tabRow, className)}>
      {items.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={cx(
              tabLook,
              "focus-visible:ring-2 focus-visible:ring-accent-text",
              active && tabActive,
            )}
            href={item.href}
            key={item.href}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
