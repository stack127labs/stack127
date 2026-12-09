"use client";

import type { EChartsOption } from "echarts";
import { useEffect, useRef } from "react";
import { cx } from "./styles";

export type ChartSeries = { name: string; values: (number | null)[] };

type Props = {
  /** What the chart shows, in one sentence. Read by screen readers. */
  label: string;
  type: "line" | "area" | "bar" | "stacked-bar" | "donut";
  /** The x-axis labels (or slice names for a donut). */
  labels: string[];
  series: ChartSeries[];
  /** Formats values on the axis and in the tooltip. */
  format?: (value: number) => string;
  /** Height in px. */
  height?: number;
  /** Line charts: start the value axis near the data instead of at zero, so small changes in
   * big numbers show. Leave it off for bars, whose length must start at zero. */
  scaled?: boolean;
  /** Extra ECharts options, merged over the defaults, for anything not covered here. */
  option?: EChartsOption;
  className?: string;
};

/** Loads only the ECharts parts we use (line, bar, pie; SVG renderer), once per page. */
let loading: Promise<typeof import("echarts/core")> | null = null;
function loadECharts() {
  loading ??= Promise.all([
    import("echarts/core"),
    import("echarts/charts"),
    import("echarts/components"),
    import("echarts/renderers"),
  ]).then(([core, charts, components, renderers]) => {
    core.use([
      charts.LineChart,
      charts.BarChart,
      charts.PieChart,
      components.GridComponent,
      components.TooltipComponent,
      components.LegendComponent,
      renderers.SVGRenderer,
    ]);
    return core;
  });
  return loading;
}

const css = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function buildOption({
  type,
  labels,
  series,
  format = (v) => String(v),
  scaled,
  option,
}: Props): EChartsOption {
  const palette = [1, 2, 3, 4, 5, 6, 7].map((n) => css(`--data-${n}`));
  const text = css("--text-muted");
  const line = css("--border");
  const base: EChartsOption = {
    color: palette,
    animationDuration: 300,
    textStyle: { fontFamily: `${css("--font-inter")}, Inter, sans-serif`, color: text },
    tooltip: {
      trigger: type === "donut" ? "item" : "axis",
      backgroundColor: css("--surface"),
      borderColor: css("--border-strong"),
      textStyle: { color: css("--text"), fontSize: 12 },
      valueFormatter: (value) => (typeof value === "number" ? format(value) : String(value ?? "—")),
    },
    legend:
      series.length > 1 || type === "donut"
        ? {
            bottom: 0,
            icon: "roundRect",
            itemWidth: 10,
            itemHeight: 10,
            textStyle: { color: text },
          }
        : undefined,
  };

  if (type === "donut") {
    return {
      ...base,
      series: [
        {
          type: "pie",
          radius: ["55%", "80%"],
          center: ["50%", "45%"],
          label: { show: false },
          itemStyle: { borderColor: css("--bg"), borderWidth: 2 },
          data: labels.map((name, i) => ({ name, value: series[0]?.values[i] ?? 0 })),
        },
      ],
      ...option,
    };
  }

  return {
    ...base,
    grid: { left: 8, right: 8, top: 16, bottom: series.length > 1 ? 36 : 8, containLabel: true },
    xAxis: {
      type: "category",
      data: labels,
      boundaryGap: type === "bar" || type === "stacked-bar",
      axisLine: { lineStyle: { color: line } },
      axisTick: { show: false },
      axisLabel: { color: text },
    },
    yAxis: {
      type: "value",
      scale: Boolean(scaled),
      splitLine: { lineStyle: { color: line } },
      axisLabel: { color: text, formatter: (value: number) => format(value) },
    },
    series: series.map((s) => ({
      name: s.name,
      type: type === "bar" || type === "stacked-bar" ? "bar" : "line",
      data: s.values,
      stack: type === "stacked-bar" || (type === "area" && series.length > 1) ? "total" : undefined,
      smooth: type === "line" || type === "area" ? 0.25 : undefined,
      showSymbol: false,
      areaStyle: type === "area" ? { opacity: 0.18 } : undefined,
      barMaxWidth: 28,
      itemStyle: type.includes("bar")
        ? { borderRadius: type === "bar" ? [3, 3, 0, 0] : 0 }
        : undefined,
    })),
    ...option,
  } as EChartsOption;
}

/**
 * One chart component for line, area, bar, stacked bar and donut charts, drawn
 * with ECharts in the site's colors. Follows the theme and the width of its
 * column. ECharts loads only on pages that show a chart. The data is also in a
 * hidden table for screen readers and search engines.
 */
export function Chart(props: Props) {
  const {
    label,
    labels,
    series,
    format = (v: number) => String(v),
    height = 280,
    className,
  } = props;
  const box = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    (async () => {
      const echarts = await loadECharts();
      if (disposed || !box.current) return;
      const chart = echarts.init(box.current, undefined, { renderer: "svg" });
      const draw = () => chart.setOption(buildOption(latest.current), true);
      draw();
      const resize = new ResizeObserver(() => chart.resize());
      resize.observe(box.current);
      // Redraw in the new colors when the theme changes.
      const theme = new MutationObserver(draw);
      theme.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"],
      });
      cleanup = () => {
        resize.disconnect();
        theme.disconnect();
        chart.dispose();
      };
    })();
    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  // Redraw when anything that is drawn changes. An inline `format` or `option`
  // is new on every render, so define those outside the component (or memoize
  // them) to avoid redrawing on every parent render.
  useEffect(() => {
    if (!box.current) return;
    loadECharts().then((echarts) => {
      const chart = box.current && echarts.getInstanceByDom(box.current);
      chart?.setOption(buildOption(latest.current), true);
    });
  }, [labels, series, props.type, props.format, props.option]);

  return (
    <figure className={cx("m-0", className)}>
      <div aria-hidden className="w-full" ref={box} style={{ height }} />
      {/* A table ignores sr-only's 1px width, so the wrapper hides it. */}
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{props.type === "donut" ? "Part" : "Label"}</th>
              {series.map((s) => (
                <th key={s.name} scope="col">
                  {s.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {labels.map((name, i) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                {series.map((s) => (
                  <td key={s.name}>
                    {s.values[i] === null ? "Unknown" : format(s.values[i] as number)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
