import type { PageCopy } from "@/lib/pages/copy";

export function domainExpiryCopy(): PageCopy {
  return {
    title: "Domain Expiry & Grace-Period Checker (ICANN Lifecycle + .ics)",
    description:
      "Check days left until domain expiration, current ICANN lifecycle phase, estimated drop date, and download a 30-day .ics renewal reminder.",
    h1: "Domain <mark>expiry</mark> & grace-period checker",
    type: "WebApplication",
  };
}
