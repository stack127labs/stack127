// Page text stored in stack127's registry can hold [year] and [month]. They are filled in when
// the page is built, never in the stored value. Same rules as stack127's lib/current-text.mjs.

/** Only editorial text, never paths, identifiers, dates or URLs. */
const textFields = new Set([
  "title",
  "meta_title",
  "meta_description",
  "label",
  "card_name",
  "card_description",
]);

/** "[year]" becomes 2026 and "[month]" becomes December, in UTC. */
export function currentText(text: string, now = new Date()) {
  return text.replace(/\[(year|month)\]/g, (_, token: string) =>
    token === "year"
      ? String(now.getUTCFullYear()).padStart(4, "0")
      : new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" }).format(now),
  );
}

/** A copy of a registry row with its text fields filled in. */
export function resolvePageText<Row extends object>(row: Row, now = new Date()): Row {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      key,
      textFields.has(key) && typeof value === "string" ? currentText(value, now) : value,
    ]),
  ) as Row;
}

/** A stored title like "Top <mark>Ad Networks</mark>" split into plain and marked parts. */
export function titleParts(title: string) {
  return title
    .split(/(<mark>[\s\S]*?<\/mark>)/g)
    .filter(Boolean)
    .map((text) => ({
      text: text.replace(/^<mark>|<\/mark>$/g, ""),
      marked: text.startsWith("<mark>"),
    }));
}
