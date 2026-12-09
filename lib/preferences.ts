// Per-visitor display preferences, kept in localStorage and mirrored on <html>
// as data attributes so CSS can style the page before React loads.
//
// - data-theme: "dark" (default) or "light". Key shared with the old stack127
//   site, so a visitor's choice carries over.
// - data-sidebar: "rail" (default: icons only, expands while hovered) or
//   "open" (kept open with labels). Desktop only.

export const THEME_KEY = "stack127-theme";
export const SIDEBAR_KEY = "stack127-sidebar";

export type Theme = "dark" | "light";
export type SidebarMode = "rail" | "open";

/**
 * Runs in <head> before the first paint, so a light-theme or open-sidebar
 * visitor never sees the defaults flash. Pages stay static: nothing here is
 * read on the server.
 */
export const preferencesScript = `(function(){try{var d=document.documentElement;var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")d.dataset.theme=t;var s=localStorage.getItem("${SIDEBAR_KEY}");if(s==="open"||s==="rail")d.dataset.sidebar=s;}catch(e){}})();`;

export function savePreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private windows and blocked storage: the choice lasts for this page only.
  }
}
