import { distanceKm } from "./distance.mjs";
import type { Pin } from "./camera";

export type Airport = Pin & { city: string };
export type FlightRoute = { from: Airport; to?: Airport };
export type Entry = {
  route: number;
  carrier: string | null;
  flightNumber: string | null;
  aircraft: string | null;
};
export type Log = { routes: FlightRoute[]; entries: Entry[] };

// A city can be served by multiple airports. These are GeoNames city IDs,
// not evidence that an individual frame belongs to a particular journey.
export const cityByAirport: Readonly<Record<string, string>> = {
  HND: "1850147", NRT: "1850147", DCA: "4140963", FAI: "5861897",
  SEA: "5809844", TPE: "1668341",
};

export function publicAirports(routes: readonly FlightRoute[]) {
  const airports = new Map<string, Airport>();
  for (const { from, to } of routes) {
    airports.set(from.id, from);
    if (to) airports.set(to.id, to);
  }
  return airports;
}

export function flightView({ routes, entries }: Log, requested: string) {
  const airports = publicAirports(routes);
  const airport = airports.get(requested);
  const available = routes.filter(({ from, to }) =>
    !airport || from.id === airport.id || to?.id === airport.id);
  const indices = new Map(available.map((route, i) => [route, i]));
  const rows = entries.flatMap((entry, index) => {
    const route = routes[entry.route];
    const routeIndex = indices.get(route);
    if (routeIndex === undefined) return [];
    // Count from the oldest entry before filtering so keys survive new flights and filters.
    const key = [route.from.id, route.to?.id, entry.flightNumber, entries.length - index].join("-");
    return [{ ...entry, ...route, route: routeIndex, key }];
  });
  const pins = [...(airport ? publicAirports(available) : airports).values()];
  return { airports, airport, rows, available, pins };
}

// Rows represent individual published entries, even when several share a globe arc.
export function flightStatistics(rows: readonly (FlightRoute & Pick<Entry, "carrier" | "aircraft">)[]) {
  const airports = new Set<string>();
  const carriers = new Set<string>();
  const models = new Set<string>();
  let flights = 0;
  let km = 0;
  for (const { from, to, carrier, aircraft } of rows) {
    airports.add(from.id);
    if (!to) continue;
    flights++;
    airports.add(to.id);
    if (carrier?.trim()) carriers.add(carrier.trim().toUpperCase());
    if (aircraft?.trim()) models.add(aircraft.trim().toUpperCase());
    km += distanceKm(from.lat, from.lon, to.lat, to.lon);
  }
  return {
    flights, visits: rows.length - flights, airports: airports.size,
    km: flights && Number.isFinite(km) ? Math.round(km) : null,
    carriers: carriers.size, models: models.size,
  };
}

export async function loadLog(signal: AbortSignal): Promise<Log> {
  const response = await fetch("/api/flights?view=log", { signal });
  if (!response.ok) throw new Error("Flights unavailable");
  const data: Log = await response.json();
  if (!Array.isArray(data.routes) || !Array.isArray(data.entries) ||
      data.routes.some(route => !route?.from?.id || (route.to && !route.to.id)) ||
      data.entries.some(entry => !Number.isInteger(entry.route) || !data.routes[entry.route])) {
    throw new Error("Invalid flight log");
  }
  return data;
}
