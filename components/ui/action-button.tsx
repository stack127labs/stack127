"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Download, Share2 } from "@/components/icons";
import { Button, type ButtonSize, type ButtonVariant } from "./button";

type Props = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** The button text. Defaults to "Copy", "Share" or "Download". */
  label?: string;
  disabled?: boolean;
} & (
  | { kind: "copy"; text: string | (() => string); onCopyError?: (text: string) => void }
  | { kind: "share"; title?: string; url?: string }
  | {
      kind: "download";
      filename: string;
      data: string | Blob | (() => string | Blob);
      /** The file type when `data` is text. */
      type?: string;
    }
);

const icons = { copy: Copy, share: Share2, download: Download };
const done = { copy: "Copied", share: "Link copied", download: "Downloaded" };
const defaults = { copy: "Copy", share: "Share", download: "Download" };

/**
 * Copy text, share the page, or download a file, in one button. After a click
 * it shows a check and "Copied" (or similar) for two seconds; the change is
 * announced to screen readers. Share uses the phone's share sheet when there
 * is one, and copies the link otherwise.
 */
export function ActionButton(props: Props) {
  const { kind, variant = "secondary", size = "sm", label, disabled } = props;
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  async function run() {
    try {
      if (props.kind === "copy") {
        const text = typeof props.text === "function" ? props.text() : props.text;
        try {
          await navigator.clipboard.writeText(text);
        } catch (error) {
          props.onCopyError?.(text);
          throw error;
        }
      } else if (props.kind === "share") {
        const url = props.url ?? window.location.href;
        const title = props.title ?? document.title;
        if (navigator.share) {
          await navigator.share({ title, url });
          return; // The share sheet is its own confirmation.
        }
        await navigator.clipboard.writeText(url);
      } else {
        const raw = typeof props.data === "function" ? props.data() : props.data;
        const blob =
          raw instanceof Blob ? raw : new Blob([raw], { type: props.type ?? "text/plain" });
        const href = URL.createObjectURL(blob);
        const link = Object.assign(document.createElement("a"), {
          href,
          download: props.filename,
        });
        link.click();
        URL.revokeObjectURL(href);
      }
      setState("done");
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (error instanceof DOMException && error.name === "AbortError") return;
      setState("failed");
    }
  }

  const Icon = state === "done" ? Check : icons[kind];
  const text =
    state === "done" ? done[kind] : state === "failed" ? "Try again" : (label ?? defaults[kind]);

  return (
    <Button
      disabled={disabled}
      icon={<Icon aria-hidden />}
      onClick={run}
      size={size}
      variant={variant}
    >
      <span aria-live="polite">{text}</span>
    </Button>
  );
}
