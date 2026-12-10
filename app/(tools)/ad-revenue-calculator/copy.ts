// Words for search and the header of /ad-revenue-calculator, in code
// (stack127_docs/page-guide.md).
import type { PageCopy } from "@/lib/pages/copy";

export function revenueCopy(): PageCopy {
  return {
    title: `Ad Revenue & RPM Calculator (${new Date().getUTCFullYear()}): Monthly & Yearly`,
    h1: "How much can your site earn from <mark>display ads</mark>?",
    description:
      "Estimate monthly and yearly ad revenue from traffic and RPM, convert CPM to RPM, or find your real RPM from earnings. Exact math, no guesswork.",
    type: "WebApplication",
  };
}
