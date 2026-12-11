"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { SplitBar } from "@/components/ui/meter";
import { NumberField } from "@/components/ui/number-field";
import { PrimaryResult, type Stat, Stats } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { calculateKdpMinimumListPrice } from "@/lib/kdp/minimum-list-price";
import {
  calculateKdpRoyaltyEstimate,
  type KdpRoyaltyCalculatorInput,
  type KdpRoyaltyCalculatorValues,
} from "@/lib/kdp/royalty-calculator";
import { getKdpTrimOptions, type KdpBinding } from "@/lib/kdp/specs";

type Format = "paperback" | "hardcover" | "ebook";
type Mode = "price" | "target";

type Draft = {
  format: Format;
  mode: Mode;
  channel: "amazon" | "expanded";
  plan: "70" | "35";
  trimId: string;
  profile: string;
  pages: string;
  fileSize: string;
  price: string;
  target: string;
  goal: string;
  adCost: string;
  oneTime: string;
};

type Errors = Partial<
  Record<
    | "price"
    | "target"
    | "pages"
    | "profile"
    | "trimId"
    | "fileSize"
    | "goal"
    | "adCost"
    | "oneTime"
    | "form",
    string
  >
>;

type LadderRow = {
  priceCents: number;
  royaltyCents: number;
  rate: number;
  altCents: number | null;
  shareBasisPoints: number;
  current: boolean;
};

type Shown = {
  draft: Draft;
  values: KdpRoyaltyCalculatorValues;
  targetCents: number | null;
  adCents: number | null;
  oneTimeCents: number | null;
  ladder: LadderRow[];
};

const FORMATS = [
  { value: "paperback", label: "Paperback" },
  { value: "hardcover", label: "Hardcover" },
  { value: "ebook", label: "eBook" },
];

const MODES = [
  { value: "price", label: "From list price" },
  { value: "target", label: "Target royalty" },
];

const PROFILES: Record<KdpBinding, { value: string; label: string }[]> = {
  paperback: [
    { value: "black-white:white", label: "Black & white · white paper" },
    { value: "black-white:cream", label: "Black & white · cream paper" },
    { value: "black-white:groundwood", label: "Black & white · groundwood" },
    { value: "standard-color:white", label: "Standard color · white paper" },
    { value: "premium-color:white", label: "Premium color · white paper" },
  ],
  hardcover: [
    { value: "black-white:white", label: "Black & white · white paper" },
    { value: "black-white:cream", label: "Black & white · cream paper" },
    { value: "premium-color:white", label: "Premium color · white paper" },
  ],
};

const CHANNELS = [
  { value: "amazon", label: "Amazon.com (60% / 50%)" },
  { value: "expanded", label: "Expanded Distribution (40%)" },
];

const PLANS = [
  { value: "70", label: "70% royalty plan" },
  { value: "35", label: "35% royalty plan" },
];

const EMPTY: Draft = {
  format: "paperback",
  mode: "price",
  channel: "amazon",
  plan: "70",
  trimId: "6x9",
  profile: "black-white:white",
  pages: "",
  fileSize: "",
  price: "",
  target: "",
  goal: "",
  adCost: "",
  oneTime: "",
};

const PRESET: Draft = { ...EMPTY, pages: "240", price: "14.99" };

const usd = (cents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);

const pct = (basisPoints: number) => `${(basisPoints / 100).toFixed(1)}%`;

const dollars = (cents: number) => (cents / 100).toFixed(2);

/** Money from 0 to `max` cents, with up to two decimals. Blank is null. */
function parseCents(raw: string, max: number): number | null | "invalid" {
  const value = raw.trim();
  if (!value) return null;
  const match = /^\$?(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) return "invalid";
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents <= max ? cents : "invalid";
}

function engineInput(draft: Draft, priceText: string, goalText: string): KdpRoyaltyCalculatorInput {
  const [interior, paper] = draft.profile.split(":");
  return {
    format: draft.format,
    listPriceText: priceText,
    pageCountText: draft.pages,
    interior: interior ?? "",
    trimId: draft.trimId,
    paper: paper ?? "",
    channel: draft.format === "paperback" ? draft.channel : "amazon",
    fileSizeText: draft.fileSize,
    plan: draft.plan,
    monthlyGoalText: goalText,
  };
}

