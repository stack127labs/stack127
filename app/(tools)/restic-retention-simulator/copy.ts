import type { PageCopy } from "@/lib/pages/copy";

export function resticRetentionSimulatorCopy(): PageCopy {
  return {
    title: "Restic Retention Simulator — Test restic forget Policies",
    description:
      "Simulate restic forget --keep-last, --keep-daily, --keep-weekly, --keep-monthly, and --keep-yearly policies against sample or pasted JSON snapshots.",
    h1: "Simulate <mark>Restic</mark> retention policies",
    type: "WebApplication",
  };
}
