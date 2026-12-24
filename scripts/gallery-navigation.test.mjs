import { test } from "node:test";
import assert from "node:assert/strict";
import { shuffleRound, photoLink, placeLink, galleryContext } from "../src/components/photography/galleryNavigation.ts";

test("sharing carries only the public id and preserves special characters", () => {
  const link = new URL(photoLink("https://example.org/photography/?place=abc#gallery", "a/b&c"));
  assert.equal(link.pathname, "/photography/");
  assert.deepEqual([...link.searchParams], [["photo", "a/b&c"]]);
  assert.equal(link.hash, "");
});

test("each round uses the visible ids exactly once and avoids the last frame", () => {
  for (const ids of [[], ["a"], ["a","b"], ["a","b","c","d"]]) {
    let last;
    for (let i = 0; i < 100; i++) {
      const round = shuffleRound(Object.freeze(ids), last);
      assert.deepEqual([...round].sort(), ids);
      if (ids.length > 1) assert.notEqual(round[0], last);
      last = round.at(-1);
    }
  }
});

test("jumping from a photo to a city removes the open photo and clearing returns to gallery", () => {
  const start = "https://example.org/photography/?place=1&photo=x#gallery";
  const map = placeLink(start, "1850147", "photo-map");
  assert.equal(map.href, "https://example.org/photography/?place=1850147#photo-map");
  assert.equal(placeLink(map.href, "", "gallery").href, "https://example.org/photography/#gallery");
});

test("browser history only carries the visitor's own gallery choices", () => {
  const input = { viewer: true, album: "JP", contact: true, origin: "shuffle" };
  assert.deepEqual(galleryContext({ ...input, extra: true }), input);
  assert.deepEqual(galleryContext({ viewer: 1, album: ["JP"], contact: "false" }), galleryContext(null));
});
