"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChoiceGroup, Switch } from "@/components/ui/choices";
import { CodeBlock } from "@/components/ui/code-block";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { NumberField } from "@/components/ui/number-field";
import { RepeatableList } from "@/components/ui/repeatable-list";
import { Stats, StatusDot } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { Tabs } from "@/components/ui/tabs";
import { TextField } from "@/components/ui/text-field";
import {
  buildSnapraidMergerfsPlan,
  formatPlanBytes,
  type MergerfsPolicy,
  type SnapraidBlocksize,
  type SnapraidMergerfsReady,
} from "@/lib/storage/snapraid-mergerfs";

type Disk = { id: string; path: string; size: string };

type Shown =
  | { kind: "error"; messages: string[] }
  | { kind: "result"; plan: SnapraidMergerfsReady };

const POLICIES: { value: MergerfsPolicy; label: string }[] = [
  { value: "balanced", label: "epmfs (keep folders together)" },
  { value: "most-free", label: "mfs (most free space)" },
];

const SAMPLE = {
  parity: [{ path: "/mnt/parity1", size: "16" }],
  data: [
    { path: "/mnt/disk1", size: "16" },
    { path: "/mnt/disk2", size: "12" },
    { path: "/mnt/disk3", size: "8" },
  ],
  poolPath: "/mnt/storage",
  copies: "3",
};

let nextDiskId = 0;
const newDisk = (path = "", size = ""): Disk => {
  nextDiskId += 1;
  return { id: `disk-${nextDiskId}`, path, size };
};

function fieldLabel(field: string) {
  const [group, index] = field.split(".");
  const n = Number(index) + 1;
  if (group === "data" && index !== undefined) return `Data disk ${n}`;
  if (group === "parity" && index !== undefined) return `Parity disk ${n}`;
  if (group === "content" && index !== undefined) return `Content file ${n}`;
  if (group === "data") return "Data disks";
  if (group === "parity") return "Parity disks";
  if (group === "content") return "Content copies";
  if (group === "poolPath") return "Pool path";
  return "Plan";
}

/** First content file on the OS disk, the rest on data disks, so losing one disk never loses them all. */
function contentPaths(copies: number, data: Disk[]) {
  const paths = ["/var/snapraid.content"];
  for (const disk of data.slice(0, Math.max(0, copies - 1))) {
    const root = disk.path.trim().replace(/\/+$/, "");
    paths.push(`${root}/.snapraid.content`);
  }
  return paths;
}

function runPlan(input: {
  parity: Disk[];
  data: Disk[];
  poolPath: string;
  policy: MergerfsPolicy;
  blocksize: SnapraidBlocksize;
  excludes: boolean;
  copies: string;
}): Shown {
  const defaultCopies = Math.min(input.parity.length + 2, input.data.length + 1);
  const copiesText = input.copies.trim();
  const copies = copiesText === "" ? defaultCopies : Number(copiesText);
  if (!Number.isInteger(copies) || copies < 2 || copies > 12) {
    return { kind: "error", messages: ["Content copies: use a whole number from 2 to 12."] };
  }
  if (copies - 1 > input.data.length) {
    return {
      kind: "error",
      messages: [
        `Content copies: ${copies} copies need ${copies - 1} data disks plus the OS disk.`,
      ],
    };
  }
  const toRow = (disk: Disk) => ({
    path: disk.path.trim(),
    capacity: disk.size.trim(),
    unit: "TB" as const,
  });
  const plan = buildSnapraidMergerfsPlan({
    data: input.data.map(toRow),
    parity: input.parity.map(toRow),
    content: contentPaths(copies, input.data),
    poolPath: input.poolPath.trim(),
    policy: input.policy,
    blocksize: input.blocksize,
    standardExcludes: input.excludes,
  });
  if (plan.status !== "ready") {
    const messages = [
      ...new Set(plan.issues.map((issue) => `${fieldLabel(issue.field)}: ${issue.message}`)),
    ];
    return { kind: "error", messages };
  }
  return { kind: "result", plan };
}

