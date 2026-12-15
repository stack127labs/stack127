export type LaunchCostKind = "free" | "free_and_paid" | "paid" | "unknown";

export type LaunchLinkType =
  | "dofollow"
  | "nofollow"
  | "ugc"
  | "sponsored"
  | "multiple"
  | "varies"
  | "estimated_nofollow"
  | "none"
  | "unknown";

export type LaunchTrafficBucket = "top_1k" | "top_10k" | "top_100k" | "top_1m" | "below_1m";

export type LaunchSubmissionStatus = "verified" | "unavailable" | "not_found";

export type LaunchBacklinkPolicy = "required" | "optional" | "not_required" | "unknown";

export type LaunchDirectoryRecord = {
  slug: string;
  name: string;
  websiteUrl: string;
  submitUrl: string | null;
  submissionStatus: LaunchSubmissionStatus;
  categories: string[];
  summary: string;
  bestFor: string;
  costKind: LaunchCostKind;
  costTag: string | null;
  lowestPaidPriceUsd: number | null;
  linkTypeKind: LaunchLinkType;
  domainRating: number | null;
  trafficBucket: LaunchTrafficBucket | null;
  listingIndexed: boolean | null;
  reviewWaitLabel: string | null;
  reviewWaitMinDays: number | null;
  reviewWaitMaxDays: number | null;
  backlinkPolicy: LaunchBacklinkPolicy | null;
  requirements: string[];
  checkedOn: string | null;
  updatedAt: string | null;
};

export type LaunchDirectorySort = "dr" | "traffic" | "cost" | "name";

export type LaunchCostFilter = "" | "has-free" | "free-only" | "paid-only";
export type LaunchTrafficFilter = "" | "top_100k" | "top_1m";

export type LaunchDirectoryFilterState = {
  q: string;
  cost: LaunchCostFilter;
  link: LaunchLinkType | "";
  minDr: string;
  traffic: LaunchTrafficFilter;
  verifiedOnly: boolean;
  indexedOnly: boolean;
  sort: LaunchDirectorySort;
  page: number;
};

export type LaunchGroupKind = "collection" | "category";

export type LaunchDirectoryGroup = {
  slug: string;
  kind: LaunchGroupKind;
  label: string;
  href: string;
  /** Short search/SEO title fragment (count and year are added by copy.ts). */
  seoLabel: string;
  /** Highlighted phrase inside the H1 <mark>. */
  markPhrase: string;
  /** Short one-line header description and meta summary. */
  description: string;
  /** Additional keywords for site search. */
  keywords: string;
  /** Predicate deciding membership. Directories may match multiple collections and categories. */
  matches: (directory: LaunchDirectoryRecord) => boolean;
};

export type LaunchSidebarGroupItem = {
  slug: string;
  label: string;
  href: string;
  count: number;
};

export type LaunchSidebarData = {
  totalCount: number;
  collections: LaunchSidebarGroupItem[];
  categories: LaunchSidebarGroupItem[];
};
