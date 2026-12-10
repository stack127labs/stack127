import Link from "next/link";
import { useId } from "react";
import { cx } from "./styles";

export type RelatedLink = { label: string; href: string };

/** A short list of links to related pages, beside an article or under it on phones. */
export function RelatedList({ links, className }: { links: RelatedLink[]; className?: string }) {
  const id = useId();
  if (!links.length) return null;
  return (
    <nav aria-labelledby={id} className={cx("min-w-0", className)}>
      <h2
        className="mb-2 font-mono text-xs font-semibold tracking-wider text-muted uppercase"
        id={id}
      >
        Related
      </h2>
      <ul className="divide-y divide-line">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              className="block py-2.5 text-[0.9375rem] text-fg hover:text-accent-text"
              href={link.href}
              prefetch={false}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
