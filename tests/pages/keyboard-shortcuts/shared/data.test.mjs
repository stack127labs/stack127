import assert from "node:assert/strict";
import test from "node:test";
import { loadShortcutApps } from "../../../../lib/shortcuts/index.ts";
import { shortcutCount } from "../../../../lib/shortcuts/types.ts";

const shortcutApps = await loadShortcutApps();

test("the reference contains the baseline app set", () => {
  assert.ok(shortcutApps.length >= 26);
  assert.ok(shortcutApps.some((app) => app.slug === "claude-code"));
  assert.ok(shortcutApps.some((app) => app.slug === "opencode"));
  assert.ok(shortcutApps.some((app) => app.slug === "pi-coding-agent"));
  assert.ok(shortcutApps.some((app) => app.slug === "ghostty"));
  assert.ok(shortcutApps.some((app) => app.slug === "zed"));
});

test("deferred apps are not presented as verified entries", () => {
  assert.equal(shortcutApps.some((app) => app.slug === "grok-build"), false);
  assert.equal(shortcutApps.some((app) => app.slug === "orbstack"), false);
});

test("every app has a source and documented data", () => {
  for (const app of shortcutApps) {
    assert.match(app.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${app.slug} needs a URL-safe slug`);
    assert.equal(new Set(app.platforms).size, app.platforms.length, `${app.slug} repeats a platform`);
    assert.match(app.sourceUrl, /^https:\/\//);
    assert.ok(app.sourceLabel);
    assert.match(app.lastVerified, /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, `${app.slug} needs a verified date`);
    assert.equal(
      new Date(`${app.lastVerified}T00:00:00Z`).toISOString().slice(0, 10),
      app.lastVerified,
      `${app.slug} needs a real calendar date`,
    );
    assert.ok(app.groups.length > 0);
    assert.ok(shortcutCount(app) > 0, `${app.slug} has no documented shortcut coverage`);
    const groupIds = new Set();
    const ids = new Set();
    for (const group of app.groups) {
      assert.equal(groupIds.has(group.id), false, `${app.slug} repeats group id ${group.id}`);
      groupIds.add(group.id);
      assert.ok(group.intro && group.intro.length >= 55, `${app.slug}/${group.id} needs a section description`);
      assert.ok(group.shortcuts.length > 0, `${app.slug}/${group.id} has no shortcuts`);
      for (const shortcut of group.shortcuts) {
        assert.equal(ids.has(shortcut.id), false, `${app.slug} repeats shortcut id ${shortcut.id}`);
        ids.add(shortcut.id);
        for (const key of shortcut.keys) {
          assert.ok(app.platforms.includes(key.platform), `${app.slug}/${shortcut.id} uses an undeclared platform`);
          assert.ok(key.keys.length > 0, `${app.slug}/${shortcut.id} has an empty primary binding`);
          for (const alternative of key.alternatives ?? []) {
            assert.ok(alternative.length > 0, `${app.slug}/${shortcut.id} has an empty alternative binding`);
          }
        }
      }
    }
  }
});
