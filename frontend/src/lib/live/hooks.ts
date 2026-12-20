"use client";
import { useCallback, useEffect, useState } from "react";
import { api, errorText } from "./api";

type Query = Record<string, string | number | boolean | undefined>;

/** Loads a GET endpoint. `path = null` skips the request. `reload()` refetches after a change. */
export function useApi<T>(path: string | null, query?: Query) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(path !== null);
  const queryKey = JSON.stringify(query ?? {});

  const run = useCallback(
    async (isStale: () => boolean) => {
      if (path === null) return;
      try {
        const res = await api.get<T>(path, JSON.parse(queryKey) as Query);
        if (isStale()) return;
        setData(res);
        setError(null);
      } catch (e) {
        if (isStale()) return;
        setError(errorText(e));
      } finally {
        if (!isStale()) setLoading(false);
      }
    },
    [path, queryKey],
  );

  useEffect(() => {
    let stale = false;
    // Fetching from the API is an external system; state is set after the response arrives.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void run(() => stale);
    return () => {
      stale = true;
    };
  }, [run]);

  const reload = useCallback(() => run(() => false), [run]);
  return { data, error, loading, reload };
}
