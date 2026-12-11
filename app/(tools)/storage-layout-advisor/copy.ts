import type { PageCopy } from "@/lib/pages/copy";

export function storageLayoutAdvisorCopy(): PageCopy {
  return {
    title: "Storage Layout Advisor: Best RAID or ZFS Layout",
    description:
      "Rank mirrors, RAID 5/6, RAIDZ and striped layouts for your exact drives, workload and failure target, with usable space and the trade-offs of each.",
    h1: "Which <mark>RAID or ZFS layout</mark> fits your drives?",
    type: "WebApplication",
  };
}
