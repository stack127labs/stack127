import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  filterSoftwareLicenses,
  findDirectoryLicenseId,
  licenseSections,
  licensesInSection,
  softwareLicenses,
  summarizeLicenseFamilies,
} from "../../lib/software-licenses/data.ts";

test("catalog has 33 unique licenses distributed across 6 sections", () => {
  assert.equal(softwareLicenses.length, 33);
  assert.equal(licenseSections.length, 6);
  const ids = new Set(softwareLicenses.map((item) => item.id));
  assert.equal(ids.size, 33);

  const sectionCounts = licenseSections.map((section) => [
    section.id,
    licensesInSection(section.id).length,
  ]);
  assert.deepEqual(sectionCounts, [
    ["permissive", 9],
    ["weak-copyleft", 4],
    ["strong-copyleft", 5],
    ["source-available", 9],
    ["cc-content", 3],
    ["patterns", 3],
  ]);
});

test("page and license copy contain zero em-dashes or en-dashes", () => {
  const files = [
    "lib/software-licenses/data.ts",
    "app/(directories)/software-licenses-for-self-hosting/copy.ts",
    "app/(directories)/software-licenses-for-self-hosting/license-directory.tsx",
    "app/(directories)/software-licenses-for-self-hosting/page.tsx",
    "art/software-licenses-for-self-hosting--license-families.spec.json",
    "art/software-licenses-for-self-hosting--license-families.svg",
    "art/software-licenses-for-self-hosting--license-families.ts",
  ];
  for (const rel of files) {
    const text = readFileSync(path.join(process.cwd(), rel), "utf8");
    assert.ok(!text.includes("\u2014"), `${rel} must not contain em-dash (U+2014)`);
    assert.ok(!text.includes("\u2013"), `${rel} must not contain en-dash (U+2013)`);
  }
  const searchSource = readFileSync(path.join(process.cwd(), "lib/search.ts"), "utf8");
  const entryIndex = searchSource.indexOf("/software-licenses-for-self-hosting");
  assert.ok(entryIndex > -1, "lib/search.ts must list /software-licenses-for-self-hosting");
  const entrySlice = searchSource.slice(Math.max(0, entryIndex - 120), entryIndex + 300);
  assert.ok(!entrySlice.includes("\u2014"), "search entry must not contain em-dash");
  assert.ok(!entrySlice.includes("\u2013"), "search entry must not contain en-dash");
});

test("findDirectoryLicenseId prioritizes SPDX ID and maps no-license rows accurately", () => {
  assert.equal(
    findDirectoryLicenseId("MIT", "No license file declared (all rights reserved by default)"),
    "mit",
  );
  assert.equal(
    findDirectoryLicenseId(null, "No license file declared (all rights reserved by default)"),
    "no-license-declared",
  );
  assert.equal(
    findDirectoryLicenseId(
      "LicenseRef-No-License-Published",
      "No software license published (default copyright)",
    ),
    "no-license-declared",
  );
  assert.equal(findDirectoryLicenseId(null, "Proprietary software"), "proprietary-eula");
  assert.equal(findDirectoryLicenseId("LGPL-2.1-or-later", null), "lgpl-2-1");
  assert.equal(findDirectoryLicenseId("LGPL-2.1-only", null), "lgpl-2-1");
  assert.equal(findDirectoryLicenseId("AGPL-3.0-only", null), "agpl-3-0");
  assert.equal(findDirectoryLicenseId(null, "GNU Affero General Public License v3.0"), "agpl-3-0");
  assert.equal(findDirectoryLicenseId("BUSL-1.1", "BSL"), "busl-1-1");
  assert.equal(findDirectoryLicenseId(null, "Proprietary"), "proprietary-eula");
  assert.equal(findDirectoryLicenseId(null, "AGPL-3.0/MIT"), "agpl-3-0");
  assert.equal(findDirectoryLicenseId(null, null), null);
});

test("filterSoftwareLicenses matches names, SPDX, aliases, and plain-English descriptions", () => {
  assert.equal(filterSoftwareLicenses("").length, 33);
  const agplMatches = filterSoftwareLicenses("agpl").map((item) => item.id);
  assert.ok(agplMatches.includes("agpl-3-0"));
  assert.ok(!agplMatches.includes("cc-by-4-0"));
  assert.ok(!agplMatches.includes("gpl-2-0"));
  assert.ok(filterSoftwareLicenses("bsl").some((item) => item.id === "busl-1-1"));
  assert.deepEqual(
    filterSoftwareLicenses("no license").map((item) => item.id),
    ["no-license-declared"],
  );
  assert.ok(filterSoftwareLicenses("n8n").some((item) => item.id === "sustainable-use"));
  assert.equal(filterSoftwareLicenses("definitely-not-a-license-xyz").length, 0);
});

test("every non-null officialUrl uses https", () => {
  for (const item of softwareLicenses) {
    if (item.officialUrl !== null) {
      assert.ok(
        item.officialUrl.startsWith("https://"),
        `${item.id} officialUrl must use https://`,
      );
    }
  }
});

test("summarizeLicenseFamilies rolls up counts cleanly without double counting", () => {
  const summary = summarizeLicenseFamilies(
    {
      mit: 1500,
      "apache-2-0": 450,
      "agpl-3-0": 780,
      "gpl-3-0": 780,
      "sspl-1-0": 20,
      "no-license-declared": 330,
    },
    4880,
  );
  assert.deepEqual(summary, [
    { id: "permissive", label: "Permissive & public domain", count: 1950 },
    { id: "copyleft", label: "Copyleft (GPL, AGPL, MPL, more)", count: 1560 },
    { id: "source-available", label: "Source-available & proprietary", count: 20 },
    { id: "no-license", label: "No license declared", count: 330 },
    { id: "other", label: "Other or unknown", count: 1020, muted: true },
  ]);
  const sum = summary.reduce((acc, item) => acc + item.count, 0);
  assert.equal(sum, 4880);
});
