import { describe, expect, it } from 'vitest';
import { changeMix, isOver, MARKETS, mixOf, nextWeek, outcomeOf, REPLAY_CASH, startReplay, toWeeks, type Replay, type Weeks } from '@/lib/replay';
import { getStock } from '@/lib/stocks';

const crash: Weeks = { fund: [100, 90, 70, 60, 80, 100, 110], company: [100, 100, 50, 40, 60, 80, 90] };
const play = (r: Replay, weeks: Weeks, n = Infinity) => {
  for (let i = 0; i < n && !isOver(r, weeks); i++) r = nextWeek(r, weeks);
  return r;
};

it('uses only listed companies and years of about the same length', () => {
  for (const m of MARKETS) {
    expect(getStock(m.company)).toBeTruthy();
    const days = (Date.parse(m.to) - Date.parse(m.from)) / 864e5;
    expect(days).toBeGreaterThan(350);
    expect(days).toBeLessThan(370);
  }
});

it('lines prices up by date and hides the real level', () => {
  const at = (t: number, close: number) => ({ t, close });
  expect(toWeeks([at(1, 300), at(2, 330), at(3, 360)], [at(1, 50), at(3, 25)])).toEqual({ fund: [100, 120], company: [100, 50] });
});

describe('playing', () => {
  it('keeps cash flat', () => {
    expect(play(startReplay(), crash).totals.at(-1)).toBe(REPLAY_CASH);
  });

  it('follows the chosen mix, and never loses money by changing it', () => {
    let r = changeMix(startReplay(), crash, { fund: 0.5, company: 0.25 });
    expect(r.cash).toBeCloseTo(2500);
    r = nextWeek(r, crash);
    expect(r.totals[1]).toBeCloseTo(9500);
    const before = r.totals[1];
    r = changeMix(r, crash, { fund: 1, company: 0 });
    expect(mixOf(r, crash)).toEqual({ fund: 1, company: 0 });
    expect(nextWeek(r, crash).totals[2]).toBeCloseTo(before * (70 / 90));
  });

  it('refuses a mix above 100%', () => {
    expect(() => changeMix(startReplay(), crash, { fund: 0.8, company: 0.5 })).toThrow(/at most 100%/);
  });

  it('counts several taps in one week as one decision', () => {
    const r = changeMix(changeMix(startReplay(), crash, { fund: 0.5, company: 0 }), crash, { fund: 0.5, company: 0.5 });
    expect(r.changes).toEqual([{ week: 0, before: { fund: 0, company: 0 }, after: { fund: 0.5, company: 0.5 } }]);
  });

  it('stops at the last week', () => {
    const end = play(startReplay(), crash);
    expect(nextWeek(end, crash)).toBe(end);
  });
});

describe('the ending', () => {
  const allIn = () => changeMix(startReplay(), crash, { fund: 1, company: 0 });

  it('credits holding through the fall', () => {
    const o = outcomeOf(play(allIn(), crash), crash);
    expect(o.you).toBeCloseTo(o.fund);
    expect(o.notes.join()).toContain('through a fall of 40%');
  });

  it('points out selling near the bottom', () => {
    const sold = play(changeMix(play(allIn(), crash, 3), crash, { fund: 0, company: 0 }), crash);
    const o = outcomeOf(sold, crash);
    expect(o.you).toBeCloseTo(-0.4);
    expect(o.notes.join()).toContain('It then rose 83% by the end');
  });

  it('does not call a lucky year skill', () => {
    const late = play(changeMix(play(startReplay(), crash, 3), crash, { fund: 1, company: 0 }), crash);
    expect(outcomeOf(late, crash).notes.join()).toContain('can’t tell skill from luck');
  });
});
