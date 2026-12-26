'use client';

import { useCallback, useEffect, useState } from 'react';
import type { HistoryRange, PricePoint, Quote } from '@/lib/market/types';

type Quotes = Record<string, Quote>;
const REFRESH_MS = 60_000;

export async function fetchQuotes(tickers: string[]): Promise<Quotes> {
  const res = await fetch(`/api/quotes?symbols=${tickers.join(',')}`);
  const body = await res.json().catch(() => ({}));
  return body.quotes ?? {};
}

export async function fetchHistory(ticker: string, range: HistoryRange, signal?: AbortSignal): Promise<PricePoint[]> {
  const res = await fetch(`/api/stock/${ticker}?range=${range}`, { signal });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? 'Prices are not available right now.');
  return body.points;
}

/** Live quotes, refreshed every minute while the tab is visible. */
export function useQuotes(tickers: string[]) {
  const key = [...new Set(tickers)].sort().join(',');
  const [state, setState] = useState<{ key: string; quotes: Quotes; loaded: boolean }>({ key: '', quotes: {}, loaded: false });

  useEffect(() => {
    if (!key) return;
    let active = true;
    const load = async () => {
      const quotes = await fetchQuotes(key.split(',')).catch(() => ({}));
      // A failed refresh keeps the prices already on screen; each shows its own time.
      if (active) setState((s) => ({ key, quotes: { ...s.quotes, ...quotes }, loaded: true }));
    };
    load();
    const timer = setInterval(() => document.visibilityState === 'visible' && load(), REFRESH_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [key]);

  return { quotes: state.quotes, loading: Boolean(key) && !(state.loaded && state.key === key) };
}

export function useHistory(ticker: string, range: HistoryRange) {
  const [state, setState] = useState<{ points: PricePoint[]; loading: boolean; error: string | null }>({
    points: [],
    loading: true,
    error: null,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    fetchHistory(ticker, range, controller.signal)
      .then((points) => setState({ points, loading: false, error: null }))
      .catch((error: Error) => {
        if (!controller.signal.aborted) setState({ points: [], loading: false, error: error.message });
      });
    return () => controller.abort();
  }, [ticker, range, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}
