// Exact-math ad revenue, CPM-to-RPM, and Find-RPM engine.
// Money is kept as exact BigInt fractions in cents before one half-up rounding, so yearly and
// daily figures stay exact rather than compounding rounded monthly values.

export const AD_REVENUE_TABS = ["revenue", "cpm", "rpm"] as const;
export type AdRevenueTab = (typeof AD_REVENUE_TABS)[number];

export const TRAFFIC_UNITS = ["pageviews", "sessions"] as const;
export type TrafficUnit = (typeof TRAFFIC_UNITS)[number];

export type AdRevenueField = "traffic" | "rpm" | "cpm" | "impressions" | "revenue" | "goal";

export type AdRevenueInput = {
  tab: AdRevenueTab;
  unit: TrafficUnit;
  traffic: string;
  rpm: string;
  cpm: string;
  impressions: string;
  revenue: string;
  goal: string;
};

export type AdRevenueErrors = Partial<Record<AdRevenueField, string>>;

/** A money amount in cents after rounding. `underCent` marks a positive value that rounds to $0.00. */
export type Cents = { cents: bigint; underCent: boolean };

export type ScaleBar = {
  /** Short bottom axis label, e.g. "50K" or "4 ads". */
  label: string;
  /** Accessible full label, e.g. "50,000 pageviews" or "4 impressions per pageview". */
  fullLabel: string;
  /** Primary value shown above the bar (monthly revenue, or RPM in CPM mode). */
  primary: Cents;
  /** Optional secondary line in CPM mode when monthly traffic is also entered. */
  secondary: Cents | null;
  /** Proportional bar height percentage (16..100). */
  heightPct: number;
  current: boolean;
};

export type GoalEstimate = {
  targetMonthly: Cents;
  /** Exact minimum monthly traffic to hit targetMonthly at the current RPM, or null when RPM is 0. */
  neededTraffic: bigint | null;
};

export type AdRevenueValues = {
  tab: AdRevenueTab;
  unit: TrafficUnit;
  /** Monthly traffic, or null when CPM -> RPM leaves traffic blank. */
  traffic: bigint | null;
  rpm: Cents;
  monthly: Cents | null;
  yearly: Cents | null;
  daily: Cents | null;
  /** CPM -> RPM inputs and derived ad impression counts when traffic is known. */
  cpmCents: bigint | null;
  impressionsHundredths: bigint | null;
  impressions: { monthly: bigint; yearly: bigint } | null;
  /** Find RPM entered monthly revenue. */
  revenueCents: bigint | null;
  /** Optional monthly revenue goal reverse-calculation. */
  goal: GoalEstimate | null;
  /** 5 visual projection bars (traffic ladder for Revenue/Find RPM; ad-slot ladder for CPM -> RPM). */
  bars: ScaleBar[];
  barMode: "traffic" | "slots";
  /** Pre-filled link to /ad-network-requirements-checker when traffic or revenue is known. */
  requirementsHref: string | null;
};

export type AdRevenueCalculation =
  | { status: "valid"; values: AdRevenueValues; errors: AdRevenueErrors }
  | { status: "invalid"; values: null; errors: AdRevenueErrors };

export const MAX_TRAFFIC = 10_000_000_000n;
export const MAX_MONEY_CENTS = 10_000_000_000n; // $100,000,000
export const MAX_IMPRESSIONS_HUNDREDTHS = 100_000n; // 1,000 per pageview or session

export const EMPTY_AD_REVENUE_INPUT: AdRevenueInput = {
  tab: "revenue",
  unit: "pageviews",
  traffic: "",
  rpm: "",
  cpm: "",
  impressions: "",
  revenue: "",
  goal: "",
};

export function isAdRevenueTab(value: unknown): value is AdRevenueTab {
  return typeof value === "string" && (AD_REVENUE_TABS as readonly string[]).includes(value);
}

export function isTrafficUnit(value: unknown): value is TrafficUnit {
  return typeof value === "string" && (TRAFFIC_UNITS as readonly string[]).includes(value);
}

export function unitWord(unit: TrafficUnit, plural = true): string {
  if (unit === "sessions") return plural ? "sessions" : "session";
  return plural ? "pageviews" : "pageview";
}

export function rpmLabel(unit: TrafficUnit): string {
  return unit === "sessions" ? "Session RPM" : "Page RPM";
}

/* ---------------- parsing ---------------- */

type Parsed = { ok: true; value: bigint | null } | { ok: false; error: string };

