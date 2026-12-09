# Components tracker

What we build for the new site, merged from stack127's `app/ui` (about 170 named components). Mark an item `[x]` when it is built and shown on the components page.

- **Components page:** `/components-ui`, the same address as stack127. Like stack127, it works only on the dev server (`npm run dev`); in production it returns 404.
- **Rule:** one component per job. If two stack127 components do the same job, they become one here.
- **Numbers** in brackets are how many stack127 files use that component today (checked 2026-12-09). `0` means only the stack127 components page uses it.
- **Order:** build Phase 1 first. Phase 2 when the first page that needs it moves over. Phase 3 belongs to one page family and is built with that page.

## Phase 1: core (used across many pages)

### Forms and actions

- [x] **Button**: primary, secondary, ghost; small and normal sizes; can be a link. Replaces `UiButton` (86).
- [x] **ButtonRow**: a row of buttons under a form or result. Replaces `UiActionRow` (67).
- [x] **ActionButton**: copy, share and download in one component with a `kind`. Replaces `UiCopyAction` (21), `UiShareAction` (7), `UiDownloadAction` (14).
- [x] **Field**: the label, hint and error around any input, so every input lines up the same way. Replaces `UiHint` (3) and the label code repeated inside each field.
- [x] **TextField**: text and search (`type="search"`). Replaces `UiTextField` (67), `UiSearchField` (3), `ToolbarSearch` (3).
- [x] **TextArea**. Replaces `UiTextArea` (10).
- [x] **NumberField**: a number with an optional unit or unit picker. Replaces `UiNumberField` (11), `UiQuantityField` (1), `UiQuantityInput` (17).
- [x] **Select**: a dropdown, with optional typing to search the options. Replaces `UiSelect` (31), `UiComboBox` (2), `ToolbarSelect` (3), `SortDropdown` (4).
- [x] **ChoiceGroup**: pick one or several options (radio, checkbox or chip look). Replaces `UiChoiceGroup` (45), `UiMultiChoiceGroup` (0), `DirectoryRadioGroup` (1), `DirectoryCheckboxGroup` (1), `DirectoryTagSelectGroup` (1).
- [x] **Checkbox**. Replaces `UiCheckbox` (16).
- [x] **Switch**. Replaces `UiSwitch` (1), `ToolbarSwitch` (1).
- [x] **Disclosure**: a "show more" section (Advanced settings, hidden details). Replaces `UiDisclosure` (36), `HiddenDetails` (5).

### Results

- [x] **PrimaryResult**: the main answer of a tool, with an optional one-line lead. Replaces `UiPrimaryResult` (54), `UiResultLead` (29).
- [x] **Stats**: a row of numbers with labels. Replaces `UiMetricGroup` (9), `ReportNumbers` (1), `AdsTxtNumbers` (1), `SiteFacts` (1).
- [x] **DetailList**: label and value rows. Replaces `UiKeyValueList` (40), `ReportRow` (2).
- [x] **Badge**: a short status word (Pass, Fail, New). Replaces `UiStatusWord` (8).
- [x] **CodeBlock**: code or raw output, with a copy button and optional title. Replaces `CodeBlock` (10), `UiCodeOutput` (5), `UiRawOutput` (14).

### Tables

- [x] **DataTable**: the one table for the whole site. Tools, every directory, and the ad-network pages all use it; no other table styles. Sortable columns, row headers, scrolls sideways when wide, and also styles tables written in Markdown. Cell types cover what the separate tables do today:
  - name cell: icon, name, one-line summary, badge (directory rows)
  - number cell: right-aligned, tabular figures
  - share cell: a small bar plus a percent (niches, networks)
  - link cell, and an "unknown" value style
    Replaces `UiDataTable` (51), `ContentTable` (0), `TableFrame` (2), the directory table in `directory-view`, `SitesTable` (2), `NichesTable` (1), `SiteNetworksTable` (1), `NetworkLadder` (1).

### Content

- [x] **Prose**: one wrapper that styles reading text (headings, lists, links, quotes, inline code). Replaces `proseClassName` (15), `proseFlowClassName` (8), `proseSectionFlowClassName` (9), `proseLedeClassName` (1).
- [x] **Callout**: note, tip, warning in one component with a `tone`. Replaces `Callout` (11), `Note` (10), `Warning` (15), `Tip` (2), `ContentBlock` (1).
- [x] **Faq**: questions and answers, with FAQ structured data for Google. Replaces `Faq` (6).

### Feedback

- [x] **StatusMessage**: a one-line message after an action (copied, saved, failed), read out by screen readers. Replaces `UiStatus` (79).
- [x] **EmptyState**: empty, loading and error panels. Replaces `StatePanel` (8).

### Cards

- [x] **LinkCard**: one card for every "go to this page" card: icon, title, one line, optional count. Replaces `PageCard` (2), `PageCardCounts` (1), `ToolCard` (1), `CatalogCard` (1), `DirectoryCard` (1), course card, app stack card.

### Navigation and page

