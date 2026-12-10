import Link from "next/link";
import type { ReactNode } from "react";
import { SearchDialog } from "@/components/ui/search-dialog";
import { footerNav, mainNav, type NavItem, sitePages } from "@/lib/navigation";
import type { SearchEntry } from "@/lib/search";
import { siteName } from "@/lib/site";
import { AnalyticsConsentButton, GoogleAnalyticsConsent } from "./analytics-consent";
import { Mark, Wordmark } from "./logo";
import { MobileMore } from "./mobile-more";
import { NavLink } from "./nav-link";
import { SearchIconButton, SearchRow } from "./search-buttons";
import { SectionBar } from "./section-bar";
import styles from "./shell.module.css";
import { SidebarPin } from "./sidebar-pin";
import { ThemeIconButton, ThemeRow } from "./theme-toggle";

// The frame around every page. Server-rendered; only the active link, the
// section bar, the pin button, the theme button and the phone sheet run in
// the browser. Which pages get a section bar is set in lib/section-bars.ts.

export function AppShell({
  children,
  searchEntries,
  googleAnalyticsId = null,
}: {
  children: ReactNode;
  /** Search entries read from data, added to lib/search.ts's own. */
  searchEntries: SearchEntry[];
  /** Optional Google Analytics measurement ID (strict opt-in via consent card). */
  googleAnalyticsId?: string | null;
}) {
  return (
    <>
      <a className={styles.skip} href="#content">
        Skip to content
      </a>
      <Sidebar />
      <MobileTopBar />
      <div className={styles.page}>
        {/* Before <main>, so "Skip to content" skips it like the sidebar. */}
        <SectionBar />
        <main className={`${styles.main} focus:outline-none`} id="content" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter showAnalyticsConsent={googleAnalyticsId !== null} />
      </div>
      <MobileTabBar />
      <SearchDialog extra={searchEntries} />
      {googleAnalyticsId ? <GoogleAnalyticsConsent measurementId={googleAnalyticsId} /> : null}
    </>
  );
}

function SidebarRow({ item }: { item: NavItem }) {
  return (
    <li>
      <NavLink className={styles.item} also={item.also} href={item.href}>
        <item.icon aria-hidden className={styles.icon} strokeWidth={1.75} />
        <span className={styles.label}>{item.label}</span>
      </NavLink>
    </li>
  );
}

function Sidebar() {
  return (
    <aside aria-label="Site" className={styles.sidebar}>
      <div className={styles.header}>
        <Link aria-label={`${siteName} home`} className={styles.brand} href="/">
          <Mark className={styles.mark} />
          <Wordmark className={styles.wordmark} />
        </Link>
        <SidebarPin />
      </div>
      <div className={styles.divider} />
      <nav aria-label="Main" className={styles.nav}>
        <ul className={styles.list}>
          <li>
            <SearchRow />
          </li>
          {mainNav.map((item) => (
            <SidebarRow item={item} key={item.href} />
          ))}
        </ul>
      </nav>
      <div className={styles.divider} />
      <div className={styles.footer}>
        <ul className={styles.list}>
          {footerNav.map((item) => (
            <SidebarRow item={item} key={item.href} />
          ))}
          <li>
            <ThemeRow />
          </li>
        </ul>
      </div>
    </aside>
  );
}

function MobileTopBar() {
  return (
    <header className={styles.topbar}>
      <div className={styles.topbarInner}>
        <Link aria-label={`${siteName} home`} className={styles.topbarBrand} href="/">
          <Wordmark />
        </Link>
        <div className={styles.topbarActions}>
          <SearchIconButton />
          <ThemeIconButton />
        </div>
      </div>
    </header>
  );
}

function MobileTabBar() {
  const tabs = mainNav.filter((item) => item.tab);
  return (
    <nav aria-label="Main" className={styles.tabbar}>
      <ul className={styles.tabs} style={{ "--tab-count": tabs.length + 1 } as React.CSSProperties}>
        {tabs.map((item) => (
          <li key={item.href}>
            <NavLink className={styles.tab} also={item.also} href={item.href}>
              <item.icon aria-hidden size={20} strokeWidth={1.75} />
              <span>{item.label}</span>
            </NavLink>
          </li>
        ))}
        <li>
          <MobileMore />
        </li>
      </ul>
    </nav>
  );
}

function SiteFooter({ showAnalyticsConsent }: { showAnalyticsConsent: boolean }) {
  return (
    <footer className={styles.siteFooter}>
      <span>
        © {new Date().getFullYear()} {siteName}
      </span>
      <nav aria-label="Footer">
        {sitePages.map((item) => (
          <Link href={item.href} key={item.href}>
            {item.label}
          </Link>
        ))}
        {showAnalyticsConsent ? <AnalyticsConsentButton /> : null}
      </nav>
    </footer>
  );
}
