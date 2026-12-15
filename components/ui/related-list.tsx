import Link from "next/link";
import { type ReactNode, useId } from "react";
import { cx } from "./styles";

export type RelatedLink = { label: string; href: string; icon?: ReactNode };

/** A short list of links to related pages, beside an article or under it on phones. */
export function RelatedList({
  links,
  title = "Related",
  className,
}: {
  links: RelatedLink[];
  title?: string;
  className?: string;
}) {
  const id = useId();
  if (!links.length) return null;
  return (
    <nav aria-labelledby={id} className={cx("min-w-0", className)}>
      <h2
        className="mb-2 font-mono text-xs font-semibold tracking-wider text-muted uppercase"
        id={id}
      >
        {title}
      </h2>
      <ul className="divide-y divide-line">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              className={cx(
                "group py-2.5 text-[0.9375rem] text-fg transition-colors hover:text-accent-text",
                link.icon ? "flex items-center gap-2.5" : "block",
              )}
              href={link.href}
              prefetch={false}
            >
              {link.icon}
              {link.icon ? <span className="min-w-0 truncate">{link.label}</span> : link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
