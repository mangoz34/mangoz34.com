export interface Hit {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  pinX: number;
  pinY: number;
}

// Use the same targets for preview and selection. Nearby cities can share
// part of a pin's touch area, so prefer a label, then the closest center.
export function hitTest(hits: readonly Hit[], { x, y }: { x: number; y: number }) {
  let closest: Hit | undefined;
  let distance = 15;
  for (const hit of hits) {
    if (Math.abs(x - hit.x) <= hit.width / 2 && Math.abs(y - hit.y) <= hit.height / 2) return hit;
    const d = Math.hypot(x - hit.pinX, y - hit.pinY);
    if (d < distance) {
      closest = hit;
      distance = d;
    }
  }
  return closest;
}

export type ProjectedPin = Pick<Hit, "id" | "pinX" | "pinY" | "width" | "height"> & { label: string };

// Lay out against every visible dot before painting, including pins later in the list.
// In dense clusters an unlabelled dot remains selectable.
export function placeLabels(pins: readonly ProjectedPin[], offset: boolean) {
  const placed: (Hit & { label: string })[] = [];
  for (const pin of pins) {
    const { pinX, pinY, width, height } = pin;
    const side = pinX > 110 ? -1 : 1;
    const dx = side * (width / 2 + (offset ? 38 : 22));
    const dy = height / 2 + 18;
    const vertical = [[0, -dy], [0, dy]];
    const horizontal = [[dx, 0], [-dx, 0]];
    const candidates = offset ? [...horizontal, ...vertical] : [...vertical, ...horizontal];
    for (let row = 1; row <= 3; row++) {
      const shift = row * (height + 10);
      candidates.push([dx, -shift], [-dx, -shift], [dx, shift], [-dx, shift]);
    }
    let hit;
    for (const [xOffset, yOffset] of candidates) {
      const limit = 352 - width / 2;
      const x = Math.max(-limit, Math.min(limit, pinX + xOffset));
      const y = pinY + yOffset;
      if (Math.abs(y) > 352 - height / 2) continue;
      if (pins.some(other =>
        Math.abs(x - other.pinX) < width / 2 + 12 &&
        Math.abs(y - other.pinY) < height / 2 + 12)) continue;
      if (placed.some(other =>
        other.width && Math.abs(x - other.x) < (width + other.width) / 2 + 7 &&
        Math.abs(y - other.y) < (height + other.height) / 2 + 7)) continue;
      hit = { ...pin, x, y };
      break;
    }
    placed.push(hit ?? { ...pin, x:pinX, y:pinY, width:0, height:0 });
  }
  return placed;
}
