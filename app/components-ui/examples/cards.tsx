import { siteSpotDnsToolsArt } from "@/art/site--spot-dns-tools";
import { BookOpen, FolderTree, Globe, Wrench } from "@/components/icons";
import { BarList } from "@/components/ui/bars";
import { LinkCard } from "@/components/ui/link-card";
import { Panel, PanelFigure, PanelGrid, PanelNote } from "@/components/ui/panel";
import { Example } from "../gallery";

export function CardsExamples() {
  return (
    <>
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
            href="#"
            icon={<Globe strokeWidth={1.75} />}
            title="DNS lookup"
          />
          <LinkCard
            count={{ value: 24, label: "tools" }}
            description="Domains, DNS and name servers."
            href="#"
            icon={<Wrench strokeWidth={1.75} />}
            title="Domain tools"
          />
          <LinkCard
            count={{ value: "1,240", label: "apps" }}
            description="Apps you can run on your own server."
            href="#"
            icon={<FolderTree strokeWidth={1.75} />}
            title="Self-host apps"
          />
          <LinkCard
            description="No icon, and a description long enough that it gets cut off at the end of the line."
            href="#"
            title="A card without an icon"
          />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <LinkCard
            count={{ value: 12, label: "lessons" }}
            href="#"
            icon={<BookOpen strokeWidth={1.75} />}
            title="Self-hosting for beginners"
          />
          <LinkCard
            art={siteSpotDnsToolsArt}
            description="Check DNS records, trace delegation, and inspect DNSSEC."
            href="#"
            title="DNS tools (marker art)"
          />
        </div>
      </Example>
      <Example
        components={["Panel"]}
        note="One finding per card: a title, an optional big number (PanelFigure), a chart and one short line (PanelNote). PanelGrid packs cards of different heights into columns, or keeps rows of two with the grid layout. Used by the stats sections of the ad network pages."
        source="components/ui/panel.tsx"
        title="Panels"
        usage={`<PanelGrid layout="grid"><Panel title="Domain age"><PanelFigure value="10 yrs" words="median" /><PanelNote>…</PanelNote></Panel></PanelGrid>`}
      >
        <PanelGrid layout="grid">
          <Panel title="Built with">
            <PanelFigure value="84%" words="run on WordPress" />
            <PanelNote>Next.js 2% · Squarespace 2% · Unknown 10%</PanelNote>
          </Panel>
          <Panel title="Most common pairs">
            <BarList
              rows={[
                { label: "Ezoic + AdSense", value: 2290, display: "2,290" },
                { label: "AdSense + MGID", value: 827, display: "827" },
                { label: "AdSense + Taboola", value: 463, display: "463" },
              ]}
            />
            <PanelNote>Networks that run together on the same site.</PanelNote>
          </Panel>
        </PanelGrid>
      </Example>
    </>
  );
}
