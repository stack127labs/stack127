import type { PageCopy } from "@/lib/pages/copy";

export function transferReadinessCopy(): PageCopy {
  return {
    title: "Domain Transfer Readiness Checker (ICANN Locks & DNSSEC)",
    description:
      "Check every public ICANN domain transfer blocker before switching registrars: transfer lock, waiting periods, expiry buffer, and DNSSEC risks.",
    h1: "Domain <mark>transfer readiness</mark> checker",
    type: "WebApplication",
  };
}
