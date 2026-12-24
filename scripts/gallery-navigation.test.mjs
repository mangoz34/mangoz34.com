import { test } from "node:test";
import assert from "node:assert/strict";
import { shuffleRound, photoLink } from "../src/components/photography/galleryNavigation.ts";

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
