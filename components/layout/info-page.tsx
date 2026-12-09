import type { ReactNode } from "react";
import { Prose } from "@/components/ui/content";
import { Page, PageHeader } from "./page";

/**
 * About, Privacy, Terms and other pages about the site itself: a title with
 * its hand-drawn art, one intro sentence, then reading text in <section>s with
 * an <h2> each. The links between these pages come from the "site" section bar.
 */
export function InfoPage({
  title,
  intro,
  art,
  updated,
  children,
}: {
  /** The h1. Wrap the highlighted words in <mark>. */
  title: ReactNode;
  /** One or two sentences that say what the page is. */
  intro: string;
  /** The page's marker art (an `@/art/...` export). */
  art?: string;
  /** Shown at the end, e.g. "October 2, 2026", for policies. */
  updated?: string;
  children: ReactNode;
}) {
  return (
    <Page width="prose">
      <PageHeader art={art} description={intro} title={title} />
      <Prose>
        {children}
        {updated ? (
          <p className="border-t border-line pt-4 font-mono text-[0.8125rem] text-muted">
            Last updated: {updated}.
          </p>
        ) : null}
      </Prose>
    </Page>
  );
}
