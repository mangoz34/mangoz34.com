import { useEffect, useMemo, useRef, useState } from "react";
import type { PhotoItem } from "../../data/photos";

export function usePublicPhotos(
  local: readonly PhotoItem[],
  onReady?: () => void,
  endpoint = "/api/gallery",
) {
  const [uploaded, setUploaded] = useState<PhotoItem[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const retryPending = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Gallery unavailable");
        return response.json();
      })
      .then(data => {
        if (!Array.isArray(data.photos)) throw new Error("Invalid gallery");
        if (controller.signal.aborted) return;
        onReady?.();
        setUploaded(data.photos);
        setStatus("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setStatus("error"); })
      .finally(() => { if (!controller.signal.aborted) retryPending.current = false; });
    return () => controller.abort();
  }, [attempt, endpoint, onReady]);
  function retry() {
    if (status !== "error" || retryPending.current) return;
    retryPending.current = true;
    setStatus("loading");
    setAttempt(value => value + 1);
  }
  const items = useMemo(() => [...uploaded, ...local], [uploaded, local]);
  return { items, status, retry, hasRetried: attempt > 0 };
}