function clean(raw: string): string {
  return raw.replace(/[\s,$]/g, "");
}

function parseScaled(
  raw: string,
  decimals: number,
  max: bigint,
  maxText: string,
  example: string,
): Parsed {
  const text = clean(raw);
  if (!text) return { ok: true, value: null };
  if (text.startsWith("-")) return { ok: false, error: "Enter 0 or more." };
  const match = /^(\d*)(?:\.(\d*))?$/.exec(text);
  if (!match || (!match[1] && !match[2])) {
    return { ok: false, error: `Enter a number, such as ${example}.` };
  }
  const fraction = match[2] ?? "";
  if (fraction.length > decimals) {
    return {
      ok: false,
      error: decimals === 0 ? "Enter a whole number." : `Use up to ${decimals} decimals.`,
    };
  }
  const whole = match[1] || "0";
  if (whole.replace(/^0+/, "").length > 15) {
    return { ok: false, error: `Enter ${maxText} or less.` };
  }
  const value = BigInt(whole + fraction.padEnd(decimals, "0"));
  if (value > max) return { ok: false, error: `Enter ${maxText} or less.` };
  return { ok: true, value };
}

function parseTraffic(raw: string): Parsed {
  return parseScaled(raw, 0, MAX_TRAFFIC, "10,000,000,000", "50,000");
}

function parseMoney(raw: string, example = "12.00"): Parsed {
  return parseScaled(raw, 2, MAX_MONEY_CENTS, "$100,000,000", example);
}

function parseImpressions(raw: string): Parsed {
  return parseScaled(raw, 2, MAX_IMPRESSIONS_HUNDREDTHS, "1,000", "4");
}

/* ---------------- exact math ---------------- */

/** Non-negative numerator / denominator, rounded half up. */
function roundDiv(numerator: bigint, denominator: bigint): bigint {
  return (numerator * 2n + denominator) / (denominator * 2n);
}

/** Non-negative numerator / denominator, rounded up (ceiling). */
function ceilDiv(numerator: bigint, denominator: bigint): bigint {
  if (numerator === 0n) return 0n;
  return (numerator + denominator - 1n) / denominator;
}

function toCents(numerator: bigint, denominator: bigint): Cents {
  const value = roundDiv(numerator, denominator);
  return { cents: value, underCent: value === 0n && numerator > 0n };
}

/* ---------------- projection bars ---------------- */

/** Rounds a positive number to a clean human milestone (1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10 × 10^k). */
function niceMilestone(raw: number): bigint {
  if (!Number.isFinite(raw) || raw <= 1) return 1n;
  const exp = Math.floor(Math.log10(raw));
  const pow = 10 ** exp;
  const norm = raw / pow;
  const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10];
  let best = steps[0];
  let bestDiff = Math.abs(norm - best);
  for (const step of steps) {
    const diff = Math.abs(norm - step);
    if (diff < bestDiff) {
      best = step;
      bestDiff = diff;
    }
  }
  return BigInt(Math.max(1, Math.round(best * pow)));
}

function buildTrafficBars(
  traffic: bigint,
  rpmNum: bigint,
  rpmDen: bigint,
  unit: TrafficUnit,
): ScaleBar[] {
  if (traffic <= 0n || rpmNum <= 0n) return [];
  const tNum = Number(traffic);
  if (!Number.isFinite(tNum) || tNum <= 0) return [];

  const lower = niceMilestone(tNum * 0.5);
  const lowPoint = lower < traffic ? lower : traffic > 1n ? traffic / 2n : 1n;

  const mults = [2, 5, 10];
  const points: { value: bigint; current: boolean }[] = [
    ...(lowPoint < traffic ? [{ value: lowPoint, current: false }] : []),
    { value: traffic, current: true },
  ];

  let prev = traffic;
  for (const mult of mults) {
    let candidate = niceMilestone(tNum * mult);
    if (candidate <= prev) candidate = prev * 2n;
    if (candidate > MAX_TRAFFIC * 10n) break;
    points.push({ value: candidate, current: false });
    prev = candidate;
  }

  // If traffic was 1 (so no lower point existed), add one more upper step to keep 5 columns.
  if (points.length < 5) {
    points.push({ value: prev * 2n, current: false });
  }

  const revDen = rpmDen * 1000n;
  const computed = points.slice(0, 5).map((p) => ({
    ...p,
    monthly: toCents(p.value * rpmNum, revDen),
  }));

  const maxTraffic = Number(computed[computed.length - 1]?.value ?? 1n);
  return computed.map((item) => {
    const ratio = maxTraffic > 0 ? Number(item.value) / maxTraffic : 0;
    const heightPct = Math.round(Math.max(16, Math.min(100, ratio ** 0.55 * 100)));
    return {
      label: formatCompactCount(item.value),
      fullLabel: `${formatInteger(item.value)} ${unitWord(unit, item.value !== 1n)}`,
      primary: item.monthly,
      secondary: null,
      heightPct,
      current: item.current,
    };
  });
}

