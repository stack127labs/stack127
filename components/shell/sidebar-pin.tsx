"use client";

import { PanelLeftClose, PanelLeftOpen } from "@/components/icons";
import { SIDEBAR_KEY, type SidebarMode, savePreference } from "@/lib/preferences";
import styles from "./shell.module.css";

/** Keeps the sidebar open, or lets it go back to the rail that expands on hover. */
export function SidebarPin() {
  function toggle() {
    const root = document.documentElement;
    const next: SidebarMode = root.dataset.sidebar === "open" ? "rail" : "open";
    root.dataset.sidebar = next;
    savePreference(SIDEBAR_KEY, next);
    // Leaving open mode under the pointer would snap the sidebar closed mid-hover; drop focus so it can.
    if (next === "rail") (document.activeElement as HTMLElement | null)?.blur();
  }

  // The icon and label follow <html data-sidebar> through CSS, so the server markup is always right.
  return (
    <button aria-label="Toggle sidebar" className={styles.pin} onClick={toggle} type="button">
      <PanelLeftOpen aria-hidden className={styles.pinRail} size={16} strokeWidth={1.75} />
      <PanelLeftClose aria-hidden className={styles.pinOpen} size={16} strokeWidth={1.75} />
    </button>
  );
}
