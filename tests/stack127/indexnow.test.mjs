import assert from "node:assert/strict";
import test from "node:test";
import { parseSitemap, selectIndexNowUrls } from "../../scripts/stack127/search-services/indexnow.mjs";

test("IndexNow sends only new or changed, indexable, canonical production URLs", () => {
  const previous = parseSitemap(`<?xml version="1.0" encoding="UTF-8"?><urlset>
    <url><loc>https://stack127.com/</loc><lastmod>2026-10-02T08:55:37.908Z</lastmod></url>
    <url><loc>https://stack127.com/dns-lookup</loc><lastmod>2026-11-01T00:00:00.000Z</lastmod></url>
    <url><loc>https://stack127.com/ad-networks</loc><lastmod>2026-11-01T00:00:00.000Z</lastmod></url>
  </urlset>`);
  const candidates = [
    { url: "https://stack127.com/", lastmod: "2026-10-02T08:55:37.908Z" },
    { url: "https://stack127.com/dns-lookup", lastmod: "2026-11-01T00:00:00+00:00" },
    { url: "https://stack127.com/ad-networks", lastmod: "2026-12-08T10:00:00.000Z" },
    { url: "https://stack127.com/new-tool", lastmod: "2026-12-08T10:00:00.000Z" },
    { url: "https://stack127.com/launch-directories/product-hunt", lastmod: "2026-12-08T10:00:00.000Z", is_indexable: false },
    { url: "https://stack127.com/draft", lastmod: "2026-12-08T10:00:00.000Z", is_published: false },
    { url: "https://stack127.com/self-host-apps?page=2", lastmod: "2026-12-08T10:00:00.000Z" },
    { url: "https://stack127.com/self-host-apps#top", lastmod: "2026-12-08T10:00:00.000Z" },
    { url: "http://stack127.com/http-only", lastmod: "2026-12-08T10:00:00.000Z" },
    { url: "https://www.stack127.com/www", lastmod: "2026-12-08T10:00:00.000Z" },
    { url: "https://localhost:3333/dev", lastmod: "2026-12-08T10:00:00.000Z" },
    { url: "https://stack127.com/api/health", lastmod: "2026-12-08T10:00:00.000Z" },
  ];

  assert.deepEqual(selectIndexNowUrls({ candidates, previous }), [
    "https://stack127.com/ad-networks",
    "https://stack127.com/new-tool",
  ]);
  // A registry check drops sitemap URLs that are no longer published and indexable.
  assert.deepEqual(selectIndexNowUrls({ candidates, previous, registry: new Set(["https://stack127.com/new-tool"]) }), [
    "https://stack127.com/new-tool",
  ]);
  // Without a previous sitemap every clean, indexable URL is selected.
  assert.equal(selectIndexNowUrls({ candidates }).length, 4);
});

test("IndexNow refuses a truncated or non-sitemap previous download", () => {
  // A dropped connection can leave a partial file; it must not make unchanged URLs look new.
  assert.throws(() => parseSitemap(`<?xml version="1.0"?><urlset>
    <url><loc>https://stack127.com/</loc><lastmod>2026-10-02T08:55:37.908Z</lastmod></url>
    <url><loc>https://stack127.com/dns-lo`));
  assert.throws(() => parseSitemap(""));
  assert.throws(() => parseSitemap("<!doctype html><html><body>502 Bad Gateway</body></html>"));
});
