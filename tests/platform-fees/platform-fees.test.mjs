import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  buildCardTiers,
  calculatePayout,
  DEFAULT_FEE_FILTER_STATE,
  extractCompactExtra,
  extractCompactStart,
  filterAndSortFeeCards,
  formatCompactHeroRate,
  formatKeepPercent,
  isNumericHero,
  parseFeeBounds,
  parseFeeFilterParams,
  parseUsdFixedExtra,
  payModelForRate,
  serializeFeeFilterParams,
} from "../../lib/platform-fees/calc.ts";
import { PLATFORM_CATEGORY_GUIDES } from "../../lib/platform-fees/category-guides.generated.ts";
import {
  CATEGORY_SHORT_LABELS,
  categoryShortLabel,
  PLATFORM_FEES_BASE_PATH,
  platformFeesCategoryCopy,
  platformFeesHubCopy,
} from "../../lib/platform-fees/copy.ts";
import { feeGroups } from "../../lib/platform-fees/groups.ts";
import {
  categoryPath,
  categorySlug,
  findSectionByCategorySlug,
  LEGACY_FEE_GROUP_REDIRECTS,
} from "../../lib/platform-fees/section-routes.ts";
import { PLATFORM_TIER_TOOLTIPS } from "../../lib/platform-fees/tier-tooltips.generated.ts";

const sampleCards = [
  {
    id: "digital-download-stores-and-marketplaces--gumroad",
    name: "Gumroad",
    summary: "Sell digital products and memberships",
    url: "https://gumroad.com",
    pricingUrl: "https://gumroad.com/pricing",
    icon: "/platform-fees/icons/gumroad-com.png",
    take: { value: "10%", extra: "+ 50¢", percent: 10, label: "Direct sales" },
    tiers: [
      {
        key: "0-10%+50¢",
        label: "Direct",
        display: "10%+50¢",
        tooltip: "Direct sales cost 10% + $0.50 plus payment processing.",
        percent: 10,
        fixedUsd: 0.5,
        minFeeUsd: null,
        maxFeeUsd: null,
        unparsedExtra: null,
        unparsedBound: null,
        isNumeric: true,
        payModel: "Percentage fee",
      },
      {
        key: "1-30%",
        label: "Discover",
        display: "30%",
        tooltip: "Gumroad Discover marketplace sales take a flat 30%.",
        percent: 30,
        fixedUsd: 0,
        minFeeUsd: null,
        maxFeeUsd: null,
        unparsedExtra: null,
        unparsedBound: null,
        isNumeric: true,
        payModel: "Percentage fee",
      },
    ],
    start: "Free",
    extra: "+2.9%+30¢",
    calculatorHref: null,
    checked: { iso: "2026-11-02", label: "Nov 2, 2026" },
    sources: [{ url: "https://gumroad.com/pricing", label: "Gumroad pricing" }],
    sectionId: "digital-download-stores-and-marketplaces",
    sectionSlug: "digital-downloads",
    sectionName: "Digital download stores",
    sectionHref: "/platform-fees/categories/digital-downloads",
    categorySlugs: ["digital-downloads", "course-platforms", "communities"],
    groupSlug: "digital-products-and-stores",
    groupName: "Digital products and stores",
  },
  {
    id: "software-and-saas-checkout-services--paddle",
    name: "Paddle",
    summary: "Merchant of record billing for SaaS",
    url: "https://paddle.com",
    pricingUrl: "https://paddle.com/pricing",
    icon: "/platform-fees/icons/www-paddle-com.png",
    take: { value: "5%", extra: "+ 50¢", percent: 5, label: "Per checkout sale" },
    tiers: [
      {
        key: "0-5%+50¢",
        label: "Checkout",
        display: "5%+50¢",
        tooltip: "Per checkout sale (5%+50¢).",
        percent: 5,
        fixedUsd: 0.5,
        minFeeUsd: null,
        maxFeeUsd: null,
        unparsedExtra: null,
        unparsedBound: null,
        isNumeric: true,
        payModel: "Percentage fee",
      },
    ],
    start: "$0/mo",
    extra: "Included",
    calculatorHref: null,
    checked: { iso: "2026-11-02", label: "Nov 2, 2026" },
    sources: [{ url: "https://paddle.com/pricing", label: "Paddle pricing" }],
    sectionId: "software-and-saas-checkout-services",
    sectionSlug: "software-checkout",
    sectionName: "SaaS checkout (MoR)",
    sectionHref: "/platform-fees/categories/software-checkout",
    categorySlugs: ["software-checkout", "digital-downloads"],
    groupSlug: "payments",
    groupName: "Payments",
  },
  {
    id: "creator-merchandise-and-print-on-demand--teepublic",
    name: "TeePublic",
    summary: "Fixed payout print on demand merch",
    url: "https://teepublic.com",
    pricingUrl: "https://teepublic.com/earnings",
    icon: "/platform-fees/icons/www-teepublic-com.png",
    take: { value: "$4", percent: null, label: "Artisan tee" },
    tiers: [
      {
        key: "0-$4",
        label: "Regular",
        display: "$4",
        tooltip: "Artisan tee regular payout ($4).",
        percent: null,
        fixedUsd: 0,
        minFeeUsd: null,
        maxFeeUsd: null,
        unparsedExtra: null,
        unparsedBound: null,
        isNumeric: true,
        payModel: "Fixed payout",
      },
    ],
    start: "Free",
    extra: "Included",
    calculatorHref: null,
    checked: { iso: "2026-09-30", label: "Sep 30, 2026" },
    sources: [{ url: "https://teepublic.com/earnings", label: "TeePublic earnings" }],
    sectionId: "creator-merchandise-and-print-on-demand",
    sectionSlug: "merch-and-print-on-demand",
    sectionName: "Merch & print on demand",
    sectionHref: "/platform-fees/categories/merch-and-print-on-demand",
    categorySlugs: ["merch-and-print-on-demand"],
    groupSlug: "digital-products-and-stores",
    groupName: "Digital products and stores",
  },
];

