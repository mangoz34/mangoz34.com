"use client";

import { useState } from "react";
import { FiChevronLeft, FiChevronRight, FiLink, FiX } from "react-icons/fi";
import Button from "../../../components/ui/Button";
import IconButton from "../../../components/ui/IconButton";
import styles from "../preview.module.css";

export default function ActionExamples() {
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState(0);
  const [lastAction, setLastAction] = useState("No action triggered yet.");

  function trigger(name: string) {
    setCount((value) => value + 1);
    setLastAction(`${name} activated.`);
  }

  return (
    <div className={styles.actionLab}>
      <h3>Actions</h3>
      <p className="muted">
        Native Button and IconButton primitives. Busy actions stay keyboard focusable with{" "}
        <code>aria-disabled=&quot;true&quot;</code> and block duplicate activation.
      </p>
      <div className={styles.actionRow}>
        <Button onClick={() => trigger("Retry action")} busy={busy}>
          {busy ? "Retrying…" : "Retry action"}
        </Button>
        <Button onClick={() => setBusy((value) => !value)}>
          {busy ? "Set idle" : "Simulate busy"}
        </Button>
      </div>
      <div className={styles.iconBar} role="group" aria-label="Lightbox icon action examples">
        <IconButton label="Copy link" title="Copy link" busy={busy} onClick={() => trigger("Copy link")}>
          <FiLink aria-hidden="true" />
        </IconButton>
        <IconButton label="Previous photograph" busy={busy} onClick={() => trigger("Previous photograph")}>
          <FiChevronLeft size={22} aria-hidden="true" />
        </IconButton>
        <IconButton label="Next photograph" busy={busy} onClick={() => trigger("Next photograph")}>
          <FiChevronRight size={22} aria-hidden="true" />
        </IconButton>
        <IconButton label="Close photograph viewer" busy={busy} onClick={() => trigger("Close viewer")}>
          <FiX size={20} aria-hidden="true" />
        </IconButton>
      </div>
      <p role="status" className="muted">
        {lastAction} ({count} total)
      </p>
    </div>
  );
}
