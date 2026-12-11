import { isValidElement, type ReactNode } from "react";
import { CodeBlock as SharedCodeBlock } from "@/components/ui/code-block";
import {
  type CalloutTone,
  Callout as SharedCallout,
  Faq as SharedFaq,
} from "@/components/ui/content";
import { Figure } from "@/components/ui/figure";
import { inferCourseCodeTitle } from "@/lib/courses/types";

/** Extract plain text from ReactNode answers so FAQPage JSON-LD always gets complete text. */
function plainText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(plainText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return plainText(node.props.children);
  }
  return "";
}

export function CourseCodeBlock({
  children,
  label,
  className,
}: {
  children: string;
  label?: string;
  className?: string;
}) {
  const code = children.replace(/^\n/, "").replace(/\n$/, "");
  return (
    <SharedCodeBlock
      className={["my-6 [&_pre]:rounded-none [&_pre]:border-0 [&_pre]:bg-transparent", className]
        .filter(Boolean)
        .join(" ")}
      code={code}
      title={label ?? inferCourseCodeTitle(code)}
    />
  );
}

export function CourseCallout({
  tone = "note",
  title,
  children,
  className,
}: {
  tone?: CalloutTone | "recommend";
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const mappedTone: CalloutTone = tone === "recommend" ? "tip" : tone;
  return (
    <SharedCallout
      className={["my-6 [&_p+p]:mt-2.5", className].filter(Boolean).join(" ")}
      title={title}
      tone={mappedTone}
    >
      {children}
    </SharedCallout>
  );
}

export function CourseFaq({
  items,
  includeSchema = true,
}: {
  items: { q: string; a: ReactNode }[];
  includeSchema?: boolean;
}) {
  return (
    <SharedFaq
      className="my-6"
      includeSchema={includeSchema}
      items={items.map((item) => ({
        question: item.q,
        answer: item.a,
        answerText: plainText(item.a).replace(/\s+/g, " ").trim(),
      }))}
    />
  );
}

type ImageFigureProps = {
  kind: "image";
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: ReactNode;
  className?: string;
  loading?: "eager" | "lazy";
  decoding?: "async" | "auto" | "sync";
  maxHeight?: string;
  title?: string;
};

type DiagramFigureProps = {
  kind: "diagram";
  svg: string;
  caption?: ReactNode;
  className?: string;
};

export function CourseMediaFigure(props: ImageFigureProps | DiagramFigureProps) {
  const figureClass = ["my-6", props.className].filter(Boolean).join(" ");
  if (props.kind === "diagram") {
    return (
      <Figure caption={props.caption} className={figureClass} kind="diagram" svg={props.svg} />
    );
  }
  return (
    <Figure
      alt={props.alt}
      caption={props.caption}
      className={figureClass}
      height={props.height}
      kind="image"
      priority={props.loading === "eager"}
      src={props.src}
      title={props.title}
      width={props.width}
    />
  );
}
