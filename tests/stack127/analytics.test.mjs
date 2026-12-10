import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import {
  getPragnaticsConfig,
  getUmamiConfig,
  getUmamiUpstreamUrls,
  prepareUmamiEventBody,
} from "../../lib/analytics.ts";
import * as pathPolicy from "../../lib/data-api/path-policy.mjs";
import * as privateResponse from "../../lib/data-api/private-response.mjs";
import {
  buildAnalyticsPageLocation,
  buildAnalyticsPageReferrer,
  buildGoogleAnalyticsConsentState,
  getGoogleAnalyticsConfig,
  isGoogleAnalyticsAllowedHost,
  isGoogleAnalyticsCookieName,
  parseAnalyticsConsent,
  serializeAnalyticsConsent,
} from "../../lib/google-analytics.ts";
import * as queryIndexing from "../../lib/seo/query-indexing.mjs";

function loadProxy() {
  const exportsObj = {};
  const source = readFileSync(new URL("../../proxy.ts", import.meta.url), "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  vm.runInNewContext(code, {
    exports: exportsObj,
    Headers,
    URLSearchParams,
    process: { env: { NODE_ENV: "production" } },
    require(name) {
      if (name === "./lib/data-api/path-policy.mjs") return pathPolicy;
      if (name === "./lib/data-api/private-response.mjs") return privateResponse;
      if (name === "next/server") {
        return {
          NextResponse: {
            next: () => ({ status: 200, headers: new Headers() }),
          },
        };
      }
      if (name === "@/lib/site") {
        return { absoluteUrl: (p) => new URL(p, "https://stack127.com").toString() };
      }
      if (name === "@/lib/seo/query-indexing.mjs") return queryIndexing;
      throw new Error(`Unexpected import: ${name}`);
    },
  });
  return exportsObj.proxy;
}

function request(pathname) {
  const url = new URL(pathname, "https://stack127.com");
  return { method: "POST", headers: new Headers(), nextUrl: url };
}

test("Umami config validates HTTPS base URL and UUID website id", () => {
  const id = "ff47ea40-04e6-4a74-b4cc-e420d28433d3";
  assert.deepEqual(
    getUmamiConfig({ UMAMI_URL: "https://umami.ravitejaknts.com/", UMAMI_WEBSITE_ID: id }),
    { scriptUrl: "/vitals/core.js", websiteId: id },
  );
  assert.deepEqual(getUmamiUpstreamUrls({ UMAMI_URL: "https://umami.ravitejaknts.com/" }), {
    eventUrl: "https://umami.ravitejaknts.com/api/send",
    scriptUrl: "https://umami.ravitejaknts.com/script.js",
  });
  assert.equal(getUmamiConfig({ UMAMI_URL: "http://umami.example.com", UMAMI_WEBSITE_ID: id }), null);
  assert.equal(getUmamiConfig({ UMAMI_URL: "https://umami.example.com", UMAMI_WEBSITE_ID: "bad" }), null);
});

test("prepareUmamiEventBody forwards a valid Cloudflare client IP into payload", () => {
  const headers = new Headers({ "cf-connecting-ip": "203.0.113.42" });
  const body = JSON.stringify({ type: "event", payload: { url: "/about" } });
  assert.deepEqual(JSON.parse(prepareUmamiEventBody(body, headers)), {
    type: "event",
    payload: { url: "/about", ip: "203.0.113.42" },
  });
  assert.equal(prepareUmamiEventBody(body, new Headers({ "cf-connecting-ip": "not-an-ip" })), body);
});

