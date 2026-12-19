"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { coastTarget, response, maxZoom, zoomFrame, type View } from "./camera";

export function useGlobeMotion(origin: View, draw: (view: View) => void) {
  const [level, setLevel] = useState(origin.zoom);
  const current = useRef(origin);
  const target = useRef(origin);
  const duration = useRef<number>(0);
  const previous = useRef(0);
  const frame = useRef<number | null>(null);
  const reduced = useRef<MediaQueryList | null>(null);
  const paint = useRef(draw);
  useLayoutEffect(() => {
    paint.current = draw;
  }, [draw]);

  // All input sources share one frame. A burst updates the destination without
  // cancelling the pending draw or starting a second animation.
  const invalidate = useCallback(() => {
    if (frame.current !== null) return;
    previous.current = performance.now();
    function tick(time: number) {
      const destination = target.current;
      const elapsed = Math.max(1, time - previous.current);
      previous.current = time;
      const view =
        current.current === destination || reduced.current?.matches
          ? destination
          : zoomFrame(current.current, destination, elapsed, duration.current);
      current.current = view;
      frame.current = view === destination ? null : requestAnimationFrame(tick);
      paint.current(view);
      // Only update React when the displayed precision or limit changes.
      setLevel((last) =>
        last > 1 && last < maxZoom && view.zoom > 1 && view.zoom < maxZoom &&
        last.toFixed(1) === view.zoom.toFixed(1) ? last : view.zoom
      );
    }
    frame.current = requestAnimationFrame(tick);
  }, []);

  const update = useCallback(
    (change: (view: View) => View, motion: keyof typeof response = "direct") => {
      duration.current = response[motion];
      const next = change(duration.current ? target.current : current.current);
      target.current = next;
      if (!duration.current || reduced.current?.matches) current.current = next;
      invalidate();
    },
    [invalidate],
  );

  useLayoutEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)");
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    update(() => ({ lat: origin.lat, lon: origin.lon, zoom: 1 }));
  }, [origin.lat, origin.lon, update]);

  const release = useCallback(() => {
    if (duration.current !== response.follow || reduced.current?.matches) return;
    update((destination) => coastTarget(current.current, destination), "coast");
  }, [update]);

  return { level, update, invalidate, target, release };
}
