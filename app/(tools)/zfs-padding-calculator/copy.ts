import type { PageCopy } from "@/lib/pages/copy";

export function zfsPaddingCalculatorCopy(): PageCopy {
  return {
    title: "ZFS Padding Calculator: RAIDZ volblocksize & recordsize",
    description:
      "See how one ZFS block lands on RAIDZ disks: data, parity and padding sectors, real efficiency, and the smallest volblocksize or recordsize with no padding.",
    h1: "See how much <mark>RAIDZ</mark> padding eats every block",
    type: "WebApplication",
  };
}
