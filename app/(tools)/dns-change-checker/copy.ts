import type { PageCopy } from "@/lib/pages/copy";

export function dnsChangeCopy(): PageCopy {
  const year = new Date().getUTCFullYear();
  return {
    title: `DNS Change Checker (${year}): Check Propagation Across 7 Resolvers`,
    h1: "Check if your <mark>DNS change</mark> is live",
    description:
      "Compare authoritative nameservers against 7 public DNS resolvers (Cloudflare, Google, Quad9, OpenDNS, AdGuard, Control D, Yandex) with cache TTLs.",
    type: "WebApplication",
  };
}
