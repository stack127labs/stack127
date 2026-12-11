import {
  ChartColumn,
  FileText,
  Gauge,
  Image,
  ListFilter,
  Megaphone,
  MessageSquare,
  MousePointerClick,
  Signpost,
  type SketchIcon,
  SquareStack,
  Table2,
} from "@/components/icons";

export type GallerySection = {
  slug: string;
  label: string;
  description: string;
  icon: SketchIcon;
  /** The components this section shows, in page order. */
  components: string[];
};

/** The component library, grouped by what a component does. Any page can use any of them. */
export const gallerySections: GallerySection[] = [
  {
    slug: "forms",
    label: "Forms and actions",
    description:
      "Buttons, fields, dropdowns, choices, dates, repeated rows, file uploads and show-more sections.",
    icon: MousePointerClick,
    components: [
      "Button",
      "ButtonRow",
      "ActionButton",
      "Field",
      "TextField",
      "TextArea",
      "NumberField",
      "Select",
      "ChoiceGroup",
      "Checkbox",
      "Switch",
      "Disclosure",
      "DateTimeField",
      "RepeatableList",
      "FileUpload",
    ],
  },
  {
    slug: "results",
    label: "Results",
    description: "The main answer, numbers, label/value rows, status words, bars and code output.",
    icon: Gauge,
    components: [
      "PrimaryResult",
      "Stats",
      "DetailList",
      "Badge",
      "StatusDot",
      "StepTimeline",
      "MatrixGrid",
      "BlueprintFrame",
      "ProgressBar",
      "SplitBar",
      "CodeBlock",
    ],
  },
  {
    slug: "tables",
    label: "Tables",
    description: "The one table for tools, directories and reports.",
    icon: Table2,
    components: ["DataTable"],
  },
  {
    slug: "lists",
    label: "Lists and filters",
    description:
      "The filter bar, record cards, page links and the details drawer that every directory uses.",
    icon: ListFilter,
    components: ["FilterBar", "RecordCard", "Pagination", "Dialog"],
  },
  {
    slug: "charts",
    label: "Charts",
    description:
      "Line, area, bar and donut charts in the site's colors, small HTML bar charts, a bubble scatter, and a view switch.",
    icon: ChartColumn,
    components: [
      "Chart",
      "BarList",
      "ColumnBars",
      "StackBars",
      "SplitBars",
      "WaterfallBars",
      "Scatter",
      "SwitchViews",
    ],
  },
  {
    slug: "content",
    label: "Content",
    description: "Reading text, notes and warnings, and questions.",
    icon: FileText,
    components: ["Prose", "Callout", "Faq"],
  },
  {
    slug: "media-and-art",
    label: "Media and art",
    description:
      "Images and diagrams, hand-drawn marker art, doodles, page icons and the sketch icon set.",
    icon: Image,
    components: [
      "Figure",
      "MarkerArt",
      "Doodle",
      "PageHeader art",
      "PageTitleIcon",
      "CategoryIcon",
      "Sketch icons",
    ],
  },
  {
    slug: "feedback",
    label: "Feedback",
    description: "Messages after an action, and empty, loading and error panels.",
    icon: MessageSquare,
    components: ["StatusMessage", "EmptyState"],
  },
  {
    slug: "cards",
    label: "Cards",
    description: "Cards that link to a page, and panels for one finding each.",
    icon: SquareStack,
    components: ["LinkCard", "Panel"],
  },
  {
    slug: "navigation",
    label: "Navigation and page",
    description:
      "The section bar, tabs, section menus, breadcrumbs, page meta, block headings, the tool layout, ads, search and structured data.",
    icon: Signpost,
    components: [
      "SectionBar",
      "Tabs",
      "TabLinks",
      "SectionNav",
      "Breadcrumbs",
      "PageMeta",
      "SectionHeader",
      "ToolLayout",
      "RelatedList",
      "AdSlot",
      "SearchDialog",
      "JsonLd",
    ],
  },
  {
    slug: "ad-networks",
    label: "Ad networks",
    description:
      "The network card, the sites table and their parts, used across the ad network pages.",
    icon: Megaphone,
    components: [
      "NetworkCard",
      "NetworkGrid",
      "NetworkLogo",
      "NicheIcon",
      "AhrefsCredit",
      "SitesTable",
      "TrafficMeter",
      "DrValue",
    ],
  },
];

export function gallerySection(slug: string) {
  return gallerySections.find((section) => section.slug === slug);
}
