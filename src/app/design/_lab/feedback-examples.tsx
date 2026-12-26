"use client";

import { useEffect, useState } from "react";
import Button from "../../../components/ui/Button";
import CopyAction from "../../../components/ui/CopyAction";
import SegmentedControl from "../../../components/ui/SegmentedControl";
import { useRetry } from "../../../components/ui/useRetry";
import styles from "../preview.module.css";

const modes = ["Success", "Delayed", "Denied"] as const;
type Mode = typeof modes[number];

function RetryExample() {
  const { attempt, feedback, fail, succeed } = useRetry({
    headingId: "sample-results", label: "Retry sample",
  });

  useEffect(() => {
    if (!attempt) {
      fail("Sample unavailable.");
      return;
    }
    const timer = setTimeout(() => {
      if (attempt === 1) fail("Still unavailable. Try once more.");
      else succeed();
    }, 600);
    return () => clearTimeout(timer);
  }, [attempt, fail, succeed]);

  return (
    <>
      <h3 id="sample-results" tabIndex={-1}>Retry and recovery</h3>
      <p className="muted">
        The feature chooses the recovery heading. The first retry fails and the second returns
        an empty result. Move focus away during the request to test focus retention.
      </p>
      {feedback ?? (attempt > 0 && <p role="status">No sample results.</p>)}
    </>
  );
}

export default function FeedbackExamples() {
  const [mode, setMode] = useState<Mode>("Success");
  const [revision, setRevision] = useState(1);
  const [reset, setReset] = useState(0);

  async function simulateWrite() {
    if (mode === "Delayed") await new Promise(resolve => setTimeout(resolve, 1500));
    if (mode === "Denied") throw new Error("Simulated clipboard denial");
  }

  return (
    <div className={styles.actionLab}>
      <h3>Copy feedback</h3>
      <p className="muted">
        The feature supplies a link. CopyAction handles busy, success and manual selection.
        Try another sample during a delayed write. These controls leave the clipboard untouched.
      </p>
      <SegmentedControl<Mode> label="Clipboard outcome" className={styles.fixtures}
        options={modes.map(value => ({ value, label: value, content: value }))}
        value={mode} onChange={setMode} />
      <div className={styles.actionRow}>
        <CopyAction label="Copy sample" fieldLabel="Sample link" target={mode + revision}
          getText={() => "https://example.invalid/album/?id=" + revision}
          write={simulateWrite} />
        <Button onClick={() => setRevision(n => n + 1)}>Next sample</Button>
        <span className="date">Sample {revision}</span>
      </div>
      <RetryExample key={reset} />
      <div className={styles.actionRow}>
        <Button onClick={() => setReset(n => n + 1)}>Reset retry</Button>
      </div>
    </div>
  );
}
