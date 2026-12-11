import type { PageCopy } from "@/lib/pages/copy";

export function cacPaybackCopy(): PageCopy {
  return {
    title: "CAC Payback Calculator: Months to Earn Back Each Customer",
    description:
      "See how many months it takes to earn back CAC on gross margin, with churn and on revenue alone, plus a month-by-month cash recovery curve per customer.",
    h1: "How many months until a new customer <mark>pays you back</mark>?",
    type: "WebApplication",
  };
}
