import assert from "node:assert/strict";
import test from "node:test";
import { buildCheatSheet } from "../../../lib/shortcuts/cheatsheet.ts";
import { loadShortcutApp, shortcutAppCatalog } from "../../../lib/shortcuts/index.ts";
import { keycapParts } from "../../../lib/shortcuts/presentation.ts";

test("loads valid shortcut apps and safely rejects unknown or prototype property slugs", async () => {
  assert.ok(shortcutAppCatalog.length >= 200);
  const vscode = await loadShortcutApp("vscode");
  assert.ok(vscode);
  assert.equal(vscode.slug, "vscode");
  assert.ok(vscode.groups.length > 0);

  for (const bad of ["not-a-real-app", "hasOwnProperty", "valueOf", "__proto__", "constructor"]) {
    const loaded = await loadShortcutApp(bad);
    assert.equal(loaded, undefined, `Expected undefined for ${bad}`);
  }
});

test("buildCheatSheet filters by platform and group and reports invalid choices", async () => {
  const figma = await loadShortcutApp("figma");
  assert.ok(figma);

  const built = buildCheatSheet([figma], [
    { slug: "figma", platforms: ["macos"], groupIds: [figma.groups[0].id] },
  ]);
  assert.equal(built.ok, true);
  if (built.ok) {
    assert.equal(built.doc.apps.length, 1);
    assert.equal(built.doc.apps[0].sections.length, 1);
    assert.ok(built.doc.shortcutCount > 0);
  }

  const sevenZip = await loadShortcutApp("7-zip");
  assert.ok(sevenZip);
  const invalid = buildCheatSheet([sevenZip], [
    { slug: "7-zip", platforms: ["macos"], groupIds: null },
  ]);
  assert.equal(invalid.ok, false);
});

test("keycapParts joins modifiers with + and chord sequences with then", () => {
  const chord = keycapParts(["Cmd", "K", "Cmd", "S"]);
  assert.deepEqual(
    chord.map((p) => `${p.separator}${p.key}`),
    ["Cmd", " + K", " then Cmd", " + S"],
  );
});
