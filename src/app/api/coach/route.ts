import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { aiConfigured, answerQuestion, reviewTradeWithAi } from '@/ai/coach';
import { quota } from '@/ai/quota';
import { getStock } from '@/lib/stocks';
import { money, shareCount } from '@/lib/utils';

const COOKIE = 'coach_uses';

const bodySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('question'), question: z.string().trim().min(3).max(300) }),
  z.object({
    kind: z.literal('trade'),
    side: z.enum(['buy', 'sell']),
    ticker: z.string().max(6),
    shares: z.number().positive().finite(),
    price: z.number().positive().finite(),
    reason: z.string().trim().min(1).max(300),
    checks: z.array(z.string().max(300)).max(8),
  }),
]);

const visitorOf = (req: NextRequest) =>
  req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown';

const fail = (status: number, code: string, message: string) =>
  NextResponse.json({ code, message }, { status });

export function GET(req: NextRequest) {
  return NextResponse.json({
    configured: aiConfigured(),
    remaining: quota.remaining(visitorOf(req), req.cookies.get(COOKIE)?.value),
    perDay: quota.perVisitor,
  });
}

export async function POST(req: NextRequest) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, 'bad_request', 'Ask a question of 3 to 300 characters.');
  if (!aiConfigured()) return fail(503, 'not_configured', 'The AI coach isn’t switched on for this site yet.');

  const visitor = visitorOf(req);
  const cookie = req.cookies.get(COOKIE)?.value;
  if (quota.remaining(visitor, cookie) <= 0) {
    return fail(429, 'limit', 'The AI coach has reached its limit for today. It starts again tomorrow.');
  }
  // Counted before the call, so requests sent at the same moment can't slip past the limit.
  const updated = quota.use(visitor, cookie);

  const input = parsed.data;
  try {
    let result;
    if (input.kind === 'question') {
      result = await answerQuestion(input.question);
    } else {
      const stock = getStock(input.ticker);
      if (!stock) return fail(400, 'bad_request', 'StockWise does not list that stock.');
      const verb = input.side === 'buy' ? 'Bought' : 'Sold';
      result = await reviewTradeWithAi({
        summary: `${verb} ${shareCount(input.shares)} shares of ${stock.name} (${stock.sector}) at ${money(input.price)} each.`,
        checks: input.checks,
        reason: input.reason,
      });
    }
    const res = NextResponse.json({ ...result, remaining: quota.remaining(visitor, updated) });
    res.cookies.set(COOKIE, updated, { httpOnly: true, sameSite: 'lax', secure: true, maxAge: 86_400, path: '/' });
    return res;
  } catch (error) {
    console.error('AI coach failed:', error);
    return fail(502, 'failed', 'The AI coach couldn’t answer just now. Try again in a minute.');
  }
}
