import dots from "./land.json";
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
import type { Hit } from "./hitTest";

export interface GlobeScene {
  pins: readonly Pin[];
  routes?: readonly Route[];
  activeRoute?: number;
  focus?: Pin;
  selectedId?: string;
  labels: "offset" | "compact";
}

// Geographic geometry is fixed. Rotate the view without rebuilding the grid.
const land = dots.map(([a, b]) => vector(a, b));
const grid: Vec[][] = [];
for (let i = -180; i < 180; i += 30)
  grid.push(Array.from({ length: 91 }, (_, j) => vector(j * 2 - 90, i)));
for (let i = -60; i <= 60; i += 30)
  grid.push(Array.from({ length: 181 }, (_, j) => vector(i, j * 2)));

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
  const drawRoute = (route: Route, active: boolean) => {
    const arc = routeArc(route).map(({ position, height }) => project(position, r + height));
    if (arc.length) path(arc, active ? "#ffb454" : "#ffe1a7cc", active ? 4 : 2);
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
    ...props.pins.filter(pin => highlighted.has(pin.id)),
    ...props.pins.filter(pin => !highlighted.has(pin.id)),
  ];
  const scale = Math.max(1, 475 / canvas.clientWidth);
  ctx.font = offsetLabels ? `600 ${20 * scale}px system-ui` : `bold ${18 * scale}px monospace`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  for (const pin of pins) {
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
      hits.push({ id: pin.id, x: left, y: top, width, height: h, pinX: x, pinY: y });
      if (offsetLabels || level > 0)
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
      ctx.fillStyle = highlighted.has(pin.id) ? "#ffb454" : "#fff";
      ctx.fillText(pin.label, left, top, width - 10);
      break;
    }
    dot(x, y, 8, "#101418");
    dot(x, y, 5, "#ffb454");
  }
  return hits;
}
