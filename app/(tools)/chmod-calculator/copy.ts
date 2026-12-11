import type { PageCopy } from "@/lib/pages/copy";

export function chmodCalculatorCopy(): PageCopy {
  return {
    title: "Chmod Calculator — Octal & Symbolic Linux Permissions",
    description:
      "Convert Linux chmod octal and symbolic permissions with interactive owner, group, and others checkboxes, special bits, and ready-to-run commands.",
    h1: "Calculate <mark>chmod</mark> permissions",
    type: "WebApplication",
  };
}
