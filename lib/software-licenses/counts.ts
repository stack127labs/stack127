import { memo } from "@/lib/memo";
import { getSelfHostAppCatalog } from "@/lib/self-host-apps/data";
import { type LicenseFamilySummary, summarizeLicenseFamilies } from "./data";

export type SoftwareLicenseStats = {
  totalApps: number;
  updatedAt: string | null;
  byLicenseId: Record<string, number>;
  families: LicenseFamilySummary[];
};

/**
 * Live license distribution across all published self-hostable apps.
 * Derived directly from `getSelfHostAppCatalog()` so every "Browse N apps" count
 * on `/software-licenses-for-self-hosting` matches `/self-host-apps?license=<id>` exactly.
 */
export const getSoftwareLicenseStats = memo(async (): Promise<SoftwareLicenseStats> => {
  const catalog = await getSelfHostAppCatalog();
  const byLicenseId: Record<string, number> = {};

  for (const app of catalog.apps) {
    if (!app.licenseId) continue;
    byLicenseId[app.licenseId] = (byLicenseId[app.licenseId] ?? 0) + 1;
  }

  const totalApps = catalog.apps.length;

  return {
    totalApps,
    updatedAt: catalog.updatedAt,
    byLicenseId,
    families: summarizeLicenseFamilies(byLicenseId, totalApps),
  };
});
