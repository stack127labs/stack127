import type { FeeEntry, FeeSection, FeeSource, ReceiptCard, ReceiptRate } from "./model.ts";

export type FeeSort = "default" | "low" | "high" | "name";

export type FeeDateView = {
  iso: string;
  label: string;
};

export type FeeRateView = Pick<ReceiptRate, "value" | "extra" | "percent" | "label" | "note">;

/** One selectable tier button on the A1 card (max 3 per card). */
export type CardTierOption = {
  key: string;
  label: string;
  display: string;
  tooltip: string;
  percent: number | null;
  fixedUsd: number | null;
  minFeeUsd: number | null;
  maxFeeUsd: number | null;
  unparsedExtra: string | null;
  unparsedBound: string | null;
  isNumeric: boolean;
  payModel: string;
};

export type FeeCardView = {
  id: string;
  name: string;
  summary: string;
  url: string;
  pricingUrl: string;
  icon: string | null;
  take: FeeRateView;
  tiers: CardTierOption[];
  start: string;
  extra: string;
  calculatorHref: string | null;
  checked: FeeDateView | null;
  sources: FeeSource[];
  sectionId: string;
  sectionSlug: string;
  sectionName: string;
  sectionHref: string;
  categorySlugs: string[];
  groupSlug: string;
  groupName: string;
};

export type PayoutResult = {
  saleAmount: number;
  feeUsd: number;
  keepUsd: number;
  keepPercent: number;
  unparsedExtra: string | null;
  unparsedBound: string | null;
};

export type FeeFilterState = {
  q: string;
  sort: FeeSort;
};

export const DEFAULT_FEE_FILTER_STATE: FeeFilterState = {
  q: "",
  sort: "default",
};

const VALID_SORTS = new Set<FeeSort>(["default", "low", "high", "name"]);

const EXTRA_OR_PROCESSING_FIELD_RE =
  /payment processing|extra deductions|extra charges|per-sale charges|per-copy deductions|payment and withdrawal|running costs|international payment|sales tax|production and shipping|subscriber charge/i;

const EXTRA_OR_PROCESSING_GROUP_RE =
  /^(?:extra charges|processing|card fees|card payments|paypal|stripe fees|stripe connect fee|standard stripe processing|us online card fees|payment fees(?:,\s*usd)?|optional tax collection|if a sale comes from offsite ads|offsite ads|per subscriber(?:,\s*each month)?|kajabi payments(?: or paypal)?|thinkific payments|shopify payments(?:,\s*us cards)?|wix payments(?:,\s*us)?|woopayments(?:,\s*us)?|other payment (?:providers|options|gateways)|your own (?:stripe account|payments|billing))$/i;

export function cleanMetricDashes(text: string): string {
  return text.replace(/\s*[\u2013\u2014]\s*/g, "-").trim();
}

/**
 * Parse only explicit USD fixed extra fees (e.g. "+ 50¢", "+ 30¢", "+ $1", "+ $1.79").
 * Non-USD currencies ("+ €0.25", "+ ₹3", "+ R$2.49") and variable text ("+ fixed fee")
 * return null so the calculator never invents exchange rates.
 */
export function parseUsdFixedExtra(extra?: string): number | null {
  if (!extra) return 0;
  const trimmed = extra.trim();
  if (!trimmed) return 0;

  const centsMatch = /^\+?\s*(\d+(?:\.\d+)?)\s*¢$/.exec(trimmed);
  if (centsMatch) {
    const cents = Number(centsMatch[1]);
    return Number.isFinite(cents) && cents >= 0 ? cents / 100 : null;
  }

  const usdMatch = /^\+?\s*\$\s*(\d+(?:\.\d+)?)$/.exec(trimmed);
  if (usdMatch) {
    const dollars = Number(usdMatch[1]);
    return Number.isFinite(dollars) && dollars >= 0 ? dollars : null;
  }

  return null;
}

/**
 * Parse explicit USD per-sale minimum/maximum fee bounds (e.g. "$8 minimum", "At least 25¢ a pattern",
 * "Max $100 per order").
 * - Conditional minimums that apply only to a subset of the tier (e.g. "At least $5 on fixed-price"
 *   on a combined "Hourly and fixed-price" rate) are surfaced as `unparsedBound` instead of being
 *   forced onto unaffected sales.
 * - Monthly minimums ("Or $4 a month", "Whichever is higher") and non-USD floors/caps ("Or ₹10 minimum",
 *   "max €15") are surfaced via `unparsedBound`.
 */
