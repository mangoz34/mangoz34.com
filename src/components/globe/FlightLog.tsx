"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import airlineNames from "../../data/airlines.json";
import { photos } from "../../data/photos";
import { usePublicPhotos } from "../photography/usePublicPhotos";
import { usePhotoPlaces } from "../photography/PhotoMap";
import Globe, { type Pin } from "./Globe";
import styles from "./globe.module.css";

type Airport = Pin & { city: string };
type FlightRoute = { from: Airport; to?: Airport };
type Entry = {
  route: number;
  carrier: string | null;
  flightNumber: string | null;
  aircraft: string | null;
};
type Log = { routes: FlightRoute[]; entries: Entry[] };
const emptyLog: Log = { routes: [], entries: [] };

function AirlineMark({ code }: { code: string }) {
  const [failed, setFailed] = useState(false);
  const name = airlineNames[code as keyof typeof airlineNames];
  if (!name || failed) return <span title={name || code}>{code}</span>;
  return (
    <Image
      src={`/airlines/${code}.png`}
      alt={name}
      title={`${name} (${code})`}
      width={28}
      height={28}
      onError={() => setFailed(true)}
    />
  );
}

// Metro areas served by the airport, keyed to the gallery's GeoNames IDs.
const cityByAirport: Record<string, string> = {
  HND: "1850147", NRT: "1850147", DCA: "4140963", FAI: "5861897",
  SEA: "5809844", TPE: "1668341",
};

function FlightPhotos({ from, to }: FlightRoute) {
  const { items } = usePublicPhotos(photos);
  const { groups } = usePhotoPlaces(items);
  const related = groups.filter(city =>
    city.id === cityByAirport[from.id] || (to && city.id === cityByAirport[to.id]));
  if (!related.length) return null;
  return (
    <div className={styles.related} aria-live="polite">
      {related.map(city => (
        <a key={city.id} href={`/photography/?place=${city.id}#gallery`}>
          <Image src={city.frames[0].thumbnailSrc || city.frames[0].src} alt="" width={48} height={36} />
          Photos in {city.name} ↗
        </a>
      ))}
    </div>
  );
}

export default function FlightLog() {
  const [{ routes, entries }, setLog] = useState<Log>(emptyLog);
  const [selected, setSelected] = useState<string>();
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [canManage, setCanManage] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    fetch("/api/photo-admin/session", options)
      .then((response) => response.ok && response.json())
      .then((data) => {
        if (!controller.signal.aborted) setCanManage(data?.canManage === true);
      })
      .catch(() => {});
    let pending: AbortController | undefined;
    async function refresh() {
      pending?.abort();
      const request = new AbortController();
      pending = request;
      try {
        const response = await fetch("/api/flights?view=log", { signal: request.signal });
        if (!response.ok) throw new Error();
        const data: Log = await response.json();
        if (request.signal.aborted) return;
        if (!Array.isArray(data.routes) || !Array.isArray(data.entries) ||
            data.entries.some(entry => !data.routes[entry.route])) throw new Error();
        setLog(data);
        setStatus("ready");
      } catch {
        if (request.signal.aborted) return;
        setLog(emptyLog);
        setStatus("error");
      }
    }
    function resume() {
      if (!document.hidden) void refresh();
    }
    void refresh();
    document.addEventListener("visibilitychange", resume);
    return () => {
      controller.abort();
      pending?.abort();
      document.removeEventListener("visibilitychange", resume);
    };
  }, [attempt]);

  useEffect(() => {
    if (status !== "ready") return;
    const key = history.state?.selectedFlight;
    if (typeof key === "string") setSelected(key);
  }, [status]);

  useEffect(() => {
    if (!selected) return;
    const row = document.querySelector<HTMLElement>("#flight-log button[aria-pressed=true]");
    if (row?.parentElement) {
      const list = row.parentElement;
      const delta = row.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (delta < 0 || delta + row.offsetHeight > list.clientHeight) list.scrollTop += delta;
    }
  }, [selected]);

  const airports = new Map<string, Airport>();
  for (const { from, to } of routes) {
    airports.set(from.id, from);
    if (to) airports.set(to.id, to);
  }

  // Number from the oldest entry so adding a recent flight keeps previous selections.
  const rows = entries.map((entry, index) => {
    const { from, to } = routes[entry.route];
    const key = [from.id, to?.id, entry.flightNumber, entries.length - index].join("-");
    return { ...entry, from, to, key };
  });
  const active = rows.find(row => row.key === selected) ?? rows[0];
  const flights = rows.filter(row => row.to).length;

  return (
    <div className={styles.layout}>
      <Globe
        label="Flight globe. Drag or use arrow keys to rotate."
        pins={[...airports.values()]}
        routes={routes}
        labels="compact"
        activeRoute={active?.route}
      />
      <div className={styles.panel}>
        <h2>Flight log</h2>
        {canManage && <a href="/photo-admin/flights.html">管理飛行紀錄</a>}
        <div role="status" className="muted">
          {status === "loading" && <p>Loading flights…</p>}
          {status === "error" && (
            <>
              <p>Couldn’t load flights.</p>
              <button
                type="button"
                onClick={() => {
                  setStatus("loading");
                  setAttempt((n) => n + 1);
                }}
              >
                Try again
              </button>
            </>
          )}
          {status === "ready" && !routes.length && <p>No flights to show yet.</p>}
        </div>
        {routes.length > 0 && (
          <>
            <p className={styles.count}>
              {airports.size} airport{airports.size === 1 ? "" : "s"} · {flights} flight
              {flights === 1 ? "" : "s"}
            </p>
            <div className={styles.list}>
              {rows.map(({ from, to, carrier, flightNumber, aircraft, key }) => (
                <button
                  className={styles.row}
                  key={key}
                  type="button"
                  aria-pressed={key === active?.key}
                  onClick={() => {
                    setSelected(key);
                    history.replaceState({ selectedFlight: key }, "", location.href);
                  }}
                >
                  <span className={styles.mark}>
                    {carrier ? <AirlineMark code={carrier} /> : <span aria-hidden="true">{to ? "✈" : "•"}</span>}
                  </span>
                  <span className={styles.trip}>
                    <strong>
                      {from.id}
                      {to && " → " + to.id}
                    </strong>
                    <small>
                      {from.city}
                      {to && " to " + to.city}
                    </small>
                  </span>
                  {(flightNumber || aircraft) && (
                    <span className={styles.details}>
                      {flightNumber && <strong>{flightNumber}</strong>}
                      {aircraft && <small>{aircraft}</small>}
                    </span>
                  )}
                </button>
              ))}
            </div>
            {active && <FlightPhotos from={active.from} to={active.to} />}
          </>
        )}
        <small>
          Direct connections · <a href="https://ourairports.com/data/">OurAirports</a> ·{" "}
          <a href="https://www.naturalearthdata.com/">Natural Earth</a>
        </small>
      </div>
    </div>
  );
}