test("parseUsdFixedExtra parses explicit USD amounts and rejects foreign/variable extras", () => {
  assert.equal(parseUsdFixedExtra(undefined), 0);
  assert.equal(parseUsdFixedExtra(""), 0);
  assert.equal(parseUsdFixedExtra("+ 50¢"), 0.5);
  assert.equal(parseUsdFixedExtra("+ 30¢"), 0.3);
  assert.equal(parseUsdFixedExtra("+ $1"), 1);
  assert.equal(parseUsdFixedExtra("+ $1.79"), 1.79);
  assert.equal(parseUsdFixedExtra("+ €0.25"), null);
  assert.equal(parseUsdFixedExtra("+ ₹3"), null);
  assert.equal(parseUsdFixedExtra("+ fixed fee"), null);
});

test("calculatePayout handles standard rates, tiny sales with negative keep, and non-USD extras", () => {
  const paddle = calculatePayout(100, { percent: 5, fixedUsd: 0.5, unparsedExtra: null });
  assert.deepEqual(paddle, {
    saleAmount: 100,
    feeUsd: 5.5,
    keepUsd: 94.5,
    keepPercent: 94.5,
    unparsedExtra: null,
    unparsedBound: null,
  });

  const tiny = calculatePayout(0.25, { percent: 5, fixedUsd: 0.5, unparsedExtra: null });
  assert.deepEqual(tiny, {
    saleAmount: 0.25,
    feeUsd: 0.5125,
    keepUsd: -0.2625,
    keepPercent: 0,
    unparsedExtra: null,
    unparsedBound: null,
  });

  const nonUsd = calculatePayout(100, { percent: 1.8, fixedUsd: null, unparsedExtra: "+ €0.25" });
  assert.deepEqual(nonUsd, {
    saleAmount: 100,
    feeUsd: 1.8,
    keepUsd: 98.2,
    keepPercent: 98.2,
    unparsedExtra: "+ €0.25",
    unparsedBound: null,
  });

  assert.equal(calculatePayout(0, { percent: 5, fixedUsd: 0.5, unparsedExtra: null }), null);
  assert.equal(calculatePayout(100, { percent: null, fixedUsd: 0, unparsedExtra: null }), null);
});

test("formatKeepPercent and formatCompactHeroRate format rates cleanly", () => {
  assert.equal(formatKeepPercent(30), "70%");
  assert.equal(formatKeepPercent(2.99), "97.01%");
  assert.equal(formatCompactHeroRate({ value: "5%", extra: "+ 50¢" }), "5%+50¢");
  assert.equal(formatCompactHeroRate({ value: "10\u201320%" }), "10-20%");
  assert.equal(isNumericHero("30%"), true);
  assert.equal(isNumericHero("10%+50¢"), true);
  assert.equal(isNumericHero("10-20%"), true);
  assert.equal(isNumericHero("$4"), true);
  assert.equal(isNumericHero("85¢"), true);
  assert.equal(isNumericHero("Fee not disclosed"), false);
  assert.equal(isNumericHero("Your own checkout"), false);
});

test("payModelForRate distinguishes fixed fees from fixed payouts and handles cents", () => {
  assert.equal(
    payModelForRate(
      { value: "$4", label: "Your pay per Artisan tee", percent: null },
      "Creator earnings",
    ),
    "Fixed payout",
  );
  assert.equal(
    payModelForRate({ value: "$5", label: "Per enrollment, Starter", percent: null }, "Platform fee"),
    "Fixed fee",
  );
  assert.equal(
    payModelForRate({ value: "85¢", label: "Per paid ticket", percent: null }, "Ticket fee"),
    "Fixed fee",
  );
  assert.equal(
    payModelForRate({ value: "10\u201320%", label: "New installs", percent: null }),
    "Variable rate",
  );
  assert.equal(
    payModelForRate({ value: "Your own checkout", label: "Billing", percent: null }),
    "Own checkout",
  );
  assert.equal(
    payModelForRate({ value: "Fee not disclosed", label: "Store", percent: null }),
    "Not disclosed",
  );
  assert.equal(
    payModelForRate({ value: "Set by agreement", label: "Console", percent: null }),
    "Custom agreement",
  );
});

