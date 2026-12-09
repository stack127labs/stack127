"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { isActive } from "@/lib/navigation";

/** A link that marks itself as the current page (data-active, aria-current). */
export function NavLink({
  href,
  also,
  className,
  children,
  onClick,
}: {
  href: string;
  /** Other pages that count as this link's section (NavItem.also). */
  also?: string[];
  className?: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  const active = isActive({ href, also }, usePathname());
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={className}
      data-active={active}
      href={href}
      onClick={onClick}
    >
      {children}
    </Link>
  );
}
