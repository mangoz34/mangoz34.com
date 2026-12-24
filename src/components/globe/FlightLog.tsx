"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import airlineNames from "../../data/airlines.json";
import { photos } from "../../data/photos";
import { usePublicPhotos } from "../photography/usePublicPhotos";
import { usePhotoPlaces } from "../photography/PhotoMap";
import Globe from "./Globe";
import { cityByAirport, flightView, loadLog, type FlightRoute, type Log } from "./flightData";
import styles from "./globe.module.css";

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
  const [airportId, setAirportId] = useState("");
  const list = useRef<HTMLDivElement>(null);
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
        const data = await loadLog(request.signal);
        if (request.signal.aborted) return;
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
    function restore() {
      const requested = new URLSearchParams(location.search).get("airport");
      setAirportId(requested?.toUpperCase() ?? "");
      const key = history.state?.selectedFlight;
      setSelected(typeof key === "string" ? key : undefined);
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  const { airports, airport, available, rows } = useMemo(
    () => flightView({ routes, entries }, airportId), [routes, entries, airportId]);
  const active = rows.find(row => row.key === selected) ?? rows[0];
  const flights = rows.filter(row => row.to).length;

  useEffect(() => {
    const panel = list.current;
    const row = panel?.querySelector<HTMLElement>("button[aria-pressed=true]");
    if (!panel || !row) return;
    const delta = row.getBoundingClientRect().top - panel.getBoundingClientRect().top;
    if (delta < 0 || delta + row.offsetHeight > panel.clientHeight) panel.scrollTop += delta;
  }, [active?.key, airportId]);

  function filterAirport(id: string) {
    const url = new URL(location.href);
    if (id) url.searchParams.set("airport", id);
    else url.searchParams.delete("airport");
    url.hash = "flight-log";
    history.replaceState({}, "", url);
    setAirportId(id);
    setSelected(undefined);
    if (list.current) list.current.scrollTop = 0;
  }

  return (
    <div className={styles.layout}>
      <Globe
        label="Flight globe. Drag or use arrow keys to rotate."
        pins={[...airports.values()]}
        routes={available}
        selectedId={airport?.id}
        onSelect={id => filterAirport(airport?.id === id ? "" : id)}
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
            <div className={styles.count}>
              <select
                aria-label="Filter flights by airport"
                value={airport?.id ?? ""}
                onChange={e => filterAirport(e.target.value)}
              >
                <option value="">All airports ({airports.size})</option>
                {[...airports.values()].sort((a, b) => a.id.localeCompare(b.id)).map(pin => (
                  <option key={pin.id} value={pin.id}>{pin.id} · {pin.city}</option>
                ))}
              </select>
              <span role="status">{flights} flight{flights === 1 ? "" : "s"}</span>
            </div>
            <div className={styles.list} ref={list}>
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
