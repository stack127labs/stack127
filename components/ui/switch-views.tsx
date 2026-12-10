"use client";

import { type ReactNode, useState } from "react";
import { ChoiceGroup } from "./choices";

/**
 * A small segmented switch over two to four views of the same thing, such as a list with and
 * without one network. Every view is in the page's HTML, so crawlers read all of them; the
 * switch only hides the others.
 */
export function SwitchViews({
  label,
  views,
  className,
}: {
  /** What the switch picks between, for screen readers. */
  label: string;
  views: { value: string; label: string; content: ReactNode }[];
  className?: string;
}) {
  const [value, setValue] = useState(views[0]?.value ?? "");
  return (
    <div className={className}>
      <ChoiceGroup
        choices={views.map((view) => ({ value: view.value, label: view.label }))}
        className="mb-4"
        hideLabel
        label={label}
        look="segmented"
        onChange={(next) => setValue(next as string)}
        value={value}
      />
      {views.map((view) => (
        <div hidden={view.value !== value} key={view.value}>
          {view.content}
        </div>
      ))}
    </div>
  );
}
