import { expect, it } from 'vitest';
import { valueLine } from '@/lib/value-line';
import { newAccount, placeOrder, type Account, type Order } from '@/lib/portfolio';

const DAY = 864e5;
const days = (closes: number[]) => closes.map((close, i) => ({ t: (100 + i) * DAY, close }));
const trade = (account: Account, o: Partial<Order>, at: number) =>
  placeOrder(account, { side: 'buy', ticker: 'KO', shares: 10, price: 100, reason: 'Sales grew every quarter', ...o }, { id: String(at), at, feedback: [], benchmarkPrice: 500 });

it('is flat in cash, beside the same money in the fund', () => {
  const line = valueLine(newAccount(), { SPY: days([500, 510, 505]) }, { SPY: 550 });
  expect(line.map((p) => p.you)).toEqual([10_000, 10_000, 10_000]);
  expect(line.map((p) => Math.round(p.fund))).toEqual([10_000, 10_200, 11_000]);
});

it('works the past out from the trades and ends on the value now', () => {
  let account = trade(newAccount(), {}, 101 * DAY + 5);
  account = trade(account, { side: 'sell', shares: 5, price: 120 }, 102 * DAY + 5);
  const line = valueLine(account, { SPY: days([500, 500, 500, 500]), KO: days([90, 110, 120, 130]) }, { SPY: 500, KO: 140 });
  // Bought 10 at 100 on day two (closes at 110), sold 5 at 120 on day three, 5 left at 140 now.
  expect(line.map((p) => p.you)).toEqual([10_000, 10_100, 10_200, 10_300]);
});

it('counts older trades from the first day, and uses the price paid without a history', () => {
  const account = trade(newAccount(), {}, 5 * DAY);
  expect(valueLine(account, { SPY: days([500, 500]) }, { SPY: 500, KO: 110 }).map((p) => p.you)).toEqual([10_000, 10_100]);
  expect(valueLine(account, {}, {})).toEqual([]);
});
