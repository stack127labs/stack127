import { Laptop } from "@/components/icons";
import { PageHeader } from "@/components/layout/page";
import { MarkedTitle, RegistryJsonLd } from "@/components/layout/registry";
import { RelatedPages } from "@/components/layout/related-pages";
import { ToolPage } from "@/components/layout/tool-page";
import { Prose } from "@/components/ui/content";
import { pageStructuredData, registryPageMetadata, updatedDate } from "@/lib/pages/copy";
import { getPublicationState, requirePageState } from "@/lib/pages/registry";
import { loadShortcutApp, shortcutAppCatalog } from "@/lib/shortcuts";
import Article from "./content/article.mdx";
import { shortcutsCheatsheetGeneratorCopy } from "./copy";
import { ShortcutsCheatsheetClient } from "./shortcuts-cheatsheet-client";

const path = "/shortcuts-cheatsheet-generator";

export async function generateMetadata() {
  const state = await getPublicationState(path);
  return registryPageMetadata(state, shortcutsCheatsheetGeneratorCopy());
}

export default async function ShortcutsCheatsheetGeneratorPage() {
  const state = await requirePageState(path);
  const copy = shortcutsCheatsheetGeneratorCopy();
  const initialApp = await loadShortcutApp("vscode");
  if (!initialApp) {
    throw new Error("Default shortcut app (vscode) could not be loaded.");
  }

  const structuredData = pageStructuredData(state, copy, {
    updated: updatedDate(state),
    crumbs: [{ label: "Shortcuts cheatsheet generator", href: path }],
    extra: { applicationCategory: "UtilitiesApplication", operatingSystem: "Any" },
  });

  return (
    <ToolPage
      article={
        <Prose>
          <Article />
        </Prose>
      }
      header={
        <>
          <RegistryJsonLd data={structuredData} />
          <PageHeader
            description="Generate clean printable keyboard shortcut cheatsheets for 218 apps. Filter by OS and category, then print PDF or export Markdown and HTML."
            icon={<Laptop strokeWidth={2.2} />}
            title={<MarkedTitle title={copy.h1} />}
          />
        </>
      }
      related={
        <RelatedPages
          slugs={[
            "chmod-calculator",
            "docker-compose-checker",
            "dockerignore-tester",
            "rsync-filter-tester",
          ]}
        />
      }
    >
      <ShortcutsCheatsheetClient catalog={shortcutAppCatalog} initialApp={initialApp} />
    </ToolPage>
  );
}
