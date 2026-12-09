// npm run bars:check — fails when a page could show two section bars, or a
// bar is written wrong. Reads lib/section-bars.ts and every page in app/.
import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { findBarProblems, sectionBars } from "../../lib/section-bars.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const appDir = join(root, "app");

/** Every page route under app/, like "/ad-networks/[slug]". Route groups and private folders are skipped. */
export function listRoutes(dir = appDir) {
  const routes = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name.startsWith("_") || entry.name.startsWith("@")) continue;
      routes.push(...listRoutes(full));
    } else if (/^page\.(tsx|ts|jsx|js|mdx)$/.test(entry.name)) {
      const parts = relative(appDir, dir)
        .split(sep)
        .filter((part) => part && !/^\(.*\)$/.test(part));
      routes.push(`/${parts.join("/")}`);
    }
  }
  return routes.sort();
}

const routes = listRoutes();
const problems = findBarProblems(sectionBars, routes);
if (problems.length) {
  console.error(`Section bars: ${problems.length} problem${problems.length === 1 ? "" : "s"}.`);
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error("A page can show only one bar. Fix lib/section-bars.ts.");
  process.exit(1);
}
const bars = Object.keys(sectionBars).length;
console.log(
  `Section bars: ${bars} bar${bars === 1 ? "" : "s"}, ${routes.length} pages checked, no overlaps.`,
);
