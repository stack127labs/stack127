import type { PageCopy } from "@/lib/pages/copy";

export function domainRegistrarCopy(): PageCopy {
  return {
    title: "Domain Registrar Lookup (IANA ID, Abuse Contact & Registry)",
    description:
      "Find any domain's sponsoring registrar, IANA ID, abuse email and phone, expiry date, and transfer lock straight from live RDAP and WHOIS.",
    h1: "Domain <mark>registrar</mark> lookup",
    type: "WebApplication",
  };
}
