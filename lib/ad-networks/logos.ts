// Network logos: square PNGs in public/ad-networks/logos/<slug>.png (32–64px, copied from
// stack127). Checked on the server when the page is built; server code only.
import { existsSync } from "node:fs";
import path from "node:path";

/** The logo's path for a network, or null when it has none (the tile then shows a letter). */
export function networkLogo(slug: string): string | null {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const file = path.join(process.cwd(), "public", "ad-networks", "logos", `${slug}.png`);
  return existsSync(file) ? `/ad-networks/logos/${slug}.png` : null;
}
