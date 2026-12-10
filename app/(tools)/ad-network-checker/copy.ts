// The checker's words for search and its header, in code (stack127_docs/page-guide.md). The site
// count is live and rounded down with countLabel.
import { countLabel, type PageCopy } from "@/lib/pages/copy";

export function checkerCopy(sites: number): PageCopy {
  return {
    title: `Ad Network Checker (${new Date().getUTCFullYear()}): See Who Runs Any Site's Ads`,
    h1: "Which <mark>ad network</mark> does a site use?",
    description: `Type any domain to see which ad network runs its ads, when it joined, and what its ads.txt file lists. Checked across ${countLabel(sites)} real sites.`,
    type: "WebApplication",
  };
}
