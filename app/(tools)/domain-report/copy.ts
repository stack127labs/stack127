import type { PageCopy } from "@/lib/pages/copy";

export function domainReportCopy(): PageCopy {
  return {
    title: "Domain Registration Report (RDAP + Live DNS Delegation Audit)",
    description:
      "Run a combined RDAP registration and live DNS delegation audit for any domain—spot nameserver drift, holds, expiry risk, and export Markdown.",
    h1: "Domain <mark>registration report</mark>",
    type: "WebApplication",
  };
}
