import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx, focusRing } from "./styles";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "sm" | "md";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-contrast hover:brightness-95 active:brightness-90",
  secondary: "border border-line-strong bg-surface text-fg hover:bg-surface-2",
  ghost: "text-muted hover:bg-surface-2 hover:text-fg",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 px-3 text-[0.8125rem]",
  md: "h-9 gap-2 px-4 text-sm",
};

/** The classes for a button look, for elements that are not <Button> (e.g. a react-aria trigger). */
export function buttonClasses(variant: ButtonVariant = "secondary", size: ButtonSize = "md") {
  return cx(
    "inline-flex shrink-0 items-center justify-center rounded-md font-medium whitespace-nowrap transition",
    "disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
    focusRing,
    variants[variant],
    sizes[size],
  );
}

type Common = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** An icon before the label. */
  icon?: ReactNode;
  children?: ReactNode;
  className?: string;
};

/**
 * A button, or a link that looks like one when `href` is set.
 * Primary for the one main action on a screen, secondary for the rest, ghost for quiet actions.
 */
export function Button(
  props: Common &
    (
      | { href: string; external?: boolean }
      | (ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined })
    ),
) {
  const { variant, size, icon, children, className } = props;
  const classes = cx(buttonClasses(variant, size), className);
  if (props.href !== undefined) {
    const { href, external } = props;
    return external ? (
      <a className={classes} href={href} rel="noopener" target="_blank">
        {icon}
        {children}
      </a>
    ) : (
      <Link className={classes} href={href}>
        {icon}
        {children}
      </Link>
    );
  }
  const {
    variant: _v,
    size: _s,
    icon: _i,
    className: _c,
    href: _h,
    type = "button",
    ...rest
  } = props;
  return (
    <button {...rest} className={classes} type={type}>
      {icon}
      {children}
    </button>
  );
}

/** A row of buttons under a form or a result. */
export function ButtonRow({
  align = "start",
  children,
  className,
}: {
  align?: "start" | "end" | "between";
  children: ReactNode;
  className?: string;
}) {
  const justify = { start: "justify-start", end: "justify-end", between: "justify-between" }[align];
  return (
    <div className={cx("flex flex-wrap items-center gap-2", justify, className)}>{children}</div>
  );
}
