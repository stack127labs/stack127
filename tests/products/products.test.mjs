import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  LEGACY_LABS_PATH,
  OPEN_TOOLS_AND_DATASETS,
  PRODUCTS_PATH,
  productsCopy,
  STACK127_GITHUB_ORG_URL,
  STANDALONE_PRODUCTS,
} from "../../lib/products/data.ts";

describe("products catalog data and routes", () => {
  it("lists standalone apps and open tools with valid URLs and unique ids", () => {
    assert.equal(PRODUCTS_PATH, "/products");
    assert.equal(LEGACY_LABS_PATH, "/labs");
    assert.equal(STANDALONE_PRODUCTS.length, 2);
    assert.equal(OPEN_TOOLS_AND_DATASETS.length, 3);

    const ids = new Set([
      ...STANDALONE_PRODUCTS.map((item) => item.id),
      ...OPEN_TOOLS_AND_DATASETS.map((item) => item.id),
    ]);
    assert.equal(ids.size, STANDALONE_PRODUCTS.length + OPEN_TOOLS_AND_DATASETS.length);

    assert.ok(STANDALONE_PRODUCTS.some((item) => item.id === "pragnatics"));
    assert.ok(STANDALONE_PRODUCTS.some((item) => item.id === "basebuddy"));

    for (const product of STANDALONE_PRODUCTS) {
      assert.ok(product.primaryAction.href.startsWith("https://"));
      if (product.repoUrl) {
        assert.ok(product.repoUrl.startsWith(STACK127_GITHUB_ORG_URL));
      }
      assert.ok(product.highlights.length >= 2);
    }

    for (const item of OPEN_TOOLS_AND_DATASETS) {
      assert.ok(item.repoUrl.startsWith(STACK127_GITHUB_ORG_URL));
      if (item.primaryAction) {
        assert.ok(
          item.primaryAction.external
            ? item.primaryAction.href.startsWith("https://")
            : item.primaryAction.href.startsWith("/"),
        );
      }
    }
  });

  it("keeps copy lengths crisp and free of em/en dashes", () => {
    assert.ok(productsCopy.title.length <= 65);
    assert.ok(productsCopy.description.length <= 160);
    assert.ok(/<mark>[^<]+<\/mark>/.test(productsCopy.h1));

    const root = process.cwd();
    for (const relPath of [
      "lib/products/data.ts",
      "app/(site-pages)/products/page.tsx",
      "tests/products/products.test.mjs",
    ]) {
      const content = readFileSync(path.join(root, relPath), "utf8");
      assert.ok(!/[\u2013\u2014]/.test(content), `Found em-dash or en-dash in ${relPath}`);
    }
  });
});
