import { expect, it } from 'vitest';
import { gainLine, rangeSince } from '@/lib/gain-line';
import { newAccount, placeOrder, type Account, type Order } from '@/lib/portfolio';

const DAY = 864e5;
const days = (closes: number[]) => closes.map((close, i) => ({ t: (100 + i) * DAY, close }));
const trade = (account: Account, o: Partial<Order>, at: number, benchmarkPrice: number | null = 500) =>
  placeOrder(account, { side: 'buy', ticker: 'KO', shares: 10, price: 100, reason: 'Sales grew every quarter', ...o }, { id: String(at), at, feedback: [], benchmarkPrice });
const dollars = (n: number) => Math.round(n * 100) / 100;

it('starts both lines at zero on the day of the first trade, not before', () => {
  const account = trade(newAccount(), {}, 102 * DAY + 5);
  const line = gainLine(account, { SPY: days([400, 450, 510, 520]), KO: days([70, 80, 105, 110]) }, { SPY: 550, KO: 110 }, 103 * DAY + 9);
  expect(line.map((p) => [p.t, dollars(p.you), dollars(p.fund)])).toEqual([
    [102 * DAY + 5, 0, 0],
    [102 * DAY + 6.5 * 3600e3, 50, 20], // $1,000 in the fund at 500, then 510.
    [103 * DAY + 9, 100, 100],
  ]);
});

it('puts the same dollars in the fund on the same days', () => {
  let account = trade(newAccount(), {}, 100 * DAY + 5);
  account = trade(account, { side: 'sell', shares: 5, price: 120 }, 101 * DAY + 5, 600);
  const line = gainLine(account, { SPY: days([500, 600, 600]), KO: days([100, 120, 120]) }, { SPY: 660, KO: 130 }, 102 * DAY + 5);
  // $1,000 bought 2 fund units. Taking $600 out at 600 left 1, which is now worth 660: 600 + 660 - 1,000.
  expect(line.map((p) => [dollars(p.you), dollars(p.fund)])).toEqual([[0, 0], [0, 0], [200, 200], [250, 260]]);
});

it('is flat after a purchase on a weekend, because no prices have come since', () => {
  const account = trade(newAccount(), {}, 103 * DAY);
  const line = gainLine(account, { SPY: days([480, 500]), KO: days([90, 100]) }, { SPY: 500, KO: 100 }, 103 * DAY + 60_000);
  expect(line.map((p) => [p.you, p.fund])).toEqual([[0, 0], [0, 0]]);
});

it('copes with older trades that saved no fund price, and with no prices at all', () => {
  const account = { ...trade(newAccount(), {}, 100 * DAY + 5, null), benchmarkStart: null };
  const line = gainLine(account, { SPY: days([500, 500]) }, { SPY: 550, KO: 110 }, 101 * DAY + 5);
  expect(line.map((p) => [dollars(p.you), dollars(p.fund)])).toEqual([[0, 0], [0, 0], [100, 100]]);
  expect(gainLine(account, {}, {}, 101 * DAY)).toEqual([]);
  expect(gainLine(newAccount(), { SPY: days([500, 500]) }, { SPY: 500 }, 101 * DAY)).toEqual([]);
});

it('asks for enough history to reach the first trade', () => {
  expect([1, 60, 300, 500, 900].map((ago) => rangeSince(0, ago * DAY))).toEqual(['1M', '6M', '1Y', '2Y', '5Y']);
});
