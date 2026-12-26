import type { NextRequest } from 'next/server';
import { getWeeks } from '@/lib/market/yahoo';
import { MARKETS, toWeeks } from '@/lib/replay';
import { BENCHMARK } from '@/lib/stocks';

const ENOUGH_WEEKS = 40;

export async function GET(req: NextRequest) {
  const market = MARKETS.find((m) => m.id === req.nextUrl.searchParams.get('id'));
  if (!market) return Response.json({ error: 'There is no such market to replay.' }, { status: 404 });
  try {
    const [fund, company] = await Promise.all([
      getWeeks(BENCHMARK, market.from, market.to),
      getWeeks(market.company, market.from, market.to),
    ]);
    const shared = company.filter((c) => fund.some((f) => f.t === c.t)).length;
    if (shared < ENOUGH_WEEKS) throw new Error(`Only ${shared} weeks for ${market.id}`);
    return Response.json(toWeeks(fund, company));
  } catch (error) {
    console.error('Replay prices:', error);
    return Response.json({ error: 'The old prices aren’t available right now.' }, { status: 502 });
  }
}
