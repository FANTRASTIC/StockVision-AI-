'use client';

import { useState } from 'react';
import { Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAccount } from './account-provider';
import { Counting, Draw, Skeleton } from './motion';
import { Term } from './term';
import { useHistories, useQuotes } from '@/hooks/use-market';
import { gainLine, rangeSince, type GainPoint } from '@/lib/gain-line';
import { marketSession } from '@/lib/market/hours';
import { STARTING_CASH, valueAccount } from '@/lib/portfolio';
import { BENCHMARK } from '@/lib/stocks';
import { cn, money, percent, signedMoney, signedPercent } from '@/lib/utils';

export function useValuation() {
  const { account, ready } = useAccount();
  const { quotes, loading } = useQuotes();
  const prices = Object.fromEntries(Object.entries(quotes).map(([t, q]) => [t, q.price]));
  return { account, quotes, prices, loading: !ready || loading, value: valueAccount(account, prices) };
}

const tone = (n: number) => (n > 0 ? 'text-up' : n < 0 ? 'text-down' : undefined);
const day = (t: number) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

const Big = ({ children }: { children: React.ReactNode }) => (
  <p className="text-5xl font-semibold tracking-tight tabular-nums sm:text-7xl">{children}</p>
);

/** Before the first trade: what there is to invest, and what the market did with the same amount. */
export function ReadyToInvest() {
  const { account, loading } = useValuation();
  const { points, loading: loadingLine } = useHistories([BENCHMARK], '1M');
  const fund = points[BENCHMARK] ?? [];
  const change = fund.length > 1 ? fund[fund.length - 1].close / fund[0].close - 1 : null;
  return (
    <section aria-label="Your money" data-tour="money" className="min-w-0">
      <p className="text-muted-foreground">Ready to invest</p>
      {loading ? <Skeleton className="my-1.5 h-12 w-64 sm:h-16" /> : <Big>{money(account.cash)}</Big>}
      <p className="mt-1.5 text-muted-foreground">Practice money. Nothing is invested yet.</p>
      <div className="mt-6 h-36 sm:h-48">
        {change !== null ? (
          <Draw className="h-full">
            <div className="h-full" role="img" aria-label={`The S&P 500 fund over the past month: ${signedPercent(change, 1)}.`}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={fund} margin={{ top: 8, right: 8, left: 2, bottom: 8 }}>
                  <YAxis hide domain={['dataMin', 'dataMax']} />
                  <Line dataKey="close" stroke="hsl(var(--signal))" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Draw>
        ) : loadingLine ? <Skeleton className="h-full w-full" /> : <p className="text-muted-foreground">The market’s line comes back when prices do.</p>}
      </div>
      {change !== null && (
        <p className="mt-2 text-sm text-muted-foreground">
          Over the past month, {money(STARTING_CASH)} in an <Term k="sp500">S&P 500 fund</Term> would have become <span className="font-semibold tabular-nums text-foreground">{money(STARTING_CASH * (1 + change))}</span>.
        </p>
      )}
    </section>
  );
}

/** What is invested, large, and what is left to invest, beside it but quieter. */
export function Dashboard() {
  const { account, prices, value, loading } = useValuation();
  const first = account.trades.at(-1);
  const tickers = [BENCHMARK, ...new Set(account.trades.map((t) => t.ticker).filter((t) => t !== BENCHMARK))];
  // Starts at the first trade, not a month back, so both lines cover the same days.
  const { points, loading: loadingLine } = useHistories(tickers, first ? rangeSince(first.at, Date.now()) : '1M');
  const line = loading ? [] : gainLine(account, points, prices, Date.now());
  const gain = value.invested - value.paid;
  const lockedIn = account.trades.reduce((sum, t) => sum + (t.realized ?? 0), 0);
  const holds = value.invested > 0;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_23rem]">
      <section aria-label="Your money" data-tour="money" className="min-w-0">
        <p className="font-semibold text-signal">{holds || loading ? 'Invested now' : 'Ready to invest'}</p>
        {loading ? <Skeleton className="my-1.5 h-12 w-64 sm:h-16" /> : <Big><Counting value={holds ? value.invested : account.cash} format={money} /></Big>}
        <p className="mt-1.5 min-h-6 font-semibold tabular-nums">
          {!loading && (holds
            ? <><span className={tone(gain)}>{signedMoney(gain)} ({signedPercent(value.paid ? gain / value.paid : 0)})</span> <span className="font-normal text-muted-foreground">on {money(value.paid)} you put in</span></>
            : <span className="font-normal text-muted-foreground">You’ve sold everything, so nothing is invested now.</span>)}
        </p>
        {!loading && value.unpriced.length > 0 && (
          <p className="mt-2 text-sm text-muted-foreground">
            No price right now for {value.unpriced.join(', ')}, so {value.unpriced.length === 1 ? 'it is' : 'they are'} counted at what you paid.
          </p>
        )}
        <GainChart line={line} loading={loading || loadingLine} />
      </section>

      <section aria-label="Remaining balance" className="self-start rounded-lg border bg-card p-6">
        <p className="text-muted-foreground">Remaining balance</p>
        {loading ? <Skeleton className="my-1 h-9 w-40" /> : <p className="text-3xl font-medium tracking-tight tabular-nums"><Counting value={account.cash} format={money} /></p>}
        <div className="mt-5 flex h-2 gap-1" aria-hidden>
          {!loading && holds && <span className="gilt min-w-1 rounded-full" style={{ flex: `${value.invested} 0 0` }} />}
          <span className="min-w-1 rounded-full bg-secondary" style={{ flex: `${Math.max(account.cash, 0.01)} 0 0` }} />
        </div>
        <p className="mt-2 flex justify-between text-sm text-muted-foreground">
          <span>{loading ? '' : `${percent(value.invested / value.total, 0)} invested`}</span>
          <span>{loading ? '' : `${percent(account.cash / value.total, 0)} left to invest`}</span>
        </p>
        <dl className="mt-4 divide-y border-t">
          <Figure label="Total" loading={loading}>{money(value.total)}</Figure>
          {lockedIn !== 0 && <Figure label="Locked in by selling" loading={loading}><span className={tone(lockedIn)}>{signedMoney(lockedIn)}</span></Figure>}
          {lockedIn !== 0 && <Figure label="Result, both together" loading={loading}><span className={tone(value.gain)}>{signedMoney(value.gain)}</span></Figure>}
        </dl>
      </section>
    </div>
  );
}

