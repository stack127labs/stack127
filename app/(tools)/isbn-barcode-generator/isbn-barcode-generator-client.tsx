"use client";

import { type FormEvent, useMemo, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { BlueprintFrame } from "@/components/ui/blueprint";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { DetailList, Stats, StatusDot } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import {
  type IsbnBarcode,
  type IsbnBarcodeError,
  makeIsbnBarcode,
  renderIsbnBarcodePdf,
  renderIsbnBarcodePng,
} from "@/lib/isbn-barcode-generator/engine";
import { MIN_QUIET_MM } from "@/lib/isbn-barcode-generator/symbol";

type PriceMode = "usd" | "no-price" | "no-add-on";

type Draft = { isbn: string; price: string; priceMode: PriceMode; size: string };

type Errors = { isbn?: string; price?: string; size?: string };

const PRICE_MODES: { value: PriceMode; label: string }[] = [
  { value: "usd", label: "USD price" },
  { value: "no-price", label: "No price (90000)" },
  { value: "no-add-on", label: "No add-on" },
];

const EMPTY: Draft = { isbn: "", price: "", priceMode: "usd", size: "" };

const PRESET: Draft = { isbn: "978-1-960452-18-4", price: "14.99", priceMode: "usd", size: "" };

const MM_PER_INCH = 25.4;

const inches = (mm: number) => `${(mm / MM_PER_INCH).toFixed(2)}″`;
const mm = (value: number) => `${value.toFixed(1)} mm`;

function isbnMessage(error: Extract<IsbnBarcodeError, { field: "isbn" }>): string {
  switch (error.code) {
    case "empty":
      return "Enter an ISBN-13 or ISBN-10.";
    case "characters":
      return "Use digits and dashes only (X only as an ISBN-10 check digit).";
    case "x-position":
      return "X can only be the last character of an ISBN-10.";
    case "includes-add-on":
      return "Enter the ISBN without the 5-digit price add-on.";
    case "length":
      return `An ISBN has 10 or 13 digits. This one has ${error.digitCount ?? 0}.`;
    case "prefix":
      return "An ISBN-13 starts with 978 or 979.";
    case "ismn":
      return "979-0 is a music number (ISMN), not a book ISBN.";
    case "check-digit":
      return `The last digit doesn't match. Check the ${error.form === "isbn10" ? "ISBN-10" : "ISBN-13"} for a typo.`;
  }
}

function priceMessage(code: Extract<IsbnBarcodeError, { field: "price" }>["code"]): string {
  switch (code) {
    case "format":
      return "Enter a price like 14.99.";
    case "zero":
      return "Enter a price above 0, or pick No price.";
    case "code":
      return "Add-on codes for USD run 50001 to 59999, or 90000.";
    case "without-add-on":
      return "Clear the price to print without an add-on.";
  }
}

function compute(draft: Draft): { shown: IsbnBarcode } | { errors: Errors } {
  const result = makeIsbnBarcode({
    isbnText: draft.isbn,
    priceText: draft.priceMode === "usd" ? draft.price : "",
    addOn: draft.priceMode === "no-add-on" ? "none" : "include",
    sizeText: draft.size,
  });
  if (result.status === "ready") return { shown: result.value };
  const errors: Errors = {};
  for (const error of result.errors) {
    if (error.field === "isbn") errors.isbn = isbnMessage(error);
    else if (error.field === "price") errors.price = priceMessage(error.code);
    else errors.size = "Enter a whole percent, like 100.";
  }
  return { errors };
}

export function IsbnBarcodeGeneratorClient() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<IsbnBarcode | null>(null);
  const [stale, setStale] = useState(false);

  const dirty = Boolean(draft.isbn.trim() || draft.price.trim() || draft.size.trim());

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
        <TextField
          autoComplete="off"
          error={errors.isbn}
          hint="ISBN-10s are converted to ISBN-13."
          label="ISBN"
          onChange={(event) => update({ isbn: event.target.value })}
          placeholder="978-1-960452-18-4"
          spellCheck={false}
          value={draft.isbn}
        />

        <div className="grid grid-cols-[minmax(0,1fr)_9.5rem] gap-2.5">
          <NumberField
            disabled={draft.priceMode !== "usd"}
            error={errors.price}
            label={
              <span>
                Price <span className="font-normal text-faint">optional</span>
              </span>
            }
            onChange={(event) => update({ price: event.target.value })}
            placeholder={draft.priceMode === "usd" ? "14.99" : "—"}
            value={draft.priceMode === "usd" ? draft.price : ""}
          />
          <Select
            label="Add-on"
            onChange={(value) => {
              const mode = PRICE_MODES.find((item) => item.value === value);
              if (mode) update({ priceMode: mode.value });
            }}
            options={PRICE_MODES}
            value={draft.priceMode}
          />
        </div>

        <NumberField
          error={errors.size}
          hint="Blank picks the largest size that fits KDP's box, up to 100%."
          inputMode="numeric"
          label={
            <span>
              Size % <span className="font-normal text-faint">optional</span>
            </span>
          }
          onChange={(event) => update({ size: event.target.value })}
          placeholder="Fit KDP box"
          value={draft.size}
        />

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Generate barcode
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Barcode result" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Generate barcode to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try 978-1-960452-18-4 at $14.99
                </Button>
              }
              description="A scan-ready EAN-13 with the 5-digit price add-on, sized for KDP's back-cover box, as SVG, PNG or PDF."
              title="Enter your ISBN"
            />
          </div>
        ) : (
          <Result barcode={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

function Result({ barcode, stale }: { barcode: IsbnBarcode; stale: boolean }) {
  const { isbn, addOn, size, layout, fit, svg, fileBaseName } = barcode;
  const src = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, [svg]);
  const kdp = fit.find((area) => area.area === "kdp");
  const ingram = fit.find((area) => area.area === "ingramspark");
  const addOnLabel = addOn
    ? addOn.priceCents !== null
      ? `${addOn.code} · $${(addOn.priceCents / 100).toFixed(2)} USD`
      : `${addOn.code} · no price`
    : "None";

  const fitValue = (area: typeof kdp) =>
    area ? (
      <StatusDot tone={area.fits ? "success" : "warning"}>
        {area.fits ? "Fits" : "Too big for"} {inches(area.widthMm)} × {inches(area.heightMm)}
        {area.largestFitPercent !== null ? (
          <span className="text-faint"> · up to {area.largestFitPercent}%</span>
        ) : (
          <span className="text-faint"> · no size fits</span>
        )}
      </StatusDot>
    ) : null;

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <BlueprintFrame
        actions={
          <span className="font-mono text-xs text-faint">
            EAN-13{addOn ? ` + ${addOn.code}` : ""}
          </span>
        }
        note="Black on white at 100% K. Keep the white box: it holds the quiet zones scanners need."
        title={
          <StatusDot tone="success">
            Valid {isbn.entered === "isbn10" ? "ISBN-10, converted" : "ISBN-13"} · check digit{" "}
            {isbn.isbn13[12]}
          </StatusDot>
        }
      >
        <div className="flex flex-col items-center gap-4 py-2">
          <div className="w-full max-w-sm rounded border border-black/10 bg-white p-4 text-black">
            <img
              alt={`ISBN barcode preview for ${isbn.printedIsbn13}${addOn ? ` with ${addOn.code} add-on` : ""}`}
              className="block h-auto w-full"
              height={Math.round(layout.heightMm * 10)}
              src={src}
              width={Math.round(layout.widthMm * 10)}
            />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <ActionButton
              data={svg}
              filename={`${fileBaseName}.svg`}
              kind="download"
              label="Download SVG"
              type="image/svg+xml"
              variant="primary"
            />
            <ActionButton
              data={() =>
                new Blob([renderIsbnBarcodePng(barcode) as Uint8Array<ArrayBuffer>], {
                  type: "image/png",
                })
              }
              filename={`${fileBaseName}.png`}
              kind="download"
              label="PNG · 600 ppi"
            />
            <ActionButton
              data={() =>
                new Blob([renderIsbnBarcodePdf(barcode) as Uint8Array<ArrayBuffer>], {
                  type: "application/pdf",
                })
              }
              filename={`${fileBaseName}.pdf`}
              kind="download"
              label="Print PDF"
            />
          </div>
        </div>
      </BlueprintFrame>

      <Stats
        items={[
          {
            label: "Print size",
            value: `${inches(layout.widthMm)} × ${inches(layout.heightMm)}`,
            note: `${mm(layout.widthMm)} × ${mm(layout.heightMm)}`,
          },
          {
            label: "Scale",
            value: `${size.percent}%`,
            note: size.mode === "fit-kdp" ? "Largest that fits KDP" : "As entered",
          },
          {
            label: "Price add-on",
            value: addOn ? addOn.code : "None",
            note: addOn ? "EAN-5" : "Not included",
          },
          {
            label: "Bar module",
            value: `${layout.moduleMm.toFixed(3)} mm`,
            note: "0.330 mm at 100%",
          },
        ]}
      />

      {size.limit ? (
        <StatusMessage tone="warning">
          Sizes run 80% to 200%, so we used {size.percent}%.
        </StatusMessage>
      ) : null}
      {addOn?.limit === "above-max" ? (
        <StatusMessage tone="warning">
          The add-on can't encode $99.99 or more, so it prints 90000 (no price).
        </StatusMessage>
      ) : null}
      {kdp && !kdp.fits ? (
        <StatusMessage tone="warning">
          At {size.percent}% this is bigger than KDP's 2″ × 1.2″ barcode box.
          {kdp.largestFitPercent !== null ? ` Try ${kdp.largestFitPercent}% or smaller.` : ""}
        </StatusMessage>
      ) : null}

      <DetailList
        items={[
          { label: "ISBN-13", value: <span className="font-mono">{isbn.printedIsbn13}</span> },
          {
            label: "ISBN-10",
            value: isbn.printedIsbn10 ? (
              <span className="font-mono">{isbn.printedIsbn10}</span>
            ) : (
              <span className="text-muted">None for 979 ISBNs</span>
            ),
          },
          { label: "Add-on", value: <span className="font-mono">{addOnLabel}</span> },
          {
            label: "Quiet zones",
            value: `At least ${MIN_QUIET_MM.toFixed(2)} mm (3/32″) each side, inside the white box`,
          },
          { label: "KDP box", value: fitValue(kdp) },
          { label: "IngramSpark box", value: fitValue(ingram) },
        ]}
      />
    </div>
  );
}
