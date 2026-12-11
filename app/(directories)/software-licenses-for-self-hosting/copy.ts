import { countLabel, type PageCopy } from "@/lib/pages/copy";
import { softwareLicenses } from "@/lib/software-licenses/data";

export const softwareLicensesPath = "/software-licenses-for-self-hosting";
export const softwareLicensesCrumb = {
  label: "Software licenses",
  href: softwareLicensesPath,
};

export function softwareLicensesCopy(totalApps: number): PageCopy {
  const licenseCount = softwareLicenses.length;
  const appsCount = totalApps > 0 ? countLabel(totalApps) : "thousands of";
  return {
    title: `${licenseCount} Software Licenses for Self-Hosting (MIT, AGPL, GPL, BSL)`,
    h1: `${licenseCount} <mark>software licenses</mark> for self-hosting, explained simply`,
    description: `Compare ${licenseCount} licenses across ${appsCount} self-hosted apps. See what MIT, GPL, AGPL, BSL, and more let you self-host, change, or offer as a service.`,
    type: "CollectionPage",
  };
}
