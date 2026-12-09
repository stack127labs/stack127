// Manager resolution and ads.txt preview, ported from stack127's lib/ad-network-site-facts.mjs.
// Pure functions: the site rows, the checker and the reports all resolve managers the same way.
import type { AdNetworkCount, AdNetworkRef } from "./types.ts";

export type NetworkIdentity = { slug: string; name: string; manager_domains: string[] };
export type ManagerRelationship = {
  slug: string;
  status: string;
  relationship_type: string;
  evidence?: unknown;
};
export type ManagedBy = { managed_by: AdNetworkRef | null; manager_domain: string | null };

const normalize = (value: unknown) =>
  typeof value === "string" ? value.toLowerCase().trim().replace(/\.$/, "") : "";

const field = (record: unknown, key: string): unknown =>
  record && typeof record === "object" && key in record
    ? (record as Record<string, unknown>)[key]
    : undefined;

/**
 * Prefer explicit publisher MANAGERDOMAIN evidence. If a later failed check erased
 * it, use one confirmed manager relationship's retained evidence or identity.
 * Selling relationships, ended managers, and ambiguous managers never qualify.
 */
export function deriveManagedBy(
  evidence: unknown,
  networks: readonly NetworkIdentity[],
  relationships: readonly ManagerRelationship[] = [],
): ManagedBy {
  const raw = field(evidence, "manager_domains");
  const entries: unknown[] = Array.isArray(raw) ? raw : [];
  const domains = [
    ...new Set(
      entries
        .map((item) => normalize(typeof item === "string" ? item : field(item, "value")))
        .filter(Boolean),
    ),
  ];
  const unknown: ManagedBy = { managed_by: null, manager_domain: null };
  const fromDomain = (domain: string): ManagedBy => {
    const matches = networks.filter((network) => network.manager_domains.includes(domain));
    return {
      managed_by: matches.length === 1 ? { slug: matches[0].slug, name: matches[0].name } : null,
      manager_domain: domain,
    };
  };
  if (domains.length > 1) return unknown;
  if (domains.length === 1) return fromDomain(domains[0]);

  const managers = relationships.filter(
    (r) => r.status === "confirmed" && r.relationship_type === "primary_or_exclusive_manager",
  );
  if (managers.length !== 1) return unknown;
  const relationship = managers[0];
  const signal = field(relationship.evidence, "matched_signal");
  const domain =
    normalize(field(relationship.evidence, "manager_domain") ?? null) ||
    normalize(
      typeof signal === "string" ? /^MANAGERDOMAIN\s*=\s*([^,\s]+)/i.exec(signal)?.[1] : null,
    );
  if (domain) return fromDomain(domain);
  const network = networks.find((n) => n.slug === relationship.slug);
  if (!network) return unknown;
  return {
    managed_by: { slug: network.slug, name: network.name },
    manager_domain: network.manager_domains.length === 1 ? network.manager_domains[0] : null,
  };
}

/** Cut a string to at most `limit` UTF-8 bytes without splitting a character. */
function truncate(value: string, limit: number) {
  let result = "";
  let bytes = 0;
  for (const character of value) {
    const size = Buffer.byteLength(character);
    if (bytes + size > limit) break;
    result += character;
    bytes += size;
  }
  return result;
}

/** First ten source lines plus the first MANAGERDOMAIN line if it is further down.
 * Each ordinary line is capped at 256 UTF-8 bytes; the manager line at 512;
 * the complete preview at 4096 bytes. Null means no stored source text. */
export function buildAdsTxtPreview(text: unknown): string | null {
  if (typeof text !== "string" || !text.trim()) return null;
  const lines = text.split(/\r\n|\n|\r/);
  const preview = lines.slice(0, 10).map((line) => truncate(line, 256));
  const managerIndex = lines.findIndex((line) => /^\s*MANAGERDOMAIN\s*=/i.test(line));
  if (managerIndex >= 10) preview.push(truncate(lines[managerIndex], 512));
  return truncate(preview.join("\n"), 4096);
}

export type ManagerGroup = {
  evidence: unknown;
  manager_relationships: ManagerRelationship[];
  network_slugs: string[];
  has_summary: boolean;
  count: number;
};

/** Aggregate the same manager resolution used by public rows. Counts can be
 * grouped in SQL first; only sites with a summary enter the ads.txt percentage. */
export function aggregateAdNetworkManagers(
  groups: readonly ManagerGroup[],
  identities: readonly NetworkIdentity[],
) {
  const byNetwork: Record<string, Map<string, number>> = {};
  let with_manager = 0;
  let measured = 0;
  for (const group of groups) {
    const manager = deriveManagedBy(group.evidence, identities, group.manager_relationships);
    const named = Boolean(manager.managed_by || manager.manager_domain);
    if (group.has_summary) {
      measured += group.count;
      if (named) with_manager += group.count;
    }
    for (const slug of group.network_slugs) {
      const key =
        manager.managed_by?.slug === slug
          ? "this-network"
          : named
            ? "another-network"
            : "not-listed";
      byNetwork[slug] ??= new Map();
      const counts = byNetwork[slug];
      counts.set(key, (counts.get(key) ?? 0) + group.count);
    }
  }
  const network_counts: Record<string, AdNetworkCount[]> = Object.fromEntries(
    Object.entries(byNetwork).map(([slug, counts]) => [
      slug,
      [...counts]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, count]) => ({ key, label: key, count })),
    ]),
  );
  return { with_manager, measured, network_counts };
}

export type TrafficManagerGroup = {
  traffic_group: string;
  evidence: unknown;
  manager_relationships: ManagerRelationship[];
  count: number;
};

/** Traffic shares count each site under its resolved manager, including retained
 * confirmation evidence after a failed check. Unresolved managers are excluded. */
export function aggregateAdNetworkTrafficShares(
  groups: readonly TrafficManagerGroup[],
  identities: readonly NetworkIdentity[],
) {
  const buckets = new Map<string, Map<string, AdNetworkRef & { count: number }>>();
  for (const group of groups) {
    const manager = deriveManagedBy(
      group.evidence,
      identities,
      group.manager_relationships,
    ).managed_by;
    if (!manager) continue;
    const counts = buckets.get(group.traffic_group) ?? new Map();
    buckets.set(group.traffic_group, counts);
    const row = counts.get(manager.slug) ?? { ...manager, count: 0 };
    row.count += group.count;
    counts.set(manager.slug, row);
  }
  return [...buckets]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([traffic_group, counts]) => {
      const networks = [...counts.values()].sort(
        (a, b) => b.count - a.count || a.slug.localeCompare(b.slug),
      );
      const sites = networks.reduce((sum, row) => sum + row.count, 0);
      return {
        traffic_group,
        sites,
        networks: networks.map((row) => ({
          ...row,
          share: sites ? (row.count / sites) * 100 : 0,
        })),
      };
    });
}
