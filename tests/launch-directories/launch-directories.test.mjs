import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  buildLaunchFilterQuery,
  countActiveLaunchFilters,
  DEFAULT_LAUNCH_FILTER_STATE,
  filterAndSortLaunchDirectories,
  formatAgentLaunchPrompt,
  formatLaunchCost,
  formatLaunchLink,
  formatLaunchListMarkdown,
  formatLaunchTraffic,
  formatPlainLaunchList,
  launchApplyUrl,
  normalizeSafeHttpUrl,
  parseLaunchFilterParams,
} from "../../lib/launch-directories/format.ts";
import {
  ALL_LAUNCH_GROUPS,
  buildLaunchSidebarData,
  filterDirectoriesForGroup,
  findLaunchCategory,
  findLaunchCollection,
  LAUNCH_CATEGORIES,
  LAUNCH_COLLECTIONS,
} from "../../lib/launch-directories/groups.ts";

const SAMPLE = [
  {
    slug: "startup-fame",
    name: "Startup Fame",
    websiteUrl: "https://startupfa.me",
    submitUrl: "https://startupfa.me/login",
    submissionStatus: "verified",
    categories: ["launch-boards", "startup-software"],
    summary: "Daily startup launch board with dofollow listings.",
    bestFor: "Indie SaaS launches",
    costKind: "free_and_paid",
    costTag: "Free",
    lowestPaidPriceUsd: 19,
    linkTypeKind: "dofollow",
    domainRating: 84,
    trafficBucket: "top_1m",
    listingIndexed: true,
    reviewWaitLabel: "Within 48 hours",
    reviewWaitMinDays: 1,
    reviewWaitMaxDays: 2,
    backlinkPolicy: "not_required",
    requirements: ["Product URL", "Logo"],
    checkedOn: "2026-12-01",
    updatedAt: "2026-12-01T00:00:00.000Z",
  },
  {
    slug: "product-hunt",
    name: "Product Hunt",
    websiteUrl: "https://www.producthunt.com",
    submitUrl: "https://www.producthunt.com/posts/new",
    submissionStatus: "verified",
    categories: ["launch-boards"],
    summary: "Major daily launch feed for tech products.",
    bestFor: "Launch day traffic",
    costKind: "free",
    costTag: "Free",
    lowestPaidPriceUsd: null,
    linkTypeKind: "ugc",
    domainRating: 92,
    trafficBucket: "top_10k",
    listingIndexed: true,
    reviewWaitLabel: "Pick a day within 30 days",
    reviewWaitMinDays: 1,
    reviewWaitMaxDays: 30,
    backlinkPolicy: "not_required",
    requirements: [],
    checkedOn: "2026-12-01",
    updatedAt: "2026-12-01T00:00:00.000Z",
  },
  {
    slug: "betalist",
    name: "BetaList",
    websiteUrl: "https://betalist.com",
    submitUrl: "https://betalist.com/submit",
    submissionStatus: "verified",
    categories: ["prelaunch-beta", "startup-software"],
    summary: "Early access and beta startup showcase.",
    bestFor: "Pre-launch waitlists",
    costKind: "paid",
    costTag: "Paid",
    lowestPaidPriceUsd: 99,
    linkTypeKind: "dofollow",
    domainRating: 77,
    trafficBucket: "top_1m",
    listingIndexed: true,
    reviewWaitLabel: null,
    reviewWaitMinDays: null,
    reviewWaitMaxDays: null,
    backlinkPolicy: null,
    requirements: [],
    checkedOn: "2026-12-01",
    updatedAt: "2026-12-01T00:00:00.000Z",
  },
  {
    slug: "unverified-ai",
    name: "Unverified AI",
    websiteUrl: "https://example.com",
    submitUrl: null,
    submissionStatus: "not_found",
    categories: ["ai-tools"],
    summary: "Small AI catalog.",
    bestFor: "AI tools",
    costKind: "unknown",
    costTag: null,
    lowestPaidPriceUsd: null,
    linkTypeKind: "unknown",
    domainRating: 35,
    trafficBucket: "below_1m",
    listingIndexed: false,
    reviewWaitLabel: null,
    reviewWaitMinDays: null,
    reviewWaitMaxDays: null,
    backlinkPolicy: null,
    requirements: [],
    checkedOn: null,
    updatedAt: null,
  },
];