- [x] **Tabs**: tabs inside a page and a row of section links. Replaces `UiTabs` (0), `UiTabRow` (1), `SectionBar` (1).
- [x] **Breadcrumbs**: above page titles, with breadcrumb structured data. Replaces `Breadcrumbs` (1).
- [x] **PageMeta**: updated date and similar facts under the title, kept to one line. Replaces `PageMeta` (20).
- [x] **SectionHeader**: a heading for a block inside a page, with an optional short note. Replaces `SectionHead` (1), `SectionNote` (1).
- [x] **ToolLayout**: the input and result areas of a tool page (demo on `/components-ui`). Replaces `ToolWorkbench` (7), `ToolFieldRow` (6), `ToolResult` (7).
- [x] **SearchDialog**: site search, opened from the sidebar and with ⌘K. Replaces `site-search` and `site-search-dialog`.
- [x] **JsonLd**: adds structured data to a page for Google. Replaces `json-ld`.

## Phase 2: when a page needs it

- [x] **Pagination**. Replaces `Pagination` (5).
- [x] **SectionNav**: the left menu for courses and other multi-page sections. Replaces `SidebarList` (8), `PathnameSidebarList`, course sidebar.
- [x] **FilterBar**: the search, sort and filter bar above a directory table, with the result count and the table/cards view switch. Built from TextField, Select, ChoiceGroup and Switch. One bar for every directory. Replaces `TableToolbar` (3), `DirectoryFilterController` (4), directory filters, the count bar and view switch in `directory-view`.
- [x] **Dialog**: a side drawer or popup for record details. Replaces `DetailDialog` (5), `DetailDialogClose` (5).
- [x] **RecordCard**: a card for one record in a directory (an app, a host). Replaces `DirectoryAppCard` (2), `AppFactCardContent` (3), `HardwareFactCardContent` (0).
- [x] **Meter**: a progress bar and a split bar (shares of a whole). Replaces `UiProgressBar` (3), `UiAllocationBar` (12), `TrafficMeter` (3).
- [x] **RepeatableList**: rows the visitor can add and remove. Replaces `UiRepeatableList` (11).
- [x] **FileUpload**: drop zone and file list in one. Replaces `UiFileDropzone` (2), `UiFileList` (2).
- [x] **Chart**: one chart component (ECharts) for line, bar, area, donut and the rest. Replaces `UiChart` (0), `UiStaticChart` (1), `UiLiveChart` (6).
- [x] **Figure**: an image or diagram with a caption. Replaces `MediaFigure` (5).
- [x] **AdSlot**: a place for an ad. Replaces `AdSection` (5).
- [x] **DateTimeField**: date, time, or both. Replaces `UiDatePicker` (1), `UiTimeField` (0), `UiDateTimePicker` (0).

## Phase 3: built with their page family

- [x] **Ad networks, first parts (2026-12-09):** `NetworkCard`, `NetworkGrid`, `NetworkLogo`, `NicheIcon` and `AhrefsCredit` in `components/ad-networks/`, on `/components-ui/ad-networks`. Used by `/ad-networks`. `SortNote` became the result line under the FilterBar.

- [x] **Ad networks, network pages (2026-12-09):** `SitesTable`, `TrafficMeter` and `DrValue` in `components/ad-networks/sites-table.tsx` (on `/components-ui/ad-networks`), and `BarList` and `ColumnBars` in `components/ui/bars.tsx` (on `/components-ui/charts`; they replace `RankedBars` and `ColumnChart`). `Stats` takes `minWidth`, `AhrefsCredit` takes `as="span"`. Used by `/ad-networks/[slug]`.

