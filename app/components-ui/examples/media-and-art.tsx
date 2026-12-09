import { siteDoodleArrowLoopArt } from "@/art/site--doodle-arrow-loop";
import { siteDoodlePlantArt } from "@/art/site--doodle-plant";
import { siteDoodleSparkArt } from "@/art/site--doodle-spark";
import { siteDoodleStarArt } from "@/art/site--doodle-star";
import { siteDoodleWaveArt } from "@/art/site--doodle-wave";
import { siteHeroStack127Art } from "@/art/site--hero-stack127";
import { siteSpotDnsToolsArt } from "@/art/site--spot-dns-tools";
import { threeTwoOneBackupsArt } from "@/art/three-two-one-backups";
import * as icons from "@/components/icons";
import { CategoryIcon, categoryIcons } from "@/components/icons/category";
import { PageHeader } from "@/components/layout/page";
import { Doodle, MarkerArt, PageTitleIcon } from "@/components/ui/art";
import { Figure } from "@/components/ui/figure";
import { Example } from "../gallery";

const sketchIcons = Object.entries(icons).filter(
  (entry): entry is [string, icons.SketchIcon] => typeof entry[1] === "function",
);

export function MediaAndArtExamples() {
  return (
    <>
      <Example
        components={["MarkerArt", "Figure"]}
        note="Hand-drawn figures that explain something. Written as a .spec.json in art/, drawn into SVG by `npm run art`, and imported as a string. Nothing is drawn in the browser."
        source="components/ui/art.tsx, figure.tsx, scripts/marker-art/"
        title="Marker art"
        usage={`import { threeTwoOneBackupsArt } from "@/art/three-two-one-backups";

<MarkerArt svg={threeTwoOneBackupsArt} caption="One source, a local copy and an off-site copy." />`}
      >
        <div className="max-w-xl">
          <MarkerArt
            caption="One source needs a local and an off-site backup."
            svg={threeTwoOneBackupsArt}
          />
        </div>
      </Example>

      <Example
        components={["Figure"]}
        note="An image with a caption. Keeps its shape, never grows past the column, and loads lazily unless priority is set."
        source="components/ui/figure.tsx"
        title="Images"
        usage={`<Figure src="/images/setup.png" alt="…" width={1200} height={800} caption="…" />`}
      >
        <div className="max-w-sm">
          <Figure
            alt="The stack127 logo mark"
            caption="An image with a caption."
            height={300}
            src="/apple-touch-icon.png"
            width={300}
          />
        </div>
      </Example>

      <Example
        components={["PageHeader art", "Doodle"]}
        note="The entry hero: PageHeader with art puts a hand-drawn spot at the top right on wide screens. Doodles are decoration only and hidden from screen readers."
        source="components/layout/page.tsx, components/ui/art.tsx"
        title="Hero art and doodles"
        usage={`<PageHeader title="stack127" description="…" art={siteHeroStack127Art} />
<Doodle svg={siteDoodleStarArt} size={72} />`}
      >
        <PageHeader
          art={siteHeroStack127Art}
          description="Tools, directories and guides for building and running software."
          title="stack127"
        />
        <div className="flex flex-wrap items-end gap-6 border-t border-line pt-6">
          {[
            siteDoodleSparkArt,
            siteDoodleStarArt,
            siteDoodlePlantArt,
            siteDoodleWaveArt,
            siteDoodleArrowLoopArt,
            siteSpotDnsToolsArt,
          ].map((svg) => (
            <Doodle key={svg.slice(0, 120)} size={88} svg={svg} />
          ))}
        </div>
      </Example>

      <Example
        components={["PageTitleIcon", "CategoryIcon"]}
        note="PageTitleIcon puts a page's icon beside its title, in the accent color. PageHeader takes it as icon. CategoryIcon turns a stored icon key into an icon."
        source="components/ui/art.tsx, components/icons/category.tsx"
        title="Page icons"
        usage={`<PageHeader title="DNS lookup" icon={<Globe />} />
<CategoryIcon iconKey="database" className="size-5" />`}
      >
        <h3 className="text-2xl">
          <PageTitleIcon>
            <icons.Globe />
          </PageTitleIcon>
          DNS lookup
        </h3>
        <ul className="mt-6 flex flex-wrap gap-4 text-muted">
          {Object.keys(categoryIcons).map((key) => (
            <li className="flex items-center gap-2 text-xs" key={key} title={key}>
              <CategoryIcon className="size-5" iconKey={key} />
            </li>
          ))}
        </ul>
      </Example>

      <Example
        components={["Sketch icons"]}
        note="Every icon on the site: Lucide shapes redrawn by hand. Import by the Lucide name from @/components/icons, then run `npm run icons` to draw any new one."
        source="components/icons/, scripts/icons/"
        title={`Sketch icons (${sketchIcons.length})`}
        usage={`import { Globe } from "@/components/icons";`}
      >
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2">
          {sketchIcons.map(([name, Icon]) => (
            <li
              className="flex flex-col items-center gap-2 rounded-md border border-line px-2 py-3 text-center"
              key={name}
            >
              <Icon className="size-6" />
              <span className="w-full truncate font-mono text-[0.6875rem] text-faint">{name}</span>
            </li>
          ))}
        </ul>
      </Example>
    </>
  );
}
