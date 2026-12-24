import assert from "node:assert/strict";
import { test } from "node:test";
import { byCaptureDate, packPhotos, yearBreaks } from "../src/components/photography/galleryLayout.ts";

test("newest capture first, stable ties, invalid and missing dates last", () => {
  const input = [undefined, "2023-03-22", "2023-06-19", "2023-02-29", "2023-06-19", "2024-02-29"]
    .map((takenAt, id) => ({ takenAt, id }));
  assert.deepEqual(byCaptureDate(input).map(photo => photo.id), [5, 2, 4, 1, 0, 3]);
  assert.equal(input[0].id, 0);
});

test("mixed frames use the shortest column, breaking ties left to right", () => {
  const photos = [200, 50, 100, 100, 50].map(height => ({ width: 100, height }));
  const { positions, height } = packPhotos(photos, 320, 3, 10);
  assert.deepEqual(positions.map(p => [p.left, p.top]), [[0, 0], [110, 0], [220, 0], [110, 60], [220, 110]]);
  assert.equal(height, 200);
  assert.equal(packPhotos([], 320, 3, 10).height, 0);
});

test("resizing keeps frames within the grid, in order and separated", () => {
  const photos = Array.from({ length: 48 }, (_, i) => ({ width: 100, height: (i * 37) % 180 + 30 }));
  for (const [width, columns] of [[343, 1], [720, 2], [1000, 3]]) {
    const { positions, height } = packPhotos(photos, width, columns, 16);
    positions.forEach((p, i) => {
      assert.ok(p.left >= 0 && p.left + p.width <= width + 0.001);
      assert.ok(p.top + p.height <= height + 0.001);
      if (i) assert.ok(p.top >= positions[i - 1].top);
      for (const prior of positions.slice(0, i)) {
        if (prior.left === p.left) assert.ok(prior.top + prior.height + 16 <= p.top);
      }
    });
  }
});

test("contact sheet headings count valid capture years without changing frame order", () => {
  const input = ["2026-02-29", "2023-02-06", "2026-01-01", "2026-01-03", undefined]
    .map((takenAt, id) => ({ takenAt, id }));
  const ordered = byCaptureDate(input);
  assert.deepEqual([...yearBreaks(ordered)], [
    [0, { year: "2026", count: 2 }],
    [2, { year: "2023", count: 1 }],
    [3, { year: "Undated", count: 2 }],
  ]);
  assert.deepEqual(ordered.map(photo => photo.id), [3, 2, 1, 0, 4]);
  assert.equal(yearBreaks([]).size, 0);
});
