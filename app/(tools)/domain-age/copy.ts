import type { PageCopy } from "@/lib/pages/copy";

export function domainAgeCopy(): PageCopy {
  return {
    title: "Domain Age Checker (Live Creation Date & Side-by-Side Compare)",
    description:
      "Check a domain's exact registration age, creation date, last update, and renewal timeline via live RDAP and WHOIS, or compare two domains side by side.",
    h1: "Domain <mark>age</mark> checker",
    type: "WebApplication",
  };
}
