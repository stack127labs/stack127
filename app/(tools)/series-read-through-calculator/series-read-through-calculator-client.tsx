"use client";

import Link from "next/link";
import { type FormEvent, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { BarList } from "@/components/ui/bars";
import { Button } from "@/components/ui/button";
import { Checkbox, ChoiceGroup } from "@/components/ui/choices";
import { DataTable } from "@/components/ui/data-table";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { RepeatableList } from "@/components/ui/repeatable-list";
import { PrimaryResult, Stats } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import {
  calculateSeriesReadThrough,
  SERIES_MAX_BOOKS,
  SERIES_MIN_BOOKS,
  type SeriesBookValues,
  type SeriesField,
  type SeriesReadThroughValues,
} from "@/lib/kdp/series-read-through";

type Book = { id: string; price: string; sales: string; kuPages: string; kenpc: string };

type Draft = {
  books: Book[];
  ku: boolean;
  kenpRate: string;
  fileSize: string;
  conversion: string;
  profit: string;
  dealPrice: string;
  dealKind: "price-change" | "countdown";
};

type Errors = Partial<Record<SeriesField, string>>;

type Shown = { values: SeriesReadThroughValues; partErrors: Errors };

const blankBook = (id: string): Book => ({ id, price: "", sales: "", kuPages: "", kenpc: "" });

const EMPTY: Draft = {
  books: [blankBook("book-1"), blankBook("book-2")],
  ku: false,
  kenpRate: "",
  fileSize: "",
  conversion: "",
  profit: "",
  dealPrice: "",
  dealKind: "price-change",
};

const PRESET: Draft = {
  ...EMPTY,
  books: [
    { id: "book-1", price: "2.99", sales: "1000", kuPages: "", kenpc: "" },
    { id: "book-2", price: "4.99", sales: "520", kuPages: "", kenpc: "" },
    { id: "book-3", price: "4.99", sales: "374", kuPages: "", kenpc: "" },
    { id: "book-4", price: "4.99", sales: "300", kuPages: "", kenpc: "" },
  ],
  conversion: "10",
};

const usd = (cents: number) =>
  `${cents < 0 ? "−" : ""}${new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(cents) / 100)}`;

const pct = (basisPoints: number) => `${(basisPoints / 100).toFixed(1)}%`;

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function compute(draft: Draft): { shown: Shown } | { errors: Errors } {
  const result = calculateSeriesReadThrough({
    books: draft.books.map((book) => ({
      priceText: book.price,
      salesText: book.sales,
      kuPagesText: draft.ku ? book.kuPages : "",
      kenpcText: draft.ku ? book.kenpc : "",
    })),
    fileSizeText: draft.fileSize,
    kenpRateText: draft.ku ? draft.kenpRate : "",
    kenpMonthText: draft.ku ? currentMonth() : "",
    adCostText: "",
    adCostUnit: "",
    conversionText: draft.conversion,
    profitTargetText: draft.profit,
    dealPriceText: draft.dealPrice,
    dealKind: draft.dealKind,
    dealReadThroughText: "",
  });
  if (result.status === "invalid") return { errors: result.fieldErrors };
  return { shown: { values: result.values, partErrors: result.fieldErrors } };
}

export function SeriesReadThroughCalculatorClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);
  const nextBook = useRef(5);

  const dirty =
    draft.books.length > 2 ||
    draft.books.some((book) => book.price.trim() || book.sales.trim()) ||
    [draft.kenpRate, draft.fileSize, draft.conversion, draft.profit, draft.dealPrice].some(
      (value) => value.trim() !== "",
    );

  function update(patch: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...patch }));
    if (shown) setStale(true);
  }

  function run(next: Draft) {
    const outcome = compute(next);
    if ("errors" in outcome) {
      setErrors(outcome.errors);
      return;
    }
    setErrors(outcome.shown.partErrors);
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
        <RepeatableList
          addLabel="Add book"
          itemKey={(book) => book.id}
          items={draft.books}
          label="Books in the series"
          max={SERIES_MAX_BOOKS}
          min={SERIES_MIN_BOOKS}
          newItem={() => {
            const id = `book-${nextBook.current}`;
            nextBook.current += 1;
            return blankBook(id);
          }}
          onChange={(books) => update({ books })}
          renderItem={(book, index, change) => (
            <div className="flex flex-col gap-2 border-b border-line pb-3">
              <span className="text-xs font-medium text-muted">Book {index + 1}</span>
              <div className="grid grid-cols-2 gap-2">
                <NumberField
                  error={errors[`price.${index}`]}
                  hideLabel={index > 0}
                  label="eBook price"
                  onChange={(event) => change({ ...book, price: event.target.value })}
                  placeholder={index === 0 ? "2.99" : "4.99"}
                  unit="USD"
                  value={book.price}
                />
                <NumberField
                  error={errors[`sales.${index}`]}
                  hideLabel={index > 0}
                  inputMode="numeric"
                  label="Sales"
                  onChange={(event) => change({ ...book, sales: event.target.value })}
                  placeholder={index === 0 ? "1000" : "520"}
                  value={book.sales}
                />
                {draft.ku ? (
                  <>
                    <NumberField
                      error={errors[`kuPages.${index}`]}
                      hideLabel={index > 0}
                      inputMode="numeric"
                      label="KU pages"
                      onChange={(event) => change({ ...book, kuPages: event.target.value })}
                      placeholder="120000"
                      value={book.kuPages}
                    />
                    <NumberField
                      error={errors[`kenpc.${index}`]}
                      hideLabel={index > 0}
                      inputMode="numeric"
                      label="KENPC"
                      onChange={(event) => change({ ...book, kenpc: event.target.value })}
                      placeholder="380"
                      value={book.kenpc}
                    />
                  </>
                ) : null}
              </div>
            </div>
          )}
        />
        {errors.books ? <p className="text-xs text-danger">{errors.books}</p> : null}

        <Checkbox
          checked={draft.ku}
          description="Count KENP pages read as extra readers."
          label="Books are in Kindle Unlimited"
          onChange={(event) => update({ ku: event.target.checked })}
        />
        {draft.ku ? (
          <NumberField
            error={errors.kenpRate}
            label="KENP rate"
            onChange={(event) => update({ kenpRate: event.target.value })}
            placeholder="0.0044"
            unit="USD / page"
            value={draft.kenpRate}
          />
        ) : null}

        <Disclosure title="Ads, profit & Book 1 deal">
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2.5">
              <NumberField
                error={errors.conversion}
                label="Ad conv. rate"
                onChange={(event) => update({ conversion: event.target.value })}
                placeholder="10"
                unit="%"
                value={draft.conversion}
              />
              <NumberField
                error={errors.profitTarget}
                label="Profit / reader"
                onChange={(event) => update({ profit: event.target.value })}
                placeholder="0.50"
                unit="USD"
                value={draft.profit}
              />
            </div>
            <NumberField
              error={errors.dealPrice}
              label={
                <span>
                  Book 1 deal price <span className="font-normal text-faint">optional</span>
                </span>
              }
              onChange={(event) => update({ dealPrice: event.target.value })}
              placeholder="0.99"
              unit="USD"
              value={draft.dealPrice}
            />
            <ChoiceGroup
              choices={[
                { value: "price-change", label: "Price drop" },
                { value: "countdown", label: "Countdown Deal" },
              ]}
              hint={errors.dealKind}
              label="Deal type"
              look="segmented"
              onChange={(value) => {
                if (value === "price-change" || value === "countdown") update({ dealKind: value });
              }}
              value={draft.dealKind}
            />
            <NumberField
              error={errors.fileSize}
              hint="Sets the 70% delivery fee. Blank uses 2 MB."
              label={
                <span>
                  eBook file size <span className="font-normal text-faint">optional</span>
                </span>
              }
              onChange={(event) => update({ fileSize: event.target.value })}
              placeholder="2"
              unit="MB"
              value={draft.fileSize}
            />
          </div>
        </Disclosure>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Calculate read-through
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Series read-through result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Calculate read-through to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try a 4-book series, $2.99 Book 1
                </Button>
              }
              description="Read-through between books, what one Book 1 reader earns you across the series, and the most you can pay in ads to win one."
              title="Add each book's price and sales"
            />
          </div>
        ) : (
          <Result stale={stale} values={shown.values} />
        )}
      </section>
    </div>
  );
}

