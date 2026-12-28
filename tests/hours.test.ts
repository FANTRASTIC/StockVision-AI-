import { describe, expect, it } from 'vitest';
import { marketDay, marketSession } from '@/lib/market/hours';
import { priceStatus, whenIs, type Market } from '@/lib/market/status';
import type { Quote } from '@/lib/market/types';

const DAY = 864e5;
const days = (year: number) => Array.from({ length: 366 }, (_, i) => Date.UTC(year, 0, 1) + i * DAY).filter((d) => new Date(d).getUTCFullYear() === year);
const iso = (ms: number) => new Date(ms).toISOString();

describe('the NYSE calendar, as published for 2027 to 2029', () => {
  it.each([
    [2027, ['01-01', '01-18', '02-15', '03-26', '05-31', '06-18', '07-05', '09-06', '11-25', '12-24'], ['11-26']],
    [2028, ['01-17', '02-21', '04-14', '05-29', '06-19', '07-04', '09-04', '11-23', '12-25'], ['07-03', '11-24']],
    [2029, ['01-01', '01-15', '02-19', '03-30', '05-28', '06-19', '07-04', '09-03', '11-22', '12-25'], ['07-03', '11-23', '12-24']],
  ])('%i', (year, closed, early) => {
    const plans = days(year).map((d) => ({ d: iso(d).slice(5, 10), plan: marketDay(d) }));
    expect(plans.filter(({ plan }) => 'closedFor' in plan && plan.closedFor !== 'the weekend').map(({ d }) => d)).toEqual(closed);
    expect(plans.filter(({ plan }) => 'early' in plan && plan.early).map(({ d }) => d)).toEqual(early);
  });
});

describe('the session', () => {
  it('opens at 9:30 in New York, in winter and in summer', () => {
    expect(marketSession(Date.parse('2026-12-28T14:29:59Z'))).toMatchObject({ open: false, closedFor: null, next: Date.parse('2026-12-28T14:30:00Z') });
    expect(marketSession(Date.parse('2026-12-28T14:30:00Z'))).toMatchObject({ open: true, until: Date.parse('2026-12-28T21:00:00Z') });
    expect(marketSession(Date.parse('2027-07-06T13:30:00Z'))).toMatchObject({ open: true, until: Date.parse('2027-07-06T20:00:00Z') });
  });

  it('skips a weekend, a holiday and the change to summer time', () => {
    expect(marketSession(Date.parse('2026-12-27T18:00:00Z'))).toEqual({ open: false, closedFor: 'the weekend', next: Date.parse('2026-12-28T14:30:00Z'), lastClose: Date.parse('2026-12-24T18:00:00Z') });
    expect(marketSession(Date.parse('2027-01-01T18:00:00Z'))).toMatchObject({ closedFor: 'New Year’s Day', next: Date.parse('2027-01-04T14:30:00Z') });
    expect(marketSession(Date.parse('2027-03-13T18:00:00Z'))).toMatchObject({ next: Date.parse('2027-03-15T13:30:00Z') });
  });

  it('closes at one on a short day', () => {
    expect(marketSession(Date.parse('2027-11-26T17:59:00Z'))).toMatchObject({ open: true, early: true });
    expect(marketSession(Date.parse('2027-11-26T18:00:00Z'))).toMatchObject({ open: false, closedFor: null });
  });
});

describe('the line about prices', () => {
  const market = (asOf: string | null, more: Partial<Market> = {}): Market => ({
    quotes: asOf ? { SPY: { ticker: 'SPY', asOf: Date.parse(asOf) } as Quote } : {},
    loading: false, failed: false, missing: [], updatedAt: asOf ? Date.parse(asOf) : null, ...more,
  });
  const at = (iso: string, m: Market) => priceStatus(m, Date.parse(iso));

  it('says when the market is open and prices are fresh', () => {
    const s = at('2026-12-28T16:00:00Z', market('2026-12-28T15:59:30Z'));
    expect(s).toMatchObject({ state: 'moving', title: 'US market open', retry: false });
    expect(s.text).toMatch(/^Updated at .*again every minute\. It closes today at/);
  });

  it('never calls prices current when they are late', () => {
    expect(at('2026-12-28T16:00:00Z', market('2026-12-28T15:10:00Z'))).toMatchObject({ state: 'trouble', title: 'Prices are running late' });
    expect(at('2026-12-28T14:31:00Z', market('2026-12-24T18:00:00Z'))).toMatchObject({ state: 'still', title: 'US market just opened' });
  });

  it('says why prices stand still, and until when', () => {
    const s = at('2026-12-27T18:00:00Z', market('2026-12-24T18:00:00Z'));
    expect(s).toMatchObject({ state: 'still', title: 'US market closed for the weekend' });
    expect(s.text).toMatch(/^Prices won’t move until it opens (tomorrow|today) at .*your time\.$/);
    expect(at('2026-12-27T18:00:00Z', market('2026-12-22T18:00:00Z'))).toMatchObject({ state: 'trouble', retry: true });
  });

  it('owns up to a failed refresh, with and without older prices', () => {
    expect(at('2026-12-28T16:00:00Z', market('2026-12-28T15:59:30Z', { failed: true }))).toMatchObject({ state: 'trouble', title: 'The last refresh didn’t work', retry: true });
    expect(at('2026-12-28T16:00:00Z', market(null, { failed: true }))).toMatchObject({ title: 'Prices aren’t loading', retry: true });
  });

  it('names the company that has no new price', () => {
    expect(at('2026-12-28T16:00:00Z', market('2026-12-28T15:59:30Z', { missing: ['AAPL'] })).text).toMatch(/There is no new price for Apple\.$/);
  });

  it('names days in the visitor’s own calendar', () => {
    const now = new Date(2026, 11, 28, 12).getTime();
    expect(whenIs(new Date(2026, 11, 28, 8, 30).getTime(), now)).toBe('today at 8:30 AM');
    expect(whenIs(new Date(2026, 11, 29, 8, 30).getTime(), now)).toBe('tomorrow at 8:30 AM');
    expect(whenIs(new Date(2027, 0, 4, 8, 30).getTime(), now)).toBe('Monday, Jan 4 at 8:30 AM');
  });
});