function parseTsx(relativePath) {
  const source = readFileSync(new URL(relativePath, import.meta.url), "utf8");
  return ts.createSourceFile(relativePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}

function walkAst(node, visit) {
  visit(node);
  ts.forEachChild(node, (child) => walkAst(child, visit));
}

function jsxElements(sourceFile, tagName) {
  const found = [];
  walkAst(sourceFile, (node) => {
    if (
      (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) &&
      node.tagName.getText(sourceFile) === tagName
    ) {
      const attrs = new Map();
      for (const prop of node.attributes.properties) {
        if (!ts.isJsxAttribute(prop)) continue;
        const name = prop.name.getText(sourceFile);
        if (!prop.initializer) {
          attrs.set(name, true);
        } else if (ts.isStringLiteral(prop.initializer)) {
          attrs.set(name, prop.initializer.text);
        } else if (ts.isJsxExpression(prop.initializer) && prop.initializer.expression) {
          attrs.set(name, prop.initializer.expression.getText(sourceFile));
        }
      }
      found.push({ node, attrs });
    }
  });
  return found;
}

test("Pragnatics config validates HTTPS URL and site ID", () => {
  assert.deepEqual(
    getPragnaticsConfig({
      PRAGNATICS_URL: "https://trace.ravitejaknts.com/",
      PRAGNATICS_SITE_ID: "b_5rtBEnnn9kykB5",
    }),
    { scriptUrl: "https://trace.ravitejaknts.com/p.js", siteId: "b_5rtBEnnn9kykB5" },
  );
  assert.deepEqual(
    getPragnaticsConfig({
      PRAGNATICS_URL: "https://trace.ravitejaknts.com/custom.js",
      PRAGNATICS_SITE_ID: "b_5rtBEnnn9kykB5",
    }),
    { scriptUrl: "https://trace.ravitejaknts.com/custom.js", siteId: "b_5rtBEnnn9kykB5" },
  );
  assert.equal(
    getPragnaticsConfig({
      PRAGNATICS_URL: "http://trace.ravitejaknts.com",
      PRAGNATICS_SITE_ID: "b_5rtBEnnn9kykB5",
    }),
    null,
  );
  assert.equal(
    getPragnaticsConfig({
      PRAGNATICS_URL: "https://trace.ravitejaknts.com",
      PRAGNATICS_SITE_ID: "short",
    }),
    null,
  );
  assert.equal(getPragnaticsConfig({}), null);
});

test("Google Analytics helpers strip query strings, gate hosts, and keep ad signals denied", () => {
  assert.deepEqual(getGoogleAnalyticsConfig({ GOOGLE_ANALYTICS_ID: "G-ZJNG8SCGE1" }), {
    measurementId: "G-ZJNG8SCGE1",
  });
  assert.equal(getGoogleAnalyticsConfig({ GOOGLE_ANALYTICS_ID: "UA-123" }), null);
  assert.equal(
    buildAnalyticsPageLocation("https://stack127.com", "/ad-network-checker?domain=example.com#top"),
    "https://stack127.com/ad-network-checker",
  );
  assert.equal(
    buildAnalyticsPageReferrer("https://example.com/path?secret=1#hash"),
    "https://example.com/path",
  );
  assert.equal(parseAnalyticsConsent(serializeAnalyticsConsent("granted")), "granted");
  assert.equal(parseAnalyticsConsent(serializeAnalyticsConsent("denied")), "denied");
  assert.equal(parseAnalyticsConsent("{}"), null);
  assert.equal(buildAnalyticsPageLocation("https://user:pass@stack127.com", "/about"), null);
  assert.equal(buildAnalyticsPageLocation("javascript://stack127.com", "/about"), null);
  assert.equal(buildAnalyticsPageReferrer("https://user:pass@example.com/path"), "");
  assert.equal(buildAnalyticsPageReferrer("javascript:alert(1)"), "");
  assert.equal(isGoogleAnalyticsCookieName("_ga"), true);
  assert.equal(isGoogleAnalyticsCookieName("_ga_XYZ"), true);
  assert.equal(isGoogleAnalyticsCookieName("_gid"), true);
  assert.equal(isGoogleAnalyticsCookieName("_gat"), true);
  assert.equal(isGoogleAnalyticsCookieName("_gat_gtag_1"), true);
  assert.equal(isGoogleAnalyticsCookieName("session_id"), false);

  // Host allowlist prevents GA hits on localhost or preview domains.
  assert.equal(isGoogleAnalyticsAllowedHost("stack127.com"), true);
  assert.equal(isGoogleAnalyticsAllowedHost("www.stack127.com"), true);
  assert.equal(isGoogleAnalyticsAllowedHost("STACK127.COM"), true);
  assert.equal(isGoogleAnalyticsAllowedHost("localhost"), false);
  assert.equal(isGoogleAnalyticsAllowedHost("127.0.0.1"), false);
  assert.equal(isGoogleAnalyticsAllowedHost("preview.stack127.workers.dev"), false);
  assert.equal(isGoogleAnalyticsAllowedHost("evilstack127.com"), false);

  // Consent Mode v2 keeps every ad signal denied regardless of analytics choice.
  assert.deepEqual(buildGoogleAnalyticsConsentState("granted"), {
    ad_personalization: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    analytics_storage: "granted",
  });
  assert.deepEqual(buildGoogleAnalyticsConsentState("denied"), {
    ad_personalization: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    analytics_storage: "denied",
  });
});

test("layout, shell, and consent component wire analytics tags safely (AST check)", () => {
  const layoutAst = parseTsx("../../app/layout.tsx");
  const scripts = jsxElements(layoutAst, "script");

  const umamiScript = scripts.find((s) => s.attrs.get("src") === "umami.scriptUrl");
  assert.ok(umamiScript, "Umami script should be rendered from umami.scriptUrl");
  assert.equal(umamiScript.attrs.get("defer"), true);
  assert.equal(umamiScript.attrs.get("data-domains"), "stack127.com,www.stack127.com");
  assert.equal(umamiScript.attrs.get("data-exclude-search"), "true");
  assert.equal(umamiScript.attrs.get("data-website-id"), "umami.websiteId");

  const pragnaticsScript = scripts.find((s) => s.attrs.get("src") === "pragnatics.scriptUrl");
  assert.ok(pragnaticsScript, "Pragnatics script should be rendered from pragnatics.scriptUrl");
  assert.equal(pragnaticsScript.attrs.get("defer"), true);
  assert.equal(pragnaticsScript.attrs.get("data-domains"), "stack127.com,www.stack127.com");
  assert.equal(pragnaticsScript.attrs.get("data-site"), "pragnatics.siteId");
  assert.equal(pragnaticsScript.attrs.has("data-exclude-search"), false);
  assert.equal(pragnaticsScript.attrs.has("data-exclude-hash"), false);

  const appShellCall = jsxElements(layoutAst, "AppShell")[0];
  assert.ok(appShellCall?.attrs.has("googleAnalyticsId"), "AppShell must receive googleAnalyticsId");

  const shellAst = parseTsx("../../components/shell/app-shell.tsx");
  assert.equal(jsxElements(shellAst, "AnalyticsConsentButton").length, 1);
  assert.equal(jsxElements(shellAst, "GoogleAnalyticsConsent").length, 1);
  const mainEl = jsxElements(shellAst, "main")[0];
  assert.equal(mainEl?.attrs.get("id"), "content");
  assert.equal(mainEl?.attrs.get("tabIndex"), "-1");

  const consentAst = parseTsx("../../components/shell/analytics-consent.tsx");
  const importedNames = new Set();
  const gtagCalls = [];
  let hasHostEarlyReturn = false;
  walkAst(consentAst, (node) => {
    if (ts.isImportSpecifier(node)) importedNames.add(node.name.text);
    if (
      ts.isCallExpression(node) &&
      (node.expression.getText(consentAst) === "gtag" ||
        node.expression.getText(consentAst) === "getGtag()")
    ) {
      gtagCalls.push(node.arguments);
    }
    if (
      ts.isIfStatement(node) &&
      ts.isPrefixUnaryExpression(node.expression) &&
      node.expression.operator === ts.SyntaxKind.ExclamationToken &&
      ts.isCallExpression(node.expression.operand) &&
      node.expression.operand.expression.getText(consentAst) === "isGoogleAnalyticsAllowedHost"
    ) {
      let returnsEarly = false;
      walkAst(node.thenStatement, (inner) => {
        if (ts.isReturnStatement(inner)) returnsEarly = true;
      });
      if (returnsEarly) hasHostEarlyReturn = true;
    }
  });
  assert.equal(importedNames.has("useSearchParams"), false);
  assert.equal(hasHostEarlyReturn, true, "GA tracking effect must return early on disallowed hosts");

  const adsRedactionCall = gtagCalls.find(
    (args) =>
      args.length >= 3 &&
      ts.isStringLiteral(args[0]) &&
      args[0].text === "set" &&
      ts.isStringLiteral(args[1]) &&
      args[1].text === "ads_data_redaction" &&
      args[2].kind === ts.SyntaxKind.TrueKeyword,
  );
  assert.ok(adsRedactionCall, 'gtag("set", "ads_data_redaction", true) must be called');

  const configCall = gtagCalls.find(
    (args) =>
      args.length >= 3 &&
      ts.isStringLiteral(args[0]) &&
      args[0].text === "config" &&
      ts.isObjectLiteralExpression(args[2]),
  );
  assert.ok(configCall, 'gtag("config", ...) must pass an options object');
  const configProps = new Map();
  for (const prop of configCall[2].properties) {
    if (ts.isPropertyAssignment(prop)) {
      configProps.set(prop.name.getText(consentAst), prop.initializer.getText(consentAst));
    }
  }
  assert.equal(configProps.get("allow_google_signals"), "false");
  assert.equal(configProps.get("allow_ad_personalization_signals"), "false");
  assert.equal(configProps.get("send_page_view"), "false");

  const consentCalls = gtagCalls.filter(
    (args) => args.length >= 3 && ts.isStringLiteral(args[0]) && args[0].text === "consent",
  );
  assert.ok(consentCalls.length >= 2, "consent default and update calls must exist");
  for (const args of consentCalls) {
    assert.ok(
      ts.isCallExpression(args[2]) &&
        args[2].expression.getText(consentAst) === "buildGoogleAnalyticsConsentState",
      "every gtag consent call must use buildGoogleAnalyticsConsentState",
    );
  }

  // <Script> must sit inside the TRUE branch of `shouldLoadTag ? ... : ...`.
  const gaScripts = jsxElements(consentAst, "Script");
  assert.equal(gaScripts.length, 1);
  let gatedByShouldLoadTag = false;
  let child = gaScripts[0].node;
  let cursor = child.parent;
  while (cursor) {
    if (
      ts.isConditionalExpression(cursor) &&
      cursor.condition.getText(consentAst) === "shouldLoadTag" &&
      cursor.whenTrue === child
    ) {
      gatedByShouldLoadTag = true;
      break;
    }
    child = cursor;
    cursor = cursor.parent;
  }
  assert.equal(gatedByShouldLoadTag, true, "GA <Script> must be in the true branch of shouldLoadTag");

  // Every build/release workflow that configures Umami must also configure Pragnatics.
  for (const workflow of [
    "../../.github/workflows/stack127-ci.yml",
    "../../.github/workflows/stack127-frontend-refresh.yml",
    "../../.github/workflows/stack127-publish-pages.yml",
    "../../.github/workflows/stack127-release-e2e.yml",
  ]) {
    const text = readFileSync(new URL(workflow, import.meta.url), "utf8");
    assert.match(text, /PRAGNATICS_URL/, `${workflow} missing PRAGNATICS_URL`);
    assert.match(text, /PRAGNATICS_SITE_ID/, `${workflow} missing PRAGNATICS_SITE_ID`);
  }
});

test("Umami collection reaches its handler without public page cache-class headers", async () => {
  const proxy = loadProxy();
  const response = await proxy(request("/vitals/api/send"));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("X-Stack127-Cache-Class"), null);
});