test("parseFeeBounds and calculatePayout honor unconditional bounds and keep conditional minimums as notes", () => {
  // Conditional subset minimum on Freelancer ("Hourly and fixed-price") stays as note so hourly $10 -> $9 kept
  assert.deepEqual(
    parseFeeBounds({ label: "Hourly and fixed-price", note: "At least $5 on fixed-price" }),
    { minFeeUsd: null, maxFeeUsd: null, unparsedBound: "min $5 fixed-price" },
  );
  // Unconditional minimum ("$8 minimum") enforces floor
  assert.deepEqual(parseFeeBounds({ label: "Standard", note: "$8 minimum" }), {
    minFeeUsd: 8,
    maxFeeUsd: null,
    unparsedBound: null,
  });
  assert.deepEqual(
    parseFeeBounds({ label: "Under $10k yearly sales", note: "Max $100 per order" }),
    { minFeeUsd: null, maxFeeUsd: 100, unparsedBound: null },
  );
  assert.deepEqual(parseFeeBounds({ label: "Paid tickets", note: "Before tax, max €15" }), {
    minFeeUsd: null,
    maxFeeUsd: null,
    unparsedBound: "max €15",
  });
  assert.deepEqual(parseFeeBounds({ label: "Or $4 a month", note: "Whichever is higher" }), {
    minFeeUsd: null,
    maxFeeUsd: null,
    unparsedBound: "min $4/mo",
  });
  assert.deepEqual(parseFeeBounds({ label: "Free account", note: "You keep at least 70%" }), {
    minFeeUsd: null,
    maxFeeUsd: null,
    unparsedBound: null,
  });
  // Revenue thresholds and plan names must never become fee caps (ONE store, Ulule, Beacons, Hotmart)
  assert.deepEqual(
    parseFeeBounds({ label: "Small developers", note: "Up to $5,000 a month" }),
    { minFeeUsd: null, maxFeeUsd: null, unparsedBound: null },
  );
  assert.deepEqual(parseFeeBounds({ label: "Cards, up to €100K", note: "Before VAT" }), {
    minFeeUsd: null,
    maxFeeUsd: null,
    unparsedBound: null,
  });
  assert.deepEqual(parseFeeBounds({ label: "Plus and Max", note: "Plus $10, Max $100" }), {
    minFeeUsd: null,
    maxFeeUsd: null,
    unparsedBound: null,
  });
  assert.deepEqual(parseFeeBounds({ label: "One-time", note: "15%, capped at $1.50" }), {
    minFeeUsd: null,
    maxFeeUsd: 1.5,
    unparsedBound: null,
  });

  // AirGigs $8 min on $10 sale -> $2 kept
  const airgigsTopRated = calculatePayout(10, {
    percent: 10,
    fixedUsd: 0,
    minFeeUsd: 8,
    maxFeeUsd: null,
    unparsedExtra: null,
    unparsedBound: null,
  });
  assert.deepEqual(airgigsTopRated, {
    saleAmount: 10,
    feeUsd: 8,
    keepUsd: 2,
    keepPercent: 20,
    unparsedExtra: null,
    unparsedBound: null,
  });

  const capped = calculatePayout(1000, {
    percent: 15,
    fixedUsd: 0,
    minFeeUsd: null,
    maxFeeUsd: 100,
    unparsedExtra: null,
    unparsedBound: null,
  });
  assert.deepEqual(capped, {
    saleAmount: 1000,
    feeUsd: 100,
    keepUsd: 900,
    keepPercent: 90,
    unparsedExtra: null,
    unparsedBound: null,
  });
});

