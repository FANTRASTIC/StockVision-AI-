import { z } from 'zod';
import { getStock } from './stocks';

/** Practice portfolio rules. Pure functions, so they can be tested without a browser. */

export const STARTING_CASH = 10_000;
export const MIN_REASON_LENGTH = 10;
const DUST = 1e-6;

const holdingSchema = z.object({ shares: z.number().positive(), avgCost: z.number().positive() });

const feedbackSchema = z.object({
  tone: z.enum(['good', 'watch', 'info']),
  title: z.string(),
  detail: z.string(),
});

const tradeSchema = z.object({
  id: z.string(),
  at: z.number(),
  side: z.enum(['buy', 'sell']),
  ticker: z.string(),
  shares: z.number().positive(),
  price: z.number().positive(),
  reason: z.string(),
  /** Profit or loss against average cost. Sells only. */
  realized: z.number().nullable(),
  /** S&P 500 fund price at the same moment, for a fair comparison. Older saved trades have none. */
  benchmarkPrice: z.number().positive().nullish(),
  feedback: z.array(feedbackSchema),
});

const alertSchema = z.object({
  id: z.string(),
  ticker: z.string(),
  direction: z.enum(['above', 'below']),
  price: z.number().positive(),
  triggered: z.object({ at: z.number(), price: z.number() }).nullable(),
});

export const accountSchema = z.object({
  version: z.literal(1),
  cash: z.number().min(0),
  holdings: z.record(holdingSchema),
  trades: z.array(tradeSchema),
  /** S&P 500 fund price at the first trade: the starting line for the comparison. */
  benchmarkStart: z.number().positive().nullable(),
  watchlist: z.array(z.string()),
  alerts: z.array(alertSchema),
  lessonsDone: z.array(z.string()),
});

export type Account = z.infer<typeof accountSchema>;
export type Trade = z.infer<typeof tradeSchema>;
export type Feedback = z.infer<typeof feedbackSchema>;
export type PriceAlert = z.infer<typeof alertSchema>;
export type Order = { side: 'buy' | 'sell'; ticker: string; shares: number; price: number; reason: string };
export type Prices = Record<string, number | undefined>;

export const newAccount = (): Account => ({
  version: 1,
  cash: STARTING_CASH,
  holdings: {},
  trades: [],
  benchmarkStart: null,
  watchlist: ['SPY', 'AAPL', 'KO'],
  alerts: [],
  lessonsDone: [],
});

/** Reads saved data, and returns null if it is damaged or refers to unknown stocks. */
export function parseAccount(raw: string): Account | null {
  try {
    const parsed = accountSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    return Object.keys(parsed.data.holdings).every(getStock) ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Why an order can't go through, or null if it can. */
export function orderProblem(account: Account, order: Order): string | null {
  const { side, ticker, shares, price, reason } = order;
  if (!getStock(ticker)) return 'StockWise does not list that stock.';
  if (!Number.isFinite(shares) || shares <= 0) return 'Enter an amount above zero.';
  if (!Number.isFinite(price) || price <= 0) return 'There is no price for this stock right now.';
  if (side === 'buy' && shares * price > account.cash + 0.005) return 'You don’t have enough practice cash for that.';
  if (side === 'sell' && shares > (account.holdings[ticker]?.shares ?? 0) + DUST) return 'You can’t sell more than you own.';
  if (reason.trim().length < MIN_REASON_LENGTH) return 'Write a short reason first. It is how you learn from the result.';
  return null;
}

export function placeOrder(
  account: Account,
  order: Order,
  extra: { id: string; at: number; feedback: Feedback[]; benchmarkPrice: number | null },
): Account {
  const problem = orderProblem(account, order);
  if (problem) throw new Error(problem);

  const { side, ticker, shares, price } = order;
  const held = account.holdings[ticker];
  const holdings = { ...account.holdings };
  let cash = account.cash;
  let realized: number | null = null;

  if (side === 'buy') {
    const total = (held?.shares ?? 0) + shares;
    holdings[ticker] = {
      shares: total,
      avgCost: ((held?.shares ?? 0) * (held?.avgCost ?? 0) + shares * price) / total,
    };
    cash = Math.max(0, cash - shares * price);
  } else {
    const left = held.shares - shares;
    if (left <= DUST) delete holdings[ticker];
    else holdings[ticker] = { ...held, shares: left };
    cash += shares * price;
    realized = shares * (price - held.avgCost);
  }

  return {
    ...account,
    cash,
    holdings,
    benchmarkStart: account.benchmarkStart ?? extra.benchmarkPrice,
    trades: [
      { id: extra.id, at: extra.at, side, ticker, shares, price, reason: order.reason.trim(), realized, benchmarkPrice: extra.benchmarkPrice, feedback: extra.feedback },
      ...account.trades,
    ],
  };
}

export type Valuation = {
  total: number;
  /** What the holdings are worth now. */
  invested: number;
  /** What was paid for them. */
  paid: number;
  gain: number;
  gainPercent: number;
  /** Holdings with no live price. They are counted at what they cost. */
  unpriced: string[];
};

export function valueAccount(account: Account, prices: Prices): Valuation {
  const unpriced: string[] = [];
  let invested = 0;
  let paid = 0;
  for (const [ticker, h] of Object.entries(account.holdings)) {
    const price = prices[ticker];
    if (price === undefined) unpriced.push(ticker);
    invested += h.shares * (price ?? h.avgCost);
    paid += h.shares * h.avgCost;
  }
  const total = account.cash + invested;
  const gain = total - STARTING_CASH;
  return { total, invested, paid, gain, gainPercent: gain / STARTING_CASH, unpriced };
}

export const alertHit = (alert: PriceAlert, price: number) =>
  alert.direction === 'above' ? price >= alert.price : price <= alert.price;
