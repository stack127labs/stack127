import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import {
  getUmamiConfig,
  getUmamiUpstreamUrls,
  prepareUmamiEventBody,
} from "../../lib/analytics.ts";
import * as pathPolicy from "../../lib/data-api/path-policy.mjs";
import * as privateResponse from "../../lib/data-api/private-response.mjs";
import {
  buildAnalyticsPageLocation,
  buildAnalyticsPageReferrer,
  getGoogleAnalyticsConfig,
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

test("Google Analytics helpers strip query strings, validate IDs, and round-trip consent", () => {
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
});

test("Google Analytics consent card is strict opt-in and wired into layout and footer", () => {
  const layout = readFileSync(new URL("../../app/layout.tsx", import.meta.url), "utf8");
  const shell = readFileSync(new URL("../../components/shell/app-shell.tsx", import.meta.url), "utf8");
  const consent = readFileSync(
    new URL("../../components/shell/analytics-consent.tsx", import.meta.url),
    "utf8",
  );

  assert.match(layout, /getGoogleAnalyticsConfig\(\)/);
  assert.match(layout, /googleAnalyticsId=\{googleAnalytics\?\.measurementId \?\? null\}/);
  assert.match(
    layout,
    /<script[\s\S]*?data-domains="stack127\.com,www\.stack127\.com"[\s\S]*?data-exclude-hash="true"[\s\S]*?data-exclude-search="true"[\s\S]*?data-site="b_5rtBEnnn9kykB5"[\s\S]*?defer[\s\S]*?src="https:\/\/trace\.ravitejaknts\.com\/p\.js"/,
  );
  assert.match(shell, /<AnalyticsConsentButton \/>/);
  assert.match(shell, /<GoogleAnalyticsConsent measurementId=\{googleAnalyticsId\} \/>/);

  // Strict opt-in: gtag script loads only behind shouldLoadTag, ad signals stay denied.
  assert.match(consent, /\{shouldLoadTag \? \(\s*<Script/s);
  assert.match(consent, /ad_personalization:\s*"denied"/);
  assert.match(consent, /ad_storage:\s*"denied"/);
  assert.match(consent, /ad_user_data:\s*"denied"/);
  assert.match(consent, /allow_google_signals:\s*false/);
  assert.match(consent, /allow_ad_personalization_signals:\s*false/);
  assert.match(consent, /ads_data_redaction",\s*true/);
  assert.doesNotMatch(consent, /ad_(?:storage|user_data|personalization):\s*"granted"/);
  assert.doesNotMatch(consent, /useSearchParams/);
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