test("buildCardTiers filters processing/ancillary groups, inherits fact minimums, preserves bounded tiers, and applies tooltip overrides", () => {
  const steadyTiers = buildCardTiers(
    {
      owner: "Steady",
      tag: "Memberships",
      take: { label: "Commission", value: "10%", percent: 10, fact_key: "fact-2" },
      second: {
        label: "Card payments",
        value: "1.9%",
        extra: "+ 30¢",
        percent: 1.9,
        fact_key: "fact-3",
      },
      lines: [],
      groups: [
        {
          label: "Steady",
          rates: [{ label: "Commission", value: "10%", percent: 10, fact_key: "fact-2" }],
        },
        {
          label: "Payment fees, USD",
          rates: [
            {
              label: "Card payments",
              value: "1.9%",
              extra: "+ 30¢",
              percent: 1.9,
              fact_key: "fact-3",
            },
            {
              label: "PayPal",
              value: "2.49%",
              extra: "+ 35¢",
              percent: 2.49,
              fact_key: "fact-3",
            },
          ],
        },
      ],
    },
    [
      { key: "fact-1", label: "Plan cost" },
      { key: "fact-2", label: "Membership fee" },
      { key: "fact-3", label: "Payment processing" },
    ],
  );
  assert.equal(steadyTiers.length, 1);

  // Uscreen per-subscriber charge must not become a replacement tier for sales fee
  const uscreenTiers = buildCardTiers(
    {
      owner: "Uscreen",
      tag: "Video",
      take: { label: "Starter, one-time sales", value: "10%", percent: 10, fact_key: "fact-2" },
      second: { label: "Growth and up", value: "5%", percent: 5, fact_key: "fact-2" },
      lines: [],
      groups: [
        {
          label: "One-time sales",
          rates: [
            { label: "Starter, one-time sales", value: "10%", percent: 10, fact_key: "fact-2" },
            { label: "Growth and up", value: "5%", percent: 5, fact_key: "fact-2" },
          ],
        },
        {
          label: "Per subscriber, each month",
          rates: [{ label: "Starter", value: "$0", percent: null, fact_key: "fact-4" }],
        },
      ],
    },
    [
      { key: "fact-2", label: "Sales fee" },
      { key: "fact-4", label: "Subscriber charge" },
    ],
    { "0-10%": "Starter plan takes 10% on one-time sales." },
  );
  assert.equal(uscreenTiers.length, 2);
  assert.equal(uscreenTiers[0].tooltip, "Starter plan takes 10% on one-time sales.");

  // AirGigs Top Rated inherits order minimum ($8) from card.lines keyed to fact-1
  const airgigsTiers = buildCardTiers(
    {
      owner: "AirGigs",
      tag: "Music",
      take: { label: "Standard", value: "15%", percent: 15, fact_key: "fact-1" },
      second: { label: "Top Rated", value: "10%", percent: 10, fact_key: "fact-1" },
      lines: [{ label: "Minimum fee", value: "$8 per order", fact_key: "fact-1" }],
      groups: [
        {
          label: "AirGigs",
          rates: [
            { label: "Standard", value: "15%", percent: 15, note: "$8 minimum", fact_key: "fact-1" },
            { label: "Top Rated", value: "10%", percent: 10, fact_key: "fact-1" },
          ],
        },
      ],
    },
    [{ key: "fact-1", label: "Seller fee" }],
  );
  assert.equal(airgigsTiers[0].minFeeUsd, 8);
  assert.equal(airgigsTiers[1].minFeeUsd, 8);

  // LANDR preserves post-cancellation monthly minimum as a distinct tier alongside Free releases (15%)
  const landrTiers = buildCardTiers(
    {
      owner: "LANDR",
      tag: "Music",
      take: { label: "Paid plan", value: "0%", percent: 0, fact_key: "fact-3" },
      second: { label: "Free releases", value: "15%", percent: 15, fact_key: "fact-3" },
      lines: [],
      groups: [
        {
          label: "LANDR",
          rates: [
            { label: "Paid plan", value: "0%", percent: 0, fact_key: "fact-3" },
            { label: "Free releases", value: "15%", percent: 15, fact_key: "fact-3" },
          ],
        },
        {
          label: "After cancelling",
          rates: [
            {
              label: "Or $4 a month",
              value: "15%",
              percent: null,
              note: "Whichever is higher",
              fact_key: "fact-3",
            },
          ],
        },
      ],
    },
    [{ key: "fact-3", label: "Service share" }],
  );
  assert.equal(landrTiers.length, 3);
  assert.equal(landrTiers[2].label, "Cancelled");
  assert.equal(landrTiers[2].unparsedBound, "min $4/mo");
});

