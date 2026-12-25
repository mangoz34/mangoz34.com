"use client";

import { useEffect, useRef } from "react";
import { center, globeSize } from "./camera";
import { loadLog } from "./flightData";

export default function JournalCover() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let unwatch: (() => void) | undefined;
    let latestView = center();
    let latestScene: { pins: []; labels: "compact"; routes?: Awaited<ReturnType<typeof loadLog>>["routes"]; activeRoute?: number } = {
      pins: [],
      labels: "compact",
    };
    async function draw() {
      const { paint, watchTheme } = await import("./renderGlobe");
      const node = canvas.current;
      if (!node || signal.aborted) return;
      const repaint = () => {
        if (canvas.current && !signal.aborted) paint(canvas.current, latestView, latestScene);
      };
      unwatch = watchTheme(repaint);
      repaint();
      const { routes } = await loadLog(signal);
      if (!signal.aborted && routes.length) {
        latestView = center(routes[0]);
        latestScene = { ...latestScene, routes, activeRoute: 0 };
        repaint();
      }
    }
    draw().catch(() => { /* Keep the unmarked globe when the flight log is offline. */ });
    return () => {
      controller.abort();
      unwatch?.();
    };
  }, []);

  return (
    <div className="editorial-visual journal-cover" aria-hidden="true">
      <canvas ref={canvas} width={globeSize} height={globeSize} />
    </div>
  );
}
