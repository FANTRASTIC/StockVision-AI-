'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { HistoryRange, PricePoint, Quote } from '@/lib/market/types';

type Quotes = Record<string, Quote>;
const REFRESH_MS = 60_000;

/** Fresh quotes for a trade. For showing prices, use `useQuotes`. */
export async function fetchQuotes(tickers?: string[]): Promise<Quotes> {
  const res = await fetch(tickers ? `/api/quotes?symbols=${tickers.join(',')}` : '/api/quotes');
  const body = await res.json().catch(() => ({}));
  return body.quotes ?? {};
}

export async function fetchHistory(ticker: string, range: HistoryRange, signal?: AbortSignal): Promise<PricePoint[]> {
  const res = await fetch(`/api/stock/${ticker}?range=${range}`, { signal });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? 'Prices are not available right now.');
  return body.points;
}

/** One set of quotes for the whole page: the market bar, the list, the chart and the portfolio read the same one. */
type Market = { quotes: Quotes; loading: boolean };
const EMPTY: Market = { quotes: {}, loading: true };
let market = EMPTY;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

async function refresh() {
  const round = timer;
  const fresh = await fetchQuotes().catch(() => ({}));
  if (round !== timer) return; // Everyone left, or a new round began, while this was on its way.
  // A failed refresh keeps the prices already on screen; each shows its own time.
  market = { quotes: { ...market.quotes, ...fresh }, loading: false };
  listeners.forEach((tell) => tell());
}

const refreshIfVisible = () => document.visibilityState === 'visible' && refresh();

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    timer = setInterval(refreshIfVisible, REFRESH_MS);
    refresh();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
      market = EMPTY;
    }
  };
}

/** Quotes for every listed stock, refreshed each minute while the tab is visible. */
export const useQuotes = () => useSyncExternalStore(subscribe, () => market, () => EMPTY);

export function useHistory(ticker: string, range: HistoryRange) {
  const [state, setState] = useState<{ ticker: string; points: PricePoint[]; loading: boolean; error: string | null }>({
    ticker,
    points: [],
    loading: true,
    error: null,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    // Another range may fade over the old line. Another company must not show under the wrong name.
    setState((s) => ({ ticker, points: s.ticker === ticker ? s.points : [], loading: true, error: null }));
    fetchHistory(ticker, range, controller.signal)
      .then((points) => setState({ ticker, points, loading: false, error: null }))
      .catch((error: Error) => {
        if (!controller.signal.aborted) setState({ ticker, points: [], loading: false, error: error.message });
      });
    return () => controller.abort();
  }, [ticker, range, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}

/** Several histories at once, by ticker. A stock whose prices don't arrive is left out. */
export function useHistories(tickers: string[], range: HistoryRange) {
  const key = tickers.join(',');
  const [state, setState] = useState<{ key: string; closes: Record<string, number[]> }>({ key: '', closes: {} });

  useEffect(() => {
    const controller = new AbortController();
    const list = key.split(',').filter(Boolean);
    Promise.allSettled(list.map((t) => fetchHistory(t, range, controller.signal))).then((results) => {
      if (controller.signal.aborted) return;
      setState({
        key: `${key} ${range}`,
        closes: Object.fromEntries(results.flatMap((r, i) => (r.status === 'fulfilled' ? [[list[i], r.value.map((p) => p.close)]] : []))),
      });
    });
    return () => controller.abort();
  }, [key, range]);

  return { closes: state.closes, loading: state.key !== `${key} ${range}` };
}
