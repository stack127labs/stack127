// npm run bars:test — the overlap rules on made-up bars.
import assert from "node:assert/strict";
import { test } from "node:test";
import { barFor, findBarProblems } from "../../lib/section-bars.ts";

const adNetworks = {
  label: "ad networks",
  href: "/ad-networks",
  links: [
    { label: "Directory", href: "/ad-networks", also: ["/ad-networks/*"] },
    { label: "Niches", href: "/ad-networks/niches", also: ["/ad-networks/niches/*"] },
    { label: "Stats", href: "/ad-networks/stats" },
    { label: "Checker", href: "/ad-network-checker" },
  ],
};

test("a tool page at the site root gets its bar", () => {
  assert.equal(barFor("/ad-network-checker", { adNetworks })?.current.label, "Checker");
});

test("a page on no bar gets none", () => {
  assert.equal(barFor("/about", { adNetworks }), null);
});

test("a detail page goes to the link whose pattern covers it", () => {
  assert.equal(barFor("/ad-networks/adsense", { adNetworks })?.current.label, "Directory");
  assert.equal(barFor("/ad-networks/niches/gaming", { adNetworks })?.current.label, "Niches");
});

test("inside one bar, an exact page beats a * pattern", () => {
  assert.equal(barFor("/ad-networks/stats", { adNetworks })?.current.label, "Stats");
  assert.equal(barFor("/ad-networks/stats/", { adNetworks })?.current.label, "Stats");
  assert.deepEqual(
    findBarProblems({ adNetworks }, [
      "/ad-networks/[slug]",
      "/ad-networks/niches/[niche]",
      "/ad-networks/stats",
    ]),
    [],
  );
});

test("* is one part, ** is any depth", () => {
  assert.equal(barFor("/ad-networks/adsense/extra", { adNetworks }), null);
  const deep = { label: "d", href: "/d", links: [{ label: "D", href: "/d", also: ["/d/**"] }] };
  assert.equal(barFor("/d/a/b/c", { deep })?.current.label, "D");
  assert.equal(barFor("/dd", { deep }), null);
});

test("the same page in two bars fails", () => {
  const tools = {
    label: "tools",
    href: "/tools",
    links: [{ label: "Checker", href: "/ad-network-checker" }],
  };
  assert.equal(findBarProblems({ adNetworks, tools }).length, 1);
  assert.throws(() => barFor("/ad-network-checker", { adNetworks, tools }), /more than one link/);
});

test("another bar's page under a * pattern fails", () => {
  const stats = {
    label: "stats",
    href: "/ad-networks/stats",
    links: [{ label: "Stats", href: "/ad-networks/stats" }],
  };
  assert.equal(findBarProblems({ adNetworks, stats }).length > 0, true);
  assert.throws(() => barFor("/ad-networks/stats", { adNetworks, stats }));
});

test("two patterns that overlap fail, even in one bar", () => {
  const bar = {
    label: "x",
    href: "/x",
    links: [
      { label: "A", href: "/x", also: ["/x/**"] },
      { label: "B", href: "/y", also: ["/x/b/*"] },
    ],
  };
  assert.equal(findBarProblems({ bar }).length, 1);
});

test("the same exact page twice in one bar fails", () => {
  const bar = {
    label: "x",
    href: "/x",
    links: [
      { label: "A", href: "/x" },
      { label: "B", href: "/x" },
    ],
  };
  assert.equal(findBarProblems({ bar }).length, 1);
});

test("a real dynamic page that lands in two bars fails", () => {
  const a = { label: "a", href: "/a", links: [{ label: "A", href: "/a", also: ["/blog/*"] }] };
  const b = { label: "b", href: "/b", links: [{ label: "B", href: "/b", also: ["/blog/**"] }] };
  const problems = findBarProblems({ a, b }, ["/blog/[slug]"]);
  assert.ok(problems.some((p) => p.startsWith('Page "/blog/[slug]"')));
});

test("badly written patterns fail", () => {
  const bar = {
    label: "x",
    href: "/x",
    links: [{ label: "A", href: "x", also: ["/x*", "/**/y"] }],
  };
  const problems = findBarProblems({ bar }).join("\n");
  assert.match(problems, /"x" must start with "\/"/);
  assert.match(problems, /must be whole parts/);
  assert.match(problems, /can only be last/);
});
