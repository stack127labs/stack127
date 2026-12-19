"use client";

import { useRef, useState } from "react";
import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { ArrowRight } from "@/components/icons";
import { Button, ButtonRow } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { LAUNCH_BASE_PATH } from "@/lib/launch-directories/groups";
import { useLaunchList } from "@/lib/launch-directories/launch-list-store";
import {
  budgetChoices,
  linkChoices,
  productChoices,
  recommendDirectories,
  stageChoices,
} from "@/lib/launch-directories/shortlist";
import type { LaunchDirectoryRecord } from "@/lib/launch-directories/types";
import { LaunchTable } from "./launch-table";

export function LaunchShortlist({
  directories,
  onDone,
  onStart,
}: {
  onStart: () => void;
  directories: readonly LaunchDirectoryRecord[];
  onDone: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const { saved, addMany } = useLaunchList();
  const [products, setProducts] = useState<string[]>([]);
  const [budget, setBudget] = useState("");
  const [link, setLink] = useState("");
  const [stage, setStage] = useState("");
  const [results, setResults] = useState<LaunchDirectoryRecord[] | null>(null);
  const back = saved.length ? (
    <Button variant="ghost" size="sm" onClick={onDone}>
      View my launch list
    </Button>
  ) : (
    <Button variant="ghost" size="sm" href={LAUNCH_BASE_PATH}>
      Browse all directories
    </Button>
  );

  if (results) {
    const remaining = results.filter((row) => !saved.includes(row.slug));
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            ref={heading}
            tabIndex={-1}
            aria-live="polite"
            className="scroll-mt-20 text-lg outline-none"
          >
            {results.length
              ? `${results.length} recommended ${results.length === 1 ? "directory" : "directories"}`
              : "No new matches"}
          </h2>
          <ButtonRow>
            {saved.length > 0 && back}
            <Button variant="secondary" size="sm" onClick={() => setResults(null)}>
              Edit answers
            </Button>
            {remaining.length > 0 && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  addMany(remaining.map((row) => row.slug));
                  onDone();
                }}
              >
                Add all ({remaining.length})
              </Button>
            )}
          </ButtonRow>
        </div>
        {results.length ? (
          <>
            <LaunchTable label="Recommended directories" rows={results} />
            <AhrefsCredit />
          </>
        ) : (
          <p className="text-sm text-muted">
            Try a different budget, link type, or launch stage. Directories you’ve saved are
            excluded.
          </p>
        )}
        {!saved.length && <ButtonRow>{back}</ButtonRow>}
      </div>
    );
  }

  return (
    <div className="@container w-full">
      <form
        className="grid gap-x-6 gap-y-8 @min-[34rem]:grid-cols-3 @min-[59rem]:grid-cols-[2fr_1fr_1fr_1fr] [&_input[type=radio]]:rounded-full [&_legend]:mb-4 [&_fieldset>div]:gap-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          onStart();
          requestAnimationFrame(() => {
            heading.current?.focus({ preventScroll: true });
            if ((heading.current?.getBoundingClientRect().top ?? 0) < 60) {
              heading.current?.scrollIntoView({ block: "start" });
            }
          });
          setResults(
            recommendDirectories(
              directories.filter((row) => !saved.includes(row.slug)),
              { products, budget, link, stage },
            ),
          );
        }}
      >
        <ChoiceGroup
          multiple
          label={
            <>
              What are you launching?{" "}
              <span className="font-normal text-muted">Select all that apply</span>
            </>
          }
          choices={productChoices}
          className="@min-[34rem]:col-span-full @min-[59rem]:col-span-1 @min-[34rem]:[&>div]:grid @min-[34rem]:[&>div]:grid-cols-3 @min-[59rem]:[&>div]:grid-cols-[0.85fr_1.15fr]"
          value={products}
          onChange={(value) => setProducts(Array.isArray(value) ? value : [value])}
        />
        <ChoiceGroup
          label="Budget per listing"
          choices={budgetChoices}
          value={budget}
          onChange={(value) => setBudget(String(value))}
        />
        <ChoiceGroup
          label="Launch stage"
          choices={stageChoices}
          value={stage}
          onChange={(value) => setStage(String(value))}
        />
        <ChoiceGroup
          label="Link type"
          choices={linkChoices}
          value={link}
          onChange={(value) => setLink(String(value))}
        />
        <div className="col-span-full flex flex-col items-center gap-3 border-t border-line pt-5 @min-[34rem]:flex-row">
          <Button
            className="h-10 w-full @min-[34rem]:w-auto @min-[34rem]:px-5"
            variant="primary"
            type="submit"
            disabled={!products.length || !budget || !stage || !link}
          >
            Build my launch shortlist <ArrowRight aria-hidden />
          </Button>
          {back}
        </div>
      </form>
    </div>
  );
}
