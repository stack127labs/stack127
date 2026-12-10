import Link from "next/link";
import { cx } from "./styles";

export type ScatterPoint = {
  key: string;
  name: string;
  x: number;
  y: number;
  /** Sets the bubble's area, such as a count of sites. */
  size: number;
  href?: string;
  /** Lines under the name in the hover card, such as "DR 38" or "11.5 years". */
  details: string[];
  /** Writes the name next to the bubble. Pick a few that tell the story; the rest show on hover. */
  labelled?: boolean;
};

/**
 * A bubble scatter drawn in HTML: bubbles placed by x and y, sized by `size`, with a few names
 * written beside them and a small card with each point's numbers on hover. Every point is a link
 * or text in the page's HTML, so crawlers read all of it. Use it for a few dozen points; on phones,
 * show the same data as a list instead, since a scatter gets cramped.
 */
export function Scatter({
  label,
  points,
  xMax,
  yMax,
  xTicks,
  yTicks,
  xTitle,
  yTitle,
  corners,
  height = 380,
  className,
}: {
  /** What the chart shows, in one sentence. Read by screen readers. */
  label: string;
  points: ScatterPoint[];
  xMax: number;
  yMax: number;
  xTicks: { value: number; label: string }[];
  yTicks: { value: number; label: string }[];
  xTitle: string;
  yTitle: string;
  /** Quiet words in the bottom-left and top-right corners, such as "Starter" and "Established". */
  corners?: { low: string; high: string };
  height?: number;
  className?: string;
}) {
  const left = (x: number) => `${(Math.min(x, xMax) / xMax) * 100}%`;
  const bottom = (y: number) => `${(Math.min(y, yMax) / yMax) * 100}%`;
  const biggest = Math.max(1, ...points.map((point) => point.size));
  const diameter = (size: number) => 8 + Math.sqrt(size / biggest) * 30;

  const side = placeLabels(points, { xMax, yMax, height, diameter });

  return (
    <figure className={cx("m-0", className)}>
      <figcaption className="sr-only">{label}</figcaption>
      <div className="relative mb-12 ml-8" style={{ height }}>
        {yTicks.map((tick) => (
          <div
            aria-hidden
            className="absolute inset-x-0 border-t border-line"
            key={tick.value}
            style={{ bottom: bottom(tick.value) }}
          >
            <span className="tabular absolute -left-8 w-6 -translate-y-1/2 text-right font-mono text-[0.6875rem] text-faint">
              {tick.label}
            </span>
          </div>
        ))}
        {xTicks.map((tick) => (
          <span
            aria-hidden
            className="tabular absolute -bottom-6 -translate-x-1/2 font-mono text-[0.6875rem] text-faint"
            key={tick.value}
            style={{ left: left(tick.value) }}
          >
            {tick.label}
          </span>
        ))}
        <span aria-hidden className="absolute top-1 left-2 text-xs text-muted">
          ↑ {yTitle}
        </span>
        <span aria-hidden className="absolute right-0 -bottom-11 text-xs text-muted">
          {xTitle} →
        </span>
        {corners ? (
          <>
            <span aria-hidden className="absolute bottom-2 left-2 text-xs font-semibold text-faint">
              {corners.low}
            </span>
            <span aria-hidden className="absolute top-1 right-2 text-xs font-semibold text-faint">
              {corners.high}
            </span>
          </>
        ) : null}

        <ul>
          {points.map((point) => {
            const size = diameter(point.size);
            const name = point.href ? (
              <Link
                className="hover:underline hover:underline-offset-3"
                href={point.href}
                prefetch={false}
              >
                {point.name}
              </Link>
            ) : (
              point.name
            );
            return (
              <li
                className="group absolute -translate-x-1/2 translate-y-1/2 hover:z-20"
                key={point.key}
                style={{ left: left(point.x), bottom: bottom(point.y) }}
              >
                <span
                  aria-hidden
                  className="block rounded-full border border-accent-text bg-accent-text/25 transition-colors group-hover:bg-accent-text/60"
                  style={{ width: size, height: size }}
                />
                <span
                  className={cx(
                    "absolute text-xs whitespace-nowrap text-fg",
                    sideClass[side.get(point.key) ?? "right"],
                    point.labelled ? "" : "sr-only",
                  )}
                >
                  {name}
                  <span className="sr-only">: {point.details.join(", ")}</span>
                </span>
                <span
                  aria-hidden
                  className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 flex-col gap-0.5 whitespace-nowrap rounded-md border border-line bg-surface px-2.5 py-2 text-xs shadow-float group-focus-within:flex group-hover:flex"
                >
                  <span className="font-medium text-fg">{point.name}</span>
                  {point.details.map((detail) => (
                    <span className="tabular font-mono text-muted" key={detail}>
                      {detail}
                    </span>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </figure>
  );
}

type Side = "right" | "left" | "above" | "below";

const sideClass: Record<Side, string> = {
  right: "top-1/2 left-full ml-1 -translate-y-1/2",
  left: "top-1/2 right-full mr-1 -translate-y-1/2",
  above: "bottom-full left-1/2 -translate-x-1/2",
  below: "top-full left-1/2 -translate-x-1/2",
};

type Box = { left: number; top: number; right: number; bottom: number };

const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/**
 * Picks a side for each written name so names stay off other bubbles and other names. It works on
 * a guessed chart width, since the server can't measure the page; close enough at desktop widths.
 */
function placeLabels(
  points: ScatterPoint[],
  {
    xMax,
    yMax,
    height,
    diameter,
  }: { xMax: number; yMax: number; height: number; diameter: (size: number) => number },
) {
  const width = 860;
  const center = (point: ScatterPoint) => ({
    x: (Math.min(point.x, xMax) / xMax) * width,
    y: (1 - Math.min(point.y, yMax) / yMax) * height,
    r: diameter(point.size) / 2,
  });
  const bubbles = new Map(
    points.map((point) => {
      const { x, y, r } = center(point);
      return [point.key, { left: x - r, top: y - r, right: x + r, bottom: y + r }];
    }),
  );
  const placed: Box[] = [];
  const side = new Map<string, Side>();
  const named = points.filter((point) => point.labelled).sort((a, b) => b.size - a.size);
  for (const point of named) {
    const { x, y, r } = center(point);
    const w = point.name.length * 6.6;
    const options: [Side, Box][] = [
      ["right", { left: x + r + 4, top: y - 8, right: x + r + 4 + w, bottom: y + 8 }],
      ["left", { left: x - r - 4 - w, top: y - 8, right: x - r - 4, bottom: y + 8 }],
      ["above", { left: x - w / 2, top: y - r - 16, right: x + w / 2, bottom: y - r }],
      ["below", { left: x - w / 2, top: y + r, right: x + w / 2, bottom: y + r + 16 }],
    ];
    const cost = ([, box]: [Side, Box]) => {
      const outside = box.left < 0 || box.right > width || box.top < 0 || box.bottom > height;
      let total = outside ? 10_000 : 0;
      for (const [key, bubble] of bubbles) if (key !== point.key) total += overlap(box, bubble);
      for (const other of placed) total += overlap(box, other) * 2;
      return total;
    };
    const best = options.reduce((a, b) => (cost(b) < cost(a) ? b : a));
    side.set(point.key, best[0]);
    placed.push(best[1]);
  }
  return side;
}