export function parseFeeBounds(rate: Pick<FeeRateView, "label" | "note">): {
  minFeeUsd: number | null;
  maxFeeUsd: number | null;
  unparsedBound: string | null;
} {
  const combined = cleanMetricDashes(`${rate.label} ${rate.note ?? ""}`).trim();
  if (!combined) return { minFeeUsd: null, maxFeeUsd: null, unparsedBound: null };
  const low = combined.toLowerCase();

  // Monthly minimum fee (e.g. LANDR "Or $4 a month" / "Whichever is higher")
  if (/\bor\s+\$\d+(?:\.\d+)?\s+a\s+month\b.*\bwhichever is higher\b/i.test(low)) {
    const m = /\bor\s+(\$\d+(?:\.\d+)?)\s+a\s+month\b/i.exec(combined);
    return {
      minFeeUsd: null,
      maxFeeUsd: null,
      unparsedBound: m ? `min ${m[1]}/mo` : "monthly min",
    };
  }

  // Conditional subset minimum (e.g. Freelancer "Hourly and fixed-price" + "At least $5 on fixed-price")
  const conditionalFixedMin =
    /(?:at least|min(?:imum)?)\s+\$\s*(\d+(?:\.\d+)?)\s+on\s+([a-z0-9-]+(?:\s+[a-z0-9-]+)?)/i.exec(
      combined,
    );
  if (conditionalFixedMin && /\band\b/i.test(rate.label)) {
    return {
      minFeeUsd: null,
      maxFeeUsd: null,
      unparsedBound: `min $${conditionalFixedMin[1]} ${conditionalFixedMin[2]}`,
    };
  }

  let minFeeUsd: number | null = null;
  let maxFeeUsd: number | null = null;
  let unparsedBound: string | null = null;

  // Explicit unconditional USD minimum fee
  const minUsdMatch =
    /(?:at least|min(?:imum)?)\s+\$\s*(\d+(?:,\d{3})*(?:\.\d+)?)\b|\$\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s+min(?:imum)?\b/i.exec(
      combined,
    );
  const minCentsMatch =
    /(?:at least|min(?:imum)?)\s+(\d+(?:\.\d+)?)\s*¢|(\d+(?:\.\d+)?)\s*¢\s+min(?:imum)?\b/i.exec(
      combined,
    );
  if (minUsdMatch) {
    const val = Number((minUsdMatch[1] ?? minUsdMatch[2]).replace(/,/g, ""));
    if (Number.isFinite(val) && val > 0) minFeeUsd = val;
  } else if (minCentsMatch) {
    const val = Number(minCentsMatch[1] ?? minCentsMatch[2]);
    if (Number.isFinite(val) && val > 0) minFeeUsd = val / 100;
  }

  // Explicit USD maximum fee cap (never treat "up to $5,000" volume tiers or plan name "Max $100" as fee caps)
  const isMaxPlanName = /\bplus\s+and\s+max\b|\bplus\s+is\b.*\bmax\s+\$/i.test(low);
  const maxUsdMatch = isMaxPlanName
    ? null
    : /(?:max(?:imum)?|capped at)\s+\$\s*(\d+(?:,\d{3})*(?:\.\d+)?)\b|\$\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s+max(?:imum)?\b/i.exec(
        combined,
      );
  if (maxUsdMatch) {
    const val = Number((maxUsdMatch[1] ?? maxUsdMatch[2]).replace(/,/g, ""));
    if (Number.isFinite(val) && val > 0) maxFeeUsd = val;
  }

  // Non-USD minimum or cap (e.g. "Or ₹10 minimum", "max €15", "At least Rp150", "At least PHP1.50")
  if (minFeeUsd === null) {
    const minNonUsd =
      /(?:at least|min(?:imum)?|or)\s+([€£₹]\s*\d+(?:,\d{3})*(?:\.\d+)?|(?:Rp|PHP|EUR|GBP|INR)\s*\d+(?:,\d{3})*(?:\.\d+)?)\s*(?:min(?:imum)?)?/i.exec(
        combined,
      );
    if (minNonUsd && /at least|min/i.test(low)) {
      unparsedBound = `min ${minNonUsd[1].replace(/\s+/g, "")}`;
    }
  }
  if (maxFeeUsd === null && !unparsedBound && !isMaxPlanName) {
    const maxNonUsd = /(?:max(?:imum)?|capped at)\s+([€£₹]\s*\d+(?:,\d{3})*(?:\.\d+)?)/i.exec(
      combined,
    );
    if (maxNonUsd) {
      unparsedBound = `max ${maxNonUsd[1].replace(/\s+/g, "")}`;
    }
  }

  return { minFeeUsd, maxFeeUsd, unparsedBound };
}

/**
 * Compute USD seller payout for a percentage rate, honoring explicit USD fixed extras
 * and unconditional USD minimum/maximum fee bounds (e.g. AirGigs $8 min, Etsy $100 max).
 * Preserves true fee math even on tiny sales where fee > saleAmount (negative keepUsd).
 */
export function calculatePayout(
  saleAmount: number,
  rate: Pick<CardTierOption, "percent" | "fixedUsd" | "unparsedExtra"> &
    Partial<Pick<CardTierOption, "minFeeUsd" | "maxFeeUsd" | "unparsedBound">>,
): PayoutResult | null {
  if (rate.percent === null || !Number.isFinite(saleAmount) || saleAmount <= 0) return null;
  const fixed = rate.fixedUsd ?? 0;
  let rawFee = Math.max(0, (saleAmount * rate.percent) / 100 + fixed);
  if (typeof rate.minFeeUsd === "number" && Number.isFinite(rate.minFeeUsd)) {
    rawFee = Math.max(rate.minFeeUsd, rawFee);
  }
  if (typeof rate.maxFeeUsd === "number" && Number.isFinite(rate.maxFeeUsd)) {
    rawFee = Math.min(rate.maxFeeUsd, rawFee);
  }
  const feeUsd = Number(rawFee.toFixed(6));
  const keepUsd = Number((saleAmount - feeUsd).toFixed(6));
  const keepPercent = saleAmount > 0 ? Math.max(0, Math.min(100, (keepUsd / saleAmount) * 100)) : 0;
  return {
    saleAmount,
    feeUsd,
    keepUsd,
    keepPercent,
    unparsedExtra: rate.unparsedExtra,
    unparsedBound: rate.unparsedBound ?? null,
  };
}

/** Format a verified percentage remainder cleanly without floating point noise (e.g. 97.01%). */
export function formatKeepPercent(takePercent: number): string {
  const keep = Number((100 - takePercent).toFixed(2));
  return `${keep}%`;
}

/** Compact hero display string for a rate (e.g. "30%", "10%+50¢", "10-20%", "$4", "85¢"). */
export function formatCompactHeroRate(rate: Pick<FeeRateView, "value" | "extra">): string {
  const base = cleanMetricDashes(rate.value);
  if (!rate.extra) return base;
  const extra = cleanMetricDashes(rate.extra).replace(/^\+\s*/, "+");
  if (/^\+[\d.$€£₹¢]+$/.test(extra) && /^[\d.%-]+$/.test(base)) {
    return `${base}${extra}`;
  }
  return `${base} ${extra}`;
}

/** True when a hero rate string should render in large display mono numerals. */
export function isNumericHero(display: string): boolean {
  return /^(?:[$€£₹¥]?\d[\d.,%-]*¢?(?:[+-][$€£₹¥]?\d[\d.,]*¢?)?(?:\/[a-z]+)?|\d[\d.,]*\s*(?:EUR|USD|GBP|INR))$/i.test(
    display.trim(),
  );
}

/**
 * Short 2-word pay model note shown only on non-percentage cards (when there is no calc bar).
 * Uses `fieldLabel` when available so seller-paid fixed charges ("$5 per enrollment", "85¢ per ticket")
 * display `Fixed fee` while creator earnings ("$4 per Artisan tee") display `Fixed payout`.
 */
