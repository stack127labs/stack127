"use client";

import { Chart } from "@/components/ui/chart";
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
    </>
  );
}
