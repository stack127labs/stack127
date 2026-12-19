import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { comparisonPicks, comparisonRows } from "../../lib/launch-directories/compare.ts";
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
  launchTablePrice,
  normalizeSafeHttpUrl,
  parseLaunchFilterParams,
} from "../../lib/launch-directories/format.ts";
import {
  ALL_LAUNCH_GROUPS,
  buildLaunchSidebarData,
  filterDirectoriesForGroup,
  findLaunchCategory,
  formatLaunchGroupCopy,
  LAUNCH_CATEGORIES,
  LEGACY_LAUNCH_COLLECTION_REDIRECTS,
} from "../../lib/launch-directories/groups.ts";
import { recommendDirectories } from "../../lib/launch-directories/shortlist.ts";
import { buildLaunchGroupManifest } from "../../scripts/launch-directories/prepare-group-manifest.mjs";
import {
  isPreservedLaunchSubpageSlug,
  syncLaunchPages,
} from "../../scripts/launch-directories/sync-pages.mjs";
import { inspectPublishedHtml } from "../../scripts/stack127/publishing/verify.mjs";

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

describe("launch directories categories", () => {
  it("keeps all 12 category slugs unique under /launch-directories/categories and provides legacy redirects", () => {
    const categorySlugs = new Set(LAUNCH_CATEGORIES.map((g) => g.slug));
    assert.equal(categorySlugs.size, LAUNCH_CATEGORIES.length);
    assert.equal(LAUNCH_CATEGORIES.length, 12);
    assert.equal(ALL_LAUNCH_GROUPS.length, LAUNCH_CATEGORIES.length);
    for (const group of ALL_LAUNCH_GROUPS) {
      assert.equal(group.href, `/launch-directories/categories/${group.slug}`);
    }
    assert.equal(LEGACY_LAUNCH_COLLECTION_REDIRECTS.length, 5);
    for (const redirect of LEGACY_LAUNCH_COLLECTION_REDIRECTS) {
      assert.ok(redirect.source.startsWith("/launch-directories/collections/"));
      assert.ok(redirect.destination.startsWith("/launch-directories/categories/"));
      const slug = redirect.destination.slice("/launch-directories/categories/".length);
      assert.ok(findLaunchCategory(slug), `Redirect destination missing category: ${slug}`);
    }
  });

  it("supports multi-membership across trait and topic categories", () => {
    const freeDofollow = findLaunchCategory("free-dofollow");
    const highDr = findLaunchCategory("high-dr");
    const fastReview = findLaunchCategory("fast-review");
    const beforeLaunch = findLaunchCategory("before-you-launch");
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
    assert.equal(sidebar.categories.length, 12);
    assert.equal(sidebar.categories.find((c) => c.slug === "free-dofollow")?.count, 1);
    assert.equal(sidebar.categories.find((c) => c.slug === "free-to-list")?.count, 2);
    assert.equal(sidebar.categories.find((c) => c.slug === "ai-tools")?.count, 1);
  });

  it("aligns group publisher manifest copy with rendered HTML verification", () => {
    const year = 2026;
    const manifest = buildLaunchGroupManifest(SAMPLE, year);
    assert.equal(manifest.pages.length, 12);

    const freeDofollowPage = manifest.pages.find(
      (page) => page.slug === "launch-directories/categories/free-dofollow",
    );
    const freeDofollowGroup = findLaunchCategory("free-dofollow");
    assert.ok(freeDofollowPage && freeDofollowGroup);

    const rendered = formatLaunchGroupCopy(freeDofollowGroup, 1, year);
    const revision = "2026-12-19T00:00:00.000Z";
    const escapeHtml = (value) =>
      value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
    const html = `<!doctype html><html><head>
      <title>${escapeHtml(rendered.title)}</title>
      <meta name="description" content="${escapeHtml(rendered.description)}" />
      <meta name="stack127-content-revision" content="${revision}" />
      <link rel="canonical" href="https://stack127.com/${freeDofollowPage.slug}" />
    </head><body><h1>${rendered.h1}</h1></body></html>`;

    inspectPublishedHtml(html, freeDofollowPage, revision, "https://stack127.com");
  });

  it("preserves published category and launch-list pages during syncLaunchPages", async () => {
    assert.equal(isPreservedLaunchSubpageSlug("launch-directories/categories/free-dofollow"), true);
    assert.equal(isPreservedLaunchSubpageSlug("launch-directories/launch-list"), true);
    assert.equal(isPreservedLaunchSubpageSlug("launch-directories/old-retired-site"), false);

    const retiredParamCalls = [];
    const existingRows = [
      { id: 1, slug: "launch-directories/compare", page_family: "directory", is_published: true, has_directory: true },
      { id: 2, slug: "launch-directories/launch-list", page_family: "directory", is_published: true, has_directory: true },
      { id: 3, slug: "launch-directories/old-retired-site", page_family: "directory", is_published: true, has_directory: true },
      ...LAUNCH_CATEGORIES.map((group, idx) => ({
        id: 100 + idx,
        slug: group.href.slice(1),
        page_family: "directory",
        is_published: true,
        has_directory: true,
      })),
    ];

    const fakeClient = {
      async query(sql, params) {
        if (sql.includes("where slug='launch-directories'")) {
          return { rows: [{ page_family: "directory", is_published: true }] };
        }
        if (sql.includes("from public.launch_directories")) {
          return { rows: [] };
        }
        if (sql.includes("where p.slug like 'launch-directories/%'")) {
          return { rows: existingRows };
        }
        if (sql.includes("insert into public.stack127_pages")) {
          return { rows: [], rowCount: 0 };
        }
        if (sql.includes("where p.slug=any($1::text[])")) {
          return { rows: [existingRows[0]] };
        }
        if (sql.includes("set is_published=true")) {
          return { rows: [], rowCount: 0 };
        }
        if (sql.includes("set is_published=false")) {
          retiredParamCalls.push(params[0]);
          return { rows: [], rowCount: params[0].length };
        }
        throw new Error(`Unexpected SQL: ${sql}`);
      },
    };

    const result = await syncLaunchPages(fakeClient);
    assert.equal(result.unpublished, 1);
    assert.deepEqual(retiredParamCalls, [[3]]);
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
  it("shows the cheapest listing and the correct billing period", () => {
    const paid = { ...SAMPLE[2], tierCount: 1, billing: "once", costLabel: "$99 once" };
    assert.equal(launchTablePrice(SAMPLE[0]), "Free");
    assert.equal(launchTablePrice(paid), "$99 once");
    assert.equal(launchTablePrice({ ...paid, tierCount: 2 }), "From $99");
    assert.equal(launchTablePrice({ ...paid, billing: "month" }), "From $99/mo");
    assert.equal(launchTablePrice({ ...paid, billing: "year" }), "From $99/yr");
    assert.equal(launchTablePrice({ ...paid, lowestPaidPriceUsd: null }), "Paid");
    assert.equal(launchTablePrice(SAMPLE[3]), null);
  });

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

describe("Launch shortlist", () => {
  const pick = (slugs, overrides = {}) => recommendDirectories(
    slugs.map(slug => typeof slug === "string" ? {...SAMPLE[0],slug} : slug),
    {products:["saas"],budget:"free",link:"any",stage:"ready",...overrides}
  ).map(row => row.slug);
  it("only includes verified submission pages and applies the budget per listing", () => {
    const paid = {...SAMPLE[0],slug:"startup-fame",costKind:"paid",lowestPaidPriceUsd:49};
    const unavailable = {...SAMPLE[0],slug:"uneed",submissionStatus:"unavailable"};
    const rows=[paid,unavailable,{...paid,slug:"fazier",lowestPaidPriceUsd:50},{...paid,slug:"tinylaunch",lowestPaidPriceUsd:null},{...paid,slug:"launchit",billing:"month"}];
    assert.deepEqual(pick(rows),[]);
    assert.deepEqual(pick(rows,{budget:"under50"}),["startup-fame"]);
    assert.equal(pick(rows,{budget:"any"}).length,4);
  });
  it("matches only confirmed link types unless any is selected", () => {
    const rows = [SAMPLE[0], {...SAMPLE[0], slug:"fazier", linkTypeKind:"nofollow"}, {...SAMPLE[0], slug:"uneed", linkTypeKind:"varies"}, {...SAMPLE[0], slug:"tinylaunch", linkTypeKind:"unknown"}];
    assert.equal(pick(rows).length,4);
    assert.deepEqual(pick(rows,{link:"dofollow"}),["startup-fame"]);
    assert.deepEqual(pick(rows,{link:"nofollow"}),["fazier"]);
  });
  it("separates waitlists, launch boards and live product directories",()=>{
    const rows=["betabound","product-hunt","capterra","startups-lab"];
    assert.deepEqual(pick(rows,{stage:"early"}),["betabound"]);
    assert.deepEqual(pick(rows),["product-hunt"]);
    assert.deepEqual(pick(rows,{stage:"live"}),["capterra","product-hunt"]);
  });
  it("combines product types without duplicate recommendations",()=>{
    const rows=["sourceforge","devhunt","pitchwall","sideprojectors","toolpilot-ai"];
    assert.deepEqual(pick(rows,{products:["developer","open"]}),["sourceforge","devhunt","sideprojectors"]);
    assert.deepEqual(pick(rows,{products:["ai","saas"]}),["pitchwall","toolpilot-ai","sideprojectors"]);
  });
});

describe("Launch directory comparison", () => {
  it("opens up to three distinct published picks in link order", () => {
    const catalog = new Map(SAMPLE.map(row => [row.slug, row]));
    const [a,b,c,d] = SAMPLE;
    assert.deepEqual(comparisonPicks(null, catalog), []);
    assert.deepEqual(comparisonPicks("unknown,,", catalog), []);
    assert.deepEqual(comparisonPicks([b.slug,"unknown",b.slug,a.slug,c.slug,d.slug].join(","), catalog), [b,a,c]);
  });

  it("compares displayed prices, hides identical facts and preserves unknowns", () => {
    const a = {...SAMPLE[0], listingIndexed:false, domainRating:0, backlinkPolicy:null};
    const b = {...a, costKind:"free", listingIndexed:null, domainRating:null};
    const all = comparisonRows([a,b], false);
    assert.deepEqual(all.find(row=>row.label==="Price").values,["Free","Free"]);
    assert.equal(all.some(row=>row.label==="Backlink"),false);
    const differing = comparisonRows([a,b], true);
    assert.deepEqual(differing.map(row=>row.values), [["0",null],["No",null]]);
    assert.deepEqual(comparisonRows([a,a], true), []);
  });
});
