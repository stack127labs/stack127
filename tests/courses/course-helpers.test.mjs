import assert from "node:assert/strict";
import test from "node:test";
import { parseStoredSlugs } from "../../components/courses/course-progress.ts";
import {
  courseLessonHref,
  courseLessonNeighbors,
  groupCourseLessons,
  inferCourseCodeTitle,
  normalizeCourseAuthorName,
  resolveCurrentText,
  stripTitleMarks,
} from "../../lib/courses/types.ts";

const sampleLessons = [
  { slug: "", order: 1, title: "Intro", sidebarLabel: "What self-hosting is", published: true },
  { slug: "what-you-can-host", order: 2, title: "Apps", sidebarLabel: "What I host", published: true },
  { slug: "draft-lesson", order: 3, title: "Draft", sidebarLabel: "Coming soon", published: false },
  { slug: "install-docker", order: 4, title: "Meet <mark>Docker</mark>", sidebarLabel: "Meet Docker", published: true },
].map((lesson) => ({
  ...lesson,
  registrySlug: lesson.slug ? `self-hosting-for-beginners/${lesson.slug}` : "self-hosting-for-beginners",
  metaTitle: stripTitleMarks(lesson.title),
  metaDescription: "",
  updatedAt: null,
}));

const phases = [
  { id: "p1", title: "Getting started", slugs: ["", "what-you-can-host"] },
  { id: "p2", title: "Build the server", slugs: ["install-docker"] },
];

test("courseLessonHref builds landing and child paths", () => {
  const course = { basePath: "/self-hosting-for-beginners" };
  assert.equal(courseLessonHref(course, { slug: "" }), "/self-hosting-for-beginners");
  assert.equal(
    courseLessonHref(course, { slug: "install-docker" }),
    "/self-hosting-for-beginners/install-docker",
  );
  assert.equal(courseLessonHref(course, { slug: null }), "/self-hosting-for-beginners");
});

test("courseLessonNeighbors skips unpublished drafts and computes 1-based position", () => {
  const first = courseLessonNeighbors({ lessons: sampleLessons }, "");
  assert.equal(first.previous, null);
  assert.equal(first.next?.slug, "what-you-can-host");
  assert.equal(first.position, 1);
  assert.equal(first.total, 3);

  const mid = courseLessonNeighbors({ lessons: sampleLessons }, "what-you-can-host");
  assert.equal(mid.previous?.slug, "");
  assert.equal(mid.next?.slug, "install-docker");
  assert.equal(mid.position, 2);

  const last = courseLessonNeighbors({ lessons: sampleLessons }, "install-docker");
  assert.equal(last.previous?.slug, "what-you-can-host");
  assert.equal(last.next, null);
  assert.equal(last.position, 3);
});

test("groupCourseLessons assigns phases and puts unknown lessons into overflow", () => {
  const groups = groupCourseLessons(sampleLessons, phases);
  assert.deepEqual(
    groups.map((group) => [group.id, group.lessons.map((l) => l.slug)]),
    [
      ["p1", ["", "what-you-can-host"]],
      ["p2", ["install-docker"]],
      ["more", ["draft-lesson"]],
    ],
  );
});

test("resolveCurrentText and stripTitleMarks transform text cleanly", () => {
  const fixed = new Date("2026-11-05T12:00:00Z");
  assert.equal(resolveCurrentText("Updated [month] [year]", fixed), "Updated November 2026");
  assert.equal(stripTitleMarks("Meet <mark>Docker</mark>, and install"), "Meet Docker, and install");
});

test("parseStoredSlugs deduplicates values and ignores malformed payloads", () => {
  assert.deepEqual(parseStoredSlugs(null), []);
  assert.deepEqual(parseStoredSlugs("{bad json"), []);
  assert.deepEqual(parseStoredSlugs('{"not":"array"}'), []);
  assert.deepEqual(
    parseStoredSlugs('["", "install-docker", "", 42, null, "install-docker"]'),
    ["", "install-docker"],
  );
});

test("inferCourseCodeTitle detects compose snippets (including indented fragments) without mislabeling shell", () => {
  const extras = `    volumes:
      - ./data:/data
    environment:
      - TZ=America/New_York
    restart: unless-stopped`;
  assert.equal(inferCourseCodeTitle(extras), "docker-compose.yml");
  assert.equal(inferCourseCodeTitle("services:\n  app:\n    image: alpine"), "docker-compose.yml");
  assert.equal(inferCourseCodeTitle("UUID=abc /mnt/backup ext4 defaults 0 2"), "/etc/fstab");
  assert.equal(inferCourseCodeTitle("0 3 * * * rsync -a ~/apps/ /mnt/backup/"), "crontab");
  assert.equal(inferCourseCodeTitle("http://192.168.1.50:3030"), "Browser URL");
  assert.equal(
    inferCourseCodeTitle('type $env:USERPROFILE\\.ssh\\id_ed25519.pub | ssh user@192.168.1.50 "cat >> ~/.ssh/authorized_keys"'),
    "Command",
  );
  assert.equal(inferCourseCodeTitle("sudo apt update\nsudo apt upgrade -y"), "Command");
});

test("normalizeCourseAuthorName formats Ravi Teja KNTS consistently", () => {
  assert.equal(normalizeCourseAuthorName("Raviteja KNTS"), "Ravi Teja KNTS");
  assert.equal(normalizeCourseAuthorName("  raviteja   knts "), "Ravi Teja KNTS");
  assert.equal(normalizeCourseAuthorName("Ravi Teja KNTS"), "Ravi Teja KNTS");
  assert.equal(normalizeCourseAuthorName("Jane Doe"), "Jane Doe");
});
