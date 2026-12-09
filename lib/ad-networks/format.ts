// Number words shared by the ad network pages. Same rules as stack127.

/** 123355 → "123,355". */
export const formatCount = (value: number) => value.toLocaleString("en-US");

/** Whole percents, except near the ends: never "0%" or "100%" for a value that isn't. */
export function formatPercent(value: number) {
  if (value > 0 && value < 1) return "<1%";
  if (value >= 99.5 && value < 100) return `${Math.min(99.9, Math.floor(value * 10) / 10)}%`;
  return `${Math.round(value)}%`;
}

/** The short names charts use where space is tight: "AdSense", "Journey". */
export function shortNetworkName(name: string) {
  return name.replace(/^Google /, "").replace(/ by Mediavine$/, "");
}