function Result({ values, stale }: { values: SeriesReadThroughValues; stale: boolean }) {
  const { books, readerValueCents, ads, deal } = values;
  const first = books[0];
  const last = books[books.length - 1];
  const book1Cents = first?.contributionCents ?? 0;
  const multiplier = book1Cents > 0 ? readerValueCents / book1Cents : null;
  const book1Share = readerValueCents > 0 ? (book1Cents * 10_000) / readerValueCents : 0;
  const readers = (value: number) =>
    value.toLocaleString("en-US", { maximumFractionDigits: value < 100 ? 1 : 0 });

  const summary = [
    `Value per Book 1 reader: ${usd(readerValueCents)}${multiplier !== null ? ` (${multiplier.toFixed(2)}× Book 1 alone)` : ""}`,
    ads ? `Most to pay per reader: ${usd(ads.mostToPayCents)}` : null,
    ads?.highestCpcCents !== null && ads?.highestCpcCents !== undefined
      ? `Max CPC: ${usd(ads.highestCpcCents)}`
      : null,
    ...books.map(
      (book) =>
        `Book ${book.index + 1}: ${pct(book.reachBasisPoints)} reach${book.stepBasisPoints !== null ? `, ${pct(book.stepBasisPoints)} from Book ${book.index}` : ""}, ${usd(book.contributionCents)} per Book 1 reader`,
    ),
  ]
    .filter(Boolean)
    .join("\n");

  const limited = books.filter((book) => book.limit);

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      {limited.length ? (
        <StatusMessage tone="warning">
          {limited
            .map(
              (book) =>
                `Book ${book.index + 1}: ${usd(book.enteredPriceCents)} is ${book.limit?.kind === "above-maximum" ? "above KDP's maximum" : "below KDP's minimum"}, so we used ${usd(book.priceCents)}.`,
            )
            .join(" ")}
        </StatusMessage>
      ) : null}

      <PrimaryResult
        label="True value per Book 1 reader"
        lead={
          multiplier !== null
            ? `${multiplier.toFixed(2)}× what Book 1 earns on its own, once read-through to Book ${books.length} is counted.`
            : `Book 1 is free, so all of this comes from the books after it.`
        }
        tone="accent"
        value={usd(readerValueCents)}
      />

      <Stats
        items={[
          {
            label: "Max ad cost / reader",
            value: ads ? usd(ads.mostToPayCents) : "—",
            note:
              ads && values.highestAcosTenths !== null
                ? `${(values.highestAcosTenths / 10).toFixed(1)}% Book 1 ACoS`
                : ads?.profitTargetCents
                  ? `Keeps ${usd(ads.profitTargetCents)}`
                  : "Break-even",
          },
          {
            label: "Max CPC bid",
            value:
              ads?.highestCpcCents !== null && ads?.highestCpcCents !== undefined
                ? usd(ads.highestCpcCents)
                : "—",
            note:
              ads?.highestCpcCents !== null && ads?.highestCpcCents !== undefined
                ? "At your conversion rate"
                : "Add a conversion rate",
          },
          {
            label: "Series multiplier",
            value: multiplier !== null ? `${multiplier.toFixed(2)}×` : "—",
            note: "vs Book 1 alone",
          },
          {
            label: "Full-series completion",
            value: last ? pct(last.reachBasisPoints) : "—",
            note: `Reach Book ${books.length}`,
          },
          {
            label: "Book 1 share",
            value: pct(Math.round(book1Share)),
            note: "Of reader value",
          },
        ]}
      />

      {deal ? (
        <StatusMessage tone="neutral">
          {deal.valueCents !== null
            ? `At ${usd(deal.priceCents)} (${deal.kind === "free" ? "free" : deal.kind === "countdown" ? "Countdown Deal" : "price drop"}), each Book 1 copy is worth ${usd(deal.valueCents)} with ${pct(deal.readThroughBasisPoints)} read-through.${deal.copiesToMatchTenths !== null ? ` You need ${(deal.copiesToMatchTenths / 10).toFixed(1)}× the copies to match full price.` : ""}`
            : "Book 2 has no readers yet, so we can't value a Book 1 deal."}
        </StatusMessage>
      ) : null}

      <div className="flex flex-col gap-2">
        <span className="text-sm text-muted">Retention funnel</span>
        <BarList
          look="fill"
          max={10_000}
          rows={books.map((book) => ({
            label: `Book ${book.index + 1}${book.stepBasisPoints !== null ? ` · ${pct(book.stepBasisPoints)} read-through` : ""}`,
            value: Math.min(10_000, book.reachBasisPoints),
            display: pct(book.reachBasisPoints),
            muted: book.index > 0,
          }))}
        />
      </div>

      <DataTable
        columns={[
          {
            key: "book",
            label: "Book",
            value: (row: SeriesBookValues) => row.index + 1,
            render: (row: SeriesBookValues) => `Book ${row.index + 1}`,
          },
          {
            key: "royalty",
            label: "Royalty",
            type: "number",
            value: (row: SeriesBookValues) => row.royaltyCents,
            format: usd,
          },
          {
            key: "readers",
            label: "Readers",
            type: "number",
            value: (row: SeriesBookValues) => row.readers,
            format: readers,
            hideBelow: "md",
          },
          {
            key: "step",
            label: "Step RT",
            type: "number",
            value: (row: SeriesBookValues) => row.stepBasisPoints,
            format: pct,
            hideBelow: "sm",
          },
          {
            key: "reach",
            label: "Reach",
            type: "number",
            value: (row: SeriesBookValues) => row.reachBasisPoints,
            format: pct,
          },
          {
            key: "earned",
            label: "Earned / B1 reader",
            type: "number",
            value: (row: SeriesBookValues) => row.contributionCents,
            format: usd,
          },
        ]}
        label="Revenue by book"
        rowKey={(row) => String(row.index)}
        rows={[...books]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 text-[0.8125rem]">
        <ActionButton kind="copy" label="Copy summary" text={summary} variant="ghost" />
        {first && first.priceCents > 0 ? (
          <Link
            className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg"
            href={`/kdp-break-even-acos-calculator?price=${(first.priceCents / 100).toFixed(2)}&royalty=${(first.royaltyCents / 100).toFixed(2)}`}
          >
            Check Book 1 ACoS →
          </Link>
        ) : null}
      </div>

      <p className="text-xs text-faint">
        eBook royalties on the US 70% plan, {values.fileSizeMB} MB delivery fee.
        {values.kenp ? ` KU at $${values.kenp.rateText} per page.` : ""}
      </p>
    </div>
  );
}
