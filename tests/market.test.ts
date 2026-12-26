import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/quotes/route';
import { compare } from '@/lib/compare';
import { moversOf } from '@/lib/market/movers';
import type { Quote } from '@/lib/market/types';
import { toHistory, toQuote, type YahooChart } from '@/lib/market/yahoo';
import { STOCKS } from '@/lib/stocks';

const chart = (close: (number | null)[], meta = {}): YahooChart => ({
  chart: {
    result: [{
      meta,
      timestamp: close.map((_, i) => 1000 + i),
      indicators: { quote: [{ close, open: close, high: close, low: close, volume: close }] },
    }],
  },
});

describe('reading the price feed', () => {
  it('compares the live price with the previous close', () => {
    const q = toQuote('AAPL', chart([90, 100, 104], { regularMarketPrice: 105, regularMarketTime: 2000 }));
    expect(q).toMatchObject({ price: 105, previousClose: 100, change: 5, changePercent: 0.05, asOf: 2_000_000, month: [90, 100, 105] });
  });

  it('skips gaps instead of reading them as zero', () => {
    expect(toHistory(chart([10, null, 12])).map((p) => p.close)).toEqual([10, 12]);
    expect(toQuote('AAPL', chart([10, null, 12])).previousClose).toBe(10);
  });

  it('fails instead of showing $0.00 when there are no prices', () => {
    expect(() => toQuote('AAPL', chart([null, null]))).toThrow(/No recent prices/);
    expect(() => toQuote('AAPL', { chart: { result: null } })).toThrow(/No recent prices/);
  });
});

describe('quotes for everyone', () => {
  afterEach(() => vi.unstubAllGlobals());
  const ask = (query = '') => GET(new NextRequest(`http://test/api/quotes${query}`));

  it('answers for every stock with one request each, and lets the edge keep a full answer', async () => {
    const fetch = vi.fn(async () => Response.json(chart([90, 100, 104])));
    vi.stubGlobal('fetch', fetch);
    const res = await ask();
    expect(Object.keys((await res.json()).quotes)).toHaveLength(STOCKS.length);
    expect(fetch).toHaveBeenCalledTimes(STOCKS.length);
    expect(res.headers.get('Cache-Control')).toMatch(/s-maxage=60/);
  });

  it('does not keep an answer with gaps, or look up a stock it does not list', async () => {
    vi.stubGlobal('fetch', async (url: string) => (url.includes('KO') ? new Response('Too many', { status: 429 }) : Response.json(chart([90, 100]))));
    const res = await ask('?symbols=KO,AAPL,EVIL');
    expect(await res.json()).toMatchObject({ quotes: { AAPL: { price: 100 } }, missing: ['KO'] });
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect((await ask('?symbols=EVIL')).status).toBe(400);
  });
});

it('movers are the biggest changes either way, without the fund', () => {
  const q = (ticker: string, changePercent: number) => ({ ticker, changePercent }) as Quote;
  const quotes = { SPY: q('SPY', 0.2), KO: q('KO', 0.01), BA: q('BA', -0.05), AAPL: q('AAPL', 0.03) };
  expect(moversOf(quotes, 2).map((m) => m.ticker)).toEqual(['BA', 'AAPL']);
});

it('splitting money softens a fall that hits one company', () => {
  const result = compare({ A: [1, 100, 50, 60].map((close) => ({ close })), B: [10, 10, 10].map((close) => ({ close })) })!;
  expect(result.single.A.line).toEqual([100, 50, 60]);
  expect(result.single.A.fall).toBeCloseTo(0.5);
  expect(result.mix.fall).toBeCloseTo(0.25);
  expect(result.mix.change).toBeCloseTo(-0.2);
  expect(compare({})).toBeNull();
});