export function payModelForRate(
  rate: Pick<FeeRateView, "value" | "label" | "percent">,
  fieldLabel?: string,
): string {
  if (rate.percent !== null) return "Percentage fee";
  const val = cleanMetricDashes(rate.value).toLowerCase();
  const lbl = rate.label.toLowerCase();
  const fieldLow = (fieldLabel ?? "").toLowerCase();

  if (/^[$€£₹¥]\s*\d/.test(val) || /^\d+(?:\.\d+)?\s*¢$/.test(val)) {
    const isPayout =
      /\b(your pay|payout|royalty|you earn|you get|creator pay)\b/.test(lbl) ||
      /\b(creator earnings|creator share|author share|author royalty|pay model)\b/.test(fieldLow);
    return isPayout ? "Fixed payout" : "Fixed fee";
  }

  if (/\d+-\d+%/.test(val)) return "Variable rate";
  if (/own checkout|own provider|no built-in|no platform cut/.test(val)) return "Own checkout";
  if (/base cost|minus costs/.test(val)) return "Base cost model";
  if (/quote|agreement|negotiated|contact|custom/.test(val)) return "Custom agreement";
  if (/watch time|views|engagement|usage|performance|pool/.test(val)) return "Usage payout";
  if (/not disclosed|not published|not public|dashboard|sign in|no fee listed/.test(val)) {
    return "Not disclosed";
  }
  return "Variable pricing";
}

function compactTierLabel(rawLabel: string, fallbackIndex: number): string {
  const s = cleanMetricDashes(rawLabel).trim();
  const low = s.toLowerCase();

  if (/per enrollment/.test(low)) return "Enrollment";
  if (/per paid ticket/.test(low)) return "Per ticket";
  if (/after cancelling/.test(low)) return "Cancelled";
  if (/small business/.test(low)) return "Small biz";
  if (/subscriptions? after year 1|after one (?:paid )?year|year 2/.test(low)) return "Year 2+";
  if (/first paid year|first year/.test(low)) return "Year 1";
  if (/subscriptions?/.test(low)) return "Subs";
  if (/standard commission|standard rate|standard\b/.test(low)) return "Standard";
  if (/direct sales?|your own|your store|your site|your website|pro pages/.test(low)) {
    return "Direct";
  }
  if (/discover/.test(low)) return "Discover";
  if (/other app marketplaces|eu\b/.test(low)) return "EU";
  if (/marketplace/.test(low)) return "Marketplace";
  if (/eligible ebooks/.test(low)) return "70% ebook";
  if (/standard ebooks/.test(low)) return "35% ebook";
  if (/ebooks and/.test(low)) return "Ebooks";
  if (/photos and/.test(low)) return "Photos";
  if (/your pay per|regular/.test(low)) return "Regular";
  if (/on sale/.test(low)) return "Sale";
  if (/paid apps|apps and in-app/.test(low)) return "Apps";
  if (/in-app/.test(low)) return "In-app";
  if (/after \$20k/.test(low)) return ">$20k/mo";
  if (/first \$1m/.test(low)) return "First $1M";
  if (/above \$1m/.test(low)) return "Above $1M";
  if (/first \$10m/.test(low)) return "<$10M";
  if (/\$10m to \$50m/.test(low)) return "$10M-$50M";
  if (/above \$50m/.test(low)) return ">$50M";
  if (/old model/.test(low)) return "Legacy";
  if (/your royalty/.test(low)) return "Royalty";
  if (/with shopify payments/.test(low)) return "Shopify Pay";
  if (/other provider, basic/.test(low)) return "External";
  if (/your coupon|own link|referral/.test(low)) return "Own link";
  if (/new creators/.test(low)) return "New";
  if (/founders legacy/.test(low)) return "Founders";
  if (/pro legacy/.test(low)) return "Legacy Pro";
  if (/starter plan/.test(low)) return "Starter";
  if (/builder and up/.test(low)) return "Builder+";
  if (/watch-page ads/.test(low)) return "Ads";
  if (/memberships and supers/.test(low)) return "Members";
  if (/shorts/.test(low)) return "Shorts";
  if (/paypal and venmo/.test(low)) return "PayPal";
  if (/pay later/.test(low)) return "Pay Later";
  if (/^cards$|us cards|online cards/.test(low)) return "Cards";
  if (/tips/.test(low)) return "Tips";
  if (/exclusive/.test(low) && !/non-exclusive/.test(low)) return "Exclusive";
  if (/non-exclusive/.test(low)) return "Non-excl";

  // Strip common filler words and cap cleanly at 13 chars without dangling words or punctuation
  const cleaned = s
    .replace(/\b(commission|program|fee|fees|rate|rates|sales|plan|mode|tier)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^[,:;\s-]+|[,:;\s-]+$/g, "");
  const source = cleaned || s;
  let out = "";
  if (source.length <= 13) {
    out = source;
  } else {
    const words = source.split(/\s+/).filter(Boolean);
    for (const word of words) {
      const next = out ? `${out} ${word}` : word;
      if (next.length > 13) break;
      out = next;
    }
  }
  let trimmed = out.trim();
  let previous = "";
  while (trimmed !== previous) {
    previous = trimmed;
    trimmed = trimmed
      .replace(/\s+\b(and|or|of|a|an|the|for|with|in|to|per|after|from|your|one)$/i, "")
      .replace(/[,:;\s/-]+$/g, "")
      .trim();
  }
  return trimmed && !/^(your|the|a|an|for|with|from|after|of|in|to|on|by)$/i.test(trimmed)
    ? trimmed
    : `Tier ${fallbackIndex + 1}`;
}

function isAddonOrProcessingRate(
  rate: ReceiptRate,
  primaryFieldIsProcessing: boolean,
  fieldLabelByKey: ReadonlyMap<string, string>,
  groupLabel?: string,
): boolean {
  const val = rate.value.trim();
  if (val.startsWith("+")) return true;

  const rateFieldLabel = fieldLabelByKey.get(rate.fact_key) ?? "";
  if (!primaryFieldIsProcessing && EXTRA_OR_PROCESSING_FIELD_RE.test(rateFieldLabel)) {
    return true;
  }

  if (
    !primaryFieldIsProcessing &&
    groupLabel &&
    EXTRA_OR_PROCESSING_GROUP_RE.test(groupLabel.trim())
  ) {
    return true;
  }

  const low = rate.label.toLowerCase();
  if (
    /card processing|payment processing|currency conversion|international card|cross-border|fx fee|withdrawal|instant payout|stripe fee|paypal fee|local fee|offsite ads|regulatory operating fee/.test(
      low,
    )
  ) {
    return true;
  }
  if (
    !primaryFieldIsProcessing &&
    /^(?:card payments|paypal|stripe|ach bank|bank debit)\b/.test(low)
  ) {
    return true;
  }

  return false;
}

