import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  BUILT_TOOL_SLUGS,
  filterCatalogTools,
  getToolCatalogMeta,
  isToolCatalogSlug,
  TOOL_CATALOG_SLUGS,
  toolCatalogPageCopy,
} from "../../lib/tool-catalogs/copy.ts";

test("BUILT_TOOL_SLUGS matches every tool route directory under app/(tools)", () => {
  const actual = readdirSync(path.join(process.cwd(), "app/(tools)"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("_"))
    .map((entry) => entry.name)
    .sort();
  assert.deepEqual([...BUILT_TOOL_SLUGS].sort(), actual);
});

test("every tool catalog slug has complete metadata, copy, and zero em/en-dashes", () => {
  assert.equal(TOOL_CATALOG_SLUGS.length, 9);
  for (const slug of TOOL_CATALOG_SLUGS) {
    assert.equal(isToolCatalogSlug(slug), true);
    const meta = getToolCatalogMeta(slug);
    assert.ok(meta);
    const copy = toolCatalogPageCopy(slug);
    assert.equal(copy.type, "CollectionPage");
    assert.ok(copy.title.length > 10);
    assert.ok(copy.h1.includes("<mark>"));
    assert.ok(copy.description.length > 20);
  }
  assert.equal(isToolCatalogSlug("not-a-catalog"), false);
  assert.equal(getToolCatalogMeta("not-a-catalog"), null);
});

test("filterCatalogTools matches multi-word queries across name, description, and slug", () => {
  const sample = [
    {
      slug: "zfs-capacity-calculator",
      name: "ZFS capacity calculator",
      description: "Estimate writable space for a pool of mirror and RAIDZ vdevs.",
    },
    {
      slug: "backup-321-calculator",
      name: "3-2-1 backup calculator",
      description: "Size local and off-site backup storage from your data and retention.",
    },
  ];
  assert.equal(filterCatalogTools(sample, "").length, 2);
  assert.deepEqual(
    filterCatalogTools(sample, "raidz pool").map((item) => item.slug),
    ["zfs-capacity-calculator"],
  );
  assert.deepEqual(
    filterCatalogTools(sample, "321 retention").map((item) => item.slug),
    ["backup-321-calculator"],
  );
  assert.deepEqual(filterCatalogTools(sample, "nonexistent"), []);
});

test("tool catalog source files contain zero em-dashes or en-dashes", () => {
  const files = [
    "lib/tool-catalogs/copy.ts",
    "lib/tool-catalogs/data.ts",
    "components/tool-catalogs/tool-catalog-grid.tsx",
    "app/(catalogs)/[slug]/page.tsx",
  ];
  for (const rel of files) {
    const text = readFileSync(path.join(process.cwd(), rel), "utf8");
    assert.ok(!text.includes("\u2014"), `${rel} must not contain em-dash (U+2014)`);
    assert.ok(!text.includes("\u2013"), `${rel} must not contain en-dash (U+2013)`);
  }
});
