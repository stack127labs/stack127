// The site's navigation: one list read by the desktop sidebar, the phone tab
// bar, the phone "More" sheet and the sitemap. Change sections here only.
//
// These are placeholder sections for the base layout. They get their real
// names, addresses and pages when stack127's pages move over.

import {
  BookOpen,
  FlaskConical,
  FolderTree,
  House,
  Info,
  type SketchIcon,
  Wrench,
} from "@/components/icons";

export type NavItem = {
  href: string;
  label: string;
  icon: SketchIcon;
  /** Shown in the phone tab bar. The rest go in the "More" sheet. */
  tab?: boolean;
  /**
   * Other pages that belong to this section but live outside its address,
   * e.g. tool pages at /<tool-slug> belong to Tools.
   */
  also?: string[];
};

/** Main sections, at the top of the sidebar. */
export const mainNav: NavItem[] = [
  { href: "/", label: "Home", icon: House, tab: true },
  { href: "/tools", label: "Tools", icon: Wrench, tab: true, also: ["/sample-tool"] },
  {
    href: "/directories",
    label: "Directories",
    icon: FolderTree,
    tab: true,
    also: ["/ad-networks"],
  },
  { href: "/courses", label: "Courses", icon: BookOpen, tab: true },
  { href: "/labs", label: "Labs", icon: FlaskConical },
];

/** Secondary links, at the bottom of the sidebar. */
export const footerNav: NavItem[] = [{ href: "/about", label: "About", icon: Info }];

/** Pages about the site itself. Linked in the page footer, not the sidebar. */
export const sitePages = [
  { href: "/about", label: "About" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export const allNav = [...mainNav, ...footerNav];

function within(href: string, pathname: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** True when `pathname` is in this item's section: its page, a child page, or one of `also`. */
export function isActive(item: Pick<NavItem, "href" | "also">, pathname: string) {
  return [item.href, ...(item.also ?? [])].some((href) => within(href, pathname));
}