function findMatchingGroupNote(receipt: ReceiptCard, target: ReceiptRate): string | undefined {
  if (target.note) return target.note;
  const targetVal = target.value.trim().toLowerCase();
  const targetExtra = (target.extra ?? "").trim().toLowerCase();
  const targetLabel = target.label.trim().toLowerCase();

  for (const group of receipt.groups) {
    for (const rate of group.rates) {
      if (!rate.note) continue;
      if (
        rate.value.trim().toLowerCase() === targetVal &&
        (rate.extra ?? "").trim().toLowerCase() === targetExtra &&
        rate.percent === target.percent &&
        rate.label.trim().toLowerCase() === targetLabel
      ) {
        return rate.note;
      }
    }
  }
  return undefined;
}

/**
 * Find an entry-wide USD minimum fee line (e.g. AirGigs "Minimum fee: $8 per order")
 * keyed to the same `fact_key` so all tiers under that fact inherit the order minimum.
 */
function findFactLineMinFeeUsd(receipt: ReceiptCard, factKey: string): number | null {
  const minLine = receipt.lines.find(
    (line) => line.fact_key === factKey && /^minimum\s+fee$/i.test(line.label.trim()),
  );
  if (!minLine) return null;
  const usd = /\$\s*(\d+(?:\.\d+)?)/.exec(minLine.value);
  if (usd) {
    const val = Number(usd[1]);
    return Number.isFinite(val) && val > 0 ? val : null;
  }
  const cents = /(\d+(?:\.\d+)?)\s*¢/.exec(minLine.value);
  if (cents) {
    const val = Number(cents[1]);
    return Number.isFinite(val) && val > 0 ? val / 100 : null;
  }
  return null;
}

function buildFallbackTooltip(rate: ReceiptRate, display: string, groupLabel?: string): string {
  const label = cleanMetricDashes(rate.label);
  const note = rate.note ? cleanMetricDashes(rate.note) : "";
  const group = groupLabel ? cleanMetricDashes(groupLabel) : "";
  const prefix = group && !label.toLowerCase().includes(group.toLowerCase()) ? `${group}: ` : "";
  const base = `${prefix}${label} (${display}).`;
  return note ? `${base} ${note.replace(/\.$/, "")}.` : base;
}

function toCardTierOption(
  receipt: ReceiptCard,
  rate: ReceiptRate,
  index: number,
  fieldLabel?: string,
  customLabel?: string,
  groupLabel?: string,
  tooltipOverrides?: Readonly<Record<string, string>>,
): CardTierOption {
  const display = formatCompactHeroRate(rate);
  const key = `${index}-${display.toLowerCase()}`;
  const parsedExtra = rate.extra ? parseUsdFixedExtra(rate.extra) : 0;
  const unparsedExtra = rate.extra && parsedExtra === null ? cleanMetricDashes(rate.extra) : null;
  const bounds = parseFeeBounds(rate);
  const lineMin = bounds.minFeeUsd === null ? findFactLineMinFeeUsd(receipt, rate.fact_key) : null;
  const minFeeUsd = bounds.minFeeUsd ?? lineMin;
  const tooltip = tooltipOverrides?.[key] ?? buildFallbackTooltip(rate, display, groupLabel);
  return {
    key,
    label: customLabel ?? compactTierLabel(rate.label, index),
    display,
    tooltip,
    percent: rate.percent,
    fixedUsd: parsedExtra,
    minFeeUsd,
    maxFeeUsd: bounds.maxFeeUsd,
    unparsedExtra,
    unparsedBound: bounds.unparsedBound,
    isNumeric: isNumericHero(display),
    payModel: payModelForRate(rate, fieldLabel),
  };
}

/**
 * Build up to 3 clean selectable tiers for the inline card switcher.
 * Always keeps `receipt.take` first (merging any matching group note and fact-level
 * order minimum), filters out add-on surcharges and payment-processing/ancillary groups,
 * and preserves distinct bounded rules (such as LANDR's post-cancellation monthly minimum).
 */
export function buildCardTiers(
  receipt: ReceiptCard,
  fields: FeeSection["fields"] = [],
  tooltipOverrides?: Readonly<Record<string, string>>,
): CardTierOption[] {
  const fieldLabelByKey = new Map(fields.map((field) => [field.key, field.label]));
  const primaryFieldLabel = fieldLabelByKey.get(receipt.take.fact_key) ?? "";
  const primaryFieldIsProcessing = EXTRA_OR_PROCESSING_FIELD_RE.test(primaryFieldLabel);

  const primaryNote = findMatchingGroupNote(receipt, receipt.take);
  const primaryRate: ReceiptRate = primaryNote
    ? { ...receipt.take, note: primaryNote }
    : receipt.take;
  const first = toCardTierOption(
    receipt,
    primaryRate,
    0,
    primaryFieldLabel,
    undefined,
    undefined,
    tooltipOverrides,
  );

  const result: CardTierOption[] = [first];
  const seenSignatures = new Set<string>([
    `${first.display.toLowerCase()}|${first.minFeeUsd ?? ""}|${first.maxFeeUsd ?? ""}|${first.unparsedBound ?? ""}`,
  ]);
  const seenLabels = new Set<string>([first.label.toLowerCase()]);

  const candidates: { rate: ReceiptRate; groupLabel?: string }[] = [];
  if (receipt.second) {
    const secondNote = findMatchingGroupNote(receipt, receipt.second);
    candidates.push({
      rate: secondNote ? { ...receipt.second, note: secondNote } : receipt.second,
    });
  }
  for (const group of receipt.groups) {
    for (const rate of group.rates) {
      candidates.push({ rate, groupLabel: group.label });
    }
  }

  for (const item of candidates) {
    if (result.length >= 3) break;
    if (
      isAddonOrProcessingRate(item.rate, primaryFieldIsProcessing, fieldLabelByKey, item.groupLabel)
    ) {
      continue;
    }

    const display = formatCompactHeroRate(item.rate);
    const bounds = parseFeeBounds(item.rate);
    const signature = `${display.toLowerCase()}|${bounds.minFeeUsd ?? ""}|${bounds.maxFeeUsd ?? ""}|${bounds.unparsedBound ?? ""}`;
    if (seenSignatures.has(signature)) continue;

    // When primary is numeric/percent, don't pollute pill buttons with vague prose rates
    if (first.isNumeric && !isNumericHero(display)) continue;

    const labelSource = bounds.unparsedBound && item.groupLabel ? item.groupLabel : item.rate.label;
    let label = compactTierLabel(labelSource, result.length);
    if (seenLabels.has(label.toLowerCase()) && item.groupLabel) {
      const fromGroup = compactTierLabel(item.groupLabel, result.length);
      if (!seenLabels.has(fromGroup.toLowerCase())) label = fromGroup;
    }
    if (seenLabels.has(label.toLowerCase())) {
      label = display;
    }

    seenSignatures.add(signature);
    seenLabels.add(label.toLowerCase());
    const itemFieldLabel = fieldLabelByKey.get(item.rate.fact_key);
    result.push(
      toCardTierOption(
        receipt,
        item.rate,
        result.length,
        itemFieldLabel,
        label,
        item.groupLabel,
        tooltipOverrides,
      ),
    );
  }

  return result;
}

