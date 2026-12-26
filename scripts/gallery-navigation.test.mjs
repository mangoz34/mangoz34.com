import { test } from "node:test";
import assert from "node:assert/strict";
import { beginShuffle, stepShuffle, shuffleRound, photoLink, placeLink, galleryContext } from "../src/components/photography/galleryNavigation.ts";

test("sharing carries only the public id and preserves special characters", () => {
  const link = new URL(photoLink("https://example.org/photography/?place=abc#gallery", "a/b&c"));
  assert.equal(link.pathname, "/photography/");
  assert.deepEqual([...link.searchParams], [["photo", "a/b&c"]]);
  assert.equal(link.hash, "");
});

test("concert share links stay in the concert gallery and discard local browsing state", () => {
  for (const path of ["/oshikatsu", "/oshikatsu/?photo=old&place=abc#gallery"]) {
    assert.equal(photoLink("https://example.org" + path, "new&1"), "https://example.org/oshikatsu/?photo=new%261");
  }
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

test("resuming uses the next frame, including after the final one", () => {
  const ids = ["tokyo", "olympia", "fairbanks"];
  let state = beginShuffle(ids);
  for (let round = 0; round < 20; round++) {
    const seen = new Set();
    for (let i = 0; i < ids.length; i++) {
      seen.add(state.order[state.index]);
      const next = stepShuffle(state, 1);
      assert.notEqual(next.order[next.index], state.order[state.index]);
      state = next;
    }
    assert.deepEqual(seen, new Set(ids));
    assert.ok(state.earlier.length <= 8);
  }
});

test("going backwards and forwards across a shuffle boundary preserves both rounds", () => {
  const first = beginShuffle(["a", "b", "c", "d"]);
  const last = stepShuffle(first, -1);
  assert.notEqual(last.order[last.index], first.order[0]);
  const restored = stepShuffle(last, 1);
  assert.equal(restored.index, 0);
  assert.deepEqual(restored.order, first.order);
  assert.deepEqual(stepShuffle(restored, -1), last);
});

test("copied album photos keep the stable album and collection only", () => {
  const base = "https://example.org/album/?collection=oshikatsu&id=0123456789abcdef12345678";
  assert.equal(photoLink(base + "&place=abc&photo=old#gallery", "frame"), base + "&photo=frame");
});

test("an invalid album context cannot introduce a private key into copied photo links", () => {
  const url = "https://example.org/album/?collection=oshikatsu&id=private&albumKey=secret#gallery";
  assert.equal(photoLink(url, "photo 1"), "https://example.org/photography/?photo=photo+1");
});
