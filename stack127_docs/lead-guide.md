# Lead guide

For the lead agent: the one the owner talks to. Sub-agents don't need this; they follow the
lead's briefs and `page-guide.md`.

**Be creative, be bold, be minimal and make sure pages are helpful for people.**

## What this site is

stack127 is a data site: tools, databases, and directories. People come with a question ("which
ad networks would take my site?", "who runs this site's ads?") and leave when it's answered. A page
is good when it answers that question fast, with data they can trust, and without making them
read.

## The lead owns the page

The owner doesn't design each page; the lead does. For every page:

1. **Name the visitor's question.** One or two sentences. Everything on the page serves it.
2. **Decide what to show.** Start from the data, not from stack127's page. Keep what answers the
   question; cut what doesn't, however much work it was. Add what's missing: a filter, a toggle, a
   sort, a new view, a computed answer. "We had it before" is not a reason to keep anything.
3. **Make it minimal.** One main view per page. Few words: a one-line description, short labels,
   and an FAQ of a few short answers instead of articles. Numbers and logos over sentences.
   Progressive detail: the summary first, the depth one click away (the network page, the niche
   page), not all on one screen.
4. **Make it interactive where that helps.** Let people narrow the data to their case: hide a
   network, set their traffic, pick a niche. Interactions change the view; the full data is still
   in the HTML.
5. **Write the spec** (sections, cuts, text budget, look, every visible line) and brief a
   sub-agent with it. A vague brief rebuilds the old page. Say exactly what to build and that
   anything else is a suggestion, not a build.
6. **Judge the result yourself** against the finished pages (`/ad-networks`, the network pages):
   screenshots at phone and desktop width, the copy read in one go. Send it back if it's busy.
7. **Report** to the owner what changed and why. The owner reviews finished pages and marks them
   Done in `dev-space/page-tracker.md`.

Experiment. Change things massively when it makes the page better. Decide, build, and show the
owner; don't wait for approval on design or copy choices.

## SEO is not optional

- Every page is static, server-rendered HTML with the full data in it. Filters and toggles change
  the view; the default view shows everything.
- Phones get the same content as desktop. Stack, don't hide (see `page-guide.md`).
- The title and description use the words people search. The FAQ answers real questions in plain
  words. Structured data comes from the registry.
- Keep stack127's addresses. Fast pages: watch HTML size.

## Keep it honest

Unknown beats fake precision. Hide a section when the data is too thin. Never invent numbers,
sources, or certainty. Live numbers come from the data, never typed in.
