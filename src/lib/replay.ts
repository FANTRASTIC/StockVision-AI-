import type { PricePoint } from './market/types';
import { percent } from './utils';

/** Market replay: a real past year with its dates and names hidden. Pure functions. */

export const REPLAY_CASH = 10_000;

export type Market = {
  id: string;
  from: string;
  to: string;
  company: string;
  /** Shown only at the end. */
  when: string;
  story: string;
};

// Not all of them are crashes. If they were, "sell everything" would always look clever.
export const MARKETS: Market[] = [
  { id: 'm1', from: '2020-01-02', to: '2020-12-31', company: 'BA', when: 'January to December 2020', story: 'The pandemic year. The S&P 500 fell by about a third in five weeks, and it was back at a record by August.' },
  { id: 'm2', from: '2017-01-03', to: '2017-12-29', company: 'MCD', when: 'January to December 2017', story: 'A calm year. The S&P 500 climbed with hardly a dip, so waiting in cash was the costly choice.' },
  { id: 'm3', from: '2022-01-03', to: '2022-12-30', company: 'META', when: 'January to December 2022', story: 'Inflation was high and interest rates rose fast. The S&P 500 slid for most of the year and didn’t recover within it.' },
  { id: 'm4', from: '2008-09-02', to: '2009-08-31', company: 'JPM', when: 'September 2008 to August 2009', story: 'The financial crisis. Large banks failed in the first weeks, and the S&P 500 reached its lowest point in March 2009.' },
  { id: 'm5', from: '2000-01-03', to: '2000-12-29', company: 'MSFT', when: 'January to December 2000', story: 'The year the dot-com bubble began to burst. Technology stocks fell much further than the S&P 500.' },
];

/** Prices by week. Both start at 100, because real prices would give the year away. */
export type Weeks = { fund: number[]; company: number[] };

/** Lines two price lists up by date and starts both at 100. */
export function toWeeks(fund: PricePoint[], company: PricePoint[]): Weeks {
  const byTime = new Map(company.map((p) => [p.t, p.close]));
  const both = fund.filter((p) => byTime.has(p.t));
  const base = both[0];
  return {
    fund: both.map((p) => (p.close / base.close) * 100),
    company: both.map((p) => (byTime.get(p.t)! / byTime.get(base.t)!) * 100),
  };
}

/** Parts of the money, from 0 to 1. The rest is cash. */
export type Mix = { fund: number; company: number };

export type Replay = {
  week: number;
  cash: number;
  units: Mix;
  /** Total at the end of each week played so far, the first week included. */
  totals: number[];
  changes: { week: number; before: Mix; after: Mix }[];
};

export const startReplay = (): Replay => ({
  week: 0,
  cash: REPLAY_CASH,
  units: { fund: 0, company: 0 },
  totals: [REPLAY_CASH],
  changes: [],
});

const worth = (r: Replay, weeks: Weeks) =>
  r.cash + r.units.fund * weeks.fund[r.week] + r.units.company * weeks.company[r.week];

export function mixOf(r: Replay, weeks: Weeks): Mix {
  const total = worth(r, weeks);
  return { fund: (r.units.fund * weeks.fund[r.week]) / total, company: (r.units.company * weeks.company[r.week]) / total };
}

/** Moves the money to a new mix at this week's prices. */
export function changeMix(r: Replay, weeks: Weeks, mix: Mix): Replay {
  if (mix.fund < 0 || mix.company < 0 || mix.fund + mix.company > 1 + 1e-9) throw new Error('A mix must add up to at most 100%.');
  const total = worth(r, weeks);
  // Several taps in one week are one decision.
  const last = r.changes.at(-1);
  const sameWeek = last?.week === r.week;
  return {
    ...r,
    cash: Math.max(0, total * (1 - mix.fund - mix.company)),
    units: { fund: (total * mix.fund) / weeks.fund[r.week], company: (total * mix.company) / weeks.company[r.week] },
    changes: [
      ...(sameWeek ? r.changes.slice(0, -1) : r.changes),
      { week: r.week, before: sameWeek ? last!.before : mixOf(r, weeks), after: mix },
    ],
  };
}

export const isOver = (r: Replay, weeks: Weeks) => r.week >= weeks.fund.length - 1;

export function nextWeek(r: Replay, weeks: Weeks): Replay {
  if (isOver(r, weeks)) return r;
  const next = { ...r, week: r.week + 1 };
  return { ...next, totals: [...r.totals, worth(next, weeks)] };
}

export type Outcome = { you: number; fund: number; company: number; notes: string[] };

/** Results as fractions, and what the choices did. */
export function outcomeOf(r: Replay, weeks: Weeks): Outcome {
  const end = weeks.fund.length - 1;
  const low = weeks.fund.indexOf(Math.min(...weeks.fund));
  const peakBefore = Math.max(...weeks.fund.slice(0, low + 1));
  const fall = 1 - weeks.fund[low] / peakBefore;
  const rebound = weeks.fund[end] / weeks.fund[low] - 1;
  const notes: string[] = [];

  const sold = r.changes.filter((c) => c.after.fund < c.before.fund - 0.05);
  const nearLow = sold.find((c) => Math.abs(c.week - low) <= 4);
  if (fall > 0.05) {
    if (nearLow && rebound > 0.05) {
      notes.push(`You cut the fund in week ${nearLow.week + 1}, close to its lowest point in week ${low + 1}. It then rose ${percent(rebound, 0)} by the end. Selling in a panic often happens right there.`);
    } else if (sold.length === 0 && r.changes[0]?.week === 0 && r.changes[0].after.fund > 0) {
      notes.push(`You kept the fund through a fall of ${percent(fall, 0)}. That is hard to do with real money, and it is what long-term investors plan for.`);
    }
  }

  const cashAll = r.changes.length === 0;
  const you = r.totals[r.totals.length - 1] / REPLAY_CASH - 1;
  const fund = weeks.fund[end] / 100 - 1;
  const company = weeks.company[end] / 100 - 1;
  if (cashAll) notes.push(`You stayed in cash all year. ${fund > 0 ? 'You felt no falls, and you missed the rise too.' : 'This year that was the better choice, but you couldn’t have known it at the start.'}`);
  if (r.changes.length > 8) notes.push(`You changed your mix ${r.changes.length} times. With real money, each change can cost fees and tax.`);
  if (r.changes.some((c) => c.after.company > 0.5)) notes.push('At one point more than half your money was in one company. Its result decided yours.');
  if (you > fund && r.changes.length > 0) notes.push('You ended ahead of the fund. One year can’t tell skill from luck, so try another market.');
  return { you, fund, company, notes };
}
