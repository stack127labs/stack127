import { countLabel, type PageCopy } from "@/lib/pages/copy";
import { formatCategoryInSentence } from "@/lib/self-host-apps/search";

export const selfHostAppsPath = "/self-host-apps";
export const selfHostAppsCrumb = {
  label: "Self-host apps",
  href: selfHostAppsPath,
};

export function selfHostAppsCopy(totalApps: number): PageCopy {
  const count = totalApps > 0 ? countLabel(totalApps) : "thousands of";
  return {
    title: `${totalApps > 0 ? `${count} ` : ""}Self-Hosted Apps Directory (Docker, RAM, Activity & Licenses)`,
    h1: `${totalApps > 0 ? `${count} ` : ""}<mark>self-hosted apps</mark> to run on your own server`,
    description: `Search and filter ${count} self-hosted apps by RAM needs, Docker and homelab install methods, GitHub activity, database requirements, and software license.`,
    type: "CollectionPage",
  };
}

export function selfHostCategoryCopy(name: string, count: number): PageCopy {
  const countText = count > 0 ? `${countLabel(count)} ` : "";
  const inlineName = formatCategoryInSentence(name);
  return {
    title: `${countText}Self-Hosted ${name} Apps (Docker, RAM & Licenses)`,
    h1:
      count > 0
        ? `${countText}self-hosted <mark>${inlineName}</mark> apps`
        : `Self-hosted <mark>${inlineName}</mark> apps`,
    description: `Compare ${countText}self-hosted ${inlineName} apps. Filter by RAM ceiling, Docker Compose or homelab store installs, recent activity, and license.`,
    type: "CollectionPage",
  };
}
