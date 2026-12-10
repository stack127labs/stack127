// node --test scripts/revenue/engine.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseRecommendationQuery } from "../../lib/ad-networks/requirements/engine.ts";
import {
  adRevenueShareParams,
  calculateAdRevenue,
  formatCompactCount,
  formatCompactMoney,
  formatMoney,
  formulaLine,
  parseAdRevenueQuery,
} from "../../lib/ad-networks/revenue/engine.ts";

test("Revenue tab calculates exact monthly, yearly, daily, goal, bars, and bridge link", () => {
  const res = calculateAdRevenue({
    tab: "revenue",
    unit: "pageviews",
    traffic: "50,000",
    rpm: "12.00",
    goal: "2,000",
  });
  assert.equal(res.status, "valid");
  assert.equal(formatMoney(res.values.monthly), "$600.00");
  assert.equal(formatMoney(res.values.yearly), "$7,200.00");
  assert.equal(formatMoney(res.values.daily), "$19.73");
  assert.equal(res.values.goal?.neededTraffic, 166667n);
  assert.equal(res.values.barMode, "traffic");
  assert.equal(res.values.bars.length, 5);
  assert.equal(res.values.bars[1].current, true);
  assert.equal(res.values.bars[1].label, "50K");
  assert.equal(formatCompactMoney(res.values.bars[4].primary), "$6K");
  assert.equal(res.values.requirementsHref, "/ad-network-requirements-checker?pv=50000&rev=600");
  assert.equal(formulaLine(res.values), "50,000 pageviews × $12.00 RPM ÷ 1,000");
});

test("Exact fraction math avoids rounded-month drift on yearly revenue", () => {
  // 1,000 × $0.3333? Use 333 pv × $1.00 RPM = $0.333/mo -> $0.33/mo, but exact yearly = $3.996 -> $4.00/yr!
  const res = calculateAdRevenue({
    tab: "revenue",
    unit: "pageviews",
    traffic: "333",
    rpm: "1.00",
  });
  assert.equal(res.status, "valid");
  assert.equal(formatMoney(res.values.monthly), "$0.33");
  assert.equal(formatMoney(res.values.yearly), "$4.00");
});

test("Positive sub-cent amounts show Under $0.01 instead of $0.00", () => {
  const res = calculateAdRevenue({
    tab: "revenue",
    unit: "pageviews",
    traffic: "1",
    rpm: "1.00",
  });
  assert.equal(res.status, "valid");
  assert.equal(res.values.monthly?.underCent, true);
  assert.equal(formatMoney(res.values.monthly), "Under $0.01");
});

test("CPM to RPM works without traffic and with traffic, building 5 ad-slot bars", () => {
  const noTraffic = calculateAdRevenue({
    tab: "cpm",
    unit: "pageviews",
    cpm: "3.00",
    impressions: "4",
    traffic: "",
  });
  assert.equal(noTraffic.status, "valid");
  assert.equal(formatMoney(noTraffic.values.rpm), "$12.00");
  assert.equal(noTraffic.values.monthly, null);
  assert.equal(noTraffic.values.impressions, null);
  assert.equal(noTraffic.values.requirementsHref, null);
  assert.equal(noTraffic.values.barMode, "slots");
  assert.equal(noTraffic.values.bars.length, 5);
  assert.equal(noTraffic.values.bars[2].current, true);
  assert.equal(formatMoney(noTraffic.values.bars[0].primary), "$6.00");
  assert.equal(formatMoney(noTraffic.values.bars[4].primary), "$18.00");
  assert.equal(noTraffic.values.bars[2].secondary, null);

  const withTraffic = calculateAdRevenue({
    tab: "cpm",
    unit: "sessions",
    cpm: "3.00",
    impressions: "4",
    traffic: "50,000",
  });
  assert.equal(withTraffic.status, "valid");
  assert.equal(formatMoney(withTraffic.values.monthly), "$600.00");
  assert.equal(withTraffic.values.impressions?.monthly, 200000n);
  assert.equal(withTraffic.values.impressions?.yearly, 2400000n);
  assert.equal(formatMoney(withTraffic.values.bars[2].secondary), "$600.00");
  assert.equal(
    withTraffic.values.requirementsHref,
    "/ad-network-requirements-checker?visits=50000&unit=sessions&rev=600",
  );
});