function unitFromWord(unitRaw: string): string {
  const low = unitRaw.toLowerCase();
  if (low === "month" || low === "mo" || low === "monthly") return "/mo";
  if (
    low === "year" ||
    low === "yr" ||
    low === "yearly" ||
    low === "annual" ||
    low === "annually"
  ) {
    return "/yr";
  }
  if (low === "once" || low === "one-time") return " once";
  if (low === "each") return " each";
  if (low === "user") return "/user";
  return low ? `/${low}` : "";
}

function compactStartValue(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const s = cleanMetricDashes(raw);
  if (!s) return null;
  const low = s.toLowerCase();

  // Unpublished / unstated start fees must stay unknown, never "Free"
  if (
    /^(?:none listed|no (?:public |separate )?fee (?:stated|listed|published)|not (?:published|public|disclosed|listed|stated))$/i.test(
      low,
    ) ||
    /\b(?:do(?:es)? not (?:state|specify|list|publish) (?:a |an )?(?:separate |general |standard )?(?:signup|annual|listing|submission|developer|registration|plan|seller|publishing|plugin)|no (?:plan |seller |listing |submission |developer |separate )?fee (?:is )?(?:stated|listed|published))\b/i.test(
      low,
    )
  ) {
    return "Not listed";
  }

  // Explicit free plan/tier mentioned anywhere in the fact (never matches "adding members is free",
  // "free trial", "two months free", "Free plan: £19.95 per title setup", or closed free signups).
  if (
    /\b(?:free plan|free tier|free (?:basic |individual )?account|core plan is free)\b/i.test(
      low,
    ) &&
    !/\bfree (?:plan )?does not (?:list|include|allow)\b/i.test(low) &&
    !/\bfree\s+plan\s*:\s*(?:CA\$|AU\$|R\$|A\$|[$€£₹¥])\s*\d/i.test(low) &&
    !/\bfree\s+(?:plan|tier|account|registration)[^.;]*\b(?:closed|paused|unavailable|ended)\b/i.test(
      low,
    )
  ) {
    return "Free";
  }

  // Scan sentence-by-sentence so secondary clauses (like "adding members is free" or an optional
  // upgrade price) never override the primary signup/registration cost in sentence 1.
  const sentences = s.split(/(?:\.(?=\s|$)|;)+/).map((part) => part.trim());
  for (const sentence of sentences) {
    if (!sentence) continue;
    const sentLow = sentence.toLowerCase();

    // Skip sentences stating that a free plan/tier is closed to new signups
    if (
      /\bfree\s+(?:plan|tier|account|registration)[^.;]*\b(?:closed|paused|unavailable|ended)\b/i.test(
        sentLow,
      )
    ) {
      continue;
    }

    // Explicit free starting tier or no upfront/monthly cost in this sentence (never match $0.20 as $0
    // and never match "Free plan: £19.95 per title setup" as Free!)
    const hasPaidFreePlanSetup = /\bfree\s+plan\s*:\s*(?:CA\$|AU\$|R\$|A\$|[$€£₹¥])\s*\d/i.test(
      sentLow,
    );
    if (
      !hasPaidFreePlanSetup &&
      (/^(?:free|none|\$0(?:\.00)?(?![.\d])|0(?![.\d])|no (?:subscription|membership|(?:seller |plan |upfront |monthly |annual |listing |upload |setup |developer |publishing |entry |account |joining |registration |fixed |required )+(?:or (?:monthly|annual|setup|upfront|plan|account|hidden) )?fees?))/i.test(
        sentLow,
      ) ||
        /\b(?:no subscription|no membership or hidden fees|free signup|(?:is|are) free\b|free to (?:join|start|publish|list|register|sign up|create|open|use|sell)|no (?:plan|seller plan|upfront|monthly|listing|upload|setup|developer|publishing|entry|fixed|required|mandatory) (?:or (?:monthly|annual|setup|upfront|hidden) )?(?:cost|fee|plan)s?\b|standard pricing has no setup or monthly fee|no fee required|no cost to sell)\b/i.test(
          sentLow,
        ))
    ) {
      if (/\$0(?:\.00)?\s*(?:a|per|\/)\s*mo/i.test(sentence)) return "$0/mo";
      return "Free";
    }

    // Skip payout/withdrawal/invoice minimums and seller pricing caps so they are never mistaken for signup fees
    if (
      /\b(?:payout|withdraw(?:al)?|invoice)s?\b[^.;]*\bminimums?\b|\bminimums?\s+(?:is|are)\s+(?:CA\$|AU\$|R\$|A\$|[$€£₹¥])|\bbelow the minimum\b|\bcharging over\b/i.test(
        sentLow,
      )
    ) {
      continue;
    }

    // Per-seat / per-subscriber recurring charges (e.g. Supercast "$0.59 per subscriber per month")
    const perSub =
      /(CA\$|AU\$|R\$|A\$|[$€£₹¥])\s?(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:per|\/)\s*(subscriber|member|seat|user)\s*(?:per|a|\/)\s*(month|mo\b|year|yr\b)/i.exec(
        sentence,
      );
    if (perSub) {
      const entity =
        perSub[3].toLowerCase() === "subscriber"
          ? "sub"
          : perSub[3].toLowerCase() === "member"
            ? "member"
            : perSub[3].toLowerCase();
      const period = perSub[4].toLowerCase().startsWith("y") ? "yr" : "mo";
      return `${perSub[1]}${perSub[2]}/${entity}/${period}`;
    }

    const currPre =
      /(CA\$|AU\$|R\$|A\$|[$€£₹¥])\s?(\d+(?:,\d{3})*(?:\.\d{1,2})?)(?:\s*(?:to|-|or)\s*(?:CA\$|AU\$|R\$|A\$|[$€£₹¥])?\s?\d+(?:,\d{3})*(?:\.\d{1,2})?)?\s*(?:a\s+|per\s+|\/\s*)?(month|mo\b|monthly|year|yr\b|yearly|annual|annually|once|one-time|each|game|app|item|listing|title|submission|song|album|book|product|attempt|user)?/i.exec(
        sentence,
      );
    if (currPre) {
      const sym = currPre[1];
      const num = currPre[2];
      let unit = unitFromWord(currPre[3] ?? "");

      if (!unit) {
        const positivePeriodText = sentLow.replace(
          /\bno\s+(?:monthly|annual(?:ly)?|yearly|subscription)\b/g,
          "",
        );
        if (/\b(?:one-time|once|activation fee)\b/i.test(positivePeriodText)) {
          unit = " once";
        } else if (
          /\b(?:annual(?:ly)?|yearly|first year|per year|\/year|\/yr)\b/i.test(positivePeriodText)
        ) {
          unit = "/yr";
        } else if (/\b(?:monthly|per month|a month|\/month|\/mo)\b/i.test(positivePeriodText)) {
          unit = "/mo";
        }
      }

      if (num === "0") return unit === "/mo" ? "$0/mo" : "Free";
      return `${sym}${num}${unit}`;
    }

    const centsPre = /(\d+(?:\.\d+)?)\s*¢\s*(each|per\s+[a-z]+)?/i.exec(sentence);
    if (centsPre) {
      return centsPre[2] ? `${centsPre[1]}¢ ${centsPre[2].toLowerCase()}` : `${centsPre[1]}¢`;
    }

    const postCurr =
      /(\d+(?:,\d{3})*(?:\.\d{1,2})?)\s*(EUR|USD|GBP|INR|CHF)\s*(?:a\s+|per\s+|\/\s*)?(month|mo\b|year|yr\b|once|one-time)?/i.exec(
        sentence,
      );
    if (postCurr) {
      const code = postCurr[2].toUpperCase();
      const sym =
        code === "EUR"
          ? "€"
          : code === "GBP"
            ? "£"
            : code === "INR"
              ? "₹"
              : code === "USD"
                ? "$"
                : `${code} `;
      const unit = unitFromWord(postCurr[3] ?? "");
      return `${sym}${postCurr[1]}${unit}`;
    }
  }

  const approvalText = low
    .replace(
      /\b(?:without|no)\s+(?:editorial\s+|manual\s+|item\s+)?(?:review|approval|application|waitlist)\b/g,
      "",
    )
    .replace(
      /\b(?:fees?|costs?|charges?|taxes?|rules?|terms?|limits?)\s+(?:may\s+|can\s+)?apply\b/g,
      "",
    );
  if (
    /invite|invitation|waitlist|application|approval|apply|curated|review|eligible|membership|subscribers|followers|views|reviews/i.test(
      approvalText,
    )
  ) {
    return "Approval";
  }
  if (
    /not (?:published|public|disclosed|listed|stated)|private|quote|custom|contact|varies|depends/i.test(
      low,
    )
  ) {
    return "Not public";
  }
  return null;
}

