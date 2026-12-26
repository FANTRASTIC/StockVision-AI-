import type { NextRequest } from 'next/server';
import { getHistory } from '@/lib/market/yahoo';
import { RANGES, type HistoryRange } from '@/lib/market/types';
import { getStock } from '@/lib/stocks';

const allowed: readonly string[] = [...RANGES, '2Y'];

export async function GET(req: NextRequest, { params }: { params: Promise<{ ticker: string }> }) {
  const stock = getStock((await params).ticker);
  if (!stock) return Response.json({ error: 'StockWise does not list that stock.' }, { status: 404 });

  const range = req.nextUrl.searchParams.get('range') ?? '1M';
  if (!allowed.includes(range)) return Response.json({ error: 'Unknown time range.' }, { status: 400 });

  try {
    return Response.json({ points: await getHistory(stock.ticker, range as HistoryRange) });
  } catch (error) {
    console.error(`History for ${stock.ticker} ${range}:`, error);
    return Response.json({ error: 'Prices are not available right now.' }, { status: 502 });
  }
}
