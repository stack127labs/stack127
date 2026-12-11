"use client";

import { BarList, ColumnBars, SplitBars, StackBars, WaterfallBars } from "@/components/ui/bars";
import { Chart } from "@/components/ui/chart";
import { Scatter } from "@/components/ui/scatter";
import { SwitchViews } from "@/components/ui/switch-views";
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
        note="Small bar charts drawn in HTML: in the page's HTML, no JavaScript, a few hundred bytes. BarList ranks a few shares, with a thin bar under each label (look=line, the default) or a bar filling the row (look=fill). Pass max={100} for shares of a whole, or the same max to lists side by side; muted for rows like Other. ColumnBars shows a distribution in buckets; highlight marks one column, such as the median. Use Chart for time series and many points."
        source="components/ui/bars.tsx"
        title="Bar list and columns"
        usage={`<BarList rows={[{ label: "Food", value: 25, display: "25%" }, …]} />
<BarList look="fill" rows={…} />
<ColumnBars label="Sites by domain age" items={[{ label: "0–2 years", tick: "0–2", value: 4, display: "4%" }, …]} />`}
      >
        <div className="grid gap-8 lg:grid-cols-3">
          <BarList
            rows={[
              { label: "Food", value: 25, display: "25%" },
              { label: "Travel", value: 15, display: "15%" },
              { label: "Lifestyle", value: 10, display: "10%" },
              { label: "Home & DIY", value: 6, display: "6%" },
              { label: "Other", value: 35, display: "35%", muted: true },
            ]}
          />
          <BarList
            look="fill"
            rows={[
              { label: "/ad-networks", value: 1962, display: "1,962" },
              { label: "/dns-lookup", value: 760, display: "760" },
              { label: "/", value: 483, display: "483" },
              { label: "/self-host-apps", value: 174, display: "174" },
              { label: "/domain-tools", value: 84, display: "84" },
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
        components={["ColumnBars"]}
        note="The dense look fits many columns, such as one per year: no numbers above the columns, a tick only where you set one, a card on hover, and a dashed reference line such as the average. Every column is still a sentence in the HTML."
        source="components/ui/bars.tsx"
        title="Many columns"
        usage={`<ColumnBars look="dense" max={60} reference={{ value: 36, label: "All sites 36%" }} items={[{ label: "Registered 2020", tick: "2020", value: 25, display: "25% managed", details: ["2,624 of 10,367 sites"] }, …]} />`}
      >
        <ColumnBars
          className="max-w-3xl"
          height={140}
          items={[48, 44, 47, 42, 38, 35, 30, 25, 24, 28, 27, 37, 36].map((value, index) => ({
            label: `Registered ${2014 + index}`,
            tick: (2014 + index) % 5 === 0 ? String(2014 + index) : undefined,
            value,
            display: `${value}% managed`,
            highlight: value < 36,
          }))}
          label="Share of sites with a manager, by the year their domain was registered"
          look="dense"
          max={60}
          reference={{ value: 36, label: "All sites 36%" }}
        />
      </Example>
      <Example
        components={["SplitBars"]}
        note="Two bars per row, back to back from a middle line: what went out on the left, what came in on the right, on one scale. The number on the right is usually the net change. HTML, no JavaScript."
        source="components/ui/bars.tsx"
        title="Back-to-back bars"
        usage={`<SplitBars label="Sites that left and joined each network" series={["Left", "Joined"]} rows={[{ label: "Network A", left: 86, right: 101, display: "+15" }, …]} />`}
      >
        <SplitBars
          className="max-w-xl"
          label="Sites that left and joined each network in the last 30 days"
          rows={[
            { label: "Network A", left: 399, right: 115, display: "-284" },
            { label: "Network B", left: 86, right: 101, display: "+15" },
            { label: "Network C", left: 31, right: 45, display: "+14" },
            { label: "Network D", left: 29, right: 27, display: "-2" },
          ]}
          series={["Left", "Joined"]}
        />
      </Example>
      <Example
        components={["WaterfallBars"]}
        note="Floating bridge bars drawn in pure HTML: Start -> additions -> reductions -> End. Every bar stays readable in HTML."
        source="components/ui/bars.tsx"
        title="Waterfall bridge"
        usage={`<WaterfallBars label="MRR bridge" items={[{ label: "Start", value: 50000, display: "$50K", kind: "total" }, …]} />`}
      >
        <WaterfallBars
          className="max-w-2xl"
          items={[
            { label: "Starting MRR", tick: "Start", value: 50000, display: "$50K", kind: "total" },
            { label: "New MRR", tick: "New", value: 8500, display: "+$8.5K", kind: "positive" },
            {
              label: "Expansion MRR",
              tick: "Expand",
              value: 3200,
              display: "+$3.2K",
              kind: "positive",
            },
            {
              label: "Contraction MRR",
              tick: "Contr.",
              value: -900,
              display: "-$0.9K",
              kind: "negative",
            },
            {
              label: "Churned MRR",
              tick: "Churn",
              value: -2400,
              display: "-$2.4K",
              kind: "negative",
            },
            {
              label: "Ending MRR",
              tick: "End",
              value: 58400,
              display: "$58.4K",
              kind: "total",
              highlight: true,
            },
          ]}
          label="Monthly Recurring Revenue bridge from $50K to $58.4K"
        />
      </Example>
      <Example
        components={["Scatter"]}
        note="Bubbles placed by two numbers and sized by a third, with a few names written beside them and a card on hover or keyboard focus. Names pick a side that stays off other bubbles. Every point is a sentence in the HTML. Show the same data as a list on phones."
        source="components/ui/scatter.tsx"
        title="Bubble scatter"
        usage={`<Scatter label="…" xMax={30} yMax={80} xTicks={…} yTicks={…} xTitle="Median domain age" yTitle="Median DR" points={[{ key: "a", name: "Network A", x: 10.4, y: 32, size: 8465, labelled: true, details: ["10.4 years old", "DR 32"] }, …]} />`}
      >
        <Scatter
          className="max-w-3xl"
          corners={{ low: "Starter", high: "Established" }}
          height={260}
          label="Median domain age and Domain Rating of each network's sites"
          points={[
            { key: "a", name: "Network A", x: 4.3, y: 7, size: 6666, labelled: true },
            { key: "b", name: "Network B", x: 10.4, y: 32, size: 8465, labelled: true },
            { key: "c", name: "Network C", x: 11.5, y: 38, size: 6916, labelled: true },
            { key: "d", name: "Network D", x: 18.9, y: 63, size: 511, labelled: true },
            { key: "e", name: "Network E", x: 13.7, y: 44, size: 1149 },
          ].map((point) => ({
            ...point,
            details: [
              `${point.x} years old`,
              `DR ${point.y}`,
              `${point.size.toLocaleString("en-US")} sites`,
            ],
          }))}
          xMax={25}
          xTicks={[0, 5, 10, 15, 20, 25].map((value) => ({ value, label: `${value}y` }))}
          xTitle="Median domain age"
          yMax={80}
          yTicks={[0, 20, 40, 60, 80].map((value) => ({ value, label: String(value) }))}
          yTitle="Median DR"
        />
      </Example>
      <Example
        components={["SwitchViews"]}
        note="A small segmented switch over two to four views of the same thing. Every view stays in the page's HTML, so search engines and agents read all of them; the switch only hides the others."
        source="components/ui/switch-views.tsx"
        title="Switch between views"
        usage={`<SwitchViews label="Show pairs" views={[{ value: "all", label: "All pairs", content: <BarList … /> }, { value: "no-adsense", label: "Without AdSense", content: <BarList … /> }]} />`}
      >
        <SwitchViews
          className="max-w-md"
          label="Show pairs"
          views={[
            {
              value: "all",
              label: "All pairs",
              content: (
                <BarList
                  rows={[
                    { label: "Network A + AdSense", value: 2293, display: "2,293" },
                    { label: "AdSense + Network B", value: 830, display: "830" },
                  ]}
                />
              ),
            },
            {
              value: "other",
              label: "Without AdSense",
              content: (
                <BarList
                  rows={[
                    { label: "Network C + Network D", value: 53, display: "53" },
                    { label: "Network E + Network F", value: 46, display: "46" },
                  ]}
                />
              ),
            },
          ]}
        />
      </Example>
    </>
  );
}
