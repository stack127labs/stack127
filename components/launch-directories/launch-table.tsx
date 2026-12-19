"use client";

import { useState } from "react";
import { DrValue } from "@/components/ad-networks/sites-table";
import { ArrowUpRight, Check, Plus, X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { type Column, DataTable } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { cx } from "@/components/ui/styles";
import {
  formatLaunchLink,
  formatLaunchTraffic,
  isSubmitReady,
  launchApplyUrl,
  launchTablePrice,
} from "@/lib/launch-directories/format";
import { useLaunchList } from "@/lib/launch-directories/launch-list-store";
import type { LaunchDirectoryRecord } from "@/lib/launch-directories/types";

export function ApplyLink({
  row,
  primary = false,
}: {
  row: LaunchDirectoryRecord;
  primary?: boolean;
}) {
  const label = isSubmitReady(row) ? "Apply" : "Visit";
  const href = launchApplyUrl(row);
  const content = (
    <>
      {label}
      <ArrowUpRight aria-hidden className="size-3.5" />
    </>
  );
  return primary ? (
    <Button href={href} external variant="primary">
      {content}
    </Button>
  ) : (
    <a
      className="inline-flex items-center gap-1 font-medium text-accent-text hover:underline hover:underline-offset-3"
      aria-label={`${label} · ${row.name}`}
      href={href}
      rel="noopener noreferrer"
      target="_blank"
    >
      {content}
    </a>
  );
}

function DirectoryDetails({ row }: { row: LaunchDirectoryRecord }) {
  const backlink = row.backlinkPolicy;
  const details = [
    ["To apply", row.eligibility],
    ["Needs", row.requirements.join(", ")],
    ["Pricing", row.costKind !== "unknown" && row.costLabel],
    ["Timing", row.reviewWaitLabel],
    [
      "Backlink",
      backlink &&
        backlink !== "unknown" &&
        { required: "Required", optional: "Optional", not_required: "Not required" }[backlink],
    ],
    ["Link type", formatLaunchLink(row)],
    ["DR", row.domainRating?.toString()],
    ["Traffic rank", formatLaunchTraffic(row.trafficBucket)],
  ];
  return (
    <div className="flex flex-col gap-5 text-sm">
      <dl className="grid grid-cols-[6rem_1fr] gap-x-4 gap-y-4">
        {details.map(([label, value]) =>
          value ? (
            <div key={String(label)} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd className="wrap-anywhere">{value}</dd>
            </div>
          ) : null,
        )}
      </dl>
      {row.checkedOn && (
        <p className="border-t border-line pt-4 text-xs text-muted">
          Checked{" "}
          {new Date(row.checkedOn).toLocaleDateString("en-US", {
            dateStyle: "medium",
            timeZone: "UTC",
          })}
        </p>
      )}
    </div>
  );
}

export function SaveDirectory({
  row,
  expanded = false,
}: {
  row: LaunchDirectoryRecord;
  expanded?: boolean;
}) {
  const { saved, toggleSaved } = useLaunchList();
  const added = saved.includes(row.slug);
  const Icon = added ? Check : Plus;
  return (
    <Button
      size={expanded ? "md" : "sm"}
      variant="secondary"
      className={cx(
        !expanded && "h-7 px-2 text-xs max-sm:gap-1 max-sm:px-1.5",
        added && "bg-surface-2 [&_svg]:text-accent-text",
      )}
      aria-label={
        added ? `Remove ${row.name} from My Launch List` : `Add ${row.name} to My Launch List`
      }
      aria-pressed={added}
      icon={<Icon aria-hidden />}
      onClick={() => toggleSaved(row.slug)}
    >
      {added ? "Added" : expanded ? "Add to launch list" : "Add"}
    </Button>
  );
}

export function LaunchDrawer({
  selected,
  checklist = false,
  onClose,
}: {
  selected: LaunchDirectoryRecord | null;
  checklist?: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={!!selected}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={selected?.name}
      description={selected?.bestFor}
      footer={
        selected && (
          <>
            <ApplyLink row={selected} primary />
            {!checklist && <SaveDirectory row={selected} expanded />}
          </>
        )
      }
    >
      {selected && <DirectoryDetails row={selected} />}
    </Dialog>
  );
}

export function LaunchTable({
  rows,
  label,
  checklist = false,
}: {
  rows: LaunchDirectoryRecord[];
  label: string;
  checklist?: boolean;
}) {
  const [selected, setSelected] = useState<LaunchDirectoryRecord | null>(null);
  const { applied, toggleApplied, removeSaved } = useLaunchList();

  const columns: Column<LaunchDirectoryRecord>[] = [
    {
      key: "name",
      label: "Name",
      render: (row) => {
        const done = checklist && applied.includes(row.slug);
        return (
          <div className="flex items-center gap-2">
            {checklist && (
              <input
                aria-label={`Mark ${row.name} as applied`}
                checked={done}
                className="size-4 shrink-0 cursor-pointer accent-accent-text"
                onChange={() => toggleApplied(row.slug)}
                type="checkbox"
              />
            )}
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setSelected(row)}
              className={cx(
                "text-left font-medium wrap-anywhere hover:underline hover:underline-offset-3",
                done && "text-muted line-through",
              )}
            >
              {row.name}
            </button>
          </div>
        );
      },
    },
    {
      key: "price",
      label: "Price",
      className: "whitespace-nowrap text-[0.8125rem]",
      render: (row) => launchTablePrice(row) ?? <span className="text-faint">Not stated</span>,
    },
    {
      key: "link",
      label: "Link type",
      hideBelow: "sm",
      render: (row) => formatLaunchLink(row) ?? <span className="text-faint">Unknown</span>,
    },
    {
      key: "domainRating",
      label: "DR",
      type: "number",
      hideBelow: "sm",
      render: (row) => <DrValue rating={row.domainRating} />,
    },
    {
      key: "actions",
      label: "",
      type: "number",
      render: (row) => (
        <div className="flex items-center justify-end gap-4 max-sm:gap-2">
          <ApplyLink row={row} />
          {checklist ? (
            <button
              type="button"
              aria-label={`Remove ${row.name} from My Launch List`}
              className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg"
              onClick={() => removeSaved(row.slug)}
            >
              <X aria-hidden className="size-4" />
            </button>
          ) : (
            <SaveDirectory row={row} />
          )}
        </div>
      ),
    },
  ];
  return (
    <>
      <DataTable
        className="[&_tbody_:is(td,th)]:align-middle max-sm:[&_:is(td,th)]:px-1.5 max-sm:[&_table]:text-[0.8125rem]"
        columns={columns}
        label={label}
        rowKey="slug"
        rows={rows}
      />
      <LaunchDrawer selected={selected} checklist={checklist} onClose={() => setSelected(null)} />
    </>
  );
}
