"use client";

import Link from "next/link";
import { type FormEvent, Fragment, useState } from "react";
import { ArrowUpRight, ChevronRight } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { type BadgeTone, DetailList, PrimaryResult, StatusDot } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import { formatBytes } from "@/lib/storage/bytes";
import {
  type AdvisorLayoutCandidate,
  type AdvisorPlatform,
  type AdvisorProtectionTarget,
  type AdvisorWorkload,
  calculateStorageLayoutAdvisor,
  MAX_ADVISOR_DRIVES,
  type StorageLayoutAdvisorValues,
} from "@/lib/storage/storage-layout";

type Mode = "uniform" | "mixed";

type Raw = {
  mode: Mode;
  count: string;
  size: string;
  sizes: string;
  platform: string;
  workload: string;
  faults: string;
};

type Errors = Partial<Record<"count" | "size" | "sizes" | "workload" | "faults" | "form", string>>;

const EMPTY: Raw = {
  mode: "uniform",
  count: "",
  size: "",
  sizes: "",
  platform: "",
  workload: "",
  faults: "",
};

const SAMPLE: Raw = {
  mode: "uniform",
  count: "6",
  size: "12",
  sizes: "",
  platform: "",
  workload: "general",
  faults: "2",
};

const PLATFORMS: { value: AdvisorPlatform; label: string }[] = [
  { value: "any", label: "Any" },
  { value: "openzfs", label: "OpenZFS / TrueNAS" },
  { value: "linux-md", label: "Linux md" },
  { value: "nas-raid", label: "NAS RAID" },
];

const WORKLOADS = [
  { value: "general", label: "General" },
  { value: "bulk", label: "Bulk" },
  { value: "vm-db", label: "VMs/DB" },
];

const FAULTS = ["0", "1", "2", "3"].map((value) => ({ value, label: value }));

const TRADEOFFS: Record<string, string> = {
  "striped-mirrors":
    "Fastest random I/O and the quickest rebuild. Half the raw space goes to copies, and losing both drives of one pair loses the pool.",
  mirror: "Simple and quick to rebuild. Half the raw space goes to the copy.",
  "single-parity":
    "Good space efficiency. A second failure or a read error during rebuild loses data, and that gets likelier with big drives.",
  "dual-parity":
    "Survives any two drives. Slower small writes than mirrors, but the safe default for bulk storage on 5+ drives.",
  "triple-parity":
    "Survives any three drives. Worth it for wide pools of large drives, at the cost of three drives of space.",
  stripe: "All the space and speed, with no protection. One failed drive loses everything.",
  "single-disk":
    "Each drive stands alone. A failure loses only that drive's data, but nothing protects it.",
};

const RAID_LEVEL: Record<string, string> = {
  stripe: "raid0",
  mirror: "raid1",
  "striped-mirrors": "raid10",
  "single-parity": "raid5",
  "dual-parity": "raid6",
};

const ZFS_LAYOUT: Record<string, string> = {
  mirror: "mirror",
  "single-parity": "raidz1",
  "dual-parity": "raidz2",
  "triple-parity": "raidz3",
};

const tb = (bytes: bigint) => formatBytes(bytes, "TB", { maximumFractionDigits: 1 });

function parseSizes(raw: Raw): { sizes: string[] } | { errors: Errors } {
  if (raw.mode === "uniform") {
    const errors: Errors = {};
    const count = raw.count.trim();
    const size = raw.size.trim();
    if (!/^\d+$/.test(count) || Number(count) < 1 || Number(count) > MAX_ADVISOR_DRIVES) {
      errors.count = `Use 1 to ${MAX_ADVISOR_DRIVES} drives.`;
    }
    if (!/^(0|[1-9]\d*)(\.\d+)?$/.test(size) || Number(size) <= 0) {
      errors.size = "Enter a size in TB.";
    }
    if (Object.keys(errors).length) return { errors };
    return { sizes: Array.from({ length: Number(count) }, () => size) };
  }
  const parts = raw.sizes
    .split(/[\s,;]+/)
    .map((part) => part.replace(/tb$/i, ""))
    .filter(Boolean);
  if (!parts.length) return { errors: { sizes: "List each drive size in TB." } };
  if (parts.length > MAX_ADVISOR_DRIVES) {
    return { errors: { sizes: `Use up to ${MAX_ADVISOR_DRIVES} drives.` } };
  }
  if (parts.some((part) => !/^(0|[1-9]\d*)(\.\d+)?$/.test(part) || Number(part) <= 0)) {
    return { errors: { sizes: "Use numbers like 12, 12, 8, 8." } };
  }
  return { sizes: parts };
}

