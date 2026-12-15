import type { ReactNode } from "react";
import { LaunchSidebar } from "@/components/launch-directories/launch-sidebar";
import { PageWithNav } from "@/components/layout/page";
import { getPublishedLaunchDirectories } from "@/lib/launch-directories/data";
import { buildLaunchSidebarData } from "@/lib/launch-directories/groups";

export default async function LaunchDirectoriesBrowseLayout({ children }: { children: ReactNode }) {
  const directories = await getPublishedLaunchDirectories();
  const sidebar = buildLaunchSidebarData(directories);

  return (
    <PageWithNav nav={<LaunchSidebar sidebar={sidebar} />} width="full">
      {children}
    </PageWithNav>
  );
}
