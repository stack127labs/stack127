"use client";

import { Search } from "@/components/icons";
import { SectionBarView } from "@/components/shell/section-bar";
import { AdSlot } from "@/components/ui/ad-slot";
import { Button } from "@/components/ui/button";
import { Breadcrumbs, PageMeta, SectionHeader, ToolLayout } from "@/components/ui/page-parts";
import { RelatedList } from "@/components/ui/related-list";
import { PrimaryResult } from "@/components/ui/results";
import { openSearch } from "@/components/ui/search-dialog";
import { SectionNav } from "@/components/ui/section-nav";
import { TabLinks, Tabs } from "@/components/ui/tabs";
import { TextField } from "@/components/ui/text-field";
import { Example } from "../gallery";

export function NavigationExamples() {
  return (
    <>
      <Example
        components={["SectionBar"]}
        note="A row of related pages under the top of the page. Pages don't add it themselves: lib/section-bars.ts lists each bar's links, and any page whose URL matches gets that bar, wherever its file lives. A page can match only one bar; npm run check and the build fail otherwise. Live: /ad-networks."
        source="components/shell/section-bar.tsx"
        title="Section bar"
        usage={`// lib/section-bars.ts
adNetworks: {
  label: "Ad networks",
  href: "/ad-networks",
  links: [
    { label: "Directory", href: "/ad-networks", also: ["/ad-networks/*"] },
    { label: "Niches", href: "/ad-networks/niches", also: ["/ad-networks/niches/*"] },
    { label: "Stats", href: "/ad-networks/stats" },
  ],
},`}
      >
        <div className="overflow-hidden rounded-md border border-line">
          <SectionBarView
            bar={{
              label: "Ad networks",
              href: "/components-ui/navigation",
              links: [
                { label: "Directory", href: "/components-ui/navigation#directory" },
                { label: "Niches", href: "/components-ui/navigation#niches" },
                { label: "Stats", href: "/components-ui/navigation#stats" },
              ],
            }}
            current="/components-ui/navigation#stats"
          />
          <div className="h-16 bg-surface" />
        </div>
      </Example>

      <Example
        components={["Tabs", "TabLinks"]}
        note="Tabs switch views inside a page (arrow keys move between them). TabLinks are the pages of one section, shown as tabs."
        source="components/ui/tabs.tsx"
        title="Tabs"
        usage={`<Tabs label="Result views" items={[{ id: "summary", label: "Summary", content: … }]} />
<TabLinks label="Components" items={[{ href: "/components-ui/forms", label: "Forms" }]} />`}
      >
        <div className="flex flex-col gap-8">
          <Tabs
            items={[
              {
                id: "summary",
                label: "Summary",
                content: <p className="text-muted">The short answer.</p>,
              },
              {
                id: "records",
                label: "Records",
                content: <p className="text-muted">Every record found.</p>,
              },
              {
                id: "raw",
                label: "Raw",
                content: <p className="text-muted">The raw server answer.</p>,
              },
            ]}
            label="Result views"
          />
          <TabLinks
            items={[
              { href: "/components-ui/forms", label: "Forms" },
              { href: "/components-ui/results", label: "Results" },
              { href: "/components-ui/navigation", label: "Navigation" },
            ]}
            label="Component sections"
          />
        </div>
      </Example>

      <Example
        components={["SectionNav"]}
        note="The left menu of a multi-page section (lessons, chapters, this page's menu). On small screens it folds into one button showing the current page."
        source="components/ui/section-nav.tsx"
        title="Section menu"
        usage={`<PageWithNav nav={<SectionNav label="Lessons" groups={[{ label: "Basics", items: [...] }]} />}>…</PageWithNav>`}
      >
        <div className="max-w-64">
          <SectionNav
            groups={[
              {
                label: "Start here",
                items: [
                  {
                    href: "/components-ui/navigation",
                    label: "What self-hosting is",
                    note: "5 min",
                  },
                  { href: "/components-ui/forms", label: "Pick a machine", note: "8 min" },
                ],
              },
              {
                label: "Basics",
                items: [
                  { href: "/components-ui/results", label: "Install Docker", note: "10 min" },
                  { href: "/components-ui/tables", label: "Your first app", note: "12 min" },
                ],
              },
            ]}
            label="Lessons"
          />
        </div>
      </Example>

      <Example
        components={["Breadcrumbs", "PageMeta"]}
        note="Breadcrumbs sit above the title and add breadcrumb data for Google. PageMeta is one quiet line of facts under it."
        source="components/ui/page-parts.tsx"
        title="Above and below the title"
        usage={`<Breadcrumbs items={[{ label: "DNS tools", href: "/dns-tools" }, { label: "DNS lookup" }]} />
<PageMeta updated="2026-12-09" items={["24 tools"]} />`}
      >
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "DNS tools", href: "#" },
            { label: "DNS lookup" },
          ]}
        />
        <h3 className="text-2xl">DNS lookup</h3>
        <PageMeta className="mt-2" items={["Free", "No sign-up"]} updated="2026-12-09" />
      </Example>

      <Example
        components={["SectionHeader"]}
        note="A heading for a block inside a page, with a short note and an optional action."
        source="components/ui/page-parts.tsx"
        title="Block headings"
      >
        <SectionHeader
          action={<Button size="sm">See all</Button>}
          note="Sorted by stars."
          title="Popular apps"
        />
        <div className="h-16 rounded-md border border-dashed border-line-strong" />
      </Example>

      <Example
        components={["ToolLayout"]}
        note="The working part of a tool page: inputs on the left, the result on the right. Stacks on small screens."
        source="components/ui/page-parts.tsx"
        title="Tool layout"
        usage={`<ToolLayout input={<TextField label="Domain" />} result={<PrimaryResult … />} />`}
      >
        <ToolLayout
          input={
            <>
              <TextField defaultValue="example.com" label="Domain" />
              <Button variant="primary">Look up</Button>
            </>
          }
          result={
            <PrimaryResult label="A record" lead="One address found." value="93.184.216.34" />
          }
        />
      </Example>

      <Example
        components={["RelatedList"]}
        note="Links to related pages, beside a tool's article (under it on phones). RelatedPages (components/layout/related-pages.tsx) fills it on the server from registry slugs, using each page's short label and only published pages."
        source="components/ui/related-list.tsx"
        title="Related pages"
        usage={`<RelatedPages slugs={["ad-networks", "ad-networks/stats"]} />`}
      >
        <div className="max-w-64">
          <RelatedList
            links={[
              { label: "Ad networks", href: "/ad-networks" },
              { label: "Niches", href: "/ad-networks/niches" },
              { label: "Stats", href: "/ad-networks/stats" },
            ]}
          />
        </div>
      </Example>

      <Example
        components={["AdSlot"]}
        note="Reserves the ad's height before it loads, so the page never jumps. Shows a dashed box on the dev server."
        source="components/ui/ad-slot.tsx"
        title="Ad slot"
        usage={`<AdSlot slot="tool-below-result" size="rectangle" />`}
      >
        <div className="max-w-md">
          <AdSlot size="banner" slot="demo-banner" />
        </div>
      </Example>

      <Example
        components={["SearchDialog"]}
        note="Site search. Mounted once in the shell. Opens with ⌘K, Ctrl+K or /, from the sidebar, or with openSearch()."
        source="components/ui/search-dialog.tsx, lib/search.ts"
        title="Search"
      >
        <Button icon={<Search aria-hidden />} onClick={openSearch}>
          Open search
        </Button>
      </Example>

      <Example
        components={["JsonLd"]}
        note="Adds schema.org structured data for Google to the page HTML. Faq and Breadcrumbs use it already."
        source="components/ui/json-ld.tsx"
        title="Structured data"
        usage={`<JsonLd data={{ "@context": "https://schema.org", "@type": "SoftwareApplication", name: "DNS lookup" }} />`}
      >
        <p className="text-sm text-muted">Renders nothing visible.</p>
      </Example>
    </>
  );
}