- [x] **Ad networks, niche and stats pages (2026-12-09):** `StackBars` in `components/ui/bars.tsx` and `Heatmap` in `components/ui/heatmap.tsx` (on `/components-ui/charts`; they replace `SizeStacks`/`StackBar` and the niche `Heatmap`), and `Panel`, `PanelFigure`, `PanelNote`, `PanelGrid` in `components/ui/panel.tsx` (on `/components-ui/cards`; moved out of the network page's stats, which now use them). `SitesTable` takes a niche scope (`scope={{ niche }}` with `networks`): a network filter, a Networks column, no niche column. `Chart` takes `scaled` for line charts that shouldn't start at zero. Used by `/ad-networks/niches`, `/ad-networks/niches/[niche]` and `/ad-networks/stats`.

- [x] **Ad network checker (2026-12-09):** `HistoryTimeline` in `components/ad-networks/history-timeline.tsx` (replaces `HistoryGantt`: a month axis instead of whole years, since our checks start in 2026) and `AdsTxtPreview` in `components/ad-networks/ads-txt-preview.tsx`, both on `/components-ui/ad-networks`. `EventsList` and `SimilarSites` became plain lists in the page; `SiteFacts` a small facts grid; `ToolWorkbench`/`ToolResult` are `ToolLayout`. `requireToolPage()` in `lib/pages/registry.ts` reads a tool's h1 from `stack127_tool_pages`. Used by `/ad-network-checker`.

- **Ad networks pages:** `NetworkLogo` (5), `NetworkCard` (1), `NetworkGrid` (1), `Report` family (`Report`, `ReportGroup`, `ReportBlock`, `ReportFigure`, `ReportBars`), `NotPublic`, `SourcesLine`, `AdsTxtPreview`, `SimilarSites`, `AhrefsCredit`. Most should become DataTable, Stats, DetailList and Chart setups, not new components. Their tables are already in DataTable (Phase 1).
- **Data visuals (23 server-drawn charts):** 10 are in use, 13 are used nowhere but the components page (`Donut`, `TypeScale`, `PublisherBlocks`, `AreaLine`, `JoinedLeftBars`, `SwitchFlow`, `AgeStrip`, `Treemap`, and others). Proposal: keep only **BarList** (`RankedBars`, `MoveBars`, `DivergingBars`), **StackBar** (`StackBar`, `SizeStacks`) and **Legend** (`VizLegend`), and draw the rest with Chart.
- **Less used results:** `UiRangeMarker` (1), `UiUnitGrid` (1), `UiTimeline` (1), `UiSteps` (0), `EventsList` (1), `HistoryGantt` (1). Build only if the page that uses them still needs them after its redesign.

## Brand art and icons (keeping, owner's decision 2026-12-09)

stack127's own look stays. Unlike Pragnatics, the site uses stack127's hand-drawn icons, not plain Lucide.

- [x] **Sketch icons**: bring over the generator (`scripts/stack127/icons/generate-sketch-icons.mjs`, uses rough.js) and `app/ui/icons`. They are Lucide shapes redrawn by hand, imported by their Lucide name (177 today). Then switch the sidebar, tab bar and More sheet from Lucide to these.
- [x] **MarkerArt**: hand-drawn figures, made by `scripts/stack127/marker-art/`. Replaces `MarkerArt` (19).
- [x] **Doodle**: small decorative doodles. Replaces `Doodle` (9).
- [x] **EntryHero**: the hero at the top of a page, built on MarkerArt. Replaces `EntryHero` (19). Fit it to the new PageHeader so the page still opens short.
- [x] **PageTitleIcon**: an icon beside the page title. Merge with `CategoryIcon`. Replaces `PageTitleIcon` (4), `CategoryIcon` (9).

## Not bringing over

- **Unused sliders:** `UiSlider`, `UiRangeSlider`, `UiLevelSlider` (0 each).
- **SortNote** (1): a line explaining the sort order; the sort control itself should say it.
- **Prefetch and navigation feedback** (`intent-prefetch`, `navigation-feedback`): Next.js links already prefetch.

## Site pieces (not on the components page, needed before launch)

- [ ] Analytics: Umami, and Google Analytics with the consent banner (`google-analytics-consent`).
- [x] Info page layout for About, Privacy and Terms: `InfoPage` in `components/layout/info-page.tsx` (title with `<mark>`, intro, marker art, `<section>`s in Prose, optional "Last updated"). The pages live in `app/(site-pages)/` like stack127, linked by the "stack127" section bar and the footer.

## Done

- [x] Section bar (2026-12-09): `components/shell/section-bar.tsx`, set in `lib/section-bars.ts`, drawn by the shell. Checked by `npm run bars:check` (11 tests plus every page in `app/`) and by the build. Live on `/ad-networks`; demo on `/components-ui/navigation`.
- [x] DateTimeField uses our own calendar and time list (react-aria), not the browser picker.

- [x] Phase 2 and brand art (2026-12-09), all on `/components-ui`:
  - Meter is two components: `ProgressBar` and `SplitBar` (`components/ui/meter.tsx`).
  - EntryHero is `PageHeader`'s `art` prop (a hand-drawn spot top right on wide screens); `PageHeader` also takes `icon`, `above` (Breadcrumbs) and `below` (PageMeta).
  - CategoryIcon is kept as an icon-key map (`components/icons/category.tsx`); PageTitleIcon is in `components/ui/art.tsx`.
  - Sketch icons: `npm run icons` (scripts/icons), 81 icons, used everywhere including the shell. `npm run check` fails if they are stale.
  - Marker art: `npm run art` (scripts/marker-art) draws every `*.spec.json` in `art/` into `.svg` + `.ts`. Brought over: the site's hero, doodle and spot specs, and one diagram (three-two-one-backups) for the demo.
  - FilterBar opens its filters in a Dialog drawer on every screen size, so the bar stays one row.
  - Chart loads only the ECharts parts it uses (line, bar, pie, SVG), and only on pages with a chart.

- [x] Phase 1 (2026-12-09): all 31 components above, in `components/ui/`, shown on `/components-ui` (dev server only). Extra: `TabLinks` (tabs that are links, in `tabs.tsx`). Search is wired into the sidebar (⌘K) and the phone top bar; its index is `lib/search.ts`.

- [x] App shell: sidebar (rail, hover, pin), phone top bar, tab bar, More sheet, footer.
- [x] Page frames: `Page` (default, prose, full), `PageHeader`, `PageWithAside`, `PageWithNav`.
- [x] Theme toggle, logo (`BrandWordmark`).
