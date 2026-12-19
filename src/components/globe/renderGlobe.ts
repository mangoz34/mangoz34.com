import dots from "./land.json";
import {
  vector,
  point,
  projection,
  globeSize,
  baseRadius,
  type Pin,
  type Route,
  type Pixel,
  type Vec,
  type View,
} from "./camera";

export type Hit = Pixel & { id: string; width: number; height: number };
export interface GlobeScene {
  pins: readonly Pin[];
  routes?: readonly Route[];
  activeRoute?: number;
  focus?: Pin;
  labels: "offset" | "compact";
}

// Geographic geometry is fixed. Rotate the view without rebuilding the grid.
const land = dots.map(([a, b]) => vector(a, b));
const grid: Vec[][] = [];
for (let i = -180; i < 180; i += 30)
  grid.push(Array.from({ length: 91 }, (_, j) => vector(j * 2 - 90, i)));
for (let i = -60; i <= 60; i += 30)
  grid.push(Array.from({ length: 181 }, (_, j) => vector(i, j * 2)));
const { sin } = Math;

export function paint(canvas: HTMLCanvasElement, view: View, props: GlobeScene) {
  const ctx = canvas.getContext("2d");
  const hits: Hit[] = [];
  if (!ctx) return hits;
  const { zoom } = view;
  const size = canvas.width,
    r = baseRadius * zoom;
  ctx.setTransform(size / globeSize, 0, 0, size / globeSize, size / 2, size / 2);
  ctx.clearRect(-360, -360, 720, 720);
  const project = projection(view);
  const dot = (x: number, y: number, radius: number, color: string | CanvasGradient) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
  };
  const sea = ctx.createRadialGradient(-90, -105, 10, 0, 0, r);
  sea.addColorStop(0, "#284455");
  sea.addColorStop(0.84, "#152938");
  sea.addColorStop(0.99, "#1b3445");
  sea.addColorStop(1, "#58849a");
  // Once the globe covers the canvas, its shadow is entirely offscreen.
  ctx.shadowBlur = r > Math.SQRT1_2 * globeSize ? 0 : 28;
  ctx.shadowColor = "#4289aa55";
  dot(0, 0, r, sea);
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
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
  for (const line of grid)
    path(
      line.map((v) => project(v)),
      "#87afc326",
      1,
    );
  ctx.fillStyle = "#99beca";
  ctx.beginPath();
  for (const p of land) {
    const [x, y, z] = project(p);
    if (z > 0 && Math.abs(x) < 370 && Math.abs(y) < 370) {
      const radius = (0.55 + 1.16 * z) * Math.sqrt(zoom);
      ctx.moveTo(x + radius, y);
      ctx.arc(x, y, radius, 0, Math.PI * 2);
    }
  }
  ctx.fill();
  for (const [index, route] of (props.routes ?? []).entries()) {
    if (!route.to) continue;
    const a = point(route.from),
      b = point(route.to);
    const angle = Math.acos(
      Math.min(
        1,
        Math.max(
          -1,
          a.reduce((n, x, i) => n + x * b[i], 0),
        ),
      ),
    );
    if (angle < 1e-6 || Math.PI - angle < 1e-6) continue;
    const arc = Array.from({ length: 101 }, (_, i) => {
      const t = i / 100;
      const p = a.map(
        (x, k) => (x * sin((1 - t) * angle) + b[k] * sin(t * angle)) / sin(angle),
      ) as Vec;
      return project(p, r + Math.min(44, angle * 24) * sin(t * Math.PI));
    });
    path(
      arc,
      index === props.activeRoute ? "#ffb454" : "#ffe1a7cc",
      index === props.activeRoute ? 4 : 2,
    );
  }

  // Offset labels for nearby cities without moving their geographic pins.
  const offsetLabels = props.labels === "offset";
  const highlight = props.focus?.id ?? props.routes?.[props.activeRoute ?? -1]?.from.id;
  const scale = Math.max(1, 475 / canvas.clientWidth);
  ctx.font = offsetLabels ? `600 ${20 * scale}px system-ui` : `bold ${18 * scale}px monospace`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  for (const pin of props.pins) {
    const [x, y, z] = project(point(pin));
    if (z < 0 || Math.max(Math.abs(x), Math.abs(y)) > 350) continue;
    const width = Math.min(270, ctx.measureText(pin.label).width + 20 * scale);
    const h = (offsetLabels ? 46 : 31) * scale;
    const offset = offsetLabels ? width / 2 + 38 : 0;
    const side = x > 110 ? -1 : 1;
    for (let j = 0; j < 14; j++) {
      const left = Math.max(
        -352 + width / 2,
        Math.min(352 - width / 2, x + offset * (j % 2 ? -side : side)),
      );
      const level = Math.floor(j / 2);
      const top =
        y + (offsetLabels ? 0 : -h) + Math.ceil(level / 2) * (level % 2 ? 1 : -1) * (h + 9);
      if (
        Math.abs(top) > 354 - h / 2 ||
        hits.some(
          (hit) =>
            Math.abs(left - hit.x) < (width + hit.width) / 2 + 6 && Math.abs(top - hit.y) < h + 6,
        )
      )
        continue;
      hits.push({ id: pin.id, x: left, y: top, width, height: h });
      if (offsetLabels)
        path(
          [
            [x, y, 1],
            [left, top, 1],
          ],
          "#ffca83",
          1.8,
        );
      ctx.fillStyle = "#0c151ff2";
      ctx.beginPath();
      ctx.roundRect(left - width / 2, top - h / 2, width, h, 8);
      ctx.fill();
      ctx.fillStyle = pin.id === highlight ? "#ffb454" : "#fff";
      ctx.fillText(pin.label, left, top, width - 10);
      break;
    }
    dot(x, y, 8, "#101418");
    dot(x, y, 5, "#ffb454");
  }
  return hits;
}
