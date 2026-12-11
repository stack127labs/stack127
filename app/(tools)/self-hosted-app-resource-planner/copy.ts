import type { PageCopy } from "@/lib/pages/copy";

export function selfHostedAppResourcePlannerCopy(): PageCopy {
  return {
    title: "Self-Hosted App Resource Planner — Homelab RAM & Disk Calculator",
    description:
      "Estimate combined RAM and disk storage for your Docker or homelab stack across 4,800+ self-hosted apps, accounting for OS headroom and host fit.",
    h1: "Plan <mark>self-hosted app</mark> RAM & storage",
    type: "WebApplication",
  };
}
