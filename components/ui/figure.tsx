import type { ReactNode } from "react";
import { cx } from "./styles";

type Common = { caption?: ReactNode; className?: string };

/**
 * An image or a diagram with an optional caption. Images keep their shape and
 * never grow past the column. Diagrams (inline SVG, like marker art) get a light frame.
 */
export function Figure(
  props: Common &
    (
      | {
          kind?: "image";
          src: string;
          alt: string;
          width: number;
          height: number;
          /** Optional tooltip text on the image. */
          title?: string;
          /** Load at once (images near the top of the page). Default: lazy. */
          priority?: boolean;
        }
      | { kind: "diagram"; svg: string; frame?: boolean }
    ),
) {
  const caption = props.caption ? (
    <figcaption className="mt-2.5 text-center text-[0.8125rem] text-muted">
      {props.caption}
    </figcaption>
  ) : null;

  if (props.kind === "diagram") {
    return (
      <figure className={cx("m-0", props.className)}>
        <div
          className={cx(
            "[&_svg]:block [&_svg]:h-auto [&_svg]:w-full",
            props.frame !== false && "rounded-lg border border-line p-4",
          )}
          dangerouslySetInnerHTML={{ __html: props.svg }}
        />
        {caption}
      </figure>
    );
  }

  return (
    <figure className={cx("m-0", props.className)}>
      <img
        alt={props.alt}
        className="mx-auto block h-auto max-h-[min(70vh,640px)] max-w-full rounded-md object-contain"
        decoding="async"
        fetchPriority={props.priority ? "high" : undefined}
        height={props.height}
        loading={props.priority ? "eager" : "lazy"}
        src={props.src}
        title={props.title}
        width={props.width}
      />
      {caption}
    </figure>
  );
}
