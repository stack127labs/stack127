"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Ellipsis, X } from "@/components/icons";
import { footerNav, isActive, mainNav } from "@/lib/navigation";
import { NavLink } from "./nav-link";
import styles from "./shell.module.css";
import { ThemeRow } from "./theme-toggle";

const moreItems = [...mainNav.filter((item) => !item.tab), ...footerNav];

/** The last phone tab: opens a bottom sheet with the sections that are not tabs, and the theme. */
export function MobileMore() {
  const sheet = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const active = moreItems.some((item) => isActive(item, pathname));

  // Close after navigating (a link in the sheet was followed).
  useEffect(() => {
    sheet.current?.close();
  }, [pathname]);

  return (
    <>
      <button
        aria-haspopup="dialog"
        className={styles.tab}
        data-active={active}
        onClick={() => sheet.current?.showModal()}
        type="button"
      >
        <Ellipsis aria-hidden size={20} strokeWidth={1.75} />
        <span>More</span>
      </button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the backdrop tap mirrors Escape, which <dialog> handles itself */}
      <dialog
        aria-label="More"
        className={styles.sheet}
        // A tap on the backdrop (the dialog element itself, outside its content) closes it.
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        ref={sheet}
      >
        <div className={styles.sheetHandle} />
        <div className={styles.sheetHeader}>
          <span>More</span>
          <button
            aria-label="Close"
            className={styles.iconButton}
            onClick={() => sheet.current?.close()}
            type="button"
          >
            <X aria-hidden size={20} strokeWidth={1.75} />
          </button>
        </div>
        <ul className={styles.sheetList}>
          {moreItems.map((item) => (
            <li key={item.href}>
              <NavLink className={styles.item} also={item.also} href={item.href}>
                <item.icon aria-hidden className={styles.icon} strokeWidth={1.75} />
                <span className={styles.label}>{item.label}</span>
              </NavLink>
            </li>
          ))}
          <li>
            <ThemeRow />
          </li>
        </ul>
      </dialog>
    </>
  );
}
