/**
 * Curated everyday self-hosting staples for the default "Recommended" sort on
 * `/self-host-apps` and `/self-host-apps/categories/[category]`.
 *
 * Tiering:
 * - Ranks 1..24 anchor Page 1 with a balanced mix of core homelab categories
 *   (photos, smart home, media, passwords, uptime, cloud, analytics, DNS,
 *   automation, documents, git, finance, notes, proxy, containers, dashboard, AI).
 *   Within Page 1, rank weight blends lightly with stars, recency, and install readiness.
 * - Ranks 25..70 surface staple apps across the rest of the 42 categories and
 *   blend naturally with trending and high-signal active apps.
 * - Any pick whose repository becomes archived is automatically demoted in
 *   `computeRecommendedScore()`.
 */
export const RECOMMENDED_SELF_HOST_PICKS: readonly string[] = [
  // Core page-1 classics (ranks 1..24)
  "immich",
  "home-assistant",
  "jellyfin",
  "vaultwarden",
  "uptime-kuma",
  "nextcloud",
  "umami",
  "pi-hole",
  "n8n",
  "paperless-ngx",
  "gitea",
  "actual-budget",
  "memos",
  "nginxproxymanager",
  "portainer",
  "homepage",
  "ollama",
  "stirling-pdf",
  "syncthing",
  "adguard-home",
  "grafana",
  "authentik",
  "mealie",
  "navidrome",

  // Extended homelab & category classics (ranks 25..70)
  "audiobookshelf",
  "karakeep",
  "open-webui",
  "firefly-iii",
  "traefik",
  "caddy",
  "wg-easy",
  "headscale",
  "plausible-analytics",
  "searxng",
  "freshrss",
  "beszel",
  "outline",
  "excalidraw",
  "dockge",
  "forgejo",
  "radarr",
  "sonarr",
  "qbittorrent",
  "calibre-web",
  "zigbee2mqtt",
  "frigate",
  "node-red",
  "ntfy",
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
  "dawarich",
  "formbricks",
  "crowdsec",
  "mastodon",
  "radicale",
  "monica",
  "romm",
  "pterodactyl",
  "anki-sync-server",
  "mariadb",
  "redis",
  "cockpit-ws",
];

const PICK_RANK_BY_SLUG = new Map<string, number>(
  RECOMMENDED_SELF_HOST_PICKS.map((slug, index) => [slug, index + 1]),
);

/** 1-based curated rank for a slug, or null if not in the curated list. */
export function getRecommendedPickRank(slug: string): number | null {
  return PICK_RANK_BY_SLUG.get(slug) ?? null;
}
