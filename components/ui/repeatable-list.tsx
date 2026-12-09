"use client";

import type { ReactNode } from "react";
import { Plus, Trash2 } from "@/components/icons";
import { Button } from "./button";
import { cx } from "./styles";

/**
 * Rows the visitor can add and remove: disks in a pool, DNS records, revenue
 * lines. You draw each row's fields; this handles adding, removing and the
 * limits. Controlled: pass `items` and `onChange`.
 */
export function RepeatableList<Item>({
  items,
  onChange,
  renderItem,
  newItem,
  itemKey,
  addLabel = "Add row",
  min = 1,
  max = 50,
  label,
  className,
}: {
  items: Item[];
  onChange: (items: Item[]) => void;
  /** The fields for one row. `update` replaces that row. */
  renderItem: (item: Item, index: number, update: (item: Item) => void) => ReactNode;
  newItem: () => Item;
  itemKey: (item: Item) => string;
  addLabel?: string;
  min?: number;
  max?: number;
  /** What the rows are, for screen readers ("Disks"). */
  label: string;
  className?: string;
}) {
  const update = (index: number) => (item: Item) =>
    onChange(items.map((old, i) => (i === index ? item : old)));
  return (
    <div className={cx("flex flex-col gap-3", className)}>
      <ol aria-label={label} className="flex flex-col gap-3">
        {items.map((item, index) => (
          <li className="flex items-end gap-2" key={itemKey(item)}>
            <div className="min-w-0 flex-1">{renderItem(item, index, update(index))}</div>
            <Button
              aria-label={`Remove row ${index + 1}`}
              className="w-9 px-0"
              disabled={items.length <= min}
              icon={<Trash2 aria-hidden />}
              onClick={() => onChange(items.filter((_, i) => i !== index))}
              variant="ghost"
            />
          </li>
        ))}
      </ol>
      <div>
        <Button
          disabled={items.length >= max}
          icon={<Plus aria-hidden />}
          onClick={() => onChange([...items, newItem()])}
          size="sm"
        >
          {addLabel}
        </Button>
      </div>
    </div>
  );
}
