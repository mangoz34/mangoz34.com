"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import airlineNames from "../../data/airlines.json";
import { photos } from "../../data/photos";
import { usePublicPhotos } from "../photography/usePublicPhotos";
import { usePhotoPlaces } from "../photography/PhotoMap";
import Globe from "./Globe";
import { useRetry } from "../ui/useRetry";
import { cityByAirport, flightStatistics, flightView, loadLog, type FlightRoute, type Log } from "./flightData";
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
  const [loading, setLoading] = useState(true);
  const { attempt, feedback, fail, succeed } = useRetry({
    headingId: "flight-log-title", label: "Try again",
  });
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
    return () => controller.abort();
  }, []);

  useEffect(() => {
    let pending: AbortController | undefined;
    async function refresh(background = false) {
      // A visibility event must not supersede a pending user retry.
      if (pending) return;
      const request = new AbortController();
      pending = request;
      try {
        const data = await loadLog(request.signal);
        if (request.signal.aborted) return;
        setLog(data);
        succeed({ restoreFocus: !background && attempt > 0 });
      } catch {
        if (request.signal.aborted) return;
        fail("Couldn’t load flights.");
      } finally {
        pending = undefined;
        if (!request.signal.aborted) setLoading(false);
      }
    }
    function resume() {
      if (!document.hidden) void refresh(true);
    }
    void refresh();
    document.addEventListener("visibilitychange", resume);
    return () => {
      pending?.abort();
      document.removeEventListener("visibilitychange", resume);
    };
  }, [attempt, fail, succeed]);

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

  const { airports, airport, available, rows, pins } = useMemo(
    () => flightView({ routes, entries }, airportId), [routes, entries, airportId]);
  const active = rows.find(row => row.key === selected) ?? rows[0];
  const stats = useMemo(() => flightStatistics(rows), [rows]);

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
        pins={pins}
        routes={available}
        selectedId={airport?.id}
        onSelect={id => filterAirport(airport?.id === id ? "" : id)}
        labels="compact"
        activeRoute={active?.route}
      />
      <div className={styles.panel}>
        <h2 id="flight-log-title" tabIndex={-1}>Flight log</h2>
        {canManage && <a href="/photo-admin/flights.html">管理飛行紀錄</a>}
        <div className="muted">
          {feedback ?? (loading ? <p role="status">Loading flights…</p> :
            !routes.length && <p role="status">No flights to show yet.</p>)}
        </div>
        {routes.length > 0 && (
          <>
            <div className={styles.count}>
              <select
                className="ui-field"
                aria-label="Filter flights by airport"
                value={airport?.id ?? ""}
                onChange={e => filterAirport(e.target.value)}
              >
                <option value="">All airports ({airports.size})</option>
                {[...airports.values()].sort((a, b) => a.id.localeCompare(b.id)).map(pin => (
                  <option key={pin.id} value={pin.id}>{pin.id} · {pin.city}</option>
                ))}
              </select>
              <span>{stats.flights} flight{stats.flights === 1 ? "" : "s"}</span>
            </div>
            <div className={styles.statistics} role="status" aria-label="Flight statistics">
              {stats.km !== null && <span>≈ {stats.km.toLocaleString("en-US")} km</span>}
              <span>{stats.airports} airport{stats.airports === 1 ? "" : "s"}</span>
              {stats.visits > 0 && <span>{stats.visits} visit{stats.visits === 1 ? "" : "s"}</span>}
              {stats.carriers > 0 && <span>{stats.carriers} carrier{stats.carriers === 1 ? "" : "s"}</span>}
              {stats.models > 0 && <span>{stats.models} aircraft model{stats.models === 1 ? "" : "s"}</span>}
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
