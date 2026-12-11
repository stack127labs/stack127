"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { BlueprintFrame } from "@/components/ui/blueprint";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choices";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusDot } from "@/components/ui/results";
import { Select } from "@/components/ui/select";
import { StatusMessage } from "@/components/ui/status-message";
import { cx } from "@/components/ui/styles";
import { TextField } from "@/components/ui/text-field";
import type { ShortcutAppSummary } from "@/lib/shortcuts/catalog.generated";
import { buildCheatSheet, type CheatSheetAppSection } from "@/lib/shortcuts/cheatsheet";
import { keycapParts } from "@/lib/shortcuts/presentation";
import { type AppShortcuts, type PlatformId, platformLabels } from "@/lib/shortcuts/types";

type PaperSize = "A4" | "Letter";

const POPULAR_SLUGS = ["vscode", "figma", "vim", "obsidian", "notion", "blender"] as const;

function formatKeysPlain(keys: string[]): string {
  return keycapParts(keys)
    .map((part) => `${part.separator}${part.key}`)
    .join("");
}

/** Markdown inline code delimiter that stays valid even when a key is a backtick (`). */
function mdCode(text: string): string {
  const longestRun = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const fence = "`".repeat(longestRun + 1);
  const pad = text.startsWith("`") || text.endsWith("`") ? " " : "";
  return `${fence}${pad}${text}${pad}${fence}`;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildMarkdown(section: CheatSheetAppSection, platform: PlatformId): string {
  const lines: string[] = [
    `# ${section.app.name} — ${platformLabels[platform]} Keyboard Shortcuts`,
    "",
    `> ${section.shortcutCount} shortcuts · Verified ${section.app.lastVerified} (${section.app.sourceLabel})`,
    "",
  ];
  for (const groupSection of section.sections) {
    lines.push(`## ${groupSection.group.title}`, "");
    lines.push("| Action | Shortcut |");
    lines.push("| --- | --- |");
    for (const shortcut of groupSection.shortcuts) {
      const binding = shortcut.keys.find((k) => k.platform === platform);
      if (!binding) continue;
      const primary = mdCode(formatKeysPlain(binding.keys));
      const alts = binding.alternatives?.length
        ? ` / ${binding.alternatives.map((a) => mdCode(formatKeysPlain(a))).join(" / ")}`
        : "";
      const action = shortcut.action.replaceAll("|", "\\|");
      lines.push(`| ${action} | ${primary}${alts} |`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

function buildStandaloneHtml(
  section: CheatSheetAppSection,
  platform: PlatformId,
  paper: PaperSize,
): string {
  const groupsHtml = section.sections
    .map((groupSection) => {
      const rows = groupSection.shortcuts
        .map((shortcut) => {
          const binding = shortcut.keys.find((k) => k.platform === platform);
          if (!binding) return "";
          const caps = keycapParts(binding.keys)
            .map((part) => {
              const sep = part.separator
                ? `<span class="sep">${escapeHtml(part.separator)}</span>`
                : "";
              return part.connector
                ? `${sep}<span class="sep">${escapeHtml(part.key)}</span>`
                : `${sep}<kbd>${escapeHtml(part.key)}</kbd>`;
            })
            .join("");
          return `<tr><td class="act">${escapeHtml(shortcut.action)}</td><td class="keys">${caps}</td></tr>`;
        })
        .join("");
      return `<section class="grp"><h2>${escapeHtml(groupSection.group.title)}</h2><table><tbody>${rows}</tbody></table></section>`;
    })
    .join("");

  const pageSize = paper === "A4" ? "A4 portrait" : "letter portrait";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(section.app.name)} (${escapeHtml(platformLabels[platform])}) Shortcuts Cheatsheet</title>
<style>
  @page { size: ${pageSize}; margin: 12mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111; background: #fff; margin: 0; padding: 20px; font-size: 11px; line-height: 1.4; }
  header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1.5px solid #111; padding-bottom: 6px; margin-bottom: 12px; }
  h1 { font-size: 16px; margin: 0; }
  .meta { font-size: 10px; color: #555; }
  .grid { column-count: 2; column-gap: 18px; }
  .grp { break-inside: avoid; margin-bottom: 12px; }
  h2 { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: #444; border-bottom: 1px solid #ddd; padding-bottom: 3px; margin: 0 0 5px; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 2.5px 0; vertical-align: baseline; border-bottom: 1px solid #f0f0f0; }
  td.act { padding-right: 8px; }
  td.keys { text-align: right; white-space: nowrap; }
  kbd { display: inline-block; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; padding: 1px 4px; border: 1px solid #bbb; border-radius: 3px; background: #f7f7f7; }
  .sep { color: #777; font-size: 9px; padding: 0 1px; }
  footer { margin-top: 10px; font-size: 9px; color: #666; border-top: 1px solid #eee; padding-top: 6px; }
  @media print { body { padding: 0; } }
</style>
</head>
<body>
  <header>
    <h1>${escapeHtml(section.app.name)} — ${escapeHtml(platformLabels[platform])}</h1>
    <div class="meta">${section.shortcutCount} shortcuts · ${escapeHtml(paper)} · stack127.com</div>
  </header>
  <main class="grid">${groupsHtml}</main>
  <footer>Verified ${escapeHtml(section.app.lastVerified)} · Source: ${escapeHtml(section.app.sourceLabel)}</footer>
</body>
</html>`;
}

type SheetOutcome = { ok: true; section: CheatSheetAppSection } | { ok: false; reason: string };

function buildFilteredSheet(
  app: AppShortcuts,
  platform: PlatformId,
  selectedGroups: string[] | null,
  actionFilter: string,
): SheetOutcome {
  const raw = buildCheatSheet(
    [app],
    [
      {
        slug: app.slug,
        platforms: [platform],
        groupIds: selectedGroups,
      },
    ],
  );
  if (!raw.ok) return { ok: false, reason: raw.reason };

  const section = raw.doc.apps[0];
  const needle = actionFilter.trim().toLowerCase();
  if (!needle) return { ok: true, section };

  const filteredSections = section.sections
    .map((grp) => ({
      ...grp,
      shortcuts: grp.shortcuts.filter((s) => {
        if (s.action.toLowerCase().includes(needle)) return true;
        const binding = s.keys.find((k) => k.platform === platform);
        return binding ? formatKeysPlain(binding.keys).toLowerCase().includes(needle) : false;
      }),
    }))
    .filter((grp) => grp.shortcuts.length > 0);

  const count = filteredSections.reduce((sum, grp) => sum + grp.shortcuts.length, 0);
  if (count === 0) {
    return { ok: false, reason: `No shortcuts matched "${actionFilter.trim()}".` };
  }
  return {
    ok: true,
    section: { ...section, sections: filteredSections, shortcutCount: count },
  };
}

type ShownSheet = {
  platform: PlatformId;
  paper: PaperSize;
  outcome: SheetOutcome;
};

type Props = {
  catalog: readonly ShortcutAppSummary[];
  initialApp: AppShortcuts;
};

export function ShortcutsCheatsheetClient({ catalog, initialApp }: Props) {
  const [cache, setCache] = useState<Record<string, AppShortcuts>>(() => ({
    [initialApp.slug]: initialApp,
  }));
  const [selectedSlug, setSelectedSlug] = useState("");
  const [platform, setPlatform] = useState<PlatformId>("macos");
  const [selectedGroups, setSelectedGroups] = useState<string[] | null>(null);
  const [actionFilter, setActionFilter] = useState("");
  const [paper, setPaper] = useState<PaperSize>("A4");

  const [loadingMeta, setLoadingMeta] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const [shown, setShown] = useState<ShownSheet | null>(null);
  const [stale, setStale] = useState(false);

  const fetchAbortRef = useRef<AbortController | null>(null);
  const submitAbortRef = useRef<AbortController | null>(null);

  const draftApp = selectedSlug ? (cache[selectedSlug] ?? null) : null;

  // Quietly prefetch app metadata when the user selects an app so category chips
  // and OS availability populate in the form — never renders the sheet until Generate is clicked.
  useEffect(() => {
    if (!selectedSlug) {
      fetchAbortRef.current?.abort();
      setLoadingMeta(false);
      setLoadError(null);
      return;
    }
    if (cache[selectedSlug]) {
      setLoadingMeta(false);
      setLoadError(null);
      return;
    }

    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;
    setLoadingMeta(true);
    setLoadError(null);

    (async () => {
      try {
        const res = await fetch(`/api/shortcuts/${encodeURIComponent(selectedSlug)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          setLoadError("Could not load shortcuts for that app. Try again.");
          return;
        }
        const loaded = (await res.json()) as AppShortcuts;
        setCache((prev) => ({ ...prev, [loaded.slug]: loaded }));
        setPlatform((current) =>
          loaded.platforms.includes(current) ? current : loaded.platforms[0],
        );
        setSelectedGroups(null);
      } catch (caught) {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setLoadError("Network error while loading shortcut data.");
      } finally {
        if (fetchAbortRef.current === controller) setLoadingMeta(false);
      }
    })();

    return () => controller.abort();
  }, [selectedSlug, cache, retryTick]);

  function selectAppSlug(slug: string | null) {
    const nextSlug = slug ?? "";
    setFormError(null);
    if (nextSlug && nextSlug === selectedSlug && loadError) {
      setRetryTick((tick) => tick + 1);
      return;
    }
    setSelectedSlug(nextSlug);
    setSelectedGroups(null);
    setActionFilter("");
    const cached = nextSlug ? cache[nextSlug] : null;
    if (cached && !cached.platforms.includes(platform)) {
      setPlatform(cached.platforms[0]);
    }
    if (shown) setStale(true);
  }

  const effectiveDraftPlatform: PlatformId = draftApp
    ? draftApp.platforms.includes(platform)
      ? platform
      : draftApp.platforms[0]
    : platform;

  async function generateFor(
    slug: string,
    targetPlatform: PlatformId,
    groups: string[] | null,
    filter: string,
    targetPaper: PaperSize,
  ) {
    setFormError(null);
    setLoadError(null);
    submitAbortRef.current?.abort();

    let app = cache[slug];
    if (!app) {
      const controller = new AbortController();
      submitAbortRef.current = controller;
      setGenerating(true);
      try {
        const res = await fetch(`/api/shortcuts/${encodeURIComponent(slug)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          setLoadError("Could not load shortcuts for that app. Try again.");
          return;
        }
        const loaded = (await res.json()) as AppShortcuts;
        app = loaded;
        setCache((prev) => ({ ...prev, [loaded.slug]: loaded }));
      } catch (caught) {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setLoadError("Network error while loading shortcut data.");
        return;
      } finally {
        if (submitAbortRef.current === controller) setGenerating(false);
      }
    }

    const resolvedPlatform = app.platforms.includes(targetPlatform)
      ? targetPlatform
      : app.platforms[0];
    if (resolvedPlatform !== platform) setPlatform(resolvedPlatform);

    const outcome = buildFilteredSheet(app, resolvedPlatform, groups, filter);
    setShown({ platform: resolvedPlatform, paper: targetPaper, outcome });
    setStale(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!selectedSlug) {
      setFormError("Choose an app first.");
      return;
    }
    void generateFor(selectedSlug, effectiveDraftPlatform, selectedGroups, actionFilter, paper);
  }

  function tryVsCode() {
    const defaultOs: PlatformId = initialApp.platforms.includes("macos")
      ? "macos"
      : initialApp.platforms[0];
    setSelectedSlug(initialApp.slug);
    setPlatform(defaultOs);
    setSelectedGroups(null);
    setActionFilter("");
    setPaper("A4");
    setFormError(null);
    setLoadError(null);
    const outcome = buildFilteredSheet(initialApp, defaultOs, null, "");
    setShown({ platform: defaultOs, paper: "A4", outcome });
    setStale(false);
  }

  function reset() {
    fetchAbortRef.current?.abort();
    submitAbortRef.current?.abort();
    setSelectedSlug("");
    setPlatform("macos");
    setSelectedGroups(null);
    setActionFilter("");
    setPaper("A4");
    setFormError(null);
    setLoadError(null);
    setGenerating(false);
    setLoadingMeta(false);
    setShown(null);
    setStale(false);
  }

  const catalogOptions = useMemo(
    () =>
      catalog.map((item) => ({
        value: item.slug,
        label: item.name,
        description: `${item.category} · ${item.shortcutCount} shortcuts`,
      })),
    [catalog],
  );

  const popularApps = useMemo(
    () =>
      POPULAR_SLUGS.map((slug) => catalog.find((item) => item.slug === slug)).filter(
        (item): item is ShortcutAppSummary => Boolean(item),
      ),
    [catalog],
  );

  const allGroupIds = useMemo(() => (draftApp ? draftApp.groups.map((g) => g.id) : []), [draftApp]);
  const activeGroupIds = selectedGroups ?? allGroupIds;

  function toggleGroup(groupId: string) {
    const current = new Set(activeGroupIds);
    if (current.has(groupId)) {
      if (current.size === 1) return;
      current.delete(groupId);
    } else {
      current.add(groupId);
    }
    const ordered = allGroupIds.filter((id) => current.has(id));
    setSelectedGroups(ordered.length === allGroupIds.length ? null : ordered);
    if (shown) setStale(true);
  }

  const activeSection = shown?.outcome.ok ? shown.outcome.section : null;
  const shownPlatform = shown?.platform ?? "macos";
  const shownPaper = shown?.paper ?? "A4";
  const estPages = activeSection ? Math.max(1, Math.ceil(activeSection.shortcutCount / 48)) : 1;

  function handlePrint() {
    if (!activeSection || typeof document === "undefined") return;
    const html = buildStandaloneHtml(activeSection, shownPlatform, shownPaper);
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.setAttribute("aria-hidden", "true");
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument;
    if (!doc || !iframe.contentWindow) {
      iframe.remove();
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();

    const win = iframe.contentWindow;
    let removed = false;
    const cleanup = () => {
      if (removed) return;
      removed = true;
      iframe.remove();
    };
    const fallbackTimer = setTimeout(cleanup, 60_000);
    win.addEventListener(
      "afterprint",
      () => {
        clearTimeout(fallbackTimer);
        setTimeout(cleanup, 300);
      },
      { once: true },
    );
    setTimeout(() => {
      win.focus();
      win.print();
    }, 100);
  }

  const dirty = selectedSlug !== "" || actionFilter.trim() !== "";

  return (
    <div className="grid gap-10 border-t border-line pt-7 @3xl:grid-cols-[17.5rem_minmax(0,1fr)] @3xl:gap-10">
      {/* Flat controls sidebar directly on --bg */}
      <form
        className="flex min-w-0 flex-col gap-3.5 @3xl:border-r @3xl:border-line @3xl:pr-8"
        noValidate
        onSubmit={handleSubmit}
      >
        <Select
          error={formError}
          label={`App (${catalog.length})`}
          onChange={selectAppSlug}
          options={catalogOptions}
          placeholder="Choose an app…"
          searchable
          value={selectedSlug || null}
        />

        <div className="flex flex-wrap gap-1.5">
          {popularApps.map((item) => {
            const active = item.slug === selectedSlug;
            return (
              <button
                aria-pressed={active}
                className={cx(
                  "cursor-pointer rounded-full border px-2.5 py-1 text-xs transition-colors",
                  active
                    ? "border-accent-text bg-surface-2 font-medium text-fg"
                    : "border-line-strong text-muted hover:text-fg",
                )}
                key={item.slug}
                onClick={() => selectAppSlug(item.slug)}
                type="button"
              >
                {item.name}
              </button>
            );
          })}
        </div>

        <ChoiceGroup
          choices={(["macos", "windows", "linux"] as const).map((os) => ({
            value: os,
            label: os === "windows" ? "Win" : platformLabels[os],
            disabled: draftApp ? !draftApp.platforms.includes(os) : false,
          }))}
          label="OS"
          look="segmented"
          onChange={(value) => {
            if (value === "macos" || value === "windows" || value === "linux") {
              setPlatform(value);
              if (shown) setStale(true);
            }
          }}
          value={effectiveDraftPlatform}
        />

        {loadingMeta ? (
          <p className="text-xs text-muted">Loading categories…</p>
        ) : draftApp && draftApp.groups.length > 1 ? (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[0.8125rem] font-medium text-fg">Categories</span>
              {selectedGroups !== null ? (
                <button
                  className="cursor-pointer text-xs text-muted underline decoration-line-strong underline-offset-2 hover:text-fg"
                  onClick={() => {
                    setSelectedGroups(null);
                    if (shown) setStale(true);
                  }}
                  type="button"
                >
                  All ({draftApp.groups.length})
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {draftApp.groups.map((group) => {
                const on = activeGroupIds.includes(group.id);
                return (
                  <button
                    aria-pressed={on}
                    className={cx(
                      "cursor-pointer rounded-full border px-2.5 py-1 text-xs transition-colors",
                      on
                        ? "border-accent-text bg-surface-2 text-fg"
                        : "border-line text-faint hover:text-muted",
                    )}
                    key={group.id}
                    onClick={() => toggleGroup(group.id)}
                    type="button"
                  >
                    {group.title}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <TextField
          autoComplete="off"
          label={
            <span>
              Filter <span className="font-normal text-faint">optional</span>
            </span>
          }
          onChange={(event) => {
            setActionFilter(event.target.value);
            if (shown) setStale(true);
          }}
          placeholder="Search action or key…"
          type="search"
          value={actionFilter}
        />

        <ChoiceGroup
          choices={[
            { value: "A4", label: "A4" },
            { value: "Letter", label: "Letter" },
          ]}
          label={
            <span>
              Paper <span className="font-normal text-faint">optional</span>
            </span>
          }
          look="segmented"
          onChange={(value) => {
            if (value === "A4" || value === "Letter") {
              setPaper(value);
              if (shown) setStale(true);
            }
          }}
          value={paper}
        />

        <div className="flex items-center gap-2 pt-1">
          <Button className="flex-1" disabled={generating} type="submit" variant="primary">
            {generating ? "Generating…" : "Generate sheet"}
          </Button>
          {dirty || shown ? (
            <Button onClick={reset} size="md" type="button" variant="ghost">
              Reset
            </Button>
          ) : null}
        </div>
      </form>

      {/* Right printable sheet preview */}
      <section aria-label="Shortcut cheatsheet preview" className="flex min-w-0 flex-col gap-3">
        {stale ? (
          <StatusMessage tone="neutral">
            Options changed. Click Generate sheet to update.
          </StatusMessage>
        ) : null}

        {loadError ? (
          <div className="flex flex-col gap-3">
            <StatusMessage tone="danger">{loadError}</StatusMessage>
            <div>
              <Button
                onClick={() => {
                  setRetryTick((tick) => tick + 1);
                  if (selectedSlug) {
                    void generateFor(
                      selectedSlug,
                      effectiveDraftPlatform,
                      selectedGroups,
                      actionFilter,
                      paper,
                    );
                  }
                }}
                size="sm"
                type="button"
                variant="secondary"
              >
                Retry
              </Button>
            </div>
          </div>
        ) : generating ? (
          <EmptyState
            description="Fetching verified shortcut bindings…"
            kind="loading"
            title="Generating shortcut sheet"
          />
        ) : !shown ? (
          <div className="py-6 @3xl:py-12">
            <EmptyState
              action={
                <Button onClick={tryVsCode} size="sm" variant="secondary">
                  Try VS Code (macOS)
                </Button>
              }
              description="Choose from 218 verified apps, pick your OS and categories, and build a clean printable PDF, Markdown table, or standalone HTML sheet."
              title="Pick an app to generate a cheat sheet"
            />
          </div>
        ) : !shown.outcome.ok ? (
          <EmptyState description={shown.outcome.reason} title="No shortcuts to preview" />
        ) : activeSection ? (
          <div className={cx("flex flex-col gap-3 transition-opacity", stale && "opacity-60")}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusDot tone="success">
                {activeSection.shortcutCount} shortcuts · ~{estPages} page
                {estPages === 1 ? "" : "s"}
              </StatusDot>
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={handlePrint} size="sm" type="button" variant="secondary">
                  Print / PDF
                </Button>
                <ActionButton
                  kind="copy"
                  label="Copy MD"
                  size="sm"
                  text={() => buildMarkdown(activeSection, shownPlatform)}
                  variant="secondary"
                />
                <ActionButton
                  data={() => buildStandaloneHtml(activeSection, shownPlatform, shownPaper)}
                  filename={`${activeSection.app.slug}-${shownPlatform}-shortcuts.html`}
                  kind="download"
                  label="Download HTML"
                  size="sm"
                  type="text/html;charset=utf-8"
                  variant="secondary"
                />
              </div>
            </div>

            <BlueprintFrame
              actions={
                <span className="font-mono text-xs text-faint">{shownPaper} · 2 columns</span>
              }
              note={`Verified ${activeSection.app.lastVerified} · ${activeSection.app.sourceLabel}${activeSection.app.versionContext ? ` · ${activeSection.app.versionContext}` : ""}`}
              title={
                <strong className="text-sm font-semibold text-fg">
                  {activeSection.app.name} · {platformLabels[shownPlatform]}
                </strong>
              }
            >
              <div className="columns-1 gap-6 @3xl:columns-2">
                {activeSection.sections.map((groupSection) => (
                  <section
                    className="mb-5 break-inside-avoid last:mb-0"
                    key={groupSection.group.id}
                  >
                    <h3 className="mb-1.5 border-b border-line pb-1 font-mono text-[0.6875rem] font-semibold tracking-wider text-muted uppercase">
                      {groupSection.group.title}
                    </h3>
                    <ul className="divide-y divide-line/60">
                      {groupSection.shortcuts.map((shortcut) => {
                        const binding = shortcut.keys.find((k) => k.platform === shownPlatform);
                        if (!binding) return null;
                        const parts = keycapParts(binding.keys);
                        return (
                          <li
                            className="flex items-baseline justify-between gap-3 py-1.5 text-xs"
                            key={shortcut.id}
                          >
                            <span className="min-w-0 text-fg">{shortcut.action}</span>
                            <span className="shrink-0 whitespace-nowrap font-mono">
                              {parts.map((part, idx) => (
                                <span key={`${shortcut.id}-${idx}`}>
                                  {part.separator ? (
                                    <span className="px-0.5 text-[0.6875rem] text-faint">
                                      {part.separator.trim()}
                                    </span>
                                  ) : null}
                                  {part.connector ? (
                                    <span className="px-0.5 text-[0.6875rem] text-faint">
                                      {part.key}
                                    </span>
                                  ) : (
                                    <kbd className="inline-block rounded-[4px] border border-line-strong bg-bg px-1.5 py-0.5 text-[0.6875rem] font-medium text-accent-text">
                                      {part.key}
                                    </kbd>
                                  )}
                                </span>
                              ))}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </div>
            </BlueprintFrame>
          </div>
        ) : null}
      </section>
    </div>
  );
}
