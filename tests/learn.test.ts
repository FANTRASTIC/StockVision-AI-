import { expect, it } from 'vitest';
import { GLOSSARY, LESSONS, recoveryNeeded } from '@/lib/learn';
import { getStock, GROUPS, STOCKS } from '@/lib/stocks';

it('every deck ends with a question that has a valid answer', () => {
  for (const lesson of LESSONS) {
    const last = lesson.cards.at(-1)!;
    expect(last.kind).toBe('choice');
    if (last.kind === 'choice') expect(last.options[last.answer]).toBeTruthy();
    expect(lesson.cards.every((c) => c.now.length > 0)).toBe(true);
    for (const card of lesson.cards) if (card.kind === 'flip') expect(GLOSSARY[card.term]).toBeTruthy();
  }
  expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
});

it('knows the rise that wins back a loss', () => {
  expect(recoveryNeeded(0.2)).toBeCloseTo(0.25);
  expect(recoveryNeeded(0.5)).toBeCloseTo(1);
  expect(recoveryNeeded(0.9)).toBeCloseTo(9);
});

it('lists real stocks once per group, and leaves none out', () => {
  for (const g of GROUPS) {
    expect(g.tickers.every(getStock)).toBe(true);
    expect(new Set(g.tickers).size).toBe(g.tickers.length);
  }
  expect(new Set(GROUPS.flatMap((g) => g.tickers)).size).toBe(STOCKS.length);
});
