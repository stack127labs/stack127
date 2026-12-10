import { getAdNetworkNiche } from "../niches.ts";
import type {
  BarFact,
  GrowthTarget,
  InputErrorCode,
  InputKey,
  Interval,
  Measures,
  NetworkEntry,
  Recommendation,
  RecommendationInput,
} from "./types.ts";

export type NameOf = (slug: string) => Pick<NetworkEntry, "name" | "logo" | "directoryHref">;

const count = (n: number) => n.toLocaleString("en-US");
const money = (n: number, currency: BarFact["currency"] = "USD") =>
  `${currency === "EUR" ? "€" : "$"}${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export function compactNumber(n: number): string {
  if (n >= 1_000_000) {
    const v = n / 1_000_000;
    return `${Number.isInteger(v) ? v : Number(v.toFixed(1))}M`;
  }
  if (n >= 1_000) {
    const v = n / 1_000;
    return `${Number.isInteger(v) ? v : Number(v.toFixed(1))}K`;
  }
  return String(n);
}

export const AGE_NEED_KEYS = new Set([
  "domain_age_6_months",
  "domain_age_4_months",
  "site_live_90_days",
]);

export const ALSO_NEEDS: Record<string, string> = {
  ai_disclosure: "AI-generated content must be disclosed",
  audience_age: "Audience not mostly under 16",
  content_policies: "Original, policy-safe content",
  contract_12_months: "12-month auto-renewing contract",
  direct_representation: "Sell the site's ads directly",
  domain_age_4_months: "Domain at least 4 months old",
  domain_age_6_months: "Domain at least 6 months old",
  domain_history_4_months_guidance: "About 4 months of domain history",
  english: "English-language site",
  exclusive: "Exclusive ad management",
  exclusive_native_widget: "No other recommendation widget",
  ga_access: "Google Analytics access for review",
  google_analytics: "Google Analytics installed",
  google_standing: "Good standing with Google ads",
  grow_30_days: "Grow running for 30 days",
  https: "HTTPS enabled",
  incubator_limited: "Under 250K users: limited Incubator program only",
  invitation_only: "Invitation required",
  major_advertiser_approval: "Approval by major ad partners",
  not_blogspot: "Not built on Blogspot",
  not_jimdo: "Not built on Jimdo",
  not_wix: "Not built on Wix",
  organic_audience_50: "At least 50% organic traffic",
  own_domain: "Custom domain (not a subdomain)",
  own_gam: "Own Google Ad Manager account",
  privacy_policy: "Published privacy policy",
  propel_300px_sidebar: "Propel: 300px sidebar",
  propel_setup_fee_99_usd: "Propel: $99 one-time setup fee",
  propel_six_ad_slots: "Propel: six ad slots",
  propel_wordpress_or_blogger: "Propel: WordPress or Blogger",
  reapply_wait_6_months: "6-month wait to reapply if rejected",
  recent_content: "New content published in last 4 months",
  replace_adsense_adexchange: "No AdSense or Ad Exchange beside their tags",
  server_access: "Server access for ads.txt",
  site_live_90_days: "Site live at least 90 days",
  ten_current_articles: "At least 10 current articles",
  three_month_history: "Traffic held for 3 months straight",
};

const QUIET_SCOPES = new Set([
  "site",
  "publisher",
  "publisher site",
  "publisher website",
  "website",
  "publisher audience",
  "publisher property",
  "publisher account and every domain",
  "all sizes subject to review",
  "all site sizes subject to review",
  "US",
  "below regional PV guide",
  "small publisher discussion",
  "Elevate",
]);

function countries(scope: string) {
  const list = scope
    .replace(/^traffic from /, "")
    .split(/\s*[/,]\s*/)
    .filter(Boolean)
    .map((c) => (c === "CA" ? "Canada" : c === "NZ" ? "New Zealand" : c));
  return list.length > 1 ? `${list.slice(0, -1).join(", ")}, and ${list.at(-1)}` : (list[0] ?? "");
}

/** One published bar in plain words, e.g. "At least 25,000 pageviews a month". */
export function barText(bar: BarFact): string {
  if (bar.metric === "none") return "No published traffic minimum";
  const amount = bar.amount ?? 0;
  const lead = bar.comparator === "more_than" ? "More than" : "At least";
  const period =
    bar.period === "month"
      ? " a month"
      : bar.period === "day"
        ? " a day"
        : bar.period === "30_days"
          ? " in 30 days"
          : bar.period === "previous_calendar_year"
            ? " a year"
            : "";
  const scope = bar.scope && !QUIET_SCOPES.has(bar.scope) ? bar.scope : null;

  switch (bar.metric) {
    case "ad_revenue_month":
    case "ad_revenue_previous_calendar_year":
      return `${bar.kind === "guidance" ? "About" : lead} ${money(amount, bar.currency)} ad revenue${period}`;
    case "tier1_share": {
      const share = `${amount}% traffic from ${scope?.includes("/") ? countries(scope) : "Tier 1 countries"}`;
      if (scope && /pageviews/.test(scope)) {
        return `${scope.charAt(0).toUpperCase()}${scope.slice(1)}: at least ${share}`;
      }
      return `${lead} ${share}`;
    }
    case "us_share":
      return `${lead} ${amount}% US traffic`;
    case "tier1_sessions_30d":
      return `${lead} ${count(amount)} sessions from ${scope?.includes("/") ? countries(scope) : "Tier 1 countries"}${period}`;
    case "us_pageviews":
      return `${lead} ${count(amount)} US pageviews${period}`;
    case "monthly_active_users":
      return `${lead} ${count(amount)} monthly active users${scope ? ` (${scope})` : ""}`;
    case "organic_unique_visitors_30d":
      return `${lead} ${count(amount)} organic unique visitors from ${scope ? countries(scope) : "US, UK, and Canada"}${period}`;
    default: {
      const noun =
        bar.metric === "visits" ? "visits" : bar.metric === "visitors" ? "visitors" : "pageviews";
      const tail = !scope
        ? ""
        : scope === "Propel"
          ? " (Propel)"
          : scope === "typical publisher scale"
            ? " (typical scale)"
            : scope.startsWith("outside")
              ? ` ${scope}`
              : ` (${scope})`;
      return `${lead} ${count(amount)} ${noun}${period}${tail}`;
    }
  }
}

/** Short label for one bar, for tight table cells and growth rows. */
export function shortBarLabel(bar: BarFact, slug?: string): string {
  if (bar.metric === "none") return "No minimum";
  const amount = bar.amount ?? 0;
  const gt = bar.comparator === "more_than" ? ">" : "";
  switch (bar.metric) {
    case "pageviews":
      return `${gt}${compactNumber(amount)} pv`;
    case "us_pageviews":
      return `${gt}${compactNumber(amount)} US pv`;
    case "tier1_sessions_30d":
      return `${gt}${compactNumber(amount)} T1 sess`;
    case "visits":
      return `${gt}${compactNumber(amount)} visits`;
    case "visitors":
      return `${gt}${compactNumber(amount)} visitors`;
    case "monthly_active_users":
      return `${gt}${compactNumber(amount)} MAU`;
    case "organic_unique_visitors_30d":
      return `${gt}${compactNumber(amount)} org. uniques`;
    case "ad_revenue_month":
      return `${gt}${money(amount, bar.currency)}/${bar.period === "day" ? "day" : "mo"} rev`;
    case "ad_revenue_previous_calendar_year":
      return `${money(amount, bar.currency)}/yr rev`;
    case "tier1_share":
      return slug === "monumetric" ? `${amount}% US/UK/AU/CA` : `${amount}% T1`;
    case "us_share":
      return `${amount}% US`;
  }
}

const SHARE_METRICS = new Set<BarFact["metric"]>(["tier1_share", "us_share"]);

/** Compact requirement summary for the comparison table column. */
export function shortRequirement(card: Recommendation, input: RecommendationInput): string {
  const bars = card.detail.bars;
  if (!bars.length) {
    return card.reason.code === "sales_led" ? "Sales review" : "Site review";
  }

  // Publisher Collective's 3M bar applies outside core genres only.
  if (card.slug === "publisher-collective" && card.reason.code === "sales_led") {
    return "Sales review";
  }

  // Prefer the bar the engine actually matched on (important for either/or networks like Clickio
  // and PubGuru, and guidance matches like Playwire between 100K and 500K).
  const matchedMetric = card.reason.values.metric;
  const matchedAmount = typeof card.reason.values.bar === "number" ? card.reason.values.bar : null;
  const matchedBar =
    typeof matchedMetric === "string"
      ? (bars.find(
          (b) =>
            b.metric === matchedMetric && (matchedAmount === null || b.amount === matchedAmount),
        ) ?? bars.find((b) => b.metric === matchedMetric))
      : undefined;

  const required = bars.filter((b) => b.kind === "requirement");
  const pool = required.length ? required : bars;

  if (pool.every((b) => b.metric === "none")) return "No minimum";

  const nonShare = pool.filter((b) => !SHARE_METRICS.has(b.metric) && b.metric !== "none");
  const shareBars = pool.filter((b) => SHARE_METRICS.has(b.metric));

  // Raptive has two tier1_share bars (<100K pv -> 50%, >=100K pv -> 40%); show the applicable one.
  const activeShare =
    card.slug === "raptive"
      ? shareBars.find((b) => b.amount === ((input.pageviews ?? 0) >= 100_000 ? 40 : 50))
      : shareBars[0];

  const primaryScale =
    (matchedBar && !SHARE_METRICS.has(matchedBar.metric) && matchedBar.metric !== "none"
      ? matchedBar
      : undefined) ??
    nonShare.find(
      (b) =>
        b.period === "month" || b.period === "30_days" || b.period === "previous_calendar_year",
    ) ??
    nonShare[0];

  const parts: string[] = [];
  if (primaryScale) parts.push(shortBarLabel(primaryScale, card.slug));
  if (activeShare) parts.push(shortBarLabel(activeShare, card.slug));
  return parts.join(" · ") || "Site review";
}

function shortReasonBar(values: Recommendation["reason"]["values"]): string | null {
  const bar = typeof values.bar === "number" ? values.bar : null;
  if (bar === null) return null;
  const currency: BarFact["currency"] = values.currency === "EUR" ? "EUR" : "USD";
  switch (values.metric) {
    case "ad_revenue_month":
      return `${money(bar, currency)} ad revenue a month`;
    case "ad_revenue_previous_calendar_year":
      return `${money(bar, currency)} ad revenue a year`;
    case "tier1_sessions_30d":
      return `${count(bar)} qualifying sessions a month`;
    case "us_pageviews":
      return `${count(bar)} US pageviews`;
    case "visits":
      return `${count(bar)} visits a month`;
    case "visitors":
      return `${count(bar)} visitors a month`;
    case "monthly_active_users":
      return `${count(bar)} monthly users`;
    case "organic_unique_visitors_30d":
      return `${count(bar)} organic visitors`;
    default:
      return `${count(bar)} pageviews`;
  }
}

export function currentLabel(current: string, nameOf: NameOf): string {
  if (current === "snigel") return "Snigel";
  if (current === "pubnation") return "PubNation";
  if (current === "pubgalaxy") return "PubGalaxy";
  if (current === "other") return "your current network";
  return nameOf(current).name;
}

/** One-line explanation for a matched network. */
export function reasonText(card: Recommendation, nameOf: NameOf): string {
  const { code, values } = card.reason;
  const bar = shortReasonBar(values);
  const currency: BarFact["currency"] = values.currency === "EUR" ? "EUR" : "USD";
  const mine =
    typeof values.yours === "number"
      ? String(values.metric).startsWith("ad_revenue")
        ? money(values.yours, currency)
        : count(values.yours)
      : null;
  const currentName =
    typeof values.current === "string"
      ? currentLabel(values.current, nameOf)
      : "your current network";

  switch (code) {
    case "upgrade":
      return `The next step up from ${currentName}.`;
    case "check_contract":
      return `Check your ${currentName} contract before adding another network.`;
    case "niche_specialist":
      return `Built for ${getAdNetworkNiche(String(values.niche))?.name.toLowerCase() ?? "sites like yours"} sites.`;
    case "revenue_signal":
      return "Your ad revenue clears the mark if you earn $5,000+ a year.";
    case "case_by_case":
      return "Standard bar is 50,000 pageviews, but smaller sites are reviewed case by case.";
    case "no_minimum":
      return "No published traffic minimum. Every site is reviewed.";
    case "sales_led":
      return "No fixed public number. Their team reviews sites your size.";
    case "fit_estimate":
      return "No published minimum. Fits sites your size.";
    case "needs_revenue": {
      if (!bar) return "Enter your monthly ad revenue to check this requirement.";
      const source = card.detail.bars.find(
        (fact) => fact.metric === values.metric && fact.amount === values.bar,
      );
      const asks =
        source?.comparator === "more_than"
          ? `Asks for more than ${bar}.`
          : `Asks for at least ${bar}.`;
      return `${asks} Enter ad revenue to check.`;
    }
    case "apply_guidance":
      return bar ? `Sites usually apply from ${bar}.` : "No fixed minimum. Fits sites your size.";
    case "revenue_bar":
    case "published_bar":
    case "estimated_bar": {
      if (!bar) return "Fits sites your size.";
      const source = card.detail.bars.find(
        (fact) => fact.metric === values.metric && fact.amount === values.bar,
      );
      const asks =
        source?.comparator === "more_than"
          ? `Asks for more than ${bar}.`
          : `Asks for at least ${bar}.`;
      if (mine) return `${asks} You have ${mine}.`;
      return card.debug.S >= 0.85
        ? `${asks} Your numbers likely clear it.`
        : `${asks} Your numbers may clear it.`;
    }
  }
}

export type RequirementCheck = {
  label: string;
  rule: string;
  yours: string;
  state: "pass" | "near" | "below" | "note";
};

const AGE_LABELS: Record<NonNullable<RecommendationInput["siteAge"]>, string> = {
  lt3m: "Under 3 months",
  "3to6m": "3–6 months",
  "6to12m": "6–12 months",
  gt12m: "Over 1 year",
};

function compareState(
  interval: Interval,
  threshold: number,
  comparator: BarFact["comparator"],
): RequirementCheck["state"] {
  const clearsLo = comparator === "more_than" ? interval.lo > threshold : interval.lo >= threshold;
  const clearsHi = comparator === "more_than" ? interval.hi > threshold : interval.hi >= threshold;
  if (clearsLo) return "pass";
  if (clearsHi || interval.hi >= 0.7 * threshold) return "near";
  return "below";
}

function formatPercentInterval(interval: Interval): string {
  const lo = Math.round(interval.lo);
  const hi = Math.round(interval.hi);
  if (interval.exact || lo === hi) return `${interval.exact ? "" : "~"}${lo}%`;
  return `${lo}–${hi}%`;
}

function formatCountInterval(interval: Interval, suffix = "/mo"): string {
  const lo = Math.round(interval.lo);
  const hi = Math.round(interval.hi);
  if (interval.exact) return `${count(lo)}${suffix}`;
  if (lo === hi) return `~${count(lo)}${suffix}`;
  return `~${compactNumber(lo)}–${compactNumber(hi)}${suffix}`;
}

/** Builds concise, honest "your site vs. their bar" rows for the expanded network drawer. */
export function checksFor(
  card: Recommendation,
  input: RecommendationInput,
  measures: Measures,
): RequirementCheck[] {
  const checks: RequirementCheck[] = [];
  const bars = card.detail.bars.filter((b) => b.kind === "requirement" && b.metric !== "none");

  for (const bar of bars) {
    if (bar.amount === null) continue;
    // Skip duplicate Raptive tier1_share bar that doesn't apply to the user's pageview tier.
    if (
      card.slug === "raptive" &&
      bar.metric === "tier1_share" &&
      bar.amount !== ((input.pageviews ?? 0) >= 100_000 ? 40 : 50)
    ) {
      continue;
    }
    // Skip MGID's daily bar when its monthly bar is also present.
    if (card.slug === "mgid" && bar.period === "day") continue;
    // Skip Publisher Collective's 3M non-core bar for core niches.
    if (card.slug === "publisher-collective" && card.reason.code === "sales_led") continue;
    // Clickio's revenue bar applies only when below the regional pageviews guide.
    if (
      card.slug === "clickio" &&
      bar.metric === "ad_revenue_month" &&
      card.reason.values.metric !== "ad_revenue_month"
    ) {
      continue;
    }

    const gt = bar.comparator === "more_than" ? ">" : "";

    switch (bar.metric) {
      case "pageviews": {
        const pv = input.pageviews;
        checks.push({
          label: "Pageviews",
          rule: `${gt}${count(bar.amount)}/mo`,
          yours: pv !== undefined ? `${count(pv)}/mo` : "Not entered",
          state:
            pv === undefined
              ? "note"
              : compareState({ lo: pv, hi: pv, exact: true }, bar.amount, bar.comparator),
        });
        break;
      }
      case "tier1_share": {
        const m = card.slug === "monumetric" ? measures.monumetricShare : measures.tier1Share;
        const entered = !measures.noCountryInput && m !== undefined;
        checks.push({
          label: card.slug === "monumetric" ? "US/UK/AU/CA share" : "Tier 1 share",
          rule: `${bar.amount}%+`,
          yours: entered ? formatPercentInterval(m) : "Not entered",
          state: !entered ? "note" : compareState(m, bar.amount, bar.comparator),
        });
        break;
      }
      case "us_share": {
        const m = measures.usShare;
        const entered = !measures.noCountryInput && m !== undefined;
        checks.push({
          label: "US traffic",
          rule: `${bar.amount}%+ US`,
          yours: entered ? formatPercentInterval(m) : "Not entered",
          state: !entered ? "note" : compareState(m, bar.amount, bar.comparator),
        });
        break;
      }
      case "tier1_sessions_30d": {
        const m = measures.journeySessions30d;
        const hasCountry = !measures.noCountryInput && m !== undefined;
        checks.push({
          label: "Qualifying sessions",
          rule: `${count(bar.amount)} / 30d`,
          yours: hasCountry ? formatCountInterval(m) : "Needs country share",
          state: !hasCountry ? "note" : compareState(m, bar.amount, bar.comparator),
        });
        break;
      }
      case "ad_revenue_month": {
        const rev = input.adRevenueMonth;
        checks.push({
          label: "Ad revenue",
          rule: `${gt}${money(bar.amount, bar.currency)}/mo`,
          yours: rev !== undefined ? `${money(rev)}/mo` : "Not entered",
          state:
            rev === undefined
              ? "note"
              : compareState({ lo: rev, hi: rev, exact: true }, bar.amount, bar.comparator),
        });
        break;
      }
      case "ad_revenue_previous_calendar_year": {
        const rev = input.adRevenueMonth;
        const annual = rev !== undefined ? rev * 12 : undefined;
        checks.push({
          label: "Ad revenue",
          rule: `${money(bar.amount, bar.currency)}/yr`,
          yours: annual !== undefined ? `${money(annual)}/yr run rate` : "Not entered",
          state:
            annual === undefined
              ? "note"
              : compareState({ lo: annual, hi: annual, exact: true }, bar.amount, bar.comparator),
        });
        break;
      }
      case "us_pageviews": {
        const m = measures.usPageviews;
        const hasCountry = !measures.noCountryInput && m !== undefined;
        checks.push({
          label: "US pageviews",
          rule: `${gt}${count(bar.amount)}/mo`,
          yours: hasCountry ? formatCountInterval(m) : "Needs country share",
          state: !hasCountry ? "note" : compareState(m, bar.amount, bar.comparator),
        });
        break;
      }
      case "visits":
      case "visitors":
      case "monthly_active_users": {
        const key =
          bar.metric === "visits"
            ? "visits"
            : bar.metric === "visitors"
              ? "visitors"
              : "monthlyActiveUsers";
        const m = measures[key];
        checks.push({
          label:
            bar.metric === "visits"
              ? "Monthly visits"
              : bar.metric === "visitors"
                ? "Monthly visitors"
                : "Monthly active users",
          rule: `${gt}${count(bar.amount)}/mo`,
          yours: m ? formatCountInterval(m) : "Not entered",
          state: !m ? "note" : compareState(m, bar.amount, bar.comparator),
        });
        break;
      }
      case "organic_unique_visitors_30d": {
        const m = measures.moneytizerUniques30d;
        const hasCountry = !measures.noCountryInput && m !== undefined;
        checks.push({
          label: "Organic uniques (US/UK/CA)",
          rule: `${count(bar.amount)} / 30d`,
          yours: hasCountry ? formatCountInterval(m, " / 30d") : "Needs country share",
          state: !hasCountry ? "note" : compareState(m, bar.amount, bar.comparator),
        });
        break;
      }
    }
  }

  // Add domain/site age check when the network requires a minimum age.
  const ageNeed = card.detail.alsoNeeds.find((k) => AGE_NEED_KEYS.has(k));
  if (ageNeed) {
    const needMonths =
      ageNeed === "domain_age_6_months" ? 6 : ageNeed === "domain_age_4_months" ? 4 : 3;
    const band = input.siteAge;
    const pass =
      band === "gt12m" ||
      (band === "6to12m" && needMonths <= 6) ||
      (band === "3to6m" && needMonths <= 3);
    const below = band === "lt3m" || (band === "3to6m" && needMonths >= 6);
    checks.push({
      label: "Site age",
      rule: needMonths === 3 ? "90+ days" : `${needMonths}+ months`,
      yours: band ? AGE_LABELS[band] : "Not entered",
      state: !band ? "note" : pass ? "pass" : below ? "below" : "near",
    });
  }

  return checks;
}

export type GrowthProgress = {
  /** Real percentage (0–99), un-clamped for accessibility; visual bar adds its own min width. */
  pct: number;
  currentLabel: string;
  targetLabel: string;
};

/** Honest progress toward a growth target. Returns null when no comparable input was provided. */
export function growthProgress(
  target: GrowthTarget,
  input: RecommendationInput,
  measures: Measures,
): GrowthProgress | null {
  const { bar } = target;
  if (bar.amount === null || bar.amount <= 0) return null;

  const pct = (current: number, goal: number) =>
    Math.max(0, Math.min(99, Math.round((current / goal) * 100)));

  switch (bar.metric) {
    case "pageviews": {
      if (input.pageviews === undefined) return null;
      return {
        pct: pct(input.pageviews, bar.amount),
        currentLabel: `${count(input.pageviews)} pv`,
        targetLabel: `${count(bar.amount)} pv`,
      };
    }
    case "ad_revenue_month": {
      if (input.adRevenueMonth === undefined || bar.currency === "EUR") return null;
      return {
        pct: pct(input.adRevenueMonth, bar.amount),
        currentLabel: `${money(input.adRevenueMonth)}/mo`,
        targetLabel: `${money(bar.amount)}/mo`,
      };
    }
    case "ad_revenue_previous_calendar_year": {
      if (input.adRevenueMonth === undefined || bar.currency === "EUR") return null;
      const runRate = input.adRevenueMonth * 12;
      return {
        pct: pct(runRate, bar.amount),
        currentLabel: `${money(runRate)}/yr run rate`,
        targetLabel: `${money(bar.amount)}/yr`,
      };
    }
    case "tier1_share": {
      if (measures.noCountryInput) return null;
      if (target.slug === "monumetric") {
        const m = measures.monumetricShare;
        if (!m) return null;
        const val = Math.round((m.lo + m.hi) / 2);
        return {
          pct: pct(val, bar.amount),
          currentLabel: `${formatPercentInterval(m)} US/UK/AU/CA`,
          targetLabel: `${bar.amount}% US/UK/AU/CA`,
        };
      }
      if (input.tier1Share === undefined) return null;
      return {
        pct: pct(input.tier1Share, bar.amount),
        currentLabel: `${input.tier1Share}% Tier 1`,
        targetLabel: `${bar.amount}% Tier 1`,
      };
    }
    case "us_share": {
      const us = input.shares?.US;
      if (us === undefined) return null;
      return {
        pct: pct(us, bar.amount),
        currentLabel: `${us}% US`,
        targetLabel: `${bar.amount}% US`,
      };
    }
    case "tier1_sessions_30d": {
      const m = measures.journeySessions30d;
      if (!m || measures.noCountryInput) return null;
      const mid = Math.round((m.lo + m.hi) / 2);
      return {
        pct: pct(mid, bar.amount),
        currentLabel: `${formatCountInterval(m, "")} sess`,
        targetLabel: `${compactNumber(bar.amount)} sess`,
      };
    }
    case "monthly_active_users":
    case "visits":
    case "visitors": {
      const key =
        bar.metric === "monthly_active_users"
          ? "monthlyActiveUsers"
          : bar.metric === "visits"
            ? "visits"
            : "visitors";
      const m = measures[key];
      if (!m) return null;
      const mid = Math.round((m.lo + m.hi) / 2);
      const unit =
        bar.metric === "visits" ? "visits" : bar.metric === "visitors" ? "visitors" : "MAU";
      return {
        pct: pct(mid, bar.amount),
        currentLabel: `${formatCountInterval(m, "")} ${unit}`,
        targetLabel: `${compactNumber(bar.amount)} ${unit}`,
      };
    }
    case "organic_unique_visitors_30d": {
      const m = measures.moneytizerUniques30d;
      if (!m || measures.noCountryInput) return null;
      const mid = Math.round((m.lo + m.hi) / 2);
      return {
        pct: pct(mid, bar.amount),
        currentLabel: `${formatCountInterval(m, "")} est.`,
        targetLabel: `${compactNumber(bar.amount)} / 30d`,
      };
    }
    case "us_pageviews": {
      const m = measures.usPageviews;
      if (!m || measures.noCountryInput) return null;
      const mid = Math.round((m.lo + m.hi) / 2);
      return {
        pct: pct(mid, bar.amount),
        currentLabel: `${formatCountInterval(m, "")} US pv`,
        targetLabel: `${compactNumber(bar.amount)} US pv`,
      };
    }
    default:
      return null;
  }
}

export function checkedDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

export function inputErrorText(code: InputErrorCode, key: InputKey): string {
  switch (code) {
    case "required":
      return key === "pageviews" ? "Enter your monthly pageviews." : "Choose your niche.";
    case "not_a_number":
      return "Enter a number.";
    case "negative":
      return "Enter 0 or more.";
    case "not_whole":
      return "Enter a whole number.";
    case "too_many_decimals":
      return key === "adRevenueMonth" ? "Use at most 2 decimals." : "Use at most 1 decimal.";
    case "too_large":
      return key === "adRevenueMonth" ? "Enter up to 100 million." : "Enter up to 10 billion.";
    case "over_100":
      return "Enter 100 or less.";
    case "shares_over_100":
      return "Country shares add up to more than 100%.";
    case "shares_over_tier1":
      return "Country shares exceed your Tier 1 share.";
    case "split_mismatch":
      return "All five shares should add up to your Tier 1 share.";
    case "invalid_choice":
      return "Choose one of the options.";
  }
}
