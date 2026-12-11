"use client";

import { type FormEvent, type ReactNode, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/meter";
import { Panel } from "@/components/ui/panel";
import { Stats, StatusDot } from "@/components/ui/results";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { Tabs } from "@/components/ui/tabs";
import { TextArea } from "@/components/ui/text-field";
import {
  formatKdpDescription,
  type KdpDescriptionChange,
  type KdpDescriptionFormatResult,
  type KdpDescriptionMode,
  type KdpDescriptionTreeNode,
} from "@/lib/kdp/description-formatter";
import { KDP_DESCRIPTION_LIMIT } from "@/lib/kdp/description-rules";

type Formatted = Extract<KdpDescriptionFormatResult, { status: "formatted" }>;

const FOLD_AT = 300;

const PRESET = [
  "<h2>Stop guessing your print margins.</h2>",
  "<p>Write once, publish cleanly across <strong>paperback, hardcover and Kindle</strong> without another KDP rejection email. This guide walks you through every setting KDP checks, in the order it checks them, so your files pass the first time and your launch date stays put.</p>",
  "<ul>",
  "<li>Exact trim, bleed and gutter sizes for every page count</li>",
  "<li>Royalty math for paperback and ebook, with real examples</li>",
  "<li>A launch checklist you can reuse for every book</li>",
  "</ul>",
  '<p><span style="color:red"><i>Written for first-time indie authors.</i></span></p>',
].join("\n");

const CHANGE_LABELS: Record<KdpDescriptionChange["type"], string> = {
  whitespace: "Tidied spacing",
  "unsupported-tags": "Unwrapped unsupported tags",
  "converted-tags": "Converted tags",
  "invisible-characters": "Removed invisible characters",
  attributes: "Removed attributes",
  "dropped-content": "Dropped unsafe content",
  entities: "Decoded entities",
  comments: "Removed comments",
  declarations: "Removed declarations",
};

const TOOLBAR: {
  label: ReactNode;
  name: string;
  open: string;
  close: string;
  sample: string;
  list?: "ul" | "ol";
}[] = [
  { label: <b>B</b>, name: "Bold", open: "<b>", close: "</b>", sample: "bold text" },
  { label: <i>I</i>, name: "Italic", open: "<i>", close: "</i>", sample: "italic text" },
  { label: "H4", name: "Heading 4", open: "<h4>", close: "</h4>", sample: "Heading" },
  { label: "H5", name: "Heading 5", open: "<h5>", close: "</h5>", sample: "Subheading" },
  { label: "P", name: "Paragraph", open: "<p>", close: "</p>", sample: "Paragraph" },
  { label: "• List", name: "Bulleted list", open: "", close: "", sample: "List item", list: "ul" },
  { label: "1. List", name: "Numbered list", open: "", close: "", sample: "List item", list: "ol" },
];

const count = (value: string) => Array.from(value).length;

const modeOf = (source: string): KdpDescriptionMode =>
  /<\/?[a-z][a-z0-9]*(?:\s[^>]*)?\/?>/i.test(source) ? "html-source" : "plain-text";

function tagsUsed(nodes: readonly KdpDescriptionTreeNode[], found = new Set<string>()) {
  for (const node of nodes) {
    if (node.type === "element") {
      found.add(node.tag);
      tagsUsed(node.children, found);
    }
  }
  return found;
}

export function KdpBookDescriptionFormatterClient() {
  const editorId = useId();
  const [source, setSource] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [shown, setShown] = useState<Formatted | null>(null);
  const [stale, setStale] = useState(false);

  const sourceLength = count(source);

  function change(next: string) {
    setSource(next);
    if (shown) setStale(true);
  }

  function run(next: string) {
    const result = formatKdpDescription({ source: next, mode: modeOf(next) });
    if (result.status !== "formatted") {
      setError(result.message);
      return;
    }
    setError(undefined);
    setShown(result);
    setStale(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    run(source);
  }

  function tryPreset() {
    setSource(PRESET);
    run(PRESET);
  }

  function reset() {
    setSource("");
    setError(undefined);
    setShown(null);
    setStale(false);
  }

  function format(tool: (typeof TOOLBAR)[number]) {
    const editor = document.getElementById(editorId);
    if (!(editor instanceof HTMLTextAreaElement)) return;
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selected = source.slice(start, end);
    let inserted: string;
    if (tool.list) {
      const items = (selected || tool.sample)
        .split("\n")
        .map((line) => line.trim().replace(/^(?:[-*•]|\d+[.)])\s+/u, ""))
        .filter(Boolean);
      inserted = `<${tool.list}>\n${items.map((item) => `<li>${item}</li>`).join("\n")}\n</${tool.list}>`;
    } else {
      inserted = `${tool.open}${selected || tool.sample}${tool.close}`;
    }
    const next = source.slice(0, start) + inserted + source.slice(end);
    change(next);
    requestAnimationFrame(() => {
      editor.focus();
      const caret = start + inserted.length;
      editor.setSelectionRange(caret, caret);
    });
  }

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @3xl:gap-10">
      <form
        className="flex min-w-0 flex-col gap-4 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={submit}
      >
        <div aria-label="Formatting" className="flex flex-wrap items-center gap-1.5" role="toolbar">
          {TOOLBAR.map((tool) => (
            <Button
              aria-label={tool.name}
              key={tool.name}
              onClick={() => format(tool)}
              size="sm"
              title={tool.name}
              type="button"
              variant="secondary"
            >
              {tool.label}
            </Button>
          ))}
        </div>

        <TextArea
          error={error}
          hint={
            source.trim()
              ? modeOf(source) === "html-source"
                ? "Reading this as HTML. Wrap paragraphs in P so they don't run together."
                : "Reading this as plain text. Blank lines start new paragraphs."
              : "Paste plain text or HTML, or use the buttons above."
          }
          id={editorId}
          label="Book description"
          mono
          onChange={(event) => change(event.target.value)}
          placeholder={"<h4>Your hook here.</h4>\n<p>The rest of your blurb…</p>"}
          rows={14}
          spellCheck
          value={source}
        />

        <ProgressBar
          label="Source length"
          max={KDP_DESCRIPTION_LIMIT}
          tone={sourceLength > KDP_DESCRIPTION_LIMIT ? "danger" : "accent"}
          value={Math.min(sourceLength, KDP_DESCRIPTION_LIMIT)}
          valueText={`${sourceLength.toLocaleString("en-US")} / ${KDP_DESCRIPTION_LIMIT.toLocaleString("en-US")}`}
        />

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" type="submit" variant="primary">
            Format for KDP
          </Button>
          {source.trim() || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      <section aria-label="Formatted description" className="min-w-0">
        {stale ? (
          <StatusMessage className="mb-4" tone="neutral">
            Inputs changed. Click Format for KDP to update.
          </StatusMessage>
        ) : null}

        {!shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryPreset} size="sm" variant="secondary">
                  Try a nonfiction blurb
                </Button>
              }
              description={`Clean KDP HTML, a preview with the "Read more" fold, and the ${KDP_DESCRIPTION_LIMIT.toLocaleString("en-US")}-character count.`}
              title="Write or paste your description"
            />
          </div>
        ) : (
          <Result result={shown} stale={stale} />
        )}
      </section>
    </div>
  );
}

