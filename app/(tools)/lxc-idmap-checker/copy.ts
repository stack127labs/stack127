import type { PageCopy } from "@/lib/pages/copy";

export function lxcIdmapCheckerCopy(): PageCopy {
  return {
    title: "Proxmox LXC IDMap Generator & Checker — subuid & subgid",
    description:
      "Generate and validate Proxmox unprivileged LXC lxc.idmap, /etc/subuid, and /etc/subgid ranges for bind-mount UID/GID passthrough with overlap checks.",
    h1: "Check & generate <mark>LXC idmap</mark> configs",
    type: "WebApplication",
  };
}