test("extractCompactStart and extractCompactExtra handle all edge cases cleanly", () => {
  const fields = [
    { key: "fact-1", label: "Plan cost" },
    { key: "fact-2", label: "Platform fee" },
    { key: "fact-3", label: "Payment processing" },
  ];

  // Free plans are not overridden by optional upgrades or transaction-fee facts
  assert.equal(
    extractCompactStart(
      {
        card: {
          tag: "Memberships",
          take: { label: "Memberships", value: "5%", percent: 5, fact_key: "fact-2" },
          lines: [{ label: "Pro", value: "$19 a month", fact_key: "fact-1" }],
          groups: [],
        },
        facts: [{ key: "fact-1", state: "verified", value: "Free plan; Pro $19/month." }],
      },
      fields,
    ),
    "Free",
  );
  assert.equal(
    extractCompactStart(
      {
        card: {
          tag: "SaaS",
          take: { label: "First $50k", value: "3.8%", extra: "+ 50¢", percent: 3.8, fact_key: "fact-2" },
          lines: [{ label: "Start", value: "No setup or monthly fee", fact_key: "fact-1" }],
          groups: [],
        },
        facts: [
          { key: "fact-1", state: "verified", value: "No setup or monthly fee." },
          { key: "fact-2", state: "verified", value: "3.8% + $0.50 per sale on the first $50k/month." },
        ],
      },
      fields,
    ),
    "Free",
  );
  assert.equal(
    extractCompactStart(
      {
        card: {
          tag: "Tips",
          take: { label: "Commission", value: "0%", percent: 0, fact_key: "fact-2" },
          lines: [{ label: "Tip pages", value: "Free", fact_key: "fact-1" }],
          groups: [],
        },
        facts: [
          { key: "fact-1", state: "verified", value: "Tip pages are free; Ultra is optional." },
          { key: "fact-3", state: "verified", value: "Stripe card tips: 2.9% + $0.30." },
        ],
      },
      [{ key: "fact-1", label: "Creator cost" }],
    ),
    "Free",
  );

  // Connects priced per item never inherit "/mo" from a separate optional subscription sentence
  assert.equal(
    extractCompactStart(
      {
        card: {
          tag: "Freelance",
          take: { label: "Marketplace", value: "0-15%", percent: null, fact_key: "fact-1" },
          lines: [{ label: "Connects", value: "15¢ each", fact_key: "fact-2" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-2",
            state: "verified",
            value: "Connects cost $0.15 each; Optional Freelancer Plus is $19.99/month.",
          },
        ],
      },
      [{ key: "fact-2", label: "Required seller cost" }],
    ),
    "15¢ each",
  );

  // INR currencies, paired ranges, and small listing prices ($0.20) stay accurate
  assert.equal(
    extractCompactStart(
      {
        card: {
          tag: "Courses",
          take: { label: "Pro", value: "10%", percent: 10, fact_key: "fact-2" },
          lines: [{ label: "Plans", value: "From ₹26,997 a year", fact_key: "fact-1" }],
          groups: [],
        },
        facts: [{ key: "fact-1", state: "verified", value: "Annual plans: Professional ₹26,997." }],
      },
      fields,
    ),
    "₹26,997/yr",
  );
  assert.equal(
    extractCompactStart(
      {
        card: {
          tag: "Digital",
          take: { label: "Pro", value: "2.9%", percent: 2.9, fact_key: "fact-2" },
          lines: [{ label: "Plans", value: "$20.75 or $66.58 a month", fact_key: "fact-1" }],
          groups: [],
        },
        facts: [{ key: "fact-1", state: "verified", value: "Annual billing: Pro $20.75/mo." }],
      },
      fields,
    ),
    "$20.75/mo",
  );
  assert.equal(
    extractCompactStart(
      {
        card: {
          tag: "Digital",
          take: { label: "Transaction", value: "6.5%", percent: 6.5, fact_key: "fact-2" },
          lines: [{ label: "Listing", value: "$0.20 each", fact_key: "fact-1" }],
          groups: [],
        },
        facts: [{ key: "fact-1", state: "verified", value: "$0.20 per listing or renewal." }],
      },
      fields,
    ),
    "$0.20 each",
  );

  // Extra extraction ignores withholding/royalties and preserves decimals
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "Music",
          take: { label: "Stores", value: "9%", percent: 9, fact_key: "fact-3" },
          lines: [{ label: "Payouts", value: "Weekly", fact_key: "fact-4" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-4",
            state: "verified",
            value:
              "Fees: PayPal $2.50, wires $10-25; default withholding is 24% US or 30% non-US without valid tax info.",
          },
        ],
      },
      [{ key: "fact-4", label: "Extra deductions" }],
    ),
    "+payout fee",
  );
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "Payments",
          take: { label: "US cards", value: "2.9%", extra: "+ 30¢", percent: 2.9, fact_key: "fact-2" },
          lines: [{ label: "Start", value: "Free", fact_key: "fact-1" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-3",
            state: "verified",
            value: "US cards: +1.5% international; +1% if currency conversion is required",
          },
        ],
      },
      [{ key: "fact-3", label: "International payment fee" }],
    ),
    "+1.5% intl",
  );
  // Stripe Managed Payments surfaces processing (+2.9%+30¢) ahead of "Sales tax: Stripe handles it"
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "MoR",
          take: { label: "On top", value: "3.5%", percent: 3.5, fact_key: "fact-2" },
          lines: [
            { label: "Start", value: "No monthly fee", fact_key: "fact-1" },
            { label: "Stripe fees", value: "From 2.9% + 30¢ in US", fact_key: "fact-3" },
            { label: "Sales tax", value: "Stripe handles it", fact_key: "fact-4" },
          ],
          groups: [],
        },
        facts: [
          {
            key: "fact-3",
            state: "variable",
            value: "Standard Stripe processing is extra; US cards start at 2.9% + $0.30.",
          },
        ],
      },
      [{ key: "fact-3", label: "Payment processing" }],
    ),
    "+2.9%+30¢",
  );
  // Creem includes payment processing
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "MoR",
          take: { label: "Per sale", value: "3.9%", extra: "+ 40¢", percent: 3.9, fact_key: "fact-2" },
          lines: [{ label: "Start", value: "$0 a month", fact_key: "fact-1" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-3",
            state: "verified",
            value: "Transaction rate includes payment processing.",
          },
        ],
      },
      [{ key: "fact-3", label: "Payment processing" }],
    ),
    "Included",
  );
  // Discord Server Subscriptions extracts 6% desktop processing from structured Payment processing fact
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "Communities",
          take: { label: "Subs", value: "10%", percent: 10, fact_key: "fact-2" },
          lines: [{ label: "Plan", value: "None", fact_key: "fact-1" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-3",
            state: "variable",
            value: "Monetization Terms: 6% on desktop and browser; 30% on iOS.",
          },
        ],
      },
      [{ key: "fact-3", label: "Payment processing" }],
    ),
    "+6%",
  );
  // AirGigs & Ulule skip buyer/backer-paid fees
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "Music",
          note: "Buyers pay 4.7% by card or 2.9% by ACH to fund orders.",
          take: { label: "Standard", value: "15%", percent: 15, fact_key: "fact-1" },
          lines: [{ label: "Activation", value: "$20 once", fact_key: "fact-2" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-3",
            state: "verified",
            value: "Account funding fee: 4.7% by card or 2.9% by ACH. Payout providers may charge separately.",
          },
        ],
      },
      [{ key: "fact-3", label: "Payment and withdrawal charges" }],
    ),
    "+payout fee",
  );
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "Crowdfunding",
          take: { label: "Cards", value: "6.67%", percent: 6.67, fact_key: "fact-2" },
          lines: [{ label: "Backers pay", value: "€0.10 + 2.2%", fact_key: "fact-3" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-3",
            state: "verified",
            value: "Backers pay €0.10 + 2.2% VAT-included service fee per contribution; it does not reduce creator proceeds.",
          },
        ],
      },
      [{ key: "fact-3", label: "Payment processing" }],
    ),
    "None listed",
  );
  // Apple Books ("No file delivery fee"), elementary AppCenter ("Billing"), Framer Templates ("Own gateway"), FanFix ("Not listed")
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "Ebooks",
          take: { label: "Ebooks", value: "30%", percent: 30, fact_key: "fact-2" },
          lines: [{ label: "Start", value: "Free", fact_key: "fact-3" }],
          groups: [],
        },
        facts: [{ key: "fact-3", state: "verified", value: "No file delivery fee." }],
      },
      [{ key: "fact-3", label: "Per-copy deductions" }],
    ),
    "Included",
  );
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "Linux",
          take: { label: "Each payment", value: "30%", percent: 30, fact_key: "fact-2" },
          lines: [{ label: "Start", value: "Free", fact_key: "fact-3" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-4",
            state: "verified",
            value: "The 30% share covers distribution and payment processing.",
          },
        ],
      },
      [{ key: "fact-4", label: "Billing" }],
    ),
    "Included",
  );
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "Fan",
          take: { label: "Fan payments", value: "20%", percent: 20, fact_key: "fact-2" },
          lines: [{ label: "Start", value: "Free", fact_key: "fact-1" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-3",
            state: "variable",
            value:
              "FanFix doesn't publish a creator processing rate. Its 2024 fan payment terms list a 13% card surcharge.",
          },
        ],
      },
      [{ key: "fact-3", label: "Payment processing" }],
    ),
    "Not listed",
  );
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "Templates",
          take: { label: "Framer", value: "0%", percent: 0, fact_key: "fact-2" },
          lines: [{ label: "Checkout", value: "Your own provider", fact_key: "fact-1" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-5",
            state: "verified",
            value: "Creators handle checkout, product delivery, and refunds. Checkout fees depend on the provider.",
          },
        ],
      },
      [{ key: "fact-5", label: "Extra deductions" }],
    ),
    "Own gateway",
  );
  // Start cost guardrails: not_public never becomes Free, Supercast keeps /sub/mo, payout minimums & "without review" are not misclassified
  assert.equal(
    extractCompactStart(
      {
        card: {
          tag: "Store",
          take: { label: "Standard", value: "20%", percent: 20, fact_key: "fact-2" },
          lines: [{ label: "Start", value: "None listed", fact_key: "fact-1" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-1",
            state: "not_public",
            value: "Developer docs do not state a separate signup or annual registration fee.",
          },
        ],
      },
      [{ key: "fact-1", label: "Developer cost" }],
    ),
    "Not listed",
  );
  assert.equal(
    extractCompactStart(
      {
        card: {
          tag: "Podcasts",
          take: { label: "Memberships", value: "0%", percent: 0, fact_key: "fact-3" },
          lines: [{ label: "Per subscriber", value: "59¢ a month", fact_key: "fact-2" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-2",
            state: "verified",
            value: "$0.59 per subscriber per month, plus Stripe fees.",
          },
        ],
      },
      [{ key: "fact-2", label: "Plan cost" }],
    ),
    "$0.59/sub/mo",
  );
  assert.equal(
    extractCompactStart(
      {
        card: {
          tag: "Templates",
          take: { label: "Framer", value: "0%", percent: 0, fact_key: "fact-2" },
          lines: [],
          groups: [],
        },
        facts: [
          {
            key: "fact-3",
            state: "not_public",
            value: "Templates publish immediately without review; no public listing fee is stated.",
          },
        ],
      },
      [{ key: "fact-3", label: "Required seller cost" }],
    ),
    "Not listed",
  );
  assert.equal(
    extractCompactStart(
      {
        card: {
          tag: "Datasets",
          take: { label: "Shared", value: "50%", percent: 50, fact_key: "fact-2" },
          lines: [],
          groups: [],
        },
        facts: [
          {
            key: "fact-3",
            state: "not_public",
            value: "Payout minimums are $30 PayPal or $50 Payoneer; Transfer fees may apply.",
          },
        ],
      },
      [{ key: "fact-3", label: "Required seller cost" }],
    ),
    "Not listed",
  );
  assert.equal(
    extractCompactStart(
      {
        card: {
          tag: "Merch",
          take: { label: "Base", value: "Base cost", percent: null, fact_key: "fact-2" },
          lines: [],
          groups: [],
        },
        facts: [
          {
            key: "fact-1",
            state: "verified",
            value: "No membership or hidden fees",
          },
        ],
      },
      [{ key: "fact-1", label: "Plan cost" }],
    ),
    "Free",
  );
  // Chrome Web Store: secondary "adding members ... is free" never overrides "$5 once" registration fee
  assert.equal(
    extractCompactStart(
      {
        card: {
          tag: "Extensions",
          take: { label: "Checkout", value: "Your own checkout", percent: null, fact_key: "fact-3" },
          lines: [{ label: "Start", value: "$5 once", fact_key: "fact-1" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-1",
            state: "verified",
            value: "New publisher registration is $5 once; adding members to an existing publisher is free.",
          },
        ],
      },
      [{ key: "fact-1", label: "Publishing cost" }],
    ),
    "$5 once",
  );
  // GrowthMentor hourly pricing threshold never becomes Start cost
  assert.equal(
    extractCompactStart(
      {
        card: {
          tag: "Mentoring",
          take: { label: "Standard", value: "15%", percent: 15, fact_key: "fact-2" },
          lines: [{ label: "Paid rate", value: "After 3 reviews", fact_key: "fact-1" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-1",
            state: "verified",
            value:
              "Mentors offer free first sessions and can set a paid rate after 3 reviews; charging over $100/hour requires 10 reviews.",
          },
        ],
      },
      [{ key: "fact-1", label: "Mentor cost" }],
    ),
    "Approval",
  );
  // Inkitt linked fact surfaces "+card fees" when card line says "Card fees: Still apply"
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "Fiction",
          take: { label: "Subs", value: "0%", percent: 0, fact_key: "fact-2" },
          lines: [{ label: "Card fees", value: "Still apply", fact_key: "fact-3" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-3",
            state: "verified",
            value: "No Inkitt platform cut; payment processing fees apply.",
          },
        ],
      },
      [{ key: "fact-3", label: "Required cost" }],
    ),
    "+card fees",
  );
  // Unpublished / private extra fees stay "Not listed" (PICO Store, Adobe Exchange, Zoom, Autodesk)
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "VR",
          take: { label: "Subs", value: "Set by agreement", percent: null, fact_key: "fact-2" },
          lines: [{ label: "Payments", value: "PICO collects", fact_key: "fact-4" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-4",
            state: "not_public",
            value:
              "PICO collects user payments, but public developer terms do not state payment-processing or payout fees.",
          },
        ],
      },
      [{ key: "fact-4", label: "Payment processing" }],
    ),
    "Not listed",
  );
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "Plugins",
          take: { label: "All", value: "10%", percent: 10, fact_key: "fact-1" },
          lines: [{ label: "Checkout", value: "FastSpring", fact_key: "fact-3" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-3",
            state: "not_public",
            value:
              "FastSpring provides integrated commerce and acts as EU merchant of record for VAT; a separate processor rate is not stated.",
          },
        ],
      },
      [{ key: "fact-3", label: "Payment processing" }],
    ),
    "Not listed",
  );
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "Plugins",
          take: { label: "All", value: "0%", percent: 0, fact_key: "fact-1" },
          lines: [{ label: "Processing", value: "Taken first, rate private", fact_key: "fact-3" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-3",
            state: "not_public",
            value:
              "Autodesk designates the payment processor; its transaction cost is deducted before commission. The rate is not public.",
          },
        ],
      },
      [{ key: "fact-3", label: "Payment processing" }],
    ),
    "Not listed",
  );
  // Steam ("No separate seller processing rate is listed.") and Braip ("Payments: Card, Pix, boleto" with not_public fact) stay "Not listed"
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "Games",
          take: { label: "First $10M", value: "30%", percent: 30, fact_key: "fact-1" },
          lines: [{ label: "Start", value: "$100 per game", fact_key: "fact-2" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-3",
            state: "not_public",
            value:
              "No separate seller processing rate is listed. Monthly payout is USD by US ACH or international SWIFT.",
          },
        ],
      },
      [{ key: "fact-3", label: "Payment processing" }],
    ),
    "Not listed",
  );
  assert.equal(
    extractCompactExtra(
      {
        card: {
          tag: "Courses",
          take: { label: "General", value: "9.9%", percent: 9.9, fact_key: "fact-2" },
          lines: [{ label: "Payments", value: "Card, Pix, boleto", fact_key: "fact-3" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-3",
            state: "not_public",
            value:
              "Card, Pix and boleto are supported; no separate public rate by payment method was found.",
          },
        ],
      },
      [{ key: "fact-3", label: "Payment processing" }],
    ),
    "Not listed",
  );
  // Bookvault ("Free plan: £19.95 per title setup") and Write.as ("Free plan is $0 but registration is closed; Pro starts at $6/month") do not return "Free"
  assert.equal(
    extractCompactStart(
      {
        card: {
          tag: "Print",
          take: { label: "Direct", value: "0%", percent: 0, fact_key: "fact-2" },
          lines: [{ label: "Free plan", value: "£19.95 per title", fact_key: "fact-4" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-4",
            state: "verified",
            value:
              "Free plan: £19.95 per title setup. Indie: £24.95/month plus £4.95 per title.",
          },
        ],
      },
      [{ key: "fact-4", label: "Publishing cost" }],
    ),
    "£19.95/title",
  );
  assert.equal(
    extractCompactStart(
      {
        card: {
          tag: "Writing",
          take: { label: "Share", value: "Not public", percent: null, fact_key: "fact-3" },
          lines: [{ label: "Free plan", value: "Signups closed", fact_key: "fact-2" }],
          groups: [],
        },
        facts: [
          {
            key: "fact-2",
            state: "verified",
            value:
              "Free plan is $0 but registration is closed; Pro starts at $6/month billed annually or $9 month-to-month.",
          },
        ],
      },
      [{ key: "fact-2", label: "Plan cost" }],
    ),
    "$6/mo",
  );
});

