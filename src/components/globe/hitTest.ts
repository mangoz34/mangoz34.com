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
