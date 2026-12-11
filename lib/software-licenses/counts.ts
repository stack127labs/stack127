import { query } from "@/lib/db";
import { memo } from "@/lib/memo";
import {
  findDirectoryLicenseId,
  type LicenseFamilySummary,
  summarizeLicenseFamilies,
} from "./data";

export type SoftwareLicenseStats = {
  totalApps: number;
  updatedAt: string | null;
  byLicenseId: Record<string, number>;
  families: LicenseFamilySummary[];
};

type LicenseCountRow = {
  license_spdx_id: string | null;
  license: string | null;
  count: number;
};

type TotalRow = {
  total: number;
  updated_at: Date | string | null;
};

/** Live license distribution across all published apps in `public.self_host_apps`. */
export const getSoftwareLicenseStats = memo(async (): Promise<SoftwareLicenseStats> => {
  const [countsResult, totalResult] = await Promise.all([
    query<LicenseCountRow>(
      `select license_spdx_id, license, count(*)::int as count
       from public.self_host_apps
       where published = true
       group by license_spdx_id, license`,
    ),
    query<TotalRow>(
      `select count(*)::int as total, max(updated_at) as updated_at
       from public.self_host_apps
       where published = true`,
    ),
  ]);

  const byLicenseId: Record<string, number> = {};
  for (const row of countsResult.rows) {
    const id = findDirectoryLicenseId(row.license_spdx_id, row.license);
    if (!id) continue;
    byLicenseId[id] = (byLicenseId[id] ?? 0) + Number(row.count);
  }

  const totalApps = Number(totalResult.rows[0]?.total ?? 0);
  const rawUpdated = totalResult.rows[0]?.updated_at;
  const updatedAt = rawUpdated ? new Date(rawUpdated).toISOString() : null;

  return {
    totalApps,
    updatedAt,
    byLicenseId,
    families: summarizeLicenseFamilies(byLicenseId, totalApps),
  };
});
