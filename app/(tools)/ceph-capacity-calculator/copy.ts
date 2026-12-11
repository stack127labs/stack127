import type { PageCopy } from "@/lib/pages/copy";

export function cephCapacityCalculatorCopy(): PageCopy {
  return {
    title: "Ceph Capacity Calculator — Replica & Erasure Coding",
    description:
      "Size a Ceph pool with replication or erasure coding. See the safe fill target under nearfull, and if the cluster can heal after losing its biggest host.",
    h1: "How much can your <mark>Ceph</mark> cluster safely hold?",
    type: "WebApplication",
  };
}
