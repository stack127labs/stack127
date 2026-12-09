"use client";

import { type DragEvent, useId, useRef, useState } from "react";
import { CircleAlert, CircleCheck, FileText, LoaderCircle, Upload, X } from "@/components/icons";
import { cx, hintText, labelText } from "./styles";

export type UploadFile = {
  id: string;
  name: string;
  size: number;
  status: "ready" | "working" | "done" | "error";
  /** A short line under the name: "Checked", "Not a PDF". */
  message?: string;
};

const sizeFormat = (bytes: number) =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1024 ** 2
      ? `${(bytes / 1024).toFixed(0)} KB`
      : `${(bytes / 1024 ** 2).toFixed(1)} MB`;

const statusIcon = {
  ready: <FileText aria-hidden className="size-4 text-faint" />,
  working: <LoaderCircle aria-hidden className="size-4 animate-spin text-faint" />,
  done: <CircleCheck aria-hidden className="size-4 text-success" />,
  error: <CircleAlert aria-hidden className="size-4 text-danger" />,
};

/**
 * A drop zone (or click to choose) and the list of chosen files with each
 * one's state. Files never leave the browser unless your tool sends them.
 * Files over `maxSizeMB` or of the wrong type are refused with a message.
 */
export function FileUpload({
  label,
  hint,
  accept,
  multiple,
  maxSizeMB,
  files,
  onFiles,
  onRemove,
  className,
}: {
  label: string;
  hint?: string;
  /** Like the input's accept: ".pdf,image/*". */
  accept?: string;
  multiple?: boolean;
  maxSizeMB?: number;
  /** The files to list, with their states. */
  files: UploadFile[];
  /** Called with the accepted files when the visitor drops or chooses some. */
  onFiles: (files: File[]) => void;
  onRemove?: (id: string) => void;
  className?: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);

  function accepts(file: File) {
    if (!accept) return true;
    return accept.split(",").some((rule) => {
      const r = rule.trim().toLowerCase();
      if (r.startsWith(".")) return file.name.toLowerCase().endsWith(r);
      if (r.endsWith("/*")) return file.type.startsWith(r.slice(0, -1));
      return file.type === r;
    });
  }

  function take(list: FileList | null) {
    if (!list?.length) return;
    const chosen = multiple ? [...list] : [list[0]];
    const ok = chosen.filter((f) => accepts(f) && (!maxSizeMB || f.size <= maxSizeMB * 1024 ** 2));
    const bad = chosen.length - ok.length;
    setRefused(
      bad
        ? `${bad} file${bad > 1 ? "s were" : " was"} not added: wrong type or over ${maxSizeMB ?? "the"} MB.`
        : null,
    );
    if (ok.length) onFiles(ok);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    take(event.dataTransfer.files);
  }

  return (
    <div className={cx("flex flex-col gap-3", className)}>
      <label className={labelText} htmlFor={id}>
        {label}
      </label>
      <label
        className={cx(
          "flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-line-strong px-6 py-8 text-center transition-colors",
          "hover:bg-surface has-focus-visible:ring-2 has-focus-visible:ring-accent-text",
          dragging && "border-accent-text bg-surface",
        )}
        htmlFor={id}
        onDragLeave={() => setDragging(false)}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDrop={onDrop}
      >
        <Upload aria-hidden className="size-6 text-faint" />
        <span className="text-sm">
          <span className="font-medium text-accent-text">
            Choose {multiple ? "files" : "a file"}
          </span>{" "}
          or drop {multiple ? "them" : "it"} here
        </span>
        {hint ? <span className={hintText}>{hint}</span> : null}
        <input
          accept={accept}
          className="sr-only"
          id={id}
          multiple={multiple}
          onChange={(event) => {
            take(event.target.files);
            event.target.value = "";
          }}
          ref={input}
          type="file"
        />
      </label>
      <p aria-live="polite" className="text-[0.8125rem] text-danger empty:hidden">
        {refused}
      </p>
      {files.length ? (
        <ul className="divide-y divide-line rounded-md border border-line">
          {files.map((file) => (
            <li className="flex items-center gap-3 px-3 py-2.5" key={file.id}>
              {statusIcon[file.status]}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm">{file.name}</span>
                <span
                  className={cx("text-xs", file.status === "error" ? "text-danger" : "text-faint")}
                >
                  {file.message ?? sizeFormat(file.size)}
                </span>
              </span>
              {onRemove ? (
                <button
                  aria-label={`Remove ${file.name}`}
                  className="grid size-8 place-items-center rounded-md text-faint hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent-text"
                  onClick={() => onRemove(file.id)}
                  type="button"
                >
                  <X aria-hidden className="size-4" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
