"use client";

import { useEffect, useRef } from "react";
import { FiMinus, FiPlus, FiRotateCcw } from "react-icons/fi";
import { center, globeSize, maxZoom } from "./camera";
import { paint, watchTheme, type GlobeScene } from "./renderGlobe";
import { hitTest, type Hit } from "./hitTest";
import { relative, useGlobeControls } from "./useGlobeControls";
import styles from "./globe.module.css";

export type { Pin, Route } from "./camera";

export interface GlobeTarget {
  lat: number;
  lon: number;
  zoom: number;
  seq: number;
}

export interface GlobeProps extends GlobeScene {
  label: string;
  target?: GlobeTarget | null;
  onHover?: (id: string | null, below: boolean) => void;
  onSelect?: (id: string) => void;
  onZoomChange?: (zoom: number) => void;
}

type Controls = Pick<ReturnType<typeof useGlobeControls>, "reset" | "zoom"> & { level: number };
export function GlobeControls({ reset, zoom, level }: Controls) {
  return (
    <div className={styles.controls}>
      <button
        type="button"
        aria-label="Zoom out"
        disabled={level <= 1}
        onClick={() => zoom(1 / 1.5)}
      >
        <FiMinus />
      </button>
      <button type="button" aria-label="Reset globe" onClick={reset}>
        <FiRotateCcw />
      </button>
      <button
        type="button"
        aria-label="Zoom in"
        disabled={level >= maxZoom}
        onClick={() => zoom(1.5)}
      >
        <FiPlus />
      </button>
      <small>{level.toFixed(1)}× · Scroll or pinch to zoom</small>
    </div>
  );
}

export default function Globe(props: GlobeProps) {
  const { target, onZoomChange } = props;
  const hits = useRef<Hit[]>([]);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const hovered = useRef<string | null>(null);
  const onZoomChangeRef = useRef(onZoomChange);
  const lastReportedZoom = useRef<number | null>(null);
  useEffect(() => {
    onZoomChangeRef.current = onZoomChange;
  }, [onZoomChange]);
  function updateHover() {
    if ((!props.onHover && !props.onSelect) || !canvas.current) return;
    const hit = pointer.current && hitTest(hits.current, pointer.current);
    const id = hit?.id ?? null;
    if (hovered.current === id) return;
    hovered.current = id;
    canvas.current.style.cursor = id ? "pointer" : "";
    props.onHover?.(id, (pointer.current?.y ?? 0) < 0);
  }
  function clearHover() {
    pointer.current = null;
    updateHover();
  }
  const focus = props.focus ?? props.routes?.[props.activeRoute ?? -1];
  const { stage, canvas, level, invalidate, handlers, reset, zoom, moveTo } = useGlobeControls(
    center(focus),
    (view) => {
      if (canvas.current) hits.current = paint(canvas.current, view, props);
      updateHover();
      if (lastReportedZoom.current !== view.zoom) {
        lastReportedZoom.current = view.zoom;
        onZoomChangeRef.current?.(view.zoom);
      }
    },
    ({ x, y }) => {
      if (!props.onSelect) return;
      const hit = hitTest(hits.current, { x, y });
      if (hit) props.onSelect(hit.id);
    },
  );
  useEffect(invalidate, [invalidate, props]);
  useEffect(() => watchTheme(invalidate), [invalidate]);
  const lastTargetSeq = useRef<number | null>(target?.seq ?? null);
  useEffect(() => {
    if (!target || target.seq === lastTargetSeq.current) return;
    lastTargetSeq.current = target.seq;
    moveTo({ lat: target.lat, lon: target.lon, zoom: target.zoom });
  }, [target, moveTo]);
  useEffect(() => {
    const el = canvas.current!;
    function render() {
      const size = Math.round(Math.max(globeSize, el.clientWidth * Math.min(devicePixelRatio, 2)));
      if (el.width === size) return;
      el.width = el.height = size;
      invalidate();
    }
    const observer = new ResizeObserver(render);
    observer.observe(el);
    return () => observer.disconnect();
  }, [canvas, invalidate]);
  return (
    <div ref={stage} className={styles.stage}>
      <canvas
        ref={canvas}
        width={globeSize}
        height={globeSize}
        tabIndex={0}
        aria-label={props.label + " Pinch, scroll or press plus and minus to zoom."}
        {...handlers}
        onPointerLeave={clearHover}
        onPointerDownCapture={clearHover}
        onPointerMoveCapture={(e) => {
          if ((!props.onHover && !props.onSelect) || e.pointerType === "touch" || e.buttons) return;
          pointer.current = relative(e.currentTarget, e.clientX, e.clientY);
          updateHover();
        }}
        onWheelCapture={clearHover}
        onKeyDownCapture={clearHover}
      />
      <GlobeControls reset={reset} zoom={zoom} level={level} />
    </div>
  );
}
