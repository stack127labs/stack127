import type { PageCopy } from "@/lib/pages/copy";

export function unraidCalculatorCopy(): PageCopy {
  return {
    title: "Unraid Calculator — Array Size, Parity & Next Disk Check",
    description:
      "Size an Unraid array with 0, 1 or 2 parity disks. See usable space, the biggest data disk you can add, and the exact parity swap a larger drive needs.",
    h1: "Plan your <mark>Unraid</mark> array before you buy the next disk",
    type: "WebApplication",
  };
}