function compactExtraValue(
  raw: string | undefined | null,
  options: {
    fromDedicatedLine?: boolean;
    fieldIsProcessing?: boolean;
    factState?: string;
    lineLabel?: string;
    skipBuyerPaid?: boolean;
  } = {},
): string | null {
  if (!raw) return null;
  const s = cleanMetricDashes(raw);
  if (!s) return null;
  const labelLow = (options.lineLabel ?? "").toLowerCase();

  // When a sentence explicitly states buyers/backers pay the fee (not reduced from seller payout), skip it
  const clausesAll = options.fromDedicatedLine
    ? [s]
    : s.split(/(?:\.(?=\s|$)|;)+/).map((part) => part.trim());
  const sellerClauses = clausesAll.filter((clause) => {
    if (!clause) return false;
    const cLow = clause.toLowerCase();
    if (
      /\b(?:buyers?|backers?)\s+pay\b|does not reduce creator proceeds|\bfan payment terms\b/i.test(
        cLow,
      )
    ) {
      return false;
    }
    if (options.skipBuyerPaid && /\baccount funding fee\b/i.test(cLow)) return false;
    return true;
  });
  const effectiveText = sellerClauses.join(". ").trim();
  if (!effectiveText) return null;
  const effLow = effectiveText.toLowerCase();

  // If the seller-side processing rate is explicitly unpublished ("rate private", "no separate ... rate is listed",
  // "does not state a separate processor rate"), do not mislabel it as Included or +taxes/+card fees
  if (
    /\b(?:doesn['’]t|does not)\s+(?:publish|state|specify|list)\s+(?:a\s+)?(?:creator\s+|seller\s+|separate\s+)?(?:payment[- ]?processing|processor|processing)\s+rate\b|\brate\s+private\b|\bno\s+(?:separate\s+)?(?:per[- ]sale\s+|creator\s+|seller\s+|card[- ]?)?(?:payment[- ]?)?(?:processing|processor)\s+rate\s+(?:is\s+)?(?:listed|published|stated|disclosed|found)\b/i.test(
      effLow,
    )
  ) {
    return "Not listed";
  }

  // Explicit % + fixed amount (e.g. "2.9% + 30¢", "2.9% + $0.30")
  const pctPlus = /(\d+(?:\.\d+)?%)\s*\+\s*(\$?0?\.\d{2}|\d+¢|€0?\.\d{2}|£0?\.\d{2})/.exec(
    effectiveText,
  );
  if (
    pctPlus &&
    !/included in|includes (?:payment )?processing|no separate|covered/i.test(effLow)
  ) {
    let fix = pctPlus[2];
    const cents = /^\$0?\.(\d{2})$/.exec(fix);
    if (cents) fix = `${Number.parseInt(cents[1], 10)}¢`;
    return `+${pctPlus[1]}+${fix}`;
  }

  if (
    /^(?:included|none|no extra|no additional|no separate(?!\s+(?:per[- ]sale\s+|creator\s+|seller\s+|card[- ]?)?(?:payment[- ]?)?(?:processing|processor)\s+rate)|free|0%|covered|built-in|handled|merchant of record)/i.test(
      effLow,
    ) ||
    /(?:handles (?:sales )?tax|handles it|included in|includes (?:payment )?processing|covers (?:[^.;]*\b)?payment processing|processing included|charges no (?:extra |additional |separate )?fee|no fee for|no extra|no additional|no separate (?:processing|payment|fee)(?!\s+rate\s+(?:is\s+)?(?:listed|published|stated|disclosed|found))|no per-copy|no (?:file )?delivery fee|absorbs|fulfils? (?:the )?orders|made to order|manufacturing included|handles materials, production|provides product pages, worldwide shipping|makes \+ ships|covers inference)/i.test(
      effLow,
    )
  ) {
    return "Included";
  }
  if (
    /your own (?:payment|provider|checkout|merchant|gateway|stripe|site)|\byour gateway\b|own merchant|own checkout|third-party (?:provider|merchant handles product checkout)|supply your own.*billing|your provider|depend on the provider/i.test(
      effLow,
    )
  ) {
    return "Own gateway";
  }
  if (/billed at cost/i.test(effLow)) return "+at cost";
  if (/print|printing/i.test(effLow) && /delivery/i.test(effLow)) return "+print/deliv";
  if (/print|printing/i.test(effLow)) return "+printing";
  if (
    /\b(?:file |video |book )?delivery\s+(?:fee|cost|charge|is\s*\$)|\$[\d.]+\s*(?:\/\s*mb|per\s*mb)/i.test(
      effLow,
    )
  ) {
    return "+delivery";
  }

  // Extract a percentage only from a dedicated extra line, a dedicated Payment processing field,
  // or a sentence specifically about processing/gateway/FX/card charges.
  for (const clause of sellerClauses) {
    const cLow = clause.toLowerCase();
    if (
      !options.fromDedicatedLine &&
      /\b(royalt|service share|artist share|revenue split|you keep|withhold(?:ing)?)\b/.test(cLow)
    ) {
      continue;
    }
    const isFeeClause =
      options.fromDedicatedLine ||
      options.fieldIsProcessing ||
      /\b(processing|gateway|card|stripe|paypal|upi|international|cross-border|non-us|currency|fx|surcharge|transfer|payout|withdrawal|gst|vat|tax|adds|partner offer)\b/.test(
        cLow,
      );
    if (!isFeeClause) continue;

    const pctOnly = /(\+?\s*\d+(?:\.\d+)?(?:\s*-\s*\d+(?:\.\d+)?)?%)/.exec(clause);
    if (pctOnly) {
      const rawPct = pctOnly[1].replace(/\s+/g, "");
      const firstNum = Number.parseFloat(rawPct.replace(/^\+/, ""));
      if (rawPct.startsWith("+") || (Number.isFinite(firstNum) && firstNum <= 25)) {
        const val = rawPct.replace(/^\+/, "");
        const isIntl =
          /international|cross-border|non-us|currency|fx/i.test(cLow) ||
          /international|cross-border|non-us/i.test(labelLow);
        return isIntl ? `+${val} intl` : `+${val}`;
      }
    }
  }

  // Preserve explicit uncertainty ("not stated/published/listed" or `not_public` fact) before generic keyword fallbacks
  if (
    options.factState === "not_public" ||
    /\b(?:do(?:es)? not (?:state|specify|list|publish)|not (?:published|public|disclosed|listed|stated)|no (?:separate )?(?:processing|processor|payout|payment) (?:rate|fee) (?:is )?(?:stated|listed|published))\b/i.test(
      effLow,
    )
  ) {
    return "Not listed";
  }

  if (
    options.fromDedicatedLine &&
    /^(?:still apply|apply|extra|separate|varies)$/i.test(effLow) &&
    /card|stripe|paypal|processing|banking/i.test(labelLow)
  ) {
    return "+card fees";
  }

  if (
    /\b(?:payout|withdraw|transfer|bank|wires?|ach|sepa)\b/i.test(effLow) &&
    !/\b(?:card|credit|checkout|gateway)\b/i.test(effLow)
  ) {
    return "+payout fee";
  }
  if (/stripe|paypal|card|processor|payment processing|gateway|banking/i.test(effLow)) {
    return "+card fees";
  }
  if (/payout|withdraw|transfer|bank|wires?|ach|sepa/i.test(effLow)) return "+payout fee";
  if (/\b(?:tax|taxes|vat|gst|withhold(?:ing)?)\b/i.test(effLow)) return "+taxes";
  if (/refund|chargeback/i.test(effLow)) return "+refunds";
  return null;
}

/**
 * Extract a short, consistent `Start` cost value for every platform entry.
 * Respects `not_public` cost facts (never turning unpublished costs into "Free") and
 * preserves per-subscriber units and sentence-scoped billing periods.
 */
export function extractCompactStart(
  entry: Pick<FeeEntry, "card" | "facts">,
  fields: FeeSection["fields"],
): string {
  const factMap = new Map(entry.facts.map((fact) => [fact.key, fact]));
  const fieldStart = fields.find(
    (field) =>
      /cost|plan|upfront/i.test(field.label) &&
      !/running|per-copy|per-sale|extra|production|limits/i.test(field.label),
  );
  const startFact = fieldStart ? factMap.get(fieldStart.key) : undefined;
  const lineStart = entry.card.lines.find((line) =>
    /^(?:start|free plan|starter|basic|plan|plans|setup|listing|program|subscription|grow plan|mover|tip pages|connects|activation|per release|per subscriber)$/i.test(
      line.label,
    ),
  );

  const factParsed = compactStartValue(startFact?.value);
  if (startFact?.state === "not_public" && (!factParsed || factParsed === "Free")) {
    return "Not listed";
  }

  // If the primary cost fact explicitly indicates Free / $0 or a per-subscriber rate, trust it first
  if (
    factParsed === "Free" ||
    factParsed === "$0/mo" ||
    (factParsed && /\/(?:sub|member|seat|user)\//.test(factParsed))
  ) {
    return factParsed;
  }

  const lineParsed = compactStartValue(lineStart?.value);
  if (lineParsed && lineParsed !== "Not public" && lineParsed !== "Not listed") {
    if (lineStart && /^per subscriber$/i.test(lineStart.label) && !/\/sub/i.test(lineParsed)) {
      return `${lineParsed.replace(/\/mo$/, "")}/sub/mo`;
    }
    return lineParsed;
  }
  if (factParsed) return factParsed;
  if (lineParsed) return lineParsed;

  return "Not listed";
}

/**
 * Extract a short, consistent `Extra` fee value for every platform entry.
 * Prioritizes actual payment processing / gateway charges over sales-tax-only lines
 * (so Stripe Managed Payments surfaces +2.9%+30¢ instead of hiding it behind "Sales tax: Stripe handles it"),
 * and skips buyer/backer-paid funding fees.
 */
export function extractCompactExtra(
  entry: Pick<FeeEntry, "card" | "facts">,
  fields: FeeSection["fields"],
): string {
  const factMap = new Map(entry.facts.map((fact) => [fact.key, fact]));
  const skipBuyerPaid = /\b(?:buyers?|backers?)\s+pay\b/i.test(entry.card.note ?? "");

  // Pass 1: Dedicated non-tax processing/extra lines (e.g. "Card fees", "Stripe fees", "International")
  const processingLine = entry.card.lines.find((line) =>
    /^(?:card fees|web card fee|stripe fees|processing|banking costs|extra fees|extras|extra|per resource|print|cross-border|non-us payouts|non-us cards|international|international cards|partner offers|payments|paypal|upi|production|refunds)$/i.test(
      line.label,
    ),
  );
  if (processingLine) {
    const linkedFact = processingLine.fact_key ? factMap.get(processingLine.fact_key) : undefined;
    const passFactState = /^payments$/i.test(processingLine.label) ? linkedFact?.state : undefined;
    const fromLine = compactExtraValue(processingLine.value, {
      fromDedicatedLine: true,
      factState: passFactState,
      lineLabel: processingLine.label,
      skipBuyerPaid,
    });
    if (fromLine) return fromLine;
    if (linkedFact) {
      const fromLinked = compactExtraValue(linkedFact.value, {
        factState: linkedFact.state,
        skipBuyerPaid,
      });
      if (fromLinked) return fromLinked;
    }
  }

  // Pass 2: Structured Payment processing / Extra deductions fact (prefer processing over sales-tax-only fields)
  const processingField =
    fields.find((field) =>
      /payment processing|international payment|extra deductions|extra charges|per-sale charges|per-copy deductions|payment and withdrawal|running costs|production and shipping/i.test(
        field.label,
      ),
    ) ??
    fields.find((field) => EXTRA_OR_PROCESSING_FIELD_RE.test(field.label)) ??
    fields.find((field) => /^billing$/i.test(field.label));

  if (processingField) {
    const procFact = factMap.get(processingField.key);
    const fromFact = compactExtraValue(procFact?.value, {
      fieldIsProcessing: /payment processing|international payment|extra charges/i.test(
        processingField.label,
      ),
      factState: procFact?.state,
      skipBuyerPaid,
    });
    if (fromFact) return fromFact;
  }

  // Pass 3: Dedicated tax/VAT line fallback (e.g. Paddle "Sales tax: Paddle handles it")
  const taxLine = entry.card.lines.find((line) => /^(?:sales tax|vat|tax)$/i.test(line.label));
  if (taxLine) {
    const fromTax = compactExtraValue(taxLine.value, {
      fromDedicatedLine: true,
      lineLabel: taxLine.label,
      skipBuyerPaid,
    });
    if (fromTax) return fromTax;
  }

  return "None listed";
}

export function feeSearchHaystack(card: FeeCardView): string {
  return `${card.name} ${card.summary} ${card.sectionName} ${card.groupName} ${card.categorySlugs.join(" ")} ${card.start} ${card.extra}`.toLowerCase();
}

export function filterAndSortFeeCards(
  cards: readonly FeeCardView[],
  state: FeeFilterState,
): FeeCardView[] {
  const needle = state.q.trim().toLowerCase();
  const filtered = needle
    ? cards.filter((card) => feeSearchHaystack(card).includes(needle))
    : [...cards];

  if (state.sort === "default") return filtered;

  return [...filtered].sort((a, b) => {
    if (state.sort === "name") return a.name.localeCompare(b.name);
    const aPct = a.take.percent;
    const bPct = b.take.percent;
    if (aPct === null && bPct === null) return a.name.localeCompare(b.name);
    if (aPct === null) return 1;
    if (bPct === null) return -1;
    if (aPct !== bPct) return state.sort === "low" ? aPct - bPct : bPct - aPct;
    return a.name.localeCompare(b.name);
  });
}

export function parseFeeFilterParams(params: URLSearchParams): FeeFilterState {
  const q = params.get("q") ?? "";
  const rawSort = (params.get("sort") ?? "default") as FeeSort;
  const sort = VALID_SORTS.has(rawSort) ? rawSort : "default";
  return { q, sort };
}

export function serializeFeeFilterParams(state: FeeFilterState): string {
  const params = new URLSearchParams();
  if (state.q.trim()) params.set("q", state.q.trim());
  if (state.sort !== "default") params.set("sort", state.sort);
  const query = params.toString();
  return query ? `?${query}` : "";
}
