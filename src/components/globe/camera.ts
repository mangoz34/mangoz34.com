export type Pin = { id: string; label: string; lat: number; lon: number };
export type Route = { from: Pin; to?: Pin };
export type Vec = [number, number, number];
export type View = { lat: number; lon: number; zoom: number };
const rad = Math.PI / 180;
const { sin, cos } = Math;
export function vector(lat: number, lon: number): Vec {
  const a = lat * rad,
    b = lon * rad;
  return [cos(a) * sin(b), sin(a), cos(a) * cos(b)];
}
export const point = (pin: Pin) => vector(pin.lat, pin.lon);

export function center(route?: Route | Pin): View {
  if (!route) return { lat: 36, lon: -175, zoom: 1 };
  if ("lat" in route) return { lat: route.lat, lon: route.lon, zoom: 1 };
  const a = point(route.from),
    b = point(route.to ?? route.from);
  const [x, y, z] = a.map((v, i) => v + b[i]);
  return { lon: Math.atan2(x, z) / rad, lat: Math.atan2(y, Math.hypot(x, z)) / rad, zoom: 1 };
}

export const globeSize = 720;
export const baseRadius = 300;
export function projection({ lat, lon, zoom }: View) {
  const r = baseRadius * zoom;
  const c = cos(lon * rad),
    s = sin(lon * rad),
    u = cos(lat * rad),
    v = sin(lat * rad);
  return function project([x, y, z]: Vec, radius = r): Vec {
    const depth = s * x + c * z;
    return [(c * x - s * z) * radius, (v * depth - u * y) * radius, v * y + u * depth];
  };
}
export function rotate(view: View, dx: number, dy: number): View {
  return {
    ...view,
    lon: (view.lon + dx / view.zoom) % 360,
    lat: Math.max(-90, Math.min(90, view.lat + dy / view.zoom)),
  };
}

export const maxZoom = 8;
export type Pixel = { x: number; y: number };

// Inverse orthographic projection keeps the point under the fingers in view.
export function location(view: View, cursor: Pixel) {
  const r = baseRadius * view.zoom;
  const x = cursor.x / r,
    y = -cursor.y / r;
  const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
  const a = view.lat * rad;
  const north = y * cos(a) + z * sin(a);
  const forward = z * cos(a) - y * sin(a);
  return {
    lat: Math.atan2(north, Math.hypot(x, forward)) / rad,
    lon: view.lon + Math.atan2(x, forward) / rad,
  };
}

export function scaled(view: View, factor: number, cursor?: Pixel): View {
  const zoom = Math.min(maxZoom, Math.max(1, view.zoom * factor));
  if (view.zoom === zoom) return view;
  const next = { ...view, zoom };
  if (!cursor || Math.hypot(cursor.x, cursor.y) > baseRadius * Math.min(zoom, view.zoom))
    return next;
  const target = location(view, cursor);
  const after = location(next, cursor);
  next.lat = Math.max(-90, Math.min(90, next.lat + target.lat - after.lat));
  next.lon += target.lon - location(next, cursor).lon;
  return next;
}

// Response time in ms. A short delay while touching keeps the map under
// the fingers. After release a longer time constant gives the globe weight.
export const response = { direct: 0, follow: 36, zoom: 92, coast: 125 } as const;

function longitudeDelta(from: number, to: number) {
  const delta = (to - from) % 360;
  return delta > 180 ? delta - 360 : delta < -180 ? delta + 360 : delta;
}

// In a first-order follower the gap to the target is proportional to speed.
// Project that gap forward, bounding the extra movement after a quick flick.
// If the user holds still before lifting, the gap naturally decays to zero.
export function coastTarget(from: View, to: View): View {
  const limit = 24 / to.zoom;
  const dx = longitudeDelta(from.lon, to.lon);
  const dy = to.lat - from.lat;
  const gain = Math.min(1.8, limit / Math.max(0.001, Math.hypot(dx, dy)));
  const logZoom = Math.log(to.zoom / from.zoom);
  const extra = Math.min(0.18, Math.max(-0.18, logZoom * gain));
  const zoom = Math.min(maxZoom, Math.max(1, to.zoom * Math.exp(extra)));
  // Continue around the pinch center. At the zoom limits the camera stops too.
  const pan = logZoom === 0 ? gain : (1 - to.zoom / zoom) / Math.expm1(logZoom);
  return {
    zoom,
    lon: to.lon + dx * pan,
    lat: Math.max(-90, Math.min(90, to.lat + dy * pan)),
  };
}

// Interpolate magnification in log space and the center by inverse scale.
export function zoomFrame(
  from: View,
  to: View,
  elapsedMs: number,
  duration: number = response.zoom,
): View {
  if (duration <= 0) return to;
  const distance = Math.log(to.zoom / from.zoom);
  const dx = longitudeDelta(from.lon, to.lon);
  const dy = to.lat - from.lat;
  const remaining = Math.exp(-Math.max(0, elapsedMs) / duration);
  const shift = Math.hypot(dx, dy) * rad * baseRadius * to.zoom;
  if (Math.abs(distance * remaining) < 0.002 && shift * remaining < 0.45) return to;
  const zoom = from.zoom * Math.exp(distance * (1 - remaining));
  const t =
    Math.abs(distance) < 1e-8
      ? 1 - remaining
      : ((zoom - from.zoom) * to.zoom) / ((to.zoom - from.zoom) * zoom);
  return { lat: from.lat + dy * t, lon: from.lon + dx * t, zoom };
}

// The camera moves, but the great-circle samples and their height above the globe
// do not. A refreshed flight log releases its old route objects and their samples.
type ArcSample = { position: Vec; height: number };
const arcs = new WeakMap<Route, readonly ArcSample[]>();

export function routeArc(route: Route): readonly ArcSample[] {
  if (!route.to) return [];
  const cached = arcs.get(route);
  if (cached) return cached;
  const a = point(route.from);
  const b = point(route.to);
  const dot = a.reduce((sum, x, i) => sum + x * b[i], 0);
  const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
  if (angle < 1e-6 || Math.PI - angle < 1e-6) return [];
  const divisor = sin(angle);
  const points = Array.from({ length: 101 }, (_, index) => {
    const t = index / 100;
    const start = sin((1 - t) * angle) / divisor;
    const end = sin(t * angle) / divisor;
    return {
      position: a.map((x, k) => x * start + b[k] * end) as Vec,
      height: Math.min(44, angle * 24) * sin(t * Math.PI),
    };
  });
  arcs.set(route, points);
  return points;
}
