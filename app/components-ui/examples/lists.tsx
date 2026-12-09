"use client";

import { useMemo, useState } from "react";
import { Box, Database, HardDrive, Server } from "@/components/icons";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { ChoiceGroup, Switch } from "@/components/ui/choices";
import { type Column, DataTable, type NameCell } from "@/components/ui/data-table";
import { DateTimeField } from "@/components/ui/date-time-field";
import { Dialog } from "@/components/ui/dialog";
import { FilterBar, type View } from "@/components/ui/filter-bar";
import { Pagination } from "@/components/ui/pagination";
import { RecordCard } from "@/components/ui/record-card";
import { Badge, DetailList } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import { Example } from "../gallery";

type App = {
  id: string;
  name: string;
  summary: string;
  category: string;
  stars: number | null;
  license: string;
  docker: boolean;
  icon: typeof Box;
};

const apps: App[] = [
  {
    id: "postbox",
    name: "Postbox",
    summary: "Postgres backups to any S3 bucket.",
    category: "Backups",
    stars: 4210,
    license: "MIT",
    docker: true,
    icon: Database,
  },
  {
    id: "harbor-lite",
    name: "Harbor Lite",
    summary: "A small container registry.",
    category: "Containers",
    stars: 18200,
    license: "Apache-2.0",
    docker: true,
    icon: Box,
  },
  {
    id: "diskwatch",
    name: "Diskwatch",
    summary: "SMART alerts for every drive.",
    category: "Monitoring",
    stars: null,
    license: "GPL-3.0",
    docker: false,
    icon: HardDrive,
  },
  {
    id: "nodekeeper",
    name: "Nodekeeper",
    summary: "Uptime checks with a status page.",
    category: "Monitoring",
    stars: 960,
    license: "AGPL-3.0",
    docker: true,
    icon: Server,
  },
];

const fmt = new Intl.NumberFormat("en-US");

