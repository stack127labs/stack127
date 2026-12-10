// node --test scripts/requirements/engine.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { joinLabel } from "../../lib/ad-networks/join-rules.ts";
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
import { adNetworkProfiles } from "../../lib/ad-networks/requirements/profiles.ts";

const nameOf = (slug) => ({ name: slug, logo: null, directoryHref: `/ad-networks/${slug}` });

function check(raw, peers = null, peerTotals = null) {
  const validated = validateRecommendationInput(raw);
  assert.equal(validated.ok, true, `Expected valid input for ${JSON.stringify(raw)}`);
  const input = validated.input;
  const measures = estimateMeasures(input);
  const result = recommendAdNetworks(input, peers, adNetworkProfiles, peerTotals);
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

test("NitroPay 100K official bar gates 30K gaming into growth and excludes weak-niche SHE Media", () => {
  const gamingPeers = { nitropay: 360, venatus: 292, playwire: 250, pubfuture: 17, raptive: 302 };
  const totals = { nitropay: 445, venatus: 350, playwire: 486, pubfuture: 80, raptive: 6015 };
  const at30k = check(
    { niche: "gaming", pageviews: "30000", tier1Share: "60" },
    gamingPeers,
    totals,
  );
  assert.equal(
    at30k.result.main.some((c) => c.slug === "nitropay"),
    false,
  );
  assert.equal(at30k.result.more.growth[0]?.slug, "nitropay");
  assert.equal(
    at30k.result.more.growth.some((g) => g.slug === "she-media"),
    false,
  );

  const at150k = check(
    { niche: "gaming", pageviews: "150000", tier1Share: "60" },
    gamingPeers,
    totals,
  );
  const np = at150k.result.main.find((c) => c.slug === "nitropay");
  assert.ok(np);
  assert.equal(np.status, "good_fit");
  assert.equal(shortRequirement(np, at150k.input), "100K pv");
});

test("Gaming 500K ranks real gaming leaders top 3 and never leaks Venatus internal estimate", () => {
  const gamingPeers = {
    nitropay: 360,
    venatus: 292,
    playwire: 250,
    publift: 180,
    "publisher-collective": 63,
    pubfuture: 17,
    clickio: 7,
    raptive: 302,
    ezoic: 363,
  };
  const totals = {
    nitropay: 445,
    venatus: 350,
    playwire: 486,
    publift: 799,
    "publisher-collective": 163,
    pubfuture: 80,
    clickio: 178,
    raptive: 6015,
    ezoic: 6680,
  };
  const at500k = check(
    { niche: "gaming", pageviews: "500000", tier1Share: "60" },
    gamingPeers,
    totals,
  );
  const top3 = new Set(at500k.result.main.slice(0, 3).map((c) => c.slug));
  assert.ok(top3.has("nitropay"));
  assert.ok(top3.has("venatus"));
  assert.ok(top3.has("playwire"));
  const venatus = at500k.result.main.find((c) => c.slug === "venatus");
  assert.equal(venatus?.status, "good_fit");
  assert.equal(shortRequirement(venatus, at500k.input), "Site review");
  assert.doesNotMatch(reasonText(venatus, nameOf), /150|500/);
});

test("Food 40K ranks Raptive and Journey ahead of Monumetric and Newor Media", () => {
  const foodPeers = {
    raptive: 2245,
    "journey-by-mediavine": 1008,
    monumetric: 28,
    "newor-media": 2,
    "google-adsense": 3133,
  };
  const totals = {
    raptive: 6015,
    "journey-by-mediavine": 5661,
    monumetric: 574,
    "newor-media": 127,
    "google-adsense": 68328,
  };
  const res = check({ niche: "food", pageviews: "40000", tier1Share: "70" }, foodPeers, totals);
  assert.equal(res.result.main[0]?.slug, "raptive");
  assert.equal(res.result.main[1]?.slug, "journey-by-mediavine");
});

test("AdPushup $5,000/mo hard rule blocks lower entered revenue and Adnimation hides MAP bar", () => {
  const lowRev = check({
    niche: "news",
    pageviews: "1500000",
    tier1Share: "60",
    adRevenueMonth: "3000",
  });
  assert.equal(
    [...lowRev.result.main, ...lowRev.result.more.setup].some((c) => c.slug === "adpushup"),
    false,
  );

  const highRev = check({
    niche: "news",
    pageviews: "1500000",
    tier1Share: "60",
    adRevenueMonth: "5000",
  });
  const adpushup = [...highRev.result.main, ...highRev.result.more.setup].find(
    (c) => c.slug === "adpushup",
  );
  assert.ok(adpushup);
  assert.equal(adpushup.status, "good_fit");
  assert.equal(shortRequirement(adpushup, highRev.input), "$5,000/mo rev");
  assert.match(
    reasonText(adpushup, nameOf),
    /Asks for at least \$5,000 ad revenue a month\. You have \$5,000\./,
  );

  const noRev = check({ niche: "news", pageviews: "1500000", tier1Share: "60" });
  const adpushupNoRev = [...noRev.result.main, ...noRev.result.more.setup].find(
    (c) => c.slug === "adpushup",
  );
  assert.ok(adpushupNoRev);
  assert.equal(adpushupNoRev.status, "worth_a_try");
  assert.match(reasonText(adpushupNoRev, nameOf), /Enter ad revenue to check/);

  const adnimation = highRev.result.main.find((c) => c.slug === "adnimation");
  if (adnimation) {
    assert.equal(shortRequirement(adnimation, highRev.input), "Site review");
  }

  // "other" niche (no DB coverage) must never promote review-led networks to Good fit.
  const other = check({ niche: "other", pageviews: "1500000", tier1Share: "60" });
  for (const card of [...other.result.main, ...other.result.more.setup]) {
    if (card.debug.basis === "review_led") {
      assert.equal(card.status, "worth_a_try", `${card.slug} should stay worth_a_try for "other"`);
    }
  }
});

test("Carbon Ads 10K official bar gates 5K tech into growth and passes 60K tech", () => {
  const at5k = check({ niche: "tech", pageviews: "5000", tier1Share: "70" });
  assert.equal(
    at5k.result.main.some((c) => c.slug === "buysellads-carbon-ads"),
    false,
  );
  assert.ok(at5k.result.more.growth.some((g) => g.slug === "buysellads-carbon-ads"));

  const at60k = check({ niche: "tech", pageviews: "60000", tier1Share: "70" });
  const carbon = at60k.result.main.find((c) => c.slug === "buysellads-carbon-ads");
  assert.ok(carbon);
  assert.equal(carbon.status, "good_fit");
  assert.equal(shortRequirement(carbon, at60k.input), "10K pv");
});

test("Updated official apply links, Mediavine wording, and directory join rules stay in sync", () => {
  const monumetric = adNetworkProfiles.find((p) => p.slug === "monumetric");
  const mediavine = adNetworkProfiles.find((p) => p.slug === "mediavine");
  assert.equal(monumetric?.applyUrl, "https://www.monumetric.com/join/");
  assert.equal(mediavine?.applyUrl, "https://publishers.mediavine.com/join");
  assert.equal(joinLabel("nitropay").value, "100,000 pageviews a month");
  assert.equal(joinLabel("adpushup").value, "$5,000 a month in ad revenue");
  assert.equal(joinLabel("mediavine").value, "$5,000 in annual ad revenue");
});
