import { isSubmitReady } from "./format.ts";
import type { LaunchDirectoryRecord } from "./types.ts";

export const productChoices = [
  { value: "saas", label: "SaaS" },
  { value: "ai", label: "AI tool" },
  { value: "developer", label: "Developer tool" },
  { value: "open", label: "Open-source project" },
  { value: "mobile", label: "Mobile app" },
  { value: "other", label: "Other" },
];
export const budgetChoices = [
  { value: "free", label: "Free only" },
  { value: "under50", label: "Under $50" },
  { value: "any", label: "Any budget" },
];
export const linkChoices = [
  { value: "any", label: "Any link type" },
  { value: "dofollow", label: "Dofollow only" },
  { value: "nofollow", label: "Nofollow only" },
];
export const stageChoices = [
  { value: "early", label: "Pre-launch" },
  { value: "ready", label: "Ready to launch" },
  { value: "live", label: "Already launched" },
];

export type LaunchPreferences = { products: string[]; budget: string; link: string; stage: string };

// The catalog combines developer tools with open source, and some beta sites
// require a live demo. Use reviewed submission rules for these distinctions.
const early = new Set(["launchfree", "betabound", "betalist", "comingup"]);
const boards = new Set([
  "product-hunt",
  "fazier",
  "startup-fame",
  "uneed",
  "tinylaunch",
  "fastlaunch",
  "openhunts",
  "launchit",
  "launchigniter",
  "nick-launches",
  "launchboard",
]);
const general = new Set([
  "peerpush",
  "startupbase",
  "indieneed",
  "tinystartups",
  "launchvault",
  "sideprojectors",
  "indieproducts",
  "startuups",
  "startuptrusted",
  "launching-next",
  "nextbigwhat",
  "startups-fyi",
  "alltopstartups",
  "favors-dev",
]);
const liveOnly = new Set([
  "g2",
  "financesonline",
  "capterra",
  "crozdesk",
  "saashub",
  "saas-browser",
  "futuretools",
  "aitoptools",
  "saascity",
]);
const software = new Set([
  "saashub",
  "alternativeto",
  "alternative-me",
  "tooldirs",
  "getapp",
  "softpedia",
]);
const productSites: Record<string, string[]> = {
  saas: [
    "saasworthy",
    "saas-browser",
    "saasgrow",
    "saascity",
    "saashub",
    "financesonline",
    "crozdesk",
    "g2",
    "capterra",
    "ignlab-launch",
    "pitchwall",
    "letslaunch",
    "scrolllaunch",
  ],
  ai: [
    "toolpilot-ai",
    "toolify",
    "futuretools",
    "opentools",
    "ai-tools-aitools-inc",
    "topai-tools",
    "ai-hunt-list",
    "easy-with-ai",
    "openfuture-ai",
    "aixploria",
    "aitoptools",
    "saas-ai-tools",
    "ai-hubs",
    "rankmyai",
    "ai-parabellum",
    "findmyaitool",
    "aitoolboard",
    "ai-tools-board",
    "superlaunch",
    "pitchwall",
  ],
  developer: [
    "devhunt",
    "everydev-ai",
    "stackshare",
    "free-for-dev",
    "ignlab-launch",
    "launchfree",
  ],
  open: ["sourceforge", "free-software-directory", "openalternative"],
  mobile: ["apprater", "sideprojectors", "indieproducts", "indieneed"],
};

export function recommendDirectories(
  rows: readonly LaunchDirectoryRecord[],
  { products, budget, link, stage }: LaunchPreferences,
) {
  const ready = stage === "ready";
  const sites = products.map((product) => productSites[product] ?? []);
  return rows
    .flatMap((row) => {
      if (!isSubmitReady(row) || (link !== "any" && row.linkTypeKind !== link)) return [];
      const free = row.costKind === "free" || row.costKind === "free_and_paid";
      const affordable =
        row.costKind === "paid" &&
        row.lowestPaidPriceUsd !== null &&
        row.lowestPaidPriceUsd < 50 &&
        !["month", "year"].includes(row.billing ?? "");
      if (!free && budget !== "any" && !(budget === "under50" && affordable)) return [];

      const slug = row.slug;
      let fit = 0;
      if (stage === "early") {
        if (!early.has(slug)) return [];
        fit = 1;
      } else {
        if (ready && liveOnly.has(slug)) return [];
        const matches = sites.filter((list) => list.includes(slug)).length;
        if (matches) fit = 4 + matches;
        else if (ready && boards.has(slug)) fit = 5;
        else if (!ready && software.has(slug) && products.some((product) => product !== "other"))
          fit = 3;
        else if (general.has(slug)) fit = 2;
        else if (boards.has(slug) && slug !== "fastlaunch") fit = 1;
        else return [];
      }
      return [{ row, fit, price: free ? 0 : (row.lowestPaidPriceUsd ?? Infinity) }];
    })
    .sort(
      (a, b) =>
        b.fit - a.fit ||
        a.price - b.price ||
        (b.row.domainRating ?? 0) - (a.row.domainRating ?? 0) ||
        a.row.name.localeCompare(b.row.name),
    )
    .slice(0, 12)
    .map(({ row }) => row);
}
