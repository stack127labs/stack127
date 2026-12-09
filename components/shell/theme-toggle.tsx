"use client";

import { Moon, Sun } from "@/components/icons";
import { savePreference, THEME_KEY, type Theme } from "@/lib/preferences";
import styles from "./shell.module.css";

function toggleTheme() {
  const root = document.documentElement;
  const next: Theme = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  savePreference(THEME_KEY, next);
}

// Both versions are rendered and CSS shows the right one for <html data-theme>,
// so the button is correct before React loads and never mismatches on hydration.

/** A sidebar or sheet row: icon and "Light mode" / "Dark mode". */
export function ThemeRow() {
  return (
    <button className={styles.item} onClick={toggleTheme} type="button">
      <span className={`${styles.swapRow} ${styles.toLight}`}>
        <Sun aria-hidden className={styles.icon} strokeWidth={1.75} />
        <span className={styles.label}>Light mode</span>
      </span>
      <span className={`${styles.swapRow} ${styles.toDark}`}>
        <Moon aria-hidden className={styles.icon} strokeWidth={1.75} />
        <span className={styles.label}>Dark mode</span>
      </span>
    </button>
  );
}

/** An icon-only button, for the phone top bar. */
export function ThemeIconButton() {
  return (
    <button
      aria-label="Switch theme"
      className={styles.iconButton}
      onClick={toggleTheme}
      type="button"
    >
      <Sun aria-hidden className={styles.toLight} size={20} strokeWidth={1.75} />
      <Moon aria-hidden className={styles.toDark} size={20} strokeWidth={1.75} />
    </button>
  );
}
