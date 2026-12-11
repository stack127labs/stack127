import type { PageCopy } from "@/lib/pages/copy";

export function domainAvailabilityCopy(): PageCopy {
  return {
    title: "Domain Availability Checker (Live RDAP & Sibling TLDs)",
    description:
      "Check live domain availability directly from RDAP and WHOIS registries, with automatic sibling TLD checks across .com, .dev, .io, .app, .org, and .net.",
    h1: "Domain <mark>availability</mark> checker",
    type: "WebApplication",
  };
}
