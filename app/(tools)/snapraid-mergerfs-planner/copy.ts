import type { PageCopy } from "@/lib/pages/copy";

export function snapraidMergerfsPlannerCopy(): PageCopy {
  return {
    title: "SnapRAID + mergerfs Planner — snapraid.conf & fstab",
    description:
      "Plan a SnapRAID and mergerfs pool from mixed disks. We check parity size and content copies, then write a ready snapraid.conf and mergerfs fstab line.",
    h1: "Build a <mark>SnapRAID</mark> & mergerfs pool that won't bite you later",
    type: "WebApplication",
  };
}
