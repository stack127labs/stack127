import type { PageCopy } from "@/lib/pages/copy";

export function rebuildCalculatorCopy(): PageCopy {
  return {
    title: "RAID Rebuild Calculator: Rebuild Time & URE Risk",
    description:
      "See how long a RAID 1, 5, 6 or 10 rebuild runs, how many TB it reads, and the odds of an unrecoverable read error before the array is safe again.",
    h1: "Will your <mark>RAID rebuild</mark> finish before a read error?",
    type: "WebApplication",
  };
}
