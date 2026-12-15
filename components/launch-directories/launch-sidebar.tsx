"use client";

import { Bookmark, Scale } from "@/components/icons";
import { SectionNav, type SectionNavGroup } from "@/components/ui/section-nav";
import {
  LAUNCH_BASE_PATH,
  LAUNCH_COMPARE_PATH,
  LAUNCH_LIST_PATH,
} from "@/lib/launch-directories/groups";
import { useLaunchList } from "@/lib/launch-directories/launch-list-store";
import type { LaunchSidebarData } from "@/lib/launch-directories/types";

/**
 * Shared left sidebar for /launch-directories, My Launch List, collections,
 * categories, and compare. Built directly on SectionNav so it stays a clean
 * sticky menu on desktop and folds into one picker on small screens.
 */
export function LaunchSidebar({ sidebar }: { sidebar: LaunchSidebarData }) {
  const { saved } = useLaunchList();
  const savedCount = saved.length;

  const groups: SectionNavGroup[] = [
    {
      items: [
        {
          href: LAUNCH_LIST_PATH,
          label: "My Launch List",
          icon: <Bookmark aria-hidden />,
          note: (
            <span className={savedCount > 0 ? "tabular font-semibold text-accent-text" : "tabular"}>
              {savedCount}
            </span>
          ),
        },
        {
          href: LAUNCH_BASE_PATH,
          label: "All directories",
          note: <span className="tabular">{sidebar.totalCount}</span>,
        },
      ],
    },
    {
      label: "Collections",
      items: sidebar.collections.map((item) => ({
        href: item.href,
        label: item.label,
        note: <span className="tabular">{item.count}</span>,
      })),
    },
    {
      label: "Categories",
      items: sidebar.categories.map((item) => ({
        href: item.href,
        label: item.label,
        note: <span className="tabular">{item.count}</span>,
      })),
    },
    {
      items: [
        {
          href: LAUNCH_COMPARE_PATH,
          label: "Compare",
          icon: <Scale aria-hidden />,
        },
      ],
    },
  ];

  return <SectionNav groups={groups} label="Launch directories" />;
}
