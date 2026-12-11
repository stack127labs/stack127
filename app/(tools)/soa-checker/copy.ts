import type { PageCopy } from "@/lib/pages/copy";

export function soaCopy(): PageCopy {
  const year = new Date().getUTCFullYear();
  return {
    title: `SOA Checker (${year}): Verify Zone Serial Sync & RFC Timers`,
    h1: "Check <mark>SOA</mark> serial sync & zone timers",
    description:
      "Query every authoritative nameserver for a domain's SOA record to verify serial sync, negative cache TTL, and refresh, retry, and expire timers.",
    type: "WebApplication",
  };
}
