import { cx } from "@/components/ui/styles";
import { AHREFS_ATTRIBUTION } from "@/lib/ad-networks/ahrefs";

/**
 * The credit Ahrefs' license requires wherever Domain Rating (DR) is shown: the words
 * "Domain Rating by Ahrefs", with "Ahrefs" linking to ahrefs.com. Put it next to every DR value
 * or summary, or once under a group of them.
 */
export function AhrefsCredit({
  prefix,
  as: Tag = "p",
  className,
}: {
  prefix?: string;
  /** span inside another line of text, such as a field hint. */
  as?: "p" | "span";
  className?: string;
}) {
  return (
    <Tag className={cx("text-[0.8125rem] text-muted", className)}>
      {prefix ? `${prefix} ` : null}Domain Rating by{" "}
      <a
        className="text-fg underline decoration-line-strong underline-offset-3 hover:decoration-current"
        href={AHREFS_ATTRIBUTION.url}
        rel="noopener noreferrer"
        target="_blank"
      >
        Ahrefs
      </a>
    </Tag>
  );
}
