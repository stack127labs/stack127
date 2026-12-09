// Class strings shared by several components, so every control has the same
// height, border, radius and focus ring. Change a control's look here.

/** Joins class names, skipping empty ones. */
export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

/** Text inputs, selects and the number field: the box. */
export const controlBox =
  "w-full min-w-0 rounded-md border border-line-strong bg-surface text-fg " +
  "placeholder:text-faint transition-colors " +
  "hover:border-[color-mix(in_srgb,var(--text)_35%,transparent)] " +
  "focus-visible:outline-none focus-visible:border-accent-text focus-visible:ring-2 focus-visible:ring-accent-text/25 " +
  "disabled:cursor-not-allowed disabled:opacity-50 " +
  "aria-invalid:border-danger";

/** Single-line control height and text size. 16px on phones so iOS doesn't zoom. */
export const controlSize = "h-9 px-3 text-base sm:text-[0.9375rem]";

/** Small labels above controls. */
export const labelText = "text-sm font-medium text-fg";

/** Hints under controls. */
export const hintText = "text-[0.8125rem] leading-snug text-muted";

/** Visible keyboard focus for custom controls (buttons, cards, rows). */
export const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

/** Floating panels: dropdown lists, calendars, time lists. */
export const popoverBox =
  "max-w-[calc(100vw-2rem)] overflow-auto rounded-md border border-line bg-surface shadow-float outline-none " +
  "data-entering:animate-in data-entering:fade-in data-exiting:animate-out data-exiting:fade-out";
