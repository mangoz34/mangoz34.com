import landPolygons from "./land.json";
import {
  routeArc,
  vector,
  point,
  projection,
  globeSize,
  baseRadius,
  type Pin,
  type Route,
  type Vec,
  type View,
} from "./camera";
import { placeLabels, type ProjectedPin } from "./hitTest";

export interface GlobeScene {
  pins: readonly Pin[];
  routes?: readonly Route[];
  activeRoute?: number;
  focus?: Pin;
  selectedId?: string;
  labels: "offset" | "compact";
}

// Geographic geometry is fixed. Rotate the view without rebuilding the grid or rings.
const landRings: Vec[][] = (landPolygons as [number, number][][]).map((ring) =>
  ring.map(([lat, lon]) => vector(lat, lon)),
);
const grid: Vec[][] = [];
for (let i = -180; i < 180; i += 30)
  grid.push(Array.from({ length: 91 }, (_, j) => vector(j * 2 - 90, i)));
for (let i = -60; i <= 60; i += 30)
  grid.push(Array.from({ length: 181 }, (_, j) => vector(i, j * 2)));

export function isDarkTheme(): boolean {
  if (typeof document === "undefined") return false;
  const explicit = document.documentElement.getAttribute("data-theme");
  if (explicit === "dark") return true;
  if (explicit === "light") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function watchTheme(onChange: () => void): () => void {
  if (typeof document === "undefined") return () => {};
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", onChange);
  return () => {
    observer.disconnect();
    media.removeEventListener("change", onChange);
  };
}

interface GlobePalette {
  seaStops: readonly [number, string][];
  rim: string;
  grid: string;
  landFill: string;
  coastStroke: string;
  route: string;
  routeActive: string;
  pinRing: string;
  pinFill: string;
  pinActive: string;
  leader: string;
  labelBg: string;
  labelBorder: string;
  labelText: string;
  labelActive: string;
}

const LIGHT_PALETTE: GlobePalette = {
  seaStops: [
    [0, "#ffffff"],
    [0.74, "#efeeea"],
    [1, "#e4e3dd"],
  ],
  rim: "#d4d3ce",
  grid: "rgba(24, 24, 27, 0.055)",
  landFill: "#cfcec8",
  coastStroke: "#a8a7a0",
  route: "rgba(24, 24, 27, 0.24)",
  routeActive: "#a65308",
  pinRing: "#fafaf9",
  pinFill: "#27272a",
  pinActive: "#a65308",
  leader: "rgba(24, 24, 27, 0.26)",
  labelBg: "rgba(250, 250, 249, 0.92)",
  labelBorder: "rgba(24, 24, 27, 0.14)",
  labelText: "#18181b",
  labelActive: "#a65308",
};

const DARK_PALETTE: GlobePalette = {
  seaStops: [
    [0, "#26262b"],
    [0.74, "#19191d"],
    [1, "#131316"],
  ],
  rim: "#2e2e35",
  grid: "rgba(244, 244, 245, 0.055)",
  landFill: "#383840",
  coastStroke: "#565661",
  route: "rgba(244, 244, 245, 0.26)",
  routeActive: "#fbbf24",
  pinRing: "#111113",
  pinFill: "#e4e4e7",
  pinActive: "#fbbf24",
  leader: "rgba(244, 244, 245, 0.3)",
  labelBg: "rgba(17, 17, 19, 0.9)",
  labelBorder: "rgba(244, 244, 245, 0.14)",
  labelText: "#f4f4f5",
  labelActive: "#fbbf24",
};

interface ClippedPoint {
  x: number;
  y: number;
  horizon: boolean;
}

function horizonCross(a: Vec, b: Vec, r: number): ClippedPoint {
  const t = a[2] / (a[2] - b[2]);
  const ix = a[0] + t * (b[0] - a[0]);
  const iy = a[1] + t * (b[1] - a[1]);
  const len = Math.hypot(ix, iy) || 1;
  return { x: (ix / len) * r, y: (iy / len) * r, horizon: true };
}

function clipRingToHemisphere(ring: readonly Vec[], projectUnit: (v: Vec) => Vec, r: number): ClippedPoint[] | null {
  const n = ring.length;
  let anyFront = false;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const projected: Vec[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const p = projectUnit(ring[i]);
    projected[i] = p;
    if (p[2] >= 0) {
      anyFront = true;
      const px = p[0] * r;
      const py = p[1] * r;
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
  }
  if (!anyFront) return null;
  if (maxX < -390 || minX > 390 || maxY < -390 || minY > 390) return null;

  const out: ClippedPoint[] = [];
  let prev = projected[n - 1];
  for (let i = 0; i < n; i++) {
    const curr = projected[i];
    const prevIn = prev[2] >= 0;
    const currIn = curr[2] >= 0;
    if (prevIn && currIn) {
      out.push({ x: curr[0] * r, y: curr[1] * r, horizon: false });
    } else if (prevIn && !currIn) {
      out.push(horizonCross(prev, curr, r));
    } else if (!prevIn && currIn) {
      out.push(horizonCross(prev, curr, r));
      out.push({ x: curr[0] * r, y: curr[1] * r, horizon: false });
    }
    prev = curr;
  }
  return out.length >= 3 ? out : null;
}

export function paint(canvas: HTMLCanvasElement, view: View, props: GlobeScene) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  const palette = isDarkTheme() ? DARK_PALETTE : LIGHT_PALETTE;
  const { zoom } = view;
  const size = canvas.width;
  const r = baseRadius * zoom;
  ctx.setTransform(size / globeSize, 0, 0, size / globeSize, size / 2, size / 2);
  ctx.clearRect(-360, -360, 720, 720);
  const project = projection(view);
  const projectUnit = (v: Vec) => project(v, 1);

  const dot = (x: number, y: number, radius: number, color: string | CanvasGradient) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
  };

  // Monochrome relief sphere
  const sea = ctx.createRadialGradient(-90 * zoom, -105 * zoom, 12 * zoom, 0, 0, r);
  for (const [stop, color] of palette.seaStops) sea.addColorStop(stop, color);
  dot(0, 0, r, sea);

  const path = (points: Vec[], color: string, width: number) => {
    ctx.beginPath();
    let pen = false;
    for (const [x, y, z] of points) {
      if (z < 0) {
        pen = false;
        continue;
      }
      if (pen) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
      pen = true;
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };

  // Clip graticule and vector land cleanly to the globe silhouette
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();

  for (const line of grid)
    path(
      line.map((v) => project(v)),
      palette.grid,
      1,
    );

  // Vector land fill + hairline coastlines (no stroke along horizon limb)
  const fillPath = new Path2D();
  const coastPath = new Path2D();
  for (const ring of landRings) {
    const clipped = clipRingToHemisphere(ring, projectUnit, r);
    if (!clipped) continue;
    const len = clipped.length;
    fillPath.moveTo(clipped[0].x, clipped[0].y);
    for (let i = 0; i < len; i++) {
      const a = clipped[i];
      const b = clipped[(i + 1) % len];
      if (a.horizon && b.horizon) {
        const angA = Math.atan2(a.y, a.x);
        const angB = Math.atan2(b.y, b.x);
        const delta = ((angB - angA + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
        fillPath.arc(0, 0, r, angA, angB, delta < 0);
      } else {
        fillPath.lineTo(b.x, b.y);
        coastPath.moveTo(a.x, a.y);
        coastPath.lineTo(b.x, b.y);
      }
    }
    fillPath.closePath();
  }
  ctx.fillStyle = palette.landFill;
  ctx.fill(fillPath);
  ctx.strokeStyle = palette.coastStroke;
  ctx.lineWidth = 0.9;
  ctx.lineJoin = "round";
  ctx.stroke(coastPath);
  ctx.restore();

  // Crisp outer rim
  ctx.strokeStyle = palette.rim;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  const drawRoute = (route: Route, active: boolean) => {
    const arc = routeArc(route).map(({ position, height }) => project(position, r + height));
    if (arc.length) path(arc, active ? palette.routeActive : palette.route, active ? 3.2 : 1.8);
  };
  const activeRoute = props.routes?.[props.activeRoute ?? -1];
  for (const route of props.routes ?? []) {
    if (route !== activeRoute) drawRoute(route, false);
  }
  // A return flight can follow the same arc, so paint the selection last.
  if (activeRoute) drawRoute(activeRoute, true);

  // Offset labels for nearby cities without moving their geographic pins.
  const offsetLabels = props.labels === "offset";
  const highlighted = new Set([props.selectedId, activeRoute?.from.id, activeRoute?.to?.id]);
  // Give the selected airport or city first choice of label space in dense areas.
  const pins = [
    ...props.pins.filter((pin) => highlighted.has(pin.id)),
    ...props.pins.filter((pin) => !highlighted.has(pin.id)),
  ];
  const scale = Math.max(1, 475 / Math.max(280, canvas.clientWidth));
  ctx.font = offsetLabels
    ? `500 ${19 * scale}px system-ui`
    : `600 ${18 * scale}px ui-monospace, Menlo, monospace`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  const projected: ProjectedPin[] = [];
  for (const pin of pins) {
    const [pinX, pinY, z] = project(point(pin));
    if (z < 0 || Math.max(Math.abs(pinX), Math.abs(pinY)) > 350) continue;
    projected.push({
      id: pin.id,
      label: pin.label,
      pinX,
      pinY,
      width: Math.min(270, ctx.measureText(pin.label).width + 20 * scale),
      height: (offsetLabels ? 42 : 34) * scale,
    });
  }
  const hits = placeLabels(projected, offsetLabels);
  // Paint all leaders first so a neighbouring label can never be crossed by a line.
  for (const { id, pinX, pinY, x, y, width } of hits) {
    if (width) {
      path(
        [
          [pinX, pinY, 1],
          [x, y, 1],
        ],
        highlighted.has(id) ? palette.pinActive : palette.leader,
        1.4,
      );
    }
  }
  for (const { id, label, x, y, width, height, pinX, pinY } of hits) {
    const isHighlighted = highlighted.has(id);
    if (width) {
      ctx.fillStyle = palette.labelBg;
      ctx.beginPath();
      ctx.roundRect(x - width / 2, y - height / 2, width, height, 6);
      ctx.fill();
      ctx.strokeStyle = isHighlighted ? palette.labelActive : palette.labelBorder;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = isHighlighted ? palette.labelActive : palette.labelText;
      ctx.fillText(label, x, y, width - 10);
    }
    dot(pinX, pinY, 7.5, palette.pinRing);
    dot(pinX, pinY, 4.5, isHighlighted ? palette.pinActive : palette.pinFill);
  }
  return hits;
}
