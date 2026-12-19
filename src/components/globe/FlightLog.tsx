"use client";

import { useEffect, useState } from "react";
import Globe, { type Pin } from "./Globe";
import styles from "./globe.module.css";

type Airport = Pin & { city: string };
type Flight = { from: Airport; to?: Airport; count: number };

function routeId(route: Flight) {
  return route.from.id + (route.to?.id ?? "");
}

export default function FlightLog() {
  const [routes, setRoutes] = useState<Flight[]>([]);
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
        const response = await fetch("/api/flights", { signal: request.signal });
        if (!response.ok) throw new Error();
        const { routes } = await response.json();
        if (!Array.isArray(routes) || request.signal.aborted) return;
        setRoutes(routes);
        setStatus("ready");
      } catch {
        if (request.signal.aborted) return;
        setRoutes([]);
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

  const active = Math.max(
    0,
    routes.findIndex((route) => routeId(route) === selected),
  );
  const airports = new Map<string, Airport>();
  let flights = 0;
  for (const { from, to, count } of routes) {
    airports.set(from.id, from);
    if (to) {
      airports.set(to.id, to);
      flights += count;
    }
  }

  return (
    <div className={styles.layout}>
      <Globe
        label="Flight globe. Drag or use arrow keys to rotate."
        pins={[...airports.values()]}
        routes={routes}
        labels="compact"
        activeRoute={active}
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
              {routes.map(({ from, to, count }, index) => (
                <div className={styles.row} key={from.id + (to?.id ?? "")}>
                  <button
                    type="button"
                    aria-pressed={index === active}
                    onClick={() => setSelected(routeId(routes[index]))}
                  >
                    <strong>
                      {from.id}
                      {to && " → " + to.id}
                    </strong>
                    <small>
                      {from.city}
                      {to && " to " + to.city}
                    </small>
                  </button>
                  {count > 1 && <small>× {count}</small>}
                </div>
              ))}
            </div>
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
