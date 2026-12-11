import type { PageCopy } from "@/lib/pages/copy";

export function nameserverCopy(): PageCopy {
  const year = new Date().getUTCFullYear();
  return {
    title: `Nameserver Delegation Checker (${year}): Parent vs Child NS & Glue`,
    h1: "Check <mark>nameserver</mark> delegation & glue",
    description:
      "Compare parent TLD delegation against child NS records, verify glue IPs, test UDP and TCP reachability, and check ASN diversity.",
    type: "WebApplication",
  };
}
