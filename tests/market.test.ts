import { describe, expect, it } from 'vitest';
import { toHistory, toQuote, type YahooChart } from '@/lib/market/yahoo';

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
    expect(q).toMatchObject({ price: 105, previousClose: 100, change: 5, changePercent: 0.05, asOf: 2_000_000 });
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
