import type { PageCopy } from "@/lib/pages/copy";

export function dnssecCopy(): PageCopy {
  const year = new Date().getUTCFullYear();
  return {
    title: `DNSSEC Chain Checker (${year}): Validate DS, DNSKEY & RRSIG Live`,
    h1: "Validate your <mark>DNSSEC</mark> chain of trust",
    description:
      "Cryptographically walk the DNSSEC chain from Root KSK through TLD DS records to your zone DNSKEY and RRSIG expiration dates.",
    type: "WebApplication",
  };
}
