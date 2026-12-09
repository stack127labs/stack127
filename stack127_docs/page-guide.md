# Building and bringing over pages

How to build a page here, or bring one over from stack127. Read it before you start a page.
`/ad-networks` is the example to copy: little text, data shown as cards, one short article at the
end.

## Writing

The page shows; the text only connects, explains, and guides. Most pages get shorter than they
were on stack127.

- Title: what the page is, in the words people search. Keep stack127's title unless the owner
  agrees a new one. It comes from the page registry, so don't hard-code it.
- Intro: one or two sentences, with the page's key numbers in **bold**. No "Welcome to" or
  "In this guide".
- Labels, buttons, and placeholders: a few words. "Find a network, site or niche", not
  "Search for an ad network, website or niche here".
- Put each limit or credit next to the thing it limits. For example, "Avg DR is the average
  Domain Rating by Ahrefs" goes under the cards that show DR.
- An article at the end answers how and why: how the data is counted, what a number means.
  Short paragraphs, plain words, no repeats of what the cards already show.
- Say each thing once. If the reader wouldn't miss a line, cut it.
- Unknown beats fake precision. Never invent numbers, sources, or certainty.
- Live numbers in text come from the data, never typed in. An MDX article gets them as props:
  `<Article sites={formatCount(data.listed)} />` and `{props.sites}` in the MDX.

**Info pages** (About, Privacy, Terms) are the exception: their text is copied from stack127
word for word. They hold promises and legal meaning, so nothing gets cut.

## Rebuild, don't port

We are moving away from stack127's pages, not copying them. stack127 is a reference for what the
data means and which addresses exist, never for sections, components, or copy. Matching "the same
data as live" is how the first checker and the first niche pages came out cluttered.

Every page gets a written spec before it is built, and the owner approves it. The spec says:

- **Sections**, in order, and exactly what each one shows. Anything not listed is not built.
- **Cuts**: what the stack127 version has that we leave out.
- **Text budget**: e.g. a one-sentence description, labels of a few words, at most N words before
  the main content, an FAQ of at most 3 short answers or no article at all.
- **Look**: which finished page to match, and which components to use.
- **Text**: every visible line, so the owner can read the whole page's copy at once.

The builder builds the spec and lists anything extra as a suggestion instead of building it.

## Phones get the same content

Google indexes the phone version of a page, and phone visitors should see everything desktop
visitors see. Never hide content on small screens (no `hidden`/`max-md:hidden` on data, no table
columns that disappear). Stack it instead: a table row puts its extra values under the main cell
on phones. Hiding chrome (a long pagination list, a duplicate nav) is fine.

## Text changes need the owner's OK

When a page moves over, every change to its visible text is listed for the owner as old → new,
including removed text, before the work is pushed. Design choices that change what a visitor sees
(a removed button, a hidden breadcrumb, a new sort order) are listed the same way.

## Page patterns

| Pattern        | Use it for                                                  | Built from                                                                    |
| -------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Info page      | About, Privacy, Terms                                       | `components/layout/info-page.tsx`                                             |
| Directory page | A list of records with search and sort, like `/ad-networks` | `Page width="full"`, `PageHeader`, a client browser component, an MDX article |
| Placeholder    | A real address whose page isn't built yet (`/`, `/labs`)    | `components/layout/placeholder.tsx`                                           |

A directory page lives in `app/(directories)/<slug>/`:

- `page.tsx`: a server component. Loads the data, the registry row, and the metadata, then
  renders the header, the browser, and the article.
- `<name>-browser.tsx`: the client part (search, sort, filters). It gets plain data as props
  and never talks to the database.
- `content/article.mdx`: the article. Prose components come from `mdx-components.tsx`.

Shared pieces for a page family go in `components/<family>/` and `lib/<family>/`. A component
two families use moves to `components/ui/` and gets a demo in `/components-ui`.

## Data

- Read data only through `lib/db.ts`. It forces every query to be read-only, whatever the URL
  says. This app never writes to the database.
- Loaders live in `lib/<family>/` and wrap their queries in `memo` from `lib/memo.ts`.
- Titles, descriptions, dates, and published state come from stack127's page registry through
  `lib/pages/registry.ts`. `requireDirectoryPage()` and `requirePublishedPage()` need the page's
  own published row, or the page is a 404. `getPublicationState()` lets a path with no row of
  its own borrow its nearest published parent: it is shown, but not indexed, and its canonical
  points at the parent.
- Pages are static. Data refreshes when the site is rebuilt.
- `npm run data:check` runs the loaders against the database and prints their counts. It
  shows the connection and loaders work; it doesn't prove the numbers are right.

## Addresses and navigation

- Keep stack127's address for every page, exactly. Don't add pages at addresses stack127 doesn't
  have.
- Add a sidebar section in `lib/navigation.ts` only when its pages exist here. Pages of the
  section that live outside its address go in its `also`, once they exist: the sitemap lists
  every `also` address.
- A section bar in `lib/section-bars.ts` lists only pages that exist or are being built in the
  same piece of work. A page can match only one bar; the check fails otherwise.
- Add the page to `lib/search.ts` and `app/sitemap.ts`.

## Before you hand it over

1. `npm run check` and `npm run build` pass, and the build lists the page as static (`○`).
2. Screenshots at 1440px and 390px, in light and dark. Look at them: spacing, empty states,
   long names, and cards with less data than usual.
3. Keyboard: every control is reachable with Tab and shows a focus ring.
4. Numbers on the page match stack127's live page, or the difference is explained.
5. The list of text changes (old → new) and design choices, for the owner.
6. A `reviewer` reviews the commits before they are pushed.