type Shown = { raw: Raw; sizes: string[]; values: StorageLayoutAdvisorValues; mixed: boolean };

function run(raw: Raw): { shown: Shown } | { errors: Errors } {
  const parsed = parseSizes(raw);
  const errors: Errors = "errors" in parsed ? { ...parsed.errors } : {};
  if (!raw.workload) errors.workload = "Choose a workload.";
  if (!raw.faults) errors.faults = "Choose how many failures to survive.";
  if (Object.keys(errors).length || "errors" in parsed) return { errors };

  const result = calculateStorageLayoutAdvisor({
    drives: parsed.sizes.map((size, index) => ({ id: `drive-${index + 1}`, size, unit: "TB" })),
    platform: (raw.platform || "any") as AdvisorPlatform,
    workload: raw.workload as AdvisorWorkload,
    protectedFailures: Number(raw.faults) as AdvisorProtectionTarget,
    displayUnit: "TB",
  });
  if (result.status !== "valid" || !result.values) {
    const noLayout = result.issues.some((issue) => issue.code === "no_eligible_layout");
    return {
      errors: {
        form: noLayout
          ? `No layout survives ${raw.faults} failures with ${parsed.sizes.length} drive${parsed.sizes.length === 1 ? "" : "s"}. Add drives or lower the target.`
          : (result.issues[0]?.message ?? "Check the drive sizes."),
      },
    };
  }
  const mixed = new Set(parsed.sizes.map(Number)).size > 1;
  return { shown: { raw, sizes: parsed.sizes, values: result.values, mixed } };
}

function survives(candidate: AdvisorLayoutCandidate) {
  if (candidate.family === "striped-mirrors") return `1–${candidate.groups.length}`;
  return String(candidate.guaranteedTolerance);
}

function fitOf(
  candidate: AdvisorLayoutCandidate,
  index: number,
  smallestTb: number,
): { tone: BadgeTone; label: string; muted?: boolean } {
  if (index === 0) return { tone: "success", label: "Best fit" };
  if (candidate.guaranteedTolerance === 0) return { tone: "danger", label: "No redundancy" };
  if (candidate.id === "single-parity" && smallestTb >= 8) {
    return { tone: "warning", label: "Rebuild risk", muted: true };
  }
  if (index <= 2) return { tone: "success", label: "Good fit" };
  return { tone: "warning", label: "Trade-off", muted: true };
}

/** The specialist calculator for a layout, pre-filled where it takes our drives. */
function handoff(
  candidate: AdvisorLayoutCandidate,
  shown: Shown,
): { href: string; label: string } | null {
  const platform = shown.values.platform;
  const { count, size } = shown.raw;
  const level = RAID_LEVEL[candidate.id];
  const query =
    shown.raw.mode === "uniform" && level ? `?level=${level}&drives=${count}&size=${size}` : "";
  if (shown.mixed && platform === "nas-raid") {
    const mode = candidate.guaranteedTolerance >= 2 ? "shr2" : "shr1";
    const drives = shown.sizes.join(",");
    return {
      href: drives
        ? `/shr-calculator?mode=${mode}&drives=${encodeURIComponent(drives)}`
        : "/shr-calculator",
      label: "SHR",
    };
  }
  if (platform === "openzfs" || (platform === "any" && candidate.family !== "single")) {
    if (candidate.family === "stripe") return { href: `/raid-calculator${query}`, label: "RAID" };
    const zfsLayout = ZFS_LAYOUT[candidate.id];
    const zfsQuery =
      shown.raw.mode === "uniform" && zfsLayout
        ? `?layout=${zfsLayout}&drives=${count}&size=${size}`
        : "";
    return { href: `/zfs-capacity-calculator${zfsQuery}`, label: "ZFS" };
  }
  if (level) return { href: `/raid-calculator${query}`, label: "RAID" };
  return null;
}

