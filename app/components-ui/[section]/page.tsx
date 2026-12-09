import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import { PageHeader } from "@/components/layout/page";
import { AdNetworksExamples } from "../examples/ad-networks";
import { CardsExamples } from "../examples/cards";
import { ChartsExamples } from "../examples/charts";
import { ContentExamples } from "../examples/content";
import { FeedbackExamples } from "../examples/feedback";
import { FormsExamples } from "../examples/forms";
import { ListsExamples } from "../examples/lists";
import { MediaAndArtExamples } from "../examples/media-and-art";
import { NavigationExamples } from "../examples/navigation";
import { ResultsExamples } from "../examples/results";
import { TablesExamples } from "../examples/tables";
import { gallerySection, gallerySections } from "../sections";

const examples: Record<string, ComponentType> = {
  forms: FormsExamples,
  results: ResultsExamples,
  tables: TablesExamples,
  lists: ListsExamples,
  charts: ChartsExamples,
  "media-and-art": MediaAndArtExamples,
  content: ContentExamples,
  feedback: FeedbackExamples,
  cards: CardsExamples,
  navigation: NavigationExamples,
  "ad-networks": AdNetworksExamples,
};

export function generateStaticParams() {
  return gallerySections.map((section) => ({ section: section.slug }));
}

export const dynamicParams = false;

export default async function ComponentSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { section: slug } = await params;
  const section = gallerySection(slug);
  const Examples = examples[slug];
  if (!section || !Examples) notFound();
  return (
    <>
      <PageHeader description={section.description} title={section.label} />
      <div className="flex flex-col gap-10">
        <Examples />
      </div>
    </>
  );
}
