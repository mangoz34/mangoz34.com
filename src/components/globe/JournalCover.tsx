"use client";

import { useEffect, useRef } from "react";
import { center, globeSize } from "./camera";
import { loadLog } from "./flightData";

export default function JournalCover() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function draw() {
      const { paint } = await import("./renderGlobe");
      const node = canvas.current;
      if (!node || signal.aborted) return;
      const base = { pins: [], labels: "compact" } as const;
      paint(node, center(), base);
      const { routes } = await loadLog(signal);
      if (!signal.aborted && routes.length) {
        paint(node, center(routes[0]), { ...base, routes, activeRoute: 0 });
      }
    }
    draw().catch(() => { /* Keep the unmarked globe when the flight log is offline. */ });
    return () => controller.abort();
  }, []);

  return (
    <div className="editorial-visual journal-cover" aria-hidden="true">
      <canvas ref={canvas} width={globeSize} height={globeSize} />
    </div>
  );
}
