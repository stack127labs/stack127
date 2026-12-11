import type { PageCopy } from "@/lib/pages/copy";

export function domainOwnerCopy(): PageCopy {
  return {
    title: "Domain Registrant Lookup (Public Owner & Privacy Redaction)",
    description:
      "Check a domain's public registrant organization, country, GDPR or privacy-proxy redaction status, and verified registrar contact links via live RDAP.",
    h1: "Domain <mark>registrant</mark> lookup",
    type: "WebApplication",
  };
}
