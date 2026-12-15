import {
  LAUNCH_BASE_PATH,
  LAUNCH_COMPARE_PATH,
  LAUNCH_LIST_PATH,
} from "@/lib/launch-directories/groups";
import type { LaunchDirectoryGroup } from "@/lib/launch-directories/types";
import { countLabel, type PageCopy } from "@/lib/pages/copy";

const year = () => new Date().getUTCFullYear();

export const launchDirectoriesCrumb = {
  label: "Launch directories",
  href: LAUNCH_BASE_PATH,
};

export function launchDirectoriesCopy(total: number): PageCopy {
  const count = countLabel(total);
  return {
    title: `${count} Launch Directories (${year()}): Pricing, Link Type & DR`,
    h1: `${count} <mark>launch directories</mark> to submit your product`,
    description: `Compare ${count} startup and product launch directories by cost, dofollow link type, Domain Rating, and traffic. Add your picks to a launch checklist.`,
    type: "CollectionPage",
  };
}

export function launchListCopy(total: number): PageCopy {
  const count = countLabel(total);
  return {
    title: "My Launch List: Track Submissions & Copy for AI Agents",
    h1: "<mark>My Launch List</mark>",
    description: `Build your product launch checklist from ${count} checked directories. Open submit links, mark what you sent, or copy an AI agent prompt with your full list.`,
    type: "WebPage",
  };
}

export function launchGroupCopy(group: LaunchDirectoryGroup, count: number): PageCopy {
  const countText = count > 0 ? `${count} ` : "";
  return {
    title: `${countText}${group.seoLabel} (${year()}): Cost, Link Type & DR`,
    h1:
      group.kind === "collection"
        ? `${countText}<mark>${group.markPhrase}</mark> launch directories`
        : `${countText}<mark>${group.markPhrase}</mark> directories`,
    description: group.description,
    type: "CollectionPage",
  };
}

export function launchCompareCopy(total: number): PageCopy {
  const count = countLabel(total);
  return {
    title: `Compare Launch Directories (${year()})`,
    h1: "Compare <mark>launch directories</mark>",
    description: `Compare ${count} product launch directories side by side on pricing, link type, Domain Rating, and review wait times.`,
    type: "WebPage",
  };
}

export { LAUNCH_BASE_PATH, LAUNCH_COMPARE_PATH, LAUNCH_LIST_PATH };
