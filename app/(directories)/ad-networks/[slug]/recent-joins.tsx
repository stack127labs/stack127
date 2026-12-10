import { AhrefsCredit } from "@/components/ad-networks/ahrefs-credit";
import { formatPercent } from "@/lib/ad-networks/format";
import { getRecentJoins, RECENT_DAYS } from "@/lib/ad-networks/recent-joins";

/** Sites that joined the network lately next to all of its sites. Left out under RECENT_MIN_SITES. */
export async function RecentJoins({ slug, name }: { slug: string; name: string }) {
  const joins = await getRecentJoins(slug);
  if (!joins) return null;
  const { recent, all } = joins;
  const rows: { label: string; recent: string; all: string }[] = [
    {
      label: "Sites",
      recent: recent.sites.toLocaleString("en-US"),
      all: all.sites.toLocaleString("en-US"),
    },
    { label: "Median Domain Rating", recent: dr(recent.medianDr), all: dr(all.medianDr) },
    { label: "DR 10 or less", recent: formatPercent(recent.lowDr), all: formatPercent(all.lowDr) },
    {
      label: "In Chrome's top 1M",
      recent: formatPercent(recent.top1m),
      all: formatPercent(all.top1m),
    },
    { label: "Median domain age", recent: years(recent.medianAge), all: years(all.medianAge) },
  ];
  return (
    <section aria-labelledby="recent-joins">
      <h2 className="mb-1 text-xl" id="recent-joins">
        Who joined {name} lately?
      </h2>
      <p className="mb-5 max-w-prose text-sm text-muted">
        Sites that joined {name} in the last {RECENT_DAYS} days, or that we found on it for the
        first time, next to all its managed sites. It shows whether {name} is taking smaller or
        bigger sites right now.
      </p>
      <table className="w-full max-w-xl text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-muted">
            <th className="py-2 pr-4 font-medium" scope="col">
              <span className="sr-only">Measure</span>
            </th>
            <th className="py-2 pr-4 text-right font-medium" scope="col">
              Joined lately
            </th>
            <th className="py-2 text-right font-medium" scope="col">
              All sites
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr className="border-b border-line" key={row.label}>
              <th className="py-2 pr-4 text-left font-normal" scope="row">
                {row.label}
              </th>
              <td className="tabular py-2 pr-4 text-right font-mono text-fg">{row.recent}</td>
              <td className="tabular py-2 text-right font-mono text-muted">{row.all}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <AhrefsCredit className="mt-4" />
    </section>
  );
}

const dr = (value: number | null) => (value === null ? "–" : `DR ${value}`);
const years = (value: number | null) => (value === null ? "–" : `${value.toFixed(1)} years`);
