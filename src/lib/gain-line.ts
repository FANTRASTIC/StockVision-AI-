import type { HistoryRange, PricePoint } from './market/types';
import { STARTING_CASH, valueAccount, type Account, type Prices } from './portfolio';
import { BENCHMARK } from './stocks';

/** Dollars gained or lost since the first trade: by the person, and by the same money in the fund. */
export type GainPoint = { t: number; you: number; fund: number };

const DAY = 864e5;
/** Each day is stamped when it opens, and its price is from when it closes. */
const TRADING_DAY = 6.5 * 3600e3;
const dayOf = (t: number) => Math.floor(t / DAY);

/** The shortest history that reaches back to a moment. */
export function rangeSince(t: number, now: number): HistoryRange {
  const days = (now - t) / DAY;
  return days < 27 ? '1M' : days < 175 ? '6M' : days < 360 ? '1Y' : days < 725 ? '2Y' : '5Y';
}

/**
 * Both lines start at zero at the first trade. Whenever the person bought or sold, the same
 * dollars go into or out of the fund at its price then, so the two are like for like. Counting
 * gains and not balances also means that putting in more money never looks like a profit.
 */
export function gainLine(account: Account, history: Record<string, PricePoint[]>, prices: Prices, now: number): GainPoint[] {
  const trades = [...account.trades].reverse(); // Oldest first.
  const fundNow = prices[BENCHMARK];
  const days = history[BENCHMARK] ?? [];
  if (trades.length === 0 || fundNow === undefined || days.length === 0) return [];
  const closes = Object.fromEntries(Object.entries(history).map(([t, points]) => [t, new Map(points.map((p) => [dayOf(p.t), p.close]))]));

  const last: Record<string, number> = {};
  const held: Record<string, number> = {};
  let cash = STARTING_CASH;
  let units = 0;
  let next = 0;

  /** Makes every trade up to a moment. `close` stands in for a fund price that wasn't saved. */
  const tradeUntil = (end: number, close: number) => {
    for (; next < trades.length && trades[next].at < end; next++) {
      const { ticker, side, shares, price, benchmarkPrice } = trades[next];
      const sign = side === 'buy' ? 1 : -1;
      held[ticker] = (held[ticker] ?? 0) + sign * shares;
      last[ticker] = price;
      cash -= sign * shares * price;
      units += (sign * shares * price) / (benchmarkPrice ?? (next === 0 ? account.benchmarkStart : null) ?? close);
    }
  };

  const line: GainPoint[] = [{ t: trades[0].at, you: 0, fund: 0 }];
  // The last bar is the running day, which "now" stands for.
  days.slice(0, -1).forEach((day, i) => {
    tradeUntil(days[i + 1].t, day.close);
    if (next === 0) return;
    let you = cash;
    for (const ticker of Object.keys(held)) {
      last[ticker] = closes[ticker]?.get(dayOf(day.t)) ?? last[ticker];
      you += held[ticker] * last[ticker];
    }
    line.push({ t: Math.max(day.t + TRADING_DAY, trades[0].at), you: you - STARTING_CASH, fund: cash + units * day.close - STARTING_CASH });
  });
  tradeUntil(Infinity, days[days.length - 1].close);
  line.push({ t: now, you: valueAccount(account, prices).gain, fund: cash + units * fundNow - STARTING_CASH });
  return line;
}