function ladderFor(draft: Draft, values: KdpRoyaltyCalculatorValues): LadderRow[] {
  const steps =
    values.format === "ebook"
      ? [99, 299, 399, 499, 699, 999, 1299, 1499]
      : [999, 1299, 1499, 1699, 1999, 2499];
  const prices = [...new Set([values.minimumPriceCents, ...steps, values.priceCents])]
    .filter((cents) => cents >= values.minimumPriceCents && cents <= values.maximumPriceCents)
    .sort((a, b) => a - b);
  const rows: LadderRow[] = [];
  for (const priceCents of prices) {
    const result = calculateKdpRoyaltyEstimate({
      ...engineInput(draft, dollars(priceCents), ""),
      channel: values.channel ?? "amazon",
    });
    if (result.status !== "calculated") continue;
    const row = result.values;
    let altCents: number | null = null;
    if (values.format === "paperback") {
      const other = calculateKdpRoyaltyEstimate({
        ...engineInput(draft, dollars(priceCents), ""),
        channel: values.channel === "expanded" ? "amazon" : "expanded",
      });
      if (other.status === "calculated" && !other.values.limit)
        altCents = other.values.royaltyCents;
    } else if (values.format === "ebook") {
      const other = calculateKdpRoyaltyEstimate({
        ...engineInput(draft, dollars(priceCents), ""),
        plan: draft.plan === "70" ? "35" : "70",
      });
      if (other.status === "calculated" && !other.values.limit)
        altCents = other.values.royaltyCents;
    }
    rows.push({
      priceCents,
      royaltyCents: row.royaltyCents,
      rate: row.rate,
      altCents,
      shareBasisPoints: row.shareBasisPoints,
      current: priceCents === values.priceCents,
    });
  }
  return rows;
}

function compute(draft: Draft): { shown: Shown } | { errors: Errors } {
  const errors: Errors = {};
  const adCents = parseCents(draft.adCost, 100_000);
  if (adCents === "invalid") errors.adCost = "Enter $0 to $1,000 per sale.";
  const oneTimeCents = parseCents(draft.oneTime, 100_000_000);
  if (oneTimeCents === "invalid") errors.oneTime = "Enter $0 to $1,000,000.";

  let priceText = draft.price;
  let targetCents: number | null = null;
  if (draft.mode === "target") {
    if (!draft.target.trim()) {
      errors.target = "Enter the royalty you want per sale.";
      return { errors };
    }
    const [interior, paper] = draft.profile.split(":");
    const solved = calculateKdpMinimumListPrice({
      format: draft.format,
      trimId: draft.trimId,
      interior: interior ?? "",
      paper: paper ?? "",
      pageCountText: draft.pages,
      ebookRoyaltyOption: Number(draft.plan),
      ebookFileSizeText: draft.fileSize.trim() || "2",
      desiredRoyaltyText: draft.target,
    });
    if (solved.status === "invalid") {
      const f = solved.fieldErrors;
      return {
        errors: {
          ...errors,
          target: f.desiredRoyalty,
          pages: f.pageCount,
          profile: f.interiorPaper,
          trimId: f.trimId,
          fileSize: f.ebookFileSizeMB,
          form: f.format ?? f.ebookRoyaltyOption,
        },
      };
    }
    if (solved.status === "failure") return { errors: { ...errors, form: solved.message } };
    if (solved.status === "unreachable") {
      return {
        errors: {
          ...errors,
          target: `Too high. The most this setup can earn is ${usd(Math.max(0, solved.values.highestRoyaltyCents))} at ${usd(solved.values.maximumPriceCents)}.`,
        },
      };
    }
    targetCents = solved.values.goalCents;
    priceText = dollars(solved.values.priceCents);
  }

  const result = calculateKdpRoyaltyEstimate({
    ...engineInput(draft, priceText, draft.goal),
    channel: draft.format === "paperback" && draft.mode === "price" ? draft.channel : "amazon",
  });
  if (result.status === "invalid") {
    const f = result.fieldErrors;
    return {
      errors: {
        ...errors,
        price: f.listPrice,
        pages: f.pageCount,
        profile: f.interior ?? f.paper,
        trimId: f.trimId,
        fileSize: f.fileSize,
        goal: f.monthlyGoal,
        form: f.format ?? f.channel ?? f.plan,
      },
    };
  }
  if (result.fieldErrors.monthlyGoal) errors.goal = result.fieldErrors.monthlyGoal;
  if (Object.values(errors).some(Boolean)) return { errors };

  return {
    shown: {
      draft,
      values: result.values,
      targetCents,
      adCents: adCents === "invalid" ? null : adCents,
      oneTimeCents: oneTimeCents === "invalid" ? null : oneTimeCents,
      ladder: ladderFor(draft, result.values),
    },
  };
}

export function KdpRoyaltyCalculatorClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const print = draft.format !== "ebook";
  const binding: KdpBinding = draft.format === "hardcover" ? "hardcover" : "paperback";
  const trims = getKdpTrimOptions(binding).map((trim) => ({ value: trim.id, label: trim.label }));

  const dirty = [
    draft.pages,
    draft.fileSize,
    draft.price,
    draft.target,
    draft.goal,
    draft.adCost,
    draft.oneTime,
  ].some((value) => value.trim() !== "");

  function update(patch: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...patch }));
    if (shown) setStale(true);
  }

  function pickFormat(value: string | string[]) {
    if (value !== "paperback" && value !== "hardcover" && value !== "ebook") return;
    const patch: Partial<Draft> = { format: value };
    if (value !== "ebook") {
      const nextTrims = getKdpTrimOptions(value);
      if (!nextTrims.some((trim) => trim.id === draft.trimId)) patch.trimId = "6x9";
      if (!PROFILES[value].some((item) => item.value === draft.profile))
        patch.profile = "black-white:white";
    }
    update(patch);
  }

  function run(next: Draft) {
    const outcome = compute(next);
    if ("errors" in outcome) {
      setErrors(outcome.errors);
      return;
    }
    setErrors({});
    setShown(outcome.shown);
    setStale(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    run(draft);
  }

  function tryPreset() {
    setDraft(PRESET);
    run(PRESET);
  }

  function reset() {
    setDraft(EMPTY);
    setErrors({});
    setShown(null);
    setStale(false);
  }

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-4 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <ChoiceGroup
          choices={FORMATS}
          label="Format"
          look="segmented"
          onChange={pickFormat}
          value={draft.format}
        />

        <ChoiceGroup
          choices={MODES}
          label="Solve for"
          look="segmented"
          onChange={(value) => {
            if (value === "price" || value === "target") update({ mode: value });
          }}
          value={draft.mode}
        />

        {print ? (
          <>
            {draft.format === "paperback" ? (
              <Select
                className="w-full"
                disabled={draft.mode === "target"}
                hint={
                  draft.mode === "target"
                    ? "Target royalty solves for Amazon.com sales."
                    : undefined
                }
                label="Marketplace"
                onChange={(value) => {
                  if (value === "amazon" || value === "expanded") update({ channel: value });
                }}
                options={CHANNELS}
                value={draft.mode === "target" ? "amazon" : draft.channel}
              />
            ) : null}
            <Select
              className="w-full"
              error={errors.trimId}
              label="Trim size"
              onChange={(value) => {
                if (value) update({ trimId: value });
              }}
              options={trims}
              value={draft.trimId}
            />
            <Select
              className="w-full"
              error={errors.profile}
              label="Interior ink & paper"
              onChange={(value) => {
                if (value) update({ profile: value });
              }}
              options={PROFILES[binding]}
              value={draft.profile}
            />
            <NumberField
              error={errors.pages}
              inputMode="numeric"
              label="Page count"
              onChange={(event) => update({ pages: event.target.value })}
              placeholder="240"
              unit="pages"
              value={draft.pages}
            />
          </>
        ) : (
          <>
            <Select
              className="w-full"
              label="Royalty plan"
              onChange={(value) => {
                if (value === "70" || value === "35") update({ plan: value });
              }}
              options={PLANS}
              value={draft.plan}
            />
            <NumberField
              error={errors.fileSize}
              hint="Blank uses 2 MB."
              label={
                <span>
                  File size <span className="font-normal text-faint">optional</span>
                </span>
              }
              onChange={(event) => update({ fileSize: event.target.value })}
              placeholder="2"
              unit="MB"
              value={draft.fileSize}
            />
          </>
        )}

        {draft.mode === "price" ? (
          <NumberField
            error={errors.price}
            label="List price"
            onChange={(event) => update({ price: event.target.value })}
            placeholder={print ? "14.99" : "4.99"}
            unit="USD"
            value={draft.price}
          />
        ) : (
          <NumberField
            error={errors.target}
            label="Target royalty"
            onChange={(event) => update({ target: event.target.value })}
            placeholder="5.00"
            unit="USD / sale"
            value={draft.target}
          />
        )}

        <Disclosure title="Goal & costs">
          <div className="flex flex-col gap-3">
            <NumberField
              error={errors.goal}
              label={
                <span>
                  Monthly goal <span className="font-normal text-faint">optional</span>
                </span>
              }
              onChange={(event) => update({ goal: event.target.value })}
              placeholder="1000"
              unit="USD"
              value={draft.goal}
            />
            <NumberField
              error={errors.adCost}
              label={
                <span>
                  Ad cost per sale <span className="font-normal text-faint">optional</span>
                </span>
              }
              onChange={(event) => update({ adCost: event.target.value })}
              placeholder="1.50"
              unit="USD"
              value={draft.adCost}
            />
            <NumberField
              error={errors.oneTime}
              label={
                <span>
                  Production cost <span className="font-normal text-faint">one-time</span>
                </span>
              }
              onChange={(event) => update({ oneTime: event.target.value })}
              placeholder="800"
              unit="USD"
              value={draft.oneTime}
            />
          </div>
        </Disclosure>

        {errors.form ? <p className="text-xs text-danger">{errors.form}</p> : null}

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate royalty
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="KDP royalty result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate royalty to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try a 240-page 6×9 paperback at $14.99
                </Button>
              }
              description="Royalty per sale, printing cost, Amazon's share, the minimum list price KDP allows and profit after ads, for paperback, hardcover or eBook."
              title="Pick a format and enter your price"
            />
          </div>
        ) : (
          <Result shown={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

function rateName(values: KdpRoyaltyCalculatorValues) {
  if (values.format === "ebook") return `${values.rate}% eBook royalty`;
  if (values.channel === "expanded") return "Expanded Distribution 40%";
  return `Amazon.com ${values.rate}%`;
}

function Result({ shown, stale }: { shown: Shown; stale: boolean }) {
  const { values, targetCents, adCents, oneTimeCents, ladder, draft } = shown;
  const price = values.priceCents;
  const royalty = values.royaltyCents;
  const goalCents = values.goal?.goalCents ?? 100_000;
  const salesFor = (perSale: number) => (perSale > 0 ? Math.ceil(goalCents / perSale) : null);
  const copies = salesFor(royalty);
  const goalLabel =
    goalCents === 100_000 ? "$1K / mo" : `${usd(goalCents).replace(/\.00$/, "")} / mo`;
  const netCents = adCents !== null ? royalty - adCents : null;
  const recoupBase = netCents ?? royalty;
  const recoup =
    oneTimeCents !== null && oneTimeCents > 0 && recoupBase > 0
      ? Math.ceil(oneTimeCents / recoupBase)
      : null;

  const costLabel = values.costKind === "delivery" ? "Delivery cost" : "Printing cost";
  const costCents = values.printing?.costCents ?? values.delivery?.costCents ?? 0;
  const amazonCents = Math.max(0, values.split.amazonCents);
  const minimumNote =
    values.minimumKind === "break-even" ? "Expanded break-even" : "Lowest KDP allows";

  const stats: Stat[] = [
    values.format === "ebook" && values.costKind === null
      ? { label: "Delivery cost", value: usd(0), note: "None on the 35% plan" }
      : {
          label: costLabel,
          value: usd(costCents),
          note:
            values.printing !== null
              ? `${values.printing.printedPages} printed pages`
              : `${values.delivery?.fileSizeMB ?? 2} MB file`,
        },
    {
      label: "Amazon share",
      value: usd(amazonCents),
      note: `${pct(Math.round((amazonCents * 10_000) / price))} of list`,
    },
    {
      label: "Minimum list price",
      value: usd(values.minimumPriceCents),
      note: minimumNote,
    },
    netCents !== null
      ? {
          label: "Net profit / sale",
          value: <span className={netCents < 0 ? "text-danger" : undefined}>{usd(netCents)}</span>,
          note: `After ${usd(adCents ?? 0)} ads`,
        }
      : { label: "Royalty rate", value: `${values.rate}%`, note: pct(values.shareBasisPoints) },
    {
      label: `Sales for ${goalLabel}`,
      value: copies !== null ? copies.toLocaleString("en-US") : "—",
      note: copies !== null ? `${(copies / 30).toFixed(1)} / day` : "No royalty to count",
    },
  ];
  if (recoup !== null) {
    stats.push({
      label: "Copies to recoup",
      value: recoup.toLocaleString("en-US"),
      note: `${usd(oneTimeCents ?? 0)} production`,
    });
  }

  const segments = [
    { label: "Your royalty", value: royalty, tone: "accent" as const },
    { label: costLabel, value: values.costKind ? Math.min(costCents, price) : 0 },
    { label: "Amazon", value: amazonCents, tone: "neutral" as const },
  ].filter((segment) => segment.value > 0);

  const altLabel =
    values.format === "paperback"
      ? values.channel === "expanded"
        ? "Amazon.com"
        : "Expanded 40%"
      : values.format === "ebook"
        ? draft.plan === "70"
          ? "35% plan"
          : "70% plan"
        : null;

  const summary = [
    `${values.format === "ebook" ? "eBook" : values.format === "hardcover" ? "Hardcover" : "Paperback"} at ${usd(price)}: ${usd(royalty)} royalty per sale (${rateName(values)})`,
    `${costLabel}: ${usd(costCents)} · Amazon share: ${usd(amazonCents)}`,
    `Minimum list price: ${usd(values.minimumPriceCents)}`,
    netCents !== null ? `Net after ads: ${usd(netCents)} per sale` : null,
    copies !== null ? `Sales for ${goalLabel}: ${copies.toLocaleString("en-US")}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      {values.limit ? (
        <StatusMessage tone="warning">
          {values.limit.kind === "above-maximum"
            ? `KDP caps this format at ${usd(values.maximumPriceCents)}, so we used that price.`
            : `${usd(values.enteredPriceCents)} is below the ${values.limit.kind === "below-break-even" ? "Expanded Distribution break-even" : "KDP minimum"} for this setup. We used ${usd(values.limit.priceCents)} instead.`}
        </StatusMessage>
      ) : null}
      {values.seventyOutsideBand ? (
        <StatusMessage tone="warning">
          The 70% plan only pays on prices from $2.99 to $12.99. At {usd(price)} this book earns
          35%.
        </StatusMessage>
      ) : null}

      {targetCents !== null ? (
        <PrimaryResult
          label={`Lowest list price for a ${usd(targetCents)} royalty`}
          lead={`Earns ${usd(royalty)} per sale at ${rateName(values)}. KDP's minimum for this setup is ${usd(values.minimumPriceCents)}.`}
          tone="accent"
          value={usd(price)}
        />
      ) : (
        <PrimaryResult
          label={`Royalty per sale · ${rateName(values)}`}
          lead={`${pct(values.shareBasisPoints)} of the ${usd(price)} list price. Minimum list price for this setup: ${usd(values.minimumPriceCents)}.`}
          tone={royalty > 0 ? "accent" : "danger"}
          unit="/ sale"
          value={usd(royalty)}
        />
      )}

      <Stats items={stats} />

      {segments.length > 0 ? (
        <SplitBar format={usd} label={`Where ${usd(price)} goes`} segments={segments} />
      ) : null}

      <DataTable
        columns={[
          {
            key: "price",
            label: "List price",
            value: (row: LadderRow) => row.priceCents,
            render: (row: LadderRow) => (
              <span className={cx("tabular", row.current && "font-medium text-accent-text")}>
                {usd(row.priceCents)}
                {row.current ? <span className="text-xs text-faint"> · yours</span> : null}
              </span>
            ),
          },
          {
            key: "royalty",
            label: `Royalty`,
            type: "number",
            value: (row: LadderRow) => row.royaltyCents,
            format: usd,
          },
          {
            key: "rate",
            label: "Rate",
            type: "number",
            value: (row: LadderRow) => row.rate,
            format: (value) => `${value}%`,
            hideBelow: "sm",
          },
          ...(altLabel
            ? [
                {
                  key: "alt",
                  label: altLabel,
                  type: "number" as const,
                  value: (row: LadderRow) => row.altCents,
                  format: usd,
                  hideBelow: "md" as const,
                },
              ]
            : []),
          {
            key: "margin",
            label: "Margin",
            type: "number",
            value: (row: LadderRow) => row.shareBasisPoints,
            format: pct,
            hideBelow: "sm",
          },
          {
            key: "sales",
            label: `Sales / ${goalLabel.replace(" / mo", "")}`,
            type: "number",
            value: (row: LadderRow) => salesFor(row.royaltyCents),
          },
        ]}
        label="Price ladder"
        rowKey={(row) => String(row.priceCents)}
        rows={ladder}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 text-[0.8125rem]">
        <ActionButton kind="copy" label="Copy summary" text={summary} variant="ghost" />
        <Link
          className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
          href={`/kdp-break-even-acos-calculator?price=${dollars(price)}&royalty=${dollars(royalty)}`}
        >
          Check break-even ACoS →
        </Link>
      </div>

      <p className="text-xs text-faint">
        US marketplace rules, KDP print cost table reviewed {values.rulesVersion}. Taxes and
        currency conversion aren't included.
      </p>
    </div>
  );
}
