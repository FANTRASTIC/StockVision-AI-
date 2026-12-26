import type { PricePoint } from './market/types';
import { STARTING_CASH, valueAccount, type Account, type Prices } from './portfolio';
import { BENCHMARK } from './stocks';

export type ValuePoint = { t: number; you: number; fund: number };

const dayOf = (t: number) => Math.floor(t / 864e5);

/**
 * What the portfolio was worth on each day of the price history, worked out again from the
 * trades, next to the same money in the S&P 500 fund. The last point is now.
 */
export function valueLine(account: Account, history: Record<string, PricePoint[]>, now: Prices): ValuePoint[] {
  const days = history[BENCHMARK] ?? [];
  if (days.length < 2) return [];
  const closes = Object.fromEntries(Object.entries(history).map(([t, points]) => [t, new Map(points.map((p) => [dayOf(p.t), p.close]))]));
  const trades = [...account.trades].reverse(); // Oldest first.
  const last: Record<string, number> = {};
  const held: Record<string, number> = {};
  let cash = STARTING_CASH;
  let next = 0;

  const line = days.map((day, i) => {
    // A day includes every trade made before the next one opened.
    const end = days[i + 1]?.t ?? Infinity;
    for (; next < trades.length && trades[next].at < end; next++) {
      const { ticker, side, shares, price } = trades[next];
      const sign = side === 'buy' ? 1 : -1;
      held[ticker] = (held[ticker] ?? 0) + sign * shares;
      cash -= sign * shares * price;
      last[ticker] = price;
    }
    let you = cash;
    for (const ticker of Object.keys(held)) {
      last[ticker] = closes[ticker]?.get(dayOf(day.t)) ?? last[ticker];
      you += held[ticker] * last[ticker];
    }
    return { t: day.t, you, fund: day.close };
  });

  line[line.length - 1].you = valueAccount(account, now).total;
  line[line.length - 1].fund = now[BENCHMARK] ?? line[line.length - 1].fund;
  const scale = line[0].you / line[0].fund;
  return line.map((p) => ({ ...p, fund: p.fund * scale }));
}