describe("launch directories groups (collections and categories)", () => {
  it("keeps collection and category slugs unique with clean routes", () => {
    const collectionSlugs = new Set(LAUNCH_COLLECTIONS.map((g) => g.slug));
    const categorySlugs = new Set(LAUNCH_CATEGORIES.map((g) => g.slug));
    assert.equal(collectionSlugs.size, LAUNCH_COLLECTIONS.length);
    assert.equal(categorySlugs.size, LAUNCH_CATEGORIES.length);
    for (const group of ALL_LAUNCH_GROUPS) {
      assert.ok(group.href.startsWith(`/launch-directories/${group.kind === "collection" ? "collections" : "categories"}/`));
    }
  });

  it("supports multi-membership across collections and categories", () => {
    const freeDofollow = findLaunchCollection("free-dofollow");
    const highDr = findLaunchCollection("high-dr");
    const fastReview = findLaunchCollection("fast-review");
    const beforeLaunch = findLaunchCollection("before-you-launch");
    const launchBoards = findLaunchCategory("launch-boards");
    const startupSoftware = findLaunchCategory("startup-software");

    assert.ok(freeDofollow && highDr && fastReview && beforeLaunch && launchBoards && startupSoftware);

    assert.deepEqual(
      filterDirectoriesForGroup(SAMPLE, freeDofollow).map((d) => d.slug),
      ["startup-fame"],
    );
    assert.deepEqual(
      filterDirectoriesForGroup(SAMPLE, highDr).map((d) => d.slug),
      ["startup-fame", "product-hunt", "betalist"],
    );
    assert.deepEqual(
      filterDirectoriesForGroup(SAMPLE, fastReview).map((d) => d.slug),
      ["startup-fame"],
    );
    assert.deepEqual(
      filterDirectoriesForGroup(SAMPLE, beforeLaunch).map((d) => d.slug),
      ["betalist"],
    );
    // Startup Fame belongs to BOTH launch-boards and startup-software.
    assert.ok(filterDirectoriesForGroup(SAMPLE, launchBoards).some((d) => d.slug === "startup-fame"));
    assert.ok(filterDirectoriesForGroup(SAMPLE, startupSoftware).some((d) => d.slug === "startup-fame"));
  });

  it("computes accurate sidebar counts", () => {
    const sidebar = buildLaunchSidebarData(SAMPLE);
    assert.equal(sidebar.totalCount, 4);
    assert.equal(sidebar.collections.find((c) => c.slug === "free-dofollow")?.count, 1);
    assert.equal(sidebar.collections.find((c) => c.slug === "free-to-list")?.count, 2);
    assert.equal(sidebar.categories.find((c) => c.slug === "ai-tools")?.count, 1);
  });
});

describe("launch directories filtering, sorting, and URL sync", () => {
  it("filters by search, cost, link, minDr, traffic, verifiedOnly, and indexedOnly", () => {
    const base = DEFAULT_LAUNCH_FILTER_STATE;
    assert.deepEqual(
      filterAndSortLaunchDirectories(SAMPLE, { ...base, q: "beta" }).map((d) => d.slug),
      ["betalist"],
    );
    assert.deepEqual(
      filterAndSortLaunchDirectories(SAMPLE, { ...base, cost: "free-only" }).map((d) => d.slug),
      ["product-hunt"],
    );
    assert.deepEqual(
      filterAndSortLaunchDirectories(SAMPLE, { ...base, cost: "has-free", link: "dofollow" }).map(
        (d) => d.slug,
      ),
      ["startup-fame"],
    );
    assert.deepEqual(
      filterAndSortLaunchDirectories(SAMPLE, { ...base, minDr: "80" }).map((d) => d.slug),
      ["product-hunt", "startup-fame"],
    );
    assert.deepEqual(
      filterAndSortLaunchDirectories(SAMPLE, { ...base, traffic: "top_100k" }).map((d) => d.slug),
      ["product-hunt"],
    );
    assert.equal(
      filterAndSortLaunchDirectories(SAMPLE, { ...base, verifiedOnly: true, indexedOnly: true }).length,
      3,
    );
  });

  it("sorts cleanly by DR, traffic, cost, and name", () => {
    const base = DEFAULT_LAUNCH_FILTER_STATE;
    assert.deepEqual(
      filterAndSortLaunchDirectories(SAMPLE, { ...base, sort: "dr" }).map((d) => d.slug),
      ["product-hunt", "startup-fame", "betalist", "unverified-ai"],
    );
    assert.deepEqual(
      filterAndSortLaunchDirectories(SAMPLE, { ...base, sort: "cost" }).map((d) => d.slug),
      ["product-hunt", "startup-fame", "betalist", "unverified-ai"],
    );
    assert.deepEqual(
      filterAndSortLaunchDirectories(SAMPLE, { ...base, sort: "name" }).map((d) => d.slug),
      ["betalist", "product-hunt", "startup-fame", "unverified-ai"],
    );
  });

  it("round-trips query parameters safely and rejects invalid values", () => {
    const parsed = parseLaunchFilterParams(
      new URLSearchParams("q=hunt&cost=has-free&link=dofollow&dr=70&traffic=top_1m&verified=1&indexed=1&sort=cost&page=2"),
    );
    assert.equal(countActiveLaunchFilters(parsed), 6);
    const query = buildLaunchFilterQuery(parsed);
    assert.equal(
      query,
      "q=hunt&cost=has-free&link=dofollow&dr=70&traffic=top_1m&verified=1&indexed=1&sort=cost&page=2",
    );

    const invalid = parseLaunchFilterParams(
      new URLSearchParams("cost=bogus&link=bogus&dr=999&traffic=bogus&sort=bogus&page=-5"),
    );
    assert.deepEqual(invalid, DEFAULT_LAUNCH_FILTER_STATE);
  });
});

