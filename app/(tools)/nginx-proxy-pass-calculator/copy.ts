import type { PageCopy } from "@/lib/pages/copy";

export function nginxProxyPassCalculatorCopy(): PageCopy {
  return {
    title: "NGINX proxy_pass Calculator — Trailing Slash & URI Simulator",
    description:
      "Simulate the exact upstream URL NGINX sends for a location block and proxy_pass target, comparing with and without a trailing slash.",
    h1: "Simulate NGINX <mark>proxy_pass</mark> URIs",
    type: "WebApplication",
  };
}
