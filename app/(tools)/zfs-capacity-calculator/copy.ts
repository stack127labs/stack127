import type { PageCopy } from "@/lib/pages/copy";

export function zfsCapacityCalculatorCopy(): PageCopy {
  return {
    title: "ZFS Capacity Calculator: Real Usable Space for RAIDZ",
    description:
      "See real OpenZFS usable space after RAIDZ parity, padding, slop and 80% fill headroom. Mirrors, RAIDZ1-3, special, SLOG, L2ARC and spares included.",
    h1: "Find the real usable space in your <mark>ZFS</mark> pool",
    type: "WebApplication",
  };
}