/** Your gain and the fund's, from the same day and the same dollars. Slide along it to read a day. */
function GainChart({ line, loading }: { line: GainPoint[]; loading: boolean }) {
  const [at, setAt] = useState<number | null>(null);
  if (loading) return <Skeleton className="mt-7 h-40 w-full sm:h-52" />;
  if (line.length === 0) return <p className="mt-7 text-muted-foreground">Your line comes back when prices do.</p>;

  const began = day(line[0].t);
  const still = line.every((p) => Math.abs(p.you) < 0.005 && Math.abs(p.fund) < 0.005);
  if (still) {
    return (
      <div className="mt-7 border-t border-dashed border-input pt-4">
        <p className="font-semibold">Your line starts here</p>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          You first bought on {began}, and prices haven’t moved since. {marketSession(Date.now()).open ? 'It draws itself as they do.' : 'They can’t while the market is closed.'}
        </p>
      </div>
    );
  }

  const shown = line[at ?? line.length - 1] ?? line[line.length - 1];
  const color = shown.you > 0 ? 'hsl(var(--up))' : shown.you < 0 ? 'hsl(var(--down))' : 'hsl(var(--foreground))';
  return (
    <>
      <div className="mt-7 h-40 sm:h-52">
        <Draw key={line.length} className="h-full">
          <div className="h-full" role="img" aria-label={`Since ${began}, you ${signedMoney(shown.you)}, and the same money in the S&P 500 fund ${signedMoney(shown.fund)}.`}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={line} margin={{ top: 8, right: 8, left: 2, bottom: 8 }} onMouseMove={(s) => setAt(typeof s?.activeTooltipIndex === 'number' ? s.activeTooltipIndex : null)} onMouseLeave={() => setAt(null)}>
                <XAxis dataKey="t" hide type="number" domain={['dataMin', 'dataMax']} />
                <YAxis hide domain={['dataMin', 'dataMax']} />
                <Tooltip content={() => null} cursor={{ stroke: 'hsl(var(--muted-foreground))', strokeWidth: 1 }} isAnimationActive={false} />
                <ReferenceLine y={0} stroke="hsl(var(--border))" />
                <Line dataKey="fund" stroke="hsl(var(--signal))" strokeWidth={1.75} strokeDasharray="3 5" strokeLinecap="round" dot={false} activeDot={false} isAnimationActive={false} />
                <Line dataKey="you" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" dot={false} activeDot={{ r: 5, fill: color, stroke: 'none' }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Draw>
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums text-muted-foreground">
        <li>{at === null ? `Since ${began}` : day(shown.t)}</li>
        <li className="flex items-center gap-2"><span aria-hidden className="w-5 shrink-0 border-t-[3px]" style={{ borderColor: color }} />You <span className={cn('whitespace-nowrap font-semibold', tone(shown.you))}>{signedMoney(shown.you)}</span></li>
        <li className="flex items-center gap-2"><span aria-hidden className="w-5 shrink-0 border-t-2 border-dotted border-signal" />Same money in the <Term k="sp500">S&P 500 fund</Term> <span className={cn('whitespace-nowrap font-semibold', tone(shown.fund))}>{signedMoney(shown.fund)}</span></li>
      </ul>
    </>
  );
}

const Figure = ({ label, loading, children }: { label: string; loading: boolean; children: React.ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 py-3">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="shrink-0 font-semibold tabular-nums">{loading ? <Skeleton className="h-5 w-20" /> : children}</dd>
  </div>
);

/** Where the money is: one bar, cut by company. */
export function Slices() {
  const { account, quotes, value, loading } = useValuation();
  const slices = Object.entries(account.holdings)
    .map(([ticker, h]) => ({ name: ticker, worth: h.shares * (quotes[ticker]?.price ?? h.avgCost) }))
    .sort((a, b) => b.worth - a.worth);
  if (loading || slices.length === 0) return null;
  const all = [...slices, { name: 'Remaining', worth: account.cash }].filter((s) => s.worth > 0.005);
  return (
    <ul className="flex gap-1" aria-label="Where your money is">
      {all.map((s) => (
        <li key={s.name} className="min-w-10 text-sm leading-tight" style={{ flexGrow: s.worth, flexBasis: 0 }}>
          <span aria-hidden className={cn('mb-2.5 block h-2.5 rounded-full', s.name === 'Remaining' ? 'bg-secondary' : 'gilt')} />
          <span className="block truncate font-semibold">{s.name}</span>
          <span className="block tabular-nums text-muted-foreground">{percent(s.worth / value.total, 0)}</span>
        </li>
      ))}
    </ul>
  );
}
