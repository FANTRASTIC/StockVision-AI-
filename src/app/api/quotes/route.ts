import type { NextRequest } from 'next/server';
import { getQuote } from '@/lib/market/yahoo';
import type { Quote } from '@/lib/market/types';
import { getStock } from '@/lib/stocks';

export async function GET(req: NextRequest) {
  const asked = (req.nextUrl.searchParams.get('symbols') ?? '').toUpperCase().split(',');
  // Only listed stocks are looked up, so nobody can use this route as an open proxy.
  const tickers = [...new Set(asked)].filter((t) => getStock(t));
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
  return Response.json({ quotes, missing }, { status: missing.length === tickers.length ? 502 : 200 });
}
