import type { PageCopy } from "@/lib/pages/copy";

export function rsyncFilterTesterCopy(): PageCopy {
  return {
    title: "Rsync Filter Tester — Test Include & Exclude Rules",
    description:
      "Simulate rsync + include and - exclude filter rules against file and directory paths, catching first-match ordering and skipped parent directories.",
    h1: "Test <mark>rsync</mark> include & exclude rules",
    type: "WebApplication",
  };
}
