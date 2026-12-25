"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import Button from "./Button";

// The caller owns fetching and cancellation. Keep one button through each
// failed attempt, even when the whole section disappears on an empty result.
export function useRetry(headingId: string, label = "Retry") {
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const restore = useRef(false);

  const fail = useCallback((message: string) => {
    setError(message);
    setPending(false);
  }, []);
  const succeed = useCallback(() => {
    restore.current = !!button.current && document.activeElement === button.current;
    setError("");
    setPending(false);
  }, []);

  useLayoutEffect(() => {
    if (error || !restore.current) return;
    restore.current = false;
    if (document.activeElement !== document.body) return;
    const target = document.getElementById(headingId) ?? document.getElementById("gallery");
    target?.focus({ preventScroll: true });
  }, [error, headingId]);

  const feedback = error ? (
    <p>
      <span role="status">{pending ? "Retrying…" : error}</span>{" "}
      <Button ref={button} busy={pending} onClick={() => {
        setPending(true);
        setAttempt(n => n + 1);
      }}>{label}</Button>
    </p>
  ) : null;
  return { attempt, fail, succeed, feedback };
}
