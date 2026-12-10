// Words for search and the header of /ad-network-requirements-checker, in code
// (stack127_docs/page-guide.md). Network count comes live from the published directory.
import type { PageCopy } from "@/lib/pages/copy";

export function requirementsCopy(networks: number): PageCopy {
  return {
    title: `Ad Network Requirements Checker (${new Date().getUTCFullYear()}): Find Your Fit`,
    h1: "Which <mark>ad networks</mark> does your site qualify for?",
    description: `Enter your niche, traffic, and Tier 1 share to check official requirements across ${networks} ad networks, plus how many tracked sites like yours use each.`,
    type: "WebApplication",
  };
}
