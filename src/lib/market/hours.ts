/**
 * When US stocks trade: 9:30 AM to 4:00 PM in New York on weekdays, less the holidays and
 * 1:00 PM closings that the NYSE publishes. The rules are its own, checked against its
 * calendar for 2027 to 2029, so no list has to be kept up to date.
 */
const NEW_YORK = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
});

/** The New York wall clock at a moment, written as if it were UTC so it can be calculated with. */
function wallClock(ms: number) {
  const p = Object.fromEntries(NEW_YORK.formatToParts(ms).map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

const DAY = 864e5;
const at = (day: number, hour: number, minute = 0) => {
  const wall = day + (hour * 60 + minute) * 60_000;
  // Summer time only changes on Sunday nights, when the market is shut, so one correction is enough.
  return wall + (wall - wallClock(wall));
};
const date = (year: number, month: number, day: number) => Date.UTC(year, month - 1, day);
const weekday = (day: number) => new Date(day).getUTCDay();

/** The nth Monday (1) or Thursday (4) of a month. A negative n counts from its end. */
function nth(n: number, wanted: number, year: number, month: number) {
  if (n < 0) {
    const last = date(year, month + 1, 0);
    return last - ((weekday(last) - wanted + 7) % 7) * DAY;
  }
  const first = date(year, month, 1);
  return first + (((wanted - weekday(first) + 7) % 7) + (n - 1) * 7) * DAY;
}

function goodFriday(year: number) {
  // Easter Sunday, by the usual Gregorian calculation, less two days.
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return date(year, Math.floor(n / 31), (n % 31) + 1) - 2 * DAY;
}

/** A fixed holiday moves to Friday from a Saturday, and to Monday from a Sunday. */
const observed = (day: number) => day + (weekday(day) === 6 ? -DAY : weekday(day) === 0 ? DAY : 0);

function holidays(year: number): Map<number, string> {
  const newYear = date(year, 1, 1);
  return new Map([
    // The exception: a New Year's Day on a Saturday is not moved.
    [weekday(newYear) === 6 ? newYear : observed(newYear), 'New Year’s Day'],
    [nth(3, 1, year, 1), 'Martin Luther King Jr. Day'],
    [nth(3, 1, year, 2), 'Washington’s Birthday'],
    [goodFriday(year), 'Good Friday'],
    [nth(-1, 1, year, 5), 'Memorial Day'],
    [observed(date(year, 6, 19)), 'Juneteenth'],
    [observed(date(year, 7, 4)), 'Independence Day'],
    [nth(1, 1, year, 9), 'Labor Day'],
    [nth(4, 4, year, 11), 'Thanksgiving'],
    [observed(date(year, 12, 25)), 'Christmas'],
  ]);
}

type Day = { open: number; close: number; early: boolean } | { closedFor: string };

/** What the market does on a New York calendar day. */
export function marketDay(day: number): Day {
  const year = new Date(day).getUTCFullYear();
  if (weekday(day) % 6 === 0) return { closedFor: 'the weekend' };
  const holiday = holidays(year).get(day);
  if (holiday) return { closedFor: holiday };
  const early = day === nth(4, 4, year, 11) + DAY || day === date(year, 7, 3) || day === date(year, 12, 24);
  return { open: at(day, 9, 30), close: at(day, early ? 13 : 16), early };
}

export type Session =
  | { open: true; since: number; until: number; early: boolean }
  /** `closedFor` names a weekend or holiday. Without one, it is a trading day outside trading hours. */
  | { open: false; closedFor: string | null; next: number; lastClose: number };

export function marketSession(now: number): Session {
  const today = Math.floor(wallClock(now) / DAY) * DAY;
  const plan = marketDay(today);
  if ('open' in plan && now >= plan.open && now < plan.close) return { open: true, since: plan.open, until: plan.close, early: plan.early };

  let next = 0;
  for (let day = today; !next; day += DAY) {
    const d = marketDay(day);
    if ('open' in d && d.open > now) next = d.open;
  }
  let lastClose = 0;
  for (let day = today; !lastClose; day -= DAY) {
    const d = marketDay(day);
    if ('open' in d && d.close <= now) lastClose = d.close;
  }
  return { open: false, closedFor: 'closedFor' in plan ? plan.closedFor : null, next, lastClose };
}