describe("launch directories formatting and export helpers", () => {
  it("formats cost, link, traffic, and safe URLs", () => {
    assert.equal(formatLaunchCost(SAMPLE[0]), "Free + paid");
    assert.equal(formatLaunchCost(SAMPLE[1]), "Free");
    assert.equal(formatLaunchCost(SAMPLE[2]), "From $99");
    assert.equal(formatLaunchCost(SAMPLE[3]), null);

    assert.equal(formatLaunchLink(SAMPLE[0]), "Dofollow");
    assert.equal(formatLaunchLink(SAMPLE[1]), "UGC");
    assert.equal(formatLaunchLink(SAMPLE[3]), null);

    assert.equal(formatLaunchTraffic("top_10k"), "Top 10K");
    assert.equal(formatLaunchTraffic("below_1m"), "Below 1M");

    assert.equal(launchApplyUrl(SAMPLE[0]), "https://startupfa.me/login");
    assert.equal(launchApplyUrl(SAMPLE[3]), "https://example.com");

    assert.equal(normalizeSafeHttpUrl("https://example.com/submit"), "https://example.com/submit");
    assert.equal(normalizeSafeHttpUrl("javascript:alert(1)"), null);
    assert.equal(normalizeSafeHttpUrl("https://user:pass@example.com"), null);
  });

  it("builds plain list, AI agent prompt, and markdown checklist exports", () => {
    const plain = formatPlainLaunchList(SAMPLE.slice(0, 2));
    assert.match(plain, /1\. Startup Fame \(Free \+ paid, Dofollow, DR 84\) - https:\/\/startupfa\.me\/login/);
    assert.match(plain, /2\. Product Hunt \(Free, UGC, DR 92\) - https:\/\/www\.producthunt\.com\/posts\/new/);

    const prompt = formatAgentLaunchPrompt(SAMPLE.slice(0, 1));
    assert.match(prompt, /Instructions:/);
    assert.match(prompt, /Submit URL: https:\/\/startupfa\.me\/login/);
    assert.match(prompt, /Review wait: Within 48 hours/);
    assert.match(prompt, /Needs: Product URL, Logo/);

    const md = formatLaunchListMarkdown(SAMPLE.slice(0, 2), new Set(["product-hunt"]));
    assert.match(md, /- \[ \] \*\*Startup Fame\*\*/);
    assert.match(md, /- \[x\] \*\*Product Hunt\*\*/);
    assert.match(md, /## AI Agent Prompt/);
  });

  it("uses zero em-dashes or en-dashes in launch directory source files", () => {
    const dirs = [
      path.join(process.cwd(), "lib/launch-directories"),
      path.join(process.cwd(), "components/launch-directories"),
      path.join(process.cwd(), "app/(directories)/launch-directories"),
      path.join(process.cwd(), "tests/launch-directories"),
    ];
    const walk = (dir) => {
      const files = [];
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) files.push(...walk(full));
        else if (/\.(ts|tsx|mjs)$/.test(entry.name)) files.push(full);
      }
      return files;
    };
    const files = dirs.flatMap(walk);
    assert.ok(files.length >= 11);
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      assert.equal(
        /[\u2014\u2013]/.test(text),
        false,
        `Found em-dash or en-dash in ${path.relative(process.cwd(), file)}`,
      );
    }
  });
});
