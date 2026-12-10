"use client";

import { useEffect, useState } from "react";
import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { BarList } from "@/components/ui/bars";
import { ChoiceGroup } from "@/components/ui/choices";

export type SizeGroup = {
  key: string;
  label: string;
  note: string;
  rows: { slug: string; label: string; value: number; display: string }[];
};

type View = { groups: SizeGroup[]; max: number };
type By = "traffic" | "dr";

const notes: Record<By, string> = {
  traffic:
    "Sites grouped by their place in Chrome's list of the most visited sites. Each site counts once, under its main ad network.",
  dr: "Sites grouped by their Domain Rating. Each site counts once, under its main ad network.",
};

function Lists({ view }: { view: View }) {
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
      {view.groups.map((group) => (
        <div className="min-w-0" key={group.key}>
          <h3 className="text-sm font-semibold">{group.label}</h3>
          <p className="tabular mb-3 font-mono text-xs text-muted">{group.note}</p>
          <BarList
            max={view.max}
            rows={group.rows.map((row) => ({
              label: row.label,
              value: row.value,
              display: row.display,
              href: `/ad-networks/${row.slug}`,
            }))}
          />
        </div>
      ))}
    </div>
  );
}

/**
 * The top networks for each size of site, grouped by Chrome rank or by Domain Rating. Both views
 * are in the page's HTML; the switch only shows one. `?by=dr` opens the Domain Rating view.
 */
export function SizeLists({ traffic, dr }: { traffic: View; dr: View | null }) {
  const [by, setBy] = useState<By>("traffic");

  useEffect(() => {
    const read = () =>
      setBy(
        new URLSearchParams(window.location.search).get("by") === "dr" && dr ? "dr" : "traffic",
      );
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [dr]);

  const change = (next: By) => {
    const params = new URLSearchParams(window.location.search);
    if (next === "dr") params.set("by", "dr");
    else params.delete("by");
    const query = params.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
    setBy(next);
  };

  return (
    <>
      <p className="mb-4 max-w-prose text-sm text-muted">{notes[by]}</p>
      {dr ? (
        <ChoiceGroup
          choices={[
            { value: "traffic", label: "Chrome rank" },
            { value: "dr", label: "Domain Rating" },
          ]}
          className="mb-6"
          hideLabel
          label="Group sites by"
          look="segmented"
          onChange={(value) => change(value as By)}
          value={by}
        />
      ) : null}
      <div hidden={by !== "traffic"}>
        <Lists view={traffic} />
      </div>
      {dr ? (
        <div hidden={by !== "dr"}>
          <Lists view={dr} />
          <AhrefsCredit className="mt-6" />
        </div>
      ) : null}
    </>
  );
}