function buildSlotBars(
  cpmCents: bigint,
  impressionsHundredths: bigint,
  traffic: bigint | null,
  unit: TrafficUnit,
): ScaleBar[] {
  if (cpmCents <= 0n || impressionsHundredths <= 0n) return [];

  // Choose clean step size (1.00 for <=8 impressions, 2.00 for <=18, etc.).
  const currentNum = Number(impressionsHundredths) / 100;
  const stepWhole =
    currentNum <= 8 ? 1 : currentNum <= 18 ? 2 : Math.max(1, Math.round(currentNum * 0.25));
  const stepH = BigInt(stepWhole) * 100n;

  // Center 5 points around current impressions without going below 0.50 impressions.
  const minAllowed = 50n;
  let start = impressionsHundredths - stepH * 2n;
  while (start < minAllowed) start += stepH;

  const points: { hundredths: bigint; current: boolean }[] = [];
  for (let i = 0; i < 5; i++) {
    const h = start + stepH * BigInt(i);
    if (h > MAX_IMPRESSIONS_HUNDREDTHS) break;
    points.push({ hundredths: h, current: h === impressionsHundredths });
  }
  // Guarantee current value is present (e.g. if user typed a decimal like 3.5).
  if (!points.some((p) => p.current)) {
    points.push({ hundredths: impressionsHundredths, current: true });
    points.sort((a, b) => (a.hundredths < b.hundredths ? -1 : a.hundredths > b.hundredths ? 1 : 0));
  }

  const visible = points.slice(0, 5);
  const maxH = Number(visible[visible.length - 1]?.hundredths ?? 100n);
  return visible.map((item) => {
    const rpm = toCents(cpmCents * item.hundredths, 100n);
    const monthly =
      traffic !== null && traffic > 0n
        ? toCents(traffic * cpmCents * item.hundredths, 100_000n)
        : null;
    const ratio = maxH > 0 ? Number(item.hundredths) / maxH : 0;
    const heightPct = Math.round(Math.max(18, Math.min(100, ratio * 100)));
    const countText = formatHundredths(item.hundredths);
    return {
      label: item.current ? `${countText} · now` : `${countText} ads`,
      fullLabel: `${countText} ad ${item.hundredths === 100n ? "impression" : "impressions"} per ${unitWord(unit, false)}`,
      primary: rpm,
      secondary: monthly,
      heightPct,
      current: item.current,
    };
  });
}

function buildRequirementsHref(
  unit: TrafficUnit,
  traffic: bigint | null,
  monthly: Cents | null,
): string | null {
  if (traffic === null || traffic <= 0n || traffic > MAX_TRAFFIC) return null;
  const params = new URLSearchParams();
  if (unit === "pageviews") {
    params.set("pv", traffic.toString());
  } else {
    params.set("visits", traffic.toString());
    params.set("unit", "sessions");
  }
  if (monthly && monthly.cents > 0n && monthly.cents <= MAX_MONEY_CENTS) {
    const whole = monthly.cents / 100n;
    const rem = monthly.cents % 100n;
    params.set(
      "rev",
      rem === 0n ? whole.toString() : `${whole}.${rem.toString().padStart(2, "0")}`,
    );
  }
  return `/ad-network-requirements-checker?${params.toString()}`;
}

/* ---------------- calculation ---------------- */

