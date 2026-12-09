import { ExternalLink } from "@/components/icons";
import { cx } from "@/components/ui/styles";

/**
 * The first lines of a site's ads.txt file. The MANAGERDOMAIN line is marked, and the seller
 * lines of the networks in `highlight` read brighter than the rest; comments are quiet. A link
 * under it opens the whole file on the site.
 */
export function AdsTxtPreview({
  text,
  highlight = [],
  more = 0,
  fileHref,
  label,
  className,
}: {
  text: string;
  /** Seller domains to brighten, such as `mediavine.com`. */
  highlight?: readonly string[];
  /** Lines in the file after these. */
  more?: number;
  fileHref?: string;
  /** What the block is, for screen readers. */
  label: string;
  className?: string;
}) {
  const bright = new Set(highlight.map((domain) => domain.toLowerCase()));
  const lines = text.replace(/\r\n?/g, "\n").replace(/\n+$/, "").split("\n");
  const kind = (value: string) => {
    const trimmed = value.trim();
    if (trimmed.startsWith("#")) return "comment";
    if (/^managerdomain\s*=/i.test(trimmed)) return "manager";
    const domain = trimmed.split(",")[0]?.trim().toLowerCase();
    return domain && bright.has(domain) ? "bright" : "plain";
  };
  return (
    <figure
      aria-label={label}
      className={cx("m-0 overflow-hidden rounded-md border border-line bg-surface", className)}
    >
      <figcaption className="flex h-10 items-center justify-between gap-3 border-b border-line px-3">
        <span className="font-mono text-xs text-muted">ads.txt</span>
        {fileHref ? (
          <a
            className="inline-flex items-center gap-1 rounded-sm text-[0.8125rem] text-muted underline decoration-line-strong underline-offset-3 hover:text-fg hover:decoration-current focus-visible:outline-2 focus-visible:outline-accent-text"
            href={fileHref}
            rel="noopener noreferrer nofollow"
            target="_blank"
          >
            Open the full file
            <ExternalLink aria-hidden className="size-3.5" />
          </a>
        ) : null}
      </figcaption>
      {/* Long lines wrap, so the block never scrolls sideways. */}
      <pre className="p-3 font-mono text-[0.8125rem] leading-relaxed break-all whitespace-pre-wrap">
        <code>
          {lines.map((value, position) => {
            const type = kind(value);
            return (
              <span
                className={cx(
                  "block",
                  type === "comment" && "text-faint",
                  type === "plain" && "text-muted",
                  type === "bright" && "font-medium text-fg",
                  type === "manager" &&
                    "-mx-1 rounded-sm bg-accent/15 px-1 font-medium text-accent-text",
                )}
                key={position}
              >
                {value || " "}
              </span>
            );
          })}
          {more ? (
            <span className="block text-faint">
              … {more.toLocaleString("en-US")} more {more === 1 ? "line" : "lines"}
            </span>
          ) : null}
        </code>
      </pre>
    </figure>
  );
}
