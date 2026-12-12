"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { X } from "@/components/icons";
import { cx } from "./styles";

/**
 * The open dialog's element. A native modal dialog sits in the browser's top layer and makes the
 * rest of the page inert, so dropdowns inside it (Select, DateTimeField) must open inside it too.
 * React Aria fits them to the window, not the dialog, so the dialog must not clip what overflows
 * it: `overflow-visible` on the <dialog>, and only its body scrolls. A list near the top of a short
 * phone sheet then opens upward over the page instead of being cut off.
 */
const DialogPortal = createContext<Element | null>(null);

/** Where a dropdown should open: the dialog it is in, or null for the page (React Aria's default). */
export function useDialogPortal() {
  return useContext(DialogPortal);
}

function isOutsideDialog(dialog: HTMLDialogElement, clientX: number, clientY: number): boolean {
  const rect = dialog.getBoundingClientRect();
  return clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom;
}

/**
 * A panel over the page: record details, filters on phones, a confirmation.
 * `drawer` slides in from the right (from the bottom on phones); `center` is a
 * centered box. Escape, the close button and a tap outside all close it, and
 * focus returns to what opened it. Controlled: pass `open` and `onOpenChange`.
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  footer,
  variant = "drawer",
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Buttons at the bottom (Apply, Cancel). Stays in view while the body scrolls. */
  footer?: ReactNode;
  variant?: "drawer" | "center";
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const backdropPress = useRef(false);
  const [portal, setPortal] = useState<HTMLDialogElement | null>(null);
  const setRef = useCallback((node: HTMLDialogElement | null) => {
    ref.current = node;
    setPortal(node);
  }, []);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    backdropPress.current = false;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the backdrop tap mirrors Escape, which <dialog> handles itself
    <dialog
      aria-labelledby={titleId}
      className={cx(
        "flex-col overflow-visible border border-line bg-surface p-0 text-fg shadow-float backdrop:bg-overlay open:flex",
        variant === "drawer"
          ? cx(
              "m-0 mt-auto max-h-[85svh] w-full max-w-none rounded-t-xl",
              "sm:mt-0 sm:ml-auto sm:h-svh sm:max-h-none sm:w-[min(28rem,100vw)] sm:rounded-none sm:border-y-0 sm:border-r-0",
            )
          : "m-auto max-h-[85svh] w-[min(32rem,calc(100vw-2rem))] max-w-none rounded-lg",
        className,
      )}
      onClick={(event) => {
        const startedOnBackdrop = backdropPress.current;
        backdropPress.current = false;
        // A Select or DateTimeField portalled into <dialog> mounts its overlay on pointerdown;
        // mouseup then lands on a different child and the browser targets the click at <dialog>.
        // Requiring both pointerdown and click outside the dialog box avoids closing on those.
        if (
          startedOnBackdrop &&
          event.target === event.currentTarget &&
          isOutsideDialog(event.currentTarget, event.clientX, event.clientY)
        ) {
          onOpenChange(false);
        }
      }}
      onClose={() => {
        backdropPress.current = false;
        onOpenChange(false);
      }}
      onPointerDown={(event) => {
        backdropPress.current =
          event.target === event.currentTarget &&
          isOutsideDialog(event.currentTarget, event.clientX, event.clientY);
      }}
      ref={setRef}
    >
      <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line py-3 pr-2 pl-5">
        <div className="min-w-0 pt-1.5">
          <h2 className="text-lg leading-snug" id={titleId}>
            {title}
          </h2>
          {description ? <p className="mt-0.5 text-sm text-muted">{description}</p> : null}
        </div>
        <button
          aria-label="Close"
          className="grid size-10 shrink-0 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent-text"
          onClick={() => onOpenChange(false)}
          type="button"
        >
          <X aria-hidden className="size-5" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
        <DialogPortal value={portal}>{children}</DialogPortal>
      </div>
      {footer ? (
        <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-line px-5 py-3 pb-[max(0.75rem,var(--safe-bottom))]">
          {footer}
        </footer>
      ) : null}
    </dialog>
  );
}
