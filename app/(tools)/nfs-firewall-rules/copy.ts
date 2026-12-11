import type { PageCopy } from "@/lib/pages/copy";

export function nfsFirewallRulesCopy(): PageCopy {
  return {
    title: "NFS Firewall Rules Generator — UFW, nftables & firewalld",
    description:
      "Generate exact UFW, nftables, and firewalld rules for NFSv4.1+, NFSv4.0, and NFSv3 servers or clients with scoped CIDR rules and static v3 port pinning.",
    h1: "Generate <mark>NFS firewall</mark> rules",
    type: "WebApplication",
  };
}
