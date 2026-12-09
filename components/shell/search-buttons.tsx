"use client";

import { Search } from "@/components/icons";
import { openSearch } from "@/components/ui/search-dialog";
import styles from "./shell.module.css";

/** The sidebar row that opens site search, with its shortcut. */
export function SearchRow() {
  return (
    <button className={styles.item} onClick={openSearch} type="button">
      <Search aria-hidden className={styles.icon} strokeWidth={1.75} />
      <span className={styles.label}>Search</span>
      <kbd className={`${styles.label} ${styles.kbd}`}>⌘K</kbd>
    </button>
  );
}

/** The phone top bar's search button. */
export function SearchIconButton() {
  return (
    <button aria-label="Search" className={styles.iconButton} onClick={openSearch} type="button">
      <Search aria-hidden size={20} strokeWidth={1.75} />
    </button>
  );
}
