'use client';

import { useAccount } from './account-provider';
import { Skeleton } from './motion';
import { Term } from './term';
import { useQuotes } from '@/hooks/use-market';
import { benchmarkGain, valueAccount } from '@/lib/portfolio';
import { BENCHMARK } from '@/lib/stocks';
import { cn, money, percent, signedMoney, signedPercent } from '@/lib/utils';

export function useValuation() {
  const { account, ready } = useAccount();
  const { quotes, loading } = useQuotes();
  const prices = Object.fromEntries(Object.entries(quotes).map(([t, q]) => [t, q.price]));
  return {
    account,
    quotes,
    loading: !ready || loading,
    value: valueAccount(account, prices),
    market: benchmarkGain(account, prices[BENCHMARK]),
  };
}

const tone = (n: number) => (n > 0 ? 'text-up' : n < 0 ? 'text-down' : undefined);

/** Your money in one line of numbers. */
export function Summary() {
  const { account, value, market, loading } = useValuation();
  return (
    <section aria-label="Your money" data-tour="money">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 py-5 lg:grid-cols-[1.3fr_1fr_1fr_1.3fr]">
        <Figure label="Portfolio value" loading={loading}>{money(value.total)}</Figure>
        <Figure label="Cash left" loading={loading}>{money(account.cash)}</Figure>
        <Figure label="Your result" note={account.trades.length ? signedMoney(value.gain) : undefined} loading={loading}><span className={tone(value.gain)}>{signedPercent(value.gainPercent)}</span></Figure>
        <Figure label={<Term k="sp500">S&P 500 fund</Term>} note={market === null ? undefined : 'since your first trade'} loading={loading}>
          {market === null ? <span className="font-body text-base font-normal tracking-normal text-muted-foreground">Starts at your first trade</span> : <span className={tone(market)}>{signedPercent(market)}</span>}
        </Figure>
      </dl>
      {!loading && value.unpriced.length > 0 && (
        <p className="pb-4 text-sm text-muted-foreground">
          No price right now for {value.unpriced.join(', ')}, so {value.unpriced.length === 1 ? 'it is' : 'they are'} counted at what you paid.
        </p>
      )}
    </section>
  );
}

const Figure = ({ label, note, loading, children }: { label: React.ReactNode; note?: string; loading: boolean; children: React.ReactNode }) => (
  <div>
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="flex flex-wrap items-baseline gap-x-2 font-headline text-xl font-bold tabular-nums sm:text-2xl">
      {loading ? <Skeleton className="my-1 h-6 w-28" /> : <>{children}{note && <span className="font-body text-sm font-normal tracking-normal text-muted-foreground">{note}</span>}</>}
    </dd>
  </div>
);

/** Where the money is: one bar, cut by company. */
export function Slices() {
  const { account, quotes, value, loading } = useValuation();
  const slices = Object.entries(account.holdings)
    .map(([ticker, h]) => ({ name: ticker, worth: h.shares * (quotes[ticker]?.price ?? h.avgCost) }))
    .sort((a, b) => b.worth - a.worth);
  if (loading || slices.length === 0) return null;
  const all = [...slices, { name: 'Cash', worth: account.cash }].filter((s) => s.worth > 0.005);
  return (
    <ul className="flex gap-px" aria-label="Where your money is">
      {all.map((s) => (
        <li key={s.name} className="min-w-10 text-sm leading-tight" style={{ flexGrow: s.worth, flexBasis: 0 }}>
          <span aria-hidden className={cn('mb-2 block h-3', s.name === 'Cash' ? 'bg-muted' : 'bg-foreground')} />
          <span className="block truncate font-semibold">{s.name}</span>
          <span className="block tabular-nums text-muted-foreground">{percent(s.worth / value.total, 0)}</span>
        </li>
      ))}
    </ul>
  );
}
