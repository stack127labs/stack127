export type SelfHostCategory = {
  slug: string;
  name: string;
  count: number;
};

export type SelfHostCategoryRef = {
  slug: string;
  name: string;
};

export type SelfHostSourceModel = "open_source" | "source_available" | "closed_source" | "unknown";

export type SelfHostMaintenanceStatus = "active" | "slow" | "stale" | "archived" | "unknown";

export type SelfHostDockerSupport = "official" | "community" | "none" | "unknown";

export type SelfHostAppRecord = {
  slug: string;
  name: string;
  summary: string;
  iconUrl: string | null;
  categories: SelfHostCategoryRef[];
  sourceCodeUrl: string | null;
  sourceCodeHost: string | null;
  stars: number | null;
  /** Optional 30-day star gain when star history is available (Step 2a). */
  starsGain30d?: number | null;
  /** Repository creation ISO date, used as a rising-velocity fallback until star history exists. */
  repoCreatedAt?: string | null;
  maintenanceStatus: SelfHostMaintenanceStatus;
  lastCommitAt: string | null;
  releaseVersion: string | null;
  releasePublishedAt: string | null;
  ramMinMb: number | null;
  ramMaxMb: number | null;
  storageProfile: string | null;
  storageMinGb: number | null;
  storageMaxGb: number | null;
  requiresDatabase: boolean | null;
  databaseTypes: string[];
  dockerSupport: SelfHostDockerSupport;
  composeSupport: boolean | null;
  installMethods: string[];
  licenseId: string | null;
  licenseLabel: string | null;
  sourceModel: SelfHostSourceModel;
  surfaces: string[];
  popularityScore: number;
  publisherName: string | null;
};

export const SELF_HOST_APPS_SORTS = [
  "recommended",
  "stars",
  "updated",
  "lowest-ram",
  "name",
] as const;
export type SelfHostAppsSort = (typeof SELF_HOST_APPS_SORTS)[number];

export const SELF_HOST_RAM_TIERS = ["under-512mb", "under-1gb", "1-2gb", "2-4gb", "4gb+"] as const;
export type SelfHostRamTier = (typeof SELF_HOST_RAM_TIERS)[number];

export const SELF_HOST_STORAGE_TIERS = ["tiny", "low", "medium", "high", "depends"] as const;
export type SelfHostStorageTier = (typeof SELF_HOST_STORAGE_TIERS)[number];

export const SELF_HOST_SOURCE_MODELS: readonly SelfHostSourceModel[] = [
  "open_source",
  "source_available",
  "closed_source",
  "unknown",
];

export const SELF_HOST_MAINTENANCE_VALUES: readonly SelfHostMaintenanceStatus[] = [
  "active",
  "slow",
  "stale",
  "archived",
  "unknown",
];

export const SELF_HOST_SIGNALS = ["mobile", "no-db", "database", "compose"] as const;
export type SelfHostSignal = (typeof SELF_HOST_SIGNALS)[number];

export type SelfHostAppsSearchParams = {
  q: string;
  sort: SelfHostAppsSort;
  page: number;
  category: string[];
  license: string[];
  source: SelfHostSourceModel[];
  docker: string[];
  install: string[];
  ram: SelfHostRamTier | "";
  storage: SelfHostStorageTier | "";
  maintenance: SelfHostMaintenanceStatus[];
  hideArchived: boolean;
  signal: SelfHostSignal[];
};

export type SelfHostAppsFacetOption = {
  value: string;
  label: string;
  count: number;
};

export type SelfHostAppsSearchFacets = {
  categories: SelfHostAppsFacetOption[];
  licenses: SelfHostAppsFacetOption[];
  installMethods: SelfHostAppsFacetOption[];
};

export type SelfHostAppsSearchResponse = {
  apps: SelfHostAppRecord[];
  total: number;
  catalogTotal: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  facets: SelfHostAppsSearchFacets;
  referenceDate: string;
};