function Result({ result, stale }: { result: Formatted; stale: boolean }) {
  const tags = [...tagsUsed(result.tree)];
  const fixes = result.changes.reduce((sum, item) => sum + item.count, 0);
  const folded = result.visibleTextCharacters > FOLD_AT;
  const left = KDP_DESCRIPTION_LIMIT - result.htmlCharacters;

  return (
    <div className={cx("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <Stats
        items={[
          {
            label: "KDP HTML",
            value: `${result.htmlCharacters.toLocaleString("en-US")} / ${KDP_DESCRIPTION_LIMIT.toLocaleString("en-US")}`,
            note: result.overBy
              ? `${result.overBy.toLocaleString("en-US")} over`
              : `${left.toLocaleString("en-US")} left`,
          },
          {
            label: "Tags used",
            value: tags.length,
            note: tags.length ? tags.join(", ") : "Plain text",
          },
          { label: "Fixes made", value: fixes, note: fixes ? "Listed below" : "Nothing to fix" },
          {
            label: "Read more fold",
            value: folded ? `~${FOLD_AT}` : "None",
            note: folded
              ? `${(result.visibleTextCharacters - FOLD_AT).toLocaleString("en-US")} chars hidden`
              : "Whole text shows",
          },
        ]}
      />

      {result.overBy ? (
        <StatusMessage tone="danger">
          The HTML is {result.overBy.toLocaleString("en-US")} characters over KDP's{" "}
          {KDP_DESCRIPTION_LIMIT.toLocaleString("en-US")} limit. Tags count too, so trim text or
          formatting before pasting.
        </StatusMessage>
      ) : null}

      {result.changes.length ? (
        <StatusMessage tone="warning">
          <span className="flex flex-col gap-1">
            {result.changes.map((item) => (
              <span key={item.type}>
                <b className="font-medium">
                  {CHANGE_LABELS[item.type]} ({item.count})
                </b>
                {item.details.length ? `: ${item.details.slice(0, 3).join(" ")}` : ""}
              </span>
            ))}
          </span>
        </StatusMessage>
      ) : (
        <StatusDot tone="success">All tags are KDP-safe. Nothing changed.</StatusDot>
      )}

      <Tabs
        items={[
          {
            id: "preview",
            label: "Amazon preview",
            content: (
              <Panel title="Book description">
                <div className="text-[0.9375rem] leading-relaxed text-fg">
                  <Preview nodes={result.tree} />
                </div>
              </Panel>
            ),
          },
          {
            id: "html",
            label: "KDP HTML",
            content: (
              <CodeBlock
                code={result.html}
                language="html"
                title="Paste into KDP's description box"
                wrap
              />
            ),
          },
        ]}
        label="Description output"
      />
    </div>
  );
}

function FoldLine({ total }: { total: number }) {
  return (
    <span className="my-2 flex justify-between gap-3 border-t border-dashed border-warning pt-1 font-mono text-[0.6875rem] font-normal text-warning not-italic">
      <span>↑ Above Amazon's "Read more" (~{FOLD_AT} chars)</span>
      <span>{total.toLocaleString("en-US")} chars total</span>
    </span>
  );
}

const BLOCK_CONTAINERS = new Set(["root", "ul", "ol"]);

// Renders only the formatter's allowed tags from its parsed tree. No raw HTML.
function Preview({ nodes }: { nodes: readonly KdpDescriptionTreeNode[] }) {
  function countVisible(list: readonly KdpDescriptionTreeNode[], parent: string): number {
    let sum = 0;
    for (const node of list) {
      if (node.type === "text") {
        if (BLOCK_CONTAINERS.has(parent) && !node.value.trim()) continue;
        sum += count(node.value);
      } else {
        sum += countVisible(node.children, node.tag);
      }
    }
    return sum;
  }
  const total = countVisible(nodes, "root");
  const state = { seen: 0, folded: false };

  function render(
    list: readonly KdpDescriptionTreeNode[],
    parent: string,
    path: string,
  ): ReactNode[] {
    return list.map((node, index) => {
      const key = `${path}.${index}`;
      if (node.type === "text") {
        if (BLOCK_CONTAINERS.has(parent) && !node.value.trim()) return null;
        const chars = Array.from(node.value);
        if (!state.folded && state.seen + chars.length > FOLD_AT) {
          const split = FOLD_AT - state.seen;
          state.seen += chars.length;
          state.folded = true;
          return (
            <span key={key}>
              {chars.slice(0, split).join("")}
              <FoldLine total={total} />
              {chars.slice(split).join("")}
            </span>
          );
        }
        state.seen += chars.length;
        return <span key={key}>{node.value}</span>;
      }
      const children = render(node.children, node.tag, key);
      switch (node.tag) {
        case "p":
          return (
            <p className="mb-3 last:mb-0" key={key}>
              {children}
            </p>
          );
        case "br":
          return <br key={key} />;
        case "b":
          return (
            <b className="font-semibold" key={key}>
              {children}
            </b>
          );
        case "i":
        case "em":
          return <i key={key}>{children}</i>;
        case "u":
          return <u key={key}>{children}</u>;
        case "h4":
          return (
            <h4 className="mb-2 text-base font-semibold" key={key}>
              {children}
            </h4>
          );
        case "h5":
          return (
            <h5 className="mb-2 text-[0.9375rem] font-semibold" key={key}>
              {children}
            </h5>
          );
        case "h6":
          return (
            <h6 className="mb-2 text-sm font-semibold" key={key}>
              {children}
            </h6>
          );
        case "ul":
          return (
            <ul className="mb-3 list-disc pl-5" key={key}>
              {children}
            </ul>
          );
        case "ol":
          return (
            <ol className="mb-3 list-decimal pl-5" key={key}>
              {children}
            </ol>
          );
        case "li":
          return <li key={key}>{children}</li>;
        default:
          return <span key={key}>{children}</span>;
      }
    });
  }

  const body = render(nodes, "root", "n");
  return (
    <>
      {body}
      {state.folded ? null : (
        <p className="mt-3 font-mono text-[0.6875rem] text-faint">
          All {total.toLocaleString("en-US")} characters show before "Read more".
        </p>
      )}
    </>
  );
}