export function calculateAdRevenue(raw: Partial<AdRevenueInput>): AdRevenueCalculation {
  const tab: AdRevenueTab = isAdRevenueTab(raw.tab) ? raw.tab : "revenue";
  const unit: TrafficUnit = isTrafficUnit(raw.unit) ? raw.unit : "pageviews";
  const errors: AdRevenueErrors = {};
  const word = unitWord(unit);

  function read(field: AdRevenueField, parsed: Parsed, required: string | null): bigint | null {
    if (!parsed.ok) {
      errors[field] = parsed.error;
      return null;
    }
    if (parsed.value === null && required) errors[field] = required;
    return parsed.value;
  }

  const traffic = read(
    "traffic",
    parseTraffic(raw.traffic ?? ""),
    tab === "cpm" ? null : `Enter monthly ${word}.`,
  );

  const goalCents = read("goal", parseMoney(raw.goal ?? "", "2,000"), null);
  if (goalCents === 0n && (raw.goal ?? "").trim() && !errors.goal) {
    errors.goal = "Enter a goal above $0, or leave blank.";
  }

  // Exact RPM in cents: rpmNum / rpmDen.
  let rpmNum = 0n;
  let rpmDen = 1n;
  let cpmCents: bigint | null = null;
  let impressionsHundredths: bigint | null = null;
  let revenueCents: bigint | null = null;

  if (tab === "revenue") {
    const rpm = read(
      "rpm",
      parseMoney(raw.rpm ?? "", "12.00"),
      `Enter your ${unit === "sessions" ? "session" : "page"} RPM.`,
    );
    if (rpm !== null) rpmNum = rpm;
  } else if (tab === "cpm") {
    cpmCents = read("cpm", parseMoney(raw.cpm ?? "", "3.00"), "Enter your CPM.");
    impressionsHundredths = read(
      "impressions",
      parseImpressions(raw.impressions ?? ""),
      `Enter ad impressions per ${unitWord(unit, false)}.`,
    );
    if (cpmCents !== null && impressionsHundredths !== null) {
      rpmNum = cpmCents * impressionsHundredths;
      rpmDen = 100n;
    }
  } else {
    revenueCents = read(
      "revenue",
      parseMoney(raw.revenue ?? "", "600.00"),
      "Enter your monthly ad revenue.",
    );
    if (traffic === 0n && !errors.traffic) {
      errors.traffic = `Enter more than 0 ${word} to find RPM.`;
    }
    if (revenueCents !== null && traffic) {
      rpmNum = revenueCents * 1000n;
      rpmDen = traffic;
    }
  }

  if (Object.keys(errors).length) return { status: "invalid", values: null, errors };

  const revDen = rpmDen * 1000n;
  const monthly = traffic === null ? null : toCents(traffic * rpmNum, revDen);
  const yearly = traffic === null ? null : toCents(traffic * rpmNum * 12n, revDen);
  const daily = traffic === null ? null : toCents(traffic * rpmNum * 12n, revDen * 365n);
  const impressions =
    tab === "cpm" && traffic !== null && impressionsHundredths !== null
      ? {
          monthly: roundDiv(traffic * impressionsHundredths, 100n),
          yearly: roundDiv(traffic * impressionsHundredths * 12n, 100n),
        }
      : null;

  const goal: GoalEstimate | null =
    goalCents !== null && goalCents > 0n
      ? {
          targetMonthly: { cents: goalCents, underCent: false },
          neededTraffic: rpmNum > 0n ? ceilDiv(goalCents * 1000n * rpmDen, rpmNum) : null,
        }
      : null;

  const barMode: "traffic" | "slots" = tab === "cpm" ? "slots" : "traffic";
  const bars =
    tab === "cpm" && cpmCents !== null && impressionsHundredths !== null
      ? buildSlotBars(cpmCents, impressionsHundredths, traffic, unit)
      : traffic !== null
        ? buildTrafficBars(traffic, rpmNum, rpmDen, unit)
        : [];

  return {
    status: "valid",
    errors,
    values: {
      tab,
      unit,
      traffic,
      rpm: toCents(rpmNum, rpmDen),
      monthly,
      yearly,
      daily,
      cpmCents,
      impressionsHundredths,
      impressions,
      revenueCents,
      goal,
      bars,
      barMode,
      requirementsHref: buildRequirementsHref(unit, traffic, monthly),
    },
  };
}

/* ---------------- formatting ---------------- */

export function formatInteger(value: bigint): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);
}

export function formatCents(cents: bigint, dropZeroCents = false): string {
  const whole = formatInteger(cents / 100n);
  const frac = cents % 100n;
  if (dropZeroCents && frac === 0n) return `$${whole}`;
  return `$${whole}.${frac.toString().padStart(2, "0")}`;
}

export function formatMoney(value: Cents | null, dropZeroCents = false): string {
  if (!value) return "—";
  return value.underCent ? "Under $0.01" : formatCents(value.cents, dropZeroCents);
}

