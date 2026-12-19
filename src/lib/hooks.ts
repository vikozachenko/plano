"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useUi } from "@/providers";

/** Runs an async loader whenever deps change or any part of the app calls bump(). */
export function useLoad<T>(loader: () => Promise<T>, deps: unknown[], initial: T) {
  const { version } = useUi();
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);

  const run = useCallback(async () => {
    try {
      const result = await loader();
      if (alive.current) { setData(result); setError(null); }
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (alive.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  useEffect(() => {
    alive.current = true;
    run();
    return () => { alive.current = false; };
  }, [run]);

  return { data, setData, loading, error, reload: run };
}

/** Calls fn after the value has stopped changing for `ms` milliseconds. */
export function useDebouncedCallback<A extends unknown[]>(fn: (...a: A) => void, ms = 500) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(fn);
  latest.current = fn;
  return useCallback((...args: A) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => latest.current(...args), ms);
  }, [ms]);
}

/** Throws on a Supabase error, returns data otherwise. */
export function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}
