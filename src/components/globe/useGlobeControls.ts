"use client";
import { useCallback, useEffect, useRef, type CanvasHTMLAttributes } from "react";
import { globeSize, maxZoom, rotate, scaled, type Pixel, type View } from "./camera";

import { useGlobeMotion } from "./useGlobeMotion";

export function relative(el: HTMLCanvasElement, x: number, y: number): Pixel {
  const box = el.getBoundingClientRect();
  return {
    x: ((x - box.left) * globeSize) / box.width - globeSize / 2,
    y: ((y - box.top) * globeSize) / box.height - globeSize / 2,
  };
}

export function useGlobeControls(
  origin: View,
  draw: (view: View) => void,
  onTap: (pixel: Pixel) => void,
) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointers = useRef(new Map<number, Pixel>());
  const tap = useRef<Pixel | null>(null);
  const { level, update, invalidate, target, release } = useGlobeMotion(origin, draw);
  useEffect(() => {
    const el = canvas.current!;
    const container = stage.current!;
    function wheel(e: WheelEvent) {
      // Keep the gesture local even over the controls or at a zoom limit.
      e.preventDefault();
      if (!e.deltaY || e.target !== el) return;
      if (
        !e.ctrlKey &&
        ((target.current.zoom === 1 && e.deltaY > 0) ||
          (target.current.zoom === maxZoom && e.deltaY < 0))
      )
        return;
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1);
      const factor = Math.exp(Math.max(-0.55, Math.min(0.55, -delta * (e.ctrlKey ? 0.01 : 0.002))));
      const cursor = relative(el, e.clientX, e.clientY);
      update((current) => scaled(current, factor, cursor), "zoom");
    }
    container.addEventListener("wheel", wheel, { passive: false });
    return () => container.removeEventListener("wheel", wheel);
  }, [target, update]);
  useEffect(() => {
    const el = canvas.current!;
    let last = 1;
    // Safari exposes trackpad magnification as gesture events.
    function gesture(e: Event) {
      if (pointers.current.size >= 2) return;
      e.preventDefault();
      const event = e as MouseEvent & { scale: number };
      if (e.type === "gesturestart") {
        last = 1;
        return;
      }
      if (!(event.scale > 0)) return;
      const ratio = event.scale / last;
      last = event.scale;
      const cursor = relative(el, event.clientX, event.clientY);
      update((current) => scaled(current, ratio, cursor), "zoom");
    }
    el.addEventListener("gesturestart", gesture, { passive: false });
    el.addEventListener("gesturechange", gesture, { passive: false });
    return () => {
      el.removeEventListener("gesturestart", gesture);
      el.removeEventListener("gesturechange", gesture);
    };
  }, [update]);
  function move(dx: number, dy: number) {
    update((current) => rotate(current, dx, dy));
  }
  function reset() {
    update(() => origin);
  }
  function zoom(factor: number) {
    update((current) => scaled(current, factor), "zoom");
  }
  const moveTo = useCallback(
    (view: View) => {
      update(
        () => ({
          lat: Math.max(-90, Math.min(90, view.lat)),
          lon: view.lon,
          zoom: Math.min(maxZoom, Math.max(1, view.zoom)),
        }),
        "zoom",
      );
    },
    [update],
  );
  const handlers: Pick<
    CanvasHTMLAttributes<HTMLCanvasElement>,
    | "onKeyDown"
    | "onPointerDown"
    | "onPointerMove"
    | "onPointerUp"
    | "onLostPointerCapture"
    | "onPointerCancel"
  > = {
    onKeyDown: (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const keys: Record<string, number[]> = {
        ArrowLeft: [-10, 0],
        ArrowRight: [10, 0],
        ArrowUp: [0, 10],
        ArrowDown: [0, -10],
      };
      if (e.key === "Home") {
        e.preventDefault();
        reset();
      }
      if (["+", "=", "-"].includes(e.key)) {
        e.preventDefault();
        zoom(e.key === "-" ? 1 / 1.5 : 1.5);
      }
      if (Object.hasOwn(keys, e.key)) {
        e.preventDefault();
        move(keys[e.key][0], keys[e.key][1]);
      }
    },
    onPointerDown: (e) => {
      const active = pointers.current;
      if (e.button !== 0 || active.size >= 2) return;
      if (active.size === 0) update((current) => current);
      const pos = { x: e.clientX, y: e.clientY };
      active.set(e.pointerId, pos);
      tap.current = active.size === 1 ? pos : null;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e) => {
      const active = pointers.current;
      const old = active.get(e.pointerId);
      if (!old) return;
      const { clientX: x, clientY: y } = e;
      const start = tap.current;
      if (start && Math.hypot(x - start.x, y - start.y) <= 4) return;
      tap.current = null;
      active.set(e.pointerId, { x, y });
      if (active.size === 2) {
        const other = Array.from(active).find(([id]) => id !== e.pointerId)![1];
        const before = Math.hypot(other.x - old.x, other.y - old.y);
        const after = Math.hypot(other.x - x, other.y - y);
        if (Math.min(before, after) < 4) return;
        const midpoint = relative(e.currentTarget, (x + other.x) / 2, (y + other.y) / 2);
        update((current) => scaled(current, after / before, midpoint), "follow");
      } else {
        const scale = 155 / e.currentTarget.clientWidth;
        update((current) => rotate(current, (old.x - x) * scale, (y - old.y) * scale), "follow");
      }
    },
    onLostPointerCapture: (e) => {
      if (pointers.current.delete(e.pointerId)) tap.current = null;
    },
    onPointerCancel: (e) => {
      pointers.current.delete(e.pointerId);
      tap.current = null;
    },
    onPointerUp: (e) => {
      if (!pointers.current.delete(e.pointerId)) return;
      if (!tap.current) release();
      const start = tap.current;
      tap.current = null;
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) <= 4) {
        onTap(relative(e.currentTarget, e.clientX, e.clientY));
      }
    },
  };
  return { stage, canvas, level, invalidate, handlers, reset, zoom, moveTo };
}
