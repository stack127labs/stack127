/**
 * Curated self-hosting picks for the default "Recommended" sort on
 * `/self-host-apps` and `/self-host-apps/categories/[category]`.
 *
 * Three organic-scale tiers keep Page 1 a balanced mix of recognizable staples,
 * standout lesser-known homelab gems, and fast-rising organic apps:
 * - `CORE_STAPLE_PICKS` (10): iconic anchors across core homelab categories.
 * - `STANDOUT_GEM_PICKS` (30): high-craft, lesser-known community favorites
 *   that mix directly alongside staples on Page 1 and Page 2.
 * - `EXTENDED_CATEGORY_PICKS` (52): dependable picks spanning all 42 categories
 *   so category pages open strong without crowding the main Page 1 mix.
 *
 * Any pick whose repository becomes archived is automatically sunk in
 * `computeRecommendedScore()`. Stale repos remain `stale` (not archived).
 */
export const CORE_STAPLE_PICKS: readonly string[] = [
  "immich",
  "home-assistant",
  "jellyfin",
  "vaultwarden",
  "uptime-kuma",
  "paperless-ngx",
  "nextcloud",
  "pi-hole",
  "n8n",
  "umami",
];

export const STANDOUT_GEM_PICKS: readonly string[] = [
  "beszel",
  "karakeep",
  "glance",
  "pangolin",
  "pocket-id",
  "arcane",
  "convertx",
  "dokploy",
  "dawarich",
  "rybbit",
  "ntfy",
  "docmost",
  "romm",
  "wallos",
  "memos",
  "stirling-pdf",
  "actual-budget",
  "audiobookshelf",
  "navidrome",
  "mealie",
  "changedetection-io",
  "it-tools",
  "pairdrop",
  "kopia",
  "opencloud",
  "lubelogger",
  "enclosed",
  "adventurelog",
  "linkwarden",
  "yamtrack",
];

export const EXTENDED_CATEGORY_PICKS: readonly string[] = [
  "forgejo",
  "gitea",
  "open-webui",
  "ollama",
  "firefly-iii",
  "traefik",
  "caddy",
  "nginxproxymanager",
  "portainer",
  "dockge",
  "homepage",
  "syncthing",
  "adguard-home",
  "grafana",
  "authentik",
  "wg-easy",
  "headscale",
  "plausible-analytics",
  "searxng",
  "freshrss",
  "outline",
  "excalidraw",
  "radarr",
  "sonarr",
  "qbittorrent",
  "calibre-web",
  "zigbee2mqtt",
  "frigate",
  "node-red",
  "triliumnext-notes",
  "photoprism",
  "invoice-ninja",
  "plane",
  "rustdesk",
  "duplicati",
  "ghost",
  "listmonk",
  "jitsi-meet",
  "kimai",
  "formbricks",
  "crowdsec",
  "mastodon",
  "radicale",
  "monica",
  "pterodactyl",
  "anki-sync-server",
  "coolify",
  "mariadb",
  "redis",
  "cockpit-ws",
  "wger",
  "go2rtc",
];

export const RECOMMENDED_SELF_HOST_PICKS: readonly string[] = [
  ...CORE_STAPLE_PICKS,
  ...STANDOUT_GEM_PICKS,
  ...EXTENDED_CATEGORY_PICKS,
];

export type RecommendedPickTier = "staple" | "gem" | "extended";

export type RecommendedPickInfo = {
  tier: RecommendedPickTier;
  tierIndex: number;
  overallRank: number;
};

const PICK_INFO_BY_SLUG = new Map<string, RecommendedPickInfo>();

{
  let overallRank = 1;
  const register = (tier: RecommendedPickTier, slugs: readonly string[]) => {
    slugs.forEach((slug, tierIndex) => {
      PICK_INFO_BY_SLUG.set(slug, { tier, tierIndex, overallRank });
      overallRank += 1;
    });
  };
  register("staple", CORE_STAPLE_PICKS);
  register("gem", STANDOUT_GEM_PICKS);
  register("extended", EXTENDED_CATEGORY_PICKS);
}

/** Curated tier and position for a slug, or null if not in the curated list. */
export function getRecommendedPickInfo(slug: string): RecommendedPickInfo | null {
  return PICK_INFO_BY_SLUG.get(slug) ?? null;
}

/** 1-based curated rank for a slug, or null if not in the curated list. */
export function getRecommendedPickRank(slug: string): number | null {
  return PICK_INFO_BY_SLUG.get(slug)?.overallRank ?? null;
}