export function StorageLayoutAdvisorClient() {
  const [raw, setRaw] = useState<Raw>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const dirty =
    raw.count.trim() !== "" ||
    raw.size.trim() !== "" ||
    raw.sizes.trim() !== "" ||
    raw.platform !== "" ||
    raw.workload !== "" ||
    raw.faults !== "";

  function update(key: keyof Raw, value: string) {
    setRaw((current) => ({ ...current, [key]: value }));
    if (shown) setStale(true);
  }

  function calculate(next: Raw) {
    const outcome = run(next);
    if ("errors" in outcome) {
      setErrors(outcome.errors);
      return;
    }
    setErrors({});
    setShown(outcome.shown);
    setExpanded(null);
    setStale(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    calculate(raw);
  }

  function trySample() {
    setRaw(SAMPLE);
    calculate(SAMPLE);
  }

  function reset() {
    setRaw(EMPTY);
    setErrors({});
    setShown(null);
    setExpanded(null);
    setStale(false);
  }

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <ChoiceGroup
          choices={[
            { value: "uniform", label: "Same size" },
            { value: "mixed", label: "Mixed sizes" },
          ]}
          label="Drives"
          look="segmented"
          onChange={(value) => update("mode", value === "mixed" ? "mixed" : "uniform")}
          value={raw.mode}
        />

        {raw.mode === "uniform" ? (
          <div className="grid grid-cols-2 gap-2.5">
            <NumberField
              error={errors.count}
              inputMode="numeric"
              label="Count"
              onChange={(event) => update("count", event.target.value)}
              placeholder="6"
              value={raw.count}
            />
            <NumberField
              error={errors.size}
              label="Size"
              onChange={(event) => update("size", event.target.value)}
              placeholder="12"
              unit="TB"
              value={raw.size}
            />
          </div>
        ) : (
          <TextField
            autoComplete="off"
            error={errors.sizes}
            hint="Each drive in TB, separated by commas."
            label="Drive sizes"
            onChange={(event) => update("sizes", event.target.value)}
            placeholder="12, 12, 8, 8"
            spellCheck={false}
            value={raw.sizes}
          />
        )}

        <Select
          label="Platform"
          onChange={(value) => update("platform", !value || value === "any" ? "" : value)}
          options={PLATFORMS}
          placeholder="Any"
          value={raw.platform || null}
        />

        <ChoiceGroup
          choices={WORKLOADS}
          hint={errors.workload ? <span className="text-danger">{errors.workload}</span> : null}
          label="Workload"
          look="segmented"
          onChange={(value) => update("workload", String(value))}
          value={raw.workload}
        />

        <ChoiceGroup
          choices={FAULTS}
          hint={errors.faults ? <span className="text-danger">{errors.faults}</span> : null}
          label="Min faults survived"
          look="segmented"
          onChange={(value) => update("faults", String(value))}
          value={raw.faults}
        />

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Rank layouts
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Ranked storage layouts" className="@container min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Rank layouts to update.
          </StatusMessage>
        ) : null}
        {errors.form ? (
          <StatusMessage className="mb-4" tone="danger">
            {errors.form}
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try 6 × 12 TB, survive 2 failures
                </Button>
              }
              description="Ranks mirrors, RAID 5/6, RAIDZ and stripes by your workload and failure target, with usable space for each."
              title="Enter your drives to rank layouts"
            />
          </div>
        ) : (
          <div className={cx("flex flex-col gap-7 transition-opacity", stale && "opacity-60")}>
            <Ranking
              expanded={expanded}
              onToggle={(id) => setExpanded((current) => (current === id ? null : id))}
              shown={shown}
            />
          </div>
        )}
      </section>
    </div>
  );
}