export function SnapraidMergerfsPlannerClient() {
  const [parity, setParity] = useState<Disk[]>([newDisk()]);
  const [data, setData] = useState<Disk[]>([newDisk(), newDisk()]);
  const [policy, setPolicy] = useState<MergerfsPolicy>("balanced");
  const [poolPath, setPoolPath] = useState("");
  const [blocksize, setBlocksize] = useState<SnapraidBlocksize>(256);
  const [copies, setCopies] = useState("");
  const [excludes, setExcludes] = useState(true);
  const [shown, setShown] = useState<Shown | null>(null);
  const [stale, setStale] = useState(false);

  const dirty =
    [...parity, ...data].some((disk) => disk.path.trim() || disk.size.trim()) ||
    parity.length > 1 ||
    data.length > 2 ||
    poolPath.trim() !== "" ||
    copies.trim() !== "";

  function markStale() {
    if (shown) setStale(true);
  }

  function generate(overrides?: {
    parity: Disk[];
    data: Disk[];
    poolPath: string;
    copies: string;
    policy: MergerfsPolicy;
  }) {
    setShown(
      runPlan({
        parity: overrides?.parity ?? parity,
        data: overrides?.data ?? data,
        poolPath: overrides?.poolPath ?? poolPath,
        policy: overrides?.policy ?? policy,
        blocksize,
        excludes,
        copies: overrides?.copies ?? copies,
      }),
    );
    setStale(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    generate();
  }

  function trySample() {
    const nextParity = SAMPLE.parity.map((row) => newDisk(row.path, row.size));
    const nextData = SAMPLE.data.map((row) => newDisk(row.path, row.size));
    setParity(nextParity);
    setData(nextData);
    setPoolPath(SAMPLE.poolPath);
    setCopies(SAMPLE.copies);
    setPolicy("balanced");
    generate({
      parity: nextParity,
      data: nextData,
      poolPath: SAMPLE.poolPath,
      copies: SAMPLE.copies,
      policy: "balanced",
    });
  }

  function reset() {
    setParity([newDisk()]);
    setData([newDisk(), newDisk()]);
    setPolicy("balanced");
    setPoolPath("");
    setBlocksize(256);
    setCopies("");
    setExcludes(true);
    setShown(null);
    setStale(false);
  }

  const diskRow = (label: string, placeholder: string) =>
    function DiskRow(disk: Disk, index: number, update: (disk: Disk) => void) {
      return (
        <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-2">
          <TextField
            autoCapitalize="off"
            autoComplete="off"
            label={`${label} ${index + 1}`}
            onChange={(event) => update({ ...disk, path: event.target.value })}
            placeholder={`${placeholder}${index + 1}`}
            spellCheck={false}
            value={disk.path}
          />
          <NumberField
            label="Size"
            onChange={(event) => update({ ...disk, size: event.target.value })}
            placeholder="12"
            unit="TB"
            value={disk.size}
          />
        </div>
      );
    };

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[18.5rem_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-4 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={handleSubmit}
      >
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-fg">Parity disks</span>
          <RepeatableList
            addLabel="Add parity"
            itemKey={(disk) => disk.id}
            items={parity}
            label="Parity disks"
            max={3}
            min={1}
            newItem={() => newDisk()}
            onChange={(next) => {
              setParity(next);
              markStale();
            }}
            renderItem={diskRow("Parity", "/mnt/parity")}
          />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-fg">Data disks ({data.length})</span>
          <RepeatableList
            addLabel="Add disk"
            itemKey={(disk) => disk.id}
            items={data}
            label="Data disks"
            max={42}
            min={2}
            newItem={() => newDisk()}
            onChange={(next) => {
              setData(next);
              markStale();
            }}
            renderItem={diskRow("Disk", "/mnt/disk")}
          />
        </div>

        <Select
          label="mergerfs policy"
          onChange={(value) => {
            if (value === "balanced" || value === "most-free") {
              setPolicy(value);
              markStale();
            }
          }}
          options={POLICIES}
          value={policy}
        />

        <TextField
          autoCapitalize="off"
          autoComplete="off"
          label="Pool path"
          onChange={(event) => {
            setPoolPath(event.target.value);
            markStale();
          }}
          placeholder="/mnt/storage"
          spellCheck={false}
          value={poolPath}
        />

        <Disclosure title="Blocksize, content & excludes">
          <div className="flex flex-col gap-3">
            <ChoiceGroup
              choices={[
                { value: "256", label: "256" },
                { value: "512", label: "512" },
                { value: "1024", label: "1024" },
              ]}
              hint="KiB. 256 is SnapRAID's default."
              label="Blocksize"
              look="segmented"
              onChange={(value) => {
                const next = Number(value);
                if (next === 256 || next === 512 || next === 1024) {
                  setBlocksize(next);
                  markStale();
                }
              }}
              value={String(blocksize)}
            />
            <NumberField
              hint="Needs at least one more than your parity disks."
              label="Content copies"
              onChange={(event) => {
                setCopies(event.target.value);
                markStale();
              }}
              placeholder={String(Math.min(parity.length + 2, data.length + 1))}
              value={copies}
            />
            <Switch
              checked={excludes}
              label="Standard excludes"
              onChange={(event) => {
                setExcludes(event.target.checked);
                markStale();
              }}
            />
          </div>
        </Disclosure>

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Generate config
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="SnapRAID and mergerfs plan" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Disks changed. Click Generate config to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={trySample} size="sm" variant="secondary">
                  Try 1 parity + 3 data disks
                </Button>
              }
              description="Checks parity size and content copies, then writes snapraid.conf and the mergerfs fstab line for you."
              title="Add parity and data disks to plan a pool"
            />
          </div>
        ) : shown.kind === "error" ? (
          <div className="flex flex-col gap-2">
            {shown.messages.slice(0, 6).map((message) => (
              <StatusMessage key={message} tone="danger">
                {message}
              </StatusMessage>
            ))}
          </div>
        ) : (
          <SnapraidResult plan={shown.plan} stale={stale} />
        )}
      </section>
    </div>
  );
}

