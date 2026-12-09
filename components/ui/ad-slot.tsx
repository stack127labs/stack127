import { cx } from "./styles";

const sizes = {
  banner: "min-h-[100px] md:min-h-[90px]",
  rectangle: "min-h-[250px]",
  inline: "min-h-[280px]",
};

/**
 * A place for one ad. It reserves the ad's height before the ad loads, so the
 * page never jumps. The ad network's script fills elements with data-ad-slot.
 * On the dev server it shows a dashed box instead.
 */
export function AdSlot({
  slot,
  size = "rectangle",
  className,
}: {
  /** The network's slot id. */
  slot: string;
  size?: keyof typeof sizes;
  className?: string;
}) {
  const dev = process.env.NODE_ENV === "development";
  return (
    <aside aria-label="Advertisement" className={cx("flex flex-col gap-1", className)}>
      <span className="font-mono text-[0.625rem] tracking-wider text-faint uppercase">
        Advertisement
      </span>
      <div
        className={cx(
          "w-full",
          sizes[size],
          dev &&
            "grid place-items-center rounded-md border border-dashed border-line-strong font-mono text-xs text-faint",
        )}
        data-ad-slot={slot}
      >
        {dev ? `ad slot: ${slot}` : null}
      </div>
    </aside>
  );
}
