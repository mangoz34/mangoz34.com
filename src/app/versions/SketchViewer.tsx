"use client";

import { useRef, useState, type ReactNode } from "react";
import { FiMaximize2, FiX, FiZoomIn, FiZoomOut } from "react-icons/fi";
import styles from "./versions.module.css";

interface Props {
  title: string;
  date: string;
  description: string;
  children: ReactNode;
}

export default function SketchViewer({ title, date, description, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(false);

  function show() {
    setOpen(true);
    setZoom(window.matchMedia("(max-width:650px)").matches);
    dialog.current?.showModal();
  }

  return (
    <div className={styles.preview}>
      <div className={styles.sketch} aria-hidden="true">{children}</div>
      <button type="button" aria-label={`Enlarge sketch: ${title}`} className={styles.open} onClick={show}>
        <FiMaximize2 aria-hidden="true" />
      </button>
      <dialog
        className={styles.dialog}
        ref={dialog}
        aria-label={`${title} sketch, ${date}`}
        onClose={() => setOpen(false)}
        onClick={e => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className={styles.toolbar}>
          <div>{title} <span>{date}</span></div>
          <button type="button" aria-label={zoom ? "Fit sketch" : "Zoom in"} onClick={() => setZoom(!zoom)}>
            {zoom ? <FiZoomOut /> : <FiZoomIn />}
          </button>
          <button type="button" aria-label="Close sketch" onClick={() => dialog.current?.close()}>
            <FiX />
          </button>
        </div>
        {open && (
          <div className={styles.scroll} tabIndex={0} role="region" aria-label={description}>
            <div className={styles.sketch} data-zoom={zoom} aria-hidden="true">{children}</div>
          </div>
        )}
      </dialog>
    </div>
  );
}
