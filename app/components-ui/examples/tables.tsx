"use client";

import { Box, Database, HardDrive, Server } from "@/components/icons";
import { Prose, ProseTable } from "@/components/ui/content";
import { type Column, DataTable, type NameCell } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/results";
import { Example } from "../gallery";

type App = {
  name: NameCell;
  category: string;
  stars: number | null;
  license: string;
  site: { label: string; href: string };
};

const apps: App[] = [
  {
    name: {
      name: "Postbox",
      icon: <Database aria-hidden className="size-5 text-muted" />,
      summary: "Postgres backups to any S3 bucket.",
      badge: <Badge tone="accent">New</Badge>,
    },
    category: "Backups",
    stars: 4210,
    license: "MIT",
    site: { label: "postbox.example", href: "https://example.com" },
  },
  {
    name: {
      name: "Harbor Lite",
      icon: <Box aria-hidden className="size-5 text-muted" />,
      summary: "A small container registry.",
    },
    category: "Containers",
    stars: 18200,
    license: "Apache-2.0",
    site: { label: "harbor.example", href: "https://example.com" },
  },
  {
    name: {
      name: "Diskwatch",
      icon: <HardDrive aria-hidden className="size-5 text-muted" />,
      summary: "SMART alerts for every drive.",
    },
    category: "Monitoring",
    stars: null,
    license: "GPL-3.0",
    site: { label: "diskwatch.example", href: "https://example.com" },
  },
  {
    name: {
      name: "Nodekeeper",
      icon: <Server aria-hidden className="size-5 text-muted" />,
      summary: "Uptime checks with a status page.",
    },
    category: "Monitoring",
    stars: 960,
    license: "AGPL-3.0",
    site: { label: "nodekeeper.example", href: "https://example.com" },
  },
];

const appColumns: Column<App>[] = [
  { key: "name", label: "App", type: "name", sortable: true },
  { key: "category", label: "Category", sortable: true, hideBelow: "md" },
  { key: "stars", label: "Stars", type: "number", sortable: true },
  { key: "license", label: "License", hideBelow: "sm" },
  { key: "site", label: "Website", type: "link", hideBelow: "lg" },
];

type Niche = { niche: string; sites: number; share: number };
const niches: Niche[] = [
  { niche: "Food and recipes", sites: 3120, share: 0.25 },
  { niche: "Travel", sites: 1984, share: 0.159 },
  { niche: "Personal finance", sites: 1410, share: 0.113 },
  { niche: "Parenting", sites: 860, share: 0.069 },
  { niche: "Gardening", sites: 212, share: 0.017 },
];

const nicheColumns: Column<Niche>[] = [
  { key: "niche", label: "Niche", sortable: true },
  { key: "sites", label: "Sites", type: "number", sortable: true },
  { key: "share", label: "Share", type: "share", sortable: true },
];

export function TablesExamples() {
  return (
    <>
      <Example
        components={["DataTable"]}
        note="A directory table: name cells with icon, summary and badge; number and link cells; a missing value shows a dash. Click a header to sort. Some columns hide on small screens."
        source="components/ui/data-table.tsx"
        title="Directory table"
        usage={`const columns: Column<App>[] = [
  { key: "name", label: "App", type: "name", sortable: true },
  { key: "stars", label: "Stars", type: "number", sortable: true },
  { key: "site", label: "Website", type: "link", hideBelow: "lg" },
];

<DataTable label="Apps" columns={columns} rows={apps} rowKey={(app) => app.name.name} />`}
      >
        <DataTable
          columns={appColumns}
          defaultSort={{ key: "stars", direction: "desc" }}
          label="Apps"
          rowKey={(app) => app.name.name}
          rows={apps}
        />
      </Example>

      <Example
        components={["DataTable"]}
        note="Share cells draw a small bar against the largest share, plus the percent. The same table the niches and networks lists use."
        source="components/ui/data-table.tsx"
        title="Shares"
      >
        <DataTable
          columns={nicheColumns}
          defaultSort={{ key: "sites", direction: "desc" }}
          label="Niches"
          rowKey={(row) => row.niche}
          rows={niches}
        />
      </Example>

      <Example
        components={["Prose"]}
        note="Tables written in Markdown get the same look inside Prose. MDX maps them to ProseTable (proseComponents), so a wide table scrolls sideways inside the column."
        source="components/ui/content.tsx (ProseTable), app/globals.css (.prose table)"
        title="Markdown table"
      >
        <Prose>
          <ProseTable>
            <thead>
              <tr>
                <th>Level</th>
                <th>Disks lost</th>
                <th>Usable</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>RAIDZ1</td>
                <td>1</td>
                <td>n − 1</td>
              </tr>
              <tr>
                <td>RAIDZ2</td>
                <td>2</td>
                <td>n − 2</td>
              </tr>
              <tr>
                <td>RAIDZ3</td>
                <td>3</td>
                <td>n − 3</td>
              </tr>
            </tbody>
          </ProseTable>
        </Prose>
      </Example>
    </>
  );
}
