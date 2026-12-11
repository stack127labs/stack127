import type { PageCopy } from "@/lib/pages/copy";

export function multiTldAvailabilityCopy(): PageCopy {
  return {
    title: "Multi-TLD Availability Checker (Check Up to 12 Extensions)",
    description:
      "Check one brand name across up to 12 TLD extensions at once via live RDAP and WHOIS, with Core, Tech, and Country bundles and instant WHOIS links.",
    h1: "<mark>Multi-TLD</mark> availability checker",
    type: "WebApplication",
  };
}
