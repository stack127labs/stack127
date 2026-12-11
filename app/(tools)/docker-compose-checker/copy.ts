import type { PageCopy } from "@/lib/pages/copy";

export function dockerComposeCheckerCopy(): PageCopy {
  return {
    title: "Docker Compose Checker — Validate compose.yaml & .env",
    description:
      "Validate Docker Compose YAML syntax, variable interpolation, port conflicts, missing volumes or networks, and security advisories in your browser.",
    h1: "Validate <mark>Docker Compose</mark> files",
    type: "WebApplication",
  };
}
