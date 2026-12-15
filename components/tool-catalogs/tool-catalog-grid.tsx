"use client";

import { useMemo, useState } from "react";
import { CategoryIcon } from "@/components/icons/category";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LinkCard } from "@/components/ui/link-card";
import { TextField } from "@/components/ui/text-field";
import { filterCatalogTools } from "@/lib/tool-catalogs/copy";
import type { ToolCatalogItem } from "@/lib/tool-catalogs/data";

const FILTER_THRESHOLD = 8;

export function ToolCatalogGrid({
  catalogLabel,
  tools,
}: {
  catalogLabel: string;
  tools: readonly ToolCatalogItem[];
}) {
  const [query, setQuery] = useState("");
  const showFilter = tools.length >= FILTER_THRESHOLD;

  const filtered = useMemo(
    () => (showFilter ? filterCatalogTools(tools, query) : [...tools]),
    [showFilter, tools, query],
  );

  return (
    <section aria-label={`${catalogLabel} list`}>
      {showFilter ? (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <TextField
            className="w-full sm:max-w-xs"
            hideLabel
            label={`Filter ${catalogLabel.toLowerCase()}`}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Filter ${tools.length} ${catalogLabel.toLowerCase()}...`}
            type="search"
            value={query}
          />
          <p className="tabular font-mono text-xs text-faint">
            {query.trim() ? `${filtered.length} of ${tools.length} tools` : `${tools.length} tools`}
          </p>
        </div>
      ) : null}

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((tool) => (
            <LinkCard
              art={tool.artSvg}
              description={tool.description}
              href={`/${tool.slug}`}
              icon={
                tool.artSvg ? undefined : <CategoryIcon iconKey={tool.iconKey} strokeWidth={1.75} />
              }
              key={tool.slug}
              title={tool.name}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          action={
            <Button onClick={() => setQuery("")} size="sm" variant="secondary">
              Clear filter
            </Button>
          }
          description={`No tools in ${catalogLabel.toLowerCase()} matched "${query.trim()}".`}
          title="No matching tools"
        />
      )}
    </section>
  );
}
