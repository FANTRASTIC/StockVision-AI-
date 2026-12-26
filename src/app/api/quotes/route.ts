import type { NextRequest } from 'next/server';
import { getQuote } from '@/lib/market/yahoo';
import type { Quote } from '@/lib/market/types';
import { getStock, STOCKS } from '@/lib/stocks';

/**
 * Quotes for the stocks in `symbols`, or for every listed stock without it. All pages share
 * the full answer: it is kept at the edge for a minute, so the price service gets at most one
 * round of requests a minute however many people are looking.
 */
export async function GET(req: NextRequest) {
  const symbols = req.nextUrl.searchParams.get('symbols');
  // Only listed stocks are looked up, so nobody can use this route as an open proxy.
  const tickers = symbols === null
    ? STOCKS.map((s) => s.ticker)
    : [...new Set(symbols.toUpperCase().split(','))].filter((t) => getStock(t));
  if (tickers.length === 0) {
    return Response.json({ error: 'Ask for at least one stock that StockWise lists.' }, { status: 400 });
  }

  const results = await Promise.allSettled(tickers.map(getQuote));
  const quotes: Record<string, Quote> = {};
  const missing: string[] = [];
  results.forEach((result, i) => {
    if (result.status === 'fulfilled') quotes[tickers[i]] = result.value;
    else missing.push(tickers[i]);
  });
  return Response.json({ quotes, missing }, {
    status: missing.length === tickers.length ? 502 : 200,
    // An answer with gaps isn't kept, so the next visitor gets another try.
    headers: { 'Cache-Control': missing.length ? 'no-store' : 'public, max-age=0, s-maxage=60, stale-while-revalidate=60' },
  });
}
