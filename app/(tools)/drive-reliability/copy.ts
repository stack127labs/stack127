import type { PageCopy } from "@/lib/pages/copy";

export function driveReliabilityCopy(models: number): PageCopy {
  const count = models >= 10 ? `${Math.floor(models / 5) * 5}+` : String(models);
  return {
    title: `Hard Drive Failure Rates: ${count} Models Compared`,
    description: `Compare annualized failure rates for ${count} hard drive models from Backblaze Drive Stats, with 95% confidence ranges so tiny cohorts don't fool you.`,
    h1: "Which <mark>hard drives</mark> actually fail the least?",
    type: "WebApplication",
  };
}