function Ranking({
  shown,
  expanded,
  onToggle,
}: {
  shown: Shown;
  expanded: string | null;
  onToggle: (id: string) => void;
}) {
  const { values, mixed } = shown;
  const best = values.bestCandidate;
  const bestLink = handoff(best, shown);
  const smallestTb =
    Math.min(...values.drives.map((drive) => Number(drive.capacityBytes))) / 1_000_000_000_000;
  const hidden = values.candidates.length - values.eligibleCandidates.length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
          <PrimaryResult
            label="Best fit"
            tone="accent"
            value={<span className="text-[1.75rem] md:text-3xl">{best.label}</span>}
          />
          <div>
            <p className="text-[0.8125rem] text-muted">Usable</p>
            <p className="tabular font-display text-xl font-semibold">{tb(best.usableBytes)}</p>
          </div>
          <div>
            <p className="text-[0.8125rem] text-muted">Efficiency</p>
            <p className="tabular font-display text-xl font-semibold">
              {Math.round(best.efficiencyBasisPoints / 100)}%
            </p>
          </div>
        </div>
        {bestLink ? (
          <Button
            href={bestLink.href}
            icon={<ArrowUpRight aria-hidden />}
            size="sm"
            variant="secondary"
          >
            Open in {bestLink.label} calculator
          </Button>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs font-medium text-faint">
              <th className="py-2 pr-3 pl-0 font-medium" scope="col">
                Layout
              </th>
              <th className="py-2 px-3 text-right font-medium" scope="col">
                Usable
              </th>
              <th className="hidden py-2 px-3 text-right font-medium @lg:table-cell" scope="col">
                Survives
              </th>
              <th className="py-2 pr-0 pl-3 text-right font-medium" scope="col">
                Fit
              </th>
            </tr>
          </thead>
          <tbody>
            {values.eligibleCandidates.map((candidate, index) => {
              const isOpen = expanded === candidate.id;
              const fit = fitOf(candidate, index, smallestTb);
              const link = handoff(candidate, shown);
              return (
                <Fragment key={candidate.id}>
                  <tr
                    className="cursor-pointer border-b border-line transition-colors hover:bg-surface-2/45"
                    onClick={() => onToggle(candidate.id)}
                  >
                    <td className="py-3 pr-3 pl-0 align-middle">
                      <button
                        aria-expanded={isOpen}
                        className={cx(
                          "cursor-pointer text-left font-medium outline-none focus-visible:underline",
                          index === 0 ? "text-accent-text" : "text-fg",
                        )}
                        onClick={(event) => {
                          event.stopPropagation();
                          onToggle(candidate.id);
                        }}
                        type="button"
                      >
                        {candidate.label}
                      </button>
                      <p className="mt-0.5 font-mono text-xs text-muted">
                        {Math.round(candidate.efficiencyBasisPoints / 100)}% efficient
                        <span className="@lg:hidden"> · survives {survives(candidate)}</span>
                      </p>
                    </td>
                    <td className="tabular py-3 px-3 text-right align-middle whitespace-nowrap">
                      {tb(candidate.usableBytes)}
                    </td>
                    <td className="tabular hidden py-3 px-3 text-right align-middle font-mono text-xs text-muted @lg:table-cell">
                      {survives(candidate)}
                    </td>
                    <td className="py-3 pr-0 pl-3 text-right align-middle">
                      <span className="inline-flex items-center justify-end gap-2">
                        <StatusDot muted={fit.muted} tone={fit.tone}>
                          {fit.label}
                        </StatusDot>
                        <ChevronRight
                          aria-hidden
                          className={cx(
                            "size-4 shrink-0 text-faint transition-transform",
                            isOpen && "rotate-90 text-fg",
                          )}
                        />
                      </span>
                    </td>
                  </tr>
                  {isOpen ? (
                    <tr className="border-b border-line">
                      <td className="pt-1 pb-5 pl-0" colSpan={4}>
                        <div className="flex max-w-2xl flex-col gap-3">
                          <p className="text-[0.9375rem] text-muted">
                            <span className="text-fg">{candidate.fitReason}</span>{" "}
                            {TRADEOFFS[candidate.id]}
                          </p>
                          <DetailList
                            inline
                            items={[
                              { label: "Raw", value: tb(candidate.rawBytes) },
                              { label: "Usable", value: tb(candidate.usableBytes) },
                              {
                                label: candidate.family === "parity" ? "Parity" : "Redundancy",
                                value: tb(candidate.redundancyBytes),
                              },
                              ...(candidate.mismatchBytes > 0n
                                ? [
                                    {
                                      label: "Unused (size mismatch)",
                                      value: tb(candidate.mismatchBytes),
                                    },
                                  ]
                                : []),
                              {
                                label: "Guaranteed to survive",
                                value: candidate.toleranceStatement,
                              },
                              ...(candidate.family === "striped-mirrors"
                                ? [
                                    {
                                      label: "Pairs",
                                      value: `${candidate.groups.length} × 2-way mirror`,
                                    },
                                  ]
                                : []),
                            ]}
                          />
                          {link ? (
                            <Link
                              className="inline-flex items-center gap-1 self-start text-sm text-accent-text hover:underline hover:underline-offset-3"
                              href={link.href}
                            >
                              Check it in the {link.label} calculator
                              <ArrowUpRight aria-hidden className="size-3.5" />
                            </Link>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2 text-xs text-faint">
        {hidden > 0 ? (
          <p>
            {hidden} layout{hidden === 1 ? "" : "s"} hidden for surviving fewer than{" "}
            {values.protectedFailures} failure{values.protectedFailures === 1 ? "" : "s"}.
          </p>
        ) : null}
        {mixed ? (
          <p>
            Mixed sizes waste space in RAID and ZFS, which size every member to the smallest drive.{" "}
            <Link
              className="text-muted underline underline-offset-2 hover:text-fg"
              href="/shr-calculator"
            >
              SHR
            </Link>{" "}
            and{" "}
            <Link
              className="text-muted underline underline-offset-2 hover:text-fg"
              href="/unraid-calculator"
            >
              Unraid
            </Link>{" "}
            use more of it.
          </p>
        ) : null}
        <p>Theoretical capacity before filesystem overhead. Redundancy is not a backup.</p>
      </div>
    </>
  );
}
