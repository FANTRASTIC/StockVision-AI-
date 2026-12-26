import { z } from 'zod';
import type { HistoryRange, PricePoint, Quote } from './types';

/**
 * Prices come from the endpoint behind Yahoo Finance's own charts. It is unofficial:
 * no key, no published limit and no promise that it stays up. Everything that depends
 * on Yahoo is in this file, so a licensed feed can replace it here.
 */
const BASE_URL = process.env.MARKET_DATA_URL ?? 'https://query1.finance.yahoo.com';

const numbers = z.array(z.number().nullable()).optional();

const responseSchema = z.object({
  chart: z.object({
    result: z
      .array(
        z.object({
          meta: z.object({
            regularMarketPrice: z.number().optional(),
            regularMarketTime: z.number().optional(),
            regularMarketDayHigh: z.number().optional(),
            regularMarketDayLow: z.number().optional(),
            regularMarketVolume: z.number().optional(),
            fiftyTwoWeekHigh: z.number().optional(),
            fiftyTwoWeekLow: z.number().optional(),
          }),
          timestamp: z.array(z.number()).optional(),
          indicators: z.object({
            quote: z.array(
              z.object({ open: numbers, high: numbers, low: numbers, close: numbers, volume: numbers }),
            ),
          }),
        }),
      )
      .nullable(),
  }),
});

export type YahooChart = z.infer<typeof responseSchema>;

export class MarketDataError extends Error {}

/** Yahoo range, bar size and how long to reuse the answer, in seconds. */
const HISTORY: Record<HistoryRange, [range: string, interval: string, reuse: number]> = {
  '1D': ['1d', '5m', 60],
  '5D': ['5d', '30m', 300],
  '1M': ['1mo', '1d', 900],
  '6M': ['6mo', '1d', 3600],
  YTD: ['ytd', '1d', 3600],
  '1Y': ['1y', '1d', 3600],
  '2Y': ['2y', '1d', 3600],
  '5Y': ['5y', '1wk', 3600],
  Max: ['max', '1mo', 3600],
};

async function fetchChart(ticker: string, period: string, interval: string, reuse: number) {
  const url = `${BASE_URL}/v8/finance/chart/${encodeURIComponent(ticker)}?${period}&interval=${interval}&includePrePost=false`;
  let body: unknown;
  try {
    // The Next.js data cache is shared by every visitor. When a refresh fails, it
    // keeps serving the last good answer, and `asOf` shows how old that is.
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      next: { revalidate: reuse },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new MarketDataError(`Price service answered ${res.status}`);
    body = await res.json();
  } catch (error) {
    if (error instanceof MarketDataError) throw error;
    throw new MarketDataError('Price service could not be reached');
  }
  const parsed = responseSchema.safeParse(body);
  if (!parsed.success) throw new MarketDataError('Price service sent an unexpected answer');
  return parsed.data;
}

type Bar = { t: number; open: number | null; high: number | null; low: number | null; close: number; volume: number | null };

function bars(chart: YahooChart): Bar[] {
  const result = chart.chart.result?.[0];
  const q = result?.indicators.quote[0];
  if (!result?.timestamp || !q?.close) return [];
  return result.timestamp.flatMap((ts, i) => {
    const close = q.close?.[i];
    // Yahoo leaves gaps (null) for minutes and days without trades.
    if (close == null) return [];
    return [{
      t: ts * 1000,
      close,
      open: q.open?.[i] ?? null,
      high: q.high?.[i] ?? null,
      low: q.low?.[i] ?? null,
      volume: q.volume?.[i] ?? null,
    }];
  });
}

export function toHistory(chart: YahooChart): PricePoint[] {
  return bars(chart).map(({ t, close }) => ({ t, close }));
}

export function toQuote(ticker: string, chart: YahooChart): Quote {
  const daily = bars(chart);
  const last = daily.at(-1);
  const before = daily.at(-2);
  if (!last || !before) throw new MarketDataError(`No recent prices for ${ticker}`);
  const meta = chart.chart.result![0].meta;
  const price = meta.regularMarketPrice ?? last.close;
  const change = price - before.close;
  return {
    ticker,
    price,
    previousClose: before.close,
    change,
    changePercent: change / before.close,
    asOf: meta.regularMarketTime ? meta.regularMarketTime * 1000 : last.t,
    open: last.open,
    dayHigh: meta.regularMarketDayHigh ?? last.high,
    dayLow: meta.regularMarketDayLow ?? last.low,
    yearHigh: meta.fiftyTwoWeekHigh ?? null,
    yearLow: meta.fiftyTwoWeekLow ?? null,
    volume: meta.regularMarketVolume ?? last.volume,
    // The last bar can lag behind the live price, so the line ends on the price itself.
    month: [...daily.slice(0, -1).map((b) => b.close), price],
  };
}

/** One request gives the price, the day's change and the line of the past month. */
export async function getQuote(ticker: string): Promise<Quote> {
  return toQuote(ticker, await fetchChart(ticker, 'range=1mo', '1d', 60));
}

export async function getHistory(ticker: string, range: HistoryRange): Promise<PricePoint[]> {
  const [period, interval, reuse] = HISTORY[range];
  const points = toHistory(await fetchChart(ticker, `range=${period}`, interval, reuse));
  if (points.length < 2) throw new MarketDataError(`No price history for ${ticker}`);
  return points;
}

/** Weekly prices between two past dates (YYYY-MM-DD). The past doesn't change, so answers are kept for a week. */
export async function getWeeks(ticker: string, from: string, to: string): Promise<PricePoint[]> {
  const seconds = (date: string) => Date.parse(`${date}T00:00:00Z`) / 1000;
  return toHistory(await fetchChart(ticker, `period1=${seconds(from)}&period2=${seconds(to)}`, '1wk', 604_800));
}
