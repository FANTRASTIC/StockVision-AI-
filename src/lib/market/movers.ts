import { BENCHMARK } from '@/lib/stocks';
import type { Quote } from './types';

/** The stocks whose price changed most on the latest trading day, up or down. The fund stands for the market, so it isn't one. */
export const moversOf = (quotes: Record<string, Quote>, count: number): Quote[] =>
  Object.values(quotes)
    .filter((q) => q.ticker !== BENCHMARK)
    .sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent))
    .slice(0, count);