test("query responses send noindex and clean canonical across pages, vitals, and APIs", async () => {
  const proxy = loadProxy();
  for (const pathname of ["/about", "/vitals/api/send", "/api/health", "/sitemap.xml", "/robots.txt"]) {
    for (const query of [
      "?q=word&page=2",
      "?q=",
      "?_rsc=internal",
      "?utm_source=email&q=word",
      "?state=shared&ref=newsletter",
    ]) {
      const response = await proxy(request(pathname + query));
      assert.equal(response.headers.get("X-Robots-Tag"), "noindex, follow", pathname + query);
      assert.equal(
        response.headers.get("Link"),
        `<https://stack127.com${pathname}>; rel="canonical"`,
        pathname + query,
      );
    }
    for (const query of ["?utm_source=email", "?utm_source=email&gclid=123&ref=newsletter"]) {
      const response = await proxy(request(pathname + query));
      assert.equal(response.headers.get("X-Robots-Tag"), null, pathname + query);
      assert.equal(
        response.headers.get("Link"),
        `<https://stack127.com${pathname}>; rel="canonical"`,
        pathname + query,
      );
    }
    const clean = await proxy(request(pathname));
    assert.equal(clean.headers.get("X-Robots-Tag"), null, pathname);
    assert.equal(clean.headers.get("Link"), null, pathname);
  }
});

test("directory parent and child documents share their catalog purge tag", async () => {
  const proxy = loadProxy();
  for (const pathname of ["/ad-networks", "/ad-networks/mediavine", "/ad-networks/mediavine?_rsc=1"]) {
    const response = await proxy(request(pathname));
    assert.equal(response.status, 200);
    assert.ok(response.headers.get("Cache-Tag").split(",").includes("ad-networks-catalog"), pathname);
  }
  const unrelated = await proxy(request("/ad-networks-other/example"));
  assert.equal(unrelated.headers.get("Cache-Tag").split(",").includes("ad-networks-catalog"), false);
});

test("private and unknown API queries carry no page canonical or cache-tag metadata", async () => {
  const proxy = loadProxy();
  for (const pathname of ["/api/mcp/private?q=word", "/api/v1/missing?q=word", "/api/unknown?q=word"]) {
    const response = await proxy(request(pathname));
    for (const header of ["Cache-Tag", "Link", "X-Robots-Tag", "x-stack127-pathname", "X-Stack127-Cache-Class"]) {
      assert.equal(response.headers.get(header), null, `${pathname} ${header}`);
    }
  }
});
