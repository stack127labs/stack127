// `npm run data:check`: reads the ad network data through lib/ad-networks and prints counts.
// Exits 1 on any error. Never prints connection details.

import { parseAdNetworkSiteParams } from "../../lib/ad-networks/input.ts";
import { getAdNetworkPageData } from "../../lib/ad-networks/network-page.ts";
import {
  getAdNetworkDirectoryCardFacts,
  getAdNetworkDirectoryData,
  listAdNetworks,
} from "../../lib/ad-networks/networks.ts";
import {
  getAdNetworkNichePageData,
  getAdNetworkNichesPageData,
} from "../../lib/ad-networks/niches-page.ts";
import { adNetworkSiteResponse, getAdNetworkCheckerSite } from "../../lib/ad-networks/sites.ts";
import { getAdNetworkStatsPageData } from "../../lib/ad-networks/stats-page.ts";
import { closePool, getPool } from "../../lib/db.ts";

const fromEnv = Boolean(process.env.DATABASE_POOLER_URL || process.env.DATABASE_URL);

async function timed<T>(label: string, read: () => Promise<T>): Promise<T> {
  const start = performance.now();
  const value = await read();
  console.log(`  ${label}: ${Math.round(performance.now() - start)} ms`);
  return value;
}

async function main() {
  const readOnly = (
    await getPool().query<{ ro: string }>("select current_setting('transaction_read_only') as ro")
  ).rows[0].ro;
  console.log(
    `Database: ${fromEnv ? "environment variables" : ".env.database"}, read-only: ${readOnly}`,
  );
  if (readOnly !== "on") throw new Error("Connection is not read-only");

  console.log("Timings");
  const networks = await timed("networks", () => listAdNetworks());
  const directory = await timed("directory", getAdNetworkDirectoryData);
  const cardFacts = await timed("directory card facts", getAdNetworkDirectoryCardFacts);
  const niches = await timed("niches", getAdNetworkNichesPageData);
  const top = directory.most_sites[0];
  const network = await timed(`network page (${top.slug})`, () => getAdNetworkPageData(top.slug));
  const topNiche = niches.niches[0];
  const niche = topNiche
    ? await timed(`niche page (${topNiche.slug})`, () => getAdNetworkNichePageData(topNiche.slug))
    : null;
  const stats = await timed("stats page", getAdNetworkStatsPageData);
  const sample = network?.sites.rows[0]?.domain;
  const checked = sample
    ? await timed(`checker (${sample})`, () =>
        getAdNetworkCheckerSite(parseAdNetworkSiteParams(new URLSearchParams({ domain: sample }))),
      )
    : null;
  const missing = await getAdNetworkCheckerSite("not-a-listed-site-stack127.com");

  const rows: [string, string | number][] = [
    ["Published networks", networks.length],
    ["Networks with sites", directory.most_sites.filter((n) => n.listed_count > 0).length],
    ["Listed sites", directory.listed],
    ["Confirmed sites", directory.confirmed],
    ["Sites sorted into a niche", niches.classified],
    ["Niches shown", niches.niches.length],
    ["Networks with a traffic minimum", directory.easiest_to_join.length],
    [
      "Directory cards with average DR",
      Object.values(cardFacts).filter((f) => f.average_dr !== null).length,
    ],
    [`Top network`, `${top.name}: ${top.listed_count} listed, ${top.verified_count} confirmed`],
    [`  its sites table`, `${network?.sites.total} rows, ${network?.sites.totalPages} pages`],
    [`  its history points`, network?.stats.history.length ?? 0],
    [`  its DR block`, network?.stats.domain_rating ? "yes" : "no"],
    [`Top niche`, topNiche ? `${topNiche.name}: ${topNiche.listed} listed` : "none"],
    [`  its sites table`, niche ? `${niche.sites.total} rows` : "none"],
    ["Stats: networks tracked", stats.networks_tracked],
    ["Stats: sites on 2+ networks", stats.multiple_networks],
    ["Stats: network pairs", stats.pairs.length],
    ["Stats: networks with DR summary", stats.domain_rating_by_network?.length ?? 0],
    ["Stats: switches in 90 days", stats.switches.reduce((sum, row) => sum + row.count, 0)],
    ["Stats: updated at", stats.updated_at ?? "never"],
    [
      `Checker: ${sample ?? "no sample"}`,
      checked
        ? `${checked.relationships.length} relationships, ${checked.similar_sites.length} similar sites`
        : "not found",
    ],
    ["Checker: unknown domain found", String(adNetworkSiteResponse("x", missing).found)],
  ];
  console.log("Counts");
  for (const [label, value] of rows) console.log(`  ${label}: ${value}`);

  if (!networks.length || !directory.listed || !network || !stats.market_share.length || !checked)
    throw new Error("A count that should never be empty is empty");
}

main()
  .catch((error: unknown) => {
    // Only the message and code: a connection error object can carry the host.
    const code = (error as { code?: unknown }).code;
    console.error(
      `data:check failed: ${error instanceof Error ? error.message : "unknown error"}${code ? ` (${code})` : ""}`,
    );
    process.exitCode = 1;
  })
  .finally(closePool);
