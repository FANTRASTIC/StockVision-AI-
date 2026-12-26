'use client';

import { useState } from 'react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAccount } from './account-provider';
import { Counting, Draw, Skeleton } from './motion';
import { Term } from './term';
import { useHistories, useQuotes } from '@/hooks/use-market';
import { benchmarkGain, valueAccount } from '@/lib/portfolio';
import { BENCHMARK } from '@/lib/stocks';
import { cn, money, percent, signedMoney, signedPercent } from '@/lib/utils';
import { valueLine } from '@/lib/value-line';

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
const day = (t: number) => new Date(t).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric' });

/** Your money, large, and the line it drew over the past month. Slide along the line to see a day. */
export function Money() {
  const { account, quotes, value, loading } = useValuation();
  const tickers = [BENCHMARK, ...new Set(account.trades.map((t) => t.ticker).filter((t) => t !== BENCHMARK))];
  const { points, loading: loadingLine } = useHistories(tickers, '1M');
  const [at, setAt] = useState<number | null>(null);
  const prices = Object.fromEntries(Object.entries(quotes).map(([t, q]) => [t, q.price]));
  const line = loading ? [] : valueLine(account, points, prices);
  const looked = at === null ? undefined : line[at];
  const isNew = account.trades.length === 0;
  const fund = line.length ? line[line.length - 1].fund / line[0].fund - 1 : null;
  const color = value.gain > 0 ? 'hsl(var(--up))' : value.gain < 0 ? 'hsl(var(--down))' : 'hsl(var(--foreground))';

  return (
    <section aria-label="Your money" data-tour="money" className="min-w-0">
      <p className="text-muted-foreground">{looked ? day(looked.t) : 'Your practice money'}</p>
      {loading ? (
        <Skeleton className="my-1.5 h-12 w-64 sm:h-16" />
      ) : (
        <p className="text-5xl font-medium tracking-tight tabular-nums sm:text-7xl">
          {looked ? money(looked.you) : <Counting value={value.total} format={money} />}
        </p>
      )}
      <p className="mt-1.5 min-h-6 font-medium tabular-nums">
        {!loading && (isNew
          ? <span className="font-normal text-muted-foreground">Nothing invested yet</span>
          : <><span className={tone(value.gain)}>{signedMoney(value.gain)} ({signedPercent(value.gainPercent)})</span> <span className="font-normal text-muted-foreground">since you started</span></>)}
      </p>

      <div className="mt-5 h-40 sm:h-52">
        {line.length > 1 ? (
          <Draw key={line.length} className="h-full">
            <div className="h-full" role="img" aria-label={`Your money over the past month, ending at ${money(value.total)}. The same money in the S&P 500 fund: ${signedPercent(fund!, 1)}.`}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={line} margin={{ top: 8, right: 8, left: 2, bottom: 8 }} onMouseMove={(s) => setAt(typeof s?.activeTooltipIndex === 'number' ? s.activeTooltipIndex : null)} onMouseLeave={() => setAt(null)}>
                  <XAxis dataKey="t" hide />
                  <YAxis hide domain={['dataMin', 'dataMax']} />
                  <Tooltip content={() => null} cursor={{ stroke: 'hsl(var(--muted-foreground))', strokeWidth: 1 }} isAnimationActive={false} />
                  <Line dataKey="fund" stroke="hsl(var(--muted-foreground))" strokeWidth={1.5} strokeDasharray="3 5" strokeLinecap="round" dot={false} activeDot={false} isAnimationActive={false} />
                  <Line dataKey="you" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" dot={false} activeDot={{ r: 5, fill: color, stroke: 'none' }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Draw>
        ) : loading || loadingLine ? <Skeleton className="h-full w-full" /> : <p className="text-muted-foreground">The line comes back when prices do.</p>}
      </div>
      {fund !== null && line.length > 1 && (
        <p className="mt-2 flex items-center gap-2.5 text-sm text-muted-foreground">
          <span aria-hidden className="w-6 shrink-0 border-t-2 border-dotted border-muted-foreground" />
          <span>The same money in an <Term k="sp500">S&P 500 fund</Term>: <span className="tabular-nums">{signedPercent(fund, 1)}</span> over a month</span>
        </p>
      )}
      {!loading && value.unpriced.length > 0 && (
        <p className="mt-2 text-sm text-muted-foreground">
          No price right now for {value.unpriced.join(', ')}, so {value.unpriced.length === 1 ? 'it is' : 'they are'} counted at what you paid.
        </p>
      )}
    </section>
  );
}

/** The other numbers, for someone who has made a trade. */
export function Results() {
  const { account, value, market, loading } = useValuation();
  return (
    <dl className="divide-y">
      <Figure label="Cash left" loading={loading}>{money(account.cash)}</Figure>
      <Figure label="Invested" loading={loading}>{money(value.invested)}</Figure>
      <Figure label="Your result" loading={loading}><span className={tone(value.gain)}>{signedPercent(value.gainPercent)}</span></Figure>
      <Figure label="S&P 500 fund since your first trade" loading={loading}>
        {market === null ? <span className="font-normal text-muted-foreground">Not started</span> : <span className={tone(market)}>{signedPercent(market)}</span>}
      </Figure>
    </dl>
  );
}

const Figure = ({ label, loading, children }: { label: string; loading: boolean; children: React.ReactNode }) => (
  <div className="flex items-baseline justify-between gap-6 py-3.5">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="shrink-0 text-lg font-medium tabular-nums">{loading ? <Skeleton className="h-6 w-24" /> : children}</dd>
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
    <ul className="flex gap-1" aria-label="Where your money is">
      {all.map((s) => (
        <li key={s.name} className="min-w-10 text-sm leading-tight" style={{ flexGrow: s.worth, flexBasis: 0 }}>
          <span aria-hidden className={cn('mb-2.5 block h-2.5 rounded-full', s.name === 'Cash' ? 'bg-muted' : 'bg-foreground')} />
          <span className="block truncate font-semibold">{s.name}</span>
          <span className="block tabular-nums text-muted-foreground">{percent(s.worth / value.total, 0)}</span>
        </li>
      ))}
    </ul>
  );
}
