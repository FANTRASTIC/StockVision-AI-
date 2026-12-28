'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { Market } from '@/lib/market/status';
import type { HistoryRange, PricePoint, Quote } from '@/lib/market/types';

type Quotes = Record<string, Quote>;
const REFRESH_MS = 60_000;

async function fetchMarket(tickers?: string[]): Promise<{ quotes: Quotes; missing: string[] }> {
  const res = await fetch(tickers ? `/api/quotes?symbols=${tickers.join(',')}` : '/api/quotes');
  const body = await res.json().catch(() => ({}));
  return { quotes: body.quotes ?? {}, missing: body.missing ?? [] };
}

/** Fresh quotes for a trade. For showing prices, use `useQuotes`. */
export const fetchQuotes = async (tickers: string[]) => (await fetchMarket(tickers)).quotes;

export async function fetchHistory(ticker: string, range: HistoryRange, signal?: AbortSignal): Promise<PricePoint[]> {
  const res = await fetch(`/api/stock/${ticker}?range=${range}`, { signal });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? 'Prices are not available right now.');
  return body.points;
}

/** One set of quotes for the whole page: the market bar, the list, the chart and the portfolio read the same one. */
const EMPTY: Market = { quotes: {}, loading: true, failed: false, missing: [], updatedAt: null };
let market = EMPTY;
let timer: ReturnType<typeof setInterval> | undefined;
let triedAt = 0;
const listeners = new Set<() => void>();

export async function refreshQuotes() {
  const round = timer;
  triedAt = Date.now();
  const { quotes, missing } = await fetchMarket().catch(() => ({ quotes: {}, missing: [] }));
  if (round !== timer) return; // Everyone left, or a new round began, while this was on its way.
  const failed = Object.keys(quotes).length === 0;
  // A failed refresh keeps the prices already on screen, and the page says so.
  market = {
    quotes: { ...market.quotes, ...quotes },
    loading: false,
    failed,
    missing,
    updatedAt: failed ? market.updatedAt : Date.now(),
  };
  listeners.forEach((tell) => tell());
}

const refreshIfVisible = () => document.visibilityState === 'visible' && refreshQuotes();
/** Coming back to a tab that slept: don't make people look at old prices for up to a minute. */
const onReturn = () => Date.now() - triedAt >= REFRESH_MS && refreshIfVisible();

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    timer = setInterval(refreshIfVisible, REFRESH_MS);
    document.addEventListener('visibilitychange', onReturn);
    refreshQuotes();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onReturn);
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
  const [state, setState] = useState<{ key: string; points: Record<string, PricePoint[]> }>({ key: '', points: {} });

  useEffect(() => {
    const controller = new AbortController();
    const list = key.split(',').filter(Boolean);
    Promise.allSettled(list.map((t) => fetchHistory(t, range, controller.signal))).then((results) => {
      if (controller.signal.aborted) return;
      setState({
        key: `${key} ${range}`,
        points: Object.fromEntries(results.flatMap((r, i) => (r.status === 'fulfilled' ? [[list[i], r.value]] : []))),
      });
    });
    return () => controller.abort();
  }, [key, range]);

  return { points: state.points, loading: state.key !== `${key} ${range}` };
}
