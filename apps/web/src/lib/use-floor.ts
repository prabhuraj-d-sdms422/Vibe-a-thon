"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FloorResponse } from "@/shared/contract";
import { api } from "@/lib/api";

const POLL_MS = 10_000;

/**
 * The live floor: polled every 10 s, refreshed on demand after every action. A refresh asked for
 * while a fetch is running queues exactly one more fetch after it, and the caller waits for that one.
 * `error` holds the last failure (null once a fetch succeeds); localise it with `localizedError`.
 */
export function useFloor() {
  const [floor, setFloor] = useState<FloorResponse | null>(null);
  const [error, setError] = useState<{ cause: unknown } | null>(null);
  const inFlight = useRef<Promise<void> | null>(null);
  const queued = useRef<Promise<void> | null>(null);

  const load = useCallback(async () => {
    try {
      setFloor(await api<FloorResponse>("/api/floor"));
      setError(null);
    } catch (caught) {
      setError({ cause: caught });
    }
  }, []);

  const refresh = useCallback((): Promise<void> => {
    const start = () => {
      const run = load().finally(() => {
        inFlight.current = null;
      });
      inFlight.current = run;
      return run;
    };
    if (!inFlight.current) return start();
    queued.current ??= inFlight.current.then(() => {
      queued.current = null;
      return start();
    });
    return queued.current;
  }, [load]);

  useEffect(() => {
    // Initial load and polling: setState happens after the awaited fetch, not synchronously.
    void refresh();
    const timer = setInterval(() => void refresh(), POLL_MS);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  return { floor, error, refresh };
}
