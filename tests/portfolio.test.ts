import { describe, expect, it } from 'vitest';
import { alertHit, benchmarkGain, orderProblem, parseAccount, STARTING_CASH, valueAccount } from '@/lib/portfolio';
import { order, place, start } from './helpers';

describe('placing orders', () => {
  it('moves cash into shares when buying', () => {
    const a = place(start());
    expect(a.cash).toBe(STARTING_CASH - 1000);
    expect(a.holdings.AAPL).toEqual({ shares: 10, avgCost: 100 });
  });

  it('averages the cost of two buys', () => {
    const a = place(place(start()), { shares: 10, price: 200 });
    expect(a.holdings.AAPL).toEqual({ shares: 20, avgCost: 150 });
  });

  it('keeps the average cost and records the profit when selling part', () => {
    const a = place(place(start()), { side: 'sell', shares: 4, price: 150 });
    expect(a.holdings.AAPL).toEqual({ shares: 6, avgCost: 100 });
    expect(a.trades[0].realized).toBe(200);
    expect(a.cash).toBe(STARTING_CASH - 1000 + 600);
  });

  it('removes the holding when everything is sold', () => {
    const a = place(place(start(), { shares: 1 / 3 }), { side: 'sell', shares: 1 / 3 });
    expect(a.holdings).toEqual({});
  });

  it('can spend every cent of cash', () => {
    const a = place(start(), { shares: STARTING_CASH / 333.33, price: 333.33 });
    expect(a.cash).toBeCloseTo(0);
  });

  it('never changes the account it was given', () => {
    const before = start();
    place(before);
    expect(before.cash).toBe(STARTING_CASH);
    expect(before.trades).toEqual([]);
  });
});

describe('refusing orders', () => {
  it.each([
    ['too expensive', { shares: 101 }, /enough practice cash/],
    ['selling what you do not own', { side: 'sell' as const }, /more than you own/],
    ['zero', { shares: 0 }, /above zero/],
    ['not a number', { shares: NaN }, /above zero/],
    ['no price', { price: 0 }, /no price/],
    ['no real reason', { reason: '   ok    ' }, /reason/],
    ['unknown stock', { ticker: 'NOPE' }, /does not list/],
  ])('%s', (_, change, message) => {
    expect(orderProblem(start(), order(change))).toMatch(message);
    expect(() => place(start(), change)).toThrow(message);
  });
});

describe('valuing', () => {
  it('uses live prices', () => {
    const v = valueAccount(place(start()), { AAPL: 120 });
    expect(v).toMatchObject({ total: 10_200, gain: 200, gainPercent: 0.02, unpriced: [] });
  });

  it('says which holdings have no price instead of counting them as zero', () => {
    expect(valueAccount(place(start()), {})).toMatchObject({ total: STARTING_CASH, unpriced: ['AAPL'] });
  });

  it('compares with the S&P 500 fund from the first trade on', () => {
    const a = place(place(start(), {}, 500), {}, 900);
    expect(benchmarkGain(a, 550)).toBeCloseTo(0.1);
    expect(benchmarkGain(start(), 550)).toBeNull();
  });
});

describe('saved accounts', () => {
  it('survive a round trip', () => {
    const a = place(start());
    expect(parseAccount(JSON.stringify(a))).toEqual(a);
  });

  it.each(['', '{', '{"version":1}', JSON.stringify({ ...start(), cash: -5 }), JSON.stringify({ ...start(), holdings: { NOPE: { shares: 1, avgCost: 1 } } })])(
    'are ignored when damaged: %s',
    (raw) => expect(parseAccount(raw)).toBeNull(),
  );
});

it('alerts fire at the target, not only past it', () => {
  const base = { id: '1', ticker: 'AAPL', price: 100, triggered: null };
  expect(alertHit({ ...base, direction: 'above' }, 100)).toBe(true);
  expect(alertHit({ ...base, direction: 'above' }, 99.99)).toBe(false);
  expect(alertHit({ ...base, direction: 'below' }, 100)).toBe(true);
  expect(alertHit({ ...base, direction: 'below' }, 100.01)).toBe(false);
});