const COMPACT_UNITS: { divisor: number; suffix: string }[] = [
  { divisor: 1_000_000_000_000, suffix: "T" },
  { divisor: 1_000_000_000, suffix: "B" },
  { divisor: 1_000_000, suffix: "M" },
  { divisor: 1_000, suffix: "K" },
];

function formatCompactScale(n: number): string {
  for (let i = 0; i < COMPACT_UNITS.length; i++) {
    const { divisor, suffix } = COMPACT_UNITS[i];
    if (n < divisor) continue;
    const scaled = n / divisor;
    const decimals = scaled >= 100 ? 0 : 1;
    const rounded = Number(scaled.toFixed(decimals));
    if (rounded >= 1000 && i > 0) {
      const next = COMPACT_UNITS[i - 1];
      return `${Number((n / next.divisor).toFixed(1))}${next.suffix}`;
    }
    return `${rounded}${suffix}`;
  }
  return String(Math.round(n));
}

/** Compact dollar display for tight bar tops: "$300", "$1.2K", "$2.4M", "$1.2T". */
export function formatCompactMoney(value: Cents): string {
  if (value.underCent) return "<$0.01";
  const dollars = Number(value.cents) / 100;
  if (!Number.isFinite(dollars)) return formatCents(value.cents, true);
  if (dollars >= 1_000_000_000_000_000) return formatCents(value.cents, true);
  if (dollars >= 999.5) return `$${formatCompactScale(dollars)}`;
  if (dollars >= 100) return `$${Math.round(dollars)}`;
  return formatCents(value.cents, dollars >= 10 && value.cents % 100n === 0n);
}

/** Compact traffic count for chart labels & bridge copy: "50K", "1.5M", "500". */
export function formatCompactCount(value: bigint): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return formatInteger(value);
  if (n >= 1_000_000_000_000_000) return formatInteger(value);
  if (n >= 1_000) return formatCompactScale(n);
  return String(n);
}

export function formatHundredths(hundredths: bigint): string {
  const fraction = (hundredths % 100n).toString().padStart(2, "0").replace(/0+$/, "");
  return `${formatInteger(hundredths / 100n)}${fraction ? `.${fraction}` : ""}`;
}

export function formulaLine(values: AdRevenueValues): string {
  const unit = values.unit;
  const trafficText =
    values.traffic !== null
      ? `${formatInteger(values.traffic)} ${unitWord(unit, values.traffic !== 1n)}`
      : "";

  if (values.tab === "revenue" && values.traffic !== null) {
    return `${trafficText} × ${formatMoney(values.rpm)} RPM ÷ 1,000`;
  }
  if (values.tab === "cpm" && values.cpmCents !== null && values.impressionsHundredths !== null) {
    const count = values.impressionsHundredths;
    return `${formatCents(values.cpmCents)} CPM × ${formatHundredths(count)} ${count === 100n ? "impression" : "impressions"} per ${unitWord(unit, false)}`;
  }
  if (values.tab === "rpm" && values.revenueCents !== null) {
    return `${formatCents(values.revenueCents)} ÷ ${trafficText} × 1,000`;
  }
  return "";
}

/* ---------------- shared links ---------------- */

export const TAB_FIELDS: Record<AdRevenueTab, readonly AdRevenueField[]> = {
  revenue: ["traffic", "rpm", "goal"],
  cpm: ["cpm", "impressions", "traffic", "goal"],
  rpm: ["revenue", "traffic", "goal"],
};

export function adRevenueShareParams(input: AdRevenueInput): URLSearchParams {
  const tab = isAdRevenueTab(input.tab) ? input.tab : "revenue";
  const unit = isTrafficUnit(input.unit) ? input.unit : "pageviews";
  const params = new URLSearchParams({ tab, unit });
  for (const field of TAB_FIELDS[tab]) {
    const value = input[field].trim();
    if (value) params.set(field, value);
  }
  return params;
}

export function parseAdRevenueQuery(
  params: URLSearchParams,
): { shared: true; input: AdRevenueInput } | { shared: false } {
  const tab = params.get("tab");
  if (!isAdRevenueTab(tab)) return { shared: false };
  const unit = params.get("unit");
  const input: AdRevenueInput = {
    ...EMPTY_AD_REVENUE_INPUT,
    tab,
    unit: isTrafficUnit(unit) ? unit : "pageviews",
  };
  for (const field of TAB_FIELDS[tab]) {
    input[field] = params.get(field) ?? "";
  }
  return { shared: true, input };
}
