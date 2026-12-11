"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { InsightsResponse } from "@/shared/contract-insights";

const POLL_MS = 30_000;

/** Today's numbers for the manager: polled every 30 s and on focus. */
export function useInsights() {
  const [insights, setInsights] = useState<InsightsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      setInsights(await api<InsightsResponse>("/api/insights"));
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

  return { insights, error, refresh };
}
