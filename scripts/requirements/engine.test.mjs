// node --test scripts/requirements/engine.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  recommendAdNetworks,
  validateRecommendationInput,
} from "../../lib/ad-networks/requirements/engine.ts";
import { estimateMeasures } from "../../lib/ad-networks/requirements/estimate.ts";
import {
  checksFor,
  currentLabel,
  growthProgress,
  reasonText,
  shortRequirement,
} from "../../lib/ad-networks/requirements/format.ts";

const nameOf = (slug) => ({ name: slug, logo: null, directoryHref: `/ad-networks/${slug}` });

function check(raw, peers = null) {
  const validated = validateRecommendationInput(raw);
  assert.equal(validated.ok, true, `Expected valid input for ${JSON.stringify(raw)}`);
  const input = validated.input;
  const measures = estimateMeasures(input);
  const result = recommendAdNetworks(input, peers);
  return { input, measures, result };
}

test("empty input requires niche and pageviews", () => {
  const res = validateRecommendationInput({});
  assert.equal(res.ok, false);
  assert.equal(res.errors.niche, "required");
  assert.equal(res.errors.pageviews, "required");
});

test("Playwire is never Good fit below 500K pv, Worth a try at 150K, excluded at 80K", () => {
  const at80k = check({ niche: "gaming", pageviews: "80000", tier1Share: "70" });
  assert.equal(
    at80k.result.main.some((c) => c.slug === "playwire"),
    false,
  );

  const at150k = check({ niche: "gaming", pageviews: "150000", tier1Share: "70" });
  const pw150 = at150k.result.main.find((c) => c.slug === "playwire");
  if (pw150) {
    assert.equal(pw150.status, "worth_a_try");
  }

  const at600k = check({ niche: "gaming", pageviews: "600000", tier1Share: "70" });
  const pw600 = at600k.result.main.find((c) => c.slug === "playwire");
  assert.ok(pw600);
  assert.equal(pw600.status, "good_fit");
});

test("Publift fails into growth when entered revenue is below $2,000/mo", () => {
  const { input, measures, result } = check({
    niche: "gaming",
    pageviews: "1000000",
    tier1Share: "70",
    adRevenueMonth: "1000",
  });
  assert.equal(
    result.main.some((c) => c.slug === "publift"),
    false,
  );
  const plGrowth = result.more.growth.find((g) => g.slug === "publift");
  assert.ok(plGrowth);
  const prog = growthProgress(plGrowth, input, measures);
  assert.equal(prog?.pct, 50);
});

test("PubNation upgrades to Mediavine when revenue qualifies", () => {
  const { result } = check({
    niche: "food",
    pageviews: "60000",
    tier1Share: "70",
    adRevenueMonth: "600",
    current: "pubnation",
  });
  const mv = result.main.find((c) => c.slug === "mediavine");
  assert.ok(mv);
  assert.equal(mv.upgrade, true);
  assert.match(reasonText(mv, nameOf), /PubNation/);
});

test("Mediavine monthly floor matches $5,000/yr ($418/mo qualifies)", () => {
  const { result } = check({
    niche: "food",
    pageviews: "50000",
    tier1Share: "70",
    adRevenueMonth: "418",
  });
  assert.ok(result.main.some((c) => c.slug === "mediavine"));
});

test("checksFor never invents midpoints when country share is missing or partial", () => {
  const noCountry = check({ niche: "food", pageviews: "20000" });
  const journey = noCountry.result.main.find((c) => c.slug === "journey-by-mediavine");
  if (journey) {
    const ch = checksFor(journey, noCountry.input, noCountry.measures);
    const sess = ch.find((c) => c.label === "Qualifying sessions");
    assert.equal(sess?.state, "note");
    assert.equal(sess?.yours, "Needs country share");
  }

  const partial = check({ niche: "food", pageviews: "40000", shareUS: "40" });
  const raptive = partial.result.main.find((c) => c.slug === "raptive");
  if (raptive) {
    const ch = checksFor(raptive, partial.input, partial.measures);
    const t1 = ch.find((c) => c.label === "Tier 1 share");
    assert.equal(t1?.yours, "40–100%");
    assert.equal(t1?.state, "near");
  }
});

test("either/or networks show the matched bar in shortRequirement", () => {
  const big = check({ niche: "food", pageviews: "4000000", tier1Share: "70" });
  const pubguru = [...big.result.main, ...big.result.more.setup].find(
    (c) => c.slug === "monetizemore-pubguru",
  );
  if (pubguru) {
    assert.equal(shortRequirement(pubguru, big.input), "2M pv");
  }
});

test("Monumetric growth uses 4-country share and real un-clamped progress pct", () => {
  const low = check({ niche: "food", pageviews: "2000", tier1Share: "60" });
  const monu = low.result.more.growth.find((g) => g.slug === "monumetric");
  if (monu) {
    const prog = growthProgress(monu, low.input, low.measures);
    assert.equal(prog?.pct, 20);
  }
  assert.equal(currentLabel("pubnation", nameOf), "PubNation");
  assert.equal(currentLabel("pubgalaxy", nameOf), "PubGalaxy");
});
