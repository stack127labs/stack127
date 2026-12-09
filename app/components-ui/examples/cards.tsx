import { BookOpen, FolderTree, Globe, Wrench } from "@/components/icons";
import { LinkCard } from "@/components/ui/link-card";
import { Example } from "../gallery";

export function CardsExamples() {
  return (
    <Example
      components={["LinkCard"]}
      note="One card for every link to a page: a tool, a catalog, a directory, a course. The whole card is the link."
      source="components/ui/link-card.tsx"
      title="Link cards"
      usage={`<LinkCard href="/dns-lookup" title="DNS lookup" description="…" icon={<Globe />} />`}
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <LinkCard
          description="Find any DNS record for a domain."
          href="/dns-lookup"
          icon={<Globe strokeWidth={1.75} />}
          title="DNS lookup"
        />
        <LinkCard
          count={{ value: 24, label: "tools" }}
          description="Domains, DNS and name servers."
          href="/developer-tools"
          icon={<Wrench strokeWidth={1.75} />}
          title="Domain tools"
        />
        <LinkCard
          count={{ value: "1,240", label: "apps" }}
          description="Apps you can run on your own server."
          href="/ad-networks"
          icon={<FolderTree strokeWidth={1.75} />}
          title="Self-host apps"
        />
        <LinkCard
          description="No icon, and a description long enough that it gets cut off at the end of the line."
          href="/labs"
          title="A card without an icon"
        />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <LinkCard
          count={{ value: 12, label: "lessons" }}
          href="/labs"
          icon={<BookOpen strokeWidth={1.75} />}
          title="Self-hosting for beginners"
        />
      </div>
    </Example>
  );
}
