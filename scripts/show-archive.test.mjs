import { albumHref } from "../src/components/photography/galleryNavigation.ts";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { shows } from "../src/data/shows.ts";
import {
  browseShows,
  formatShowDate,
  formatShowLinkLabel,
  groupShows,
  isInternalShowHref,
  isValidShowDate,
  normalizeShowHref,
} from "../src/app/journal/showArchive.ts";

const IG_DOMAIN = ["instagram", "com"].join(".");
const HTTPS = "https:";

function loadLiveArchiveComponent() {
  const sourcePath = resolve("src/app/journal/LiveArchive.tsx");
  const source = readFileSync(sourcePath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: sourcePath,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.React,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const localRequire = createRequire(sourcePath);
  const customRequire = (specifier) => {
    if (specifier.endsWith("/galleryNavigation")) return { albumHref };
    if (specifier === "react") return React;
    if (specifier === "next/link") assert.fail("Photo links must trigger native navigation for same-page queries");
    if (specifier === "../../components/ui/Button") {
      return {
        __esModule: true,
        default: ({ children, ...props }) => React.createElement("button", { type: "button", ...props }, children),
      };
    }
    if (specifier === "../../data/shows") return { shows };
    if (specifier === "./showArchive") {
      return { browseShows, formatShowDate, formatShowLinkLabel, groupShows, isInternalShowHref };
    }
    return localRequire(specifier);
  };
  const mod = { exports: {} };
  const fn = new Function("require", "module", "exports", "React", outputText);
  fn(customRequire, mod, mod.exports, React);
  return mod.exports.default;
}

const LiveArchive = loadLiveArchiveComponent();

test("empty input returns no year groups and production shows remain valid", () => {
  assert.deepEqual(groupShows([]), []);
  assert.ok(Array.isArray(shows));
  assert.doesNotThrow(() => groupShows(shows));
});

test("cross-year unsorted entries sort descending by year and date without mutating input", () => {
  const input = Object.freeze([
    Object.freeze({
      id: "synth-2024-jan",
      date: "2024-01-15",
      artist: "Fixture Act A",
      venue: "Fixture Hall A",
    }),
    Object.freeze({
      id: "synth-2026-mar",
      date: "2026-03-08",
      artist: "Fixture Act B",
      venue: "Fixture Hall B",
      city: "Tokyo",
    }),
    Object.freeze({
      id: "synth-2024-nov",
      date: "2024-11-02",
      artist: "Fixture Act C",
      venue: "Fixture Hall C",
    }),
    Object.freeze({
      id: "synth-2025-jul",
      date: "2025-07-20",
      artist: "Fixture Act D",
      venue: "Fixture Hall D",
    }),
  ]);

  const groups = groupShows(input);
  assert.deepEqual(
    groups.map((group) => group.year),
    ["2026", "2025", "2024"],
  );
  assert.deepEqual(
    groups[2].entries.map((entry) => entry.id),
    ["synth-2024-nov", "synth-2024-jan"],
  );
  assert.equal(input[0].id, "synth-2024-jan");
});

test("same-day entries with distinct ids are preserved in source order; duplicate ids fail", () => {
  const input = [
    {
      id: "synth-day-1",
      date: "2025-05-03",
      artist: "Fixture Group",
      venue: "Fixture Dome",
      title: "Matinee",
    },
    {
      id: "synth-day-2",
      date: "2025-05-03",
      artist: "Fixture Group",
      venue: "Fixture Dome",
      title: "Evening",
    },
  ];

  const groups = groupShows(input);
  assert.equal(groups.length, 1);
  assert.deepEqual(
    groups[0].entries.map((entry) => [entry.id, entry.title]),
    [
      ["synth-day-1", "Matinee"],
      ["synth-day-2", "Evening"],
    ],
  );

  assert.throws(
    () =>
      groupShows([
        { id: "dup-id", date: "2025-05-03", artist: "Act", venue: "Venue" },
        { id: "dup-id", date: "2025-05-04", artist: "Act 2", venue: "Venue 2" },
      ]),
    /shows\[1\] \(id "dup-id"\): duplicate "id"/,
  );
});

test("date validation checks calendar validity and formats without timezone shift", () => {
  assert.equal(isValidShowDate("2024-02-29"), true);
  assert.equal(isValidShowDate("2025-01-01"), true);

  for (const bad of [
    "2025-02-29",
    "2025-04-31",
    "2025-13-01",
    "2025-00-10",
    "2025-5-3",
    "2025-05-03T18:00:00Z",
    " 2025-05-03",
    "2025/05/03",
    "",
  ]) {
    assert.equal(isValidShowDate(bad), false, bad);
    assert.throws(
      () => groupShows([{ id: "bad-date", date: bad, artist: "Act", venue: "Venue" }]),
      /field "date"/,
      bad,
    );
  }

  const prevTz = process.env.TZ;
  try {
    process.env.TZ = "America/Los_Angeles";
    assert.equal(formatShowDate("2024-02-29"), "02.29");
    process.env.TZ = "Asia/Tokyo";
    assert.equal(formatShowDate("2024-02-29"), "02.29");
    process.env.TZ = "Pacific/Honolulu";
    assert.equal(formatShowDate("2025-01-01"), "01.01");
  } finally {
    if (prevTz === undefined) delete process.env.TZ;
    else process.env.TZ = prevTz;
  }
});

test("required fields reject whitespace and optional blank fields are omitted", () => {
  for (const field of ["id", "artist", "venue"]) {
    const entry = {
      id: "valid-id",
      date: "2025-06-10",
      artist: "Act",
      venue: "Venue",
      [field]: "   ",
    };
    assert.throws(() => groupShows([entry]), new RegExp(`field "${field}"`), field);
  }

  assert.throws(
    () =>
      groupShows([
        { id: "Invalid_ID", date: "2025-06-10", artist: "Act", venue: "Venue" },
      ]),
    /field "id"/,
  );

  const [group] = groupShows([
    {
      id: "trimmed-entry",
      date: "2025-06-10",
      artist: "  Fixture Act  ",
      venue: "  Fixture Arena  ",
      title: "   ",
      city: "\t",
      href: "  ",
    },
  ]);

  assert.deepEqual(group.entries[0], {
    id: "trimmed-entry",
    date: "2025-06-10",
    artist: "Fixture Act",
    venue: "Fixture Arena",
  });
  assert.equal("title" in group.entries[0], false);
  assert.equal("city" in group.entries[0], false);
  assert.equal("href" in group.entries[0], false);
});

test("href accepts Instagram posts, reels, and internal photo deep links while rejecting unsafe URLs", () => {
  assert.equal(normalizeShowHref(undefined), undefined);
  assert.equal(normalizeShowHref("   "), undefined);
  assert.equal(
    normalizeShowHref(`${HTTPS}//${IG_DOMAIN}/p/AbC123_-/?igsh=abc&utm_source=ig#top`),
    `${HTTPS}//www.${IG_DOMAIN}/p/AbC123_-/`,
  );
  assert.equal(
    normalizeShowHref(`${HTTPS}//www.${IG_DOMAIN}/reel/XyZ789`),
    `${HTTPS}//www.${IG_DOMAIN}/reel/XyZ789/`,
  );
  assert.equal(
    normalizeShowHref("/oshikatsu?photo=abc_123-XYZ&extra=1#gallery"),
    "/oshikatsu/?photo=abc_123-XYZ",
  );
  assert.equal(
    normalizeShowHref("/photography/?photo=pub-photo-9"),
    "/photography/?photo=pub-photo-9",
  );
  assert.equal(isInternalShowHref("/oshikatsu/?photo=abc_123-XYZ"), true);
  assert.equal(isInternalShowHref(`${HTTPS}//www.${IG_DOMAIN}/p/AbC123/`), false);

  for (const bad of [
    `http://www.${IG_DOMAIN}/p/AbC123/`,
    `//www.${IG_DOMAIN}/p/AbC123/`,
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    `${HTTPS}//user:pass@www.${IG_DOMAIN}/p/AbC123/`,
    `${HTTPS}//www.${IG_DOMAIN}:8443/p/AbC123/`,
    `${HTTPS}//evil.${IG_DOMAIN}/p/AbC123/`,
    `${HTTPS}//${IG_DOMAIN}.evil.example/p/AbC123/`,
    `${HTTPS}//www.${IG_DOMAIN}/jcphotographh/`,
    `${HTTPS}//www.${IG_DOMAIN}/p/AbC123/extra/`,
    `${HTTPS}//www.${IG_DOMAIN}/stories/jcphotographh/123/`,
    "/p/AbC123/",
    "/oshikatsu/",
    "/oshikatsu/?photo=",
    "/oshikatsu/?photo=bad/id",
    "/oshikatsu/?photo=../secret",
    "/photo-admin/?photo=abc",
  ]) {
    assert.throws(() => normalizeShowHref(bad), /field "href"/, bad);
  }
});

test("accessible link label differentiates external new-tab links and internal photo links", () => {
  assert.equal(
    formatShowLinkLabel({ artist: "Fixture Act", date: "2025-05-03" }),
    "Fixture Act, 2025-05-03 (opens in a new tab)",
  );
  assert.equal(
    formatShowLinkLabel({
      artist: "Fixture Act",
      title: "Evening",
      date: "2025-05-03",
    }),
    "Fixture Act, Evening, 2025-05-03 (opens in a new tab)",
  );
  assert.equal(
    formatShowLinkLabel({
      artist: "Fixture Act",
      title: "Evening",
      date: "2025-05-03",
      href: "/oshikatsu/?photo=abc123",
    }),
    "Fixture Act, Evening, 2025-05-03 (view photo)",
  );
});

test("LiveArchive renders empty null state, external and internal links, unlinked shows, and escapes special characters", () => {
  assert.equal(renderToStaticMarkup(React.createElement(LiveArchive, { entries: [] })), "");

  const postUrl = `${HTTPS}//${IG_DOMAIN}/p/DemoPost123/?utm_source=ig`;
  const html = renderToStaticMarkup(
    React.createElement(LiveArchive, {
      entries: [
        {
          id: "synth-xss",
          date: "2025-08-15",
          artist: `Fixture <script>alert("x")</script> & 「推し活・テスト」`,
          venue: "Fixture Hall <B>",
          title: "   ",
          city: "   ",
        },
        {
          id: "synth-linked-1",
          date: "2026-04-02",
          artist: "Fixture Group",
          venue: "Fixture Arena",
          title: "Evening",
          city: "Tokyo",
          href: postUrl,
        },
        {
          id: "synth-linked-2",
          date: "2026-04-02",
          artist: "Fixture Group",
          venue: "Fixture Arena",
          title: "Matinee",
          href: "/oshikatsu?photo=demo_photo_01",
        },
      ],
    }),
  );

  assert.match(html, /aria-label="Live archive"/);
  assert.ok(html.indexOf("<h3>2026</h3>") < html.indexOf("<h3>2025</h3>"));
  assert.match(html, /<time dateTime="2026-04-02" class="date live-archive-date">04\.02<\/time>/);
  assert.match(
    html,
    new RegExp(
      `href="${HTTPS}//www\\.${IG_DOMAIN.replace(".", "\\.")}/p/DemoPost123/"`,
    ),
  );
  assert.match(html, /target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /aria-label="Fixture Group, Evening, 2026-04-02 \(opens in a new tab\)"/);
  assert.match(html, /<span class="live-archive-arrow" aria-hidden="true"> ↗<\/span>/);
  assert.match(html, /href="\/oshikatsu\/\?photo=demo_photo_01"/);
  assert.match(html, /aria-label="Fixture Group, Matinee, 2026-04-02 \(view photo\)"/);
  assert.match(html, /<span class="live-archive-arrow" aria-hidden="true"> →<\/span>/);
  // Two linked entries (1 external + 1 internal), 1 unlinked
  assert.equal((html.match(/<a /g) ?? []).length, 2);
  assert.equal((html.match(/target="_blank"/g) ?? []).length, 1);
  assert.equal((html.match(/↗/g) ?? []).length, 1);
  assert.equal((html.match(/→/g) ?? []).length, 1);
  // Same-day entries both rendered in source order
  assert.ok(html.indexOf("Evening") < html.indexOf("Matinee"));
  // Special characters escaped as text, no injected script tags
  assert.doesNotMatch(html, /<script/);
  assert.match(html, /&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt; &amp; 「推し活・テスト」/);
  // Blank optional fields on synth-xss do not render empty spans
  assert.equal((html.match(/live-archive-detail/g) ?? []).length, 2);
  assert.equal((html.match(/live-archive-city/g) ?? []).length, 1);
});

test("built Journal HTML preserves oshikatsu structure and omits empty archive or test fixtures", () => {
  const journalHtmlPath = resolve("out/journal/index.html");
  if (!existsSync(journalHtmlPath)) return;

  const html = readFileSync(journalHtmlPath, "utf8");
  assert.equal((html.match(/id="oshikatsu"/g) ?? []).length, 1);
  assert.equal((html.match(/id="oshi-title"/g) ?? []).length, 1);
  assert.equal((html.match(/<iframe[^>]+jcphotographh\/embed\//g) ?? []).length, 1);
  if (shows.length === 0) {
    assert.doesNotMatch(html, /aria-label="Live archive"/);
  }
  assert.doesNotMatch(html, /Fixture Act|Fixture Dome|DemoPost123/);
});

test("one show can link to both a concert album and an Instagram post", () => {
  const entries = [{id:"live-1",artist:"Test",venue:"Hall",date:"2024-02-29",album:"0123456789abcdef12345678",
    count:3,href:"https://www.instagram.com/p/test/"}];
  const html = renderToStaticMarkup(React.createElement(LiveArchive, {entries}));
  assert.match(html, /collection=oshikatsu&amp;id=0123456789abcdef12345678/);
  assert.match(html, /3 photos/);
  assert.match(html, /instagram.com/);
});

test("artist and year intersect without hiding choices or retaining withdrawn links", () => {
  const first = { id: "a", date: "2026-02-01", artist: "長い名前".repeat(20), venue: "Hall" };
  const second = { ...first, id: "b", artist: "Other", date: "2025-05-01" };
  const groups = groupShows([first, second, { ...first, id: "c", date: "2025-06-02" }]);
  const view = browseShows(groups, first.artist, "2025");
  assert.deepEqual(view.years, ["2026", "2025"]);
  assert.equal(view.artists.length, 2);
  assert.equal(view.count, 1);
  assert.equal(view.visible[0].entries[0].id, "c");
  assert.equal(browseShows(groups, "Other", "2026").count, 0);
  assert.equal(browseShows(groups, "", "").count, 3);
  const remaining = browseShows(groupShows([second]), first.artist, "2026");
  assert.equal(remaining.activeArtist, "");
  assert.equal(remaining.activeYear, "");
  assert.equal(remaining.count, 1);
});

test("keyword search trims whitespace, ignores case, matches artist/venue/city/title, and combines with artist/year", () => {
  const entries = [
    { id: "day-1", date: "2026-03-15", artist: "乃木坂46", venue: "東京ドーム", city: "Tokyo", title: "Spring Tour Day 1" },
    { id: "day-2", date: "2026-03-15", artist: "櫻坂46", venue: "横浜アリーナ", city: "Yokohama", title: "Night Live" },
    { id: "en-1", date: "2025-11-02", artist: "YOASOBI", venue: "Nippon Budokan", city: "Tokyo", title: "Acoustic Session" },
  ];
  const groups = groupShows(entries);
  // Same-day source order preserved
  assert.deepEqual(groups[0].entries.map((s) => s.id), ["day-1", "day-2"]);
  // Trimmed, case-insensitive match on venue/city/title/artist
  assert.deepEqual(browseShows(groups, "", "", "  budokan  ").visible[0].entries.map((s) => s.id), ["en-1"]);
  assert.deepEqual(browseShows(groups, "", "", "SPRING TOUR").visible[0].entries.map((s) => s.id), ["day-1"]);
  assert.deepEqual(browseShows(groups, "", "", "横浜").visible[0].entries.map((s) => s.id), ["day-2"]);
  assert.equal(browseShows(groups, "", "", "  tokyo  ").count, 2);
  // Combine keyword + year + artist
  const combined = browseShows(groups, "YOASOBI", "2025", "tokyo");
  assert.equal(combined.count, 1);
  assert.equal(combined.hasActiveFilters, true);
  assert.equal(browseShows(groups, "櫻坂46", "2025", "横浜").count, 0);
  // Show with neither album nor IG link renders readable text
  const html = renderToStaticMarkup(React.createElement(LiveArchive, { entries }));
  assert.match(html, /aria-label="Search shows"/);
  assert.match(html, /東京ドーム/);
  assert.match(html, /横浜アリーナ/);
});
