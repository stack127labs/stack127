# stack127 UI

The new stack127 website: a clean, minimal redesign in the style of Pragnatics, with stack127's colors and fonts. Built here from scratch, then stack127's pages move over one at a time. URLs stay the same as the live site.

## Run it

```sh
npm install
npm run dev      # http://localhost:3440 (also on the Tailscale IP)
npm run check    # Biome lint + TypeScript
npm run build    # production build; every page should be static (○)
npm run icons    # redraw the sketch icons after importing a new one from @/components/icons
npm run art      # draw marker art from art/*.spec.json into .svg and .ts
npm run bars:check  # section bar tests, and no page matches two bars (also runs before every build)
```

### Dev server on the MacBook Pro

On the MacBook Pro the dev server runs as a LaunchAgent, so it starts at login and comes back by
itself after a crash or when `npm run build` stops it: http://100.91.14.95:3440. Don't run a
second `npm run dev` there; port 3440 is taken. The plist is
`scripts/dev-server/com.ravitejaknts.stack127ui-dev.plist`. Install or update it with:

```sh
mkdir -p ~/.local/state/stack127ui-dev
cp scripts/dev-server/com.ravitejaknts.stack127ui-dev.plist ~/Library/LaunchAgents/
launchctl bootout gui/$(id -u)/com.ravitejaknts.stack127ui-dev 2>/dev/null
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.ravitejaknts.stack127ui-dev.plist
```

Restart it with `launchctl kickstart -k gui/$(id -u)/com.ravitejaknts.stack127ui-dev`. Logs:
`~/.local/state/stack127ui-dev/dev.log`. It is on the automation dashboard as
`macbook-pro/com.ravitejaknts.stack127ui-dev`.

Settings: copy `.env.example` to `.env.local`. Search engines are blocked (`noindex`, `robots.txt` disallow) until `SITE_INDEXING=true`.

## How it is organized

| Path                         | What it is                                                                                                                                                                                    |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/globals.css`            | Design tokens (colors, fonts, sizes) and base styles. The only place colors are defined. Tailwind names: `bg-bg`, `bg-surface`, `text-fg`, `text-muted`, `border-line`, `text-accent-text`, … |
| `app/layout.tsx`             | Root layout: fonts, site metadata, theme script, the app shell.                                                                                                                               |
| `components/shell/`          | The frame: desktop sidebar (icon rail that expands on hover, pin to keep open), phone top bar, bottom tab bar and "More" sheet, footer.                                                       |
| `components/layout/page.tsx` | Page frames: `Page` (default, `prose`, `full`), `PageHeader`, `PageWithAside`, `PageWithNav`. Every page uses one.                                                                            |
| `components/ui/`             | The shared components (buttons, fields, tables, results, …). See them all at `/components-ui` on the dev server; it is a 404 in production.                                                   |
| `components/icons/`          | The sketch icon set (generated) and `category.tsx`. Import icons from `@/components/icons`, never from `lucide-react`.                                                                        |
| `art/`                       | Marker art: `*.spec.json` in, generated `.svg` and `.ts` out. Import the `.ts` from `@/art/...`.                                                                                              |
| `scripts/`                   | The icon and marker art generators, ported from stack127.                                                                                                                                     |
| `app/components-ui/`         | The components page. Add an example here for every new component.                                                                                                                             |
| `lib/navigation.ts`          | The one navigation list for sidebar, tab bar, sheet and sitemap.                                                                                                                              |
| `lib/metadata.ts`            | `pageMetadata()`: title, description and canonical URL for each page.                                                                                                                         |
| `lib/preferences.ts`         | Theme and sidebar preferences (localStorage, applied before first paint).                                                                                                                     |
| `lib/site.ts`                | Site name, address and the indexing switch.                                                                                                                                                   |
| `dev-space/`                 | Working notes. `components.md` is the components to-do tracker.                                                                                                                               |
| `stack127_docs/`             | Long-term docs. Start with `page-guide.md` before building a page.                                                                                                                            |

## Rules

- Server-rendered and static by default. A page only becomes dynamic on purpose.
- Colors only through the tokens. No hex values in components.
- Short pages: a title, at most one line of description, then the content. No filler text.
- `components/layout/placeholder.tsx` fills pages that are not built yet: the home page and `/labs`.
- The sidebar lists only sections whose pages exist here. Add a section to `lib/navigation.ts` when its pages move over, at stack127's address. Pages of a section that live outside its address go in that item's `also`, so the sidebar marks it as current.
- Tool and directory pages are full width (`<Page width="full">`).

## Section bars

A section bar is the thin row of related links at the top of some pages (for example Directory, Niches, Stats, Checker). Pages never add it themselves. `lib/section-bars.ts` lists each bar and its links, and any page whose URL matches a link gets that bar, wherever its file is. Tools stay at the site root.

- A link matches its own `href`. `also` adds more pages to it: `*` is any one part of the URL (like a `[slug]` folder), a last `**` is any depth.
- Inside one bar, an exact page beats a `*` pattern. That is the only tie-break.
- A page can match only one bar. `npm run bars:check` (part of `npm run check`, and run before `npm run build`) fails if two bars can match the same page, and the build fails on its own if a page does.

## Pages brought over from stack127

- `app/(site-pages)/`: home, About, Labs, Privacy, Terms, the same folder as stack127. The brackets keep the folder name out of the URL. About, Privacy and Terms use `InfoPage` and keep stack127's text word for word.
