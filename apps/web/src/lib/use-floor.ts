"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FloorResponse } from "@/shared/contract";
import { api, errorMessage } from "@/lib/api";

const POLL_MS = 10_000;

/** The live floor: polled every 10 s, refreshed on demand after every action. */
export function useFloor() {
  const [floor, setFloor] = useState<FloorResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      setFloor(await api<FloorResponse>("/api/floor"));
      setError(null);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    // Initial load and polling: setState happens after the awaited fetch, not synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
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
