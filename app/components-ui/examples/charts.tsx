"use client";

import { BarList, ColumnBars, StackBars } from "@/components/ui/bars";
import { Chart } from "@/components/ui/chart";
import { Heatmap } from "@/components/ui/heatmap";
import { Example } from "../gallery";

const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const compact = new Intl.NumberFormat("en-US", { notation: "compact" });

export function ChartsExamples() {
  return (
    <>
      <Example
        components={["Chart"]}
        note="One component for line, area, bar, stacked bar and donut charts, in the site's data colors. Follows the theme and the column width. The data is also in a hidden table for screen readers and search engines."
        source="components/ui/chart.tsx"
        title="Line and area"
        usage={`<Chart type="line" label="Sites per network, last 6 months" labels={months}
  series={[{ name: "Network A", values: [...] }]} format={compact.format} />`}
      >
        <div className="grid gap-8 lg:grid-cols-2">
          <Chart
            format={compact.format}
            label="Sites per network over the last six months"
            labels={months}
            series={[
              { name: "Network A", values: [1200, 1320, 1410, 1380, 1560, 1700] },
              { name: "Network B", values: [800, 860, 990, 1120, 1180, 1260] },
            ]}
            type="line"
          />
          <Chart
            format={compact.format}
            label="Monthly visitors over the last six months"
            labels={months}
            series={[{ name: "Visitors", values: [12000, 14800, 13900, 18200, 21000, 24500] }]}
            type="area"
          />
        </div>
      </Example>
      <Example components={["Chart"]} source="components/ui/chart.tsx" title="Bars and donut">
        <div className="grid gap-8 lg:grid-cols-3">
          <Chart
            label="New apps added per month"
            labels={months}
            series={[{ name: "New apps", values: [34, 41, 28, 52, 47, 60] }]}
            type="bar"
          />
          <Chart
            label="Sites by size per month"
            labels={months}
            series={[
              { name: "Small", values: [40, 42, 45, 44, 48, 50] },
              { name: "Medium", values: [22, 24, 23, 27, 29, 31] },
              { name: "Large", values: [8, 9, 9, 11, 12, 12] },
            ]}
            type="stacked-bar"
          />
          <Chart
            label="Apps by license"
            labels={["MIT", "Apache-2.0", "GPL-3.0", "AGPL-3.0", "Other"]}
            series={[{ name: "Apps", values: [420, 310, 180, 140, 90] }]}
            type="donut"
          />
        </div>
      </Example>
      <Example
        components={["BarList", "ColumnBars"]}
        note="Small bar charts drawn in HTML: in the page's HTML, no JavaScript, a few hundred bytes. BarList ranks a few shares (pass max={100} for shares of a whole; muted for rows like Other). ColumnBars shows a distribution in buckets; highlight marks one column, such as the median. Use Chart for time series and many points."
        source="components/ui/bars.tsx"
        title="Bar list and columns"
        usage={`<BarList rows={[{ label: "Food", value: 25, display: "25%" }, …]} />
<ColumnBars label="Sites by domain age" items={[{ label: "0–2 years", tick: "0–2", value: 4, display: "4%" }, …]} />`}
      >
        <div className="grid gap-8 lg:grid-cols-2">
          <BarList
            rows={[
              { label: "Food", value: 25, display: "25%" },
              { label: "Travel", value: 15, display: "15%" },
              { label: "Lifestyle", value: 10, display: "10%" },
              { label: "Home & DIY", value: 6, display: "6%" },
              { label: "Other", value: 35, display: "35%", muted: true },
            ]}
          />
          <ColumnBars
            items={[
              { label: "0–2 years", tick: "0–2", value: 4, display: "4%" },
              { label: "3–5 years", tick: "3–5", value: 10, display: "10%" },
              { label: "6–10 years", tick: "6–10", value: 41, display: "41%", highlight: true },
              { label: "11–15 years", tick: "11–15", value: 31, display: "31%" },
              { label: "16+ years", tick: "16+", value: 13, display: "13%" },
            ]}
            label="Sites by domain age"
          />
        </div>
      </Example>
      <Example
        components={["StackBars"]}
        note="Rows of one bar each, split into the same series, with one legend: what each group is made of. Every bar is its own 100%, so groups of different sizes compare by mix; the note under each label keeps the group's size in view. A muted series (Other) is grey. Shares of 10% or more are written inside. HTML, no JavaScript."
        source="components/ui/bars.tsx"
        title="Stacked bars"
        usage={`<StackBars label="Main ad network by traffic group" series={[{ label: "Raptive" }, …, { label: "Other", muted: true }]} rows={[{ label: "Top 100k", note: "77 sites", values: [52, 16, 1, 8] }, …]} />`}
      >
        <StackBars
          className="max-w-3xl"
          label="Main ad network of sites in each traffic group"
          rows={[
            { label: "Top 10k", note: "2 sites", values: [2, 0, 0, 0] },
            { label: "Top 100k", note: "77 sites", values: [52, 16, 1, 8] },
            { label: "Top 1M", note: "1,258 sites", values: [818, 340, 30, 70] },
            { label: "Not ranked", note: "5,454 sites", values: [1365, 1522, 1479, 1088] },
          ]}
          series={[
            { label: "Raptive" },
            { label: "Mediavine" },
            { label: "Ezoic" },
            { label: "Other", muted: true },
          ]}
        />
      </Example>
      <Example
        components={["Heatmap"]}
        note="A grid of numbers where stronger color means a bigger value, on one square-root scale for the whole grid so small values still show. A plain table: screen readers read it row by row; on phones it scrolls sideways with the row labels pinned. Null cells read as a dash."
        source="components/ui/heatmap.tsx"
        title="Heatmap"
        usage={`<Heatmap caption="Share of each niche's sites per network" corner="Niche" columns={[{ key: "adsense", label: "AdSense" }, …]} rows={[{ label: "Food", values: [34, 19, null] }, …]} />`}
      >
        <Heatmap
          caption="Share of each niche's sites that run each network, in percent"
          columns={[
            { key: "adsense", label: "AdSense" },
            { key: "mediavine", label: "Mediavine" },
            { key: "ezoic", label: "Ezoic" },
            { key: "raptive", label: "Raptive" },
          ]}
          corner="Niche"
          note="Numbers are % of the niche's sites."
          rows={[
            { label: "Tech", values: [84, 2, 6, 2] },
            { label: "Food", values: [34, 19, 16, 23] },
            { label: "Travel", values: [57, 17, 4, 6] },
            { label: "Gardening", values: [48, 17, 14, null] },
          ]}
        />
      </Example>
    </>
  );
}
