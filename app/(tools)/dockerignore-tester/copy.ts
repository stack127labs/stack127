import type { PageCopy } from "@/lib/pages/copy";

export function dockerignoreTesterCopy(): PageCopy {
  return {
    title: "Dockerignore Tester — Check Build Context Rules & Negations",
    description:
      "Test .dockerignore patterns, ** wildcards, and ! negation rules against file paths using Moby's patternmatcher rules before building your Docker image.",
    h1: "Test <mark>.dockerignore</mark> rules",
    type: "WebApplication",
  };
}
