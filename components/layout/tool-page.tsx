import type { ReactNode } from "react";
import { Page } from "./page";

/**
 * The frame of every tool page: the header, the tool across the full width, then the article
 * with related pages beside it (under it on narrow screens). Both rows size themselves by their
 * own width (container queries), so they fit with the sidebar open or closed.
 */
export function ToolPage({
  header,
  children,
  article,
  related,
}: {
  /** The PageHeader. */
  header: ReactNode;
  /** The tool itself. */
  children: ReactNode;
  article?: ReactNode;
  /** RelatedPages. */
  related?: ReactNode;
}) {
  return (
    <Page width="full">
      {header}
      <div className="@container">{children}</div>
      {article || related ? (
        <div className="@container mt-14 border-t border-line pt-10">
          <div className="grid gap-10 @4xl:grid-cols-[minmax(0,1fr)_16rem] @4xl:gap-16">
            <div className="min-w-0">{article}</div>
            {related ? <aside className="@4xl:pt-1">{related}</aside> : null}
          </div>
        </div>
      ) : null}
    </Page>
  );
}