test("filterAndSortFeeCards searches and sorts cleanly without duplicate category query state", () => {
  const byLow = filterAndSortFeeCards(sampleCards, {
    ...DEFAULT_FEE_FILTER_STATE,
    sort: "low",
  });
  assert.deepEqual(
    byLow.map((card) => card.name),
    ["Paddle", "Gumroad", "TeePublic"],
  );

  const byHigh = filterAndSortFeeCards(sampleCards, {
    ...DEFAULT_FEE_FILTER_STATE,
    sort: "high",
  });
  assert.deepEqual(
    byHigh.map((card) => card.name),
    ["Gumroad", "Paddle", "TeePublic"],
  );

  const bySearch = filterAndSortFeeCards(sampleCards, {
    ...DEFAULT_FEE_FILTER_STATE,
    q: "merchant of record",
  });
  assert.deepEqual(
    bySearch.map((card) => card.name),
    ["Paddle"],
  );

  const serialized = serializeFeeFilterParams({ q: "paddle", sort: "low" });
  assert.equal(serialized, "?q=paddle&sort=low");
  assert.deepEqual(parseFeeFilterParams(new URLSearchParams(serialized)), {
    q: "paddle",
    sort: "low",
  });
  assert.deepEqual(
    parseFeeFilterParams(new URLSearchParams("sort=bogus")),
    DEFAULT_FEE_FILTER_STATE,
  );
});

