import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as pathPolicy from "../../lib/data-api/path-policy.mjs";
import * as privateResponse from "../../lib/data-api/private-response.mjs";
import * as queryIndexing from "../../lib/seo/query-indexing.mjs";

const require = createRequire(import.meta.url);
const { NextRequest } = require("next/server");
const exportsObj = {};
const modules = {
  "./lib/data-api/path-policy.mjs": pathPolicy,
  "./lib/data-api/private-response.mjs": privateResponse,
  "@/lib/site": { absoluteUrl: (p) => new URL(p, "https://stack127.com").href },
  "@/lib/seo/query-indexing.mjs": queryIndexing,
};
vm.runInNewContext(
  ts.transpileModule(readFileSync(new URL("../../proxy.ts", import.meta.url), "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText,
  {
    exports: exportsObj,
    Headers,
    URLSearchParams,
    process,
    require: (name) => modules[name] ?? require(name),
  },
);

function apiRoutes(directory, prefix = "/api") {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (!entry.isDirectory() || ["mcp", "v1", "[...path]"].includes(entry.name)) return [];
    const nested = new URL(`${entry.name}/`, directory);
    const pathname =
      `${prefix}/${entry.name.replace("[slug]", "example-app").replace(/^\[(\w+)\]$/, "example-$1")}`;
    return [
      ...(readdirSync(nested).includes("route.ts") ? [pathname] : []),
      ...apiRoutes(nested, pathname),
    ];
  });
}

function expectedHeaders(pathname, query) {
  const tags = ["stack127-public", `page:${pathname.slice(1).replaceAll("/", ":")}`];
  if (["/api/self-host-apps/search", "/api/resource-planner-index"].includes(pathname)) {
    tags.push("self-host-catalog");
  }
  if (
    (pathname.startsWith("/api/self-host-apps/") && pathname !== "/api/self-host-apps/search") ||
    pathname.startsWith("/api/resource-planner-app/")
  ) {
    tags.push("self-host-detail");
  }
  if (pathname === "/api/cli-apps/index") tags.push("cli-apps-catalog");
  if (pathname.startsWith("/api/ad-networks/")) tags.push("ad-networks-catalog");
  const appDirectory = /^\/api\/app-directories\/([a-z0-9-]+)\//.exec(pathname)?.[1];
  if (appDirectory) tags.push(`app-directory:${appDirectory}`);
  const filters = new URLSearchParams(query);
  filters.delete("_rsc");
  filters.delete("page");
  const headers = new Headers({
    "Cache-Tag": tags.join(","),
    "X-Stack127-Cache-Class": filters.size ? "filters" : "content",
    "x-middleware-next": "1",
    "x-middleware-override-headers": "x-stack127-pathname",
    "x-middleware-request-x-stack127-pathname": pathname,
  });
  if (query) {
    headers.set("Link", `<https://stack127.com${pathname}>; rel="canonical"`);
    if (queryIndexing.queryNeedsNoindex(query)) headers.set("X-Robots-Tag", "noindex, follow");
  }
  return [...headers];
}

test("every public API keeps proxy cache and SEO headers, with and without queries", async (t) => {
  const discovered = apiRoutes(new URL("../../app/api/", import.meta.url));
  const shapes = [
    ...new Set([
      ...discovered,
      "/api/self-host-apps/search",
      "/api/self-host-apps/example-app",
      "/api/resource-planner-index",
      "/api/resource-planner-app/example-app",
      "/api/cli-apps/index",
      "/api/app-directories/example-directory/index",
      "/api/dns/lookup",
      "/api/domain/lookup",
      "/api/ip-asn-lookup",
      "/api/shortcuts/vscode",
    ]),
  ];
  assert.ok(discovered.length >= 5, `expected at least 5 active public API routes, got ${discovered.length}`);
  t.diagnostic(`${shapes.length} public API path shapes; ${shapes.length * 6 * 7} full-header comparisons`);
  for (const pathname of shapes) {
    for (const query of [
      "",
      "?q=word&page=2",
      "?page=2",
      "?_rsc=internal",
      "?utm_source=email",
      "?utm_source=email&q=word",
    ]) {
      for (const method of ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"]) {
        const response = await exportsObj.proxy(
          new NextRequest(`https://stack127.com${pathname}${query}`, { method }),
        );
        assert.equal(response.status, 200, `${method} ${pathname}${query}`);
        assert.deepEqual(
          [...response.headers],
          expectedHeaders(pathname, query),
          `${method} ${pathname}${query}`,
        );
      }
    }
  }
  // Unknown API namespaces must return 404.
  const unknown = await exportsObj.proxy(new NextRequest("https://stack127.com/api/unknown-tool/test"));
  assert.equal(unknown.status, 404);
});
