import { maxDrawdown, typicalDailyMove } from './indicators';
import type { Account, Feedback, Order, Prices } from './portfolio';
import { valueAccount } from './portfolio';
import { BENCHMARK, FUND_SECTOR, getStock } from './stocks';
import { money, percent } from './utils';

/** Common beginner rules of thumb, not laws. The app says so where it shows them. */
export const LIMITS = { bigPosition: 0.25, smallPosition: 0.1, sector: 0.5, monthRunUp: 0.15 };

const HYPE = /\b(moon|yolo|hype|tip|guaranteed|can(?:'|’)?t lose|everyone(?:'|’)?s? (?:is )?buying|fomo)\b/i;

const FACT = /\b(sales|revenue|profit\w*|earn\w*|customers?|users?|subscribers?|members?|stores?|shops?|products?|orders?|market share|dividends?|debt|costs?|spread|diversif\w*)\b/i;
const WHEN = /\b(months?|quarters?|quarterly|years?|yearly|weeks?|20\d\d|january|february|march|april|june|july|august|september|october|november|december)\b/i;

/** Three plain checks on a written reason. It looks for words, so it can't tell whether the reason is right. */
export const checkReason = (reason: string) => ({
  fact: FACT.test(reason),
  calm: reason.trim() !== '' && !HYPE.test(reason),
  when: WHEN.test(reason),
});

/**
 * Feedback worked out from real prices, with no AI. `closes` is two years of daily
 * prices, oldest first, and may be empty when the price service has none.
 */
export function reviewTrade(account: Account, order: Order, prices: Prices, closes: number[]): Feedback[] {
  return order.side === 'buy'
    ? reviewBuy(account, order, prices, closes)
    : reviewSell(account, order);
}

function reviewBuy(account: Account, order: Order, prices: Prices, closes: number[]): Feedback[] {
  const { ticker, shares, price, reason } = order;
  const stock = getStock(ticker)!;
  const isFund = stock.sector === FUND_SECTOR;
  const { total } = valueAccount(account, prices);
  const position = ((account.holdings[ticker]?.shares ?? 0) + shares) * price;
  const share = position / total;
  const out: Feedback[] = [];

  if (isFund) {
    out.push({
      tone: 'good',
      title: 'Spread across many companies',
      detail: 'This fund holds about 500 companies, so one bad company hurts you far less than owning its stock alone.',
    });
  } else if (share > LIMITS.bigPosition) {
    out.push({
      tone: 'watch',
      title: `${percent(share, 0)} of your money is in ${stock.name}`,
      detail: `If it fell 20%, your whole portfolio would lose about ${money(position * 0.2)}. Many beginners keep one stock under ${percent(LIMITS.bigPosition, 0)}.`,
    });
  } else {
    out.push({
      tone: share <= LIMITS.smallPosition ? 'good' : 'info',
      title: `${stock.name} is ${percent(share, 0)} of your portfolio`,
      detail: `If it fell 20%, you would lose about ${money(position * 0.2)}. The rest of your money would not be affected by it.`,
    });
  }

  const move = typicalDailyMove(closes);
  if (move !== null) {
    out.push({
      tone: 'info',
      title: `Expect it to swing about ${percent(move, 1)} on an ordinary day`,
      detail: `For what you hold, that is about ${money(position * move)} up or down. Its biggest fall in the last two years was ${percent(-maxDrawdown(closes), 0)}.`,
    });
  }

  if (!isFund) {
    const inSector = Object.entries(account.holdings)
      .filter(([t]) => t !== ticker && getStock(t)?.sector === stock.sector)
      .reduce((sum, [t, h]) => sum + h.shares * (prices[t] ?? h.avgCost), position);
    if (inSector > position && inSector / total > LIMITS.sector) {
      out.push({
        tone: 'watch',
        title: `${percent(inSector / total, 0)} of your money is in ${stock.sector.toLowerCase()} stocks`,
        detail: 'Companies in the same business often fall together. A different kind of company would spread the risk.',
      });
    }
  }

  if (closes.length > 21) {
    const month = price / closes[closes.length - 22] - 1;
    if (month > LIMITS.monthRunUp) {
      out.push({
        tone: 'watch',
        title: `It already rose ${percent(month, 0)} in a month`,
        detail: 'Buying because a price has just jumped is called chasing. Check that your reason is about the company and not the jump.',
      });
    }
  }

  out.push(
    HYPE.test(reason)
      ? {
          tone: 'watch',
          title: 'Your reason leans on excitement',
          detail: 'Try to name something you could check later, like sales growing or a new product selling well.',
        }
      : {
          tone: 'good',
          title: 'You wrote down why',
          detail: 'Read it again when you sell. Being right for the wrong reason is luck, and your notes will show you which it was.',
        },
  );
  return out;
}

function reviewSell(account: Account, order: Order): Feedback[] {
  const { ticker, shares, price } = order;
  const held = account.holdings[ticker];
  const result = shares * (price - held.avgCost);
  const change = price / held.avgCost - 1;
  const firstReason = account.trades.find((t) => t.ticker === ticker && t.side === 'buy')?.reason;
  const out: Feedback[] = [];

  if (Math.abs(result) < 0.005) {
    out.push({ tone: 'info', title: 'You sold at the price you paid', detail: 'No gain and no loss on these shares.' });
  } else if (result > 0) {
    out.push({
      tone: 'good',
      title: `You made ${money(result)} (${percent(change, 1)})`,
      detail: 'This profit is now locked in as cash. With real money, you may owe tax on it.',
    });
  } else {
    out.push({
      tone: 'info',
      title: `You lost ${money(-result)} (${percent(-change, 1)})`,
      detail: 'Selling at a loss isn’t always a mistake. If your reason for buying is no longer true, it can stop a bigger one.',
    });
  }
  if (firstReason) {
    out.push({ tone: 'info', title: 'Why you bought it', detail: `You wrote: “${firstReason}” Did that turn out to be true?` });
  }
  if (ticker !== BENCHMARK && held.shares - shares > 1e-6) {
    out.push({
      tone: 'info',
      title: 'You kept some shares',
      detail: 'Selling part of a holding lowers your risk while you stay in if it rises.',
    });
  }
  return out;
}