function SnapraidResult({ plan, stale }: { plan: SnapraidMergerfsReady; stale: boolean }) {
  const contentCount = plan.normalized.content.length;
  return (
    <div className={cx("flex flex-col gap-5 transition-opacity", stale && "opacity-60")}>
      <Stats
        items={[
          {
            label: "Usable data",
            value: (
              <span className="text-accent-text">{formatPlanBytes(plan.dataTotalBytes, "TB")}</span>
            ),
            note: formatPlanBytes(plan.dataTotalBytes, "TiB"),
          },
          {
            label: "Parity",
            value: formatPlanBytes(plan.parityTotalBytes, "TB"),
            note: `${plan.parityCount}-disk fault`,
          },
          {
            label: "Content copies",
            value: (
              <span className="text-success">{`${contentCount} / ${plan.contentMinimum} min`}</span>
            ),
            note: "On separate disks",
          },
        ]}
      />

      <ul aria-label="Safety audit" className="flex flex-wrap gap-x-5 gap-y-1.5">
        <li>
          <StatusDot tone="success">Parity ≥ largest data disk</StatusDot>
        </li>
        <li>
          <StatusDot tone="success">{plan.normalized.data.length} separate branches</StatusDot>
        </li>
        <li>
          <StatusDot tone="success">{contentCount} content files</StatusDot>
        </li>
        <li>
          <StatusDot tone={plan.input.standardExcludes ? "success" : "neutral"}>
            {plan.input.standardExcludes ? "Excludes set" : "No excludes"}
          </StatusDot>
        </li>
        <li>
          <StatusDot muted tone="neutral">
            Check mounts on the host
          </StatusDot>
        </li>
      </ul>

      <Tabs
        items={[
          {
            id: "snapraid",
            label: "/etc/snapraid.conf",
            content: (
              <CodeBlock code={plan.snapraidConfig} language="conf" title="/etc/snapraid.conf" />
            ),
          },
          {
            id: "fstab",
            label: "/etc/fstab",
            content: <CodeBlock code={plan.fstabLine} language="fstab" title="/etc/fstab" wrap />,
          },
        ]}
        label="Generated config files"
      />
    </div>
  );
}
