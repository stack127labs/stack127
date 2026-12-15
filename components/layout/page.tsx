import type { ReactNode } from "react";
import { Doodle, PageTitleIcon } from "@/components/ui/art";

// Page frames. Every page picks one, so widths and spacing stay the same
// across the site:
//   <Page>                 1160px column (most pages)
//   <Page width="prose">   700px column (articles, about, legal)
//   <Page width="full">    the whole width (big tables, maps)
//   <PageWithAside>        content plus a right column (filters, contents)
//   <PageWithNav>          a left section menu plus content (courses, docs)

type Width = "default" | "prose" | "full";

const widths: Record<Width, string> = {
  default: "max-w-content",
  prose: "max-w-prose",
  full: "max-w-none",
};

/** Side padding and vertical rhythm shared by every page frame. */
const frame = "mx-auto w-full px-(--gutter) pt-8 pb-12 md:pt-12";

export function Page({ width = "default", children }: { width?: Width; children: ReactNode }) {
  return (
    // data-width lets the shell line the footer up with full-width pages.
    <div className={`${frame} ${widths[width]}`} data-width={width}>
      {children}
    </div>
  );
}

/**
 * The page's title (its only h1) and an optional one-line description. Keep both short.
 * `icon` puts the page's icon beside the title. `art` adds a hand-drawn spot in
 * the top right on wide screens (the entry hero of section and home pages).
 * `above` is for Breadcrumbs, `below` for PageMeta.
 */
export function PageHeader({
  title,
  description,
  actions,
  icon,
  art,
  above,
  below,
}: {
  /** Text, or text with a <mark> around the words to highlight ("About <mark>stack127</mark>"). */
  title: ReactNode;
  /** One or two short lines. Text, or text with <strong> around live numbers. */
  description?: ReactNode;
  actions?: ReactNode;
  icon?: ReactNode;
  /** A generated marker art SVG string. */
  art?: string;
  above?: ReactNode;
  below?: ReactNode;
}) {
  return (
    <header
      className={`relative mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10 ${art ? "xl:min-h-28 xl:pr-40" : ""}`}
    >
      <div className="min-w-0 flex-1">
        {above}
        <h1 className="text-pretty text-[1.75rem] md:text-[2rem] [&_mark]:bg-transparent [&_mark]:text-accent-text">
          {icon ? <PageTitleIcon>{icon}</PageTitleIcon> : null}
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-prose text-muted [&_strong]:tabular [&_strong]:font-semibold [&_strong]:text-fg">
            {description}
          </p>
        ) : null}
        {below ? <div className="mt-3">{below}</div> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      {art ? <Doodle className="-top-2" placement="corner" size={128} svg={art} /> : null}
    </header>
  );
}

/** Content with a right column that stays in view while the page scrolls. Stacks on small screens. */
export function PageWithAside({ aside, children }: { aside: ReactNode; children: ReactNode }) {
  return (
    <div className={`${frame} max-w-content`}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-12">
        <div className="min-w-0">{children}</div>
        <aside className="lg:sticky lg:top-8 lg:self-start">{aside}</aside>
      </div>
    </div>
  );
}

/**
 * A left section menu (lessons, chapters) beside the content. `header` (the
 * PageHeader) goes above both, so the title comes first on small screens,
 * then the menu, then the content.
 */
export function PageWithNav({
  header,
  nav,
  width = "default",
  children,
}: {
  header?: ReactNode;
  nav: ReactNode;
  width?: "default" | "full";
  children: ReactNode;
}) {
  return (
    <div className={`${frame} ${widths[width]}`} data-width={width}>
      {header}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
        <nav aria-label="Section" className="lg:sticky lg:top-8 lg:self-start">
          {nav}
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
