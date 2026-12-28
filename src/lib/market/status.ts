import { getStock } from '@/lib/stocks';
import { marketSession } from './hours';
import type { Quote } from './types';

export type Market = {
  quotes: Record<string, Quote>;
  loading: boolean;
  /** The latest try to refresh got no prices at all. */
  failed: boolean;
  /** Stocks without a price in the latest answer. */
  missing: string[];
  /** When prices last arrived, in ms. */
  updatedAt: number | null;
};

export type PriceStatus = { state: 'moving' | 'still' | 'trouble'; title: string; text: string; retry: boolean };

const SLOW = 20 * 60_000;

/** Times are the visitor's own, because "9:30 AM" means nothing in another time zone. */
const clock = (ms: number) => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const date = (ms: number, options: Intl.DateTimeFormatOptions) => new Date(ms).toLocaleDateString('en-US', options);

export function whenIs(ms: number, now: number) {
  const days = Math.round((new Date(ms).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 864e5);
  if (days === 0) return `today at ${clock(ms)}`;
  if (days === 1) return `tomorrow at ${clock(ms)}`;
  if (days === -1) return `yesterday at ${clock(ms)}`;
  return `${date(ms, { weekday: 'long', month: 'short', day: 'numeric' })} at ${clock(ms)}`;
}

/** One honest sentence on why the prices are, or aren't, moving. */
export function priceStatus({ quotes, failed, missing, updatedAt }: Market, now: number): PriceStatus {
  const newest = Math.max(0, ...Object.values(quotes).map((q) => q.asOf));
  const session = marketSession(now);

  if (!newest) {
    return { state: 'trouble', title: 'Prices aren’t loading', text: 'The price service didn’t answer. We try again every minute, and trading is paused until it does.', retry: true };
  }
  if (failed) {
    return { state: 'trouble', title: 'The last refresh didn’t work', text: `You’re seeing prices from ${updatedAt ? whenIs(updatedAt, now) : 'earlier'}. We try again every minute.`, retry: true };
  }

  const gaps = missing.length === 0 ? '' : missing.length === 1 ? ` There is no new price for ${getStock(missing[0])?.name ?? missing[0]}.` : ` There is no new price for ${missing.length} companies.`;

  if (session.open) {
    if (newest < session.since) {
      return { state: 'still', title: 'US market just opened', text: `The first prices of the day are on their way.${gaps}`, retry: false };
    }
    if (now - newest > SLOW) {
      return { state: 'trouble', title: 'Prices are running late', text: `The market is open, but the newest price we have is from ${whenIs(newest, now)}. We check every minute.${gaps}`, retry: true };
    }
    return {
      state: 'moving',
      title: 'US market open',
      text: `Updated at ${clock(updatedAt ?? newest)}, and again every minute. ${session.early ? 'It closes early, ' : 'It closes '}${whenIs(session.until, now)}.${gaps}`,
      retry: false,
    };
  }

  const why = session.closedFor ? `US market closed for ${session.closedFor}` : 'US market closed';
  const opens = `Prices won’t move until it opens ${whenIs(session.next, now)}, your time.`;
  if (newest < session.lastClose - 2 * SLOW) {
    return { state: 'trouble', title: why, text: `The newest price we have is from ${whenIs(newest, now)}, which is older than the last close. ${opens}${gaps}`, retry: true };
  }
  return { state: 'still', title: why, text: `${opens}${gaps}`, retry: false };
}