test("flat category routes, legacy redirects, 49 category guides, and tier tooltips are complete and dash-free", () => {
  assert.equal(categorySlug("payment-links-and-processing"), "payments");
  assert.equal(categoryPath("payment-links-and-processing"), "/platform-fees/categories/payments");
  assert.equal(
    categoryPath("software-and-saas-checkout-services"),
    "/platform-fees/categories/software-checkout",
  );
  assert.equal(categoryShortLabel("mobile-app-stores", "Mobile app stores"), "Mobile app stores");

  const expectedSlugs = Object.keys(CATEGORY_SHORT_LABELS);
  assert.equal(expectedSlugs.length, 49);
  assert.equal(Object.keys(PLATFORM_CATEGORY_GUIDES).length, 49);

  for (const slug of expectedSlugs) {
    const guide = PLATFORM_CATEGORY_GUIDES[slug];
    assert.ok(guide, `Missing guide for ${slug}`);
    assert.ok(guide.title.length <= 65, `Title too long for ${slug}: ${guide.title.length}`);
    assert.ok(
      guide.metaDescription.length <= 160,
      `Meta description too long for ${slug}: ${guide.metaDescription.length}`,
    );
    assert.ok(/<mark>[^<]+<\/mark>/.test(guide.h1), `Missing <mark> in h1 for ${slug}`);
    const words = guide.sections
      .flatMap((section) => [section.heading, ...section.paragraphs])
      .join(" ")
      .trim()
      .split(/\s+/).length;
    assert.ok(words >= 75 && words <= 300, `Word count out of range for ${slug}: ${words}`);
  }

  // Every generated tier tooltip is non-empty and dash-free
  assert.ok(Object.keys(PLATFORM_TIER_TOOLTIPS).length >= 250);
  for (const [id, tips] of Object.entries(PLATFORM_TIER_TOOLTIPS)) {
    for (const [key, tip] of Object.entries(tips)) {
      assert.ok(tip.trim().length > 10, `Empty/short tooltip for ${id} ${key}`);
      assert.ok(!/[\u2013\u2014]/.test(tip), `Dash in tooltip for ${id} ${key}`);
    }
  }

  assert.equal(LEGACY_FEE_GROUP_REDIRECTS.length, feeGroups.length);
  for (const group of feeGroups) {
    assert.ok(
      LEGACY_FEE_GROUP_REDIRECTS.some((item) => item.source === `/platform-fees/${group.slug}`),
      `Missing legacy redirect for ${group.slug}`,
    );
  }

  const found = findSectionByCategorySlug(
    [
      {
        id: "software-and-saas-checkout-services",
        name: "Software and SaaS checkout services",
        sort_order: 1,
        fields: [],
        icon: "CreditCard",
        group_name: "Payments",
        intro: "Test intro",
        meta_title: "SaaS Checkout Fees",
        meta_description: "Compare SaaS checkout fees.",
        related_sections: [],
      },
    ],
    "software-checkout",
  );
  assert.ok(found);
  const copy = platformFeesCategoryCopy(found);
  assert.ok(copy.title.length <= 65);
  assert.ok(!/[\u2013\u2014]/.test(`${copy.title} ${copy.h1} ${copy.description}`));

  const hubCopy = platformFeesHubCopy(542, 49);
  assert.equal(PLATFORM_FEES_BASE_PATH, "/platform-fees");
  assert.ok(hubCopy.title.length <= 65);
  assert.ok(hubCopy.h1.includes("540+"));
  assert.ok(!/[\u2013\u2014]/.test(`${hubCopy.title} ${hubCopy.h1} ${hubCopy.description}`));
});

test("platform-fees source and generated files contain zero em or en dashes", () => {
  const root = process.cwd();
  const files = [
    "lib/platform-fees/calc.ts",
    "lib/platform-fees/copy.ts",
    "lib/platform-fees/data.ts",
    "lib/platform-fees/section-routes.ts",
    "lib/platform-fees/category-guides.generated.ts",
    "lib/platform-fees/tier-tooltips.generated.ts",
    "components/platform-fees/fee-card.tsx",
    "components/platform-fees/fee-category-grid.tsx",
    "components/platform-fees/fee-directory-browser.tsx",
    "components/platform-fees/fee-icons.tsx",
    "app/(directories)/platform-fees/page.tsx",
    "app/(directories)/platform-fees/categories/[slug]/page.tsx",
    "tests/platform-fees/platform-fees.test.mjs",
  ];

  for (const relPath of files) {
    const content = readFileSync(path.join(root, relPath), "utf8");
    assert.ok(!/[\u2013\u2014]/.test(content), `Found em-dash or en-dash in ${relPath}`);
  }
});