export function ListsExamples() {
  const [query, setQuery] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const [dockerOnly, setDockerOnly] = useState(false);
  const [sort, setSort] = useState<string | null>("stars");
  const [view, setView] = useState<View>("cards");
  const [selected, setSelected] = useState<App | null>(null);

  const shown = useMemo(() => {
    const list = apps.filter(
      (app) =>
        (!query || `${app.name} ${app.summary}`.toLowerCase().includes(query.toLowerCase())) &&
        (!categories.length || categories.includes(app.category)) &&
        (!dockerOnly || app.docker),
    );
    return sort === "name"
      ? [...list].sort((a, b) => a.name.localeCompare(b.name))
      : [...list].sort((a, b) => (b.stars ?? -1) - (a.stars ?? -1));
  }, [query, categories, dockerOnly, sort]);

  const active = categories.length + (dockerOnly ? 1 : 0);

  const columns: Column<App>[] = [
    {
      key: "name",
      label: "App",
      type: "name",
      value: (app): NameCell => ({
        name: app.name,
        summary: app.summary,
        icon: <app.icon className="size-5 text-muted" />,
      }),
    },
    { key: "category", label: "Category", hideBelow: "md" },
    { key: "stars", label: "Stars", type: "number" },
  ];

  return (
    <>
      <Example
        components={["FilterBar"]}
        note="One bar for every directory: search, Filters (opens a drawer), sort, and the table/cards switch, with the count under it. Try it: the list below follows it."
        source="components/ui/filter-bar.tsx"
        title="Filter bar"
        usage={`<FilterBar search={<TextField … />} filters={…} activeFilters={2}
  sort={<Select hideLabel … />} count="4 apps" view={view} onViewChange={setView} />`}
      >
        <div className="flex flex-col gap-5">
          <FilterBar
            activeFilters={active}
            count={`${shown.length} of ${apps.length} apps`}
            filters={
              <>
                <ChoiceGroup
                  choices={["Backups", "Containers", "Monitoring"].map((c) => ({
                    value: c,
                    label: c,
                  }))}
                  label="Category"
                  look="chips"
                  multiple
                  onChange={(value) => setCategories(value as string[])}
                  value={categories}
                />
                <Switch
                  checked={dockerOnly}
                  label="Runs in Docker"
                  onChange={(event) => setDockerOnly(event.target.checked)}
                />
              </>
            }
            onClearFilters={() => {
              setCategories([]);
              setDockerOnly(false);
            }}
            onViewChange={setView}
            search={
              <TextField
                hideLabel
                label="Search apps"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search apps…"
                type="search"
                value={query}
              />
            }
            sort={
              <Select
                hideLabel
                label="Sort by"
                onChange={setSort}
                options={[
                  { value: "stars", label: "Most stars" },
                  { value: "name", label: "Name" },
                ]}
                value={sort}
              />
            }
            view={view}
          />
          {view === "table" ? (
            <DataTable columns={columns} label="Apps" rowKey={(app) => app.id} rows={shown} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {shown.map((app) => (
                <RecordCard
                  badges={app.docker ? <Badge>Docker</Badge> : null}
                  facts={[
                    { label: "Stars", value: app.stars === null ? "—" : fmt.format(app.stars) },
                    { label: "License", value: app.license },
                  ]}
                  icon={<app.icon />}
                  key={app.id}
                  name={app.name}
                  onSelect={() => setSelected(app)}
                  summary={app.summary}
                />
              ))}
            </div>
          )}
        </div>
      </Example>

      <Example
        components={["RecordCard", "Dialog"]}
        note="RecordCard is one record in the card view: links to its page (href) or opens its details (onSelect). Dialog is the details drawer; click a card above to open it."
        source="components/ui/record-card.tsx, dialog.tsx"
        title="Record cards and the details drawer"
        usage={`<RecordCard name="Postbox" summary="…" facts={[…]} onSelect={() => setSelected(app)} />
<Dialog open={open} onOpenChange={setOpen} title="Postbox">…</Dialog>`}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <RecordCard
            facts={[
              { label: "Stars", value: "4,210" },
              { label: "License", value: "MIT" },
            ]}
            href="#"
            icon={<Database />}
            name="Links to a page"
            summary="With href the whole card is a link."
          />
          <RecordCard
            badges={<Badge tone="accent">New</Badge>}
            icon={<Box />}
            name="Opens details"
            onSelect={() => setSelected(apps[1])}
            summary="With onSelect it opens the drawer."
          />
          <RecordCard name="Plain" summary="Without either it is just a card." />
        </div>
        <Dialog
          description={selected?.summary}
          footer={
            <>
              <ActionButton kind="share" size="md" />
              <Button onClick={() => setSelected(null)} variant="primary">
                Done
              </Button>
            </>
          }
          onOpenChange={(open) => !open && setSelected(null)}
          open={selected !== null}
          title={selected?.name ?? ""}
        >
          {selected ? (
            <div className="flex flex-col gap-6">
              <DetailList
                items={[
                  { label: "Category", value: selected.category },
                  {
                    label: "Stars",
                    value: selected.stars === null ? "Unknown" : fmt.format(selected.stars),
                  },
                  { label: "License", value: selected.license },
                  { label: "Docker", value: selected.docker ? "Yes" : "No" },
                ]}
              />
              {/* A dropdown inside a dialog opens inside it, and may run past its edge. */}
              <DateTimeField label="Remind me on" />
            </div>
          ) : null}
        </Dialog>
      </Example>

      <Example
        components={["Pagination"]}
        note="Real links for long lists, so search engines can follow them. The first, last and nearby pages show; the rest fold into …"
        source="components/ui/pagination.tsx"
        title="Page links"
        usage={`<Pagination page={4} totalPages={12} href={(p) => (p === 1 ? "/apps" : \`/apps?page=\${p}\`)} />`}
      >
        <Pagination href={(p) => `/components-ui/lists?page=${p}`} page={4} totalPages={12} />
      </Example>
    </>
  );
}
