import type { PageCopy } from "@/lib/pages/copy";

export function shrCalculatorCopy(): PageCopy {
  return {
    title: "Synology SHR Calculator — Mixed Drive Capacity & Waste",
    description:
      "Size a Synology SHR-1 or SHR-2 pool with mixed drives. See usable space, parity, stranded TB, the exact RAID slices, and which drive swap unlocks the most.",
    h1: "How much space will your <mark>SHR</mark> pool really give you?",
    type: "WebApplication",
  };
}
