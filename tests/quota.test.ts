import { expect, it } from 'vitest';
import { DailyQuota } from '@/ai/quota';
import { findTerms } from '@/lib/learn';

it('limits each visitor and starts again the next day', () => {
  let now = new Date('2026-12-26T10:00:00Z');
  const q = new DailyQuota(2, 100, () => now);
  const cookie = q.use('a', q.use('a'));
  expect(q.remaining('a')).toBe(0);
  expect(q.remaining('b')).toBe(2);
  // A new address doesn't help while the cookie is there.
  expect(q.remaining('new-address', cookie)).toBe(0);
  now = new Date('2026-12-27T00:00:01Z');
  expect(q.remaining('a', cookie)).toBe(2);
});

it('limits everyone together without charging a visitor for others', () => {
  const q = new DailyQuota(10, 3);
  q.use('a');
  expect(q.use('b')).toMatch(/:1$/);
  q.use('c');
  expect(q.remaining('d')).toBe(0);
});

it('ignores a damaged cookie', () => {
  const q = new DailyQuota(5, 100);
  expect(q.remaining('a', 'nonsense')).toBe(5);
  expect(q.remaining('a', `${q.today()}:-50`)).toBe(5);
});

it('finds market words in a question', () => {
  expect(findTerms('What does diversification mean?')).toEqual(['diversification']);
  expect(findTerms('what is the S&P 500?')).toEqual(['sp500']);
  expect(findTerms('hello there')).toEqual([]);
});
