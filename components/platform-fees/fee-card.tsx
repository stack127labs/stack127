"use client";

import Link from "next/link";
import { useState } from "react";
import { Button as AriaButton, Tooltip, TooltipTrigger } from "react-aria-components";
import { ArrowRight } from "@/components/icons";
import { StatusDot } from "@/components/ui/results";
import { cx } from "@/components/ui/styles";
import { calculatePayout, type FeeCardView } from "@/lib/platform-fees/calc";

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatUsd(value: number): string {
  if (!Number.isFinite(value)) return "$0.00";
  const rounded = Math.abs(value) < 0.005 ? 0 : value;
  return usdFormatter.format(rounded);
}

function initialsFor(name: string): string {
  const words = name
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || "?";
}

function PlatformLogoTile({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src && !failed);

  return (
    <span
      aria-hidden
      className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-logo-tile font-display text-xs font-bold text-logo-tile-text"
    >
      {showImage ? (
        <img
          alt=""
          className="size-5 object-contain"
          decoding="async"
          height={20}
          loading="lazy"
          onError={() => setFailed(true)}
          src={src ?? ""}
          width={20}
        />
      ) : (
        initialsFor(name)
      )}
    </span>
  );
}

/**
 * Zero-fluff dashboard card (A1):
 * - Unwrapped brand name (zero off-site links)
 * - Big main fee figure + compact inline tier switcher with plain-English hover tooltips
 * - Built-in inline payout bar (no redundant divider below it); non-percentage
 *   entries show a quiet pay-model indicator and keep a subtle divider instead
 * - Consistent 2-column stats (`Start`, `Extra`) + optional `Calculator ->` link
 */
export function FeeCard({ card }: { card: FeeCardView }) {
  const [tierIndex, setTierIndex] = useState(0);
  const [amountInput, setAmountInput] = useState("100");

  const activeTier = card.tiers[tierIndex] ?? card.tiers[0];
  const parsedAmount = Number.parseFloat(amountInput);
  const saleAmount = Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : 0;
  const hasCalc = activeTier.percent !== null;
  const payout = hasCalc ? calculatePayout(saleAmount, activeTier) : null;
  const isNegativeKeep = payout !== null && payout.keepUsd < 0;

  return (
    <article className="flex h-full min-w-0 flex-col gap-5 rounded-lg border border-line bg-surface p-5 transition-colors hover:border-line-strong">
      {/* Row 1: Logo + full unwrapped name */}
      <div className="flex min-w-0 items-center gap-3">
        <PlatformLogoTile name={card.name} src={card.icon} />
        <h3 className="font-display text-base font-semibold leading-snug text-fg">{card.name}</h3>
      </div>

      {/* Row 2: Big main number + spacious tier pills with hover/focus explanations */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5">
        <span
          className={
            activeTier.isNumeric
              ? "tabular font-mono text-[1.75rem] font-bold leading-none tracking-tight text-fg"
              : "font-display text-base font-semibold leading-snug text-fg"
          }
        >
          {activeTier.display}
        </span>

        {card.tiers.length > 1 ? (
          <fieldset className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-md border border-line bg-surface-2/60 p-1">
            <legend className="sr-only">Rate tiers for {card.name}</legend>
            {card.tiers.map((tier, index) => {
              const active = index === tierIndex;
              return (
                <TooltipTrigger closeDelay={120} delay={150} key={tier.key}>
                  <AriaButton
                    aria-pressed={active}
                    className={cx(
                      "cursor-pointer rounded px-2.5 py-1 text-xs font-medium leading-tight outline-none transition-colors data-focus-visible:outline-2 data-focus-visible:outline-offset-1 data-focus-visible:outline-accent-text",
                      active ? "bg-surface text-fg shadow-xs" : "text-muted hover:text-fg",
                    )}
                    onPress={() => setTierIndex(index)}
                  >
                    {tier.label}
                  </AriaButton>
                  <Tooltip
                    className="z-30 max-w-64 rounded-md border border-line-strong bg-surface px-3 py-2 text-left font-sans text-xs leading-relaxed font-normal text-fg shadow-lg outline-none"
                    offset={8}
                    placement="top"
                  >
                    {tier.tooltip}
                  </Tooltip>
                </TooltipTrigger>
              );
            })}
          </fieldset>
        ) : null}
      </div>

      {/* Row 3: Built-in inline payout bar (percentage) OR quiet pay model (non-percentage) */}
      {hasCalc ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <label className="inline-flex w-[98px] shrink-0 items-center rounded-md border border-line bg-surface-2/50 px-2.5 py-1.5 focus-within:border-accent-text">
              <span aria-hidden className="mr-1.5 font-mono text-xs text-faint">
                $
              </span>
              <input
                aria-label={`Sale amount in USD for ${card.name}`}
                className="tabular w-full bg-transparent font-mono text-[0.8125rem] font-semibold text-fg outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                inputMode="decimal"
                min="0"
                onChange={(event) => setAmountInput(event.target.value)}
                placeholder="100"
                step="any"
                type="number"
                value={amountInput}
              />
            </label>

            <div className="tabular flex min-w-0 flex-wrap items-baseline justify-end gap-x-2.5 gap-y-0.5 font-mono">
              <span
                className={cx(
                  "text-base font-bold tracking-tight",
                  isNegativeKeep ? "text-danger" : "text-success",
                )}
              >
                {payout ? formatUsd(payout.keepUsd) : "$0.00"}
              </span>
              <span className="text-xs text-faint">
                {payout ? `-${formatUsd(payout.feeUsd)}` : "-$0.00"}
                {payout?.unparsedExtra ? ` ${payout.unparsedExtra}` : ""}
                {payout?.unparsedBound ? ` (${payout.unparsedBound})` : ""}
              </span>
            </div>
          </div>

          <div aria-hidden className="h-1 w-full overflow-hidden rounded-full bg-surface-2">
            <div
              className={cx(
                "h-full rounded-full transition-[width] duration-150",
                isNegativeKeep ? "bg-danger" : "bg-success",
              )}
              style={{ width: `${payout ? payout.keepPercent.toFixed(1) : "0"}%` }}
            />
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 py-1">
          <StatusDot className="text-xs" tone="warning">
            {activeTier.payModel}
          </StatusDot>
          {activeTier.unparsedBound ? (
            <span className="tabular font-mono text-xs text-faint">{activeTier.unparsedBound}</span>
          ) : null}
        </div>
      )}

      {/* Row 4: Consistent bottom stats (no border when green calc bar already divides) */}
      <div
        className={cx(
          "mt-auto grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-x-4 gap-y-1.5",
          hasCalc ? "pt-1" : "border-t border-line pt-4",
        )}
      >
        <div className="min-w-0">
          <div className="text-xs leading-tight text-faint">Start</div>
          <div className="tabular mt-1 font-mono text-[0.8125rem] font-medium text-fg">
            {card.start}
          </div>
        </div>

        <div className="min-w-0">
          <div className="text-xs leading-tight text-faint">Extra</div>
          <div
            className={cx(
              "mt-1 text-[0.8125rem] font-medium text-fg",
              card.extra.startsWith("+") && "tabular font-mono",
            )}
          >
            {card.extra}
          </div>
        </div>

        <div className="text-right">
          {card.calculatorHref ? (
            <Link
              className="inline-flex items-center gap-1 whitespace-nowrap text-[0.8125rem] font-medium text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
              href={card.calculatorHref}
              prefetch={false}
            >
              <span>Calculator</span>
              <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}
