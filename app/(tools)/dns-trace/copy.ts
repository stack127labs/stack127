import type { PageCopy } from "@/lib/pages/copy";

export function dnsTraceCopy(): PageCopy {
  const year = new Date().getUTCFullYear();
  return {
    title: `DNS Trace (${year}): Follow Delegation From Root to Authoritative`,
    h1: "Trace DNS <mark>delegation</mark> from the root",
    description:
      "Follow a live iterative DNS trace from root servers through the TLD registry to your authoritative nameservers, with per-hop latency and glue.",
    type: "WebApplication",
  };
}
