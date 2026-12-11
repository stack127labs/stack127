import type { PageCopy } from "@/lib/pages/copy";

export function raidCalculatorCopy(): PageCopy {
  return {
    title: "RAID Calculator: Usable Space, Parity & Drive Failures",
    description:
      "Find usable space, parity cost, mixed-drive waste, drive-failure tolerance and write penalty for RAID 0, 1, 5, 6, 10, 50 and 60, side by side.",
    h1: "How much space does your <mark>RAID</mark> array really give you?",
    type: "WebApplication",
  };
}
