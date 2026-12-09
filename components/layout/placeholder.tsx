// Temporary: marks where content will go while the base layout is built.
// Delete this file once real pages replace the placeholders.

export function Placeholder({ label, className = "" }: { label?: string; className?: string }) {
  return (
    <div
      className={`grid min-h-24 place-items-center rounded-md border border-dashed border-line-strong bg-surface/40 font-mono text-xs text-faint ${className}`}
    >
      {label}
    </div>
  );
}
