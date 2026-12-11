import type { PageCopy } from "@/lib/pages/copy";

export function raidzExpansionPlannerCopy(): PageCopy {
  return {
    title: "RAIDZ Expansion Planner: Space After Adding a Disk",
    description:
      "Adding disks to a RAIDZ vdev with OpenZFS 2.3? See the space you get right away, after a full rewrite, and the geometry gap old blocks leave behind.",
    h1: "Plan your <mark>RAIDZ</mark> expansion before you add a disk",
    type: "WebApplication",
  };
}