test("Find RPM computes exact RPM from revenue and traffic and guards 0 traffic", () => {
  const zero = calculateAdRevenue({
    tab: "rpm",
    unit: "pageviews",
    revenue: "600",
    traffic: "0",
  });
  assert.equal(zero.status, "invalid");
  assert.match(zero.errors.traffic ?? "", /more than 0/);

  const ok = calculateAdRevenue({
    tab: "rpm",
    unit: "sessions",
    revenue: "1,250.50",
    traffic: "80,000",
    goal: "3,000",
  });
  assert.equal(ok.status, "valid");
  assert.equal(formatMoney(ok.values.rpm), "$15.63");
  assert.equal(formatMoney(ok.values.yearly), "$15,006.00");
  assert.equal(ok.values.goal?.neededTraffic, 191924n);
});

test("Zero RPM with goal returns null neededTraffic instead of throwing", () => {
  const res = calculateAdRevenue({
    tab: "revenue",
    unit: "pageviews",
    traffic: "50,000",
    rpm: "0",
    goal: "1,000",
  });
  assert.equal(res.status, "valid");
  assert.equal(res.values.goal?.neededTraffic, null);
  assert.equal(res.values.bars.length, 0);
});

test("Validation rejects negative numbers, excess decimals, and $0 goal", () => {
  const bad = calculateAdRevenue({
    tab: "revenue",
    unit: "pageviews",
    traffic: "-100",
    rpm: "12.345",
    goal: "0",
  });
  assert.equal(bad.status, "invalid");
  assert.ok(bad.errors.traffic);
  assert.ok(bad.errors.rpm);
  assert.ok(bad.errors.goal);
});

test("Share query round-trips active tab fields cleanly", () => {
  const params = adRevenueShareParams({
    tab: "cpm",
    unit: "sessions",
    traffic: "",
    rpm: "99",
    cpm: "4.50",
    impressions: "3.5",
    revenue: "999",
    goal: "1500",
  });
  assert.equal(params.has("rpm"), false);
  assert.equal(params.has("revenue"), false);
  const parsed = parseAdRevenueQuery(params);
  assert.equal(parsed.shared, true);
  assert.equal(parsed.input.tab, "cpm");
  assert.equal(parsed.input.unit, "sessions");
  assert.equal(parsed.input.cpm, "4.50");
  assert.equal(parsed.input.impressions, "3.5");
  assert.equal(parsed.input.traffic, "");
  assert.equal(parsed.input.goal, "1500");
});

test("Sessions handoff link is recognized by parseRecommendationQuery and caps rev over $100M", () => {
  const sess = calculateAdRevenue({
    tab: "rpm",
    unit: "sessions",
    revenue: "2,400",
    traffic: "120,000",
  });
  assert.equal(sess.status, "valid");
  assert.ok(sess.values.requirementsHref);
  const query = new URL(sess.values.requirementsHref, "https://example.com").searchParams;
  const handoff = parseRecommendationQuery(query);
  assert.equal(handoff.shared, true);
  assert.equal(handoff.raw.visits, "120000");
  assert.equal(handoff.raw.visitsUnit, "sessions");
  assert.equal(handoff.raw.adRevenueMonth, "2400");

  // 10B pageviews × $12 RPM = $120M/mo exceeds requirements checker's $100M rev cap -> omit rev.
  const huge = calculateAdRevenue({
    tab: "revenue",
    unit: "pageviews",
    traffic: "10,000,000,000",
    rpm: "12.00",
  });
  assert.equal(huge.status, "valid");
  assert.equal(huge.values.requirementsHref, "/ad-network-requirements-checker?pv=10000000000");
});

test("Compact formatters promote 999.6K to 1M, handle trillions, and slot bars hit 100% height", () => {
  assert.equal(formatCompactCount(999_999n), "1M");
  assert.equal(formatCompactMoney({ cents: 99_960_000n, underCent: false }), "$1M");
  assert.equal(formatCompactMoney({ cents: 150_000_000_000_000n, underCent: false }), "$1.5T");

  const smallImp = calculateAdRevenue({
    tab: "cpm",
    unit: "pageviews",
    cpm: "3.00",
    impressions: "0.25",
  });
  assert.equal(smallImp.status, "valid");
  assert.equal(Math.max(...smallImp.values.bars.map((b) => b.heightPct)), 100);
});
