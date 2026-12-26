import { describe, expect, it } from 'vitest';
import { ema, macd, maxDrawdown, rsi, sma, typicalDailyMove, worstStretch } from '@/lib/indicators';

// A widely published 14-day RSI example; its first value is about 70.5.
const CLOSES = [44.34, 44.09, 44.15, 43.61, 44.33, 44.83, 45.1, 45.42, 45.84, 46.08, 45.89, 46.03, 45.61, 46.28, 46.28, 46.0, 46.03, 46.41, 46.22, 45.64];

describe('RSI', () => {
  it('matches the textbook example from the first value on', () => {
    const r = rsi(CLOSES);
    expect(r.slice(0, 14).every((v) => v === null)).toBe(true);
    expect(r[14]).toBeCloseTo(70.46, 1);
    expect(r[15]).toBeCloseTo(66.25, 1);
  });

  it('is 100 when prices only rise, 0 when they only fall and 50 when nothing moves', () => {
    const up = Array.from({ length: 20 }, (_, i) => 100 + i);
    expect(rsi(up).at(-1)).toBe(100);
    expect(rsi([...up].reverse()).at(-1)).toBe(0);
    expect(rsi(new Array(20).fill(5)).at(-1)).toBe(50);
  });

  it('has no values when there is too little history', () => {
    expect(rsi([1, 2, 3])).toEqual([null, null, null]);
  });
});

it('SMA averages the window', () => {
  expect(sma([1, 2, 3, 4], 2)).toEqual([null, 1.5, 2.5, 3.5]);
});

it('EMA starts from the plain average', () => {
  expect(ema([1, 2, 3, 5], 3)).toEqual([null, null, 2, 3.5]);
});

it('MACD is zero for a flat price and lines up with the input', () => {
  const m = macd(new Array(60).fill(10));
  expect(m.line).toHaveLength(60);
  expect(m.line[24]).toBeNull();
  expect(m.line[25]).toBeCloseTo(0);
  expect(m.signal[32]).toBeNull();
  expect(m.signal[33]).toBeCloseTo(0);
});

it('measures falls', () => {
  expect(maxDrawdown([100, 120, 60, 90])).toBeCloseTo(-0.5);
  expect(maxDrawdown([1, 2, 3])).toBe(0);
  expect(worstStretch([100, 90, 99], 1)).toBeCloseTo(-0.1);
  expect(worstStretch([100, 90, 99], 2)).toBeCloseTo(-0.01);
});

it('needs a month of prices before it calls a move typical', () => {
  expect(typicalDailyMove([1, 2, 3])).toBeNull();
  expect(typicalDailyMove(Array.from({ length: 40 }, (_, i) => (i % 2 ? 101 : 100)))).toBeCloseTo(0.0101, 3);
});
