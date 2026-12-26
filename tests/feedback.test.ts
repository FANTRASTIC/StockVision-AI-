import { describe, expect, it } from 'vitest';
import { checkReason, reviewTrade } from '@/lib/feedback';
import { order, place, start } from './helpers';

const flat = new Array(300).fill(100);
const titles = (items: { title: string }[]) => items.map((f) => f.title).join('\n');

describe('feedback on a buy', () => {
  it('warns when one stock is a big part of the portfolio', () => {
    const f = reviewTrade(start(), order({ shares: 40 }), {}, flat);
    expect(f[0]).toMatchObject({ tone: 'watch', title: '40% of your money is in Apple' });
    expect(f[0].detail).toContain('$800.00');
  });

  it('counts shares already owned', () => {
    const f = reviewTrade(place(start(), { shares: 20 }), order({ shares: 10 }), { AAPL: 100 }, flat);
    expect(f[0].title).toBe('30% of your money is in Apple');
  });

  it('does not warn about size for an index fund', () => {
    const f = reviewTrade(start(), order({ ticker: 'SPY', shares: 90 }), {}, flat);
    expect(f.some((x) => x.tone === 'watch')).toBe(false);
  });

  it('warns when one business dominates', () => {
    const a = place(start(), { ticker: 'MSFT', shares: 40 });
    expect(titles(reviewTrade(a, order({ shares: 20 }), { MSFT: 100 }, flat))).toContain('60% of your money is in technology stocks');
  });

  it('points out chasing', () => {
    expect(titles(reviewTrade(start(), order({ price: 130 }), {}, flat))).toContain('already rose 30% in a month');
  });

  it('notices excitement in the reason', () => {
    expect(titles(reviewTrade(start(), order({ reason: 'This is going to the moon' }), {}, flat))).toContain('leans on excitement');
    expect(titles(reviewTrade(start(), order({ reason: 'Multiple new stores opened' }), {}, flat))).toContain('wrote down why');
  });

  it('leaves out price history it does not have', () => {
    expect(titles(reviewTrade(start(), order(), {}, []))).not.toContain('swing');
  });
});

describe('feedback on a sell', () => {
  const owned = place(start());

  it('states the result and repeats the reason for buying', () => {
    const f = reviewTrade(owned, order({ side: 'sell', price: 80 }), {}, flat);
    expect(f[0].title).toBe('You lost $200.00 (20.0%)');
    expect(f[1].detail).toContain('Sales grew every quarter this year');
  });

  it('calls an unchanged price neither a gain nor a loss', () => {
    expect(reviewTrade(owned, order({ side: 'sell' }), {}, flat)[0].title).toBe('You sold at the price you paid');
  });
});

it('checks a written reason for a fact, a date and hype', () => {
  expect(checkReason('')).toEqual({ fact: false, calm: false, when: false });
  expect(checkReason('It is going to the moon')).toEqual({ fact: false, calm: false, when: false });
  expect(checkReason('The price may go up')).toEqual({ fact: false, calm: true, when: false });
  expect(checkReason('Subscribers grow again. I’ll look in three months.')).toEqual({ fact: true, calm: true, when: true });
});
